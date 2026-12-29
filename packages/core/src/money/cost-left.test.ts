import { describe, expect, it } from 'vitest';
import { money, units } from '../../test/builders';
import { afterFee, afterSale, type CostLeft, costLeft, stillIn, withMore } from './cost-left';

/** Sells each quantity in turn: the parts, and what is left. */
function sell(cost: CostLeft, ...quantities: string[]) {
  let left = cost;
  const parts = quantities.map((quantity) => {
    const sold = afterSale(left, units(quantity));
    left = sold.cost;
    return sold.part;
  });
  return { parts, left };
}

describe('cost left in a purchase (docs/DOMAIN.md §3.17)', () => {
  it('gives each sale the difference of two rounded totals, and the last one the rest', () => {
    const { parts, left } = sell(costLeft(money('0.01'), units('3'), 2, 0), '1', '1', '1');
    expect(parts).toEqual(['0', '0.01', '0']);
    expect(stillIn(left)).toBe('0');
  });

  it('rounds a tie to the even cent', () => {
    expect(sell(costLeft(money('0.05'), units('2'), 2, 0), '1').parts).toEqual(['0.02']);
    expect(sell(costLeft(money('0.03'), units('2'), 2, 0), '1').parts).toEqual(['0.02']);
  });

  it('rounds to the last digit of a paid figure that has more than the currency', () => {
    expect(sell(costLeft(money('10.005'), units('3'), 2, 0), '1', '1', '1').parts).toEqual(['3.335', '3.335', '3.335']);
  });

  it('leaves the cost with the units a fee did not take', () => {
    const half = sell(costLeft(money('100'), units('1'), 2, 1), '0.5').left;
    const paid = afterFee(half, units('0.1'));
    expect(stillIn(paid)).toBe('50');
    expect(sell(paid, '0.2', '0.2').parts).toEqual(['25', '25']);
  });

  it('keeps what is still in a purchase whose last units a fee took', () => {
    const third = sell(costLeft(money('100'), units('3'), 2, 0), '1').left;
    expect(stillIn(afterFee(third, units('2')))).toBe('66.67');
  });

  it('adds what arrives to what is still in it, also between two sales', () => {
    const before = sell(costLeft(money('60'), units('3'), 2, 0), '1').left;
    const more = withMore(before, money('100'));
    expect(stillIn(more)).toBe('140');
    expect(sell(more, '1').parts).toEqual(['70']);
  });

  it('rounds later sales to the finer digits of what arrived and leaves what was shown', () => {
    const more = withMore(sell(costLeft(money('1.01'), units('3'), 2, 4), '2').left, money('9.999'));
    const { parts, left } = sell(more, '0.0001');
    expect(parts).toEqual(['0.004']);
    expect(stillIn(left)).toBe('10.335');
  });

  it('gives no part below zero when the finer total lies under what was shown', () => {
    // €0.67 was shown for 0.6666…; the next total is 0.667 at three digits.
    const more = withMore(sell(costLeft(money('2'), units('3'), 2, 4), '1').left, money('0.001'));
    const { parts, left } = sell(more, '0.0001', '1.9999');
    expect(parts).toEqual(['0', '1.331']);
    expect(stillIn(left)).toBe('0');
  });
});
