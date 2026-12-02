import {
  type CalendarDate,
  type CoinId,
  type CurrencyCode,
  convertCloses,
  type Price,
  type PriceHistories,
  type PriceHistory,
} from '@proofofcalm/core';
import { type Dataset, PUBLISH } from '@proofofcalm/data';
import { type ClosesCredit, loadRates, loadReferenceCloses, toPriceHistory } from './reference-closes';

// The closes the French and Dutch tax-year files value holdings at (docs/DOMAIN.md §3.13): the reference closes of
// the log's coins, in the plan's currency. A plan in another currency converts them at the ECB's rates, the
// simulator's conversion (docs/EDUCATION.md §7), so a file never values in euros what the log paid in dollars. The
// Log form's earlier-date fill reads the same files by day (`loadDayCloses`), only ever through import().

/**
 * The closes of the coins asked for, in the plan's currency: a coin is absent when its file is not published, and
 * `unavailable` says a file could not be read now, so the file says its values are incomplete for that reason.
 */
export type FileCloses = {
  readonly histories: PriceHistories;
  /** The files read, for the credit of the days a file's values use. */
  readonly datasets: readonly Dataset[];
  /** The closes were converted from euros at the ECB's rates. */
  readonly converted: boolean;
  readonly unavailable: boolean;
};

export type LoadFileCloses = (coins: readonly CoinId[], currency: CurrencyCode) => Promise<FileCloses>;

/** Reads each coin's file in parallel and, for a plan outside the euro, the rates once; failed rates give no closes. */
export async function loadFileCloses(
  coins: readonly CoinId[],
  currency: CurrencyCode,
  fetcher: typeof fetch = fetch,
  timeoutMs?: number,
): Promise<FileCloses> {
  const none: FileCloses = { histories: { currency, coins: {} }, datasets: [], converted: false, unavailable: false };
  if (coins.length === 0) return none;
  const [rates, ...files] = await Promise.all([
    currency === 'EUR' ? null : loadRates(currency, fetcher, timeoutMs),
    ...coins.map((coin) => loadReferenceCloses(coin, fetcher, timeoutMs)),
  ]);
  if (rates?.ok === false) return { ...none, unavailable: true };
  const histories: Partial<Record<CoinId, PriceHistory>> = {};
  const datasets: Dataset[] = [];
  let unavailable = false;
  for (const file of files) {
    if (!file.ok) {
      unavailable ||= file.error.kind !== 'unpublished';
      continue;
    }
    const history = toPriceHistory(file.value);
    histories[file.value.coin] = rates ? convertCloses(history, rates.value.days) : history;
    datasets.push(file.value);
  }
  return {
    histories: { currency, coins: histories as PriceHistories['coins'] },
    datasets,
    converted: rates !== null,
    unavailable,
  };
}

/** A coin's reference close of one day, and whether it is Kraken's alone (`only`), for the credit. */
export type DayClose = { readonly close: Price; readonly krakenOnly: boolean };
/** The close dated exactly `date`, else null: no neighbouring close stands in (packages/data/DATA-LICENSE.md). */
export type DayCloses = (coin: CoinId, date: CalendarDate) => DayClose | null;
/** The publish switch's two flags the fill needs, and the fetch; the tests pass their own. */
export type DayClosesOptions = {
  readonly publish?: { readonly display: boolean; readonly csv: boolean };
  readonly fetcher?: typeof fetch;
};

/**
 * The closes the Log form fills an earlier date's price with (docs/DOMAIN.md §6, Fill a form row): `off`, asking
 * nothing, unless `PUBLISH.display` and `PUBLISH.csv` are both on and the plan is in euros; `failed` when a file
 * could not be read now; else the closes, a coin whose file is not published having none.
 */
export async function loadDayCloses(
  coins: readonly CoinId[],
  currency: CurrencyCode,
  { publish = PUBLISH, fetcher = fetch }: DayClosesOptions = {},
): Promise<DayCloses | 'failed' | 'off'> {
  if (!publish.display || !publish.csv || currency !== 'EUR' || coins.length === 0) return 'off';
  const { datasets, unavailable } = await loadFileCloses(coins, currency, fetcher);
  if (unavailable) return 'failed';
  const days = new Map<string, DayClose>();
  for (const { coin, days: each } of datasets)
    for (const { date, close, only } of each) days.set(`${coin} ${date}`, { close, krakenOnly: only === 'kraken' });
  return (coin, date) => days.get(`${coin} ${date}`) ?? null;
}

/**
 * The credit for the closes a file's values use (packages/data/DATA-LICENSE.md, Credit): Kraken's when every used
 * coin-day is Kraken's close alone, mixed when some are, the mean when none are, and none when no value uses a close.
 * A day the files hold that no value uses never counts.
 */
export function creditOn(
  datasets: readonly Dataset[],
  used: ReadonlyMap<CoinId, ReadonlySet<CalendarDate>>,
): ClosesCredit | null {
  let kraken = 0;
  let other = 0;
  for (const { coin, days } of datasets) {
    const dates = used.get(coin);
    if (!dates) continue;
    for (const day of days) {
      if (!dates.has(day.date)) continue;
      if (day.only === 'kraken') kraken += 1;
      else other += 1;
    }
  }
  if (kraken + other === 0) return null;
  if (kraken === 0) return 'mean';
  return other === 0 ? 'kraken' : 'mixed';
}
