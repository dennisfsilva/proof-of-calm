// A coin's price as Portfolio and onboarding show it (docs/DOMAIN.md §9, PRICE_FIGURES): half-even at
// PRICE_FIGURES significant figures, or at the currency's minor unit when that keeps more, so a coin under a
// cent never reads 0,00 € (0.000000312345679 shows 0,0000003123 €) and a price of 10 or more reads as before.
// Imported directly, never through ./index, so Today's entry chunk stays without it (docs/ENGINEERING.md §4).
import {
  type CurrencyCode,
  decimalPlaces,
  MINOR_UNITS,
  PRICE_FIGURES,
  type Price,
  roundSignificant,
} from '@proofofcalm/core';
import type { Formatters } from '.';

export function shownPrice(format: Formatters, price: Price, currency: CurrencyCode): string {
  const minor = MINOR_UNITS[currency];
  const rounded = roundSignificant(price, PRICE_FIGURES, minor, 'half-even');
  return format.money(rounded, currency, { decimals: Math.max(minor, decimalPlaces(rounded)) });
}
