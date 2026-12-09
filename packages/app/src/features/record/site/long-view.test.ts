import {
  addDays,
  type CalendarDate,
  type CoinId,
  compare,
  dateScale,
  type Money,
  type PriceHistory,
} from '@proofofcalm/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createFormatters } from '../../../lib/format';
import {
  chartGeometry,
  closesEnd,
  gap,
  noWorthReason,
  percent,
  putInOn,
  putInSteps,
  tickDecimals,
  worthSeries,
} from './long-view.ts';
import type { Purchase } from './record.ts';

// The record page's long view (docs/DOMAIN.md §3.11 and §3.14): the money put in as it grew, what the units bought were
// worth on each day the reference closes hold, the gap between the two, and the chart's paths. A missing day is never
// filled (packages/data/DATA-LICENSE.md).

const day = (value: string) => value as CalendarDate;
const money = (value: string) => value as Money;
const BTC = 'BTC' as CoinId;
const ETH = 'ETH' as CoinId;

function purchase(coin: CoinId, paid: string, date: string, units: string | null): Purchase {
  return {
    id: `${coin}-${date}-${paid}`,
    coin,
    paid: money(paid),
    date: day(date),
    units: units as Purchase['units'],
    estimated: true,
    krakenOnly: false,
    fromUsd: false,
  };
}

const history = (...closes: [string, string][]) => closes as unknown as PriceHistory;

const HISTORIES = new Map<CoinId, PriceHistory>([
  [
    BTC,
    history(
      ['2026-01-01', '100'],
      ['2026-01-02', '110'],
      ['2026-01-03', '90'],
      ['2026-01-05', '120'],
      ['2026-01-06', '130'],
    ),
  ],
  [ETH, history(['2026-01-02', '10'], ['2026-01-03', '12'], ['2026-01-04', '11'], ['2026-01-05', '14'])],
]);

describe('putInSteps', () => {
  it('adds each purchase to the total from its own day, one step a day, oldest first', () => {
    const steps = putInSteps([
      purchase(ETH, '20', '2026-01-03', '1.6'),
      purchase(BTC, '50.25', '2026-01-01', '0.5'),
      purchase(BTC, '10.10', '2026-01-03', null),
    ]);
    expect(steps).toEqual([
      { date: '2026-01-01', putIn: '50.25' },
      { date: '2026-01-03', putIn: '80.35' },
    ]);
  });

  it('counts a purchase without units', () => {
    expect(putInSteps([purchase(BTC, '30', '2026-12-08', null)])).toEqual([{ date: '2026-12-08', putIn: '30' }]);
  });

  it('never falls, and its dates rise', () => {
    const purchases = fc.array(
      fc.record({
        amount: fc.integer({ min: 0, max: 10_000_000 }),
        offset: fc.integer({ min: 0, max: 6000 }),
      }),
      { maxLength: 40 },
    );
    fc.assert(
      fc.property(purchases, (drawn) => {
        const steps = putInSteps(
          drawn.map(({ amount, offset }) => purchase(BTC, String(amount), addDays(day('2010-01-01'), offset), '1')),
        );
        steps.slice(1).forEach((step, index) => {
          const before = steps[index];
          expect(before && before.date < step.date).toBe(true);
          expect(before && compare(step.putIn, before.putIn) >= 0).toBe(true);
        });
      }),
      { numRuns: 100 },
    );
  });
});

