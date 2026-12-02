import {
  type CalendarDate,
  CalendarDateSchema,
  type CoinId,
  type CurrencyCode,
  type FillField,
  MINOR_UNITS,
  PRICE_FIGURES,
  type Price,
  roundSignificant,
} from '@proofofcalm/core';
import type { NumberInput } from '../../../lib/format';
import { editRow, type FormState } from './form';
import { type FormRow, fillFrom } from './row';

// The price a new purchase opens with is the opening day's; an earlier date takes that day's reference close where
// one was read, else empties it (ADR-0034 Readings, docs/DOMAIN.md §6, Fill a form row).

/** The reference close of a coin dated exactly `date`, else null: no neighbouring close stands in. */
export type CloseOn = (coin: CoinId, date: CalendarDate) => Price | null;

/** The text a close fills a price with, rounded as the live price is (`buyRow`); null without a close that day. */
function closeText(
  closes: CloseOn | undefined,
  coin: CoinId,
  date: string,
  numberInput: NumberInput,
  currency: CurrencyCode,
): string | null {
  const day = CalendarDateSchema.safeParse(date);
  const close = closes !== undefined && day.success ? closes(coin, day.data) : null;
  if (close === null) return null;
  const digits = MINOR_UNITS[currency];
  return numberInput.format(roundSignificant(close, PRICE_FIGURES, digits, 'half-even'), digits);
}

/**
 * Whether `row`'s price is still the fill: not derived, and the text the form opened with, the close filled for the
 * date (`fill`), or none. A price typed as either text counts as the fill, and a cleared one is filled again.
 */
export function isFilledPrice(row: FormRow, opened: FormRow | undefined, fill: string | null = null): boolean {
  if (opened === undefined || row.derived === 'price') return false;
  return row.price === opened.price || row.price === '' || row.price === fill;
}

/**
 * A new purchase with a full date: the dates its filled prices follow. A sale's and an edit's prices are their own,
 * and coins added (`held`) open with none to follow (DOMAIN §2.2).
 */
export const follows = (initial: FormState, date: string): boolean =>
  initial.kind !== 'sell' &&
  initial.kind !== 'held' &&
  initial.rows.every((row) => row.source === null) &&
  CalendarDateSchema.safeParse(date).success;

/**
 * A close never fills a cost (docs/DOMAIN.md §6): an amount derived from a price that is still the close filled
 * (`close`) is left empty, unmarked, so Save asks for it.
 */
export function withoutCloseCost(row: FormRow, close: string | null): FormRow {
  return close !== null && row.price === close && row.derived === 'amount'
    ? { ...row, amount: '', derived: null }
    : row;
}

/**
 * The form at the date its rows' closes were filled for: while the date is cleared or partly typed, the earlier full
 * date it had (`filledOn`), so the next full date still knows a close left in place.
 */
export const filledAt = (state: FormState): FormState =>
  state.filledOn === undefined ? state : { ...state, date: state.filledOn };

/**
 * The form at `date`. A cleared or partly typed date changes no price; it keeps the earlier date the rows were filled
 * for (`filledAt`). A full date empties a filled price (`isFilledPrice`, against that date's close) with the field
 * derived from it, its marker kept; directly, since an edit to '' pauses the fill. Before the opening day
 * (`initial.date`) the close of that day (`closes`) then fills it, and on the opening day or later the opened price,
 * unless that would change a field the person typed.
 */
export function withDate(
  state: FormState,
  date: string,
  initial: FormState,
  numberInput: NumberInput,
  currency: CurrencyCode,
  closes?: CloseOn,
): FormState {
  const { filledOn: _left, ...rest } = state;
  const shown = filledAt(state).date;
  if (!follows(initial, date))
    return follows(initial, shown) && shown < initial.date ? { ...rest, date, filledOn: shown } : { ...rest, date };
  const fill = (coin: CoinId, day: string) => closeText(closes, coin, day, numberInput, currency);
  const rows = state.rows.map((row, at) => {
    const opened = initial.rows[at];
    if (opened === undefined || !isFilledPrice(row, opened, fill(row.coin, shown))) return row;
    const close = date < initial.date ? fill(row.coin, date) : null;
    const price = date < initial.date ? (close ?? '') : opened.price;
    // A close that reads as the price already shown (a stablecoin's live price) takes no amount derived from it either.
    // The opened price runs the fill even when its text is already shown, and an emptied price takes the field it
    // paused with it.
    if (close !== null && row.price === close) return withoutCloseCost(row, close);
    const emptied = row.derived === null ? { ...row, price: '' } : { ...row, price: '', [row.derived]: '' };
    if (price === '') return emptied;
    const filled = withoutCloseCost(fillFrom(emptied, 'price', price, numberInput, currency), close);
    const kept = (['amount', 'units'] as const).every(
      (f) => f === row.derived || row[f] === '' || filled[f] === row[f],
    );
    return kept ? filled : { ...emptied, price };
  });
  return { ...rest, date, rows };
}

/** Per row, the close its price still shows on an earlier date, as `withDate` filled it; null for any other price. */
export function closeFills(
  state: FormState,
  initial: FormState,
  numberInput: NumberInput,
  currency: CurrencyCode,
  closes?: CloseOn,
): (string | null)[] {
  const earlier = follows(initial, state.date) && state.date < initial.date;
  return state.rows.map((row) => {
    const fill = earlier ? closeText(closes, row.coin, state.date, numberInput, currency) : null;
    return fill !== null && row.derived !== 'price' && row.price === fill ? fill : null;
  });
}

/**
 * `editRow`, with units typed beside a close filled leaving the amount empty (`withoutCloseCost`); the close is the one
 * the rows show (`filledAt`), so a cleared or partly typed date keeps it.
 */
export function editBesideClose(
  state: FormState,
  at: number,
  field: FillField,
  typed: string,
  initial: FormState,
  numberInput: NumberInput,
  currency: CurrencyCode,
  closes?: CloseOn,
): FormState {
  const next = editRow(state, at, field, typed, numberInput, currency);
  const close = closeFills(filledAt(next), initial, numberInput, currency, closes)[at] ?? null;
  return { ...next, rows: next.rows.map((row, index) => (index === at ? withoutCloseCost(row, close) : row)) };
}

/** Whether the date is before the opening day and a price the form opened with is still emptied, so it says what to type. */
export function emptiedFills(state: FormState, initial: FormState): boolean {
  if (!follows(initial, state.date) || state.date >= initial.date) return false;
  return state.rows.some(
    (row, at) => row.price === '' && initial.rows[at]?.price !== '' && isFilledPrice(row, initial.rows[at]),
  );
}
