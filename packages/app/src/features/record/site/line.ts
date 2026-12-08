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
import type { PageCountry } from './record';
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
