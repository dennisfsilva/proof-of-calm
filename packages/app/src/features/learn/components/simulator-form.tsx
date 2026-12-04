import { COINS, OFFERED } from '@proofofcalm/content';
import {
  type CalendarDate,
  type Coin,
  type CoinId,
  type CurrencyCode,
  decimalPlaces,
  type Percent,
  type Plan,
} from '@proofofcalm/core';
import { Button } from '@proofofcalm/ui/components/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@proofofcalm/ui/components/field';
import { DateInput, NumericInput } from '@proofofcalm/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@proofofcalm/ui/components/select';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import { useFormatters, useNumberInput } from '../../../lib/services';
import { fillFromPlan, type PlanFill } from '../lib/plan-fill';
import { buyDayFor, type DefaultWindow } from '../lib/simulator-dates';
import {
  type ClosesByCoin,
  type FieldError as FormError,
  fundedCoins,
  readForm,
  type SimulatorFields,
  type SimulatorInputs,
} from '../lib/simulator-form';
import { type CoinSplitValue, readShares } from '../lib/split';
import { CoinEditor } from './coin-editor';

// The simulator's form (docs/EDUCATION.md §7, #14's V1 to V3): the fill from the plan, the coins, the amount, the
// buy day, the dates and the fee, in that order, run only by its button. The split opens empty; the dates follow
// the closes' window and the buy day the start until the person sets them. A refused run shows each error by its
// field and focuses the first one; a change after a run, typed or a date moved by the window, calls onEdit, which
// ends the result shown.

export type SimulatorFormProps = {
  /** Each chosen coin's closes, 'none' for a coin with none; a coin still loading is absent. */
  readonly closes: ClosesByCoin;
  readonly window: DefaultWindow | null;
  readonly plan: Plan | null;
  /** The run's currency, the plan's pay currency or EUR without a plan: the amount's label and decimals follow it. */
  readonly currency: CurrencyCode;
  /**
   * The chosen coins and those funded (a share above 0), whenever either changes, so the screen loads the chosen
   * coins' closes and takes the window over the funded ones, as readForm bounds the dates.
   */
  readonly onCoins: (chosen: CoinId[], funded: CoinId[]) => void;
  /** The run's inputs, and each coin's name as its row in `Coins & split` names it, the plan's own after a fill. */
  readonly onRun: (input: SimulatorInputs, names: ReadonlyMap<CoinId, string>) => void;
  readonly onEdit: () => void;
  /** Called on each fill from the plan, so the screen can say the result is no replay of it. */
  readonly onFill?: () => void;
  /** The start field's description: the day the data begins. */
  readonly startDescription?: string;
  /**
   * Each published coin's first close, from the dataset's index; absent while the index is not there. It words the
   * picker's lines and the fill's missing line only: a coin's own file, once loaded, decides.
   */
  readonly firstCloses?: ReadonlyMap<CoinId, CalendarDate> | undefined;
};

const DAYS = Array.from({ length: 28 }, (_, index) => index + 1);
const EMPTY: CoinSplitValue = { coins: [], shares: {} };

/**
 * A plan coin the list holds under its ticker as another coin (another CoinGecko id; LIT held as Litentry, listed as
 * Lighter): the ticker's file holds the listed coin's closes, so this one has none and its file is never asked
 * (ADR-0052's Readings of 2026-11-30 and 2026-12-01).
 */
const listedAsOther = (coin: Coin) => COINS.some((listed) => listed.id === coin.id && listed.geckoId !== coin.geckoId);

/** The fields as typed; a null buy day or date still follows the start or the window. */
type Draft = Omit<SimulatorFields, 'buyDay' | 'start' | 'end'> & {
  readonly buyDay: number | null;
  readonly start: CalendarDate | '' | null;
  readonly end: CalendarDate | '' | null;
};