describe('worthSeries', () => {
  it('values the units held each day at that day’s close, from the first purchase', () => {
    const series = worthSeries(
      [purchase(BTC, '50', '2026-01-02', '0.5'), purchase(ETH, '24', '2026-01-03', '2')],
      HISTORIES,
      day('2026-01-05'),
    );
    expect(series).toEqual([
      { date: '2026-01-02', value: '55' },
      { date: '2026-01-03', value: '69' },
      // 2026-01-04 has no BTC close: the day is left out, never filled.
      { date: '2026-01-05', value: '88' },
    ]);
  });

  it('is zero before the first purchase: no day before it is drawn, and a coin counts from its own day', () => {
    const series = worthSeries([purchase(ETH, '24', '2026-01-04', '2')], HISTORIES, day('2026-01-05'));
    expect(series).toEqual([
      { date: '2026-01-04', value: '22' },
      { date: '2026-01-05', value: '28' },
    ]);
    // ETH has a close on 2026-01-02 and 2026-01-03, but nothing was held then.
    expect(worthSeries([purchase(BTC, '1', '2026-01-03', '1')], HISTORIES, day('2026-01-02'))).toBeNull();
  });

  it('is null when a purchase has no units', () => {
    expect(
      worthSeries(
        [purchase(BTC, '50', '2026-01-02', '0.5'), purchase(BTC, '20', '2026-01-04', null)],
        HISTORIES,
        day('2026-01-06'),
      ),
    ).toBeNull();
  });

  it('is null when a bought coin’s closes are not loaded, or nothing was bought', () => {
    expect(worthSeries([purchase('SOL' as CoinId, '5', '2026-01-02', '1')], HISTORIES, day('2026-01-06'))).toBeNull();
    expect(worthSeries([], HISTORIES, day('2026-01-06'))).toBeNull();
  });

  it('ends at the last close, never at a later day it is asked through', () => {
    const series = worthSeries([purchase(BTC, '50', '2026-01-05', '0.5')], HISTORIES, day('2026-12-08'));
    expect(series?.at(-1)).toEqual({ date: '2026-01-06', value: '65' });
    // ETH's last close is 2026-01-05: the series ends there, not at BTC's 2026-01-06.
    const both = worthSeries(
      [purchase(BTC, '50', '2026-01-05', '0.5'), purchase(ETH, '14', '2026-01-05', '1')],
      HISTORIES,
      day('2026-12-08'),
    );
    expect(both).toEqual([{ date: '2026-01-05', value: '74' }]);
  });
});

describe('gap', () => {
  it('states how far worth is above or below the money put in, in exact cents', () => {
    expect(gap(money('1000.10'), money('1234.567'))).toEqual({ kind: 'above', amount: '234.47' });
    expect(gap(money('0.3'), money('0.1'))).toEqual({ kind: 'below', amount: '0.2' });
    expect(gap(money('12.50'), money('12.5'))).toEqual({ kind: 'even', amount: '0' });
  });

  // The sentence writes the amount in cents, as lib/format's money does (half to even): a gap it would write as €0.00
  // is even, never "€0.00 below".
  const { money: format } = createFormatters('en-GB', 'en-GB');
  const written = (putIn: string, worth: string) => {
    const { kind, amount } = gap(money(putIn), money(worth));
    return { kind, amount: format(amount, 'EUR') };
  };

  it('is even when the gap rounds to no cent as the sentence writes it', () => {
    expect(written('0.01', '0.0059').kind).toBe('even');
    expect(written('100', '100.004').kind).toBe('even');
    expect(written('100', '99.996').kind).toBe('even');
    // Half a cent rounds to the even cent, €0.00, as the money formatter writes it.
    expect(written('100', '100.005').kind).toBe('even');
    expect(written('100', '99.995').kind).toBe('even');
  });

  it('is above or below only with an amount the sentence writes as at least a cent', () => {
    expect(written('100', '100.0051')).toEqual({ kind: 'above', amount: '€0.01' });
    expect(written('100', '100.015')).toEqual({ kind: 'above', amount: '€0.02' });
    expect(written('100', '99.994')).toEqual({ kind: 'below', amount: '€0.01' });
    expect(written('100', '158.79')).toEqual({ kind: 'above', amount: '€58.79' });
  });

  it('is the written worth less the written money put in, so the sentence never says the same of two amounts', () => {
    // Worth 100.015 writes €100.02 and the difference 0.005 writes €0.00: the gap is a cent, not even.
    expect(written('100.01', '100.015')).toEqual({ kind: 'above', amount: '€0.01' });
    expect(written('100.01', '100.005')).toEqual({ kind: 'below', amount: '€0.01' });
  });

  it('never pairs above or below with €0.00, and never even with a cent', () => {
    const tenThousandths = fc.integer({ min: 0, max: 2_000_000 });
    const decimalOf = (n: number) => `${Math.trunc(n / 10_000)}.${String(n % 10_000).padStart(4, '0')}`;
    fc.assert(
      fc.property(tenThousandths, fc.integer({ min: -200, max: 200 }), (putIn, delta) => {
        const [paid, worth] = [decimalOf(putIn), decimalOf(Math.max(0, putIn + delta))];
        const { kind, amount } = written(paid, worth);
        expect(kind === 'even').toBe(amount === '€0.00');
        expect(kind === 'even').toBe(format(money(paid), 'EUR') === format(money(worth), 'EUR'));
      }),
      { numRuns: 200 },
    );
  });
});

