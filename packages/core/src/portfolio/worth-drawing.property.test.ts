import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { anEntry, BTC, date, ETH, money, restartIds, units } from '../../test/builders';
import { WORTH_RANGES } from '../constants';
import { addDays, type CalendarDate, daysBetween, epochDay } from '../dates/calendar';
import {
  abs,
  compare,
  decimal,
  type Money,
  max,
  minus,
  type Price,
  product,
  quotient,
  type Ratio,
  round,
  sum,
} from '../money/decimal';
import { defined } from '../result';
import type { Entry } from '../schema/entry';
import type { PriceHistories, PriceHistory } from '../schema/prices';
import { heldRecord } from './held';
import type { LastCloses } from './worth';
import { type AxisDates, axisDates, moneyLines } from './worth-axis';
import { ageBands } from './worth-bands';
import { worthDays } from './worth-days';
import { worthDrawing } from './worth-drawing';
import { type WorthView, worthView } from './worth-view';

// docs/DOMAIN.md §3.20. The models share no arithmetic with worth-axis.ts and worth-drawing.ts: the lines are looked up
// in a written list of steps, the dates are found by walking every day, and the parts are taken back to amounts.
const RUNS = { numRuns: 300 };
const RECORD_RUNS = { numRuns: 40 };
const SEED = 20261230;

const amount = fc
  .tuple(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 0, max: 7 }), fc.integer({ min: 0, max: 99 }))
  .map(([figures, zeros, cents]) =>
    sum([money(String(BigInt(figures) * 10n ** BigInt(zeros))), decimal<Money>((cents / 100).toFixed(2))]),
  );

/** Every step of the rule, the smallest first, past the highest amount drawn above. */
const STEPS = Array.from({ length: 13 }, (_, zeros) =>
  ['1', '2', ...(zeros === 0 ? [] : ['25']), '5'].map((figures) =>
    money(figures === '25' ? `25${'0'.repeat(zeros - 1)}` : `${figures}${'0'.repeat(zeros)}`),
  ),
).flat();

describe('moneyLines (docs/DOMAIN.md §3.20)', () => {
  it('gives 1 to `most` lines, each whole and each different, of which only the last reaches the amount', () => {
    fc.assert(
      fc.property(amount, fc.integer({ min: 1, max: 8 }), (highest, most) => {
        const lines = moneyLines(highest, most);
        expect(lines.length).toBeGreaterThanOrEqual(1);
        expect(lines.length).toBeLessThanOrEqual(most);
        expect(lines.filter((line) => !/^[1-9]\d*$/.test(line))).toEqual([]);
        expect(new Set(lines).size).toBe(lines.length);
        expect(lines.map((line) => compare(line, highest) >= 0)).toEqual(
          lines.map((_, index) => index === lines.length - 1),
        );
      }),
      RUNS,
    );
  });

  it('takes the smallest step of which `most` reach the amount', () => {
    fc.assert(
      fc.property(amount, fc.integer({ min: 1, max: 8 }), (highest, most) => {
        const lines = moneyLines(highest, most);
        const step = STEPS.find((each) => compare(product<Money>(each, decimal<Ratio>(String(most))), highest) >= 0);
        expect(lines).toEqual(lines.map((_, index) => product(defined(step, 'step'), decimal<Ratio>(`${index + 1}`))));
      }),
      RUNS,
    );
  });
});

const span = fc.oneof(
  fc.constantFrom(0, 1, 44, 45, 46, 47, 699, 700, 701, 702),
  fc.integer({ min: 0, max: 800 }),
  fc.integer({ min: 700, max: 6000 }),
);
const axis = fc
  .tuple(fc.integer({ min: 0, max: 1500 }), span)
  .map(([after, days]) => ({ days, today: addDays(date('2024-01-01'), after) }))
  .map(({ days, today }) => ({ days, today, from: addDays(today, -days) }));

