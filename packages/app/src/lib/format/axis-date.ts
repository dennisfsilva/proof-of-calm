// A chart axis's date, apart from the formatting layer's `Formatters` (ADR-0023): only the record page's island writes
// one, so the app's bundles, which build `Formatters`, never carry it (Today's budget, docs/ENGINEERING.md §4).
import { type CalendarDate, dateParts } from '@proofofcalm/core';
import { createDateFormatter } from '.';
import { LATIN_DIGITS } from './digits';
import { dateOptions } from './time';

/**
 * A date under a chart's axis, where two sit side by side and none wraps: `date` where its month is already short;
 * where the locale writes a short month in digits (pt-PT's `1/03/2025`), the long date's day and year around the
 * locale's own short month name, its linking words left out (`1 mar. 2025`; docs/CONTENT-STYLE.md §4).
 */
export function createAxisDateFormatter(uiLocale: string): (date: CalendarDate) => string {
  const options = dateOptions(uiLocale);
  if (options.month === 'short') return createDateFormatter(uiLocale);
  const long = new Intl.DateTimeFormat(uiLocale, { ...LATIN_DIGITS, timeZone: 'UTC', ...options });
  const short = new Intl.DateTimeFormat(uiLocale, { ...LATIN_DIGITS, timeZone: 'UTC', month: 'short' });
  return (date) => {
    const { year, month, day } = dateParts(date);
    const ms = Date.UTC(year, month - 1, day);
    return long
      .formatToParts(ms)
      .flatMap((part) => (part.type === 'month' ? [short.format(ms)] : part.type === 'literal' ? [] : [part.value]))
      .join(' ');
  };
}
