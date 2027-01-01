// How many purchases had been made by a day, and how many of them still held units (docs/DOMAIN.md §3.17).
import type { CalendarDate } from '../dates/calendar';
import { compare, sum } from '../money/decimal';
import type { HeldPurchase } from './held';

/**
 * How many purchases had been made by the end of `date`, and how many of them still held units then. Units no purchase
 * covered are off from their purchase's own day. Each call goes through every purchase.
 */
export function heldOnDay(
  purchases: readonly Pick<HeldPurchase, 'date' | 'units' | 'gone'>[],
  date: CalendarDate,
): { readonly bought: number; readonly held: number } {
  const made = purchases.filter((purchase) => purchase.date <= date);
  const held = made.filter(({ units, gone }) => {
    const left = gone.filter((leaving) => leaving.date <= date);
    return compare(units, sum(left.map((leaving) => leaving.units))) > 0;
  });
  return { bought: made.length, held: held.length };
}
