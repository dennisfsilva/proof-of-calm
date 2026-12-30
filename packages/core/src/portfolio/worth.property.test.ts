import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, money, restartIds, units } from '../../test/builders';
import { fullYears } from '../dates/age';
import {
  compare,
  decimal,
  decimalPlaces,
  isNegative,
  isPositive,
  minus,
  type Price,
  plus,
  product,
  round,
  sum,
  type Units,
  valueAt,
} from '../money/decimal';
import type { Entry } from '../schema/entry';
import type { PriceHistories } from '../schema/prices';
import { heldRecord } from './held';
import { matchingOrder } from './lots';
import { matchUnits } from './matching';
import { type LastCloses, purchaseWorth, purchaseYears, type RecordWorth, recordWorth } from './worth';

// docs/DOMAIN.md §3.18, on records drawn as in held.property.test.ts, over more years. Run once with 20,000 records
// each; the counts here keep them short on CI's runner.
const RUNS = { numRuns: 60 };

const TODAY = date('2026-12-29');
const DAYS = ['2023-02-28', '2024-02-29', '2024-08-10', '2025-02-28', '2025-08-10', '2026-02-28', '2026-08-10'];
const PLACES = ['Kraken', 'Bitvavo', 'Ledger'] as const;

const drawn = fc.record({
  kind: fc.constantFrom('extra', 'extra', 'held', 'sell', 'sell', 'move'),
  coin: fc.constantFrom(BTC.id, BTC.id, ETH.id),
  day: fc.constantFrom(...DAYS),
  createdAt: fc.constantFrom('2026-09-01T09:00:00+00:00', '2026-09-02T09:00:00+00:00'),
  quantity: fc.constantFrom('0.10', '0.5', '1', '1.1', '3', '0.12345678'),
  amount: fc.constantFrom('0.01', '49.9963', '30', '100', '200.01', '10.005'),
  /** A `held` entry's cost. */
  cost: fc.constantFrom('25.5005', '0', null),
  fee: fc.constantFrom(null, '0', '1', '0.1275'),
  venue: fc.constantFrom(...PLACES, null),
  to: fc.constantFrom(0, 1),
  /** The share of a move's units that arrives. */
  arrives: fc.constantFrom('1', '0.9', '0.5'),
});
type Drawn = typeof drawn extends fc.Arbitrary<infer T> ? T : never;

function entryOf({ kind, coin, day, createdAt, quantity, amount, cost, fee, venue, to, arrives }: Drawn): Entry {
  const common = { coin, date: date(day), createdAt: instant(createdAt), units: units(quantity), venue };
  if (kind === 'move') {
    const received = product<Units>(units(quantity), units(arrives));
    return aMove({ ...common, received, to: PLACES.filter((place) => place !== venue)[to] as string });
  }
  if (kind === 'held') return anEntry({ ...common, kind, slot: null, amount: cost === null ? null : money(cost) });
  return anEntry({ ...common, kind, slot: null, amount: money(amount), fee: fee === null ? null : money(fee) });
}

const record = fc.array(drawn, { minLength: 1, maxLength: 12 }).map((shapes) => {
  restartIds();
  return shapes.map(entryOf);
});
const context = fc.record({
  lotScope: fc.constantFrom('global' as const, 'per-venue' as const),
  lotRule: fc.constantFrom('fifo' as const, 'lifo' as const),
});
type Context = typeof context extends fc.Arbitrary<infer T> ? T : never;

const close = fc.constantFrom(null, '0.0000123', '0.25', '10.004', '45886.13', '94321.55');
const closes = fc.record({ BTC: close, ETH: close }).map(
  (prices): LastCloses => ({
    currency: 'EUR',
    coins: Object.fromEntries(
      Object.entries(prices).flatMap(([coin, price]) => (price === null ? [] : [[coin, decimal<Price>(price)]])),
    ),
  }),
);
/** A close for every day on which a purchase of `DAYS` completes a year. */
const HISTORIES: PriceHistories = {
  currency: 'EUR',
  coins: {
    [BTC.id]: [...new Set(DAYS.flatMap((day) => fullYears(date(day), TODAY).map((year) => year.date)))]
      .sort()
      .map((day, index) => [day, decimal<Price>(`${index + 1}.005`)]),
  },
};

