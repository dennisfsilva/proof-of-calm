import { countryLocales } from '@proofofcalm/content';
import {
  type CalendarDate,
  EntityIdSchema,
  type Entry,
  type FillField,
  holdingContext,
  MINOR_UNITS,
  type MonthKey,
  type Plan,
  type TransactionKind,
  UNDO_WINDOW_MS,
} from '@proofofcalm/core';
import { Button } from '@proofofcalm/ui/components/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@proofofcalm/ui/components/field';
import { DateInput, NumericInput } from '@proofofcalm/ui/components/input';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import { type ErrorMessage, errorMessage } from '../../../lib/errors';
import type { NumberInput } from '../../../lib/format';
import { localesFor } from '../../../lib/i18n';
import {
  useClock,
  useFormatters,
  useNumberInput,
  usePrices,
  useRules,
  useServices,
  useSnapshot,
  useToday,
} from '../../../lib/services';
import { closeFills, editBesideClose, filledAt, withDate } from '../lib/dated';
import { draftBase, draftEntity, EntryFormDraftSchema, restoredState, sameForm, withoutCloses } from '../lib/draft';
import {
  actionMessage,
  type DetailField,
  detailFieldOf,
  type FieldIssue,
  type FormState,
  initialState,
  saveOn,
  toDraft,
} from '../lib/form';
import { reveal } from '../lib/reveal-box';
import { freshIds } from '../lib/source';
import { CloseLines } from './close-credit';
import { EntryDetails } from './entry-details';
import { FormHints } from './form-hints';
import { FormStatus } from './form-status';
import { type LoadDayCloses, pricesOf, useDateCloses } from './use-date-closes';
import { useFormLines } from './use-form-lines';

export type EntryFormProps = {
  /** A purchase or a sale (`sell`); an edit takes its kind from the entries. */
  readonly kind: TransactionKind;
  /** The live entries of the transaction to edit; empty for a new one. */
  readonly editing: readonly Entry[];
  /** The month a monthly buy is for; the focus slot when omitted. */
  readonly slot?: MonthKey;
  /** The date a new purchase opens dated (Today's "Bought on <buy day>", DOMAIN §3.4); today when omitted. */
  readonly date?: CalendarDate;
  /**
   * Called with the saved entries, or with none when an entry being edited was deleted meanwhile; the host unmounts
   * the form after onDone (a new entry's ids are made once per mount).
   */
  onDone(saved: readonly Entry[]): void;
  /** Reads an earlier date's reference closes; the site's files when omitted (tests and stories pass their own). */
  readonly loadCloses?: LoadDayCloses;
};

/** The failure shows under `field` when the save named one (a venue or note too long), else by Save. */
type Outcome = {
  readonly issues: readonly FieldIssue[];
  readonly failure: ErrorMessage | null;
  readonly field: DetailField | null;
};
const NOTHING: Outcome = { issues: [], failure: null, field: null };
/** Thrown inside the write, so a refused save writes nothing. */
const REFUSED = Symbol('refused');
/** Thrown inside the write when a new entry finds no plan stored; the form then says so by Save. */
const NO_PLAN = Symbol('no plan');
const NO_PLAN_MESSAGE: ErrorMessage = { key: 'log.form.planDeleted', values: {} };
/** The drafts adapter's name for this form (ADR-0020). */
const DRAFT_FORM = 'entry';

/** The Log form (ADR-0034): one row per coin, two of amount, units and price typed, the third filled. */
export function EntryForm(props: EntryFormProps) {
  const plan = useSnapshot((snapshot) => snapshot.plan);
  // The fields wait for the plan's number locale before they first mount: none while its country's rules load.
  // Once mounted, the form keeps that locale while open, through a later change of country (ADR-0034 Readings).
  const current = useNumberInput();
  const ready = plan === null ? null : current;
  const [frozen, setFrozen] = useState(ready);
  if (frozen === null && ready !== null) setFrozen(ready);
  if (frozen !== null && plan === null) setFrozen(null);
  const numberInput = plan === null ? null : (frozen ?? ready);
  return plan === null || numberInput === null ? null : (
    <PlanEntryForm plan={plan} numberInput={numberInput} {...props} />
  );
}

type PlanFormProps = EntryFormProps & { readonly plan: Plan; readonly numberInput: NumberInput };

