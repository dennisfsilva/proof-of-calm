import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BTC, date, ETH, id, instant, money, restartIds, units } from '../../test/builders';
import { STRIPE_CROWD } from '../constants';
import { ageOn } from '../dates/age';
import { addDays, monthKey } from '../dates/calendar';
import { compare, isPositive, sum } from '../money/decimal';
import { purchaseStrip, type StripeSource } from './stripes';

const TODAY = date('2026-12-10');

const shape = fc.record({
  coin: fc.constantFrom(BTC.id, ETH.id),
  daysAgo: fc.integer({ min: 0, max: 1500 }),
  createdAt: fc.constantFrom('2026-12-10T09:00:00+00:00', '2026-12-10T09:30:00+01:00', '2026-12-10T10:00:00+01:00'),
  heldUnits: fc.constantFrom('0', '0.5', '1'),
  paid: fc.constantFrom(null, '0', '0.01', '49.99', '50', '1200'),
  /** What is left of a known cost, which passed-on costs can make more than was paid. */
  left: fc.constantFrom('0', '0.01', '49.99', '50', '1200'),
});
/** One purchase every third day, three fewer than have a stripe of their own; built once, since CI is slow at it. */
const CROWD: readonly StripeSource[] = Array.from({ length: STRIPE_CROWD - 3 }, (_, index) => ({
  id: id(),
  coin: BTC.id,
  date: addDays(TODAY, -3 * index),
  createdAt: instant('2026-12-10T09:00:00+00:00'),
  heldUnits: units('1'),
  paid: money('30'),
  invested: money('25'),
}));
/** Records on both sides of the crowd: a few purchases, alone or, one time in three, beside it. */
const record = fc
  .tuple(fc.array(shape, { maxLength: 12 }), fc.constantFrom([], [], CROWD))
  .map(([shapes, others]): StripeSource[] => {
    restartIds();
    const drawn = shapes.map(({ coin, daysAgo, createdAt, heldUnits, paid, left }) => ({
      id: id(),
      coin,
      date: addDays(TODAY, -daysAgo),
      createdAt: instant(createdAt),
      heldUnits: units(heldUnits),
      paid: paid === null ? null : money(paid),
      invested: paid === null ? null : money(left),
    }));
    return [...drawn, ...others];
  });
const stillHeld = (purchases: readonly StripeSource[]) => purchases.filter((each) => isPositive(each.heldUnits));

// 20 s and 10 runs: the slowest of these took 0.94 s here under the whole suite with coverage, and CI is up to six
// times slower.
describe('purchaseStrip (docs/DOMAIN.md §3.16)', () => {
  it('holds each purchase still held exactly once and adds up the known costs and the unknown ones', () => {
    fc.assert(
      fc.property(record, (purchases) => {
        const { stripes, monthly } = purchaseStrip(purchases, TODAY);
        const held = stillHeld(purchases);
        expect(monthly).toBe(held.length > STRIPE_CROWD);
        expect(stripes.flatMap((stripe) => stripe.purchases).sort()).toEqual(held.map((each) => each.id).sort());
        const known = held.flatMap((each) => each.invested ?? []);
        expect(compare(sum(stripes.map((stripe) => stripe.cost)), sum(known))).toBe(0);
        expect(stripes.reduce((total, stripe) => total + stripe.unknown, 0)).toBe(held.length - known.length);
      }),
      { numRuns: 10 },
    );
  }, 20_000);

  it('adds up what was paid for the purchases still held when all of it is known, and names no part of it else', () => {
    fc.assert(
      fc.property(record, (purchases) => {
        for (const stripe of purchaseStrip(purchases, TODAY).stripes)
          expect(stripe.paid === null).toBe(stripe.unknown > 0);
        const known = purchases.map((each) =>
          each.paid ? each : { ...each, paid: money('75'), invested: money('7') },
        );
        const { stripes } = purchaseStrip(known, TODAY);
        expect(stripes.some((stripe) => stripe.paid === null)).toBe(false);
        const paid = sum(stripes.flatMap((stripe) => stripe.paid ?? []));
        expect(paid).toBe(sum(stillHeld(known).flatMap((each) => each.paid ?? [])));
      }),
      { numRuns: 10 },
    );
  }, 20_000);

  it('puts purchases together only when they share the month and the full years, and then always', () => {
    fc.assert(
      fc.property(record, (purchases) => {
        const { stripes, monthly } = purchaseStrip(purchases, TODAY);
        const held = stillHeld(purchases);
        const byId = new Map(held.map((each) => [each.id, each]));
        const key = (day: StripeSource['date']) => `${monthKey(day)} ${ageOn(day, TODAY).years}`;
        const own = stripes.map(({ purchases }) => purchases.map((each) => key((byId.get(each) as StripeSource).date)));
        const shared = stripes.map((stripe) => `${monthKey(stripe.date)} ${stripe.years}`);
        expect(own).toEqual(stripes.map(({ purchases }, index) => purchases.map(() => shared[index])));
        expect(stripes).toHaveLength(monthly ? new Set(shared).size : held.length);
      }),
      { numRuns: 10 },
    );
  }, 20_000);

  it('is the same whatever the order of the purchases', () => {
    fc.assert(
      fc.property(record, fc.nat(), (purchases, from) => {
        const at = from % (purchases.length + 1);
        const other = [...purchases.slice(at), ...purchases.slice(0, at)].reverse();
        // As text: a deep comparison of 400 stripes is most of the time on CI's slower runner.
        expect(JSON.stringify(purchaseStrip(other, TODAY))).toBe(JSON.stringify(purchaseStrip(purchases, TODAY)));
      }),
      { numRuns: 10 },
    );
  }, 20_000);
});
