// The money module's private arithmetic (ADR-0017): the big.js constructor, the rounding modes and the
// one division, shared by decimal.ts, significant.ts and steps.ts. Not in the barrel: callers use those three.
import Big from 'big.js';
import { assertNever } from '../result';

// A private constructor with its own settings (big.js: calling Big() without arguments returns an
// independent constructor). Strict mode rejects primitive numbers, so a float cannot slip in. DP 0 with
// rounding toward zero makes `div` an integer truncation; `divide` below decides the last digit.
const BigNumber = Big();
BigNumber.strict = true;
BigNumber.DP = 0;
BigNumber.RM = BigNumber.roundDown;
BigNumber.NE = -1_000_000;
BigNumber.PE = 1_000_000;

export type Rounding = 'down' | 'up' | 'half-up' | 'half-even';

export const ROUNDING_MODE = {
  down: BigNumber.roundDown,
  'half-up': BigNumber.roundHalfUp,
  'half-even': BigNumber.roundHalfEven,
  up: BigNumber.roundUp,
} as const;

export function big(value: string): Big {
  return new BigNumber(value);
}

/** `T` is one of decimal.ts's branded decimal strings; this module names none of them, so nothing cycles. */
export function toDecimal<T extends string>(value: Big): T {
  // toFixed() without arguments is normal notation with every digit (big.js API). A negative zero
  // keeps its sign internally but prints as "0", so "0" is the only zero that leaves this module.
  return value.toFixed() as T;
}

/** Whether a truncated quotient moves one step away from zero, given the remainder's size. */
function stepsAwayFromZero(mode: Rounding, halfComparison: -1 | 0 | 1, truncatedIsOdd: boolean): boolean {
  switch (mode) {
    case 'down':
      return false;
    case 'up':
      return true;
    case 'half-up':
      return halfComparison >= 0;
    case 'half-even':
      return halfComparison > 0 || (halfComparison === 0 && truncatedIsOdd);
    default:
      return assertNever(mode);
  }
}

/**
 * `a / b` rounded once to `dp` places under `mode`, with no double rounding (ADR-0017): the scaled
 * quotient is truncated, then twice the remainder against the divisor decides the last digit.
 * Division by zero is a programmer error; callers check first.
 */
export function divide(a: Big, b: Big, dp: number, mode: Rounding): Big {
  if (b.eq(big('0'))) throw new RangeError('Division by zero');
  const numerator = a.times(big('10').pow(dp));
  const truncated = numerator.div(b); // DP 0 and rounding toward zero: an integer
  const remainder = numerator.minus(truncated.times(b));
  const unit = big(`1e-${dp}`);
  if (remainder.eq(big('0'))) return truncated.times(unit);
  const half = remainder.abs().times(big('2')).cmp(b.abs());
  if (!stepsAwayFromZero(mode, half, !truncated.mod(big('2')).eq(big('0')))) return truncated.times(unit);
  const negative = numerator.lt(big('0')) !== b.lt(big('0'));
  return truncated.plus(big(negative ? '-1' : '1')).times(unit);
}
