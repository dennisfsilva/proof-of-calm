import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, money, restartIds, units } from '../../test/builders';
import { ageOn } from '../dates/age';
import { decimal, minus, type Price, product, round, sum, type Units, valueAt } from '../money/decimal';
import type { Entry } from '../schema/entry';
import { type HeldRecord, heldRecord } from './held';
import { type LastCloses, recordWorth } from './worth';
import { worthByYear } from './worth-years';

// docs/DOMAIN.md §3.20, on uneven records over four calendar years. The model asks what the purchases up to a year are
// worth together, in decimals, and shares no arithmetic with worth-years.ts.
const RUNS = { numRuns: 150 };
const SEED = 20261230;
const TODAY = date('2026-12-29');

const drawn = fc.record({
  kind: fc.constantFrom('extra', 'extra', 'held', 'held', 'sell', 'move'),
  coin: fc.constantFrom(BTC.id, BTC.id, ETH.id),
  day: fc.constantFrom(
    '2023-03-01',
    '2023-12-30',
    '2024-01-01',
    '2024-12-31',
    '2025-06-01',
    '2026-06-01',
    '2027-01-02',
  ),
  createdAt: fc.constantFrom('2026-09-01T09:00:00+00:00', '2026-09-02T09:00:00+00:00'),
  quantity: fc.constantFrom('0.001', '0.5', '1', '1.1', '3', '0.12345678'),
  cost: fc.constantFrom('25.5005', '100', null),
  venue: fc.constantFrom('Kraken', null),
  arrives: fc.constantFrom('1', '0.9', '0'),
});
type Drawn = typeof drawn extends fc.Arbitrary<infer T> ? T : never;

function entryOf({ kind, coin, day, createdAt, quantity, cost, venue, arrives }: Drawn): Entry {
  const common = { coin, date: date(day), createdAt: instant(createdAt), units: units(quantity), venue };
  if (kind === 'move') return aMove({ ...common, received: product<Units>(units(quantity), units(arrives)), to: 'W' });
  const amount = kind === 'held' ? cost && money(cost) : money('49.9963');
  return anEntry({ ...common, kind, slot: null, amount });
}

const last = fc.option(
  fc.constantFrom('0.0000123', '0.25', '10.005', '100', '45886.13').map((value) => decimal<Price>(value)),
  { freq: 5 },
);
const world = fc
  .tuple(
    fc.array(drawn, { minLength: 1, maxLength: 14 }).map((shapes) => {
      restartIds();
      return shapes.map(entryOf);
    }),
    last,
    last,
  )
  .map(([entries, btc, eth]) => {
    const coins = { ...(btc && { [BTC.id]: btc }), ...(eth && { [ETH.id]: eth }) };
    return { entries, closes: { currency: 'EUR', coins } satisfies LastCloses as LastCloses };
  });

const recordOf = (entries: readonly Entry[]) => heldRecord(entries, { lotScope: 'global', lotRule: 'fifo' }, 'EUR');

/** The rows by filtering the purchases once per year, a value being what is held up to the year less that before it. */
function model(record: HeldRecord, closes: LastCloses) {
  const priced = record.coins.filter(({ coin }) => closes.coins[coin] !== undefined);
  const upTo = (year: number) =>
    sum(
      priced.map(({ coin, purchases }) => {
        const held = purchases.filter((purchase) => Number(purchase.date.slice(0, 4)) <= year);
        return round(
          valueAt(sum(held.map((each) => each.heldUnits)), closes.coins[coin] ?? decimal('0')),
          2,
          'half-even',
        );
      }),
    );
  return [2023, 2024, 2025, 2026, 2027].flatMap((year) => {
    const own = priced
      .flatMap(({ purchases }) => purchases)
      .filter((purchase) => purchase.date.startsWith(`${year}-`) && purchase.heldUnits !== '0');
    if (own.length === 0) return [];
    return {
      year,
      years: Math.max(...own.map((purchase) => ageOn(purchase.date, TODAY).years)),
      purchases: own.length,
      unknown: own.filter(({ invested }) => invested === null).length,
      invested: sum(own.map(({ invested }) => invested ?? money('0'))),
      value: minus(upTo(year), upTo(year - 1)),
    };
  });
}

describe('worthByYear (docs/DOMAIN.md §3.20)', () => {
  it('adds up to what the headline counts, in every column', () => {
    fc.assert(
      fc.property(world, ({ entries, closes }) => {
        const record = recordOf(entries);
        const table = worthByYear(record, closes, 'EUR', TODAY);
        if (table === null) return;
        const { against, value } = recordWorth(record, closes, 'EUR');
        expect(table).toMatchObject({ invested: against, value });
        expect(sum(table.rows.map((row) => row.invested))).toBe(against);
        expect(sum(table.rows.map((row) => row.value))).toBe(value);
      }),
      RUNS,
    );
  });

  it('is what the purchases up to each year are worth, less those up to the year before', () => {
    fc.assert(
      fc.property(world, ({ entries, closes }) => {
        const record = recordOf(entries);
        expect(worthByYear(record, closes, 'EUR', TODAY)?.rows ?? []).toEqual(model(record, closes));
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
        ([{ entries, closes }, shuffled]) => {
          const table = worthByYear(recordOf(entries), closes, 'EUR', TODAY);
          expect(worthByYear(recordOf(shuffled), closes, 'EUR', TODAY)).toEqual(table);
        },
      ),
      RUNS,
    );
  });

  it('is drawn records with and without a table, open and closed', () => {
    const tables = fc
      .sample(world, { numRuns: 200, seed: SEED })
      .map(({ entries, closes }) => worthByYear(recordOf(entries), closes, 'EUR', TODAY));
    expect(tables.some((table) => table === null)).toBe(true);
    expect(tables.some((table) => table !== null && table.rows.length > 2)).toBe(true);
    expect(tables.some((table) => table?.rows.some(({ unknown }) => unknown > 0))).toBe(true);
    expect(new Set(tables.map((table) => table?.opens))).toEqual(new Set([undefined, true, false]));
  });
});
