import type { CalendarDate, CoinId } from '@proofofcalm/core';
import type { DatasetIndex } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';
import { pageCoins } from './coins.ts';
import { readEntry, readUnits } from './entry.ts';

// What Write down reads from the three fields: the amount through the number input in en-GB (ADR-0034), never
// `Number()`; a date from 3 Jan 2009 to the device's day; and whether the coin's file can hold that day's close, so a
// date outside it is written down without units and makes no request.

const TODAY = '2026-12-09' as CalendarDate;
/** A fixture, never the live dataset: a refresh moves the last close. */
const INDEX: DatasetIndex = {
  currency: 'EUR',
  coins: [{ coin: 'BTC' as CoinId, first: '2014-01-07' as CalendarDate, last: '2026-12-03' as CalendarDate }],
};
const [BTC = null] = pageCoins(INDEX, [{ id: 'BTC' as CoinId, name: 'Bitcoin', decimals: 8 }]);
const typed = (paid: string, date: string, coin = BTC) => readEntry({ coin, paid, date }, TODAY);

describe('readEntry', () => {
  it('reads a whole entry and prices a day within the coin’s closes', () => {
    expect(typed('100', '2025-03-01')).toEqual({
      kind: 'ok',
      entry: { coin: 'BTC', paid: '100', date: '2025-03-01' },
      priced: true,
    });
  });

  it('reads a comma as the decimal point when it cannot be a group, as en-GB’s number input does', () => {
    expect(typed('100,50', '2025-03-01')).toMatchObject({ kind: 'ok', entry: { paid: '100.5' } });
    expect(typed('1,000', '2025-03-01')).toMatchObject({ kind: 'ok', entry: { paid: '1000' } });
  });

  it('reads the amount in the page’s number locale, so /pt/record takes 12,50 as twelve and a half', () => {
    const pt = (paid: string) => readEntry({ coin: BTC, paid, date: '2025-03-01' }, TODAY, 'pt-PT');
    expect(pt('12,50')).toMatchObject({ kind: 'ok', entry: { paid: '12.5' } });
    expect(pt('1 234,5')).toMatchObject({ kind: 'ok', entry: { paid: '1234.5' } });
    expect(typed('1 234,5', '2025-03-01')).toMatchObject({ kind: 'invalid' });
    expect(typed('12,50', '2025-03-01')).toMatchObject({ kind: 'ok', entry: { paid: '12.5' } });
  });

  it('names the coin’s hint when no coin is chosen', () => {
    expect(typed('100', '2025-03-01', null)).toEqual({ kind: 'invalid', hints: ['no-coin'] });
  });

  it.each(['', '0', '0.00', 'abc', '-5', '1e3'])('names the amount’s hint for %j', (paid) => {
    expect(typed(paid, '2025-03-01')).toEqual({ kind: 'invalid', hints: ['amount'] });
  });

  it.each(['', '2009-01-02', '2026-12-10', '2026-02-30', '01/03/2025'])('names the date’s hint for %j', (date) => {
    expect(typed('100', date)).toEqual({ kind: 'invalid', hints: ['range'] });
  });

  it('takes the first day and today, the bounds of the date field', () => {
    expect(typed('100', '2009-01-03')).toMatchObject({ kind: 'ok', priced: false });
    expect(typed('100', TODAY)).toMatchObject({ kind: 'ok', priced: false });
  });

  it('names every hint at once, in the order of the fields', () => {
    expect(typed('', '', null)).toEqual({ kind: 'invalid', hints: ['no-coin', 'amount', 'range'] });
  });

  it('prices the first and last close and nothing outside them, so no request is made for those days', () => {
    expect(typed('100', '2014-01-07')).toMatchObject({ kind: 'ok', priced: true });
    expect(typed('100', '2026-12-03')).toMatchObject({ kind: 'ok', priced: true });
    expect(typed('100', '2014-01-06')).toMatchObject({ kind: 'ok', priced: false });
    expect(typed('100', '2026-12-07')).toEqual({
      kind: 'ok',
      entry: { coin: 'BTC', paid: '100', date: '2026-12-07' },
      priced: false,
    });
  });
});

// Typed units over an estimate (or over a day with no close): read as the amount is, at most the coin's decimals.
describe('readUnits', () => {
  it('reads typed units in en-GB, a comma that cannot group as the point', () => {
    expect(readUnits('0.5', 8)).toBe('0.5');
    expect(readUnits('0,5', 8)).toBe('0.5');
    expect(readUnits(' 1,234.5 ', 8)).toBe('1234.5');
  });

  it('reads typed units in the page’s number locale when it gives one', () => {
    expect(readUnits('0,5', 8, 'pt-PT')).toBe('0.5');
    expect(readUnits('1 234,5', 1, 'pt-PT')).toBe('1234.5');
  });

  it('takes as many decimal places as the coin has, and trailing zeros do not count', () => {
    expect(readUnits('0.00000001', 8)).toBe('0.00000001');
    expect(readUnits('12', 0)).toBe('12');
    expect(readUnits('1.50', 1)).toBe('1.5');
  });

  it.each([
    ['', 8],
    ['0', 8],
    ['0.000', 8],
    ['-1', 8],
    ['abc', 8],
    ['1e3', 8],
    ['0.000000001', 8],
    ['1.5', 0],
    ['0.25', 1],
  ])('gives null for %j at %i places', (text, decimals) => {
    expect(readUnits(text, decimals)).toBeNull();
  });
});