const everyDay = (from: CalendarDate, today: CalendarDate) =>
  Array.from({ length: daysBetween(from, today) + 1 }, (_, index) => addDays(from, index));

/** How far one date lies after another, in the unit that the axis names. */
const APART = {
  year: (a: CalendarDate, b: CalendarDate) => Number(b.slice(0, 4)) - Number(a.slice(0, 4)),
  month: (a: CalendarDate, b: CalendarDate) => APART.year(a, b) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)),
  day: daysBetween,
} as const;

function takenBy({ dates }: AxisDates, step: number): readonly CalendarDate[] {
  return dates.filter(({ place }) => place % step === 0).map((each) => each.date);
}

describe('axisDates (docs/DOMAIN.md §3.20)', () => {
  it('names each first of January, each first of a month or each day of the range', () => {
    fc.assert(
      fc.property(axis, ({ from, today, days }) => {
        const all = everyDay(from, today);
        const firsts = all.filter((day) => day.endsWith('-01') && day !== from);
        const years = all.filter((day) => day.endsWith('-01-01'));
        const kind = days > 700 ? 'year' : days > 45 ? 'month' : 'day';
        const drawn = axisDates(from, today);
        expect(drawn.kind).toBe(kind);
        expect(drawn.dates.map((each) => each.date)).toEqual({ year: years, month: firsts, day: all }[kind]);
        expect(drawn.dates.length).toBeGreaterThan(0);
      }),
      RUNS,
    );
  });

  it('takes dates that are evenly spaced for every step, with the newest year or day among them', () => {
    fc.assert(
      fc.property(axis, ({ from, today }) => {
        const drawn = axisDates(from, today);
        expect(takenBy(drawn, defined(drawn.steps[0], 'step'))).toEqual(drawn.dates.map((each) => each.date));
        for (const step of drawn.steps) {
          const taken = takenBy(drawn, step);
          const gaps = taken.slice(1).map((day, index) => APART[drawn.kind](defined(taken[index], 'date'), day));
          expect(gaps.filter((gap) => gap !== step)).toEqual([]);
          if (drawn.kind !== 'month') expect(taken.at(-1)).toBe(drawn.dates.at(-1)?.date);
          else expect(taken.filter((day) => (Number(day.slice(5, 7)) - 1) % step !== 0)).toEqual([]);
        }
      }),
      RUNS,
    );
  });
});

const FIRST = date('2024-12-20');
const TODAY = date('2026-12-30');

const entry = fc
  .record({
    kind: fc.constantFrom('extra' as const, 'held' as const, 'held' as const, 'sell' as const),
    coin: fc.constantFrom(BTC.id, ETH.id),
    after: fc.constantFrom(0, 1, 10, 200, 373, 500, 700, 739, 740, 745),
    quantity: fc.constantFrom('0.001', '0.5', '1.1', '0.12345678'),
    cost: fc.constantFrom('25.5', '1000', null),
  })
  .map(({ kind, coin, after, quantity, cost }) => ({
    kind,
    coin,
    date: addDays(FIRST, after),
    units: units(quantity),
    amount: kind === 'held' ? cost && money(cost) : money('49.99'),
  }));

const price = fc.constantFrom('0.0000123', '0.25', '10.005', '45886.13').map((value) => decimal<Price>(value));
const history = fc
  .array(fc.oneof({ weight: 6, arbitrary: price }, fc.constant(null)), { minLength: 5, maxLength: 30 })
  .map((closes) =>
    everyDay(FIRST, TODAY).flatMap((day, index): PriceHistory => {
      const close = closes[index % closes.length];
      return close == null ? [] : [[day, close]];
    }),
  );

