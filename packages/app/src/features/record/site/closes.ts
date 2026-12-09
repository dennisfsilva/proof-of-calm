import type { CalendarDate, Price } from '@proofofcalm/core';
import type { Dataset } from '@proofofcalm/data';
import type { ClosesCredit } from '../../../lib/closes/reference-closes';
import { estimateUnits } from './line';
import type { Purchase } from './record';

// The record page's closes: a purchase's units are estimated from its own day's reference close only, never a
// neighbour's, since a missing day is never filled (packages/data/DATA-LICENSE.md); the core's `closeOn` would fill one.

type DayClose = { readonly close: Price; readonly krakenOnly: boolean; readonly fromUsd: boolean };

/** The close dated `date` in the coin's file, with whose it is; null on a day the file holds no entry for. */
export function closeFor(dataset: Dataset, date: CalendarDate): DayClose | null {
  const day = dataset.days.find((each) => each.date === date);
  return day ? { close: day.close, krakenOnly: day.only === 'kraken', fromUsd: day.from !== undefined } : null;
}

/**
 * The purchase as typed, priced from `day` (`closeFor`'s answer): the units estimated at the coin's `decimals`, and the
 * day's flags only with them, since a stored purchase with flags and no units is refused and the tab's record with it.
 */
export function pricedPurchase(
  base: Pick<Purchase, 'id' | 'coin' | 'paid' | 'date'>,
  day: DayClose | null,
  decimals: number,
): Purchase {
  const units = day ? estimateUnits(base.paid, day.close, decimals) : null;
  const flags = day && units !== null ? day : { krakenOnly: false, fromUsd: false };
  return { ...base, units, estimated: true, krakenOnly: flags.krakenOnly, fromUsd: flags.fromUsd };
}

/**
 * The credit line the record's estimates call for (packages/data/DATA-LICENSE.md, Credit), as `creditOn` chooses a
 * file's: Kraken's when every close used is Kraken's alone, mixed when some are, the mean when none are; `fx` when one
 * is converted from US dollars. Null when no purchase has estimated units, since typed units use no close.
 */
export function pageCredit(purchases: readonly Purchase[]): { kind: ClosesCredit; fx: boolean } | null {
  const used = purchases.filter((each) => each.estimated && each.units !== null);
  if (used.length === 0) return null;
  const kraken = used.filter((each) => each.krakenOnly).length;
  const kind = kraken === 0 ? 'mean' : kraken === used.length ? 'kraken' : 'mixed';
  return { kind, fx: used.some((each) => each.fromUsd) };
}
