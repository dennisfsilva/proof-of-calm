// The short date of a chart's axis and of a table, apart from the formatting layer's `Formatters` (ADR-0023): only the
// public site writes one, in the record page's island and, at build time, in the Risk page's table of falls and the
// words of the chart of value over time (`lib/worth`). So the app's bundles, which build `Formatters`, never carry it
// (Today's budget, docs/ENGINEERING.md §4).
import { type CalendarDate, dateParts } from '@proofofcalm/core';
import { LATIN_DIGITS } from './digits';
import { dateOptions, unbroken } from './time';

/**
 * A date under a chart's axis, where two sit side by side and none wraps: `date` where its month is already short;
 * where the locale writes a short month in digits (pt-PT's `1/03/2025`), the long date's day and year around the
 * locale's own short month name, its linking words left out (`1 mar. 2025`; docs/CONTENT-STYLE.md §4). `without`
 * leaves out the day, the year or both: `1 mar.`, `mar. 2025`, `mar.`.
 */
export function createAxisDateFormatter(
  uiLocale: string,
  without: readonly ('day' | 'year')[] = [],
): (date: CalendarDate) => string {
  const options: Intl.DateTimeFormatOptions = { ...LATIN_DIGITS, timeZone: 'UTC', ...dateOptions(uiLocale) };
  for (const part of without) delete options[part];
  const whole = new Intl.DateTimeFormat(uiLocale, options);
  const short = new Intl.DateTimeFormat(uiLocale, { ...LATIN_DIGITS, timeZone: 'UTC', month: 'short' });
  return (date) => {
    const { year, month, day } = dateParts(date);
    const ms = Date.UTC(year, month - 1, day);
    if (options.month === 'short') return unbroken(whole.format(ms));
    const parts = whole
      .formatToParts(ms)
      .flatMap((part) => (part.type === 'month' ? [short.format(ms)] : part.type === 'literal' ? [] : [part.value]));
    return unbroken(parts.join(' '));
  };
}

/** `January`, `janeiro`: the month of a date by its whole name alone. */
export function createMonthNameFormatter(uiLocale: string): (date: CalendarDate) => string {
  const months = new Intl.DateTimeFormat(uiLocale, { ...LATIN_DIGITS, timeZone: 'UTC', month: 'long' });
  return (date) => {
    const { year, month, day } = dateParts(date);
    return months.format(Date.UTC(year, month - 1, day));
  };
}
