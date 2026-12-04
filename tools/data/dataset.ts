// The dataset writer (README.md, Dataset): `node --import ./tools/data/hooks.ts tools/data/dataset.ts
// --store <dir> [--out <dir>] [--dry]` computes each coin's reference days from the store's EUR files
// with `coinDays`, or, for a coin Kraken lists in US dollars only, from Kraken's USD file and the
// `EUR-USD.json` rates in `--out` with `convertedDays` (none while that file is absent, refused when it
// is malformed), as it does for the dates before the first Kraken EUR close of a coin Kraken lists in
// euros later whose committed file holds such a day, and writes `<COIN>-EUR.json` per coin with a
// day, then `index.json`, into packages/data/prices or a folder outside this repository. It writes into packages/data/prices only
// while `PUBLISH.repository` is on, and never into another folder of the repository (guard.ts). A day
// already in `--out` keeps its sources and `only`, its committed row kept and counted. Before any write,
// dry or real, the run is refused when a coin that the committed `index.json` lists has no file, when a
// committed file is malformed, when coin files lie there without `index.json`, when a coin file's first
// or last day differs from the index or the index does not list it, or when a committed day would
// vanish; no flag lets a published day go, so the writer has no path that removes one (ADR-0036,
// Reading of 2026-12-03). Every line it prints is one
// of the closed set below: counts, never a close (ADR-0036, Reading of 2026-11-27). The pipeline's
// modules load after the handlers, by import(), as report.ts's do.

import { statSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { CalendarDate, FxRates } from '@proofofcalm/core';
import type { Dataset, DatasetIndex, Exchange, StoreRow } from '@proofofcalm/data';
import { refuseInsideRepository } from './guard.ts';
import type { Pairs } from './pairs.ts';

type Print = { readonly out: (line: string) => void; readonly err: (line: string) => void };

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url));

/** The exchanges a reference close is computed from while Coinbase stays off (README.md, The pairs). */
const EXCHANGES = ['kraken', 'bitstamp'] as const satisfies readonly Exchange[];

// The store's own refusals of a read (store.ts), already closed: a store-relative file and an error code.
const STORE_REFUSAL =
  /^refused: closes\/(kraken|bitstamp)\/[A-Z0-9]{1,12}-(EUR|USD)\.csv (is malformed|cannot be read \([A-Z][A-Z0-9_]{0,31}\))$/;

// The ECB's EUR-USD rates beside the dataset (ecb.ts), which a coin Kraken lists in US dollars only needs.
const RATES_FILE = 'EUR-USD.json';

// A dataset file's name; any other file in the output folder is left as it is.
const COIN_FILE = /^([A-Z0-9]{1,12})-EUR\.json$/;

/** A refusal of the writer's own: the part after `dataset refused: `. */
class Refusal extends Error {}

const message = (error: unknown): string => (error instanceof Error ? error.message : '');

/** The one line printed for an error that stops the run. */
function line(error: unknown): string {
  if (error instanceof Refusal) return `dataset refused: ${error.message}`;
  return STORE_REFUSAL.test(message(error)) ? message(error) : 'dataset refused: unexpected error';
}

const identity = (path: string): string | undefined => {
  const stats = statSync(path, { bigint: true, throwIfNoEntry: false });
  return stats === undefined ? undefined : `${stats.dev}:${stats.ino}`;
};

// `out` names the folder `prices` in the repository's packages/data, compared by the parent's identity.
function isPrices(out: string, root: string): boolean {
  const written = resolve(out);
  const name = process.platform === 'win32' ? basename(written).toLowerCase() : basename(written);
  const data = identity(join(root, 'packages', 'data'));
  return name === 'prices' && data !== undefined && identity(dirname(written)) === data;
}

/**
 * Why `out` may not be written, or undefined when it may: a folder outside the repository always may;
 * inside it, only packages/data/prices, and only while the repository flag is on or on a dry run.
 */
