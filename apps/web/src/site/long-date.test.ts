import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { longDate } from './long-date';

const NBSP = String.fromCharCode(0xa0);

describe('longDate', () => {
  it('writes the whole name of the month in both languages, joined by spaces that do not break', () => {
    const day = '2027-01-08' as CalendarDate;
    expect(longDate('en')(day)).toBe(['8', 'January', '2027'].join(NBSP));
    expect(longDate('pt-PT')(day)).toBe(['8', 'de', 'janeiro', 'de', '2027'].join(NBSP));
  });

  it('keeps the day of the calendar wherever the computer stands', () => {
    const zone = process.env.TZ;
    try {
      for (const TZ of ['Pacific/Pago_Pago', 'Pacific/Kiritimati']) {
        process.env.TZ = TZ;
        expect(longDate('en')('2026-12-31' as CalendarDate), TZ).toBe(['31', 'December', '2026'].join(NBSP));
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });
});
