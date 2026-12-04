import {
  type CalendarDate,
  type EntityId,
  type Entry,
  type HoldingContext,
  type Instant,
  isPositive,
  MAX_UNIT_DECIMALS,
  type Plan,
} from '@proofofcalm/core';
import { useMemo } from 'react';
import { useTranslations } from 'use-intl';
import type { DayClose } from '../../../lib/closes/file-closes';
import type { NumberInput } from '../../../lib/format';
import { useFormatters, useToday } from '../../../lib/services';
import { closeFills, emptiedFills, follows, isFilledPrice } from '../lib/dated';
import { changedFields, type FormState, moveShortLines, proseDigits, toDraft } from '../lib/form';
import { type FormRow, positive, read } from '../lib/row';
import { freshIds, storedSales } from '../lib/source';
import { namedWarnings, saleWarningKey } from '../lib/warning';
import { type DateCloses, pricesOf } from './use-date-closes';

/** What the entry form's lines before Save read: the stored entries, the form as opened and as typed, its ids. */
export type FormLinesInput = {
  readonly plan: Plan;
  readonly entries: readonly Entry[];
  readonly editing: readonly Entry[];
  /** The ids the form made as it mounted, one per row. */
  readonly ids: readonly EntityId[];
  readonly state: FormState;
  readonly initial: FormState;
  readonly numberInput: NumberInput;
  readonly holding: HoldingContext;
  readonly now: Instant;
  /** The reference closes an earlier date fills from (`useDateCloses`). */
  readonly dayCloses: DateCloses;
};

/**
 * The entry form's lines before Save, worded, in the column's order: the earlier-date line, or the close lines and
 * the coin-days whose closes they credit, each holding warning of a sale, the data line beside them (LEGAL §4), and
 * the first move left short. Null for a line not shown.
 */
export type FormLines = {
  readonly earlier: string | null;
  readonly closeLines: readonly string[];
  readonly closeDays: readonly DayClose[];
  readonly warnings: readonly { readonly key: string; readonly text: string }[];
  readonly note: string | null;
  readonly moveShort: string | null;
};

/**
 * Words the entry form's lines before Save, read on every change of the typed form. A sale taking more units than are
 * past the holding rule on its date says so, without blocking the save, which replaces every entry edited, so none
 * counts; each sale is read as the save stores it (DOMAIN §3.7). A stored move the save would leave short outside its
 * destination is named too, never refused (DOMAIN §3.7), read on the entries the save stores, so an unchanged Venue
 * field keeps each entry's venue. With no live move stored no save leaves one short, so neither the save nor the move
 * line runs: at the cap they read every entry per keystroke (docs/ENGINEERING.md §4, the Log at the cap).
 */