export function outRefusal(
  out: string,
  flags: { readonly repository: boolean; readonly dry: boolean },
  root: string = REPOSITORY,
): string | undefined {
  try {
    refuseInsideRepository(out, root);
    return undefined;
  } catch {
    if (!isPrices(out, root)) return '--out is inside this repository';
    return flags.repository || flags.dry ? undefined : 'publishing is off';
  }
}

// An object's fields, then its list one item per line: the files diff a day at a time.
export function format(fields: Record<string, unknown>, key: string, items: readonly unknown[]): string {
  const head = Object.entries(fields).map(([name, value]) => `  ${JSON.stringify(name)}: ${JSON.stringify(value)},\n`);
  const body = items.map((item) => `    ${JSON.stringify(item)}`).join(',\n');
  return `{\n${head.join('')}  ${JSON.stringify(key)}: [\n${body}\n  ]\n}\n`;
}

type Run = {
  readonly store: string;
  readonly out: string;
  readonly pairs: Pairs;
  readonly krakenOnly: boolean;
  readonly dry: boolean;
};

type Day = Dataset['days'][number];

const sourcesOf = (day: Day): string => `${day.sources}:${day.only ?? ''}:${day.from ?? ''}`;

const absent = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

/** The EUR-USD rates in `out`; null when the file is absent (a first or dry run), refused when malformed. */
async function usdRates(out: string): Promise<FxRates | null> {
  const { FxFileSchema } = await import('@proofofcalm/data');
  const text = await readFile(join(out, RATES_FILE), 'utf8').catch((error: unknown) => {
    if (absent(error)) return undefined;
    throw error;
  });
  if (text === undefined) return null;
  try {
    const file = FxFileSchema.parse(JSON.parse(text));
    if (file.currency === 'USD') return file.days;
  } catch {
    // Refused below.
  }
  throw new Refusal(`${RATES_FILE} is malformed`);
}

/**
 * Whether the committed file of `coin` in `out` holds a day converted from US dollars. An absent or
 * malformed file holds none here; `committedChanges` refuses a malformed one before any write.
 */
async function committedFromUsd(out: string, coin: string): Promise<boolean> {
  const { DatasetSchema } = await import('@proofofcalm/data');
  const text = await readFile(join(out, `${coin}-EUR.json`), 'utf8').catch(() => undefined);
  if (text === undefined) return false;
  try {
    return DatasetSchema.parse(JSON.parse(text)).days.some((day) => day.from === 'USD');
  } catch {
    return false;
  }
}

/** What the new datasets do to the committed days in `out`: counts, and the datasets to write. */
type Changes = {
  /** Committed days whose sources or `only` would change: each keeps its committed row. */
  readonly sources: number;
  /** Committed days whose close changes as a decimal while their sources and `only` stay. */
  readonly revised: number;
  /** Committed days the new datasets no longer hold, those of a coin that left the pairs included. */
  readonly vanished: number;
  readonly datasets: readonly Dataset[];
};

/**
 * Compares the committed days in `out` with the new datasets, counts, never a date or a close. A day
 * whose sources or `only` would change keeps its committed row, so a published date never moves between
 * one and two sources (C4: Kraken's close beside the two-source mean would reveal Bitstamp's); a close
 * equal as a decimal keeps its committed text; a changed one is a revision and is written. A missing
 * folder holds no committed coin. A coin the committed index lists without its file is refused, counted,
 * since its days could not be compared; a coin file or index that is not one is refused by name; coin
 * files without `index.json` are refused, and so is each coin file whose first or last day differs from
 * the index or that the index does not list, counted, since a file cut by hand would let a cut date
 * come back with other sources.
 */
