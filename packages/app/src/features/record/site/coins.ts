import { type CalendarDate, type CoinId, minDate } from '@proofofcalm/core';

// The record page's coin search: one field over the coins with reference closes, since WebKit refuses a native select
// under the hashed CSP (.claude/rules/record-page.md).

/** A coin the page offers: its ticker, its name, and its first and last reference close. */
export type PageCoin = {
  readonly id: CoinId;
  readonly name: string;
  readonly first: CalendarDate;
  readonly last: CalendarDate;
};

/** Lower case with the accents taken off, so `etheréum` finds Ethereum and `exemplo` finds Ëxémplo. */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const byName = new Intl.Collator('en', { sensitivity: 'base' });

/** The coins whose name or ticker holds the query, alphabetical by name; a blank query gives none. */
export function matchCoins(query: string, coins: readonly PageCoin[]): PageCoin[] {
  const wanted = fold(query.trim());
  if (wanted === '') return [];
  return coins
    .filter((coin) => fold(coin.name).includes(wanted) || fold(coin.id).includes(wanted))
    .sort((a, b) => byName.compare(a.name, b.name));
}

/** The dates a purchase of `coin` can take: from its first close to today, or to its last close when that is earlier. */
export function dateBounds(coin: PageCoin, today: CalendarDate): { min: CalendarDate; max: CalendarDate } {
  return { min: coin.first, max: minDate(today, coin.last) };
}
