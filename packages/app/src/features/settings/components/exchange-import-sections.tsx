import { OFFERED } from '@proofofcalm/content';
import {
  type Coin,
  type Decimal,
  decimal,
  decimalPlaces,
  type Entry,
  type ExchangeId,
  IMPORT_MATCH_DAYS,
  isEstimate,
  isZero,
  MAX_UNIT_DECIMALS,
  type MonthKey,
  type Plan,
  shownPlaces,
  sum,
} from '@proofofcalm/core';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@proofofcalm/ui/components/collapsible';
import { type ReactNode, useMemo } from 'react';
import { useTranslations } from 'use-intl';
import { createNumberInput } from '../../../lib/format';
import { useFormatters } from '../../../lib/services';
import { CoinRule } from '../../learn';
import type { previewModel } from '../model/exchange-preview';
import { useCoinLines } from './exchange-coin-lines';
import { useEstimateLines } from './exchange-estimate-line';
import { useKeptItems } from './exchange-kept';
import { useUncoveredItems } from './exchange-uncovered';

// The exchange import's preview, worded (CONTENT-STYLE §3 "Import an exchange's file"): the summary, then one section
// per kind of entry with one sentence each, collapsed until opened, the rows left out with their reasons and the
// counted lines, each only when it applies. Units in one sentence share the places the most precise one needs, at
// most the coin's own (DESIGN §5 rule 7); a coin the plan does not list takes 8.

type Model = ReturnType<typeof previewModel>;
type LeftOut = Model['leftOut'][number];
type Props = { readonly model: Model; readonly plan: Plan };
/** The sections also take the file's exchange, which the lines left out name, and the coin list (`OFFERED`). */
type SectionsProps = Props & { readonly exchange: ExchangeId; readonly offered?: readonly Coin[] };
// `hint` is a second line inside the item, for a sentence that asks the person to do something about it.
type Item = { readonly key: string; readonly text: string; readonly hint?: string };
/** Past this many, the lines that could not be read or paired end in "and N more". */
const LINES_SHOWN = 5;
/** A trade and its cancellation are two lines: the cap rounded up to an even number of lines. */
const PAIR_LINES_SHOWN = Math.ceil(LINES_SHOWN / 2) * 2;

/** A count as a figure, grouped as the numbers' locale groups it (CONTENT-STYLE §4). */
export function useFigure() {
  const format = useFormatters();
  const figures = useMemo(() => createNumberInput(format.locales.numbers), [format.locales.numbers]);
  return (value: number) => figures.format(decimal(String(value)));
}

export function useWords(plan: Plan) {
  const format = useFormatters();
  const figure = useFigure();
  const units = (coin: string, value: Decimal, others: readonly Decimal[] = []) =>
    format.units(value, coin, Math.min(shownPlaces(plan, coin), Math.max(0, ...[value, ...others].map(decimalPlaces))));
  const money = (amount: Decimal) => format.money(amount, plan.payCurrency);
  const counted = (count: number) => ({ count, figure: figure(count) });
  return { format, figure, units, money, counted };
}

