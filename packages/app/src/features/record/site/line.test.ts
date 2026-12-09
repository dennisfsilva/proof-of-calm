import {
  type CalendarDate,
  type CoinId,
  compare,
  decimal,
  type HoldingRule,
  type Money,
  type Price,
  product,
  type Units,
} from '@proofofcalm/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { daysHeld, estimateUnits, holdingLine, lineView } from './line.ts';
import type { Purchase } from './record.ts';
import { decodePageRule, encodePageRule, type HoldingRules } from './rules.ts';

// One purchase's line on the record page: the units its amount bought at the day's reference close, the days held,
// and the day it leaves Portugal's holding period, each from the core (docs/DOMAIN.md §3.7 and §8). Another country,
// or none chosen, shows no date (docs/ROADMAP.md M3).

const day = (value: string) => value as CalendarDate;
const PT: HoldingRules = { rule: { kind: 'days', days: 365, effect: 'exempt' }, overrides: [] };
const DE_RULE: HoldingRule = { kind: 'years', years: 1, effect: 'exempt' };

describe('holdingLine', () => {
  it('dates a Portuguese purchase 365 days on, through a leap day', () => {
    expect(holdingLine(day('2026-03-01'), 'pt', PT)).toEqual({ kind: 'dated', from: '2027-03-01', effect: 'exempt' });
    expect(holdingLine(day('2024-02-29'), 'pt', PT)).toEqual({ kind: 'dated', from: '2025-02-28', effect: 'exempt' });
  });

  it('gives no date for another country or none chosen, whatever rule it is handed', () => {
    for (const rules of [PT, { rule: DE_RULE, overrides: [] }, null]) {
      expect(holdingLine(day('2026-03-01'), 'other', rules)).toEqual({ kind: 'none' });
      expect(holdingLine(day('2026-03-01'), null, rules)).toEqual({ kind: 'none' });
    }
  });

  it('says under review, with no date, when Portugal has no reviewed rule', () => {
    expect(holdingLine(day('2026-03-01'), 'pt', null)).toEqual({ kind: 'under-review' });
  });

  it('takes an enacted override for the purchase date', () => {
    const rules: HoldingRules = {
      rule: PT.rule,
      overrides: [{ acquiredFrom: day('2027-01-01'), rule: { kind: 'none' }, note: 'An enacted change.' }],
    };
    expect(holdingLine(day('2027-02-01'), 'pt', rules)).toEqual({ kind: 'none' });
    expect(holdingLine(day('2026-12-31'), 'pt', rules)).toEqual({
      kind: 'dated',
      from: '2027-12-31',
      effect: 'exempt',
    });
  });
});

describe('the rule the markup carries', () => {
  it('reads back what it wrote through the core’s schemas', () => {
    const rules: HoldingRules = {
      rule: DE_RULE,
      overrides: [{ acquiredFrom: day('2027-01-01'), rule: { kind: 'none' }, note: 'An enacted change.' }],
    };
    expect(decodePageRule(encodePageRule(rules))).toEqual(rules);
    expect(decodePageRule(encodePageRule(PT))).toEqual(PT);
  });

  it.each([
    ['text that is not JSON', '{"rule":'],
    ['a rule the core refuses', JSON.stringify({ rule: { kind: 'days', days: 0, effect: 'exempt' }, overrides: [] })],
    ['an extra key', JSON.stringify({ ...PT, underReview: false })],
    ['no overrides', JSON.stringify({ rule: PT.rule })],
  ])('gives null for %s', (_, text) => {
    expect(decodePageRule(text)).toBeNull();
  });
});

describe('daysHeld', () => {
  it('counts calendar days from the purchase, 0 on its own day', () => {
    expect(daysHeld(day('2026-03-01'), day('2026-03-01'))).toBe(0);
    expect(daysHeld(day('2024-02-28'), day('2024-03-01'))).toBe(2);
    expect(daysHeld(day('2025-12-08'), day('2026-12-08'))).toBe(365);
  });
});

describe('estimateUnits', () => {
  it('gives exact decimals, cut toward zero at the coin’s decimals', () => {
    expect(estimateUnits('100' as Money, '30000' as Price, 8)).toBe('0.00333333');
    expect(estimateUnits('250.5' as Money, '0.5' as Price, 6)).toBe('501');
    expect(estimateUnits('0.01' as Money, '61234.56' as Price, 8)).toBe('0.00000016');
  });

  it('gives null, not 0, when the amount buys less than one unit at the coin’s decimals', () => {
    // LUNC at 0 decimals: 50 EUR at a close of 106.64 cuts to 0 units, which the page shows as no estimate.
    expect(estimateUnits('50' as Money, '106.64' as Price, 0)).toBeNull();
    expect(estimateUnits('106.64' as Money, '106.64' as Price, 0)).toBe('1');
  });

  it('never buys more than was paid', () => {
    // Cheap per run (two big.js operations); 200 runs stay far under a third of the timeout, CI's 6× included.
    const cents = (max: bigint) =>
      fc.bigInt({ min: 1n, max }).map((n) => `${n / 100n}.${`${n % 100n}`.padStart(2, '0')}`);
    fc.assert(
      fc.property(cents(10n ** 9n), cents(10n ** 10n), fc.integer({ min: 0, max: 18 }), (paid, close, decimals) => {
        const units = estimateUnits(decimal<Money>(paid), decimal<Price>(close), decimals) ?? decimal<Units>('0');
        expect(compare(product<Money>(units, decimal<Price>(close)), decimal<Money>(paid))).toBeLessThanOrEqual(0);
      }),
      { numRuns: 200 },
    );
  });
});

describe('lineView', () => {
  const bought = (date: string, units: string | null = '0.00333333'): Purchase => ({
    id: date,
    coin: 'BTC' as CoinId,
    paid: '100' as Money,
    date: day(date),
    units: units as Units | null,
    estimated: true,
    krakenOnly: false,
    fromUsd: false,
  });

  it('fills a Portuguese line with its units, the days held and the day it leaves the holding period', () => {
    expect(lineView(bought('2026-03-01'), 'pt', PT, day('2026-12-08'))).toEqual({
      units: '0.00333333',
      held: { form: 'other', count: 282 },
      holding: '2027-03-01',
    });
  });

  it('gives no holding date for another country, none chosen, or Portugal under review', () => {
    for (const [country, rules] of [
      ['other', PT],
      [null, PT],
      ['pt', null],
    ] as const) {
      expect(lineView(bought('2026-03-01'), country, rules, day('2026-12-08')).holding).toBeNull();
    }
  });

  it('gives no units on a day with no close', () => {
    expect(lineView(bought('2026-12-07', null), 'pt', PT, day('2026-12-08')).units).toBeNull();
  });

  it('takes the singular form for one day held, and the plural for none or many', () => {
    expect(lineView(bought('2026-12-07'), null, null, day('2026-12-08')).held).toEqual({ form: 'one', count: 1 });
    expect(lineView(bought('2026-12-08'), null, null, day('2026-12-08')).held).toEqual({ form: 'other', count: 0 });
    expect(lineView(bought('2026-12-06'), null, null, day('2026-12-08')).held).toEqual({ form: 'other', count: 2 });
  });
});
