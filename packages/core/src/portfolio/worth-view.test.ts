import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { anEntry, BTC, date, money, units } from '../../test/builders';
import { WORTH_MOVES, WORTH_RANGES } from '../constants';
import { addDays, type CalendarDate, daysBetween } from '../dates/calendar';
import { compare, decimal, type Price } from '../money/decimal';
import type { Entry } from '../schema/entry';
import type { PriceHistory } from '../schema/prices';
import { heldRecord } from './held';
import { type WorthDay, type WorthDays, worthDays } from './worth-days';
import { rangesOf, type WorthRange, type WorthView, worthView } from './worth-view';

const TODAY = date('2026-12-29');

/** A point for each day from `from` to today, of one value; `days` changes single days, and null leaves one out. */
function level(from: string, days: { readonly [day: string]: Partial<WorthDay> | null } = {}): WorthDays {
  const first = date(from);
  const all = Array.from({ length: daysBetween(first, TODAY) + 1 }, (_, index) => addDays(first, index));
  return {
    days: all.flatMap((day): WorthDay[] => {
      const change = days[day];
      const usual = { date: day, value: money('50'), against: money('40'), difference: money('10') };
      return change === null ? [] : [{ ...usual, moved: day === first, ...change }];
    }),
    steps: [{ date: first, against: money('40') }],
    later: [],
  };
}
const dates = ({ points }: WorthView) => points.map((point) => point.date);
const all = (from: string, days?: Parameters<typeof level>[1]) =>
  worthView(level(from, days), 'all', date(from), TODAY);

describe('rangesOf (docs/DOMAIN.md §3.20)', () => {
  it('offers a range that begins after the first purchase, and everything always', () => {
    expect(rangesOf(date('2020-01-01'), TODAY)).toEqual(['all', '5y', '3y', '1y', '6m', '1m']);
    expect(rangesOf(date('2021-12-29'), TODAY)).toEqual(['all', '3y', '1y', '6m', '1m']);
    expect(rangesOf(date('2021-12-28'), TODAY)).toEqual(['all', '5y', '3y', '1y', '6m', '1m']);
    expect(rangesOf(date('2026-11-29'), TODAY)).toEqual(['all']);
    expect(rangesOf(date('2026-11-28'), TODAY)).toEqual(['all', '1m']);
    expect(rangesOf(date('2027-01-05'), TODAY)).toEqual(['all']);
  });
});

