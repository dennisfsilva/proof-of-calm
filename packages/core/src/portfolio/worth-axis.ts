// The lines and the dates that stand beside the record's chart (docs/DOMAIN.md §3.20). Not in the barrel:
// worth-drawing.ts is its caller.
import {
  addDays,
  addMonthsClamped,
  type CalendarDate,
  calendarDate,
  dateParts,
  daysBetween,
  startOfMonth,
} from '../dates/calendar';
import { type Money, max, round } from '../money/decimal';
import { fromSteps, toSteps } from '../money/steps';

/** Tenths of a power of ten: 1, 2, 2.5 and 5 times it. */
const LINE_STEPS = [10n, 20n, 25n, 50n] as const;

/** The smallest whole step of which `most` reach `whole`. */
function lineStep(whole: bigint, most: bigint): bigint {
  for (let ten = 1n; ; ten *= 10n) {
    // 2.5 is no whole amount: written without cents, its line would have the name of another.
    const step = LINE_STEPS.map((tenths) => tenths * ten).find(
      (each) => each % 10n === 0n && each * most >= whole * 10n,
    );
    if (step !== undefined) return step / 10n;
  }
}

/** The lowest first, 1 to `most` of them; the last is at or above `highest`. */
export function moneyLines(highest: Money, most: number): readonly Money[] {
  if (most < 1) throw new RangeError(`Cannot place ${most} lines`);
  // A whole line at or above the next whole amount is at or above the amount itself. At least 1, so there is a line.
  const whole = toSteps(max(round(highest, 0, 'up'), '1' as Money), 0);
  const step = lineStep(whole, BigInt(most));
  const count = (whole + step - 1n) / step;
  return Array.from({ length: Number(count) }, (_, index) => fromSteps(step * BigInt(index + 1), 0));
}

export type AxisDate = {
  readonly date: CalendarDate;
  /** Counts from 0: a step of n takes the dates whose `place` n divides. */
  readonly place: number;
};

export type AxisDates = {
  readonly kind: 'year' | 'month' | 'day';
  /** The oldest first. */
  readonly dates: readonly AxisDate[];
  /** The steps the picture may try, the smallest first. */
  readonly steps: readonly number[];
};

/** Days: beyond the first the axis names years, up to the second single days, and months in between. */
const MONTHS_UP_TO = 700;
const DAYS_UP_TO = 45;

/** They divide a year, so the names stay evenly spaced from one year to the next. */
const MONTH_STEPS = [1, 2, 3, 4, 6, 12] as const;

/** The newest has place 0, so every step names it. */
function fromNewest(kind: 'year' | 'day', count: number, dateOf: (place: number) => CalendarDate): AxisDates {
  const places = Array.from({ length: count }, (_, index) => count - 1 - index);
  return {
    kind,
    dates: places.map((place) => ({ date: dateOf(place), place })),
    steps: places.map((place) => count - place),
  };
}

function monthsAfter(from: CalendarDate, today: CalendarDate): readonly AxisDate[] {
  const dates: AxisDate[] = [];
  let date = addMonthsClamped(startOfMonth(from), 1);
  for (; date <= today; date = addMonthsClamped(date, 1)) dates.push({ date, place: dateParts(date).month - 1 });
  return dates;
}

export function axisDates(from: CalendarDate, today: CalendarDate): AxisDates {
  const days = daysBetween(from, today);
  if (days <= DAYS_UP_TO) return fromNewest('day', days + 1, (place) => addDays(today, -place));
  if (days <= MONTHS_UP_TO) return { kind: 'month', dates: monthsAfter(from, today), steps: MONTH_STEPS };
  const { year } = dateParts(today);
  const begins = dateParts(from).year;
  const count = year - begins + (from === calendarDate(begins, 1, 1) ? 1 : 0);
  return fromNewest('year', count, (place) => calendarDate(year - place, 1, 1));
}