/** What the import adds, the estimates it replaces and, when no purchase is in the plan's currency, why. */
export function ExchangeSummary({ model, plan }: Props) {
  const t = useTranslations('settings.data.exchange');
  const w = useWords(plan);
  const estimates = useEstimateLines(model.estimates, w);
  const { entries, replaced, kept, ...kinds } = model.summary;
  const named = (['monthly', 'extra', 'sales', 'added'] as const).flatMap((kind) =>
    kinds[kind] === 0 ? [] : [t(`kinds.${kind}`, w.counted(kinds[kind]))],
  );
  // The trades an earlier import stored that this file shows as cancelled, in the Log's figures. One sentence, so a
  // coin's units share their places (DESIGN §5 rule 7).
  const peers = (coin: string) => model.cancelled.flatMap(({ entry }) => (entry.coin === coin ? [entry.units] : []));
  const items = w.format.list(
    model.cancelled.map(({ entry }) =>
      t('cancelledItem', {
        units: w.units(entry.coin, entry.units, peers(entry.coin)),
        hasAmount: entry.amount === null ? 'no' : 'yes',
        amount: entry.amount === null ? '' : w.money(entry.amount),
        date: w.format.date(entry.date),
      }),
    ),
  );
  // The coins and months whose estimate a named monthly buy replaced: deleting the buy leaves them without one.
  const tapped = model.cancelled.flatMap(({ estimates }) =>
    estimates.flatMap((entry) => (entry.slot === null ? [] : [`${entry.coin} ${entry.slot}`])),
  );
  const months = [...new Set(tapped)].sort().map((key) => {
    const [coin = '', slot = ''] = key.split(' ');
    return t('cancelledMonth', { coin, month: w.format.month(slot as MonthKey) });
  });
  const cancelled = model.cancelled.length > 0 && [
    t('cancelled', { ...w.counted(model.cancelled.length), items }),
    months.length > 0 &&
      t('cancelledEstimates', {
        count: model.cancelled.length,
        months: w.format.list(months),
        monthCount: months.length,
      }),
  ];
  return (
    <>
      <p>{entries === 0 ? t('nothing') : t('summary', { ...w.counted(entries), kinds: w.format.list(named) })}</p>
      {replaced > 0 && <p>{t('replaces', w.counted(replaced))}</p>}
      {kept > 0 && <p>{t('keeps', w.counted(kept))}</p>}
      {model.noneInCurrency !== null && (
        <p>{t('noneInCurrency', { plan: plan.payCurrency, file: w.format.list(model.noneInCurrency) })}</p>
      )}
      {cancelled && <p>{cancelled.filter(Boolean).join(' ')}</p>}
      {model.short.map(({ entry, units, date }) => (
        <p key={entry.id}>
          {t('short', {
            date: w.format.date(entry.date),
            log: w.units(entry.coin, entry.units, [units]),
            file: w.units(entry.coin, units, [entry.units]),
            moved: date === entry.date ? 'no' : 'yes',
            fileDate: w.format.date(date),
          })}
        </p>
      ))}
      {estimates.map(({ key, text, hint }) => (
        <p key={key}>
          {text}
          <span className="block text-ink-2">{hint}</span>
        </p>
      ))}
    </>
  );
}

