// The daily job (daily.md): `node --import ./tools/data/hooks.ts tools/data/daily.ts --store <dir> [--dry]
// [--today YYYY-MM-DD] [--marks <dir>] [--exchange <name>]...` reads each exchange's closes of every pair in
// pairs.json, or only the named exchanges', and appends them to the
// private store (ADR-0036, Reading of 2026-11-27; ADR-0058), at most once a UTC day per exchange: the day
// guard (ADR-0036, Reading of 2026-12-03). Every line it prints, on every path, is one
// of the closed set below: names, dates, statuses and whole-number counts, never a close. So that a module
// failing to load prints from that set too, the pipeline's modules load after the handlers, by import().
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import type { CalendarDate } from '@proofofcalm/core';
import type { Exchange } from '@proofofcalm/data';
import { refuseInsideRepository } from './guard.ts';
import type { Source, SourceIo } from './sources/source.ts';

/** How many days before today each exchange's window starts; it ends yesterday. Coinbase stays off. */
const WINDOW_DAYS: Record<Exchange, number | null> = {
  // Every complete day of the endpoint's latest 720 candles: the first run fills two years, a missed day heals.
  kraken: 720,
  // Yesterday only, with no catch-up (ADR-0036, Reading of 2026-11-23).
  bitstamp: 1,
  coinbase: null,
};

/**
 * Whether an exchange's window heals a missed day, so a run of unreachable pairs may stop it (`STOP_AFTER`).
 * Bitstamp's window is yesterday only and cannot be read again: its unreachable pairs fail one at a time.
 */
const HEALS: Record<Exchange, boolean> = { kraken: true, bitstamp: false, coinbase: false };

/**
 * The order the exchanges run in: first the one whose day cannot be read again (Bitstamp: yesterday
 * only), then Kraken, whose window heals a missed day, so a slow or failing Kraken never costs Bitstamp's.
 */
const ORDER: readonly Exchange[] = ['bitstamp', 'kraken', 'coinbase'];

/** Consecutive unreachable pairs after which a healing exchange's remaining pairs fail unread. */
const STOP_AFTER = 3;

/** The least time between two requests to one exchange (Kraken: one a second per address). */
const PACE_MS = 1000;

const QUOTES = ['EUR', 'USD'] as const;

// The store's own refusals (store.ts), already closed: a store-relative file and an error code.
const STORE_REFUSAL =
  /^refused: closes\/(kraken|bitstamp)\/[A-Z0-9]{1,12}-(EUR|USD)\.csv (is malformed|rows are malformed|cannot be (read|written) \([A-Z][A-Z0-9_]{0,31}\))$/;
// A reader's refusals (sources/read.ts): the exchange, its symbol and a status, or an unknown pair.
const READER_REFUSAL =
  /^refused: (kraken|bitstamp) (unknown pair|[A-Za-z0-9]{1,24} (rate limited|unreachable|http \d{3}|error|malformed|out of window))$/;

export type DailyOptions = {
  readonly store: string;
  readonly dry: boolean;
  readonly today: CalendarDate;
  /** The exchanges this run reads, each once; they run in `ORDER` whatever order they are listed in. */
  readonly exchanges: readonly Exchange[];
  /** A folder of empty files, `<exchange>-<yesterday>`, each written at that exchange's first delivered answer that day (daily.md, The day guard). */
  readonly marks?: string;
};
type Print = { readonly out: (line: string) => void; readonly err: (line: string) => void };

/** A refusal of the job's own: the part after `daily refused: `. */
class Refusal extends Error {}

const message = (error: unknown): string => (error instanceof Error ? error.message : '');

/** The one line printed for an error that stops the run. */
export function line(error: unknown): string {
  if (error instanceof Refusal) return `daily refused: ${error.message}`;
  return STORE_REFUSAL.test(message(error)) ? message(error) : 'daily refused: unexpected error';
}

/** The store's closed refusal of one pair, printed as it is; any other error goes on and stops the run. */
function storeRefusal(error: unknown): string {
  if (STORE_REFUSAL.test(message(error))) return message(error);
  throw error;
}

