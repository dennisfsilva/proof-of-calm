import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, money, restartIds, units } from '../../test/builders';
import { addDays, type CalendarDate, compareDates } from '../dates/calendar';
import {
  compare,
  decimal,
  isNegative,
  isPositive,
  minus,
  plus,
  product,
  round,
  sum,
  type Units,
} from '../money/decimal';
import { cumulativeShares } from '../money/split';
import type { Entry } from '../schema/entry';
import { type HeldOfCoin, heldOfCoin, heldRecord } from './held';
import { heldOnDay } from './held-on-day';
import { heldLots, matchingOrder, matchLots } from './lots';
import { matchUnits } from './matching';
import { purchaseStrip } from './stripes';

// docs/DOMAIN.md §3.17: whatever a record holds, what was paid for its purchases is with the units held, with the
// sales, or named outside. Run once with 20,000 records each; the counts here keep them short on CI's runner.
const RUNS = { numRuns: 60 };

const DAYS = ['2025-01-10', '2025-03-10', '2025-06-10', '2025-09-10', '2026-01-10', '2026-08-10'];
const PLACES = ['Kraken', 'Bitvavo', 'Ledger'] as const;
const QUANTITIES = ['0.10', '0.5', '1', '1.1', '3', '0.12345678'];

const drawn = fc.record({
  kind: fc.constantFrom('extra', 'extra', 'held', 'sell', 'sell', 'move', 'move'),
  coin: fc.constantFrom(BTC.id, BTC.id, BTC.id, ETH.id),
  day: fc.constantFrom(...DAYS),
  // Two moments, so that entries of one day are not always in the order of the array.
  createdAt: fc.constantFrom('2026-09-01T09:00:00+00:00', '2026-09-02T09:00:00+00:00'),
  quantity: fc.constantFrom(...QUANTITIES),
  amount: fc.constantFrom('0.01', '49.9963', '30', '100', '200.01', '10.005'),
  /** A `held` entry's cost when it is not the amount. */
  other: fc.constantFrom('amount', '0', null),
  fee: fc.constantFrom(null, null, '0', '1', '0.1275'),
  venue: fc.constantFrom(...PLACES, null),
  to: fc.constantFrom(0, 1),
  /** The share of a move's units that arrives. */
  arrives: fc.constantFrom('1', '1', '0.9', '0.5', '0.1'),
});
type Drawn = typeof drawn extends fc.Arbitrary<infer T> ? T : never;

function entryOf({ kind, coin, day, createdAt, quantity, amount, other, fee, venue, to, arrives }: Drawn): Entry {
  const common = { coin, date: date(day), createdAt: instant(createdAt), units: units(quantity), venue };
  if (kind === 'move') {
    const received = product<Units>(units(quantity), units(arrives));
    const destination = PLACES.filter((place) => place !== venue)[to] as string;
    return aMove({ ...common, received, to: destination });
  }
  const cost = kind === 'held' && other !== 'amount' ? other : amount;
  return anEntry({
    ...common,
    kind,
    slot: null,
    amount: cost === null ? null : money(cost),
    fee: kind === 'held' || fee === null ? null : money(fee),
  });
}

const record = fc.array(drawn, { minLength: 1, maxLength: 12 }).map((shapes) => {
  restartIds();
  return shapes.map(entryOf);
});
const context = fc.record({
  lotScope: fc.constantFrom('global' as const, 'per-venue' as const),
  lotRule: fc.constantFrom('fifo' as const, 'lifo' as const),
});

/** The record without its network fees and without the sales it has no units for. */
function covered(entries: readonly Entry[]): Entry[] {
  let held = units('0');
  return entries
    .filter((entry) => entry.coin === BTC.id)
    .sort(matchingOrder)
    .flatMap((entry) => {
      if (entry.kind === 'move') return [{ ...entry, received: entry.units }];
      const after = entry.kind === 'sell' ? minus(held, entry.units) : plus(held, entry.units);
      if (isNegative(after)) return [];
      held = after;
      return [entry];
    });
}

/** What can happen in a record: the paths of the rules. */
const OUTCOMES: { readonly [name: string]: (coin: HeldOfCoin) => boolean } = {
  'a purchase has a later part than a fee': ({ purchases }) =>
    purchases.some(({ gone }) => gone.some((each, at) => each.kind === 'sale' && gone[at - 1]?.kind === 'fee')),
  'a purchase holds more than was paid for it': ({ purchases }) =>
    purchases.some(({ paid, invested }) => paid !== null && invested !== null && compare(invested, paid) > 0),
  'a fee takes the last units of a purchase of known cost': ({ purchases }) =>
    purchases.some(({ paid, heldUnits, gone }) => paid && heldUnits === '0' && gone.at(-1)?.kind === 'fee'),
  'uncovered units empty a purchase of known cost': ({ purchases }) =>
    purchases.some(({ paid, heldUnits, gone }) => paid && heldUnits === '0' && gone.at(-1)?.kind === 'uncovered'),
  'a cost is outside while units are held': ({ outside, heldUnits }) => isPositive(outside) && isPositive(heldUnits),
  'a sale takes units of unknown cost': ({ sales }) => sales.some((sale) => isPositive(sale.uncosted)),
  'a sale has several parts': ({ sales }) => sales.some((sale) => sale.parts.length > 1),
};