describe('worthView (docs/DOMAIN.md §3.20)', () => {
  it('begins the months or years before today, clamped, and never before the first purchase', () => {
    const worth = level('2025-01-10');
    const from = (range: WorthRange, today = TODAY) => worthView(worth, range, date('2025-01-10'), today).from;
    expect(WORTH_RANGES.map((range) => from(range))).toEqual([
      '2025-01-10',
      '2025-01-10',
      '2025-01-10',
      '2025-12-29',
      '2026-06-29',
      '2026-11-29',
    ]);
    expect(from('1m', date('2026-03-31'))).toBe('2026-02-28');
  });

  it('begins today when the first purchase is dated after today', () => {
    const worth: WorthDays = { ...level('2026-12-29'), steps: [{ date: TODAY, against: money('40') }] };
    const view = worthView(worth, 'all', date('2027-02-01'), TODAY);
    expect(view.from).toBe(TODAY);
    expect(dates(view)).toEqual([TODAY]);
  });

  it.each([
    ['2025-11-24', 'day', 401],
    ['2025-11-23', 'week', 59],
    ['2021-06-28', 'week', 289],
    ['2021-06-27', 'month', 68],
  ] as const)('from %s to today has a point for each %s: %i', (from, pace, count) => {
    const view = all(from);
    expect(view.pace).toBe(pace);
    expect(view.points).toHaveLength(count);
  });

  it("takes a week's and a month's last day that has a point, on its own date", () => {
    expect(dates(all('2025-10-01', { '2025-10-12': null })).slice(0, 4)).toEqual([
      '2025-10-01',
      '2025-10-05',
      '2025-10-11',
      '2025-10-19',
    ]);
    expect(dates(all('2017-12-05', { '2018-01-31': null })).slice(0, 4)).toEqual([
      '2017-12-05',
      '2017-12-31',
      '2018-01-30',
      '2018-02-28',
    ]);
  });

  it('keeps the highest of every day in the range as a point, the earliest of equal ones', () => {
    const top = { value: money('131.3') };
    const days = { '2022-03-02': { value: money('900') }, '2024-05-15': top, '2024-06-12': top };
    const view = worthView(level('2022-01-01', days), '3y', date('2022-01-01'), TODAY);
    expect(view.pace).toBe('week');
    expect(view.highest?.date).toBe('2024-05-15');
    expect(dates(view)).toContain('2024-05-15');
    expect(dates(view)).not.toContain('2024-06-12');
    // As amounts and not as text, in which 90 comes after 131.3.
    expect(all('2026-12-27', { '2026-12-27': { value: money('90') }, '2026-12-28': top }).highest?.value).toBe('131.3');
  });

  it('has no highest day when nothing was worth anything', () => {
    const nothing = { value: money('0') };
    expect(all('2026-12-28', { '2026-12-28': nothing, '2026-12-29': nothing }).highest).toBeNull();
  });

  it('is empty without a day in the range', () => {
    const none = worthView({ days: [], steps: [], later: [] }, 'all', date('2024-01-01'), TODAY);
    expect(none).toEqual({ from: '2024-01-01', pace: 'week', points: [], highest: null, steps: [] });
  });

  it('keeps a day with a movement and the point before it, up to so many of them in the range', () => {
    // Tuesdays, so that neither the day nor the one before ends a week; the first day moves too.
    const moving = (count: number) =>
      Object.fromEntries(
        Array.from({ length: count }, (_, index) => [addDays(date('2024-01-02'), index * 7), { moved: true }]),
      );
    const usual = all('2023-12-01').points.length;
    const kept = all('2023-12-01', { ...moving(WORTH_MOVES - 1), '2024-01-08': null });
    expect(kept.points).toHaveLength(usual + 2 * (WORTH_MOVES - 1) - 1);
    // Monday the 8th has no point, so the one before the 9th is Sunday's, which ends its week anyway.
    expect(dates(kept).slice(5, 12)).toEqual([
      '2023-12-31',
      '2024-01-01',
      '2024-01-02',
      '2024-01-07',
      '2024-01-09',
      '2024-01-14',
      '2024-01-15',
    ]);
    // With the first day's, one too many; three years back the first day is out of the range and leaves just enough.
    const most = moving(WORTH_MOVES);
    expect(all('2023-12-01', most).points).toHaveLength(usual);
    const back = (days: Parameters<typeof level>[1]) =>
      worthView(level('2023-12-01', days), '3y', date('2023-12-01'), TODAY).points.length;
    expect(back(most)).toBe(back({}) + 2 * WORTH_MOVES);
  });

  it('counts only the movements in the range', () => {
    const early = Object.fromEntries(
      Array.from({ length: 60 }, (_, index) => [addDays(date('2022-01-04'), index * 7), { moved: true }]),
    );
    const view = worthView(
      level('2022-01-01', { ...early, '2025-03-12': { moved: true } }),
      '3y',
      date('2022-01-01'),
      TODAY,
    );
    expect(dates(view)).toEqual(expect.arrayContaining(['2025-03-11', '2025-03-12']));
  });

  it('begins the steps with what had been paid by the first day of the range', () => {
    const steps = [
      { date: date('2024-01-01'), against: money('40') },
      { date: date('2026-02-01'), against: money('60') },
      { date: date('2026-11-29'), against: money('70') },
      { date: date('2026-12-10'), against: money('80') },
    ];
    const worth = { ...level('2024-01-01', { '2026-06-29': null }), steps };
    const stepsOf = (range: WorthRange) => worthView(worth, range, date('2024-01-01'), TODAY).steps;
    expect(stepsOf('all')).toEqual(steps);
    expect(stepsOf('1m')).toEqual(steps.slice(2));
    // The 29th of June has no point; what had been paid by then is known all the same.
    expect(stepsOf('6m')).toEqual([{ date: '2026-06-29', against: '60' }, ...steps.slice(2)]);
    // A record whose first point comes after its first purchase.
    expect(worthView(worth, 'all', date('2023-12-20'), TODAY).steps).toEqual(steps);
  });
});

