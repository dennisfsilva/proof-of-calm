// The coin catalogue (packages/content/coins.json): what the coin picker offers and what the price route
// quotes (ADR-0036). Listed by ticker, a neutral order that ranks no coin. The file carries no colours: the
// chart palette follows the plan's coin order (docs/DESIGN.md §4), and `Coin.color` is the user's override.
// A retired coin (ADR-0052) stays in COINS without its mark, so core's strict CoinSchema takes it and its
// prices continue; OFFERED, what the pickers show, leaves it out, and RETIRED gives its date.
import type { Coin, CoinId } from '@proofofcalm/core';
import catalogue from '../../coins.json' with { type: 'json' };
import type { ContentCoin } from '../schema/coin.ts';
import { asCoinId } from './brands.ts';

type Catalogue = {
  readonly COINS: readonly Coin[];
  readonly OFFERED: readonly Coin[];
  readonly RETIRED: ReadonlyMap<CoinId, string>;
};

export function catalogueOf(entries: readonly ContentCoin[]): Catalogue {
  const strip = ({ id, name, geckoId, decimals }: ContentCoin): Coin => ({ id: asCoinId(id), name, geckoId, decimals });
  return {
    COINS: entries.map(strip),
    OFFERED: entries.filter((entry) => entry.retired === undefined).map(strip),
    RETIRED: new Map(
      entries.flatMap((entry) => (entry.retired === undefined ? [] : [[asCoinId(entry.id), entry.retired]])),
    ),
  };
}

export const { COINS, OFFERED, RETIRED } = catalogueOf(catalogue);
