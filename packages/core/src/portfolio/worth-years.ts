// What is held, by the calendar year it was bought in: the table beside the chart (docs/DOMAIN.md §3.20).
import { ageOn } from '../dates/age';
import { type CalendarDate, dateParts, minDate } from '../dates/calendar';
import { type CurrencyCode, MINOR_UNITS } from '../money/currency';
import { compare, isPositive, type Money, product, type Ratio } from '../money/decimal';
import { fromSteps, toSteps } from '../money/steps';
import { defined } from '../result';
import type { HeldRecord } from './held';
import { type LastCloses, recordWorth } from './worth';
import { mostPlaces, valuesOf } from './worth-bands';

export type PurchaseYearRow = {
  readonly year: number;
  /** Full years of its oldest purchase still held, for the shade. */
  readonly years: number;
  readonly purchases: number;
  /** Purchases whose cost nobody knows: `value` counts them, `invested` does not. */
  readonly unknown: number;
  readonly invested: Money;
  readonly value: Money;
};

export type WorthByYear = {
  /** The oldest year first. */
  readonly rows: readonly PurchaseYearRow[];
  /** The foot: `against` and `value` of `recordWorth`. */
  readonly invested: Money;
  readonly value: Money;
  /** The table stands open by itself. */
  readonly opens: boolean;
};

/** Over so many times what was invested, the chart no longer shows what each year's purchases cost. */
const OPENS_OVER = '8' as Ratio;

type Row = { oldest: CalendarDate; purchases: number; unknown: number; invested: bigint; value: bigint };

/** Null when nothing held has a price. */
export function worthByYear(
  record: HeldRecord,
  closes: LastCloses,
  currency: CurrencyCode,
  today: CalendarDate,
): WorthByYear | null {
  const digits = MINOR_UNITS[currency];
  const { coins, against, value } = recordWorth(record, closes, currency);
  const byYear = new Map<number, Row>();
  record.coins.forEach(({ purchases }, index) => {
    const { price } = defined(coins[index], 'coin');
    if (price === null) return;
    const held = purchases.filter(({ heldUnits }) => isPositive(heldUnits));
    const places = mostPlaces(held.map(({ heldUnits }) => heldUnits));
    // The purchases come by date, so the years do too, and `valuesOf` adds up from the oldest on.
    const units = new Map<number, bigint>();
    for (const { date, heldUnits, invested } of held) {
      const { year } = dateParts(date);
      units.set(year, (units.get(year) ?? 0n) + toSteps(heldUnits, places));
      const row = byYear.get(year) ?? { oldest: date, purchases: 0, unknown: 0, invested: 0n, value: 0n };
      byYear.set(year, row);
      row.oldest = minDate(row.oldest, date);
      row.purchases += 1;
      if (invested === null) row.unknown += 1;
      else row.invested += toSteps(invested, digits);
    }
    const values = valuesOf([...units.values()], places, price, digits);
    [...units.keys()].forEach((year, at) => {
      defined(byYear.get(year), 'row').value += defined(values[at], 'value');
    });
  });
  if (value === null || byYear.size === 0) return null;
  const rows = [...byYear]
    .sort(([a], [b]) => a - b)
    .map(([year, { oldest, purchases, unknown, ...sums }]) => ({
      year,
      years: ageOn(oldest, today).years,
      purchases,
      unknown,
      invested: fromSteps(sums.invested, digits),
      value: fromSteps(sums.value, digits),
    }));
  const opens = rows.length > 1 && compare(value, product<Money>(against, OPENS_OVER)) > 0;
  return { rows, invested: against, value, opens };
}