/** Whether any pair's file of the exchange holds a close dated `date`; a file it cannot read holds none. */
async function holds(store: string, exchange: Exchange, date: CalendarDate): Promise<boolean> {
  const { readStore } = await import('./store.ts');
  for (const name of await readdir(join(store, 'closes', exchange)).catch(() => [])) {
    const rows = await readStore(store, exchange, name.replace(/\.csv$/, '')).catch(() => []);
    if (rows.some((row) => row.date === date)) return true;
  }
  return false;
}

/**
 * Whether the exchange's day is already read: its mark is in `marks`, or the store holds a close dated
 * yesterday of it or of an exchange that runs after it, so a rerun never makes a Kraken-only day two-source.
 */
async function alreadyRead(options: DailyOptions, exchange: Exchange, yesterday: CalendarDate): Promise<boolean> {
  const mark = options.marks === undefined ? undefined : join(options.marks, `${exchange}-${yesterday}`);
  if (mark !== undefined && (await stat(mark).catch(() => undefined)) !== undefined) return true;
  for (const name of ORDER.slice(ORDER.indexOf(exchange))) if (await holds(options.store, name, yesterday)) return true;
  return false;
}

/** Writes the exchange's mark of the day; false when it cannot. */
async function writeMark(marks: string, exchange: Exchange, yesterday: CalendarDate): Promise<boolean> {
  try {
    await mkdir(marks, { recursive: true });
    await writeFile(join(marks, `${exchange}-${yesterday}`), '');
    return true;
  } catch {
    return false;
  }
}

/**
 * Runs the named exchanges' pairs into the store, in `ORDER`; false when a pair failed. An exchange whose
 * day is already read (`alreadyRead`) prints its guard line and sends nothing. A store refusal (a
 * malformed file, one that cannot be read or written) fails its pair only, so one bad file never costs
 * a later pair's day, Bitstamp's above all; any other error stops the run. `STOP_AFTER` unreachable
 * pairs in a row stop an exchange that `HEALS`, its remaining pairs failed unread, and never stop one
 * that does not.
 */
export async function runDaily(
  options: DailyOptions,
  io: SourceIo,
  print: Print,
  sources?: Record<Exchange, Source | null>,
): Promise<boolean> {
  const { addDays } = await import('@proofofcalm/core');
  const { pace } = await import('./pace.ts');
  const { PAIRS } = await import('./pairs.ts');
  const { mergeAppend, readStore, writeStore } = await import('./store.ts');
  const readers = sources ?? (await import('./sources/index.ts')).SOURCES;
  let clean = true;
  for (const exchange of ORDER.filter((name) => options.exchanges.includes(name))) {
    const source = readers[exchange];
    const days = WINDOW_DAYS[exchange];
    if (source === null || days === null) {
      print.out(`${exchange}: off`);
      continue;
    }
    const to = addDays(options.today, -1);
    if (await alreadyRead(options, exchange, to)) {
      print.out(`${exchange}: ${to} already read`);
      continue;
    }
    // One pacer per exchange and run, so the spacing holds across all its pairs.
    const paced = pace(PACE_MS, io);
    const from = addDays(options.today, -days);
    // Marked once, at the exchange's first delivered answer (daily.md, The day guard): a read, or a 200 body the
    // reader refuses as malformed, which may hold the closes. A later failed commit or push leaves the day read.
    let marked = false;
    const mark = async () => {
      if (marked || options.marks === undefined) return;
      marked = true;
      if (!(await writeMark(options.marks, exchange, to))) {
        print.err(`${exchange}: mark not written`);
        clean = false;
      }
    };
    // Unreachable pairs in a row, across both quotes: an outage of a healing exchange costs STOP_AFTER
    // timeouts, not one per pair; one that cannot heal tries every pair.
    const stopAfter = HEALS[exchange] ? STOP_AFTER : Number.POSITIVE_INFINITY;
    let unreachable = 0;
    for (const quote of QUOTES) {
      const pairs = Object.entries(PAIRS).flatMap(([coin, venues]) => {
        const symbol = venues[exchange]?.[quote];
        return symbol === undefined ? [] : [{ pair: `${coin}-${quote}`, symbol }];
      });
      let added = 0;
      let revised = 0;
      let failed = 0;
      // Days a reader left out because their candle had no trades: an answer, never a failure.
      let quiet = 0;
      for (const { pair, symbol } of pairs) {
        if (unreachable >= stopAfter) {
          failed += 1;
          continue;
        }
        let stored: Awaited<ReturnType<typeof readStore>>;
        try {
          stored = await readStore(options.store, exchange, pair);
        } catch (error) {
          print.err(storeRefusal(error));
          failed += 1;
          continue;
        }
        let fresh: Awaited<ReturnType<Source['closes']>>;
        try {
          fresh = await source.closes(symbol, from, to, paced);
          unreachable = 0;
        } catch (error) {
          failed += 1;
          const refusal = message(error);
          const closed = READER_REFUSAL.test(refusal);
          print.err(closed ? refusal : `refused: ${exchange} ${symbol} unexpected error`);
          if (closed && refusal.endsWith(' malformed')) await mark();
          unreachable = closed && refusal.endsWith(' unreachable') ? unreachable + 1 : 0;
          if (unreachable === stopAfter) print.err(`${exchange}: stopped after ${STOP_AFTER} unreachable`);
          continue;
        }
        await mark();
        quiet += fresh.quiet;
        const merged = mergeAppend(stored, fresh.rows);
        if (!options.dry && merged.added > 0) {
          try {
            await writeStore(options.store, exchange, pair, merged.rows);
          } catch (error) {
            print.err(storeRefusal(error));
            failed += 1;
            continue;
          }
        }
        added += merged.added;
        revised += merged.revised;
      }
      const tail = options.dry ? ' (dry: nothing written)' : '';
      print.out(
        `${exchange} ${quote}: ${pairs.length} pairs, ${added} added, ${revised} revised, ${failed} failed, ${quiet} quiet${tail}`,
      );
      clean &&= failed === 0;
    }
  }
  return clean;
}

