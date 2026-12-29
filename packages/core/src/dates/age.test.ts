import { describe, expect, it } from 'vitest';
import { date } from '../../test/builders';
import { ageOn, fullYears, leapYearBefore } from './age';
import { addDays, addYearsClamped } from './calendar';

describe('ageOn (docs/DOMAIN.md §8)', () => {
  it.each([
    // from, on, years, months, days, sinceYear, total
    ['2025-01-31', '2025-02-27', 0, 0, 27, 27, 27],
    ['2025-01-31', '2025-02-28', 0, 1, 0, 28, 28],
    ['2025-01-31', '2025-03-30', 0, 1, 30, 58, 58],
    ['2025-01-31', '2025-03-31', 0, 2, 0, 59, 59],
    ['2025-01-30', '2025-03-29', 0, 1, 29, 58, 58],
    ['2025-01-29', '2025-02-28', 0, 1, 0, 30, 30],
    ['2024-02-29', '2025-02-27', 0, 11, 29, 364, 364],
    ['2024-02-29', '2025-02-28', 1, 0, 0, 0, 365],
    ['2024-02-29', '2025-03-28', 1, 0, 28, 28, 393],
    ['2024-02-29', '2025-03-29', 1, 1, 0, 29, 394],
    ['2024-02-29', '2028-02-28', 3, 11, 30, 365, 1460],
    ['2024-02-29', '2028-02-29', 4, 0, 0, 0, 1461],
    ['2023-01-03', '2026-12-03', 3, 11, 0, 334, 1430],
  ])('from %s on %s: %i years, %i months, %i days', (from, on, years, months, days, sinceYear, total) => {
    expect(ageOn(date(from), date(on))).toEqual({ years, months, days, sinceYear, total });
  });

  it.each(['2026-12-10', '2026-12-09', '2025-01-01'])('is zero on the day itself and before it (%s)', (on) => {
    expect(ageOn(date('2026-12-10'), date(on))).toEqual({ years: 0, months: 0, days: 0, sinceYear: 0, total: 0 });
  });
});

describe('fullYears (docs/DOMAIN.md §8)', () => {
  it('dates each full year from the day of purchase, so 29 February comes back in a leap year', () => {
    expect(fullYears(date('2024-02-29'), date('2028-02-29'))).toEqual([
      { years: 1, date: '2025-02-28' },
      { years: 2, date: '2026-02-28' },
      { years: 3, date: '2027-02-28' },
      { years: 4, date: '2028-02-29' },
    ]);
  });

  it('counts a full year on its day and not the day before', () => {
    expect(fullYears(date('2025-12-10'), date('2026-12-09'))).toEqual([]);
    expect(fullYears(date('2025-12-10'), date('2026-12-10'))).toEqual([{ years: 1, date: '2026-12-10' }]);
  });
});

describe('leapYearBefore (docs/DOMAIN.md §8)', () => {
  it.each([
    ['2023-02-28', '2024-02-28', '2024-02-28', null],
    ['2023-03-01', '2024-02-29', '2024-03-01', 2024],
    ['2024-01-15', '2025-01-14', '2025-01-15', 2024],
    ['2024-02-28', '2025-02-27', '2025-02-28', 2024],
    ['2024-02-29', '2025-02-28', '2025-02-28', null],
    ['2024-03-01', '2025-03-01', '2025-03-01', null],
  ])('bought %s, day 365 on %s, a year old on %s: %s', (acquired, day365, yearOld, leapYear) => {
    expect(addDays(date(acquired), 365)).toBe(day365);
    expect(addYearsClamped(date(acquired), 1)).toBe(yearOld);
    expect(leapYearBefore(date(acquired), 365)).toBe(leapYear);
  });

  it('names no leap year for a rule of another length', () => {
    expect(leapYearBefore(date('2023-03-01'), 364)).toBeNull();
    expect(leapYearBefore(date('2023-03-01'), 366)).toBeNull();
  });
});
