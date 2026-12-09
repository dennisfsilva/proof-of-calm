import {
  type CalendarDate,
  type CoinId,
  compareDates,
  decimalPlaces,
  isPositive,
  type Money,
  parseCalendarDate,
  type Units,
} from '@proofofcalm/core';
import { createNumberInput, type NumberInput } from '../../../lib/format';
import { dateBounds, type PageCoin } from './coins';

// What Write down reads from the record page's three fields. The hints' words are in the markup; this names which
// show. The amount is read as ADR-0034 reads a typed number, never through `Number()`.

/** The hint beside the coin field, the amount field and the date field. */
export type EntryHint = 'no-coin' | 'amount' | 'range';

export type EntryRead =
  | {
      readonly kind: 'ok';
      readonly entry: { readonly coin: CoinId; readonly paid: Money; readonly date: CalendarDate };
      /** The date lies within the coin's first and last close; otherwise the page writes it down unpriced. */
      readonly priced: boolean;
    }
  | { readonly kind: 'invalid'; readonly hints: readonly EntryHint[] };

// The page is in English, so the amount reads in en-GB: a comma that cannot group is the decimal point (ADR-0034).
let amounts: NumberInput | undefined;
const amountOf = (typed: string): Money | null => {
  amounts ??= createNumberInput('en-GB');
  const read = amounts.parse<Money>(typed);
  return read.ok && isPositive(read.value) ? read.value : null;
};

/**
 * Units typed over a line's estimate, read as the amount is (en-GB, ADR-0034): more than 0 and at most the coin's
 * `decimals` places once normalised, so `1.50` is `1.5`; otherwise null, and the page shows the units' hint.
 */
export function readUnits(typed: string, decimals: number): Units | null {
  amounts ??= createNumberInput('en-GB');
  const read = amounts.parse<Units>(typed);
  return read.ok && isPositive(read.value) && decimalPlaces(read.value) <= decimals ? read.value : null;
}

const within = (date: CalendarDate, min: CalendarDate, max: CalendarDate) =>
  compareDates(date, min) >= 0 && compareDates(date, max) <= 0;

/**
 * The entry the fields hold: a chosen coin, an amount more than 0, and a date from `dateBounds(today)`; otherwise the
 * hints to show, in the order of the fields.
 */
export function readEntry(
  input: { readonly coin: PageCoin | null; readonly paid: string; readonly date: string },
  today: CalendarDate,
): EntryRead {
  const { coin } = input;
  const paid = amountOf(input.paid);
  const { min, max } = dateBounds(today);
  const typed = parseCalendarDate(input.date);
  const date = typed !== null && within(typed, min, max) ? typed : null;
  if (coin === null || paid === null || date === null) {
    const hints: EntryHint[] = [];
    if (coin === null) hints.push('no-coin');
    if (paid === null) hints.push('amount');
    if (date === null) hints.push('range');
    return { kind: 'invalid', hints };
  }
  return { kind: 'ok', entry: { coin: coin.id, paid, date }, priced: within(date, coin.first, coin.last) };
}
