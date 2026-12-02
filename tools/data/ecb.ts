// The ECB rates writer (README.md, ECB): `node --import ./tools/data/hooks.ts tools/data/ecb.ts [--out <dir>]
// [--dry]` reads the ECB's euro foreign exchange reference rates, the whole history in one XML file, and
// writes `EUR-USD.json`, `EUR-GBP.json` and `EUR-CHF.json` beside the reference closes: each day's rate
// as the ECB wrote it, from the last rate day on or before the earliest first day in the folder's
// `index.json`. Its `--out` rules are dataset.ts's. It refuses a run in which a committed rate changes or
// vanishes, so a published day never switches between two numbers. Every line it prints is one of the
// closed set below: counts, dates and currency codes, never a rate.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  type CalendarDate,
  CalendarDateSchema,
  compareDates,
  err,
  isPositive,
  ok,
  type Ratio,
  RatioSchema,
  type Result,
} from '@proofofcalm/core';
import {
  DatasetIndexSchema,
  type FxCurrency,
  FxCurrencySchema,
  type FxFile,
  FxFileSchema,
  PUBLISH,
} from '@proofofcalm/data';
import { format, outRefusal } from './dataset.ts';

/** The ECB's full history of its reference rates, the only file this reads (ADR-0036, FX for history). */
export const ECB_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml';

/** The request's own timeout and the body's cap: the file is about 8 MB on 2026-12-02. */
const TIMEOUT_MS = 30_000;
const MAX_BYTES = 16 * 1024 * 1024;

export type Fetcher = (
  url: string,
  init: { readonly signal: AbortSignal; readonly redirect: 'error' },
) => Promise<Response>;

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url));
const UNREADABLE = 'the rates file cannot be read';
const CURRENCIES = FxCurrencySchema.options;

/** A refusal of the writer's own: the part after `ecb refused: `. */
class Refusal extends Error {}

const TAG = /<Cube\b([^>]*)>/g;
const ATTRIBUTE = /([A-Za-z]+)="([^"]*)"/g;

/**
 * Each day's USD, GBP and CHF rates from the ECB's XML, in file order, as the strings it wrote. A day
 * without one of them, or whose rate is not a decimal above zero (the ECB's `N/A`), is refused by date and
 * currency; a body without days, with a day that is no calendar date or comes twice, or with a rate
 * outside a day, as unreadable.
 */
export function parseEcbXml(xml: string): Result<Map<CalendarDate, Record<FxCurrency, Ratio>>, string> {
  const found = new Map<CalendarDate, Map<string, string>>();
  let day: Map<string, string> | undefined;
  for (const [, attributes = ''] of xml.matchAll(TAG)) {
    const values = new Map([...attributes.matchAll(ATTRIBUTE)].map(([, name = '', value = '']) => [name, value]));
    const time = values.get('time');
    const currency = values.get('currency');
    if (time !== undefined) {
      const date = CalendarDateSchema.safeParse(time);
      if (!date.success || found.has(date.data)) return err(UNREADABLE);
      day = new Map();
      found.set(date.data, day);
    } else if (currency !== undefined) {
      const rate = values.get('rate');
      if (day === undefined || rate === undefined || day.has(currency)) return err(UNREADABLE);
      day.set(currency, rate);
    }
  }
  if (found.size === 0) return err(UNREADABLE);
  const days = new Map<CalendarDate, Record<FxCurrency, Ratio>>();
  for (const [date, written] of found) {
    const missing = CURRENCIES.find((currency) => {
      const rate = RatioSchema.safeParse(written.get(currency));
      return !rate.success || !isPositive(rate.data);
    });
    if (missing !== undefined) return err(`${date} lacks ${missing}`);
    const rate = (currency: FxCurrency) => RatioSchema.parse(written.get(currency));
    days.set(date, { USD: rate('USD'), GBP: rate('GBP'), CHF: rate('CHF') });
  }
  return ok(days);
}

/**
 * One currency's days, ascending: the last rate day on or before `from` (the first day when none is),
 * then every later day.
 */
export function ratesFrom(days: ReadonlyMap<CalendarDate, Ratio>, from: CalendarDate): FxFile['days'] {
  const sorted = [...days].map(([date, rate]) => ({ date, rate })).sort((a, b) => compareDates(a.date, b.date));
  return sorted.slice(
    Math.max(
      sorted.findLastIndex((day) => compareDates(day.date, from) <= 0),
      0,
    ),
  );
}

