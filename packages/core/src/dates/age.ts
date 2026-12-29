// How old a purchase is (docs/DOMAIN.md §8, ADR-0073). Every count starts from the day of purchase, never from an
// earlier clamped date, so a purchase of the 31st keeps its day after a short month.
import {
  addDays,
  addMonthsClamped,
  addYearsClamped,
  type CalendarDate,
  dateParts,
  daysBetween,
  isLeapYear,
} from './calendar';

export type Age = {
  readonly years: number;
  readonly months: number;
  readonly days: number;
  /** Days since the last full year, for a band's length. */
  readonly sinceYear: number;
  /** Days in all. */
  readonly total: number;
};

/** The age on a day in whole years, months and days; zero on the day of purchase and before it. */
export function ageOn(from: CalendarDate, on: CalendarDate): Age {
  if (on <= from) return { years: 0, months: 0, days: 0, sinceYear: 0, total: 0 };
  const start = dateParts(from);
  const end = dateParts(on);
  const apart = (end.year - start.year) * 12 + end.month - start.month;
  const whole = addMonthsClamped(from, apart) <= on ? apart : apart - 1;
  const years = Math.floor(whole / 12);
  return {
    years,
    months: whole % 12,
    days: daysBetween(addMonthsClamped(from, whole), on),
    sinceYear: daysBetween(addYearsClamped(from, years), on),
    total: daysBetween(from, on),
  };
}

/** Each completed year up to and including `until`, the first first. */
export function fullYears(
  from: CalendarDate,
  until: CalendarDate,
): readonly { readonly years: number; readonly date: CalendarDate }[] {
  return Array.from({ length: ageOn(from, until).years }, (_, index) => ({
    years: index + 1,
    date: addYearsClamped(from, index + 1),
  }));
}

/**
 * The leap year whose 29 February makes a rule of 365 days end the day before a full year; else null. A shorter rule
 * ends before the full year in any year, so no leap year is the reason.
 */
export function leapYearBefore(acquired: CalendarDate, days: number): number | null {
  const yearOld = addYearsClamped(acquired, 1);
  if (days < 365 || addDays(acquired, days) >= yearOld) return null;
  const { year } = dateParts(yearOld);
  return isLeapYear(year) ? year : year - 1;
}