describe('worthView on records (docs/DOMAIN.md §3.20)', () => {
  const FIRST = date('2020-03-01');
  const entry = (paid: string, quantity: string, day: CalendarDate, kind: Entry['kind']) =>
    anEntry({ kind, slot: null, date: day, amount: money(paid), units: units(quantity) });
  const drawn = fc
    .record({
      reach: fc.constantFrom(20, 380, 700, 2005, 2400),
      moves: fc.array(
        fc.record({
          at: fc.integer({ min: 0, max: 1000 }),
          paid: fc.constantFrom('10', '100.01', '250'),
          quantity: fc.constantFrom('0.1', '1', '0.35'),
          kind: fc.constantFrom('held' as const, 'held' as const, 'sell' as const),
        }),
        { minLength: 1, maxLength: 60 },
      ),
      closes: fc.array(fc.constantFrom('0', '9', '10.004', '100', '45886.13', null), { minLength: 7, maxLength: 40 }),
      range: fc.constantFrom(...WORTH_RANGES),
    })
    .map(({ reach, moves, closes, range }) => {
      const today = addDays(FIRST, reach);
      const entries = moves.map(({ at, paid, quantity, kind }) =>
        entry(paid, quantity, addDays(FIRST, Math.floor((at * reach) / 1000)), kind),
      );
      const history = Array.from({ length: reach }, (_, index) => index).flatMap((index): PriceHistory => {
        const close = closes[index % closes.length];
        return close == null ? [] : [[addDays(FIRST, index), decimal<Price>(close)]];
      });
      return { today, entries, history, range };
    });
  type Drawn = typeof drawn extends fc.Arbitrary<infer T> ? T : never;
  const worthOf = ({ entries, history, today }: Drawn) =>
    worthDays(
      heldRecord(entries, { lotScope: 'global', lotRule: 'fifo' }, 'EUR'),
      { currency: 'EUR', coins: { [BTC.id]: history } },
      { currency: 'EUR', coins: { [BTC.id]: decimal<Price>('77.7') } },
      'EUR',
      today,
    );

  it('draws days of the record as they are, each once and in order, with the first, the last and the highest', () => {
    fc.assert(
      fc.property(drawn, (one) => {
        const worth = worthOf(one);
        const view = worthView(worth, one.range, FIRST, one.today);
        const inRange = worth.days.filter((day) => day.date >= view.from);
        expect(view.points.every((point) => inRange.includes(point))).toBe(true);
        expect(dates(view)).toEqual([...new Set(dates(view))].sort());
        expect(view.points[0]).toBe(inRange[0]);
        expect(view.points.at(-1)).toBe(inRange.at(-1));
        for (const day of inRange) expect(compare(view.highest?.value ?? money('0'), day.value)).not.toBe(-1);
        if (view.highest !== null) expect(view.points).toContain(view.highest);
      }),
      { numRuns: 60 },
    );
  });

  it('gives every point what the last step at or before it says', () => {
    fc.assert(
      fc.property(drawn, (one) => {
        const { from, points, steps } = worthView(worthOf(one), one.range, FIRST, one.today);
        expect(steps.every((step) => step.date >= from)).toBe(true);
        for (const { date: day, against } of points)
          expect(steps.findLast((step) => step.date <= day)?.against).toBe(against);
      }),
      { numRuns: 60 },
    );
  });
});
