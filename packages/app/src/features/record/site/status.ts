import { type CalendarDate, compareDates, type Money, plus } from '@proofofcalm/core';
import type { Purchase } from './record';

// The record page's status line ("Written down: …"). Its words are the markup's plural templates; this gives the
// values that fill them, the total as an exact decimal from the core, never the page's own arithmetic.

export type StatusFill =
  | { readonly form: 'one'; readonly count: 1; readonly paid: Money; readonly date: CalendarDate }
  | { readonly form: 'day'; readonly count: number; readonly paid: Money; readonly date: CalendarDate }
  | {
      readonly form: 'other';
      readonly count: number;
      readonly paid: Money;
      readonly first: CalendarDate;
      readonly last: CalendarDate;
    };

/**
 * Null while nothing is written down; one purchase fills its amount and date, more their total and first and last, or
 * their total and the one date they share (`day`), so the status never reads "from 1 Mar 2025 to 1 Mar 2025".
 */
export function statusFill(purchases: readonly Purchase[]): StatusFill | null {
  const [head, ...rest] = purchases;
  if (head === undefined) return null;
  if (rest.length === 0) return { form: 'one', count: 1, paid: head.paid, date: head.date };
  let { paid, date: first, date: last } = head;
  for (const each of rest) {
    paid = plus(paid, each.paid);
    if (compareDates(each.date, first) < 0) first = each.date;
    if (compareDates(each.date, last) > 0) last = each.date;
  }
  const count = purchases.length;
  return first === last ? { form: 'day', count, paid, date: first } : { form: 'other', count, paid, first, last };
}
