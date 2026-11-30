// How the price routes write CoinGecko's floats as decimals (docs/DOMAIN.md §3.6 and §9): ten significant
// figures, never at fewer than ten decimal places, rounded half-even once (`fromFloatSignificant`). Every
// price of 0.1 or more is written as the ten-decimal rule wrote it before; a price under 0.1 keeps ten
// figures, within 5e-10 of itself, instead of a ten-decimal step that left 0.0000003123 of 3.123456789e-7
// and 0 of 4.2e-11.

/** The significant figures a quoted price or close keeps. */
export const QUOTE_FIGURES = 10;
/** The decimal places a quoted price or close keeps at the least. */
export const QUOTE_DP = 10;
