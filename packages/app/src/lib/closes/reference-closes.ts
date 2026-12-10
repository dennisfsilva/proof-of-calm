import { type CalendarDate, type CoinId, compareDates, type PriceHistory, type Result } from '@proofofcalm/core';
import {
  type Dataset,
  type DatasetIndex,
  DatasetIndexSchema,
  DatasetSchema,
  type FxCurrency,
  type FxFile,
  FxFileSchema,
} from '@proofofcalm/data';

// The simulator's price history (docs/EDUCATION.md §7 and §8): one dataset file per coin, served by the site at a
// relative path once the publish switch allows it (packages/data/README.md, The dataset). Until then the path
// answers 404, which is the screen's "not published yet", never a failure; a dataset that holds no day yet reads the
// same, as a coin with no closes yet, never as a broken file.

/** Why the closes are not there: not published yet, not reachable now, or not a dataset of this coin. */
export type ClosesFailure =
  | { readonly kind: 'unpublished' }
  | { readonly kind: 'offline' }
  | { readonly kind: 'invalid' };

/** The dataset file of a coin, relative to the site's origin. */
export const closesPath = (coin: CoinId) => `/data/prices/${coin}-EUR.json`;

/**
 * The same file at the record page's own path, which only that page fetches: `vercel.json` rewrites it to
 * `closesPath`, and the measurement record counts each request there (ADR-0063, `apps/web/lib/counts/fields.ts`).
 */
export const pageClosesPath = (coin: CoinId) => `/data/p/${coin}-EUR.json`;

const failed = <T>(kind: ClosesFailure['kind']): Result<T, ClosesFailure> => ({ ok: false, error: { kind } });

/**
 * The api client's wait (lib/adapters/api-client.ts), kept here rather than imported: the closes are static data
 * from the host's own origin, not an API call (docs/ARCHITECTURE.md), and the client lives in Today's chunk.
 */
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * A static file of the dataset as JSON: a 404 is unpublished; a fetch that rejects (fetch rejects with a TypeError
 * when the network fails), a connection that stalls past `timeoutMs` or drops mid-body, or any other error status
 * is offline; a body that is not JSON is invalid.
 */
async function loadJson(
  path: string,
  fetcher: typeof fetch,
  timeoutMs: number,
): Promise<Result<unknown, ClosesFailure>> {
  let text: string;
  try {
    // No cookies, as the api client sends none; the signal also ends a body that stalls mid-read.
    const response = await fetcher(path, { credentials: 'omit', signal: AbortSignal.timeout(timeoutMs) });
    if (response.status === 404) return { ok: false, error: { kind: 'unpublished' } };
    if (!response.ok) return { ok: false, error: { kind: 'offline' } };
    text = await response.text();
  } catch {
    return { ok: false, error: { kind: 'offline' } };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: { kind: 'invalid' } };
  }
}

/**
 * Loads one coin's reference closes in EUR, as `loadJson` reads its file at the path `path` makes (`closesPath`, or
 * the record page's `pageClosesPath`); a dataset of this coin with no day is unpublished, and one that fails the
 * schema or names another coin is invalid.
 */
export async function loadReferenceCloses(
  coin: CoinId,
  fetcher: typeof fetch = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  path: (coin: CoinId) => string = closesPath,
): Promise<Result<Dataset, ClosesFailure>> {
  const body = await loadJson(path(coin), fetcher, timeoutMs);
  if (!body.ok) return body;
  const parsed = DatasetSchema.safeParse(body.value);
  if (!parsed.success || parsed.data.coin !== coin) return failed('invalid');
  if (parsed.data.days.length === 0) return failed('unpublished');
  return { ok: true, value: parsed.data };
}

/** The ECB's euro reference rates of a currency, relative to the site's origin (packages/data/DATA-LICENSE.md). */
export const ratesPath = (currency: FxCurrency) => `/data/prices/EUR-${currency}.json`;

/**
 * Loads the rates a plan's currency converts the closes with (docs/EDUCATION.md §7), as `loadJson` reads a file; one
 * that fails the schema or holds another currency is invalid.
 */
export async function loadRates(
  currency: FxCurrency,
  fetcher: typeof fetch = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Result<FxFile, ClosesFailure>> {
  const body = await loadJson(ratesPath(currency), fetcher, timeoutMs);
  if (!body.ok) return body;
  const parsed = FxFileSchema.safeParse(body.value);
  return parsed.success && parsed.data.currency === currency ? { ok: true, value: parsed.data } : failed('invalid');
}

/** The dataset's index (ADR-0052): each published coin's first and last close, read by the coin picker. */
export const INDEX_PATH = '/data/prices/index.json';

/**
 * Loads the index as `loadJson` reads a file; one that fails the schema is invalid. It is advisory: the picker's
 * lines come from it, while each coin's own file decides what the form runs on (docs/EDUCATION.md §7, Form).
 */
export async function loadDatasetIndex(
  fetcher: typeof fetch = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Result<DatasetIndex, ClosesFailure>> {
  const body = await loadJson(INDEX_PATH, fetcher, timeoutMs);
  if (!body.ok) return body;
  const parsed = DatasetIndexSchema.safeParse(body.value);
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false, error: { kind: 'invalid' } };
}

/** Each coin of the index and its first close, by the ticker that also names the coin's own file (`closesPath`). */
export const firstCloses = (index: DatasetIndex): ReadonlyMap<CoinId, CalendarDate> =>
  new Map(index.coins.map(({ coin, first }) => [coin, first]));

/** The dataset as the core's simulation takes it: `[date, close]` per day, the closes as the decimal strings stored. */
export const toPriceHistory = (dataset: Dataset): PriceHistory => dataset.days.map(({ date, close }) => [date, close]);

/** Whose closes a result shows: the mean of two exchanges, Kraken's own alone, or both (packages/data/DATA-LICENSE.md). */
export type ClosesCredit = 'mean' | 'kraken' | 'mixed';

/**
 * The credit for the days from `from` to `to` of the files given, each end included: Kraken's when every such day is
 * Kraken's close alone (`only`), mixed when some are, the mean when none are. Days outside the range never count.
 */
export function creditOf(datasets: readonly Dataset[], from: CalendarDate, to: CalendarDate): ClosesCredit {
  let kraken = 0;
  let other = 0;
  for (const { days } of datasets) {
    for (const day of days) {
      if (compareDates(day.date, from) < 0 || compareDates(day.date, to) > 0) continue;
      if (day.only === 'kraken') kraken += 1;
      else other += 1;
    }
  }
  if (kraken === 0) return 'mean';
  return other === 0 ? 'kraken' : 'mixed';
}

/**
 * The coins, in the files' order, with a day from `from` to `to`, each end included, that is Kraken's US dollar close
 * converted to euros at the ECB's rate (`from: 'USD'`, packages/data/README.md), for the line that says so.
 */
export const usdCoinsOf = (datasets: readonly Dataset[], from: CalendarDate, to: CalendarDate): CoinId[] =>
  datasets
    .filter(({ days }) =>
      days.some(
        (day) => day.from !== undefined && compareDates(day.date, from) >= 0 && compareDates(day.date, to) <= 0,
      ),
    )
    .map(({ coin }) => coin);