describe('heldOfCoin (docs/DOMAIN.md §3.17)', () => {
  it('has all that was paid with the units held, with the sales or outside, and nothing below zero', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const { coins, invested, outside } = heldRecord(entries, how, 'EUR');
        const sales = coins.flatMap((coin) => coin.sales);
        const purchases = coins.flatMap((coin) => coin.purchases);
        const paid = sum(
          entries.flatMap(({ kind, amount, fee }) =>
            kind === 'sell' || amount === null ? [] : round(plus(amount, fee ?? money('0')), 2, 'half-even'),
          ),
        );
        expect(sum([...sales.map((sale) => sale.paid), invested, outside])).toBe(paid);
        const parts = sales.flatMap((sale) => sale.parts.map((part) => part.paid));
        const figures = [...parts, ...purchases.map((each) => each.invested), outside];
        expect(figures.filter((figure) => figure !== null && isNegative(figure))).toEqual([]);
      }),
      RUNS,
    );
  });

  it('says of every unit bought where it is: held, sold, paid as a fee or not covered', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const { purchases, sales } = heldOfCoin(entries, BTC.id, how, 'EUR');
        for (const { units: bought, heldUnits, gone } of purchases)
          expect(compare(sum([heldUnits, ...gone.map((each) => each.units)]), bought)).toBe(0);
        for (const sale of sales) {
          const parts = purchases.flatMap(({ id, gone }) =>
            gone.filter((each) => each.by === sale.id).map((each) => [id, each.units, each.cost]),
          );
          expect(sale.parts.map((part) => [part.purchase, part.units, part.paid]).sort()).toEqual(parts.sort());
          expect(compare(sum([sale.uncovered, ...sale.parts.map((part) => part.units)]), sale.units)).toBe(0);
        }
      }),
      RUNS,
    );
  });

  it('holds the units and places of the lots', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const { purchases } = heldOfCoin(entries, BTC.id, how, 'EUR');
        const { lots } = heldLots(matchLots(entries, BTC.id, how.lotScope, how.lotRule));
        expect(purchases.map(({ id, heldUnits, places }) => [id, heldUnits, places])).toEqual(
          lots.map(({ id, remainingUnits, places }) => [id, decimal(remainingUnits), places]),
        );
      }),
      RUNS,
    );
  });

  it('is the same whatever the order the entries are stored in', () => {
    fc.assert(
      fc.property(
        record.chain((entries) =>
          fc.tuple(fc.constant(entries), fc.shuffledSubarray(entries, { minLength: entries.length })),
        ),
        context,
        ([entries, other], how) => {
          expect(heldRecord(other, how, 'EUR')).toEqual(heldRecord(entries, how, 'EUR'));
        },
      ),
      RUNS,
    );
  });

  it('never changes a sale by what happens after its day', () => {
    fc.assert(
      fc.property(record, context, fc.constantFrom(...DAYS), (entries, how, day) => {
        const upTo = (each: { date: Entry['date'] }) => compareDates(each.date, date(day)) <= 0;
        const cut = heldOfCoin(entries.filter(upTo), BTC.id, how, 'EUR');
        expect(cut.sales).toEqual(heldOfCoin(entries, BTC.id, how, 'EUR').sales.filter(upTo));
      }),
      RUNS,
    );
  });

  it('splits a cost as the tax-year file does when no fee was paid and every sale was covered', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const { purchases } = heldOfCoin(covered(entries), BTC.id, how, 'EUR');
        for (const { paid, heldUnits, invested, gone } of purchases) {
          if (paid === null) continue;
          const shares = cumulativeShares(paid, [...gone.map((each) => each.units), heldUnits], 2);
          expect([...gone.map((each) => each.cost), invested]).toEqual(shares);
        }
      }),
      RUNS,
    );
  });

  it('gives the strip every purchase, and it shows those with units left and all that is invested', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const { coins, invested } = heldRecord(entries, how, 'EUR');
        const purchases = coins.flatMap((coin) => coin.purchases);
        const { stripes } = purchaseStrip(purchases, date('2026-12-29'));
        const held = purchases.filter((each) => isPositive(each.heldUnits));
        expect(stripes.flatMap((stripe) => stripe.purchases).sort()).toEqual(held.map((each) => each.id).sort());
        expect(sum(stripes.map((stripe) => stripe.cost))).toBe(invested);
      }),
      RUNS,
    );
  });

  it('gives the strip what was paid for the purchases still held, when nobody forgot a cost', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const known = entries.map((entry) =>
          entry.amount === null && entry.kind === 'held' ? { ...entry, amount: money('80') } : entry,
        );
        const purchases = heldRecord(known, how, 'EUR').coins.flatMap((coin) => coin.purchases);
        const { stripes } = purchaseStrip(purchases, date('2026-12-29'));
        const held = purchases.filter((each) => isPositive(each.heldUnits));
        expect([...stripes, ...held].some((each) => each.paid === null)).toBe(false);
        expect(sum(stripes.flatMap((each) => each.paid ?? []))).toBe(sum(held.flatMap((each) => each.paid ?? [])));
      }),
      RUNS,
    );
  });

  it('is drawn records in which every rule is used', () => {
    const coins = fc
      .sample(record, { numRuns: 400, seed: 20261229 })
      .map((entries) => heldOfCoin(entries, BTC.id, { lotScope: 'per-venue', lotRule: 'fifo' }, 'EUR'));
    for (const [name, happens] of Object.entries(OUTCOMES)) expect(coins.some(happens), name).toBe(true);
  });
});

