// The weeks a record shows in its first month, before its chart begins (docs/DOMAIN.md §8).
import {
  addDays,
  addMonthsClamped,
  type CalendarDate,
  dateParts,
  daysBetween,
  minDate,
  monthKey,
  weekday,
} from './calendar';

export type WeekDay = {
  readonly date: CalendarDate;
  readonly day: number;
  /** The month's short name stands under it. */
  readonly namesMonth: boolean;
  readonly today: boolean;
  readonly later: boolean;
};

export type FirstWeeks = {
  /** The record is a month old, and its chart begins. */
  readonly until: CalendarDate;
  /** Seven a week from Monday; null for a day of another month while all is one month. */
  readonly weeks: readonly (readonly (WeekDay | null)[])[];
};

/** Null from `until` on. A first purchase after today counts as today's. */
export function firstWeeks(first: CalendarDate, today: CalendarDate): FirstWeeks | null {
  const from = minDate(first, today);
  const until = addMonthsClamped(from, 1);
  if (today >= until) return null;
  const monday = addDays(from, 1 - weekday(from));
  const oneMonth = monthKey(from) === monthKey(today);
  const cell = (index: number): WeekDay | null => {
    const date = addDays(monday, index);
    if (oneMonth && monthKey(date) !== monthKey(today)) return null;
    const { day } = dateParts(date);
    return {
      date,
      day,
      namesMonth: !oneMonth && (index === 0 || day === 1),
      today: date === today,
      later: date > today,
    };
  };
  const count = Math.floor(daysBetween(monday, today) / 7) + 1;
  const weeks = Array.from({ length: count }, (_, week) => Array.from({ length: 7 }, (_, day) => cell(week * 7 + day)));
  return { until, weeks };
}
