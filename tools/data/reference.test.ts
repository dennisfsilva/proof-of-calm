// Synthetic closes only: no exchange's close enters this repository (ADR-0036, Reading of 2026-11-27).
import { type CalendarDate, compare, decimal, type Price, plus, product } from '@proofofcalm/core';
import { type Exchange, ReferenceDaySchema, type StoreRow } from '@proofofcalm/data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { coinDays, referenceDay } from './reference.ts';

const DAY = '2020-01-02' as CalendarDate;
const price = (value: string) => decimal<Price>(value);
const rows = (...days: [string, string][]): StoreRow[] =>
  days.map(([date, close]) => ({ date: date as CalendarDate, close: price(close) }));

describe('referenceDay', () => {
  it('gives no close on a day no exchange has', () => {
    expect(referenceDay(DAY, {})).toBeNull();
  });

  it('takes one exchange’s close as it is, and names that exchange', () => {
    expect(referenceDay(DAY, { kraken: price('10.25') })).toEqual({
      date: DAY,
      close: '10.25',
      sources: 1,
      only: 'kraken',
    });
    expect(referenceDay(DAY, { bitstamp: price('3') })).toEqual({
      date: DAY,
      close: '3',
      sources: 1,
      only: 'bitstamp',
    });
  });

  it('takes the exact mean of two closes, one more decimal than its inputs and nothing rounded', () => {
    expect(referenceDay(DAY, { kraken: price('10.01'), bitstamp: price('10.02') })).toEqual({
      date: DAY,
      close: '10.015',
      sources: 2,
    });
    expect(referenceDay(DAY, { kraken: price('7'), bitstamp: price('8.5') })?.close).toBe('7.75');
    expect(referenceDay(DAY, { kraken: price('0.0000001'), bitstamp: price('0.0000002') })?.close).toBe('0.00000015');
  });

  it('gives a mean equal to an input only when the two inputs are equal', () => {
    expect(referenceDay(DAY, { kraken: price('12.5'), bitstamp: price('12.50') })?.close).toBe('12.5');
    const mean = referenceDay(DAY, { kraken: price('12.5'), bitstamp: price('12.6') })?.close;
    expect(mean).not.toBe('12.5');
    expect(mean).not.toBe('12.6');
  });

  it('takes the middle of three closes, compared exactly', () => {
    const three = { kraken: price('2.0000000001'), bitstamp: price('2'), coinbase: price('2.00000000001') };
    expect(referenceDay(DAY, three)).toEqual({ date: DAY, close: '2.00000000001', sources: 3 });
    expect(referenceDay(DAY, { kraken: price('9'), bitstamp: price('9'), coinbase: price('1') })?.close).toBe('9');
  });

  it('gives a day the schema accepts', () => {
    for (const closes of [{ kraken: price('1') }, { kraken: price('1'), bitstamp: price('3') }]) {
      expect(ReferenceDaySchema.safeParse(referenceDay(DAY, closes)).success).toBe(true);
    }
  });

  // A decimal above zero with up to 12 places: digits and a scale, never a float.
  const close = fc
    .tuple(fc.bigInt({ min: 1n, max: 10n ** 16n }), fc.integer({ min: 0, max: 12 }))
    .map(([digits, scale]) => {
      const text = digits.toString().padStart(scale + 1, '0');
      return price(scale === 0 ? text : `${text.slice(0, -scale)}.${text.slice(-scale)}`);
    });

  it('gives a mean that doubles back to the sum exactly and lies between the two closes', () => {
    fc.assert(
      fc.property(close, close, (a, b) => {
        const mean = referenceDay(DAY, { kraken: a, bitstamp: b })?.close as Price;
        expect(compare(product<Price>(mean, price('2')), plus(a, b))).toBe(0);
        const [low, high] = compare(a, b) <= 0 ? [a, b] : [b, a];
        expect(compare(low, mean)).toBeLessThanOrEqual(0);
        expect(compare(mean, high)).toBeLessThanOrEqual(0);
      }),
      { numRuns: 200 },
    );
  });
});

describe('coinDays', () => {
  const store: Partial<Record<Exchange, StoreRow[]>> = {
    kraken: rows(['2020-01-01', '10'], ['2020-01-02', '11'], ['2020-01-05', '14']),
    bitstamp: rows(['2020-01-02', '12'], ['2020-01-03', '13'], ['2020-01-05', '16']),
  };

  it('takes the union of the dates, ascending, two-source days as their mean', () => {
    expect(coinDays(store, { krakenOnly: true })).toEqual([
      { date: '2020-01-01', close: '10', sources: 1, only: 'kraken' },
      { date: '2020-01-02', close: '11.5', sources: 2 },
      { date: '2020-01-05', close: '15', sources: 2 },
    ]);
  });

  it('drops a Kraken-only day while krakenOnly is false', () => {
    expect(coinDays(store, { krakenOnly: false }).map((day) => day.date)).toEqual(['2020-01-02', '2020-01-05']);
  });

  it('always drops a Bitstamp-only day, and leaves a day both lack absent, never filled', () => {
    for (const krakenOnly of [true, false]) {
      const dates = coinDays(store, { krakenOnly }).map((day) => day.date);
      expect(dates).not.toContain('2020-01-03');
      expect(dates).not.toContain('2020-01-04');
    }
  });

  it('gives nothing for a coin with no rows', () => {
    expect(coinDays({}, { krakenOnly: true })).toEqual([]);
    expect(coinDays({ kraken: [], bitstamp: [] }, { krakenOnly: true })).toEqual([]);
  });

  it('orders the union by date whichever exchange holds the earlier day', () => {
    const mixed = {
      bitstamp: rows(['2020-01-07', '2'], ['2020-01-09', '3']),
      kraken: rows(['2020-01-08', '4'], ['2020-01-09', '1']),
    };
    expect(coinDays(mixed, { krakenOnly: true })).toEqual([
      { date: '2020-01-08', close: '4', sources: 1, only: 'kraken' },
      { date: '2020-01-09', close: '2', sources: 2 },
    ]);
  });
});