/** Bitcoin's entries without those that take units its purchases do not hold on their day. */
function covered(entries: readonly Entry[], { lotScope, lotRule }: Context): readonly Entry[] {
  const kept: Entry[] = [];
  for (const entry of entries.filter((each) => each.coin === BTC.id).sort(matchingOrder)) {
    kept.push(entry);
    if (isPositive(matchUnits(kept, BTC.id, lotScope, lotRule).unmatchedUnits)) kept.pop();
  }
  return kept;
}

/** Each purchase's years up to `today`, those without a year too. */
const yearsOf = (entries: readonly Entry[], how: Context, today = TODAY) =>
  heldRecord(entries, how, 'EUR').coins.flatMap(({ purchases }) =>
    purchases.map((each) => ({ id: each.id, years: purchaseYears(each, HISTORIES, 'EUR', today) })),
  );

const OUTCOMES: { readonly [name: string]: (worth: RecordWorth) => boolean } = {
  'a coin is left out of a total': ({ value, missing }) => value !== null && missing.length > 0,
  'nothing held has a price': ({ value }) => value === null,
  'units of known and of unknown cost stand together': ({ coins }) =>
    coins.some(({ unknownUnits, average }) => isPositive(unknownUnits) && average !== null),
  'both coins count': ({ coins }) => coins.filter(({ value }) => value !== null && isPositive(value)).length === 2,
  'a coin is sold out beside one held': ({ coins }) =>
    coins.some((coin) => coin.units === '0') && coins.some((coin) => coin.units !== '0'),
};

describe('recordWorth (docs/DOMAIN.md §3.18)', () => {
  it("adds up to the coins' values and differences, over the coins it does not name as missing", () => {
    fc.assert(
      fc.property(record, context, closes, (entries, how, last) => {
        const all = recordWorth(heldRecord(entries, how, 'EUR'), last, 'EUR');
        expect(all.coins.filter((coin) => coin.value === null).map((coin) => coin.coin)).toEqual(all.missing);
        const counted = all.coins.filter((coin) => !all.missing.includes(coin.coin));
        expect(sum(counted.flatMap((coin) => coin.value ?? []))).toBe(all.value ?? '0');
        expect(sum(counted.flatMap((coin) => coin.difference ?? []))).toBe(all.difference ?? '0');
        expect(sum(counted.map((coin) => coin.invested))).toBe(all.against);
      }),
      RUNS,
    );
  });

  it('divides every value into what units of known and of unknown cost are worth, to the cent', () => {
    fc.assert(
      fc.property(record, context, closes, (entries, how, last) => {
        const held = heldRecord(entries, how, 'EUR');
        const all = recordWorth(held, last, 'EUR');
        const purchases = held.coins.flatMap((coin) => coin.purchases);
        for (const worth of [all, ...all.coins, ...purchases.map((each) => purchaseWorth(each, last, 'EUR'))]) {
          const { value, knownValue, unknownValue } = worth;
          expect([knownValue === null, unknownValue === null]).toEqual([value === null, value === null]);
          expect(plus(knownValue ?? money('0'), unknownValue ?? money('0'))).toBe(value ?? '0');
          expect([knownValue, unknownValue].filter((each) => each !== null && isNegative(each))).toEqual([]);
        }
        for (const { units: total, unknownUnits, price, invested, difference, ...coin } of all.coins) {
          if (coin.value === null) continue;
          const known = price === null ? money('0') : valueAt(minus(total, unknownUnits), price);
          expect(coin.knownValue).toBe(round(known, 2, 'half-even'));
          expect(coin.knownValue).toBe(plus(invested, difference ?? money('0')));
        }
        expect(all.knownValue ?? '0').toBe(sum(all.coins.flatMap((coin) => coin.knownValue ?? [])));
        expect(all.unknownValue ?? '0').toBe(sum(all.coins.flatMap((coin) => coin.unknownValue ?? [])));
      }),
      RUNS,
    );
  });

  it('is worth what was invested and the difference when every cost and every price is known', () => {
    fc.assert(
      fc.property(record, context, closes, (entries, how, last) => {
        const held = heldRecord(
          entries.filter((entry) => entry.kind === 'move' || entry.amount !== null),
          how,
          'EUR',
        );
        const coins = { [BTC.id]: decimal<Price>('45886.13'), [ETH.id]: decimal<Price>('2500.5'), ...last.coins };
        const { value, difference } = recordWorth(held, { ...last, coins }, 'EUR');
        expect(minus(value ?? money('-1'), difference ?? money('0'))).toBe(held.invested);
      }),
      RUNS,
    );
  });

  it('is drawn records in which every rule is used', () => {
    const worths = fc
      .sample(fc.tuple(record, context, closes), { numRuns: 400, seed: 20261229 })
      .map(([entries, how, last]) => recordWorth(heldRecord(entries, how, 'EUR'), last, 'EUR'));
    for (const [name, happens] of Object.entries(OUTCOMES)) expect(worths.some(happens), name).toBe(true);
  });
});

