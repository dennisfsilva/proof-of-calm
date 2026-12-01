// Which coin a plan's ticker names for the history route (docs/DOMAIN.md §3.11). The route serves the coin
// catalogue by ticker (ADR-0036), and a key never changes but a ticker can name another coin over time (ADR-0052's
// Reading of 2026-11-30: LIT is Lighter there). A plan coin stored with another CoinGecko id under a catalogue
// ticker, as an imported file can carry (docs/DOMAIN.md §3.13), reads as a coin outside the catalogue. The live
// prices check the same thing without the catalogue: `/api/prices?v=2` names each price's CoinGecko id and the
// core's priceOf compares it with the plan's. Imported directly, never through the services' index, so Today's chunks stay
// without the catalogue (docs/ENGINEERING.md §4).
import { COINS } from '@proofofcalm/content';
import type { Coin, CoinId } from '@proofofcalm/core';

/** What the check reads of a plan: its coins' tickers and stored CoinGecko ids. */
export type Holding = { readonly coins: readonly Pick<Coin, 'id' | 'geckoId'>[] };

/** The coin the catalogue lists under this ticker, which a ticker out of the plan reads as; none when unlisted. */
export function listedCoin(coin: CoinId, catalogue: readonly Coin[] = COINS): Coin | undefined {
  return catalogue.find((known) => known.id === coin);
}

/**
 * Whether the catalogue lists the coin the plan holds under this ticker: listed, and, for a plan coin, under the
 * same CoinGecko id. A coin whose entries stay after it left the plan has no stored id and is read by its ticker.
 * Tests pass their own catalogue, so they hold whichever coins coins.json lists.
 */
export function listedForPlan(
  plan: Holding,
  coin: CoinId,
  catalogue: readonly Pick<Coin, 'id' | 'geckoId'>[] = COINS,
): boolean {
  const listed = catalogue.find((known) => known.id === coin);
  if (listed === undefined) return false;
  const held = plan.coins.find((own) => own.id === coin);
  return held === undefined || held.geckoId === listed.geckoId;
}
