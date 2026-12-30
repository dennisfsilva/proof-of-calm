import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { money, units } from '../../test/builders';
import { afterFee, afterSale, costLeft, stillIn, withMore } from './cost-left';
import { compare, isNegative, plus, sum } from './decimal';

// docs/DOMAIN.md §3.17. The model keeps what is still in the purchase as one fraction and multiplies at every step, in
// cents; `costLeft` multiplies only when a fee or an arrival ends a run of sales.

const step = fc.record({
  kind: fc.constantFrom('sale', 'sale', 'fee', 'more'),
  /** Of 8 parts of the units there; 8 takes them all. */
  share: fc.integer({ min: 1, max: 8 }),
  more: fc.constantFrom('0', '0.01', '9.99', '0.05', '1.23', '100'),
});
const purchase = fc.record({
  paid: fc.constantFrom('0', '0.01', '1.01', '100', '10.05', '200.01'),
  units: fc.integer({ min: 1, max: 5000 }),
  steps: fc.array(step, { maxLength: 14 }),
});

const cents = (value: string) => {
  const [whole = '', places = ''] = value.split('.');
  return BigInt(whole + places.padEnd(2, '0'));
};
/** The whole number nearest to `over / under`, a tie to the even one. */
const nearest = (over: bigint, under: bigint) => {
  const down = over / under;
  const twice = 2n * (over - down * under);
  return twice > under || (twice === under && down % 2n === 1n) ? down + 1n : down;
};

describe('cost left in a purchase (docs/DOMAIN.md §3.17)', () => {
  it('shows the exact total that has left, rounded once, and adds up to what was paid', () => {
    fc.assert(
      fc.property(purchase, ({ paid, units: bought, steps }) => {
        let cost = costLeft(money(paid), units(String(bought)), 2, 0);
        let here = bought;
        let whole = money(paid);
        const parts = [money('0')];
        let [over, under] = [cents(paid), 1n];
        for (const { kind, share, more } of steps) {
          if (here === 0) break;
          const taken = Math.ceil((here * share) / 8);
          if (kind === 'more') {
            cost = withMore(cost, money(more));
            whole = plus(whole, money(more));
            over += cents(more) * under;
          } else if (kind === 'fee') {
            cost = afterFee(cost, units(String(taken)));
            here -= taken;
          } else {
            const sold = afterSale(cost, units(String(taken)));
            cost = sold.cost;
            parts.push(sold.part);
            over *= BigInt(here - taken);
            under *= BigInt(here);
            here -= taken;
            expect(isNegative(sold.part)).toBe(false);
            expect(cents(sum(parts))).toBe(nearest(cents(whole) * under - over, under));
          }
          expect(compare(plus(sum(parts), stillIn(cost)), whole)).toBe(0);
        }
      }),
      { numRuns: 100 },
    );
  });
});
