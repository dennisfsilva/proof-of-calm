import { describe, expect, it } from 'vitest';
import { date } from '../../test/builders';
import { type FxRates, FxRatesSchema } from '../schema/fx';
import type { PriceHistory } from '../schema/prices';
import { convertCloses, RATE_CARRY_DAYS, rateOn } from './convert';

// docs/DOMAIN.md §3.11, Converted closes. Synthetic rates and closes only: the calendar days are real
// (weekdays and Easter 2026), the values are not the ECB's.

const rates = (...days: [string, string][]): FxRates =>
  FxRatesSchema.parse(days.map(([d, rate]) => ({ date: d, rate })));
const closes = (...days: [string, string][]): PriceHistory => days as unknown as PriceHistory;

describe('FxRatesSchema', () => {
  it('accepts rates above zero in strictly ascending date order', () => {
    const days = [
      { date: '2026-04-02', rate: '1.1' },
      { date: '2026-04-07', rate: '0.000001' },
    ];
    expect(FxRatesSchema.parse(days)).toEqual(days);
    expect(FxRatesSchema.parse([])).toEqual([]);
  });

  it('refuses a repeated or descending date', () => {
    const repeated = [
      { date: '2026-04-02', rate: '1.1' },
      { date: '2026-04-02', rate: '1.2' },
    ];
    expect(FxRatesSchema.safeParse(repeated).success).toBe(false);
    const descending = [
      { date: '2026-04-03', rate: '1.1' },
      { date: '2026-04-02', rate: '1.2' },
    ];
    expect(FxRatesSchema.safeParse(descending).success).toBe(false);
  });

  it('refuses a rate of zero or below, a number, exponent notation or an unknown key', () => {
    for (const rate of ['0', '-1.1', '1e-7', 'abc', 1.1]) {
      expect(FxRatesSchema.safeParse([{ date: '2026-04-02', rate }]).success).toBe(false);
    }
    expect(FxRatesSchema.safeParse([{ date: '2026-04-02', rate: '1.1', currency: 'USD' }]).success).toBe(false);
    expect(FxRatesSchema.safeParse([{ date: '2026-02-30', rate: '1.1' }]).success).toBe(false);
  });
});

describe('rateOn', () => {
  const thursday = rates(['2026-03-31', '1.05'], ['2026-04-02', '1.1']);

  it('carries a rate at most four days, from the ECB longest gap', () => {
    expect(RATE_CARRY_DAYS).toBe(4);
  });

  it('reads the day itself, then the latest earlier rate up to four days after it', () => {
    expect(rateOn(thursday, date('2026-04-02'))).toBe('1.1');
    expect(rateOn(thursday, date('2026-04-01'))).toBe('1.05');
    expect(rateOn(thursday, date('2026-04-06'))).toBe('1.1');
  });

  it('is null five days after the latest rate, before the first and without rates', () => {
    expect(rateOn(thursday, date('2026-04-07'))).toBeNull();
    expect(rateOn(thursday, date('2026-03-30'))).toBeNull();
    expect(rateOn(rates(), date('2026-04-02'))).toBeNull();
  });
});

describe('convertCloses', () => {
  it('gives Saturday and Sunday the Friday rate', () => {
    const friday = rates(['2025-12-19', '1.2'], ['2025-12-22', '1.3']);
    const history = closes(['2025-12-19', '10'], ['2025-12-20', '20'], ['2025-12-21', '30'], ['2025-12-22', '40']);
    expect(convertCloses(history, friday)).toEqual([
      ['2025-12-19', '12'],
      ['2025-12-20', '24'],
      ['2025-12-21', '36'],
      ['2025-12-22', '52'],
    ]);
  });

  it('gives Good Friday to Easter Monday the Thursday rate, four days carried', () => {
    const easter = rates(['2026-04-02', '1.5'], ['2026-04-07', '2']);
    const history = closes(
      ['2026-04-02', '2'],
      ['2026-04-03', '4'],
      ['2026-04-04', '6'],
      ['2026-04-05', '8'],
      ['2026-04-06', '10'],
      ['2026-04-07', '12'],
    );
    expect(convertCloses(history, easter)).toEqual([
      ['2026-04-02', '3'],
      ['2026-04-03', '6'],
      ['2026-04-04', '9'],
      ['2026-04-05', '12'],
      ['2026-04-06', '15'],
      ['2026-04-07', '24'],
    ]);
  });

  it('drops a close five days after the latest rate, leaving a gap', () => {
    const fiveDays = rates(['2026-04-02', '1.5'], ['2026-04-08', '2']);
    const history = closes(['2026-04-06', '10'], ['2026-04-07', '12'], ['2026-04-08', '14']);
    expect(convertCloses(history, fiveDays)).toEqual([
      ['2026-04-06', '15'],
      ['2026-04-08', '28'],
    ]);
  });

  it('drops the closes before the first rate, and every close when there are no rates', () => {
    const late = rates(['2026-04-02', '1.5']);
    expect(convertCloses(closes(['2026-03-31', '10'], ['2026-04-01', '12'], ['2026-04-02', '14']), late)).toEqual([
      ['2026-04-02', '21'],
    ]);
    expect(convertCloses(closes(['2026-04-02', '14']), rates())).toEqual([]);
    expect(convertCloses(closes(), late)).toEqual([]);
  });

  it('writes a tiny product in plain notation, never exponent notation', () => {
    const converted = convertCloses(closes(['2026-04-02', '0.00000000004']), rates(['2026-04-02', '1.5']));
    expect(converted).toEqual([['2026-04-02', '0.00000000006']]);
  });

  it('keeps every digit of the product, unrounded', () => {
    const converted = convertCloses(closes(['2026-04-02', '12345.6789']), rates(['2026-04-02', '1.0987']));
    expect(converted).toEqual([['2026-04-02', '13564.19740743']]);
  });

  it('matches the hand-computed table of a December closed on the 25th and 26th', () => {
    // Rates on Tuesday 23 and Wednesday 24, none from Christmas to the weekend, then Monday 29.
    const december = rates(['2025-12-23', '1.1'], ['2025-12-24', '1.25'], ['2025-12-29', '0.9']);
    const history = closes(
      ['2025-12-22', '100'],
      ['2025-12-23', '200'],
      ['2025-12-24', '300.5'],
      ['2025-12-25', '10'],
      ['2025-12-26', '0.4'],
      ['2025-12-27', '8'],
      ['2025-12-28', '1.2'],
      ['2025-12-29', '50'],
      ['2025-12-30', '7.77'],
    );
    expect(convertCloses(history, december)).toEqual([
      ['2025-12-23', '220'],
      ['2025-12-24', '375.625'],
      ['2025-12-25', '12.5'],
      ['2025-12-26', '0.5'],
      ['2025-12-27', '10'],
      ['2025-12-28', '1.5'],
      ['2025-12-29', '45'],
      ['2025-12-30', '6.993'],
    ]);
  });
});
