import { type CalendarDate, CalendarDateSchema, type CoinId, CoinIdSchema, compareDates } from '@proofofcalm/core';
import type { DatasetIndex } from '@proofofcalm/data';
import * as z from 'zod/mini';

// The record page's coin search: one field over the coins with reference closes, since WebKit refuses a native select
// under the hashed CSP (.claude/rules/record-page.md).

/**
 * A coin the page offers: its ticker, its name, its first and last reference close, and the decimals its units are cut
 * to (`packages/content/coins.json`), which the page's script hands to `estimateUnits`.
 */
export type PageCoin = {
  readonly id: CoinId;
  readonly name: string;
  readonly first: CalendarDate;
  readonly last: CalendarDate;
  readonly decimals: number;
};

/** Lower case with the accents taken off, so `etheréum` finds Ethereum and `exemplo` finds Ëxémplo. */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** The folded words, one space between each and one before the first, so a word's start is a space. */
const words = (text: string) =>
  ` ${fold(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()}`;
const byName = new Intl.Collator('en', { sensitivity: 'base' });

/**
 * The coins whose ticker, or whose name from the start of any word, starts with the query, alphabetical by name; a
 * blank query gives none. A prefix, never a substring, so `bit` finds Bitcoin and BitTorrent but not Arbitrum.
 */
export function matchCoins(query: string, coins: readonly PageCoin[]): PageCoin[] {
  const wanted = words(query);
  if (wanted === ' ') return [];
  return coins
    .filter((coin) => words(coin.id).startsWith(wanted) || words(coin.name).includes(wanted))
    .sort((a, b) => byName.compare(a.name, b.name));
}

/**
 * The coins the page offers: each coin of the dataset's index that the catalogue names, with its name and decimals,
 * alphabetical by name. A coin missing from either is left out.
 */
export function pageCoins(
  index: DatasetIndex,
  catalogue: readonly { readonly id: CoinId; readonly name: string; readonly decimals: number }[],
): PageCoin[] {
  const known = new Map(catalogue.map((each) => [each.id, each]));
  return index.coins
    .flatMap(({ coin, first, last }) => {
      const named = known.get(coin);
      return named ? [{ id: coin, name: named.name, first, last, decimals: named.decimals }] : [];
    })
    .sort((a, b) => byName.compare(a.name, b.name));
}

// An option's data attributes, read back by the page's script: a boundary, so checked. Units carry at most ten
// decimals (`UnitsSchema`).
const CoinOptionSchema = z.object({
  coin: CoinIdSchema,
  name: z.string().check(z.minLength(1)),
  first: CalendarDateSchema,
  last: CalendarDateSchema,
  decimals: z.string().check(z.regex(/^(?:\d|10)$/)),
});

/** The coin an option of the list stands for, from its `dataset`; null for anything the schema refuses. */
export function readCoinOption(data: Readonly<Record<string, string | undefined>>): PageCoin | null {
  const parsed = CoinOptionSchema.safeParse(data);
  if (!parsed.success) return null;
  const { coin, name, first, last, decimals } = parsed.data;
  return { id: coin, name, first, last, decimals: Number(decimals) };
}

export type ComboboxStep = { readonly active: number; readonly action: 'move' | 'choose' | 'close' | 'none' };

/**
 * A key pressed in the coin field while its list shows `count` options, `active` the one its aria-activedescendant
 * names (-1 for none), after the APG combobox with a listbox popup: the arrows move and wrap, Home and End jump to the
 * first and last, Enter chooses the active option and Escape closes the list. Any other key is the field's own. An
 * index outside the list (it narrowed after the index was set) is no active option, so the result names -1 or an
 * option in the list.
 */
export function comboboxKey(key: string, active: number, count: number): ComboboxStep {
  const current = active >= 0 && active < count ? active : -1;
  const move = (next: number): ComboboxStep =>
    count === 0 ? { active: -1, action: 'none' } : { active: next, action: 'move' };
  switch (key) {
    case 'ArrowDown':
      return move(current >= count - 1 ? 0 : current + 1);
    case 'ArrowUp':
      return move(current <= 0 ? count - 1 : current - 1);
    case 'Home':
      return move(0);
    case 'End':
      return move(count - 1);
    case 'Enter':
      return { active: current, action: current >= 0 ? 'choose' : 'none' };
    case 'Escape':
      return { active: -1, action: 'close' };
    default:
      return { active: current, action: 'none' };
  }
}

// Bitcoin's first block: no purchase is older. Learn's `HOLDING_MIN` holds the same day but cannot be imported here
// (features meet only through their index).
const RECORD_MIN = '2009-01-03' as CalendarDate;

/**
 * The dates a purchase can take: from `RECORD_MIN` to today, whatever the coin's file holds, since a day with no close
 * is still a purchase, recorded without an estimate.
 */
export function dateBounds(today: CalendarDate): { min: CalendarDate; max: CalendarDate } {
  return { min: RECORD_MIN, max: today };
}

/**
 * The last day every coin of the record has a published close on: the earliest of their last closes in the dataset's
 * index, which `lastOf` reads from each coin option. The credit line names it, and the chart's no-closes line takes the same day.
 * Null when the record holds no coin, or a coin the page does not list, whose end the index does not give.
 */
export function publishedEnd(
  coins: Iterable<CoinId>,
  lastOf: (coin: CoinId) => CalendarDate | undefined,
): CalendarDate | null {
  let end: CalendarDate | null = null;
  for (const id of coins) {
    const last = lastOf(id);
    if (last === undefined) return null;
    if (end === null || compareDates(last, end) < 0) end = last;
  }
  return end;
}
