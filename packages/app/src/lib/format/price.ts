// A coin's price as Portfolio and onboarding show it (docs/DESIGN.md §5, Number typography, rule 11): half-even
// at PRICE_FIGURES significant figures, never at fewer decimals than the currency's minor unit, trailing zeros
// kept, so a coin under a cent never reads 0,00 € (0.000000312345679 shows 0,0000003123 €), 1.2003 shows 1,200 €
// beside 1,234 € and a price of 10 or more reads as before.
// Imported directly, never through ./index, so Today's entry chunk stays without it (docs/ENGINEERING.md §4).
import {
  type CurrencyCode,
  MINOR_UNITS,
  PRICE_FIGURES,
  type Price,
  roundSignificant,
} from '@proofofcalm/core';
import type { Formatters } from '.';

export function shownPrice(format: Formatters, price: Price, currency: CurrencyCode): string {
  const minor = MINOR_UNITS[currency];
  const rounded = roundSignificant(price, PRICE_FIGURES, minor, 'half-even');
  const exponent = leadingExponent(rounded);
  const decimals = exponent === undefined ? minor : Math.max(minor, PRICE_FIGURES - 1 - exponent);
  return format.money(rounded, currency, { decimals });
}

/**
 * The power of ten of a decimal's first significant digit, read from its digits after rounding (so
 * 0.0099999 rounded to 0.01 gives -2, 1.2 gives 0, 80123.46 gives 4); undefined for zero.
 */
function leadingExponent(value: string): number | undefined {
  const [whole = '', fraction = ''] = value.replace('-', '').split('.');
  const integer = whole.replace(/^0+/, '');
  if (integer !== '') return integer.length - 1;
  const zeros = fraction.length - fraction.replace(/^0+/, '').length;
  return zeros === fraction.length ? undefined : -(zeros + 1);
}