async function committedChanges(out: string, datasets: readonly Dataset[]): Promise<Changes> {
  const { DatasetIndexSchema, DatasetSchema } = await import('@proofofcalm/data');
  const { compare } = await import('@proofofcalm/core');
  const names = await readdir(out).catch((error: unknown): string[] => {
    if (absent(error)) return [];
    throw error;
  });
  const text = await readFile(join(out, 'index.json'), 'utf8').catch((error: unknown) => {
    if (absent(error)) return undefined;
    throw error;
  });
  let listed: DatasetIndex['coins'] = [];
  if (text !== undefined) {
    try {
      listed = DatasetIndexSchema.parse(JSON.parse(text)).coins;
    } catch {
      throw new Refusal('committed index.json is malformed');
    }
  }
  const missing = listed.filter(({ coin }) => !names.includes(`${coin}-EUR.json`)).length;
  if (missing > 0) throw new Refusal(`${missing} committed coin files are missing`);
  const committed = new Map<string, Map<string, Day>>();
  for (const name of names) {
    const coin = COIN_FILE.exec(name)?.[1];
    if (coin === undefined) continue;
    try {
      const { days } = DatasetSchema.parse(JSON.parse(await readFile(join(out, name), 'utf8')));
      committed.set(coin, new Map(days.map((day) => [day.date, day])));
    } catch {
      throw new Refusal(`committed ${name} is malformed`);
    }
  }
  // A coin file cut by hand, or the index deleted or edited with one, would bring cut dates back.
  if (text === undefined && committed.size > 0) throw new Refusal('committed coin files without index.json');
  const ends = new Map<string, string>(listed.map(({ coin, first, last }) => [coin, `${first}:${last}`]));
  const differ = [...committed].filter(([coin, days]) => {
    const dates = [...days.keys()];
    return ends.get(coin) !== `${dates[0]}:${dates.at(-1)}`;
  }).length;
  if (differ > 0) throw new Refusal(`${differ} committed coin files differ from index.json`);
  let sources = 0;
  let revised = 0;
  const merged = datasets.map(({ coin, currency, days }) => {
    const before = committed.get(coin);
    const after = days.map((day) => {
      const kept = before?.get(day.date);
      before?.delete(day.date);
      if (kept === undefined) return day;
      if (sourcesOf(kept) !== sourcesOf(day)) {
        sources += 1;
        return kept;
      }
      if (compare(kept.close, day.close) === 0) return kept;
      revised += 1;
      return day;
    });
    return { coin, currency, days: after };
  });
  const vanished = [...committed.values()].reduce((sum, days) => sum + days.size, 0);
  return { sources, revised, vanished, datasets: merged };
}

/**
 * Computes every coin's days, keeps each committed day's sources, then, unless dry, writes the coin
 * files and the index; prints the totals. False, before any write, when a store file, the committed
 * index or a committed coin file is refused, a committed coin file is missing or differs from the
 * index, or a committed day would vanish. Every committed coin file is then one the run writes again.
 */
