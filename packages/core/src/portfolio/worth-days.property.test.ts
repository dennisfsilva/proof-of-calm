import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, money, restartIds, units } from '../../test/builders';
import { addDays, type CalendarDate } from '../dates/calendar';
import {
  compare,
  decimal,
  decimalPlaces,
  isPositive,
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
import type { CoinId } from '../schema/ids';
import type { PriceHistories, PriceHistory } from '../schema/prices';
import { type HeldRecord, heldRecord } from './held';
import { matchingOrder } from './lots';
import { matchUnits } from './matching';
import { type LastCloses, recordWorth } from './worth';
import { type WorthDays, worthDays } from './worth-days';

// docs/DOMAIN.md §3.19, on records drawn as in worth.property.test.ts, with days close together. The model is the
// record cut after each day and read by `recordWorth`, so it shares no arithmetic with worth-days.ts.
const RUNS = { numRuns: 60 };
const SEED = 20261230;

const FIRST = date('2026-02-26');
const TODAY = date('2026-03-08');
const YESTERDAY = addDays(TODAY, -1);
/** The last two are today and after it. */
const DAYS = [0, 0, 1, 2, 3, 4, 5, 6, 8, 10, 12].map((after) => addDays(FIRST, after));
const PLACES = ['Kraken', 'Bitvavo', 'Ledger'] as const;
const COINS = [BTC.id, ETH.id];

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
  arrives: fc.constantFrom('1', '0.9', '0.5', '0'),
});
type Drawn = typeof drawn extends fc.Arbitrary<infer T> ? T : never;

