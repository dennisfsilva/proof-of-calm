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
 * The coins Kraken lists in US dollars only, whose reference closes are converted at the ECB's rate (ADR-0036, the
 * Reading of 2026-12-04): the page lists none of them (the Reading of 2026-12-10), while the dataset keeps publishing
 * their files and the app keeps the coins. A record that holds one keeps its line. Pure, so an island that never reads
 * it bundles none of it.
 */
export const NOT_LISTED: ReadonlySet<CoinId> = /* @__PURE__ */ new Set([
  'DCR',
  'FF',
  'LIT',
  'NEXO',
  'OKB',
  'PEARL',
  'PIEVERSE',
  'STABLE',
] as CoinId[]);

type Catalogue = readonly { readonly id: CoinId; readonly name: string; readonly decimals: number }[];

/**
 * The coins a page record can hold: each coin of the dataset's index that the catalogue names, with its name and
 * decimals, alphabetical by name; a coin missing from either is left out. The keep page writes the record file with
 * these, so a purchase of a coin the page no longer lists still reaches the app (.claude/rules/record-page.md).
 */
export function recordableCoins(index: DatasetIndex, catalogue: Catalogue): PageCoin[] {
  const known = new Map(catalogue.map((each) => [each.id, each]));
  return index.coins
    .flatMap(({ coin, first, last }) => {
      const named = known.get(coin);
      return named ? [{ id: coin, name: named.name, first, last, decimals: named.decimals }] : [];
    })
    .sort((a, b) => byName.compare(a.name, b.name));
}

/** The coins the page lists, in its search and its file read: `recordableCoins` without those of `NOT_LISTED`. */
export function pageCoins(index: DatasetIndex, catalogue: Catalogue): PageCoin[] {
  return recordableCoins(index, catalogue).filter((coin) => !NOT_LISTED.has(coin.id));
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

/** A coin's ticker, name and decimals: what a line of the record needs to name it and cut its units. */
export type NamedCoin = Pick<PageCoin, 'id' | 'name' | 'decimals'>;

// The record page's coins it names for a line but does not list (`NOT_LISTED`), as the build writes them into one data
// attribute: a boundary, so checked.
const CoinNamesSchema = z.array(
  z.object({
    id: CoinIdSchema,
    name: z.string().check(z.minLength(1)),
    decimals: z.int().check(z.minimum(0), z.maximum(10)),
  }),
);

/** The coins `text` names, the data attribute's JSON; none for a missing attribute or anything the schema refuses. */
export function readCoinNames(text: string | undefined): NamedCoin[] {
  try {
    const parsed = CoinNamesSchema.safeParse(JSON.parse(text ?? '[]'));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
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
 * The earliest last close in the dataset's index among the record's coins the page lists (`lastOf` reads it from each
 * coin option), and the coins whose closes end on it, once each in the record's order: where the chart's worth line
 * stops, which its no-closes line names. Null when no coin is listed.
 */
export function firstEnding(
  coins: Iterable<CoinId>,
  lastOf: (coin: CoinId) => CalendarDate | undefined,
): { last: CalendarDate; coins: readonly CoinId[] } | null {
  let ending: { last: CalendarDate; coins: CoinId[] } | null = null;
  for (const id of new Set(coins)) {
    const last = lastOf(id);
    if (last === undefined) continue;
    const order = ending === null ? -1 : compareDates(last, ending.last);
    if (order < 0) ending = { last, coins: [id] };
    else if (order === 0) ending?.coins.push(id);
  }
  return ending;
}

/**
 * The day the credit line names: the last close every coin of the record shares in the dataset's index. Null when the
 * record holds no coin, a coin the page does not list, or coins whose last closes differ, since a line of the coin
 * whose file runs longer could show an estimate from a close after the earliest end (`docs/LEGAL.md` §6).
 */
export function publishedEnd(
  coins: Iterable<CoinId>,
  lastOf: (coin: CoinId) => CalendarDate | undefined,
): CalendarDate | null {
  let end: CalendarDate | null = null;
  for (const id of coins) {
    const last = lastOf(id);
    if (last === undefined || (end !== null && last !== end)) return null;
    end = last;
  }
  return end;
}

/** The credit line's sentence: the credit words and the day the closes end on, or the credit words alone. */
export type CreditSentence = { readonly kind: 'dated'; readonly last: CalendarDate } | { readonly kind: 'only' };

/**
 * Which credit sentence shows: none without credit words (`named` false), the dated one when `end`
 * (`publishedEnd`) names a day, else the credit words with their own full stop.
 */
export function creditSentence(named: boolean, end: CalendarDate | null): CreditSentence | null {
  if (!named) return null;
  return end === null ? { kind: 'only' } : { kind: 'dated', last: end };
}

/**
 * Whether the chart's no-closes line yields to the credit line: only when the credit line names exactly the day the
 * chart's line would name (`chartEnd`, `firstEnding`'s `last`), so the closes' end is said once and never left unsaid.
 */
export function gapYields(sentence: CreditSentence | null, chartEnd: CalendarDate | null): boolean {
  return sentence?.kind === 'dated' && chartEnd !== null && sentence.last === chartEnd;
}