export async function runDataset(run: Run, print: Print): Promise<boolean> {
  const { DatasetIndexSchema, DatasetSchema } = await import('@proofofcalm/data');
  const { readStore } = await import('./store.ts');
  const { coinDays, convertedDays } = await import('./reference.ts');
  const { compareDates } = await import('@proofofcalm/core');
  const computed: Dataset[] = [];
  let rates: FxRates | null;
  try {
    rates = await usdRates(run.out);
  } catch (error) {
    print.err(line(error));
    return false;
  }
  for (const [coin, venues] of Object.entries(run.pairs).sort(([a], [b]) => (a < b ? -1 : 1))) {
    // A coin Kraken lists in US dollars only takes Kraken's USD closes alone, converted; one Kraken lists
    // in euros later, whose committed file holds a converted day, takes them before its first Kraken EUR
    // close (ADR-0036, Reading of 2026-12-04); every coin with a EUR pair takes each exchange's EUR closes.
    const usdOnly = venues.kraken?.EUR === undefined && venues.kraken?.USD !== undefined;
    const converting = usdOnly || (venues.kraken?.USD !== undefined && (await committedFromUsd(run.out, coin)));
    const eur: Partial<Record<Exchange, StoreRow[]>> = {};
    let usd: StoreRow[] = [];
    try {
      for (const exchange of usdOnly ? [] : EXCHANGES.filter((venue) => venues[venue]?.EUR !== undefined)) {
        eur[exchange] = await readStore(run.store, exchange, `${coin}-EUR`);
      }
      if (converting) usd = await readStore(run.store, 'kraken', `${coin}-USD`);
    } catch (error) {
      print.err(line(error));
      return false;
    }
    const { krakenOnly } = run;
    const listed = eur.kraken?.[0]?.date;
    const before = (day: { readonly date: CalendarDate }) => listed === undefined || compareDates(day.date, listed) < 0;
    const converted = krakenOnly ? convertedDays(usd, rates).filter(before) : [];
    const days = [...converted, ...coinDays(eur, { krakenOnly })];
    if (days.length > 0) computed.push(DatasetSchema.parse({ coin, currency: 'EUR', days }));
  }
  // No path lets a committed day go: a published date never comes back with other sources (C4).
  let changes: Changes;
  try {
    changes = await committedChanges(run.out, computed);
    if (changes.vanished > 0) throw new Refusal(`${changes.vanished} committed days would vanish`);
  } catch (error) {
    print.err(line(error));
    return false;
  }
  const { datasets } = changes;
  const index: DatasetIndex = DatasetIndexSchema.parse({
    currency: 'EUR',
    coins: datasets.map(({ coin, days }) => ({ coin, first: days[0]?.date, last: days.at(-1)?.date })),
  });
  if (!run.dry) {
    await mkdir(run.out, { recursive: true });
    for (const dataset of datasets) {
      await writeFile(
        join(run.out, `${dataset.coin}-EUR.json`),
        format({ coin: dataset.coin, currency: 'EUR' }, 'days', dataset.days),
      );
    }
    await writeFile(join(run.out, 'index.json'), format({ currency: 'EUR' }, 'coins', index.coins));
  }
  const days = datasets.flatMap((dataset) => dataset.days);
  const count = (keep: (day: (typeof days)[number]) => boolean) => days.filter(keep).length;
  print.out(
    `dataset: ${datasets.length} coins, ${days.length} days, ${count((day) => day.sources === 2)} two-source, ` +
      `${count((day) => day.only === 'kraken')} kraken only, ${changes.revised} revised, ` +
      `${changes.sources} sources kept${run.dry ? ' (dry: nothing written)' : ''}`,
  );
  return true;
}

function options(args: string[]): { store: string; out: string; dry: boolean } {
  try {
    const { values } = parseArgs({
      args,
      options: { store: { type: 'string' }, out: { type: 'string' }, dry: { type: 'boolean' } },
      strict: true,
      allowPositionals: false,
    });
    if (values.store !== undefined) {
      return {
        store: values.store,
        out: values.out ?? join(REPOSITORY, 'packages', 'data', 'prices'),
        dry: values.dry === true,
      };
    }
  } catch {
    // A parse error is the usage refusal below.
  }
  throw new Refusal('usage');
}

type Flags = { readonly repository: boolean; readonly krakenOnly: boolean };

/**
 * The entry's run from its arguments: the exit code. `flags` defaults to `PUBLISH`; a test passes its
 * own, so the refusal of the default `--out` is proven whatever the switch holds and writes nothing.
 */
export async function main(args: string[], print: Print, flags?: Flags): Promise<number> {
  try {
    const { store, out, dry } = options(args);
    try {
      refuseInsideRepository(store);
    } catch {
      throw new Refusal('--store is inside this repository');
    }
    if (!(await stat(store).catch(() => undefined))?.isDirectory()) throw new Refusal('--store is not a folder');
    const publish = flags ?? (await import('@proofofcalm/data')).PUBLISH;
    const refused = outRefusal(out, { repository: publish.repository, dry });
    if (refused !== undefined) throw new Refusal(refused);
    const { PAIRS } = await import('./pairs.ts');
    const run = { store, out, pairs: PAIRS, krakenOnly: publish.krakenOnly, dry };
    return (await runDataset(run, print)) ? 0 : 1;
  } catch (error) {
    print.err(line(error));
    return 1;
  }
}

async function entry(): Promise<void> {
  const crash = (error: unknown) => {
    process.stderr.write(`${line(error)}\n`);
    process.exit(1);
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);
  const print = {
    out: (text: string) => process.stdout.write(`${text}\n`),
    err: (text: string) => process.stderr.write(`${text}\n`),
  };
  process.exitCode = await main(process.argv.slice(2), print);
}

if (import.meta.main) await entry();
