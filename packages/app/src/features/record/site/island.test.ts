import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { createDateFormatter } from './island.ts';

// #126: a date the page writes is kept whole, so a line never breaks between its day, month and year.

describe('the record page’s dates', () => {
  it('holds no plain space (U+0020)', () => {
    const text = createDateFormatter('en-GB')('2026-12-05' as CalendarDate);
    expect(text).toContain('2026');
    expect(text).not.toContain(' ');
  });
});
