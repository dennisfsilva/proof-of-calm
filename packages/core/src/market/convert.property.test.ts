import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { date } from '../../test/builders';
import { addDays, type CalendarDate, daysBetween } from '../dates/calendar';
import { decimal, type Price, product, type Ratio } from '../money/decimal';
import { type FxRates, FxRatesSchema } from '../schema/fx';
import { type PriceHistory, PriceHistorySchema } from '../schema/prices';
import { convertCloses, RATE_CARRY_DAYS, rateOn } from './convert';

// docs/DOMAIN.md §3.11, Converted closes. Whatever the closes and the rates: the merge gives each close
// the rate a naive scan finds, keeps every close that has one, drops the rest, and writes a valid history.

const ORIGIN = date('2025-12-01');

/** A positive decimal with up to 8 places, normalised as the core writes it. */
const amount = fc
  .record({ digits: fc.integer({ min: 1, max: 999_999_999 }), places: fc.nat(8) })
  .map(({ digits, places }) => {
    const text = String(digits).padStart(places + 1, '0');
    return decimal<Price>(places === 0 ? text : `${text.slice(0, -places)}.${text.slice(-places)}`);
  });

/** Ascending dates from up to 10 days before the origin, each 1 to `gap` days after the last. */
const dates = (gap: number, maxLength: number) =>
  fc
    .record({
      start: fc.integer({ min: -10, max: 10 }),
      steps: fc.array(fc.integer({ min: 1, max: gap }), { maxLength }),
    })
    .map(({ start, steps }) => {
      const out: CalendarDate[] = [];
      let offset = start;
      for (const step of steps) {
        out.push(addDays(ORIGIN, offset));
        offset += step;
      }
      return out;
    });

const history = fc
  .tuple(dates(3, 30), fc.array(amount, { minLength: 30, maxLength: 30 }))
  .map(([days, closes]) => days.map((day, i) => [day, closes[i]]) as PriceHistory);

/** Rates with gaps of up to 7 days, so some closes fall more than RATE_CARRY_DAYS after the last rate. */
const rates = fc
  .tuple(dates(7, 15), fc.array(amount, { minLength: 15, maxLength: 15 }))
  .map(([days, values]) => FxRatesSchema.parse(days.map((day, i) => ({ date: day, rate: values[i] }))));

/** The naive oracle: every rate dated on the day or at most four days before it, the latest of them. */
function oracle(all: FxRates, day: CalendarDate): Ratio | null {
  const inReach = all.filter((rate) => rate.date <= day && daysBetween(rate.date, day) <= RATE_CARRY_DAYS);
  return inReach.at(-1)?.rate ?? null;
}

const ones = (all: FxRates): FxRates => all.map((rate) => ({ ...rate, rate: '1' as Ratio }));

describe('convertCloses (docs/DOMAIN.md §3.11, Converted closes)', () => {
  it('gives back the input when every rate is 1 and every close has a rate', () => {
    fc.assert(
      fc.property(history, (closes) => {
        const daily = ones(FxRatesSchema.parse(closes.map(([day, close]) => ({ date: day, rate: close }))));
        expect(convertCloses(closes, daily)).toEqual(closes);
      }),
    );
  });

  it('gives back the kept closes unchanged when every rate is 1', () => {
    fc.assert(
      fc.property(history, rates, (closes, all) => {
        const kept = closes.filter(([day]) => oracle(all, day) !== null);
        expect(convertCloses(closes, ones(all))).toEqual(kept);
      }),
    );
  });

  it('gives each close the oracle rate, keeps every close that has one and agrees with rateOn', () => {
    fc.assert(
      fc.property(history, rates, (closes, all) => {
        const expected: [CalendarDate, Price][] = [];
        for (const [day, close] of closes) {
          const rate = oracle(all, day);
          expect(rateOn(all, day)).toBe(rate);
          if (rate !== null) expected.push([day, product<Price>(close, rate)]);
        }
        expect(convertCloses(closes, all)).toEqual(expected);
      }),
    );
  });

  it('writes a history that parses, and kept plus dropped is the input', () => {
    fc.assert(
      fc.property(history, rates, (closes, all) => {
        const converted = convertCloses(closes, all);
        expect(PriceHistorySchema.safeParse(converted).success).toBe(true);
        const kept = new Set(converted.map(([day]) => day));
        const dropped = closes.filter(([day]) => !kept.has(day)).map(([day]) => day);
        expect(dropped.every((day) => oracle(all, day) === null)).toBe(true);
        expect(kept.size + dropped.length).toBe(closes.length);
        expect([...kept, ...dropped].sort()).toEqual(closes.map(([day]) => day));
      }),
    );
  });
});
