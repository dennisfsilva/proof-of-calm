// Which coin each price of a snapshot is (docs/DOMAIN.md §3.11, ADR-0052): the catalogue's CoinGecko id for each
// priced ticker, answered to `v=2` only. A ticker can name another coin over time (LIT is Lighter), and a plan can
// hold a coin under a catalogue ticker with another id; the client reads such a coin as unpriced.
import { COINS } from '@proofofcalm/content';
import type { CoinId, PriceSnapshot } from '@proofofcalm/core';

export function geckoIdsOf(prices: PriceSnapshot['prices']): Record<CoinId, string> {
  const ids: Record<string, string> = {};
  for (const coin of COINS) if (Object.hasOwn(prices, coin.id)) ids[coin.id] = coin.geckoId;
  return ids as Record<CoinId, string>;
}
