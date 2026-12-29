// The strip of the purchases still held, and what the line under it counts (docs/DOMAIN.md §3.16, ADR-0073). The
// planner's strip of a plan's phases is another thing: `strip` in ../plan/totals.ts.
import { STRIPE_CROWD } from '../constants';
import { type Age, ageOn } from '../dates/age';
import { type CalendarDate, dateParts, type Instant, minDate, monthKey } from '../dates/calendar';
import { isPositive, isZero, type Money, type Ratio, ratio, sum, type Units } from '../money/decimal';
import type { CoinId, EntityId } from '../schema/ids';
import { compareEntries } from './lots';

/** A purchase, one with nothing left too; `invested` is the cost of what is left of it, null when nobody knows it. */
export type StripeSource = {
  readonly id: EntityId;
  readonly coin: CoinId;
  readonly date: CalendarDate;
  readonly createdAt: Instant;
  readonly heldUnits: Units;
  readonly invested: Money | null;
};

export type Stripe = {
  /** The purchase's, or the first one's of its month. */
  readonly id: EntityId;
  /** One, or a month's. */
  readonly purchases: readonly EntityId[];
  /** Null when a month holds several coins. */
  readonly coin: CoinId | null;
  /** The first purchase's. */
  readonly date: CalendarDate;
  /** The calendar year, for the gap where a new one begins. */
  readonly year: number;
  /** Full years held, for the shade. */
  readonly years: number;
  /** What is known of it, added up; 0 when nothing is. */
  readonly cost: Money;
  /** How many of its purchases have a cost nobody knows. */
  readonly unknown: number;
  /** Of all stripes, 12 places, half to even. */
  readonly share: Ratio;
};

export type PurchaseStrip = {
  readonly stripes: readonly Stripe[];
  readonly monthly: boolean;
  /** Purchases in stripes without a width, for the line under the strip; 0 when nothing has a cost. */
  readonly withoutWidth: number;
};

type Group = { readonly first: StripeSource; readonly years: number; readonly purchases: StripeSource[] };

/** The purchases of each stripe, the oldest first: one each, or a month's with the same full years. */
function groups(held: readonly StripeSource[], today: CalendarDate, monthly: boolean): Group[] {
  const found: Group[] = [];
  for (const purchase of [...held].sort(compareEntries)) {
    const { years } = ageOn(purchase.date, today);
    const last = found.at(-1);
    if (monthly && last?.years === years && monthKey(last.first.date) === monthKey(purchase.date)) {
      last.purchases.push(purchase);
    } else {
      found.push({ first: purchase, years, purchases: [purchase] });
    }
  }
  return found;
}

/**
 * A stripe for each purchase still held, the oldest first; above `STRIPE_CROWD` of them a stripe is a month.
 * `purchases` may hold some with nothing left.
 */
export function purchaseStrip(purchases: readonly StripeSource[], today: CalendarDate): PurchaseStrip {
  const held = purchases.filter(({ heldUnits }) => isPositive(heldUnits));
  const monthly = held.length > STRIPE_CROWD;
  const total = sum(held.flatMap(({ invested }) => invested ?? []));
  const found = groups(held, today, monthly);
  const stripes = found.map(({ first, years, purchases }): Stripe => {
    const known = purchases.flatMap(({ invested }) => invested ?? []);
    const cost = sum(known);
    return {
      id: first.id,
      purchases: purchases.map(({ id }) => id),
      coin: purchases.every(({ coin }) => coin === first.coin) ? first.coin : null,
      date: first.date,
      year: dateParts(first.date).year,
      years,
      cost,
      unknown: purchases.length - known.length,
      share: isZero(total) ? ratio('1' as Ratio, String(found.length) as Ratio) : ratio(cost, total),
    };
  });
  const flat = isZero(total) ? [] : stripes.filter(({ cost }) => isZero(cost));
  return { stripes, monthly, withoutWidth: flat.flatMap(({ purchases }) => purchases).length };
}

export type AgeLine =
  | { readonly kind: 'none' }
  | { readonly kind: 'today'; readonly count: number }
  | {
      readonly kind: 'aged';
      readonly count: number;
      readonly oldest: Age;
      /** How many have a full year; null unless they are more than one and not all. */
      readonly aYearOld: number | null;
    };

/**
 * What the line under the strip says; it counts every purchase still held, with or without a cost.
 * `purchases` may hold some with nothing left.
 */
export function ageLine(purchases: readonly Pick<StripeSource, 'date' | 'heldUnits'>[], today: CalendarDate): AgeLine {
  const held = purchases.filter(({ heldUnits }) => isPositive(heldUnits));
  const count = held.length;
  const [first, ...rest] = held.map(({ date }) => date);
  if (first === undefined) return { kind: 'none' };
  const oldest = ageOn(minDate(first, ...rest), today);
  if (oldest.total === 0) return { kind: 'today', count };
  const grown = held.filter(({ date }) => ageOn(date, today).years > 0).length;
  return { kind: 'aged', count, oldest, aYearOld: grown > 1 && grown < count ? grown : null };
}