/** `after` follows the list once, as the coin list's rule does; the clip takes in its trigger's -mx-2 and ring. */
function Section({ title, items, after }: { title: string; items: readonly Item[]; after?: ReactNode }) {
  if (items.length === 0) return null;
  return (
    <Collapsible className="flex flex-col gap-stack-sm">
      <CollapsibleTrigger>{title}</CollapsibleTrigger>
      <CollapsibleContent className="-ml-[calc(--spacing(2)+var(--focus-offset)+var(--focus-width))] flex flex-col gap-stack-sm pl-[calc(--spacing(2)+var(--focus-offset)+var(--focus-width))]">
        <ul aria-label={title} className="flex list-disc flex-col gap-stack-xs pl-5">
          {items.map((item) => (
            <li key={item.key}>
              {item.text}
              {item.hint !== undefined && <span className="block text-ink-2">{item.hint}</span>}
            </li>
          ))}
        </ul>
        {after}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** One collapsed section per kind of entry, the rows left out and the counted lines. */
export function ExchangeSections({ model, plan, exchange, offered = OFFERED }: SectionsProps) {
  const t = useTranslations('settings.data.exchange');
  const w = useWords(plan);
  const on = (entry: Pick<Entry, 'date'>) => w.format.date(entry.date);
  const month = (entry: Entry) => (entry.slot === null ? '' : w.format.month(entry.slot as MonthKey));
  const piece = (entry: Entry, others: readonly Decimal[] = [], venue = false, estimated = false) =>
    t('piece', {
      units: w.units(entry.coin, entry.units, others),
      estimated: estimated ? 'yes' : 'no',
      hasVenue: venue && entry.venue !== null ? 'yes' : 'no',
      venue: entry.venue ?? '',
      amount: entry.amount === null ? '' : w.money(entry.amount),
      // A fee of 0 reads as no fee: "fee €0.00" says nothing.
      hasFee: entry.fee === null || isZero(entry.fee) ? 'no' : 'yes',
      fee: entry.fee === null ? '' : w.money(entry.fee),
    });
  const each = (entries: readonly Entry[], text: (entry: Entry) => string) =>
    entries.map((entry) => ({ key: entry.id, text: text(entry) }));
  type Key = 'fills' | 'replaces' | 'keeps' | 'extra' | 'sales' | 'added' | 'recorded' | 'leftOut';
  const title = (key: Key, items: unknown[]) => t(`section.${key}`, { count: w.figure(items.length) });
  const { items: leftOut, rule } = useLeftOut({ model, plan, exchange, offered }, w);
  const replaces = model.replaces.map(({ estimate, by, otherVenue }) => {
    // Several purchases are summed as the recorded line sums a hand entry's dates: their count, units, amount and fees
    // (the app sums the entries the core adds; the core gives no total).
    const total = sum(by.map((entry) => entry.units));
    const all = [estimate.units, ...by.map((entry) => entry.units), total];
    // A purchase has a fee when its fee is more than nothing; a zero fee is no fee in the sum.
    const fees = by.flatMap((entry) => (entry.fee === null || isZero(entry.fee) ? [] : [entry.fee]));
    const venue = by.find((entry) => entry.venue !== null)?.venue ?? null;
    const dates = [...new Set((by.length === 0 ? [estimate] : by).map((entry) => entry.date))].sort();
    const text = t('replace', {
      ...w.counted(by.length),
      month: month(estimate),
      // Under "Estimates it replaces", in a sentence naming the estimate in every language, the piece says no "estimated".
      estimate: piece(estimate, all, otherVenue, false),
      by: by.length === 1 ? piece(by[0] as Entry, all, otherVenue) : '',
      hasVenue: otherVenue && venue !== null ? 'yes' : 'no',
      venue: venue ?? '',
      units: w.units(estimate.coin, total, all),
      amount: w.money(sum(by.flatMap((entry) => (entry.amount === null ? [] : [entry.amount])))),
      fees: fees.length === 0 ? 'none' : fees.length === 1 ? 'one' : 'other',
      fee: w.money(sum(fees)),
      dates: w.format.list(dates.map((date) => w.format.date(date))),
    });
    return { key: estimate.id, text };
  });
  const kept = useKeptItems(model.kept, { money: w.money, month, estimate: (entry) => piece(entry, [], true) });
  const recorded = model.recorded.map((row) => {
    // Under half of the entry's amount, the item states the claim and asks for nothing (docs/DOMAIN.md §3.13).
    const text = t(row.under ? 'recordedUnder' : 'recorded', {
      // Counted by transaction, as the hint is: several on one date read as purchases (or sales) in all.
      count: row.count,
      role: row.entry.kind === 'sell' ? 'sale' : 'purchase',
      dates: w.format.list(row.dates.map((date) => w.format.date(date))),
      units: w.units(row.coin, row.units, [row.entry.units]),
      amount: row.amount === null ? '' : w.money(row.amount),
      label: t('label', { kind: row.entry.kind, month: month(row.entry), date: on(row.entry) }),
      // A one-tap entry's units are an estimate, as the Left out line marks its lump.
      entry: piece(row.entry, [row.units], true, isEstimate(row.entry)),
    });
    // Only where deleting the entry imports what the item says (importRemedies, docs/DOMAIN.md §3.13).
    // Counted by transaction: several on one date are several (`count`).
    const hint = row.remedy ? t('recordedHint', { count: row.count }) : undefined;
    return { key: row.entry.id, text, ...(hint === undefined ? {} : { hint }) };
  });
  const { imported, deleted, unitsCut, feesInCoin } = model.counted;

  return (
    <>
      <Section
        title={title('fills', model.fills)}
        items={each(model.fills, (entry) => t('fill', { month: month(entry), piece: piece(entry), date: on(entry) }))}
      />
      <Section title={title('replaces', replaces)} items={replaces} />
      <Section title={title('keeps', kept)} items={kept} />
      <Section
        title={title('extra', model.extra)}
        items={each(model.extra, (entry) => t('extra', { piece: piece(entry), date: on(entry) }))}
      />
      <Section
        title={title('sales', model.sales)}
        items={each(model.sales, (entry) => t('sale', { piece: piece(entry), date: on(entry) }))}
      />
      <Section
        title={title('added', model.added)}
        items={each(model.added, (entry) => t('added', { units: w.units(entry.coin, entry.units), date: on(entry) }))}
      />
      <Section title={title('recorded', recorded)} items={recorded} />
      <Section title={title('leftOut', leftOut)} items={leftOut} after={rule} />
      {imported > 0 && <p>{t('counted.imported', { count: w.figure(imported) })}</p>}
      {deleted > 0 && <p>{t('counted.deleted', { count: w.figure(deleted) })}</p>}
      {unitsCut > 0 && <p>{t('counted.unitsCut', { ...w.counted(unitsCut), places: MAX_UNIT_DECIMALS })}</p>}
      {feesInCoin > 0 && <p>{t('counted.feesInCoin', w.counted(feesInCoin))}</p>}
    </>
  );
}

/**
 * The starting-amount line (DOMAIN §3.13 step 3): each purchase left out, the latest ones past `LINES_SHOWN`, then per
 * coin of those purchases the live lump the Log holds or that it holds none, else that the Log holds no starting
 * amount; with the instruction `importRemedies` found, to change the row of lumps to its date or to record the
 * starting amount on it, as the item's second line. A coin's units share their places across the line (DESIGN §5
 * rule 7).
 */
function useStartingLine({ startingAmount: starting }: Model, w: ReturnType<typeof useWords>) {
  const t = useTranslations('settings.data.exchange.leftOut');
  if (starting === null) return null;
  const { remedy } = starting;
  const latest = starting.items.slice(-LINES_SHOWN);
  // The purchases of the instruction's date always show: older than the latest, they take the earliest ones' places,
  // and the unnamed purchases are no longer all earlier, so the list ends with how many more.
  const missing = starting.items.filter((item) => item.date === remedy?.date && !latest.includes(item));
  const shown = [...missing, ...latest.slice(missing.length)].slice(0, LINES_SHOWN);
  const unnamed = starting.purchases - shown.length;
  // What the line says of the Log holds per coin: the lumps of the purchases' coins, and each of those coins with
  // none, while a lump of any coin is live (a lump of another coin says nothing of these, so the coins are named).
  const named = [...new Set(starting.items.map((item) => item.coin))];
  const lumps = starting.lumps.filter((entry) => named.includes(entry.coin));
  const unheld = named.filter((coin) => !lumps.some((entry) => entry.coin === coin));
  const held = [...new Set(lumps.map((entry) => entry.coin))];
  // Lumps of one date name it once.
  const shared = lumps.length > 1 && lumps.every((entry) => entry.date === lumps[0]?.date);
  // A coin's units share their places across the whole line, the purchases and the lumps together.
  // The totals the line ends with, when a coin has several purchases on the instruction's date, count among them.
  const summed = remedy?.totals.some((each) => each.count > 1) ?? false;
  const figures = [...shown, ...lumps, ...(summed ? (remedy?.totals ?? []) : [])];
  const peers = (coin: string) => figures.flatMap((each) => (each.coin === coin ? [each.units] : []));
  const items = shown.map((item) =>
    t('startingItem', {
      units: w.units(item.coin, item.units, peers(item.coin)),
      amount: w.money(item.amount),
      date: w.format.date(item.date),
    }),
  );
  const pieces = w.format.list(
    lumps.map((entry) =>
      t('startingLump', {
        units: w.units(entry.coin, entry.units, peers(entry.coin)),
        estimated: isEstimate(entry) ? 'yes' : 'no',
        // A lump always has a cost: only a `held` entry may have none (DOMAIN §2.2).
        amount: w.money(entry.amount as Decimal),
        dated: shared ? 'no' : 'yes',
        date: w.format.date(entry.date),
      }),
    ),
  );
  const tail = missing.length > 0 ? 'more' : 'startingEarlier';
  const text = t('starting', {
    ...w.counted(starting.purchases),
    date: w.format.date(starting.through),
    // The cut-off is the first buy day plus the import's match window (DOMAIN §3.13 step 3).
    days: w.figure(IMPORT_MATCH_DAYS),
    items: w.format.list(unnamed > 0 ? [...items, t(tail, { count: w.figure(unnamed) })] : items),
    logged: starting.lumps.length === 0 ? 'no' : lumps.length === 0 ? 'none' : unheld.length === 0 ? 'all' : 'some',
    named: starting.lumps.some((entry) => !named.includes(entry.coin)) ? 'yes' : 'no',
    held: w.format.list(held),
    parts: held.length,
    lumps: shared
      ? t('startingLumps', {
          lumps: pieces,
          count: lumps.length,
          date: w.format.date(lumps[0]?.date ?? starting.through),
        })
      : pieces,
    coins: w.format.list(unheld),
  });
  if (remedy === null) return { text };
  const key = remedy.kind === 'change' ? 'startingChange' : 'startingRecord';
  const date = w.format.date(remedy.date);
  // With several purchases of a coin on the date, the line ends with each coin's totals and the instruction names them:
  // typing one purchase's figures would leave the others out (DOMAIN §3.13 step 3).
  if (!summed) return { text, hint: t(key, { date, summed: 'no' }) };
  const totals = remedy.totals.map((each) =>
    t('startingTotal', { units: w.units(each.coin, each.units, peers(each.coin)), amount: w.money(each.amount) }),
  );
  const sentence = t('startingTotals', { date, totals: w.format.list(totals) });
  return { text: `${text} ${sentence}`, hint: t(key, { date, summed: 'yes' }) };
}

/** The left-out lines in the copy's order, each only when it applies, and the rule once any coin is outside the list. */
function useLeftOut(
  { model, plan, exchange, offered }: Required<SectionsProps>,
  w: ReturnType<typeof useWords>,
): { items: Item[]; rule: ReactNode } {
  const t = useTranslations('settings.data.exchange.leftOut');
  const group = (reason: LeftOut['reason']) => model.leftOut.find((each) => each.reason === reason);
  const coins = (named: readonly { key: string; units: Decimal | null }[]) =>
    w.format.list(named.map((each) => (each.units === null ? each.key : w.units(each.key, each.units))));
  const items: Item[] = [];
  const add = (key: string, text: string | null | false, hint?: string) => {
    if (text) items.push({ key, text, ...(hint === undefined ? {} : { hint }) });
  };
  const currency = group('currency');
  add('currency', currency ? t('currency', { ...w.counted(currency.count), currencies: coins(currency.by) }) : null);
  const { lines, outside } = useCoinLines(group('not-in-plan')?.by ?? [], plan, offered, w.counted);
  items.push(...lines);
  const starting = useStartingLine(model, w);
  if (starting !== null) add('starting', starting.text, starting.hint);
  // Each sale a guard left out uncovered, in date order (DOMAIN §3.13, after step 4).
  for (const item of useUncoveredItems(model.uncovered, w)) add(item.key, item.text);
  for (const reason of ['reward', 'coin-deposit'] as const) {
    const found = group(reason);
    add(reason, found ? t(reason, { units: coins(found.by), exchange, ...w.counted(found.count) }) : null);
  }
  const { logged, notLogged } = model.withdrawals;
  const moved = (list: typeof logged) => coins(list.map(({ coin, units }) => ({ key: coin, units })));
  add('logged', logged.length > 0 && t('logged', { units: moved(logged), exchange }));
  add('notLogged', notLogged.length > 0 && t('notLogged', { units: moved(notLogged), exchange }));
  const conversion = group('conversion');
  add(
    'conversion',
    conversion ? t('conversion', { ...w.counted(conversion.count), currency: plan.payCurrency }) : null,
  );
  // Cash, benefit credits, rows within the exchange and rows of other types are worded as rows: a two-leg cash
  // trade is two. Only Trade Republic's reader leaves out benefit credits.
  for (const reason of ['cash', 'benefit', 'within'] as const) {
    const found = group(reason);
    add(reason, found ? t(reason, { ...w.counted(found.lines.length), exchange }) : null);
  }
  // One sentence per cause, each naming its lines (at most `LINES_SHOWN`, then a count). Kraken's reader joins the rows
  // it cannot pair and those it cannot read; Trade Republic's tells a trade with its cancellation (`cancelled`, counted
  // in pairs as a figure, its list capped at an even number of lines) from a cancellation with no earlier buy
  // (`unpaired`) or sale (`unpaired-sale`) left to pair and from a row it cannot read.
  type Key = 'cancelled' | 'unpaired' | 'unpairedSale' | 'lines';
  const named = (key: Key, reasons: readonly LeftOut['reason'][], count?: number) => {
    const lines = reasons.flatMap((reason) => group(reason)?.lines ?? []).sort((a, b) => a - b);
    const cap = key === 'cancelled' ? PAIR_LINES_SHOWN : LINES_SHOWN;
    const shown = lines.slice(0, cap).map(w.figure);
    const more = lines.length > cap ? [t('more', { count: w.figure(lines.length - cap) })] : [];
    const list = w.format.list([...shown, ...more]);
    add(key, lines.length > 0 && t(key, { ...w.counted(count ?? lines.length), lines: list, exchange }));
  };
  if (exchange === 'kraken') named('lines', ['unpaired', 'unreadable']);
  else {
    named('cancelled', ['cancelled'], group('cancelled')?.count);
    named('unpaired', ['unpaired']);
    named('unpairedSale', ['unpaired-sale']);
    named('lines', ['unreadable']);
  }
  const other = group('other');
  add('other', other ? t('other', { ...w.counted(other.lines.length), exchange }) : null);
  return { items, rule: outside.length > 0 && <CoinRule query={outside.join(', ')} /> };
}
