// What the record's chart draws for a range (docs/DOMAIN.md §3.20). A range chooses days and changes none of their figures.
import { WORTH_MOVES, WORTH_PACE, WORTH_RANGES } from '../constants';
import { addMonthsClamped, type CalendarDate, daysBetween, epochDay, maxDate, minDate } from '../dates/calendar';
import { compare, type Money } from '../money/decimal';
import type { WorthDay, WorthDays } from './worth-days';

export type WorthRange = (typeof WORTH_RANGES)[number];

export type WorthView = {
  readonly from: CalendarDate;
  readonly pace: 'day' | 'week' | 'month';
  readonly points: readonly WorthDay[];
  /**
   * The highest value of every day in the range, the earliest of equal ones, and always one of `points`; null when
   * nothing was worth anything. Not the highest price: what was bought in between counts.
   */
  readonly highest: WorthDay | null;
  /** Begins at `from`, or at the record's first point if that is later. */
  readonly steps: WorthDays['steps'];
};

const MONTHS = { '5y': 60, '3y': 36, '1y': 12, '6m': 6, '1m': 1 } as const;

const beginning = (range: keyof typeof MONTHS, today: CalendarDate) => addMonthsClamped(today, -MONTHS[range]);

/** The ranges shorter than the record, and everything. */
export function rangesOf(first: CalendarDate, today: CalendarDate): readonly WorthRange[] {
  return WORTH_RANGES.filter((range) => range === 'all' || beginning(range, today) > first);
}

/** What days of one point share: themselves, their week from Monday, or their month. */
const PERIOD = {
  day: (date: CalendarDate) => date,
  week: (date: CalendarDate) => Math.floor((epochDay(date) + 3) / 7),
  month: (date: CalendarDate) => date.slice(0, 7),
} as const;

function paceOf(span: number): WorthView['pace'] {
  if (span <= WORTH_PACE.dailyDays) return 'day';
  return span <= WORTH_PACE.weeklyDays ? 'week' : 'month';
}

function highestOf(days: readonly WorthDay[]): WorthDay | null {
  let highest: WorthDay | null = null;
  for (const day of days) if (compare(day.value, highest?.value ?? ('0' as Money)) > 0) highest = day;
  return highest;
}

function pointsOf(days: readonly WorthDay[], pace: WorthView['pace'], highest: WorthDay | null): readonly WorthDay[] {
  const period = days.map((day) => PERIOD[pace](day.date));
  const moves = days.flatMap((day, index) => (day.moved ? [index] : []));
  // Without the point before it, a purchase of one day would climb over a whole week or month.
  const kept = new Set(moves.length > WORTH_MOVES ? [] : moves.flatMap((index) => [index - 1, index]));
  return days.filter(
    (day, index) => index === 0 || period[index] !== period[index + 1] || day === highest || kept.has(index),
  );
}

/** `worth` is the whole record's; `first` its first purchase's day. */
export function worthView(worth: WorthDays, range: WorthRange, first: CalendarDate, today: CalendarDate): WorthView {
  const start = minDate(first, today);
  const from = range === 'all' ? start : maxDate(start, beginning(range, today));
  const days = worth.days.filter((day) => day.date >= from);
  const pace = paceOf(daysBetween(from, today));
  const highest = highestOf(days);
  const before = worth.steps.findLast((step) => step.date <= from);
  const after = worth.steps.filter((step) => step.date > from);
  return {
    from,
    pace,
    points: pointsOf(days, pace, highest),
    highest,
    steps: before === undefined ? after : [{ ...before, date: from }, ...after],
  };
}