function PlanEntryForm({ plan, numberInput: mounted, kind, editing, slot, date, onDone, loadCloses }: PlanFormProps) {
  const t = useTranslations();
  const services = useServices();
  const entries = useSnapshot((snapshot) => snapshot.entries);
  const today = useToday();
  const rules = useRules();
  const format = useFormatters();
  const clock = useClock();
  const prices = usePrices().state;
  const live = prices?.snapshot ?? null;
  // The number locale and prices are read once, as the form opens (ADR-0020 Readings): no later change rewrites them.
  const [numberLocale] = useState(() => localesFor(services.language, rules ?? countryLocales(plan.country)).numbers);
  const [numberInput] = useState(() => mounted);
  const currency = plan.payCurrency;
  // What was typed before the form was left comes back from the session draft while it fits, replayed over the form
  // as it opens now (`restoredState`); `initial` stays the form as it opens now, so a restored change still counts.
  // A dated opening moves it to its date once (`moved`, the draft's baseline); `initial` keeps today as the opening day.
  const [opened] = useState(() => {
    const initial = initialState(kind, editing, slot, { plan, entries, today, prices: live, numberInput });
    const moved = date === undefined ? initial : withDate(initial, date, initial, numberInput, currency);
    const entity = draftEntity(initial, editing, date);
    const base = draftBase(editing);
    const draft = services.drafts.read(DRAFT_FORM, entity, EntryFormDraftSchema);
    const fit = { numberLocale, base, initial, moved, numberInput, currency };
    // A new entry's prices come from the snapshot; CoinGecko's carry its credit, prices typed by hand none (ADR-0050).
    const credited = editing.length === 0 && prices?.source === 'live';
    return { initial, moved, entity, base, credited, state: restoredState(draft, fit) ?? moved };
  });
  const { initial, moved, entity, base, credited } = opened;
  const [state, setState] = useState(opened.state);
  const [ids] = useState(() => opened.state.rows.map(() => EntityIdSchema.parse(crypto.randomUUID())));
  const [detailsOpen, setDetailsOpen] = useState(false);
  // An earlier date's prices are its reference closes, read once at the first earlier date for the coins the catalogue
  // lists; once read, the prices still empty for that date fill (docs/DOMAIN.md §6, Fill a form row).
  const [coins] = useState(() => initial.rows.map((row) => row.coin));
  const dayCloses = useDateCloses({ date: state.date, initial, plan, coins, currency, load: loadCloses });
  const [closeOn, setCloseOn] = useState(() => pricesOf(dayCloses.closes));
  if ((closeOn === undefined) !== (dayCloses.closes === null)) {
    const read = pricesOf(dayCloses.closes);
    setCloseOn(() => read);
    setState((current) => withDate(current, current.date, initial, numberInput, currency, read));
  }
  // Every change is kept for the session with the form as it opened, so a later opening replays only what was typed;
  // a form that reads as it opened is not kept, and neither is a draft that no longer fits. It keeps no close, also
  // while the date is cleared (`filledAt`).
  const kept = useMemo(
    () => withoutCloses(state, closeFills(filledAt(state), initial, numberInput, currency, closeOn)),
    [state, initial, numberInput, currency, closeOn],
  );
  useEffect(() => {
    if (sameForm(kept, moved)) services.drafts.clear(DRAFT_FORM, entity);
    else services.drafts.write(DRAFT_FORM, entity, { numberLocale, base, opened: moved, state: kept });
  }, [services, moved, entity, base, numberLocale, kept]);

  const [outcome, submit, pending] = useActionState(async (): Promise<Outcome> => {
    const draft = toDraft(state, numberInput);
    if (!draft.ok) return { ...NOTHING, issues: draft.error };
    const fresh = freshIds(ids, state.rows, editing);
    const box: { result?: ReturnType<typeof saveOn> } = {};
    try {
      // Saved in the write queue's turn, on the entries as stored then: another tab may have changed them.
      await services.domain.write((snapshot) => {
        // No plan stored (another tab deleted everything): refused, as every other writer does, so no entry is
        // stored without its plan and that tab's Undo still restores both (DOMAIN §6). The entries being edited
        // went with it, so an edit ends as one whose entry was deleted (no result: the toast, then closed).
        if (snapshot.plan === null) throw editing.length === 0 ? NO_PLAN : REFUSED;
        const context = {
          plan: snapshot.plan,
          editing,
          ids: fresh,
          now: clock.now(),
          source: 'manual' as const,
        };
        const result = saveOn(snapshot.entries, draft.value, { ...context, initial, current: state });
        box.result = result;
        if (result === null || !result.ok) throw REFUSED;
        return { entries: result.value };
      });
    } catch (error) {
      if (error === NO_PLAN) return { ...NOTHING, failure: NO_PLAN_MESSAGE };
      if (error !== REFUSED) return { ...NOTHING, failure: errorMessage(error) };
    }
    const { result = null } = box;
    if (result?.ok === false) {
      // A venue or note too long (a restored draft; the fields stop at their limits) is named under its field.
      const field = detailFieldOf(result.error);
      if (field !== null) setDetailsOpen(true);
      // An edit that leaves a sale it does not store short names that sale by its date (DOMAIN §3.7); the sale saved,
      // and a move's fee left short, are named by `actionMessage` with their own dates (ADR-0055).
      const failure =
        result.error.code === 'sell-exceeds-held' && !result.error.written
          ? { key: 'log.form.coversSale', values: { coin: result.error.coin, date: format.date(result.error.date) } }
          : actionMessage(result.error, plan, format);
      return { issues: [], failure, field };
    }
    // An entry being edited was deleted meanwhile: nothing is saved, so the edit never brings it back.
    if (result === null) services.toasts.add({ title: t('log.form.deleted'), timeout: UNDO_WINDOW_MS });
    services.drafts.clear(DRAFT_FORM, entity);
    onDone(result?.ok === true ? result.value : []);
    return NOTHING;
  }, NOTHING);

  const say = (message: ErrorMessage) => t(message.key as Parameters<typeof t>[0], message.values);
  const issueOf = (field: string) => outcome.issues.find((issue) => issue.field === field);
  const set = (patch: Partial<FormState>) => setState((current) => ({ ...current, ...patch }));
  const dated = (typed: string) =>
    setState((current) => withDate(current, typed, initial, numberInput, currency, closeOn));
  // Units typed beside a close leave the amount empty: a close never fills a cost (docs/DOMAIN.md §6).
  const type = (at: number, field: FillField, typed: string) =>
    setState((current) => editBesideClose(current, at, field, typed, initial, numberInput, currency, closeOn));
  // On blur a readable value is written back in the locale's format (ADR-0034); money keeps two decimals.
  const tidy = (typed: string, digits: number) => {
    const parsed = typed.trim() === '' ? null : numberInput.parse(typed);
    return parsed?.ok === true ? numberInput.format(parsed.value, digits) : typed;
  };
  const tidyRow = (at: number, field: FillField, digits: number) =>
    setState((current) => ({
      ...current,
      rows: current.rows.map((row, index) => (index === at ? { ...row, [field]: tidy(row[field], digits) } : row)),
    }));
  const minor = MINOR_UNITS[currency];
  const sale = state.kind === 'sell';
  // Coins added (`held`) may have no cost and never a fee (DOMAIN §2.2); their date has no default to keep.
  const added = state.kind === 'held';
  const holding = holdingContext(plan, rules);
  // Where the venue decides the warning (per-venue lots), a sale shows it beside the units; coins added always do.
  const venueShown = added || (sale && holding.lotScope === 'per-venue');
  const lines = { plan, entries, editing, ids, state, initial, numberInput, holding, now: clock.now(), dayCloses };
  const { earlier, closeLines, closeDays, warnings, note, moveShort } = useFormLines(lines);
  // A cleared or partly typed date input gives '': toDraft refuses it before the save.
  const dateIssue = issueOf('date') !== undefined;
  const failureAt = (field: DetailField | null) => (outcome.field === field ? outcome.failure : null);
  const venueFailure = failureAt('venue');
  const noteFailure = failureAt('note');
  const formFailure = failureAt(null);
  // A refused save puts its alert line above the focused Save, which it pushes down, out of a sheet's view: once the
  // line has rendered, the sheet scrolls the line and Save, with its whole ring, into view. Refused from a field (Enter
  // in the date), the focus moves to the line, scrolled by the least that shows it with its ring: a short sheet cannot
  // show the focused field and the line below the fields together; on the line it reads in view, Shift+Tab goes back
  // (docs/DESIGN.md §6).
  const end = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const lineBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = end.current;
    const alert = line.current;
    if (formFailure === null || box === null) return;
    if (box.contains(document.activeElement)) reveal(box);
    else if (alert !== null && lineBox.current !== null) {
      alert.focus({ preventScroll: true });
      reveal(lineBox.current);
    }
  }, [formFailure]);
  // A save refused for a field (a venue or note one in the panel the save opened) moves the focus to the first field
  // marked invalid, so the refusal is heard there.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (outcome.issues.length === 0 && outcome.field === null) return;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [outcome]);

  // The snapshot's price, filled in as the form opened, carries the credit while the field still shows it: a price
  // typed, emptied for an earlier date or derived from typed figures is not CoinGecko's (docs/CONTENT-STYLE.md §3).
  const snapshotPrice = (at: number) => {
    const opening = initial.rows[at];
    const row = state.rows[at];
    return credited && opening?.price !== '' && opening?.coin === row?.coin && opening?.price === row?.price;
  };

  const numberField = (
    field: string,
    label: string,
    value: string,
    onValue: (typed: string) => void,
    onBlur: () => void,
    credit = false,
  ) => {
    const issue = issueOf(field);
    return (
      <Field key={field} invalid={issue !== undefined}>
        <FieldLabel>{label}</FieldLabel>
        <NumericInput value={value} onChange={(event) => onValue(event.target.value)} onBlur={onBlur} />
        {/* Unlinked, at text-14 or larger, beside the price it credits (ADR-0050). */}
        {credit && <p className="text-14 text-ink-2">{t('log.form.priceCredit')}</p>}
        {issue !== undefined && <FieldError>{say(errorMessage(issue.error))}</FieldError>}
      </Field>
    );
  };

  return (
    <form ref={form} action={submit} className="flex flex-col gap-stack-md" noValidate>
      <Field invalid={dateIssue}>
        <FieldLabel>{t('log.form.date')}</FieldLabel>
        <DateInput value={state.date} onChange={(event) => dated(event.target.value)} />
        {/* The reason to date late is a holding rule: none is claimed where the country has none (JURISDICTIONS §1). */}
        {added && (
          <FieldDescription>{t('log.form.heldDate', { rule: rules?.holdingRule.kind ?? 'none' })}</FieldDescription>
        )}
        {dateIssue && <FieldError>{t('log.form.dateInvalid')}</FieldError>}
      </Field>
      {state.slot !== null && <p className="text-14">{t('log.form.slot', { month: format.month(state.slot) })}</p>}
      <FormHints added={added} editing={editing} />
      {state.rows.map((row, at) => {
        const names = { coin: row.coin, currency };
        // A sale asks for the units sold first, then the money received; coins added, the units, then a cost if known.
        const amount = numberField(
          `rows.${at}.amount`,
          t(sale ? 'log.form.received' : added ? 'log.form.cost' : 'log.form.amount', names),
          row.amount,
          (typed) => type(at, 'amount', typed),
          () => tidyRow(at, 'amount', 2),
        );
        const units = numberField(
          `rows.${at}.units`,
          t(sale ? 'log.form.sold' : 'log.form.units', names),
          row.units,
          (typed) => type(at, 'units', typed),
          () => tidyRow(at, 'units', 0),
        );
        return (
          <fieldset key={row.source ?? row.coin} className="flex flex-col gap-stack-sm">
            <legend className="text-16">{row.coin}</legend>
            {sale || added ? [units, amount] : [amount, units]}
            {numberField(
              `rows.${at}.price`,
              t('log.form.price', names),
              row.price,
              (typed) => type(at, 'price', typed),
              () => tidyRow(at, 'price', minor),
              snapshotPrice(at),
            )}
          </fieldset>
        );
      })}
      {/* The lines before Save show at once with no live role; the status after Save repeats them (DESIGN §6). */}
      <CloseLines earlier={earlier} lines={closeLines} days={closeDays} waiting={dayCloses.status === 'loading'} />
      {warnings.map((warning) => (
        <p key={warning.key} data-form-line className="text-14">
          {warning.text}
        </p>
      ))}
      {note !== null && (
        <p data-form-line className="text-13 text-ink-2">
          {note}
        </p>
      )}
      {!added &&
        numberField(
          'fee',
          t('log.form.fee', { currency }),
          state.fee,
          (fee) => set({ fee }),
          () => set({ fee: tidy(state.fee, 2) }),
        )}
      <EntryDetails
        venue={state.venue}
        note={state.note}
        venueError={venueFailure === null ? null : say(venueFailure)}
        noteError={noteFailure === null ? null : say(noteFailure)}
        venueShown={venueShown}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        onChange={set}
      />
      {moveShort !== null && (
        <p data-form-line className="text-14">
          {moveShort}
        </p>
      )}
      {/* The alert line and Save, each grown by the focus ring's extent: a refused save scrolls one of them in. */}
      <div
        ref={end}
        className="-m-[calc(var(--focus-offset)+var(--focus-width))] flex flex-col gap-stack-md p-[calc(var(--focus-offset)+var(--focus-width))]"
      >
        {formFailure !== null && (
          <div
            ref={lineBox}
            className="-m-[calc(var(--focus-offset)+var(--focus-width))] p-[calc(var(--focus-offset)+var(--focus-width))]"
          >
            <p ref={line} role="alert" tabIndex={-1} className="text-13 text-negative">
              {say(formFailure)}
            </p>
          </div>
        )}
        {/* Focusable while pending: a disabled button loses the focus to the body once the save outlasts a frame,
            and a refused save keeps it on Save while the alert line speaks (docs/DESIGN.md §6). */}
        <Button type="submit" disabled={pending} focusableWhenDisabled>
          {t('log.form.save')}
        </Button>
      </div>
      <FormStatus
        lines={[earlier, ...closeLines, ...warnings.map((warning) => warning.text), note, moveShort]}
        typed={state}
      />
    </form>
  );
}
