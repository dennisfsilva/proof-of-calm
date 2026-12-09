import type { CalendarDate, CoinId } from '@proofofcalm/core';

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