/** The body of a 200 answer, at most `MAX_BYTES`, as UTF-8; anything else is unreadable. */
async function download(fetcher: Fetcher): Promise<string> {
  try {
    const response = await fetcher(ECB_URL, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' });
    if (response.status !== 200 || response.body === null) throw new Refusal(UNREADABLE);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      size += next.value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new Refusal(UNREADABLE);
      }
      chunks.push(next.value);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
  } catch {
    throw new Refusal(UNREADABLE);
  }
}

/** The earliest first day in `<out>/index.json`. */
async function earliestFirst(out: string): Promise<CalendarDate> {
  try {
    const index = DatasetIndexSchema.parse(JSON.parse(await readFile(join(out, 'index.json'), 'utf8')));
    const first = index.coins.map((coin) => coin.first).sort(compareDates)[0];
    if (first !== undefined) return first;
  } catch {
    // Missing, not JSON or not an index: the refusal below.
  }
  throw new Refusal('index.json cannot be read');
}

/** The committed rates in `out` that the new files give otherwise or no longer hold: a count. */
async function changedRates(out: string, files: readonly FxFile[]): Promise<number> {
  let changed = 0;
  for (const file of files) {
    const name = `EUR-${file.currency}.json`;
    const text = await readFile(join(out, name), 'utf8').catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    });
    if (text === undefined) continue;
    let committed: FxFile;
    try {
      committed = FxFileSchema.parse(JSON.parse(text));
    } catch {
      throw new Refusal(`committed ${name} is malformed`);
    }
    const fresh = new Map(file.days.map((day) => [day.date, day.rate]));
    changed += committed.days.filter((day) => fresh.get(day.date) !== day.rate).length;
  }
  return changed;
}

function options(args: string[]): { out: string; dry: boolean } {
  try {
    const { values } = parseArgs({
      args,
      options: { out: { type: 'string' }, dry: { type: 'boolean' } },
      strict: true,
      allowPositionals: false,
    });
    return { out: values.out ?? join(REPOSITORY, 'packages', 'data', 'prices'), dry: values.dry === true };
  } catch {
    throw new Refusal('usage');
  }
}

type Outcome = { readonly code: 0 | 1; readonly line: string };

/**
 * The entry's run from its arguments: its exit code and its one line. `flags` defaults to `PUBLISH`; a
 * test passes its own, so the refusal of the default `--out` is proven whatever the switch holds.
 */
export async function run(
  args: string[],
  fetcher: Fetcher = fetch,
  flags: { readonly repository: boolean } = PUBLISH,
): Promise<Outcome> {
  try {
    const { out, dry } = options(args);
    const refused = outRefusal(out, { repository: flags.repository, dry });
    if (refused !== undefined) throw new Refusal(refused);
    const from = await earliestFirst(out);
    const parsed = parseEcbXml(await download(fetcher));
    if (!parsed.ok) throw new Refusal(parsed.error);
    const files = CURRENCIES.map((currency) =>
      FxFileSchema.parse({
        base: 'EUR',
        currency,
        days: ratesFrom(new Map([...parsed.value].map(([date, rates]) => [date, rates[currency]])), from),
      }),
    );
    const changed = await changedRates(out, files);
    if (changed > 0) throw new Refusal(`${changed} committed rates change`);
    if (!dry) {
      await mkdir(out, { recursive: true });
      for (const file of files) {
        await writeFile(
          join(out, `EUR-${file.currency}.json`),
          format({ base: 'EUR', currency: file.currency }, 'days', file.days),
        );
      }
    }
    const days = files[0]?.days ?? [];
    const span = `${days[0]?.date}..${days.at(-1)?.date}`;
    return {
      code: 0,
      line: `ecb: ${files.length} currencies, ${days.length} days, ${span}${dry ? ' (dry: nothing written)' : ''}`,
    };
  } catch (error) {
    return { code: 1, line: `ecb refused: ${error instanceof Refusal ? error.message : 'unexpected error'}` };
  }
}

async function entry(): Promise<void> {
  const crash = () => {
    process.stderr.write('ecb refused: unexpected error\n');
    process.exit(1);
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);
  const { code, line } = await run(process.argv.slice(2));
  (code === 0 ? process.stdout : process.stderr).write(`${line}\n`);
  process.exitCode = code;
}

if (import.meta.main) await entry();
