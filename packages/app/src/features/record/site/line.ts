import {
  assertNever,
  type CalendarDate,
  daysBetween,
  type HoldingEffect,
  holdingStatus,
  isZero,
  type Money,
  type Price,
  type Units,
  unitsFor,
} from '@proofofcalm/core';
import type { PageCountry, Purchase } from './record';
import type { HoldingRules } from './rules';

// One purchase's line on the record page. Every figure comes from the core: the units from `unitsFor`, the days from
// `daysBetween`, the date from `holdingStatus` (docs/DOMAIN.md §3.7 and §8), never the page's own arithmetic.

/**
 * The units `paid` bought at the day's reference close, cut toward zero at the coin's decimals: an estimate. Null when
 * that cuts to 0, so a purchase never reads as having bought nothing.
 */
export function estimateUnits(paid: Money, close: Price, decimals: number): Units | null {
  const units = unitsFor(paid, close, decimals);
  return isZero(units) ? null : units;
}

/** Whole calendar days from the purchase to `today`, 0 on the purchase's own day. */
export function daysHeld(bought: CalendarDate, today: CalendarDate): number {
  return daysBetween(bought, today);
}

export type HoldingLine =
  | { readonly kind: 'none' }
  | { readonly kind: 'under-review' }
  | { readonly kind: 'dated'; readonly from: CalendarDate; readonly effect: HoldingEffect };

/**
 * The holding line of a purchase on `bought`. Only Portugal states a date (docs/ROADMAP.md M3): another country, or none
 * chosen (`null`), gives none, whatever rule is handed in. `rules` null is Portugal under review: no date at all.
 */
export function holdingLine(bought: CalendarDate, country: PageCountry, rules: HoldingRules | null): HoldingLine {
  switch (country) {
    case 'pt':
      return rules === null ? { kind: 'under-review' } : holdingStatus(bought, rules.rule, rules.overrides);
    case null:
    case 'other':
      return { kind: 'none' };
    default:
      return assertNever(country);
  }
}

export type LineView = {
  readonly units: Units | null;
  /** The days held and the plural form of the markup's template they take (English: `one` for 1 only). */
  readonly held: { readonly form: 'one' | 'other'; readonly count: number };
  /** The day the purchase leaves Portugal's holding period; null for another country, none chosen, or under review. */
  readonly holding: CalendarDate | null;
};

/** What a purchase's line shows on `today`, each value from the core through `daysHeld` and `holdingLine`. */
export function lineView(
  purchase: Purchase,
  country: PageCountry,
  rules: HoldingRules | null,
  today: CalendarDate,
): LineView {
  const count = daysHeld(purchase.date, today);
  const line = holdingLine(purchase.date, country, rules);
  return {
    units: purchase.units,
    held: { form: count === 1 ? 'one' : 'other', count },
    holding: line.kind === 'dated' ? line.from : null,
  };
}
