import { sampleRows } from '@proofofcalm/app/lib/sample';
import { ageOn, type CalendarDate } from '@proofofcalm/core';
import { ageShade } from '@proofofcalm/ui/lib/age-shade';
import { describe, expect, it } from 'vitest';
import { EXAMPLE } from './example';

// The example stands right under "Three years". A reader who just saw those purchases must see another one here.

const oldest = sampleRows('threeYears')
  .filter(({ kind }) => kind === 'buy')
  .map(({ date }) => date)
  .toSorted()[0] as CalendarDate;
/** Every shade but the last is one year's, so the two can only meet once both are eleven years old, in 2035. */
const DAYS = ['2027-01-01', '2027-05-04', '2027-05-05', '2028-01-03', '2030-05-05', '2034-12-31'] as CalendarDate[];

describe('the example of one date', () => {
  it('is older than every purchase of the sample above it', () => {
    expect(oldest).toBe('2024-01-03');
    expect(EXAMPLE < oldest).toBe(true);
  });

  it.each(DAYS)('has another shade than the oldest of them on %s', (today) => {
    const shade = (date: CalendarDate) => ageShade(ageOn(date, today).years).field;
    expect(shade(EXAMPLE)).not.toBe(shade(oldest));
  });

  it('has five marks on its ruler until its next year', () => {
    expect(ageOn(EXAMPLE, '2027-01-01' as CalendarDate).years).toBe(5);
    expect(ageOn(EXAMPLE, '2027-05-04' as CalendarDate).years).toBe(5);
  });
});
