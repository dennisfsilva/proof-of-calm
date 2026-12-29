import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BTC, date, ETH, id, instant, money, restartIds } from '../../test/builders';
import { STRIPE_CROWD } from '../constants';
import { ageOn } from '../dates/age';
import { addDays, monthKey } from '../dates/calendar';
import { compare, sum } from '../money/decimal';
import { purchaseStrip, type StripeSource } from './stripes';

const TODAY = date('2026-12-10');

const shape = fc.record({
  coin: fc.constantFrom(BTC.id, ETH.id),
  daysAgo: fc.integer({ min: 0, max: 1500 }),
  createdAt: fc.constantFrom('2026-12-10T09:00:00+00:00', '2026-12-10T09:30:00+01:00', '2026-12-10T10:00:00+01:00'),
  invested: fc.constantFrom(null, '0', '0.01', '49.99', '50', '1200'),
});
/** Records on both sides of the crowd: a few purchases, or a few more than have a stripe of their own. */
const record = fc
  .tuple(fc.array(shape, { maxLength: 12 }), fc.constantFrom(0, STRIPE_CROWD - 6), fc.integer({ min: 1, max: 40 }))
  .map(([shapes, others, step]): StripeSource[] => {
    restartIds();
    const drawn = shapes.map(({ coin, daysAgo, createdAt, invested }) => ({
      id: id(),
      coin,
      date: addDays(TODAY, -daysAgo),
      createdAt: instant(createdAt),
      invested: invested === null ? null : money(invested),
    }));
    const crowd = Array.from({ length: others }, (_, index) => ({
      id: id(),
      coin: BTC.id,
      date: addDays(TODAY, -((index * step) % 1500)),
      createdAt: instant('2026-12-10T09:00:00+00:00'),
      invested: money('25'),
    }));
    return [...drawn, ...crowd];
  });

describe('purchaseStrip (docs/DOMAIN.md §3.16)', () => {
  it('holds each purchase exactly once and adds up the known costs and the unknown ones', () => {
    fc.assert(
      fc.property(record, (held) => {
        const { stripes, monthly } = purchaseStrip(held, TODAY);
        expect(monthly).toBe(held.length > STRIPE_CROWD);
        expect(stripes.flatMap((stripe) => stripe.purchases).sort()).toEqual(held.map((each) => each.id).sort());
        const known = held.flatMap((each) => each.invested ?? []);
        expect(compare(sum(stripes.map((stripe) => stripe.cost)), sum(known))).toBe(0);
        expect(stripes.reduce((total, stripe) => total + stripe.unknown, 0)).toBe(held.length - known.length);
      }),
      { numRuns: 20 },
    );
  });

  it('puts purchases together only when they share the month and the full years, and then always', () => {
    fc.assert(
      fc.property(record, (held) => {
        const { stripes, monthly } = purchaseStrip(held, TODAY);
        const byId = new Map(held.map((each) => [each.id, each]));
        const keys = stripes.map((stripe) => {
          const own = stripe.purchases.map((each) => {
            const { date: day } = byId.get(each) as StripeSource;
            return `${monthKey(day)} ${ageOn(day, TODAY).years}`;
          });
          expect(new Set(own)).toEqual(new Set([`${monthKey(stripe.date)} ${stripe.years}`]));
          return own[0];
        });
        if (monthly) expect(new Set(keys).size).toBe(keys.length);
        else expect(stripes).toHaveLength(held.length);
      }),
      { numRuns: 20 },
    );
  });

  it('is the same whatever the order of the purchases', () => {
    const shuffled = record.chain((held) =>
      fc.tuple(fc.constant(held), fc.shuffledSubarray(held, { minLength: held.length })),
    );
    fc.assert(
      fc.property(shuffled, ([held, other]) => {
        expect(purchaseStrip(other, TODAY)).toEqual(purchaseStrip(held, TODAY));
      }),
      { numRuns: 20 },
    );
  });
});
