import { describe, expect, it } from 'vitest';
import { date, money } from '../../test/builders';
import { axisDates, moneyLines } from './worth-axis';

describe('moneyLines (docs/DOMAIN.md §3.20)', () => {
  it.each([
    ['0', 2, ['1']],
    ['0.01', 2, ['1']],
    ['1', 2, ['1']],
    ['1.01', 2, ['1', '2']],
    ['3', 2, ['2', '4']],
    // 2.5 is no whole amount.
    ['4.5', 2, ['5']],
    ['45', 2, ['25', '50']],
    ['1000', 2, ['500', '1000']],
    ['1005', 2, ['1000', '2000']],
    ['5043.21', 2, ['5000', '10000']],
    ['5043.21', 4, ['2000', '4000', '6000']],
    ['123456789.01', 2, ['100000000', '200000000']],
  ])('for %s and %i lines at the most, gives %j', (highest, most, lines) => {
    expect(moneyLines(money(highest), most)).toEqual(lines);
  });

  it('refuses fewer than one line', () => {
    expect(() => moneyLines(money('50'), 0)).toThrow(RangeError);
  });
});

describe('axisDates (docs/DOMAIN.md §3.20)', () => {
  const TODAY = date('2026-12-30');
  const dated = (from: string, today = TODAY) => {
    const { kind, dates, steps } = axisDates(date(from), today);
    return { kind, dates: dates.map((each) => [each.date, each.place]), steps };
  };

  it.each([
    [
      '2022-12-15',
      [
        ['2023-01-01', 3],
        ['2024-01-01', 2],
        ['2025-01-01', 1],
        ['2026-01-01', 0],
      ],
      [1, 2, 3, 4],
    ],
    ['2025-01-28', [['2026-01-01', 0]], [1]],
    [
      '2024-01-01',
      [
        ['2024-01-01', 2],
        ['2025-01-01', 1],
        ['2026-01-01', 0],
      ],
      [1, 2, 3],
    ],
  ])('names the years over 700 days, from %s', (from, dates, steps) => {
    expect(dated(from)).toEqual({ kind: 'year', dates, steps });
  });

  it('names the months up to 700 days, each by its place in the year', () => {
    const { kind, dates, steps } = dated('2025-01-29');
    expect(kind).toBe('month');
    expect(dates).toHaveLength(23);
    expect(dates.slice(0, 2)).toEqual([
      ['2025-02-01', 1],
      ['2025-03-01', 2],
    ]);
    expect(dates.slice(10, 12)).toEqual([
      ['2025-12-01', 11],
      ['2026-01-01', 0],
    ]);
    expect(dates.at(-1)).toEqual(['2026-12-01', 11]);
    expect(steps).toEqual([1, 2, 3, 4, 6, 12]);
  });

  it('names the months from 46 days on', () => {
    expect(dated('2026-11-14')).toEqual({ kind: 'month', dates: [['2026-12-01', 11]], steps: [1, 2, 3, 4, 6, 12] });
  });

  it('leaves out the month that begins with the range, and keeps the one that begins today', () => {
    const { dates } = dated('2026-10-01', date('2026-12-01'));
    expect(dates).toEqual([
      ['2026-11-01', 10],
      ['2026-12-01', 11],
    ]);
  });

  it('names every day up to 45 days, counted back from today', () => {
    const { kind, dates, steps } = dated('2026-11-15');
    expect(kind).toBe('day');
    expect(dates).toHaveLength(46);
    expect(dates[0]).toEqual(['2026-11-15', 45]);
    expect(dates.at(-2)).toEqual(['2026-12-29', 1]);
    expect(dates.at(-1)).toEqual(['2026-12-30', 0]);
    expect([steps[0], steps.at(-1), steps.length]).toEqual([1, 46, 46]);
  });

  it('names today alone for a record that begins today', () => {
    expect(dated('2026-12-30')).toEqual({ kind: 'day', dates: [['2026-12-30', 0]], steps: [1] });
  });
});