const world = fc
  .tuple(
    fc.array(entry, { minLength: 1, maxLength: 12 }).map((shapes) => {
      restartIds();
      return shapes.map((shape) => anEntry({ slot: null, ...shape }));
    }),
    fc.tuple(history, history),
    fc.option(price, { freq: 6 }),
    fc.constantFrom(...WORTH_RANGES),
    fc.constantFrom(2, 4),
  )
  .map(([entries, [btc, eth], last, range, most]) => {
    const histories: PriceHistories = { currency: 'EUR', coins: { [BTC.id]: btc, [ETH.id]: eth } };
    const closes: LastCloses = { currency: 'EUR', coins: last ? { [BTC.id]: last, [ETH.id]: last } : {} };
    return { entries, histories, closes, range, most };
  });
type World = typeof world extends fc.Arbitrary<infer T> ? T : never;

function drawnOf({ entries, histories, closes, range, most }: World, stored: readonly Entry[] = entries) {
  const held = heldRecord([...stored], { lotScope: 'global', lotRule: 'fifo' }, 'EUR');
  const view = worthView(worthDays(held, histories, closes, 'EUR', TODAY), range, FIRST, TODAY);
  const bands = ageBands(held, histories, closes, 'EUR', TODAY)(view.points);
  return { view, bands, drawing: worthDrawing(view, bands, TODAY, most) };
}

/** A purchase dated after today and no price: nothing to draw. Tried in every run, since few drawn worlds are like it. */
const NO_POINT: World = {
  entries: [anEntry({ slot: null, kind: 'extra', coin: BTC.id, date: addDays(TODAY, 1) })],
  histories: { currency: 'EUR', coins: {} },
  closes: { currency: 'EUR', coins: {} },
  range: 'all',
  most: 2,
};

/** Parts of an axis: every other half step of the sixth place is a tie, and the rest lie anywhere. */
const share = fc.oneof(
  fc.integer({ min: 0, max: 2_000_000 }).map((halves) => decimal<Ratio>((halves / 2_000_000).toFixed(7))),
  fc.integer({ min: 0, max: 10 ** 12 }).map((fine) => decimal<Ratio>((fine / 10 ** 12).toFixed(12))),
);
/** An axis and amounts on it, some in whole cents. The two named ends have ties in whole cents. */
const amountsOnAxis = fc
  .record({
    highest: fc.oneof(amount, fc.constantFrom('20000', '100000').map(money)),
    most: fc.integer({ min: 1, max: 8 }),
    shares: fc.array(fc.tuple(share, fc.constantFrom(2, 20)), { minLength: 1, maxLength: 40 }),
  })
  .map(({ highest, most, shares }) => {
    const top = defined(moneyLines(highest, most).at(-1), 'line');
    const amounts = shares.map(([part, places]) => round(product<Money>(top, part), places, 'down'));
    return { highest, most, top, amounts };
  });

