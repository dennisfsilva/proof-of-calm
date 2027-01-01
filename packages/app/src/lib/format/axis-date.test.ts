import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { createFormatters } from '.';
import { createAxisDateFormatter, createMonthNameFormatter } from './axis-date';

/** Dates are written with no-break spaces between their parts (docs/CONTENT-STYLE.md §4). */
const nb = (text: string) => text.replaceAll(' ', ' ');
// English copy is British (docs/CONTENT-STYLE.md: 1 November, 16 Oct 2026), so its UI locale is en-GB.
const en = createFormatters('en-IE', 'en-GB');
const de = createFormatters('de-DE', 'de');

describe('axis dates (ADR-0018)', () => {
  // A chart's two axis dates sit side by side under it, so pt-PT's long date gives way to the locale's own short
  // month there; a language whose date already has one writes the same as `date` (docs/CONTENT-STYLE.md §4).
  it('writes an axis date with the month’s short name in the UI language, its parts unbroken', () => {
    const pt = createAxisDateFormatter('pt-PT');
    const gb = createAxisDateFormatter('en-GB');
    const german = createAxisDateFormatter('de');
    expect(pt('2025-03-01' as CalendarDate)).toBe(nb('1 mar. 2025'));
    expect(pt('2026-12-03' as CalendarDate)).toBe(nb('3 dez. 2026'));
    expect(gb('2025-03-01' as CalendarDate)).toBe(en.date('2025-03-01' as CalendarDate));
    expect(gb('2029-09-01' as CalendarDate)).toBe(nb('1 Sept 2029'));
    expect(german('2026-12-03' as CalendarDate)).toBe(de.date('2026-12-03' as CalendarDate));
    expect(createAxisDateFormatter('en-US')('2025-03-01' as CalendarDate)).toBe(nb('Mar 1, 2025'));
  });
  it('leaves out the day, the year or both, with the month as it stands in the whole date', () => {
    const forms = (uiLocale: string) =>
      ([['year'], ['day'], ['day', 'year']] as const).map((without) =>
        createAxisDateFormatter(uiLocale, without)('2025-09-13' as CalendarDate),
      );
    expect(forms('pt-PT')).toEqual([nb('13 set.'), nb('set. 2025'), 'set.']);
    expect(forms('en-GB')).toEqual([nb('13 Sept'), nb('Sept 2025'), 'Sept']);
    expect(forms('en-US')).toEqual([nb('Sep 13'), nb('Sep 2025'), 'Sep']);
  });
  it('writes a month by its whole name alone, on its first day and its last', () => {
    const names = (uiLocale: string) =>
      ['2026-01-01', '2026-03-31'].map((date) => createMonthNameFormatter(uiLocale)(date as CalendarDate));
    expect(names('pt-PT')).toEqual(['janeiro', 'março']);
    expect(names('en-GB')).toEqual(['January', 'March']);
  });
});
