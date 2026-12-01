// The store's report (README.md, Reference): `node --import ./tools/data/hooks.ts tools/data/report.ts
// --store <dir>` reads the EUR file of each pair in pairs.json and prints, per coin, what the store holds:
// its days by source, gaps and repeated closes. It describes the store, not the reference closes, so a
// day only Bitstamp has is counted although `coinDays` drops it. Every line it prints, on every path,
// is one of the closed set below: names, dates and whole-number counts, never a close (ADR-0036,
// Reading of 2026-11-27). The pipeline's modules load after the handlers, by import(), as daily.ts's do.
import { stat } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import type { CalendarDate } from '@proofofcalm/core';
import type { Exchange, StoreRow } from '@proofofcalm/data';
import { refuseInsideRepository } from './guard.ts';
import type { Pairs } from './pairs.ts';

type Print = { readonly out: (line: string) => void; readonly err: (line: string) => void };

/** The exchanges a reference close is computed from while Coinbase stays off (README.md, The pairs). */
const EXCHANGES = ['kraken', 'bitstamp'] as const satisfies readonly Exchange[];

// The store's own refusals of a read (store.ts), already closed: a store-relative file and an error code.
const STORE_REFUSAL =
  /^refused: closes\/(kraken|bitstamp)\/[A-Z0-9]{1,12}-EUR\.csv (is malformed|cannot be read \([A-Z][A-Z0-9_]{0,31}\))$/;

/** A refusal of the report's own: the part after `report refused: `. */
class Refusal extends Error {}

const message = (error: unknown): string => (error instanceof Error ? error.message : '');

/** The one line printed for an error that stops the run. */
function line(error: unknown): string {
  if (error instanceof Refusal) return `report refused: ${error.message}`;
  return STORE_REFUSAL.test(message(error)) ? message(error) : 'report refused: unexpected error';
}

/**
 * One coin's line from its stored EUR rows per exchange. A repeat is a row whose close equals, exactly,
 * the same exchange's stored close of the day before: a day without trades stored before the rule of
 * ADR-0036's Reading of 2026-12-01.
 */
export async function coinLine(coin: string, rows: Partial<Record<Exchange, readonly StoreRow[]>>): Promise<string> {
  const { addDays, compare, compareDates, daysBetween } = await import('@proofofcalm/core');
  const held = new Map<CalendarDate, Set<Exchange>>();
  const repeats = EXCHANGES.map((exchange) => {
    const stored = rows[exchange] ?? [];
    for (const row of stored) held.set(row.date, (held.get(row.date) ?? new Set()).add(exchange));
    return stored.filter((row, index) => {
      const before = stored[index - 1];
      return before?.date === addDays(row.date, -1) && compare(before.close, row.close) === 0;
    }).length;
  });
  const dates = [...held.keys()].sort(compareDates);
  const [first] = dates;
  const last = dates.at(-1);
  if (first === undefined || last === undefined) return `${coin}: none`;
  const only = (exchange: Exchange) => [...held.values()].filter((set) => set.size === 1 && set.has(exchange)).length;
  const twoSource = dates.filter((date) => (held.get(date)?.size ?? 0) > 1);
  const gaps = daysBetween(first, last) + 1 - dates.length;
  return (
    `${coin}: ${first}..${last}, ${dates.length} days, ${twoSource.length} two-source from ${twoSource[0] ?? 'none'}, ` +
    `${only('kraken')} kraken only, ${only('bitstamp')} bitstamp only, ${gaps} gaps, ${repeats.join('/')} repeats`
  );
}

/**
 * Prints each coin's line, then the totals; false when a store file is refused, which stops the run
 * with the store's own refusal.
 */
export async function runReport(store: string, pairs: Pairs, print: Print): Promise<boolean> {
  const { readStore } = await import('./store.ts');
  let withCloses = 0;
  let without = 0;
  for (const [coin, venues] of Object.entries(pairs)) {
    const rows: Partial<Record<Exchange, StoreRow[]>> = {};
    for (const exchange of EXCHANGES) {
      if (venues[exchange]?.EUR === undefined) continue;
      try {
        rows[exchange] = await readStore(store, exchange, `${coin}-EUR`);
      } catch (error) {
        print.err(line(error));
        return false;
      }
    }
    const text = await coinLine(coin, rows);
    if (text.endsWith(': none')) without += 1;
    else withCloses += 1;
    print.out(text);
  }
  print.out(`report: ${withCloses} coins with closes, ${without} without`);
  return true;
}

function storeOption(args: string[]): string {
  try {
    const { values } = parseArgs({
      args,
      options: { store: { type: 'string' } },
      strict: true,
      allowPositionals: false,
    });
    if (values.store !== undefined) return values.store;
  } catch {
    // A parse error is the usage refusal below.
  }
  throw new Refusal('usage');
}

async function entry(): Promise<void> {
  const crash = (error: unknown) => {
    process.stderr.write(`${line(error)}\n`);
    process.exit(1);
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);
  try {
    const store = storeOption(process.argv.slice(2));
    try {
      refuseInsideRepository(store);
    } catch {
      throw new Refusal('--store is inside this repository');
    }
    if (!(await stat(store).catch(() => undefined))?.isDirectory()) throw new Refusal('--store is not a folder');
    const { PAIRS } = await import('./pairs.ts');
    const print = {
      out: (text: string) => process.stdout.write(`${text}\n`),
      err: (text: string) => process.stderr.write(`${text}\n`),
    };
    process.exitCode = (await runReport(store, PAIRS, print)) ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${line(error)}\n`);
    process.exitCode = 1;
  }
}

if (import.meta.main) await entry();