// A calendar date that exists (`2026-02-30` does not).
const isDate = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toISOString().startsWith(text);

const isExchange = (name: string): name is Exchange => (ORDER as readonly string[]).includes(name);

/**
 * The job's flags: `--store <dir> [--dry] [--today YYYY-MM-DD] [--marks <dir>] [--exchange <name>]...`. Without `--exchange`
 * every exchange runs; with it, repeatable, the ones named, in `ORDER` and each once (daily.md, Decision D6).
 */
export function parseOptions(args: string[], now: Date): DailyOptions {
  let values: { store?: string; dry?: boolean; today?: string; marks?: string; exchange?: string[] };
  try {
    ({ values } = parseArgs({
      args,
      options: {
        store: { type: 'string' },
        dry: { type: 'boolean' },
        today: { type: 'string' },
        marks: { type: 'string' },
        exchange: { type: 'string', multiple: true },
      },
      strict: true,
      allowPositionals: false,
    }));
  } catch {
    throw new Refusal('usage');
  }
  const { store, dry = false, today = now.toISOString().slice(0, 10), marks, exchange: named = [...ORDER] } = values;
  if (store === undefined || !isDate(today) || !named.every(isExchange)) throw new Refusal('usage');
  const exchanges = ORDER.filter((name) => named.includes(name));
  return { store, dry, today: today as CalendarDate, exchanges, ...(marks === undefined ? {} : { marks }) };
}

async function entry(): Promise<void> {
  const crash = (error: unknown) => {
    process.stderr.write(`${line(error)}\n`);
    process.exit(1);
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);
  try {
    // The one read of the clock that decides the windows (UTC today, unless --today names one).
    const settings = parseOptions(process.argv.slice(2), new Date());
    try {
      refuseInsideRepository(settings.store);
    } catch {
      throw new Refusal('--store is inside this repository');
    }
    if (!(await stat(settings.store).catch(() => undefined))?.isDirectory())
      throw new Refusal('--store is not a folder');
    const io: SourceIo = {
      fetch: (input, init) => fetch(input, init),
      sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
      now: () => new Date(),
      timeout: (ms) => AbortSignal.timeout(ms),
    };
    const print = {
      out: (text: string) => process.stdout.write(`${text}\n`),
      err: (text: string) => process.stderr.write(`${text}\n`),
    };
    process.exitCode = (await runDaily(settings, io, print)) ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${line(error)}\n`);
    process.exitCode = 1;
  }
}

if (import.meta.main) await entry();
