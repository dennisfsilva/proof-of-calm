// The reference close of a coin's day from the private store's EUR closes (packages/data/README.md,
// Collected and computed): one close is taken as it is and credited to its exchange, two give their
// exact mean, three their middle close. Exact decimals throughout (ADR-0017): nothing is rounded.
import {
  type CalendarDate,
  compare,
  compareDates,
  decimalPlaces,
  type FxRates,
  type Price,
  plus,
  quotient,
  quotientSignificant,
  rateOn,
} from '@proofofcalm/core';
import type { Exchange, ReferenceDay, StoreRow } from '@proofofcalm/data';

const TWO = '2' as Price;

/** The day's reference close from each exchange's close of that day; null when none has one. */
export function referenceDay(date: CalendarDate, closes: Partial<Record<Exchange, Price>>): ReferenceDay | null {
  const given = (Object.entries(closes) as [Exchange, Price][]).filter(([, close]) => close !== undefined);
  const [first, second, third] = given;
  if (first === undefined) return null;
  if (second === undefined) return { date, close: first[1], sources: 1, only: first[0] };
  if (third === undefined) {
    // The mean of two decimals has at most one more place than the longer of them, so it is exact.
    const places = Math.max(decimalPlaces(first[1]), decimalPlaces(second[1])) + 1;
    return { date, close: quotient<Price>(plus(first[1], second[1]), TWO, places, 'half-even'), sources: 2 };
  }
  const sorted = [first[1], second[1], third[1]].sort(compare);
  return { date, close: sorted[1] as Price, sources: 3 };
}

/**
 * A coin's reference days from each exchange's stored EUR rows: the union of their dates, ascending.
 * A day with one close is kept only when it is Kraken's and `krakenOnly` allows it (ADR-0036, Reading
 * of 2026-11-30); Bitstamp was never asked about days where its close is the only one (its Reading of
 * 2026-11-23), so such a day is always dropped. A date no exchange has stays a gap, never filled.
 */
export function coinDays(
  rows: Partial<Record<Exchange, readonly StoreRow[]>>,
  flags: { readonly krakenOnly: boolean },
): ReferenceDay[] {
  const byDate = new Map<CalendarDate, Partial<Record<Exchange, Price>>>();
  for (const [exchange, stored] of Object.entries(rows) as [Exchange, readonly StoreRow[] | undefined][]) {
    for (const row of stored ?? []) byDate.set(row.date, { ...byDate.get(row.date), [exchange]: row.close });
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => compareDates(a, b))
    .flatMap(([date, closes]) => referenceDay(date, closes) ?? [])
    .filter((day) => day.only === undefined || (day.only === 'kraken' && flags.krakenOnly));
}

/**
 * The days of a coin Kraken lists in US dollars only, from Kraken's USD rows and the ECB's EUR-USD rates
 * (ADR-0036, Reading of 2026-12-04): each close divided by the rate of its day, or the last before it
 * within RATE_CARRY_DAYS, rounded half-even once at 10 significant figures and never fewer than 10
 * decimals, so the close times its rate gives Kraken's own close back at its decimals. A day after the
 * last rate's date waits for the next rates file, since a later rate dated that day would revise it; a
 * day with no rate in reach stays a gap. Without rates, no day.
 */
export function convertedDays(rows: readonly StoreRow[], rates: FxRates | null): ReferenceDay[] {
  const last = rates?.at(-1)?.date;
  if (rates === null || last === undefined) return [];
  return rows.flatMap(({ date, close }) => {
    const rate = compareDates(date, last) > 0 ? null : rateOn(rates, date);
    if (rate === null) return [];
    const converted = quotientSignificant<Price>(close, rate, 10, 10, 'half-even');
    return [{ date, close: converted, sources: 1, only: 'kraken', from: 'USD' } as const];
  });
}
