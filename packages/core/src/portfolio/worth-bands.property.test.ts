import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, money, restartIds, units } from '../../test/builders';
import { WORTH_RANGES } from '../constants';
import { ageOn } from '../dates/age';
import { addDays } from '../dates/calendar';
import { closeDated } from '../market/snapshot';
import {
  decimal,
  isNegative,
  type Money,
  minus,
  type Price,
  product,
  round,
  sum,
  type Units,
  valueAt,
} from '../money/decimal';
import type { Entry } from '../schema/entry';
import type { PriceHistories, PriceHistory } from '../schema/prices';
import { type HeldRecord, heldRecord } from './held';
import type { LastCloses } from './worth';
import { type AgeBand, ageBands } from './worth-bands';
import { type WorthDay, worthDays } from './worth-days';
import { worthView } from './worth-view';

// docs/DOMAIN.md §3.20, on uneven records over two years. The model asks each day what the purchases of so many years
// or more are worth together, in decimals, and shares no arithmetic with worth-bands.ts.
const RUNS = { numRuns: 40 };
const SEED = 20261230;

const FIRST = date('2024-12-20');
const TODAY = date('2026-12-29');
/** Around the days on which a purchase completes a year, and after today. */
const DAYS = [0, 1, 9, 10, 100, 373, 374, 375, 500, 700, 734, 738, 739, 740].map((after) => addDays(FIRST, after));

const drawn = fc.record({
  kind: fc.constantFrom('extra', 'extra', 'held', 'held', 'sell', 'move'),
  coin: fc.constantFrom(BTC.id, BTC.id, ETH.id),
  day: fc.constantFrom(...DAYS),
  createdAt: fc.constantFrom('2026-09-01T09:00:00+00:00', '2026-09-02T09:00:00+00:00'),
  quantity: fc.constantFrom('0.001', '0.5', '1', '1.1', '3', '0.12345678'),
  cost: fc.constantFrom('25.5005', '100', null),
  venue: fc.constantFrom('Kraken', null),
  arrives: fc.constantFrom('1', '0.9', '0'),
});
type Drawn = typeof drawn extends fc.Arbitrary<infer T> ? T : never;

function entryOf({ kind, coin, day, createdAt, quantity, cost, venue, arrives }: Drawn): Entry {
  const common = { coin, date: day, createdAt: instant(createdAt), units: units(quantity), venue };
  if (kind === 'move') return aMove({ ...common, received: product<Units>(units(quantity), units(arrives)), to: 'W' });
  const amount = kind === 'held' ? cost && money(cost) : money('49.9963');
  return anEntry({ ...common, kind, slot: null, amount });
}

const price = fc.constantFrom('0.0000123', '0.25', '10.005', '100', '45886.13').map((value) => decimal<Price>(value));
/** Closes that repeat from a day on, some of them missing. */
const history = fc
  .tuple(
    fc.constantFrom(0, 0, 0, 300, 735, 2000),
    fc.array(fc.oneof({ weight: 6, arbitrary: price }, fc.constant(null)), { minLength: 5, maxLength: 30 }),
  )
  .map(([after, closes]) =>
    Array.from({ length: 739 }, (_, index) => index).flatMap((index): PriceHistory => {
      const close = closes[index % closes.length];
      return index < after || close == null ? [] : [[addDays(FIRST, index), close]];
    }),
  );
const last = fc.option(price, { freq: 6 });

const world = fc
  .tuple(
    fc.array(drawn, { minLength: 1, maxLength: 14 }).map((shapes) => {
      restartIds();
      return shapes.map(entryOf);
    }),
    fc.constantFrom('fifo' as const, 'lifo' as const),
    fc.tuple(history, history),
    fc.tuple(last, last),
    fc.constantFrom(...WORTH_RANGES),
  )
  .map(([entries, lotRule, [btc, eth], [lastBtc, lastEth], range]) => {
    const histories: PriceHistories = { currency: 'EUR', coins: { [BTC.id]: btc, [ETH.id]: eth } };
    const closes: LastCloses = {
      currency: 'EUR',
      coins: { ...(lastBtc && { [BTC.id]: lastBtc }), ...(lastEth && { [ETH.id]: lastEth }) },
    };
    return { entries, lotRule, histories, closes, range };
  });
type World = typeof world extends fc.Arbitrary<infer T> ? T : never;

