// The money module (ADR-0017): exact decimals over big.js behind branded string types. Nothing outside
// this folder imports big.js. Values travel as plain decimal strings (never exponent notation); every
// division names its rounding mode; amounts are never JavaScript numbers.
import * as z from 'zod/mini';
import { big, divide, ROUNDING_MODE, type Rounding, toDecimal } from './exact';

const DECIMAL_PATTERN = /^-?(0|[1-9]\d*)(\.\d+)?$/;
const NEGATIVE_ZERO = /^-0(\.0+)?$/;

/** A plain decimal string: optional minus, no exponent, no leading zeros, no negative zero. */
export function isDecimalString(value: string): boolean {
  return DECIMAL_PATTERN.test(value) && !NEGATIVE_ZERO.test(value);
}

const decimalString = (what: string) =>
  z.string().check(z.refine(isDecimalString, `Expected a plain decimal string for ${what}`));

export const MoneySchema = decimalString('money').brand<'Money'>();
export const UnitsSchema = decimalString('units').brand<'Units'>();
export const PriceSchema = decimalString('a price').brand<'Price'>();
export const PercentSchema = decimalString('a percentage').brand<'Percent'>();
export const RatioSchema = decimalString('a ratio').brand<'Ratio'>();

/** An amount in a fiat currency (the plan's pay currency unless stated). */
export type Money = z.infer<typeof MoneySchema>;
/** A quantity of a coin, up to ten decimals. */
export type Units = z.infer<typeof UnitsSchema>;
/** Money per unit of a coin. */
export type Price = z.infer<typeof PriceSchema>;
/** 0 to 100 for shares; signed for changes. */
export type Percent = z.infer<typeof PercentSchema>;
/** A dimensionless ratio: fractions, multiples. */
export type Ratio = z.infer<typeof RatioSchema>;

export type Decimal = Money | Units | Price | Percent | Ratio;

export type { Rounding };

/** Parses a decimal string from storage or a validated input, normalised; null for anything else. */
export function parseDecimal<T extends Decimal>(value: string): T | null {
  return isDecimalString(value) ? toDecimal<T>(big(value)) : null;
}

/** For literals in code and tests: a malformed string is a programmer error. */
export function decimal<T extends Decimal>(value: string): T {
  const parsed = parseDecimal<T>(value);
  if (parsed === null) throw new TypeError(`"${value}" is not a plain decimal string`);
  return parsed;
}

export function plus<T extends Decimal>(a: T, b: T): T {
  return toDecimal<T>(big(a).plus(big(b)));
}

export function minus<T extends Decimal>(a: T, b: T): T {
  return toDecimal<T>(big(a).minus(big(b)));
}

export function sum<T extends Decimal>(values: readonly T[]): T {
  return toDecimal<T>(values.reduce((total, value) => total.plus(big(value)), big('0')));
}

export function negate<T extends Decimal>(value: T): T {
  return toDecimal<T>(big(value).neg());
}

export function abs<T extends Decimal>(value: T): T {
  return toDecimal<T>(big(value).abs());
}

export function compare(a: Decimal, b: Decimal): -1 | 0 | 1 {
  return big(a).cmp(big(b));
}

export function isZero(value: Decimal): boolean {
  return big(value).eq(big('0'));
}

export function isPositive(value: Decimal): boolean {
  return big(value).gt(big('0'));
}

export function isNegative(value: Decimal): boolean {
  return big(value).lt(big('0'));
}

export function max<T extends Decimal>(first: T, ...rest: T[]): T {
  return rest.reduce((best, value) => (compare(value, best) > 0 ? value : best), first);
}

export function min<T extends Decimal>(first: T, ...rest: T[]): T {
  return rest.reduce((best, value) => (compare(value, best) < 0 ? value : best), first);
}

/** Rounds to `dp` decimal places with an explicit mode. No division is involved, so it is exact. */
export function round<T extends Decimal>(value: T, dp: number, mode: Rounding): T {
  return toDecimal<T>(big(value).round(dp, ROUNDING_MODE[mode]));
}

/** The number of decimal places a normalised value is written with. */
export function decimalPlaces(value: Decimal): number {
  const point = value.indexOf('.');
  return point === -1 ? 0 : value.length - point - 1;
}

/** `a / b` at `dp` places under `mode`; the caller names the result's unit. */
export function quotient<R extends Decimal>(a: Decimal, b: Decimal, dp: number, mode: Rounding): R {
  return toDecimal<R>(divide(big(a), big(b), dp, mode));
}

/** Exact product; the caller names the result's unit (units × price → money, money × ratio → money). */
export function product<R extends Decimal>(a: Decimal, b: Decimal): R {
  return toDecimal<R>(big(a).times(big(b)));
}

/** The value of `units` at `price`, exact. */
export function valueAt(units: Units, price: Price): Money {
  return product<Money>(units, price);
}

/** Money per unit, rounded half-even to `dp` places: a derived value, never stored (docs/DOMAIN.md §2.2). */
export function impliedPrice(amount: Money, units: Units, dp = 10): Price {
  return quotient<Price>(amount, units, dp, 'half-even');
}

/** Units an amount buys at a price, rounded toward zero to the coin's decimals (ADR-0017). */
export function unitsFor(amount: Money, price: Price, decimals: number): Units {
  return quotient<Units>(amount, price, decimals, 'down');
}

/** `part / whole × 100`, rounded half-even to `dp` places. */
export function percentage(part: Decimal, whole: Decimal, dp = 4): Percent {
  return toDecimal<Percent>(divide(big(part).times(big('100')), big(whole), dp, 'half-even'));
}

/** `a / b` as a dimensionless ratio, rounded half-even to `dp` places. */
export function ratio(a: Decimal, b: Decimal, dp = 12): Ratio {
  return quotient<Ratio>(a, b, dp, 'half-even');
}