describe('worthDrawing (docs/DOMAIN.md §3.20)', () => {
  it('gives each part exactly as the decimal division does, whatever places the amount has', () => {
    fc.assert(
      fc.property(amountsOnAxis, ({ highest, most, top, amounts }) => {
        const points = amounts.map((value) => ({ date: TODAY, value, against: value, difference: null, moved: false }));
        const steps = [{ date: TODAY, against: highest }];
        const view: WorthView = { from: TODAY, pace: 'day', points, highest: null, steps };
        const shape = worthDrawing(view, [{ years: 0, values: amounts }], TODAY, most)?.shape;
        const parts = amounts.map((value) => Number(quotient<Ratio>(value, top, 6, 'half-even')));
        expect(shape?.points.map((point) => point.value)).toEqual(parts);
        expect(shape?.bands[0]?.values).toEqual(parts);
      }),
      RUNS,
    );
  });

  it('gives parts of the axis that are the amounts again, to half a millionth of it', () => {
    fc.assert(
      fc.property(world, (one) => {
        const { view, bands, drawing } = drawnOf(one);
        if (drawing === null) {
          // Without its value: a property that returns anything but true or nothing fails, whatever was expected.
          expect(view.points).toEqual([]);
          return;
        }
        const { shape, lines } = drawing;
        const top = defined(lines.at(-1), 'line').amount;
        const most = product<Money>(top, decimal<Ratio>('0.0000005'));
        const pairs: readonly (readonly [number | undefined, Money])[] = [
          ...view.points.map(({ value }, index) => [shape.points[index]?.value, value] as const),
          ...view.steps.map(({ against }, index) => [shape.steps[index]?.against, against] as const),
          ...bands.flatMap(({ values }, band) =>
            values.map((value, index) => [shape.bands[band]?.values[index], value] as const),
          ),
          ...lines.map((line) => [line.at, line.amount] as const),
        ];
        const wrong = pairs.filter(([part, value]) => {
          if (part === undefined || part < 0 || part > 1) return true;
          return compare(abs(minus(product<Money>(top, decimal<Ratio>(part.toFixed(6))), value)), most) > 0;
        });
        expect(wrong).toEqual([]);
        expect(lines.at(-1)?.at).toBe(1);
        const reached = max(money('0'), ...view.points.map(({ value }) => value), ...view.steps.map((s) => s.against));
        expect(lines.map((line) => line.amount)).toEqual(moneyLines(reached, one.most));
      }),
      { ...RECORD_RUNS, examples: [[NO_POINT]] },
    );
  });

  it("has bands that add up to each point's part within 0.00001", () => {
    fc.assert(
      fc.property(world, (one) => {
        const shape = drawnOf(one).drawing?.shape;
        const off = (shape?.points ?? []).filter(({ value }, index) => {
          const total = (shape?.bands ?? []).reduce((parts, { values }) => parts + defined(values[index], 'part'), 0);
          return Math.abs(total - value) > 0.00001;
        });
        expect(off).toEqual([]);
      }),
      RECORD_RUNS,
    );
  });

  it('stands every date between the two ends, today at the right one, and names the highest point', () => {
    fc.assert(
      fc.property(world, (one) => {
        const { view, drawing } = drawnOf(one);
        if (drawing === null) return;
        const { shape, highest, dates } = drawing;
        expect(shape.to).toBe(epochDay(TODAY));
        expect(shape.from).toBeLessThan(shape.to);
        const days = [...shape.points, ...shape.steps, ...dates.all].map((each) => each.day);
        expect(days.filter((day) => day < shape.from || day > shape.to)).toEqual([]);
        expect(shape.points.map((point) => addDays(date('1970-01-01'), point.day))).toEqual(
          view.points.map((point) => point.date),
        );
        expect(highest === null ? null : view.points[highest.at]).toEqual(view.highest);
      }),
      RECORD_RUNS,
    );
  });

  it('is the same whatever the order the entries are stored in', () => {
    fc.assert(
      fc.property(
        world.chain((one) =>
          fc.tuple(fc.constant(one), fc.shuffledSubarray(one.entries, { minLength: one.entries.length })),
        ),
        ([one, stored]) => {
          expect(drawnOf(one, stored).drawing).toEqual(drawnOf(one).drawing);
        },
      ),
      RECORD_RUNS,
    );
  });

  it('is drawn records in which every rule is used', () => {
    const all = fc.sample(world, { numRuns: 100, seed: SEED }).map((one) => drawnOf(one));
    type One = (typeof all)[number];
    const uses: { readonly [name: string]: (each: One) => boolean } = {
      'three bands': ({ bands }) => bands.length > 2,
      years: ({ drawing }) => drawing?.dates.kind === 'year',
      months: ({ drawing }) => drawing?.dates.kind === 'month',
      days: ({ drawing }) => drawing?.dates.kind === 'day',
      'more paid than it was ever worth': ({ view }) =>
        view.steps.some(({ against }) => view.points.every(({ value }) => compare(against, value) > 0)),
      'nothing worth anything': ({ drawing }) => drawing !== null && drawing.highest === null,
      'one line': ({ drawing }) => drawing?.lines.length === 1,
      'four lines': ({ drawing }) => drawing?.lines.length === 4,
    };
    for (const [name, happens] of Object.entries(uses)) expect(all.some(happens), name).toBe(true);
  });
});
