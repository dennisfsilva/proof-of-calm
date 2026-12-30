import { describe, expect, it } from 'vitest';
import { date } from '../../test/builders';
import { addDays, weekday } from './calendar';
import { firstWeeks, type WeekDay } from './first-weeks';

const weeks = (first: string, today: string) => {
  const drawn = firstWeeks(date(first), date(today));
  if (drawn === null) throw new Error('The first month is over');
  return drawn.weeks;
};
/** The cells that hold a day. */
const days = (first: string, today: string) => weeks(first, today).flatMap((week) => week.flatMap((day) => day ?? []));
const datesWhere = (cells: readonly WeekDay[], holds: (day: WeekDay) => boolean) =>
  cells.filter(holds).map((day) => day.date);

describe('firstWeeks (docs/DOMAIN.md §8)', () => {
  it.each([
    ['2026-12-31', '2027-01-31'],
    ['2027-01-31', '2027-02-28'],
    ['2028-01-30', '2028-02-29'],
    ['2027-02-01', '2027-03-01'],
  ])('lasts a month from %s, until %s', (first, until) => {
    expect(firstWeeks(date(first), date(first))?.until).toBe(until);
    expect(firstWeeks(date(first), addDays(date(until), -1))?.until).toBe(until);
    expect(firstWeeks(date(first), date(until))).toBeNull();
    expect(firstWeeks(date(first), addDays(date(until), 400))).toBeNull();
  });

  it('is one week without month names while all is one month', () => {
    const plain = { namesMonth: false, today: false, later: false };
    expect(weeks('2026-12-28', '2026-12-30')).toEqual([
      [
        { ...plain, date: '2026-12-28', day: 28 },
        { ...plain, date: '2026-12-29', day: 29 },
        { ...plain, date: '2026-12-30', day: 30, today: true },
        { ...plain, date: '2026-12-31', day: 31, later: true },
        null,
        null,
        null,
      ],
    ]);
  });

  it('leaves out the days of the month before as well while all is one month', () => {
    // 2 December 2026 is a Wednesday.
    const [week] = weeks('2026-12-02', '2026-12-02');
    expect(week?.map((day) => day?.day ?? null)).toEqual([null, 1, 2, 3, 4, 5, 6]);
  });

  it('names the month under the first cell and under each 1st once the days span two', () => {
    const cells = days('2026-12-17', '2027-01-05');
    expect(weeks('2026-12-17', '2027-01-05').map((week) => week.length)).toEqual([7, 7, 7, 7]);
    expect(cells.length).toBe(28);
    expect([cells[0]?.date, cells.at(-1)?.date]).toEqual(['2026-12-14', '2027-01-10']);
    expect(datesWhere(cells, (day) => day.namesMonth)).toEqual(['2026-12-14', '2027-01-01']);
    expect(datesWhere(cells, (day) => day.today)).toEqual(['2027-01-05']);
    expect(datesWhere(cells, (day) => day.later)).toEqual([
      '2027-01-06',
      '2027-01-07',
      '2027-01-08',
      '2027-01-09',
      '2027-01-10',
    ]);
  });

  it('names a third month that only the last week reaches', () => {
    const cells = days('2028-01-30', '2028-02-28');
    expect(datesWhere(cells, (day) => day.namesMonth)).toEqual(['2028-01-24', '2028-02-01', '2028-03-01']);
  });

  it('counts a first purchase after today as today', () => {
    expect(firstWeeks(date('2027-01-09'), date('2026-12-30'))).toEqual(
      firstWeeks(date('2026-12-30'), date('2026-12-30')),
    );
  });

  it('runs from a Monday to a Sunday, day after day, for every first day of two years', () => {
    for (let first = date('2027-01-01'); first < '2029-01-01'; first = addDays(first, 1)) {
      const today = addDays(first, 27);
      const cells = days(first, today);
      const all = weeks(first, today).flat();
      expect(all.length % 7).toBe(0);
      const start = addDays(first, 1 - weekday(first));
      const end = addDays(today, 7 - weekday(today));
      expect(cells.filter((day) => day.date < start || day.date > end)).toEqual([]);
      for (const [index, day] of all.entries()) if (day !== null) expect(day.date).toBe(addDays(start, index));
      expect(cells.some((day) => day.date === first) && cells.some((day) => day.today)).toBe(true);
    }
  });
});