function drawnOf({ entries, lotRule, histories, closes, range }: World) {
  const held = heldRecord(entries, { lotScope: 'global', lotRule }, 'EUR');
  const worth = worthDays(held, histories, closes, 'EUR', TODAY);
  const { points } = worthView(worth, range, FIRST, TODAY);
  return { held, points, bands: ageBands(held, histories, closes, 'EUR', TODAY)(points) };
}

/** What the units of the purchases held for `years` full years or more today are worth on a day, coin by coin. */
function heldFor(years: number, held: HeldRecord, { histories, closes }: World, day: WorthDay): Money {
  const isToday = day.date === TODAY;
  return sum(
    held.coins.map(({ coin, purchases }) => {
      const close = isToday ? closes.coins[coin] : closeDated(histories.coins[coin] ?? [], day.date);
      const left = purchases
        .filter((purchase) => ageOn(purchase.date, TODAY).years >= years && (isToday || purchase.date <= day.date))
        .map((purchase) => {
          const gone = purchase.gone.filter((leaving) => isToday || leaving.date <= day.date);
          return minus(purchase.units, sum(gone.map((leaving) => leaving.units)));
        });
      return close ? round(valueAt(sum(left), close), 2, 'half-even') : money('0');
    }),
  );
}
const at = (values: readonly Money[] | undefined, index: number) => values?.[index] ?? money('0');

function model(held: HeldRecord, one: World, points: readonly WorthDay[]): readonly AgeBand[] {
  const atLeast = [0, 1, 2, 3].map((years) => points.map((day) => heldFor(years, held, one, day)));
  return [2, 1, 0]
    .map((years) => ({
      years,
      values: points.map((_, index) => minus(at(atLeast[years], index), at(atLeast[years + 1], index))),
    }))
    .filter(({ values }) => values.some((value) => value !== '0'));
}

describe('ageBands (docs/DOMAIN.md §3.20)', () => {
  it('adds up to the value of each point to the cent, and no band is below zero', () => {
    fc.assert(
      fc.property(world, (one) => {
        const { points, bands } = drawnOf(one);
        const totals = points.map((_, index) => sum(bands.map(({ values }) => at(values, index))));
        expect(totals).toEqual(points.map((point) => point.value));
        expect(bands.flatMap(({ values }) => values).filter(isNegative)).toEqual([]);
      }),
      RUNS,
    );
  });

  it('is what the purchases of so many years or more are worth, less those of more', () => {
    fc.assert(
      fc.property(world, (one) => {
        const { held, points, bands } = drawnOf(one);
        expect(bands).toEqual(model(held, one, points));
      }),
      RUNS,
    );
  });

  it('is the same whatever the order the entries are stored in', () => {
    fc.assert(
      fc.property(
        world.chain((one) =>
          fc.tuple(fc.constant(one), fc.shuffledSubarray(one.entries, { minLength: one.entries.length })),
        ),
        ([one, entries]) => {
          const { points, bands } = drawnOf(one);
          expect(drawnOf({ ...one, entries })).toMatchObject({ points, bands });
        },
      ),
      RUNS,
    );
  });

  it('is drawn records in which every rule is used', () => {
    const all = fc.sample(world, { numRuns: 100, seed: SEED }).map((one) => ({ one, ...drawnOf(one) }));
    type One = (typeof all)[number];
    const leaves = (kind: string) => (each: One) =>
      each.held.coins.some(({ purchases }) => purchases.some(({ gone }) => gone.some((left) => left.kind === kind)));
    const uses: { readonly [name: string]: (each: One) => boolean } = {
      'three bands or more': ({ bands }) => bands.length > 2,
      'a band sold to nothing': ({ bands }) =>
        bands.some(({ values }) => values.some((value, index) => value === '0' && index > 0 && values[0] !== '0')),
      'units sold': leaves('sale'),
      'units a fee took': leaves('fee'),
      'units left uncovered': leaves('uncovered'),
      'two coins in the headline': ({ one, held }) =>
        held.coins.every(({ coin, heldUnits }) => one.closes.coins[coin] && heldUnits !== '0') &&
        held.coins.length === 2,
      'cents that rounding each band alone would not add up to': ({ one, held, points, bands }) =>
        points.some((day, index) => {
          const alone = bands.map(({ years }) => {
            const only = held.coins.map((each) => ({
              ...each,
              purchases: each.purchases.filter((purchase) => ageOn(purchase.date, TODAY).years === years),
            }));
            return heldFor(0, { ...held, coins: only }, one, day);
          });
          return bands.some(({ values }, band) => values[index] !== alone[band]);
        }),
    };
    for (const [name, happens] of Object.entries(uses)) expect(all.some(happens), name).toBe(true);
  });
});