describe('purchaseYears (docs/DOMAIN.md §3.18)', () => {
  it('never has more units in a year than in the one before, nor more than were bought', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        for (const { id, years } of yearsOf(entries, how)) {
          const bought = entries.find((entry) => entry.id === id)?.units as Units;
          const held = [bought, ...years.map((year) => year.units)];
          expect(held.filter((each, index) => compare(each, held[index - 1] ?? bought) > 0)).toEqual([]);
          expect(years.map((year) => year.years)).toEqual(years.map((_, index) => index + 1));
        }
      }),
      RUNS,
    );
  });

  it('never changes a completed year by what happens after it, when every unit sold was held', () => {
    fc.assert(
      fc.property(record, context, fc.constantFrom(...DAYS), (entries, how, day) => {
        const all = covered(entries, how);
        const upTo = all.filter((entry) => entry.date <= day);
        const known = new Set(upTo.map((entry) => entry.id));
        const later = yearsOf(all, how, date(day)).filter(({ id }) => known.has(id));
        expect(later).toEqual(yearsOf(upTo, how, date(day)));
      }),
      RUNS,
    );
  });

  it('is drawn records with years completed before a sale', () => {
    const how = { lotScope: 'per-venue', lotRule: 'fifo' } as const;
    const records = fc.sample(record, { numRuns: 200, seed: 20261229 }).map((entries) => covered(entries, how));
    const shrinks = records.some((entries) =>
      yearsOf(entries, how).some(({ years: [a, b] }) => b && a?.units !== b.units),
    );
    expect(shrinks).toBe(true);
  });
});

describe('the figures of §3.17 and §3.18', () => {
  it('have no more decimals than the currency, whatever was stored', () => {
    fc.assert(
      fc.property(record, context, closes, (entries, how, last) => {
        const held = heldRecord(entries, how, 'EUR');
        const all = recordWorth(held, last, 'EUR');
        const purchases = held.coins.flatMap((coin) => coin.purchases);
        const sales = held.coins.flatMap((coin) => coin.sales);
        const amounts = [
          ...[held, ...held.coins].flatMap(({ invested, outside }) => [invested, outside]),
          ...purchases.flatMap(({ paid, invested, gone }) => [paid, invested, ...gone.map((each) => each.cost)]),
          ...sales.flatMap(({ paid, received, parts }) => [paid, received, ...parts.map((part) => part.paid)]),
          all.against,
          ...all.coins.map(({ invested }) => invested),
          ...[all, ...all.coins, ...purchases.map((each) => purchaseWorth(each, last, 'EUR'))].flatMap(
            ({ value, knownValue, unknownValue, difference }) => [value, knownValue, unknownValue, difference],
          ),
          ...purchases.flatMap((each) => purchaseYears(each, HISTORIES, 'EUR', TODAY).map((year) => year.value)),
        ];
        expect(amounts.filter((amount) => amount !== null && decimalPlaces(amount) > 2)).toEqual([]);
      }),
      RUNS,
    );
  });

  it('are the same whatever the order the entries are stored in', () => {
    fc.assert(
      fc.property(
        record.chain((entries) =>
          fc.tuple(fc.constant(entries), fc.shuffledSubarray(entries, { minLength: entries.length })),
        ),
        context,
        closes,
        ([entries, other], how, last) => {
          const worth = (stored: Entry[]) => recordWorth(heldRecord(stored, how, 'EUR'), last, 'EUR');
          expect(worth(other)).toEqual(worth(entries));
          expect(yearsOf(other, how)).toEqual(yearsOf(entries, how));
        },
      ),
      RUNS,
    );
  });
});