describe('putInOn', () => {
  const steps = putInSteps([purchase(BTC, '50', '2026-01-01', '0.5'), purchase(ETH, '20', '2026-01-04', '2')]);

  it('is the money put in up to and including the day, never a later purchase', () => {
    expect(putInOn(steps, day('2026-01-01'))).toBe('50');
    expect(putInOn(steps, day('2026-01-03'))).toBe('50');
    expect(putInOn(steps, day('2026-01-04'))).toBe('70');
    expect(putInOn(steps, day('2027-01-01'))).toBe('70');
  });

  it('is zero before the first purchase', () => {
    expect(putInOn(steps, day('2025-12-31'))).toBe('0');
  });
});

describe('noWorthReason', () => {
  it('names a purchase without units first, whatever the closes', () => {
    const purchases = [purchase(BTC, '50', '2026-01-01', '0.5'), purchase(BTC, '20', '2026-01-07', null)];
    expect(worthSeries(purchases, HISTORIES, day('2026-01-10'))).toBeNull();
    expect(noWorthReason(purchases, HISTORIES)).toBe('noUnits');
    expect(noWorthReason(purchases, new Map())).toBe('noUnits');
  });

  it('names closes not loaded when every purchase has units and a bought coin’s file is missing', () => {
    expect(noWorthReason([purchase(BTC, '50', '2026-01-01', '0.5')], new Map())).toBe('notLoaded');
  });

  it('names no close when every purchase has units and is dated after the last close', () => {
    const purchases = [purchase(BTC, '50', '2026-01-07', '0.5')];
    expect(worthSeries(purchases, HISTORIES, day('2026-01-10'))).toBeNull();
    expect(noWorthReason(purchases, HISTORIES)).toBe('noCloses');
  });

  it('names no close so far when a bought coin’s loaded file holds no day, which has no end date to name', () => {
    const purchases = [purchase(BTC, '50', '2026-01-07', '0.5'), purchase(ETH, '20', '2026-01-08', '2')];
    const histories = new Map([...HISTORIES, [ETH, history()]]);
    expect(worthSeries(purchases, histories, day('2026-01-10'))).toBeNull();
    expect(closesEnd(purchases, histories)).toBeNull();
    expect(noWorthReason(purchases, histories)).toBe('noClosesNone');
  });
});

describe('closesEnd', () => {
  it('is the last day every coin bought has a close on: the earliest of their last close days', () => {
    const btc = purchase(BTC, '50', '2026-01-07', '0.5');
    expect(closesEnd([btc], HISTORIES)).toBe('2026-01-06');
    expect(closesEnd([btc, purchase(ETH, '20', '2026-01-08', '2')], HISTORIES)).toBe('2026-01-05');
  });

  it('reads a file’s days in any order', () => {
    const shuffled = new Map([[BTC, history(['2026-01-04', '1'], ['2026-01-06', '1'], ['2026-01-02', '1'])]]);
    expect(closesEnd([purchase(BTC, '50', '2026-01-07', '0.5')], shuffled)).toBe('2026-01-06');
  });

  it('is null when a bought coin’s closes are not loaded or hold no day', () => {
    const eth = purchase(ETH, '20', '2026-01-08', '2');
    expect(closesEnd([eth], new Map())).toBeNull();
    expect(closesEnd([eth], new Map([[ETH, history()]]))).toBeNull();
  });
});

