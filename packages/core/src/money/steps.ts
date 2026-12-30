// Amounts as whole numbers of their smallest step (ADR-0017), for sums and products over many of them. Not in the
// barrel: cost-left.ts and the worth modules of portfolio/ are its callers.

import { type Decimal, decimalPlaces, type Money } from './decimal';
import { big, toDecimal } from './exact';

/** `value` in steps of 10^-digits; it has no more decimals than that. */
export function toSteps(value: Decimal, digits: number): bigint {
  return BigInt(value.replace('.', '')) * 10n ** BigInt(digits - decimalPlaces(value));
}

export function fromSteps(steps: bigint, digits: number): Money {
  return toDecimal<Money>(big(`${steps}e-${digits}`));
}

/** `over / under` to the nearest whole number, a tie to the even one; neither is negative. */
export function roundHalfEven(over: bigint, under: bigint): bigint {
  const down = over / under;
  const twice = 2n * (over % under);
  return twice > under || (twice === under && down % 2n === 1n) ? down + 1n : down;
}
