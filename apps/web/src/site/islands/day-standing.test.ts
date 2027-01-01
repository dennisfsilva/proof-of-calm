import { abs, type Money, minus, percentage } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { dayStanding, euros as decimalOf } from './day-standing';

// Held to the core here for amounts at the edges, and for every point of both charts in landing/chart-data.test.ts.

const euros = (cents: number) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}` as Money;
const ofCore = (worth: number, against: number) => {
  const difference = minus(euros(worth), euros(against));
  return {
    kind: Number(difference) < 0 ? 'less' : Number(difference) > 0 ? 'more' : 'same',
    difference: Number(abs(difference)),
    percent: against === 0 ? null : Number(percentage(difference, euros(against))),
  };
};
const ofScript = (worth: number, against: number) => {
  const { difference, ...rest } = dayStanding(worth, against);
  return { ...rest, difference: difference / 100 };
};

describe('a day against what had been invested', () => {
  it('says which is larger, by how much and how large a part', () => {
    expect(dayStanding(75_00, 100_00)).toEqual({ kind: 'less', difference: 25_00, percent: -25 });
    expect(dayStanding(150_01, 100_00)).toEqual({ kind: 'more', difference: 50_01, percent: 50.01 });
    expect(dayStanding(100_00, 100_00)).toEqual({ kind: 'same', difference: 0, percent: 0 });
  });

  it('has no part of nothing', () => {
    expect(dayStanding(5, 0)).toEqual({ kind: 'more', difference: 5, percent: null });
    expect(dayStanding(0, 0)).toEqual({ kind: 'same', difference: 0, percent: null });
  });

  // 1 and 3 of 2,000,000 cents are 0.00005 and 0.00015 %: a tie, which goes to the even one each time.
  it('rounds a tie to the even one, both ways', () => {
    expect(dayStanding(2_000_001, 2_000_000).percent).toBe(0);
    expect(dayStanding(2_000_003, 2_000_000).percent).toBe(0.0002);
    expect(dayStanding(1_999_997, 2_000_000).percent).toBe(-0.0002);
  });

  it('is what the core says, from a cent to €90 million', () => {
    const against = [1, 3, 7, 99, 100, 6_667, 10_000, 123_456, 2_000_000, 7_654_321, 9_000_000_000];
    const worth = [0, 1, 2, 50, 101, 3_333, 9_999, 10_001, 1_999_999, 2_000_003, 87_654_321, 8_999_999_999];
    for (const paid of [0, ...against])
      for (const one of worth) expect(ofScript(one, paid), `${one} against ${paid}`).toEqual(ofCore(one, paid));
  });

  it('writes whole cents as the decimal that Intl takes, those under a euro too', () => {
    expect([0, 5, 50, 100, 123_456].map(decimalOf)).toEqual(['0.00', '0.05', '0.50', '1.00', '1234.56']);
  });
});
