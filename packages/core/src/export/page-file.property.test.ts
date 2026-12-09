import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { date, instant } from '../../test/builders';
import { addDays, type CalendarDate, maxDate, minDate } from '../dates/calendar';
import { compare, type Money, plus, type Units } from '../money/decimal';
import type { Coin } from '../schema/coin';
import type { CoinId, EntityId } from '../schema/ids';
import { readBackup } from './backup';
import { type PageCountry, type PagePurchase, pageBackup } from './page-file';

/** More coins than a plan holds, so a record can reach past 20. */
const COINS: readonly Coin[] = Array.from({ length: 25 }, (_, index) => ({
  id: `C${index}` as CoinId,
  name: `Coin ${index}`,
  geckoId: `coin-${index}`,
  decimals: index % 11,
}));
const PT: PageCountry = { code: 'PT', ruleVersion: 2, holdingRule: { kind: 'days', days: 365, effect: 'exempt' } };
const now = instant('2026-12-09T10:00:00+00:00');
const START = date('2015-01-01');

/** `n` at `dp` decimal places as a plain decimal string ("12345", 4 → "1.2345"). */
const decimal = (n: number, dp: number) => {
  const digits = String(n).padStart(dp + 1, '0');
  return `${digits.slice(0, -dp)}.${digits.slice(-dp)}`;
};

/** A purchase as the page stores it: a fee only from a file, above 0 and below paid, units with up to ten decimals. */
const purchase = fc
  .record({
    coin: fc.integer({ min: 0, max: COINS.length - 1 }),
    day: fc.integer({ min: 0, max: 4000 }),
    paid: fc.integer({ min: 2, max: 1_000_000_000 }),
    feeShare: fc.option(fc.integer({ min: 0, max: 9999 })),
    units: fc.option(fc.integer({ min: 1, max: 1_000_000_000_000 })),
    estimated: fc.boolean(),
    venue: fc.option(fc.constantFrom('Kraken', 'Trade Republic')),
  })
  .map(({ coin, day, paid, feeShare, units, estimated, venue }) => {
    const fee = venue === null || feeShare === null ? null : 1 + Math.floor((feeShare * (paid - 2)) / 10_000);
    return {
      coin: (COINS[coin] as Coin).id,
      date: addDays(START, day),
      paid: decimal(paid, 4) as Money,
      fee: fee === null ? null : (decimal(fee, 4) as Money),
      units: units === null ? null : (decimal(units, 10) as Units),
      estimated: estimated && venue === null,
      venue,
    };
  });

const record = fc.array(purchase, { minLength: 1, maxLength: 60 }).map((purchases): PagePurchase[] =>
  purchases.map((each, index) => ({
    ...each,
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}` as EntityId,
  })),
);

describe('pageBackup properties', () => {
  it('for any record, readBackup succeeds and the entries equal the purchases that have units', () => {
    fc.assert(
      fc.property(record, (purchases) => {
        const kept = purchases.filter((each) => each.units !== null);
        const result = pageBackup({ purchases, country: PT, coins: COINS, now });
        if (kept.length === 0) {
          expect(result).toEqual({ ok: false, error: { code: 'no-purchases' } });
          return;
        }
        if (!result.ok) throw new Error(result.error.code);
        expect(result.value.leftOut).toBe(purchases.length - kept.length);
        const read = readBackup(JSON.parse(JSON.stringify(result.value.file)));
        if (!read.ok) throw new Error(JSON.stringify(read.error));
        const { plan, entries } = read.value;
        expect(entries.map(({ id, coin, date, units, fee, venue }) => ({ id, coin, date, units, fee, venue }))).toEqual(
          kept.map(({ id, coin, date, units, fee, venue }) => ({ id, coin, date, units, fee, venue })),
        );
        entries.forEach((entry, index) => {
          const { paid, fee } = kept[index] as PagePurchase;
          expect(compare(plus(entry.amount as Money, fee ?? ('0' as Money)), paid)).toBe(0);
        });
        expect(plan.coins.length).toBe(Math.min(20, new Set(kept.map((each) => each.coin)).size));
        const dates = entries.map((entry) => entry.date) as [CalendarDate, ...CalendarDate[]];
        expect(plan.endedBuyingOn).toBe(maxDate(...dates));
        expect(plan.lastBuy).toBe(plan.endedBuyingOn);
        expect(plan.firstBuy).toBe(minDate(...dates));
      }),
      { numRuns: 150 },
    );
  });
});