export function useFormLines(input: FormLinesInput): FormLines {
  const { plan, entries, editing, ids, state, initial, numberInput, holding, now } = input;
  const t = useTranslations();
  const format = useFormatters();
  const today = useToday();
  const moved = useMemo(() => entries.some((entry) => entry.kind === 'move' && entry.deletedAt === null), [entries]);
  const decimalsOf = (coin: Entry['coin']) =>
    state.rows.find((row) => row.coin === coin)?.decimals ?? MAX_UNIT_DECIMALS;
  const drafted = state.kind === 'sell' ? toDraft(state, numberInput) : null;
  const sold = drafted?.ok === true ? drafted.value : null;
  const named =
    sold === null
      ? []
      : namedWarnings(
          plan,
          entries,
          storedSales(sold, state.rows, editing, ids, changedFields(initial, state).venue, now),
          sold.date,
          holding,
          editing.map((entry) => entry.id),
        );
  const saleDate = sold?.date ?? null;
  const warnings = named.map((warning, index) => {
    const decimals = state.rows.find((row) => row.coin === warning.coin)?.decimals ?? 0;
    // Prose figures (DESIGN §5 rule 7): both at the decimals the more precise one needs, the coin named once.
    const digits = proseDigits(decimals, warning.eligible, warning.sold);
    const text = t(saleWarningKey(plan.holdingRule), {
      // None past the rule says so, rather than "Only 0.000 of" (CONTENT-STYLE §3).
      share: isPositive(warning.eligible) ? 'some' : 'none',
      // A coin warned at two venues names each one, so each warning reads apart from the other.
      at: warning.at,
      venue: warning.venue ?? '',
      eligible: numberInput.format(warning.eligible, digits),
      sold: format.units(warning.sold, warning.coin, digits),
      date: format.date(saleDate ?? today),
    });
    return { key: `${warning.coin}-${index}`, text };
  });
  // After a good read the close lines replace the earlier-date line, which waits while the closes are read and stays
  // for a failed read, a close with no ECB rate in reach (it fills nothing, and is no "no reference close") or none
  // asked (docs/CONTENT-STYLE.md §3, Entry form, an earlier date).
  const { closes, status } = input.dayCloses;
  const fills = closeFills(state, initial, numberInput, plan.payCurrency, pricesOf(closes));
  const date = state.date as CalendarDate;
  const earlierDay = status === 'ready' && follows(initial, date) && date < initial.date;
  const filled = state.rows.filter((_, at) => fills[at] !== null).map((row) => row.coin);
  const emptied = (row: FormRow, at: number) => row.price === '' && isFilledPrice(row, initial.rows[at]);
  const none = earlierDay ? state.rows.filter((row, at) => emptied(row, at) && !closes?.(row.coin, date)) : [];
  const unrated =
    earlierDay && state.rows.some((row, at) => emptied(row, at) && closes?.(row.coin, date)?.close === null);
  // Units derived from the close and backed by a cost that reads; typed, paused or blanked units are not the close's.
  const derives = (row: FormRow) => [row.units, row.amount].every((text) => positive(read(text, numberInput)));
  const fromClose = state.rows
    .filter((row, at) => fills[at] !== null && row.derived === 'units' && derives(row))
    .map((row) => row.coin);
  const units = fromClose.length === 0 ? 'other' : fromClose.length === filled.length ? 'all' : 'some';
  const day = { date: earlierDay ? format.date(date) : '' };
  const fill = { ...day, count: filled.length, coins: format.list(filled), units, unitsCoins: format.list(fromClose) };
  const closeDays = filled.flatMap((coin) => closes?.(coin, date) ?? []);
  // The coins whose close is Kraken's US dollar close converted at that day's ECB rate, named under the fill.
  const usd = filled.filter((coin) => closes?.(coin, date)?.fromUsd === true);
  const fx = closeDays.some((each) => each.converted);
  const closeLines = [
    ...(filled.length > 0 ? [t('log.form.closeFill', fill)] : []),
    ...(usd.length > 0
      ? [
          t('closes.usdLine', {
            coins: format.list(usd),
            count: usd.length,
            span: 'day',
            next: fx ? 'fromEuros' : 'none',
          }),
        ]
      : []),
    ...(fx ? [t('log.form.closeFx')] : []),
    ...(none.length > 0
      ? [t('log.form.closeNone', { ...day, count: none.length, coins: format.list(none.map((row) => row.coin)) })]
      : []),
  ];
  if (closeLines.length > 0) closeLines.push(t('log.form.closeType'));
  const shown = (status === 'ready' && !unrated) || status === 'loading';
  const earlier = !shown && emptiedFills(state, initial) ? t('log.form.earlierDate') : null;
  // The earlier-date line shows alone, so the status after Save, which reads these lines, says only what is shown.
  const lines = earlier === null ? { earlier, closeLines, closeDays } : { earlier, closeLines: [], closeDays: [] };
  // LEGAL §4: the data line once, beside the holding status.
  const note = warnings.length > 0 ? t('log.holding.note') : null;
  if (!moved) return { ...lines, warnings, note, moveShort: null };
  const typed = drafted ?? toDraft(state, numberInput);
  const save = { plan, editing, ids: freshIds(ids, state.rows, editing), now, source: 'manual' as const };
  const [short] = typed.ok
    ? moveShortLines(typed.value, { entries, save: { ...save, initial, current: state }, holding })
    : [];
  const moveShort =
    short === undefined
      ? null
      : t('log.form.movesShort', {
          to: short.to,
          date: format.date(short.date),
          short: format.units(short.short, short.coin, proseDigits(decimalsOf(short.coin), short.short)),
        });
  return { ...lines, warnings, note, moveShort };
}
