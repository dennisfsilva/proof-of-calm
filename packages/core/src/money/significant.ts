// The money module's significant-figure helpers (ADR-0017), and `percentOf`, which only the simulator
// uses. They live apart from decimal.ts so Today's entry chunk stays without them: only lazy screens and
// the server import them, and a module the entry does not reach stays out of it (docs/ENGINEERING.md §4).
import type { Decimal, Money, Percent } from './decimal';
import { big, divide, ROUNDING_MODE, type Rounding, toDecimal } from './exact';

/**
 * Rounds to `figures` significant figures, but never at fewer than `dp` decimal places, so a value far
 * below one step of `dp` (a coin priced under a cent) keeps its own digits instead of rounding to 0.
 * Exact, as `round` is; 0 stays 0.
 */
export function roundSignificant<T extends Decimal>(value: T, figures: number, dp: number, mode: Rounding): T {
  const exact = big(value);
  // big.js keeps the exponent of the leading digit: 73732.75 has e = 4, 0.0000123 has e = -5.
  return toDecimal<T>(exact.round(Math.max(dp, figures - 1 - exact.e), ROUNDING_MODE[mode]));
}

/**
 * A JavaScript number from outside the core (the prototype's JSON, §7) as a decimal rounded half-even
 * to `dp` places. Its shortest round-trip spelling is taken as what was typed, so 2.675 rounds to 2.68.
 * A number that is not finite is a programmer error; callers check first.
 */
export function fromFloat<T extends Decimal>(value: number, dp: number): T {
  if (!Number.isFinite(value)) throw new RangeError(`${value} is not a finite number`);
  return toDecimal<T>(big(String(value)).round(dp, ROUNDING_MODE['half-even']));
}

/**
 * A number from outside the core as `roundSignificant` would round its shortest spelling: at `figures`
 * significant figures, never at fewer than `dp` places, half-even and once, so a price far below one step
 * of `dp` keeps its own digits (3.123456789e-7 at 10 and 10 is 0.0000003123456789). 0 gives "0"; a number
 * that is not finite is a programmer error.
 */
export function fromFloatSignificant<T extends Decimal>(value: number, figures: number, dp: number): T {
  if (!Number.isFinite(value)) throw new RangeError(`${value} is not a finite number`);
  const exact = big(String(value));
  return toDecimal<T>(exact.round(Math.max(dp, figures - 1 - exact.e), ROUNDING_MODE['half-even']));
}

/**
 * `a / b` as `roundSignificant` would round the exact quotient: at `figures` significant figures, never at fewer
 * than `dp` places, rounded once with `mode`. The quotient's leading digit lies at most one place past
 * `b.e - a.e`, and truncating never moves it, so a division cut there finds it; one division then rounds.
 */
export function quotientSignificant<R extends Decimal>(
  a: Decimal,
  b: Decimal,
  figures: number,
  dp: number,
  mode: Rounding,
): R {
  const [x, y] = [big(a), big(b)];
  const leading = divide(x, y, Math.max(0, y.e - x.e + 1), 'down');
  return toDecimal<R>(divide(x, y, Math.max(dp, figures - 1 - leading.e), mode));
}

/** `share` percent of `total`, exact: dividing by 100 only moves the point. */
export function percentOf(total: Money, share: Percent): Money {
  return toDecimal<Money>(big(total).times(big(share)).times(big('0.01')));
}