export function SimulatorForm({
  closes: loaded,
  window,
  plan,
  currency,
  onCoins,
  onRun,
  onEdit,
  onFill,
  startDescription,
  firstCloses,
}: SimulatorFormProps) {
  const t = useTranslations('learn.simulator.form');
  const p = useTranslations('plan');
  const input = useTranslations('errors.input');
  const f = useFormatters();
  const numberInput = useNumberInput();
  const fillLine = useId();
  const form = useRef<HTMLFormElement>(null);
  /** The dates and buy day of the last run while its result stands; null before a run and after an edit. */
  const ran = useRef<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    split: EMPTY,
    amount: '',
    buyDay: null,
    start: null,
    end: null,
    fee: '0',
  });
  const [line, setLine] = useState<PlanFill['line']>(null);
  /** The plan's coins the last fill brought in: the missing line names those still in the split without closes now. */
  const [filledCoins, setFilledCoins] = useState<readonly Coin[]>([]);
  const [checked, setChecked] = useState(false);
  const [refusals, setRefusals] = useState(0);
  /** The refused field and, for the split, the row of its first coin in error (-1: the first control). */
  const target = useRef<{ field: FormError['field']; row: number } | null>(null);

  const others = draft.split.coins.filter(listedAsOther).map((coin) => [coin.id, 'none'] as const);
  const closes: ClosesByCoin = { ...loaded, ...Object.fromEntries(others) };
  const start = draft.start ?? window?.start ?? '';
  const fields: SimulatorFields = {
    ...draft,
    start,
    end: draft.end ?? window?.end ?? '',
    buyDay: draft.buyDay ?? (start === '' ? 1 : buyDayFor(start)),
  };
  const result = numberInput === null ? null : readForm(fields, closes, numberInput, currency);
  const errors = checked && result !== null && !result.ok ? result.error : [];
  const derived = `${fields.start} ${fields.end} ${fields.buyDay}`;

  // Dates that follow the window can move with no edit (the window changes with the closes): that ends the result
  // as an edit does, before the screen paints, so a result never stands beside dates it was not run on.
  useLayoutEffect(() => {
    if (ran.current === null || ran.current === derived) return;
    ran.current = null;
    onEdit();
  }, [derived, onEdit]);

  // After a refusal, the first field in error takes the focus: a share's row by its coin, else its first control.
  useEffect(() => {
    if (refusals === 0 || target.current === null) return;
    const { field, row } = target.current;
    const wrapper = form.current?.querySelector(`[data-field="${field}"]`);
    const rowElement = row < 0 ? null : wrapper?.querySelector('ul')?.children[row];
    (rowElement ?? wrapper)?.querySelector<HTMLElement>('input, button')?.focus();
  }, [refusals]);

  if (numberInput === null) return null;

  const change = (patch: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    if (patch.split !== undefined) {
      const lists = (split: CoinSplitValue) => {
        const asked = split.coins.filter((coin) => !listedAsOther(coin)).map((coin) => coin.id);
        return [asked, fundedCoins(split, numberInput).filter((coin) => asked.includes(coin))] as const;
      };
      const [chosen, funded] = lists(patch.split);
      if ([chosen, funded].join(';') !== lists(draft.split).join(';')) onCoins(chosen, funded);
    }
    if (ran.current !== null) {
      ran.current = null;
      onEdit();
    }
  };

  // A coin's own file decides once loaded; before that, the index's absence of the coin.
  const withoutCloses = (coin: CoinId) =>
    closes[coin] === 'none' || (closes[coin] === undefined && firstCloses !== undefined && !firstCloses.has(coin));
  // Only coins with a row in the split: a removed one leaves the line whatever said it has no closes.
  const inSplit = (coin: Coin) => draft.split.coins.some((row) => row.id === coin.id && row.geckoId === coin.geckoId);
  const missing = filledCoins.filter((coin) => inSplit(coin) && withoutCloses(coin.id)).map((coin) => coin.name);
  const fill = (from: Plan) => {
    const filled = fillFromPlan(from, numberInput);
    const amount = filled.amount === null ? {} : { amount: filled.amount };
    change({ split: filled.split, buyDay: filled.buyDay, ...amount });
    setLine(filled.line);
    setFilledCoins(filled.split.coins);
    onFill?.();
  };

  const run = () => {
    if (result === null) return;
    if (!result.ok) {
      const [first] = result.error;
      // A sum or count issue names no coin: the whole split is in error, so its first row (or Add button) leads.
      const rows = result.error.flatMap((error) =>
        error.field === 'split' ? [draft.split.coins.findIndex((coin) => coin.id === error.coin)] : [],
      );
      target.current =
        first === undefined ? null : { field: first.field, row: rows.length > 0 ? Math.max(0, Math.min(...rows)) : -1 };
      setChecked(true);
      setRefusals((count) => count + 1);
      return;
    }
    ran.current = derived;
    onRun(result.value, new Map(draft.split.coins.map((coin) => [coin.id, coin.name])));
  };

  const nameOf = (coin: CoinId | undefined) => COINS.find((entry) => entry.id === coin)?.name ?? String(coin);
  const describe = (coin: Coin) => {
    if (firstCloses === undefined) return undefined;
    const first = firstCloses.get(coin.id);
    return first === undefined ? t('coinNone') : t('coinFrom', { date: f.date(first) });
  };
  const message = (field: FormError['field']) => {
    const error = errors.find((candidate) => candidate.field === field);
    switch (error?.code) {
      case undefined:
        return null;
      case 'number-invalid':
        return input('number-invalid', { example: error.example ?? '' });
      case 'number-empty':
      case 'number-negative':
        return input(error.code);
      case 'invalid-amount':
      case 'invalid-fee':
      case 'invalid-dates':
      case 'date-required':
        return t(`errors.${error.code}`);
      case 'history-starts-later':
      case 'history-ends-earlier':
        return t(`errors.${error.code}`, { coin: nameOf(error.coin), date: error.date ? f.date(error.date) : '' });
      default:
        return null;
    }
  };
  const shares = readShares(draft.split, numberInput);
  const notes = Object.fromEntries(
    draft.split.coins.flatMap((coin) => {
      const range = closes[coin.id];
      const key = range === undefined ? 'loading' : range === 'none' ? 'errors.history-missing' : null;
      return key === null ? [] : [[coin.id, t(key, { coin: coin.name })]];
    }),
  );

  const text = (field: 'amount' | 'fee', label: string, hint: string | null) => {
    const error = message(field);
    return (
      <div data-field={field}>
        <Field invalid={error !== null}>
          <FieldLabel>{label}</FieldLabel>
          <NumericInput value={draft[field]} onChange={(event) => change({ [field]: event.currentTarget.value })} />
          {hint !== null && <FieldDescription>{hint}</FieldDescription>}
          {error !== null && <FieldError>{error}</FieldError>}
        </Field>
      </div>
    );
  };

  const date = (field: 'start' | 'end') => {
    const error = message(field);
    return (
      <div data-field={field}>
        <Field invalid={error !== null}>
          <FieldLabel>{t(field)}</FieldLabel>
          <DateInput
            value={fields[field]}
            onChange={(event) => change({ [field]: event.currentTarget.value as CalendarDate | '' })}
            {...(window === null ? {} : { min: window.first, max: window.last })}
          />
          {field === 'start' && startDescription !== undefined && (
            <FieldDescription>{startDescription}</FieldDescription>
          )}
          {error !== null && <FieldError>{error}</FieldError>}
        </Field>
      </div>
    );
  };

  const percent = (share: Percent) => f.percent(share, { decimals: decimalPlaces(share) });
  const split = (from: Plan) =>
    from.coins.map((coin) => `${coin.id} ${percent(from.split[coin.id] ?? ('0' as Percent))}`).join(', ');

  return (
    <form
      ref={form}
      noValidate
      className="flex flex-col gap-stack-md"
      onSubmit={(event) => {
        event.preventDefault();
        run();
      }}
    >
      {plan !== null && (
        <div className="flex flex-col items-start gap-stack-xs">
          <Button type="button" variant="secondary" aria-describedby={fillLine} onClick={() => fill(plan)}>
            {t('fill')}
          </Button>
          <p id={fillLine} className="text-13 text-ink-2">
            {p('reference.monthly', {
              monthly: f.money(plan.monthlyAmount, plan.payCurrency),
              buyDay: String(plan.buyDay),
              split: split(plan),
            })}
          </p>
          {/* Polite, and kept in the tree while empty, so the line is read when a fill writes it. Visually hidden
              in every state: it repeats each coin row's own line, which sighted readers see beside the coin. */}
          <p role="status" className="sr-only">
            {missing.length > 0 ? t('fillMissing', { coins: f.list(missing) }) : ''}
          </p>
        </div>
      )}
      <div data-field="split">
        <CoinEditor
          value={draft.split}
          catalogue={OFFERED}
          issues={checked && !shares.ok ? shares.error : []}
          onChange={(value) => change({ split: value })}
          notes={notes}
          describe={describe}
          allowEmpty
        />
      </div>
      {text('amount', p('schedule.monthly', { currency }), line === null ? null : t(`fillLine.${line}`))}
      <div data-field="buyDay">
        <Select<number> value={fields.buyDay} onValueChange={(value) => value !== null && change({ buyDay: value })}>
          <SelectLabel>{p('schedule.buyDay')}</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DAYS.map((value) => (
              <SelectItem key={value} value={value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {date('start')}
      {date('end')}
      {text('fee', t('fee'), t('feeHint'))}
      <Button type="submit" className="self-start">
        {t('run')}
      </Button>
    </form>
  );
}