describe('heldOnDay (docs/DOMAIN.md §3.17)', () => {
  type Context = typeof context extends fc.Arbitrary<infer T> ? T : never;
  const purchasesOf = (entries: readonly Entry[], how: Context) =>
    heldRecord(entries, how, 'EUR').coins.flatMap((coin) => coin.purchases);
  /** Every day on which something happens, and the day after it. */
  const daysOf = (entries: readonly Entry[]) => entries.flatMap((entry) => [entry.date, addDays(entry.date, 1)]);
  /** A sale or a transfer up to the day found too few units, or units it did not find came off a purchase made by then. */
  const isUncovered = (entries: readonly Entry[], how: Context, day: CalendarDate) => {
    const upTo = entries.filter((entry) => entry.date <= day);
    return (
      [BTC.id, ETH.id].some((coin) => isPositive(matchUnits(upTo, coin, how.lotScope, how.lotRule).unmatchedUnits)) ||
      purchasesOf(entries, how).some((each) => each.date <= day && each.gone.some((g) => g.kind === 'uncovered'))
    );
  };
  /** The counts read from the record cut after the day. */
  const cutAfter = (entries: readonly Entry[], how: Context, day: CalendarDate) => {
    const purchases = purchasesOf(
      entries.filter((entry) => entry.date <= day),
      how,
    );
    return { bought: purchases.length, held: purchases.filter((each) => isPositive(each.heldUnits)).length };
  };

  // Units no purchase covered are off from the purchase's own day, and the cut does not know of a later sale.
  it('equals the record cut after the day, unless units nobody covered are taken off by then', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const purchases = purchasesOf(entries, how);
        for (const day of daysOf(entries)) {
          const counts = heldOnDay(purchases, day);
          const cut = cutAfter(entries, how, day);
          if (isUncovered(entries, how, day)) expect(counts.bought).toBe(cut.bought);
          else expect(counts).toEqual(cut);
        }
      }),
      RUNS,
    );
  });

  it('never has more held than bought, and never fewer bought than the day before', () => {
    fc.assert(
      fc.property(record, context, (entries, how) => {
        const purchases = purchasesOf(entries, how);
        let before = 0;
        for (const day of daysOf(entries).sort(compareDates)) {
          const { bought, held } = heldOnDay(purchases, day);
          expect(held).toBeLessThanOrEqual(bought);
          expect(bought).toBeGreaterThanOrEqual(before);
          before = bought;
        }
      }),
      RUNS,
    );
  });

  it('is compared on days on which a sale or a fee has emptied a purchase, and a later one empties more', () => {
    const how = { lotScope: 'per-venue', lotRule: 'fifo' } as const;
    const days = fc.sample(record, { numRuns: 400, seed: 20261229 }).flatMap((entries) =>
      daysOf(entries)
        .filter((day) => !isUncovered(entries, how, day))
        .map((day) => ({ day, purchases: purchasesOf(entries, how) })),
    );
    const emptied = (kind: 'sale' | 'fee', isBy: (date: CalendarDate, day: CalendarDate) => boolean) =>
      days.some(({ day, purchases }) =>
        purchases.some(({ date, heldUnits, gone }) => {
          const last = gone.at(-1);
          return date <= day && heldUnits === '0' && last?.kind === kind && isBy(last.date, day);
        }),
      );
    for (const kind of ['sale', 'fee'] as const) {
      expect(
        emptied(kind, (date, day) => date <= day),
        `${kind} by the day`,
      ).toBe(true);
      expect(
        emptied(kind, (date, day) => date > day),
        `${kind} after the day`,
      ).toBe(true);
    }
  });
});