function entryOf({ kind, coin, day, createdAt, quantity, amount, cost, fee, venue, to, arrives }: Drawn): Entry {
  const common = { coin, date: day, createdAt: instant(createdAt), units: units(quantity), venue };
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

const price = fc.constantFrom('0.0000123', '0.25', '10.004', '100', '45886.13').map((value) => decimal<Price>(value));
const gappy = fc.oneof({ weight: 4, arbitrary: price }, { weight: 1, arbitrary: fc.constant(null) });
/** Closes from a day on, with days left out; up to yesterday or older. */
const history = fc
  .tuple(fc.constantFrom(-2, 0, 0, 1, 3, 5, 20), fc.array(gappy, { minLength: 4, maxLength: 12 }))
  .map(([after, closes]) =>
    closes.flatMap((close, index): PriceHistory => {
      const day = addDays(FIRST, after + index);
      return close === null || day >= TODAY ? [] : [[day, close]];
    }),
  );
const histories = fc
  .tuple(history, history)
  .map(([btc, eth]): PriceHistories => ({ currency: 'EUR', coins: { [BTC.id]: btc, [ETH.id]: eth } }));
const lastCloses = (btc: Price | null, eth: Price | null): LastCloses => ({
  currency: 'EUR',
  coins: { ...(btc && { [BTC.id]: btc }), ...(eth && { [ETH.id]: eth }) },
});
const closes = fc.tuple(gappy, gappy).map(([btc, eth]) => lastCloses(btc, eth));
const drawnRecord = fc.tuple(record, context, histories, closes);

/** The entries without those that take units their coin's purchases do not hold on their day. */
function covered(entries: readonly Entry[], { lotScope, lotRule }: Context): readonly Entry[] {
  const kept: Entry[] = [];
  for (const entry of [...entries].sort(matchingOrder)) {
    kept.push(entry);
    if (isPositive(matchUnits(kept, entry.coin, lotScope, lotRule).unmatchedUnits)) kept.pop();
  }
  return kept;
}

const closeOf = (all: PriceHistories, coin: CoinId, day: CalendarDate) =>
  all.coins[coin]?.find(([dated]) => dated === day)?.[1] ?? null;
const firstClose = (all: PriceHistories, coin: CoinId) => all.coins[coin]?.[0]?.[0] ?? null;
/** Whether the coin's first close has come by the end of `day`. */
const counts = (all: PriceHistories, coin: CoinId, day: CalendarDate) => (firstClose(all, coin) ?? '9999') <= day;

const daysTo = (first: CalendarDate, last: CalendarDate) => {
  const days: CalendarDate[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
};
const firstPurchase = (entries: readonly Entry[]) =>
  entries
    .filter((entry) => entry.kind === 'extra' || entry.kind === 'held')
    .map((entry) => entry.date)
    .sort()[0];

/** The entry brings units or takes some away. */
const movesUnits = ({ kind, units: all, received }: Entry) => kind !== 'move' || compare(received ?? all, all) !== 0;

/** Every figure, worked out again for each day from the entries up to it; for entries without uncovered units. */
function model(entries: readonly Entry[], how: Context, all: PriceHistories, last: LastCloses): WorthDays {
  const cutAfter = (day: CalendarDate) =>
    heldRecord(
      entries.filter((entry) => entry.date <= day),
      how,
      'EUR',
    );
  const isHeld = (record: HeldRecord, coin: CoinId) =>
    record.coins.some((each) => each.coin === coin && isPositive(each.heldUnits));
  const days: WorthDays['days'][number][] = [];
  const against: { date: CalendarDate; against: Money }[] = [];
  const late = new Set<CoinId>();
  const hasMoved = (coin: CoinId, until: CalendarDate) => {
    const enters = firstClose(all, coin);
    if (enters === null) return until > TODAY && isHeld(cutAfter(until), coin);
    const before = days.at(-1)?.date;
    const isIn = before !== undefined && enters <= before;
    const from = isIn ? addDays(before, 1) : enters;
    if (!isIn && enters <= until && isHeld(cutAfter(addDays(enters, -1)), coin)) return true;
    return entries.some(
      (entry) => entry.coin === coin && entry.date >= from && entry.date <= until && movesUnits(entry),
    );
  };
  const point = (day: CalendarDate, worth: ReturnType<typeof recordWorth>, until: CalendarDate) => {
    const moved = COINS.some((coin) => !worth.missing.includes(coin) && hasMoved(coin, until));
    days.push({ date: day, value: worth.value as Money, against: worth.against, difference: worth.difference, moved });
  };
  const first = firstPurchase(entries);
  for (const day of first === undefined ? [] : daysTo(first, YESTERDAY)) {
    const cut = cutAfter(day);
    const worth = recordWorth(cut, lastCloses(closeOf(all, BTC.id, day), closeOf(all, ETH.id, day)), 'EUR');
    for (const coin of worth.missing) if (!counts(all, coin, day)) late.add(coin);
    if (worth.value !== null && worth.missing.every((coin) => !counts(all, coin, day))) point(day, worth, day);
    const counted = cut.coins.filter(({ coin }) => counts(all, coin, day));
    if (days.length > 0) against.push({ date: day, against: sum(counted.map(({ invested }) => invested)) });
  }
  const held = heldRecord(entries, how, 'EUR');
  const now = recordWorth(held, last, 'EUR');
  if (now.value !== null) {
    point(TODAY, now, date('9999-12-31'));
    against.push({ date: TODAY, against: now.against });
  }
  return {
    days,
    steps: against.filter((step, index) => step.against !== against[index - 1]?.against),
    later: held.coins.filter(({ coin }) => late.has(coin)).map(({ coin }) => ({ coin, from: firstClose(all, coin) })),
  };
}

const worthOf = (entries: readonly Entry[], how: Context, all: PriceHistories, last: LastCloses) =>
  worthDays(heldRecord(entries, how, 'EUR'), all, last, 'EUR', TODAY);

describe('worthDays (docs/DOMAIN.md §3.19)', () => {
  it('ends with the figures of recordWorth, and without a point for today when they have no value', () => {
    fc.assert(
      fc.property(drawnRecord, ([entries, how, all, last]) => {
        const { days } = worthOf(entries, how, all, last);
        const { value, against, difference } = recordWorth(heldRecord(entries, how, 'EUR'), last, 'EUR');
        const today = days.filter((day) => day.date >= TODAY);
        if (value === null) expect(today).toEqual([]);
        else expect(today).toEqual([{ date: TODAY, value, against, difference, moved: today[0]?.moved }]);
      }),
      RUNS,
    );
  });

  it('has the points, steps and coins left out of the record cut after each day, when every unit sold was held', () => {
    fc.assert(
      fc.property(drawnRecord, ([entries, how, all, last]) => {
        const kept = covered(entries, how);
        expect(worthOf(kept, how, all, last)).toEqual(model(kept, how, all, last));
      }),
      RUNS,
    );
  });

  it('equals the cut record on any record, on each day up to which no unit was left uncovered', () => {
    fc.assert(
      fc.property(drawnRecord, ([entries, how, all, last]) => {
        const uncovered = (some: readonly Entry[]) =>
          COINS.some((coin) => isPositive(matchUnits(some, coin, how.lotScope, how.lotRule).unmatchedUnits));
        const taken = heldRecord(entries, how, 'EUR').coins.some(({ purchases }) =>
          purchases.some(({ gone }) => gone.some((leaving) => leaving.kind === 'uncovered')),
        );
        if (taken) return;
        for (const day of worthOf(entries, how, all, last).days.filter(({ date }) => date < TODAY)) {
          const upTo = entries.filter((entry) => entry.date <= day.date);
          // A transfer dated before the coin's first purchase finds no units in the cut.
          if (uncovered(upTo)) continue;
          const prices = lastCloses(closeOf(all, BTC.id, day.date), closeOf(all, ETH.id, day.date));
          const { value, against, difference } = recordWorth(heldRecord(upTo, how, 'EUR'), prices, 'EUR');
          expect(day).toMatchObject({ value, against, difference });
        }
      }),
      RUNS,
    );
  });

  it("is worth each purchase's units still held that day, on every record", () => {
    fc.assert(
      fc.property(drawnRecord, ([entries, how, all, last]) => {
        const held = heldRecord(entries, how, 'EUR');
        for (const day of worthDays(held, all, last, 'EUR', TODAY).days.filter((each) => each.date < TODAY)) {
          let [value, known] = [money('0'), units('0')];
          for (const { coin, purchases } of held.coins.filter((each) => counts(all, each.coin, day.date))) {
            const left = purchases
              .filter((purchase) => purchase.date <= day.date)
              .map(({ units: bought, paid, gone }) => ({
                paid,
                units: minus(bought, sum(gone.filter((each) => each.date <= day.date).map((each) => each.units))),
              }));
            const close = closeOf(all, coin, day.date) ?? decimal<Price>('0');
            known = sum([known, ...left.filter((each) => each.paid !== null).map((each) => each.units)]);
            value = sum([value, round(valueAt(sum(left.map((each) => each.units)), close), 2, 'half-even')]);
          }
          expect(day.value).toBe(value);
          expect(day.difference === null).toBe(!isPositive(known));
          if (!isPositive(known)) expect(day.against).toBe('0');
        }
      }),
      RUNS,
    );
  });

  it('gives every day what the last step at or before it says, from the first point on', () => {
    fc.assert(
      fc.property(drawnRecord, ([entries, how, all, last]) => {
        const { days, steps } = worthOf(entries, how, all, last);
        expect(steps[0]?.date).toBe(days[0]?.date);
        for (const day of days) expect(steps.findLast((step) => step.date <= day.date)?.against).toBe(day.against);
        expect(steps.filter((step, index) => step.against === steps[index - 1]?.against)).toEqual([]);
      }),
      RUNS,
    );
  });

  it('has no point before today on a day without a close, unless nothing was held', () => {
    fc.assert(
      fc.property(drawnRecord, ([entries, how, all, last]) => {
        const { days } = worthOf(entries, how, all, last);
        const bare = days.filter(
          ({ date }) => date < TODAY && COINS.every((coin) => closeOf(all, coin, date) === null),
        );
        expect(bare.filter((day) => day.value !== '0' || day.against !== '0' || day.difference !== null)).toEqual([]);
        expect(days.map((day) => day.date)).toEqual([...new Set(days.map((day) => day.date))].sort());
      }),
      RUNS,
    );
  });

  it('is the same whatever the order the entries are stored in, with no more decimals than the currency', () => {
    fc.assert(
      fc.property(
        drawnRecord.chain((all) =>
          fc.tuple(fc.constant(all), fc.shuffledSubarray(all[0], { minLength: all[0].length })),
        ),
        ([[entries, how, all, last], other]) => {
          const worth = worthOf(entries, how, all, last);
          expect(worthOf(other, how, all, last)).toEqual(worth);
          const amounts = [
            ...worth.days.flatMap(({ value, against, difference }) => [value, against, difference]),
            ...worth.steps.map(({ against }) => against),
          ];
          expect(amounts.filter((amount) => amount !== null && decimalPlaces(amount) > 2)).toEqual([]);
        },
      ),
      RUNS,
    );
  });

  it('is drawn records in which every rule is used', () => {
    const worlds = fc.sample(drawnRecord, { numRuns: 400, seed: SEED }).map(([entries, how, all, last]) => {
      const kept = covered(entries, how);
      const gone = heldRecord(entries, how, 'EUR').coins.flatMap(({ purchases }) => purchases.flatMap((p) => p.gone));
      return { ...worthOf(kept, how, all, last), kept, gone };
    });
    type World = (typeof worlds)[number];
    const before = ({ days }: World) => days.filter((day) => day.date < TODAY);
    const uses: { readonly [name: string]: (world: World) => boolean } = {
      'a day between two points has none': (world) =>
        before(world).some((day, index, days) => index > 0 && days[index - 1]?.date !== addDays(day.date, -1)),
      'a sale lowers what was paid': ({ kept, steps }) =>
        kept.some(({ kind, date }) => kind === 'sell' && steps.some((step) => step.date === date)),
      'a fee takes units': ({ gone }) => gone.some((leaving) => leaving.kind === 'fee'),
      'units are left uncovered': ({ gone }) => gone.some((leaving) => leaving.kind === 'uncovered'),
      'a coin comes in with its first close': ({ later, days }) =>
        later.some(({ from }) => days.some((day) => day.date === from && day.moved)),
      'a coin has no close at all': ({ later }) => later.some(({ from }) => from === null),
      'nothing is held on a day after a purchase': (world) => before(world).some((day) => day.value === '0'),
      'a step stands on a day without a point': ({ steps, days }) =>
        steps.some((step) => days.every((day) => day.date !== step.date)),
    };
    for (const [name, happens] of Object.entries(uses)) expect(worlds.some(happens), name).toBe(true);
  });
});