describe('chartGeometry', () => {
  const VIEW = { width: 300, height: 120 };
  const finite = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

  it('draws both lines on one axis from zero, with finite coordinates', () => {
    const purchases = [purchase(BTC, '50', '2026-01-02', '0.5'), purchase(ETH, '24', '2026-01-03', '2')];
    const steps = putInSteps(purchases);
    const geometry = chartGeometry(steps, worthSeries(purchases, HISTORIES, day('2026-01-06')), VIEW);

    expect(geometry.putInPath).toMatch(/^M[\d. ]+(L[\d. ]+)+$/);
    expect(geometry.worthPath).toMatch(/^M[\d. ]+(L[\d. ]+)+$/);
    for (const value of [...finite(geometry.putInPath), ...finite(geometry.worthPath)]) {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(VIEW.width);
    }
    expect(geometry.yTicks[0]).toEqual({ value: '0', y: VIEW.height });
    expect(geometry.yTicks.every((tick) => tick.y >= 0 && tick.y <= VIEW.height)).toBe(true);
    expect(geometry.xTicks).toEqual([
      { date: '2026-01-02', x: 0 },
      { date: '2026-01-05', x: VIEW.width },
    ]);
  });

  it('holds the put-in line level until the next purchase, then rises at its day', () => {
    const steps = putInSteps([purchase(BTC, '50', '2026-01-01', null), purchase(BTC, '50', '2026-01-03', null)]);
    const geometry = chartGeometry(steps, null, { width: 200, height: 100 });
    const [x0, y0, x1, y1, x2, y2] = finite(geometry.putInPath);
    expect([x0, x1, x2]).toEqual([0, 200, 200]);
    expect(y1).toBe(y0);
    expect(y2).toBeLessThan(y1 ?? 0);
    expect(geometry.worthPath).toBe('');
  });

  // A line with one x position is a level segment across the plot, never a lone moveto that draws nothing.
  const levelAcross = (path: string, width: number) => {
    const [x0, y0, x1, y1, ...rest] = finite(path);
    expect(path).toMatch(/^M[\d. ]+L[\d. ]+$/);
    expect([x0, x1, rest]).toEqual([0, width, []]);
    expect(y1).toBe(y0);
    return y0;
  };

  it('draws a single purchase as a level segment across the plot width', () => {
    const geometry = chartGeometry(putInSteps([purchase(BTC, '30', '2026-12-08', null)]), null, VIEW);
    const y = levelAcross(geometry.putInPath, VIEW.width);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThan(VIEW.height);
    expect(geometry.worthPath).toBe('');
    expect(geometry.xTicks).toEqual([{ date: '2026-12-08', x: VIEW.width / 2 }]);
  });

  it('draws two purchases on one day as one level segment at their total', () => {
    const steps = putInSteps([purchase(BTC, '30', '2026-12-08', null), purchase(ETH, '20', '2026-12-08', null)]);
    const both = levelAcross(chartGeometry(steps, null, VIEW).putInPath, VIEW.width);
    const total = putInSteps([purchase(BTC, '50', '2026-12-08', null)]);
    expect(both).toBe(levelAcross(chartGeometry(total, null, VIEW).putInPath, VIEW.width));
  });

  it('levels both lines across the plot when every purchase and the worth are on one day', () => {
    const purchases = [purchase(BTC, '120', '2026-01-06', '1')];
    const worth = worthSeries(purchases, HISTORIES, day('2026-01-06'));
    expect(worth).toHaveLength(1);
    const geometry = chartGeometry(putInSteps(purchases), worth, VIEW);
    levelAcross(geometry.worthPath, VIEW.width);
    levelAcross(geometry.putInPath, VIEW.width);
    expect(geometry.worthDot).toBeNull();
  });

  // The condition the defect needs: a worth series of one point on a chart that spans several days. Stretching that
  // point across the plot would draw a worth on days that have no close (packages/data/DATA-LICENSE.md).
  it('draws a one-point worth series on a chart of several days as a dot on its own day, no line', () => {
    const purchases = [purchase(BTC, '100', '2026-12-06', '1'), purchase(BTC, '100', '2026-12-08', '1')];
    const closes = new Map<CoinId, PriceHistory>([[BTC, history(['2026-12-06', '100'])]]);
    const worth = worthSeries(purchases, closes, day('2026-12-08'));
    expect(worth).toEqual([{ date: '2026-12-06', value: '100' }]);

    const geometry = chartGeometry(putInSteps(purchases), worth, VIEW);
    expect(geometry.worthPath).toBe('');
    // The axis runs from 0 to 216 (200 put in, padded by 8 %), so 100 sits at 120 − 120 × 100 / 216 ≈ 64.4.
    expect(geometry.worthDot).toEqual({ x: 0, y: 64.4 });
    // The worth that day equals the money put in by then, so the dot sits on the put-in line's first point.
    const [x0, y0] = finite(geometry.putInPath);
    expect([x0, y0]).toEqual([0, 64.4]);
    expect(finite(geometry.putInPath).at(-2)).toBe(VIEW.width);
  });

  it('draws the worth only at the x of a day the worth series holds', () => {
    const START = day('2026-01-01');
    const closes = fc.uniqueArray(
      fc.record({ offset: fc.integer({ min: 0, max: 4000 }), price: fc.integer({ min: 1, max: 100_000 }) }),
      { selector: (close) => close.offset, maxLength: 24 },
    );
    const bought = fc.record({
      coin: fc.constantFrom(BTC, ETH),
      offset: fc.integer({ min: 0, max: 4000 }),
      paid: fc.integer({ min: 1, max: 100_000 }),
      units: fc.integer({ min: 1, max: 50 }),
    });
    const toHistory = (drawn: readonly { offset: number; price: number }[]) =>
      history(...drawn.map(({ offset, price }): [string, string] => [addDays(START, offset), String(price)]));

    fc.assert(
      fc.property(
        closes,
        closes,
        fc.array(bought, { minLength: 1, maxLength: 6 }),
        fc.integer({ min: 0, max: 4500 }),
        (btc, eth, drawn, through) => {
          const histories = new Map([
            [BTC, toHistory(btc)],
            [ETH, toHistory(eth)],
          ]);
          const purchases = drawn.map(({ coin, offset, paid, units }) =>
            purchase(coin, String(paid), addDays(START, offset), String(units)),
          );
          const worth = worthSeries(purchases, histories, addDays(START, through));
          const geometry = chartGeometry(putInSteps(purchases), worth, VIEW);
          const first = geometry.xTicks[0]?.date;
          const end = geometry.xTicks.at(-1)?.date;
          if (worth === null || first === undefined || end === undefined || first === end) {
            // No worth, or the whole chart is one day: there is no day without a close to fill.
            expect(geometry.worthDot).toBeNull();
            if (worth === null) expect(geometry.worthPath).toBe('');
            return;
          }
          const x = dateScale([first, end], [0, VIEW.width]);
          const held = new Set(worth.map((point) => x(point.date)));
          const xs = finite(geometry.worthPath).filter((_, index) => index % 2 === 0);
          for (const each of xs) expect(held.has(each)).toBe(true);
          if (geometry.worthDot !== null) expect(held.has(geometry.worthDot.x)).toBe(true);
          // Exactly one of the two marks is drawn.
          expect(xs.length > 0).toBe(geometry.worthDot === null);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('percent', () => {
  it('writes a viewBox coordinate as a percent of the viewBox, to three places', () => {
    expect(percent(64, 360)).toBe('17.778%');
    expect(percent(0, 196)).toBe('0%');
    expect(percent(196, 196)).toBe('100%');
  });
});

describe('tickDecimals', () => {
  const VIEW = { width: 300, height: 120 };
  const { money: format } = createFormatters('en-GB', 'en-GB');
  const labels = (paid: string) => {
    const { yTicks } = chartGeometry(putInSteps([purchase(BTC, paid, '2026-01-02', null)]), null, VIEW);
    const decimals = tickDecimals(yTicks);
    return yTicks.map((tick) => format(tick.value, 'EUR', { decimals }));
  };

  it('shows cents on every label when a tick is not a whole euro', () => {
    expect(labels('1')).toEqual(['€0.00', '€0.20', '€0.40', '€0.60', '€0.80', '€1.00']);
    expect(labels('2')).toEqual(['€0.00', '€0.50', '€1.00', '€1.50', '€2.00']);
  });

  it('keeps whole euros when every tick is one', () => {
    expect(labels('20')).toEqual(['€0', '€5', '€10', '€15', '€20']);
  });

  it('shows as many decimals as the finest tick holds when a step is below a cent', () => {
    expect(labels('0.01')).toEqual(['€0.000', '€0.002', '€0.004', '€0.006', '€0.008', '€0.010']);
    expect(labels('0.02')).toEqual(['€0.000', '€0.005', '€0.010', '€0.015', '€0.020']);
  });

  it('never writes two ticks of one chart with the same label', () => {
    const tops = ['0.0001', '0.001', '0.003', '0.01', '0.02', '0.05', '0.3', '1', '2', '3.4', '20', '100', '12345.67'];
    for (const top of tops) {
      const written = labels(top);
      expect(new Set(written).size, `${top}: ${written.join(' ')}`).toBe(written.length);
    }
  });
});
