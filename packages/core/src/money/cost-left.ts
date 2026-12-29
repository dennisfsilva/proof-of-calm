// What was paid for a purchase and what of it has left with its sales (docs/DOMAIN.md §3.17, ADR-0072 items 13 and 14),
// in whole numbers, so nothing is lost before the one rounding. Not in the barrel: portfolio/held.ts is its caller.

import { type Decimal, decimalPlaces, type Money, type Units } from './decimal';
import { big, toDecimal } from './exact';

/** What was paid for a purchase, what of it has left as shown, and what is still in it as an exact fraction. */
export type CostLeft = {
  /** Decimals the figures are rounded to; `paid`, `shown` and `over / under` count steps of 10^-digits. */
  readonly digits: number;
  /** With what arrived from other purchases. */
  readonly paid: bigint;
  /** What has left, as shown. */
  readonly shown: bigint;
  /** Still in it when the current run of sales began, exact: `over / under`. */
  readonly over: bigint;
  readonly under: bigint;
  /** Its units at that moment, and now, in steps of 10^-unitDigits. */
  readonly from: bigint;
  readonly units: bigint;
  readonly unitDigits: number;
};

/** `value` in steps of 10^-digits; it has no more decimals than that. */
function toSteps(value: Decimal, digits: number): bigint {
  return BigInt(value.replace('.', '')) * 10n ** BigInt(digits - decimalPlaces(value));
}

function fromSteps(steps: bigint, digits: number): Money {
  return toDecimal<Money>(big(`${steps}e-${digits}`));
}

/** `over / under` to the nearest whole number, a tie to the even one; neither is negative. */
function roundHalfEven(over: bigint, under: bigint): bigint {
  const down = over / under;
  const twice = 2n * (over % under);
  return twice > under || (twice === under && down % 2n === 1n) ? down + 1n : down;
}

/** A purchase nothing has left yet: rounded to the currency's digits, or to those of `paid` when it has more. */
export function costLeft(paid: Money, units: Units, minorDigits: number, unitDigits: number): CostLeft {
  const digits = Math.max(minorDigits, decimalPlaces(paid));
  const [over, from] = [toSteps(paid, digits), toSteps(units, unitDigits)];
  return { digits, paid: over, shown: 0n, over, under: 1n, from, units: from, unitDigits };
}

/**
 * Ends the run of sales: what is still in the purchase becomes the fraction itself. During a run only `units` changes,
 * so the numbers grow with every change from sales to a fee and not with every sale.
 */
function endRun(cost: CostLeft): CostLeft {
  const { over, under, from, units } = cost;
  return units === from ? cost : { ...cost, over: over * units, under: under * from, from: units };
}

/** After a sale of `units`, and the part of the cost it took: the new rounded total that has left, less the old one. */
export function afterSale(cost: CostLeft, units: Units): { readonly cost: CostLeft; readonly part: Money } {
  const { digits, paid, over, under, from, unitDigits } = cost;
  const left = cost.units - toSteps(units, unitDigits);
  const total = roundHalfEven(paid * under * from - over * left, under * from);
  // Finer digits that arrived since can put the total under what was shown before.
  const shown = total > cost.shown ? total : cost.shown;
  return { cost: { ...cost, shown, units: left }, part: fromSteps(shown - cost.shown, digits) };
}

/** After a network fee of `units`: fewer units, the same cost. */
export function afterFee(cost: CostLeft, units: Units): CostLeft {
  const ended = endRun(cost);
  const left = ended.units - toSteps(units, cost.unitDigits);
  return { ...ended, from: left, units: left };
}

/** With `more` arrived from a purchase that has no units left; from now on rounded to the finer digits of the two. */
export function withMore(cost: CostLeft, more: Money): CostLeft {
  const ended = endRun(cost);
  const digits = Math.max(cost.digits, decimalPlaces(more));
  const [finer, added] = [10n ** BigInt(digits - cost.digits), toSteps(more, digits)];
  return {
    ...ended,
    digits,
    paid: cost.paid * finer + added,
    shown: cost.shown * finer,
    over: ended.over * finer + added * ended.under,
  };
}

/** What was paid less what has left as shown. */
export function stillIn(cost: CostLeft): Money {
  return fromSteps(cost.paid - cost.shown, cost.digits);
}
