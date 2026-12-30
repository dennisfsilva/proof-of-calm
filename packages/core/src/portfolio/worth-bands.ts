// The value on each day drawn, divided by how long its purchases have been held (docs/DOMAIN.md §3.20).
import { ageOn } from '../dates/age';
import { type CalendarDate, compareDates } from '../dates/calendar';
import { closeDated } from '../market/snapshot';
import { type CurrencyCode, MINOR_UNITS } from '../money/currency';
import { decimalPlaces, type Money, type Price, type Units } from '../money/decimal';
import { fromSteps, roundHalfEven, toSteps } from '../money/steps';
import { defined } from '../result';
import type { PriceHistories } from '../schema/prices';
import type { HeldOfCoin, HeldRecord } from './held';
import type { LastCloses } from './worth';
import type { WorthDay } from './worth-days';

export type AgeBand = {
  /** Full years held today. */
  readonly years: number;
  /** One for each point; the bands add up to each point's `value`. */
  readonly values: readonly Money[];
};

export const mostPlaces = (amounts: readonly Units[]) =>
  amounts.reduce((most, amount) => Math.max(most, decimalPlaces(amount)), 0);

/**
 * What each part of a coin's units is worth, in steps of the currency: the running total's rounded value less the one
 * before, so that the parts add up to the coin's own. `units` are in steps of 10^-places.
 */
export function valuesOf(units: readonly bigint[], places: number, close: Price, digits: number): readonly bigint[] {
  const closePlaces = Math.max(decimalPlaces(close), digits);
  const price = toSteps(close, closePlaces);
  const under = 10n ** BigInt(places + closePlaces - digits);
  let [held, before] = [0n, 0n];
  return units.map((more) => {
    if (more === 0n) return 0n;
    held += more;
    const value = roundHalfEven(held * price, under);
    const part = value - before;
    before = value;
    return part;
  });
}

/** One coin's units in one band, in whole steps. */
type Band = {
  /** By every entry, those dated after today too. */
  readonly now: bigint;
  /** What came less what left on each day, the oldest first. */
  readonly changes: readonly (readonly [date: CalendarDate, more: bigint])[];
};

const EMPTY: Band = { now: 0n, changes: [] };

/** The coin's bands by full years held today. */
function bandsOf({ purchases }: HeldOfCoin, places: number, today: CalendarDate): ReadonlyMap<number, Band> {
  const bands = new Map<number, { now: bigint; readonly changes: Map<CalendarDate, bigint> }>();
  for (const { date, units, heldUnits, gone } of purchases) {
    const { years } = ageOn(date, today);
    const band = bands.get(years) ?? { now: 0n, changes: new Map() };
    bands.set(years, band);
    const add = (day: CalendarDate, more: bigint) => band.changes.set(day, (band.changes.get(day) ?? 0n) + more);
    band.now += toSteps(heldUnits, places);
    add(date, toSteps(units, places));
    for (const leaving of gone) add(leaving.date, -toSteps(leaving.units, places));
  }
  return new Map(
    [...bands].map(([years, { now, changes }]) => [
      years,
      { now, changes: [...changes].sort(([a], [b]) => compareDates(a, b)) },
    ]),
  );
}

/** Gives the units held at the end of a day, asked for days that ascend; for today's, those the headline counts. */
function walk({ now, changes }: Band, today: CalendarDate): (date: CalendarDate) => bigint {
  let [held, next] = [0n, 0];
  return (date) => {
    if (date === today) return now;
    for (let change = changes[next]; change !== undefined && change[0] <= date; change = changes[next]) {
      held += change[1];
      next += 1;
    }
    return held;
  };
}

/**
 * The bands of a range's points, which ascend; the oldest band first. Call this once for a record and a day, and the
 * function it returns once for a range.
 */
export function ageBands(
  record: HeldRecord,
  histories: PriceHistories,
  closes: LastCloses,
  currency: CurrencyCode,
  today: CalendarDate,
): (points: readonly WorthDay[]) => readonly AgeBand[] {
  const digits = MINOR_UNITS[currency];
  const coins = record.coins.map((held) => {
    const places = mostPlaces(held.purchases.flatMap(({ units, gone }) => [units, ...gone.map((each) => each.units)]));
    return {
      places,
      bands: bandsOf(held, places, today),
      history: (histories.currency === currency && histories.coins[held.coin]) || [],
      last: (closes.currency === currency && closes.coins[held.coin]) || null,
    };
  });
  const ages = [...new Set(coins.flatMap(({ bands }) => [...bands.keys()]))].sort((a, b) => b - a);

  return (points) => {
    const drawn = ages.map((years) => ({ years, values: points.map(() => 0n) }));
    for (const { places, bands, history, last } of coins) {
      const held = ages.map((years) => walk(bands.get(years) ?? EMPTY, today));
      points.forEach(({ date }, at) => {
        // A coin without a close on a point's day has nothing held, or does not count yet (§3.19).
        const close = date === today ? last : closeDated(history, date);
        if (close === null) return;
        const units = held.map((on) => on(date));
        const parts = valuesOf(units, places, close, digits);
        drawn.forEach(({ values }, band) => {
          values[at] = defined(values[at], 'point') + defined(parts[band], 'part');
        });
      });
    }
    return drawn
      .filter(({ values }) => values.some((value) => value > 0n))
      .map(({ years, values }) => ({ years, values: values.map((value) => fromSteps(value, digits)) }));
  };
}
