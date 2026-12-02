// Converted closes (docs/DOMAIN.md §3.11): the reference closes in EUR read in another currency through
// the ECB's euro reference rates. The product is exact (ADR-0017); a close with no rate in reach is left
// out, so the history keeps a gap rather than an invented price.
import { type CalendarDate, daysBetween } from '../dates/calendar';
import { type Price, product, type Ratio } from '../money/decimal';
import type { FxRates } from '../schema/fx';
import type { PriceHistory } from '../schema/prices';

/** The ECB's longest gap since 2013 is 5 days (Easter 2014, 17 to 22 April), so a rate is carried 4. */
export const RATE_CARRY_DAYS = 4;

type FxDay = FxRates[number];

/** The rate of `day` when it is dated on `date` or at most RATE_CARRY_DAYS before; `day` is never later. */
function carried(day: FxDay | undefined, date: CalendarDate): Ratio | null {
  return day !== undefined && daysBetween(day.date, date) <= RATE_CARRY_DAYS ? day.rate : null;
}

/** The latest rate dated on `date` or up to RATE_CARRY_DAYS before it; null when there is none. */
export function rateOn(rates: FxRates, date: CalendarDate): Ratio | null {
  return carried(
    rates.findLast((day) => day.date <= date),
    date,
  );
}

/**
 * Each close times the rate of its day, exact and unrounded, in plain decimal notation. One pass over
 * both lists, which are ascending: the rate in reach only moves forward.
 */
export function convertCloses(history: PriceHistory, rates: FxRates): PriceHistory {
  const converted: [CalendarDate, Price][] = [];
  let latest: FxDay | undefined;
  let next = 0;
  for (const [date, close] of history) {
    for (let day = rates[next]; day !== undefined && day.date <= date; day = rates[next]) {
      latest = day;
      next += 1;
    }
    const rate = carried(latest, date);
    if (rate !== null) converted.push([date, product<Price>(close, rate)]);
  }
  return converted;
}
