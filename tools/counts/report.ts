// The weekly report of the counts (ADR-0063; what it prints: tools/README.md): `node tools/counts/report.ts
// [--from <day>] [--to <day>]`, run by hand from the repository root. It reads the store with the read-only pair alone,
// `COUNTS_READ_URL` and `COUNTS_READ_TOKEN` from the environment or apps/web/.env.local (docs/SECURITY.md §8), and sends
// reads only: HGETALL on each day's hash, named one by one, or HMGET with the known fields if the token refuses HGETALL,
// and TTL on the last seven days. It prints Markdown that reads as plain text too, with no field's name in it, and never
// a value of the pair.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import type { CalendarDate } from '@proofofcalm/core';
import {
  COUNTED,
  type CountField,
  countKey,
  type EarlierField,
  OFFERS,
  type PageField,
  pageCounts,
} from '../../apps/web/lib/counts/fields.ts';
import { PAGES } from '../../apps/web/lib/site/pages.ts';

/** Every field counted today, in fields.ts's order: the counted paths' fields, then the price page's offers. */
export const FIELDS: readonly CountField[] = [
  ...new Set(COUNTED.map(({ field }) => field)),
  ...OFFERS.map((offer) => `price:${offer}` as const),
];

/** What the report calls each page of the table, and its language. */
const PAGE_NAMES: Readonly<Record<PageField, readonly [page: string, language: string]>> = {
  'page:landing:en': ['Landing page', 'English'],
  'page:landing:pt': ['Landing page', 'Portuguese'],
  'page:pricing:en': ['Pricing', 'English'],
  'page:pricing:pt': ['Pricing', 'Portuguese'],
  'page:keep:en': ['What to keep', 'English'],
  'page:keep:pt': ['What to keep', 'Portuguese'],
  'page:guide:en': ['Tax guide', 'English'],
  'page:guide:pt': ['Tax guide', 'Portuguese'],
  'answer:yes': ['Shares or ETFs: yes', 'Portuguese'],
  'answer:no': ['Shares or ETFs: no', 'Portuguese'],
};

/** What it calls the counts from before the table, whose two languages share a count. */
const EARLIER_NAMES: Readonly<Record<EarlierField, string>> = {
  'door:bitcoin-address': 'Not built yet: a Bitcoin address',
  'door:bitpanda': 'Not built yet: purchases at Bitpanda',
  'door:other-assets': 'Not built yet: other assets',
  'door:my-exchange': 'Not built yet: a file from another exchange',
  'door:tax-figures': 'Not built yet: the figures of a tax year',
  'door:projection': 'Not built yet: a projection on own assumptions',
  'price:yearly-pass': 'Price page: paid by the year',
  'price:after-60-days': 'Price page: 60 days free, then paid by the year',
  'price:once': 'Price page: paid once',
  prices: 'Record page: price files loaded',
  keep: 'Keep this record',
};

const DAY_MS = 86_400_000;
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day: string, days: number) => toDay(toMs(day) + days * DAY_MS);
const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toMs(value)) && toDay(toMs(value)) === value;
const daysFrom = (from: string, to: string) =>
  Array.from({ length: (toMs(to) - toMs(from)) / DAY_MS + 1 }, (_, i) => addDays(from, i));

const written = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toMs(day));
/** 30 December 2026. */
const fullDate = (day: string) => written(day, { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * The arguments, or the line that refuses them; `today` is the UTC day the run starts. Without `--from` the read starts
 * on the first day of the month before the last day's, so one whole month stands beside the running one.
 */
export function parseArgs(argv: readonly string[], today: string): { from: string; to: string } | string {
  const values: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    const [flag = '', value = ''] = [argv[i], argv[i + 1]];
    if (flag !== '--from' && flag !== '--to')
      return `Unknown argument ${flag}: use --from <YYYY-MM-DD>, --to <YYYY-MM-DD>, both or neither.`;
    if (!isDay(value)) return `${flag} ${value} is not a day YYYY-MM-DD.`;
    values[flag] = value;
  }
  const yesterday = addDays(today, -1);
  const to = values['--to'] ?? yesterday;
  // A day that is not over would be averaged as a whole one, and would end its month too early.
  if (to > yesterday)
    return `--to ${to} is not over yet: the last day that can be read is ${yesterday}, yesterday in UTC.`;
  const from = values['--from'] ?? `${addDays(`${to.slice(0, 7)}-01`, -1).slice(0, 7)}-01`;
  return to < from ? `--to ${to} is before --from ${from}.` : { from, to };
}

/** The days read of each month, under the month's name with the day it counts from and whether it goes on. */
function months(days: readonly string[]): { name: string; days: string[] }[] {
  return [...new Set(days.map((day) => day.slice(0, 7)))].map((month) => {
    const read = days.filter((day) => day.startsWith(month));
    const [first = '', last = ''] = [read[0], read.at(-1)];
    const from = first.endsWith('-01') ? '' : `, from ${written(first, { day: 'numeric', month: 'long' })}`;
    const goesOn = addDays(last, 1).endsWith('-01') ? '' : ', so far';
    return { name: `${written(first, { month: 'long', year: 'numeric' })}${from}${goesOn}`, days: read };
  });
}

/** A Markdown table with its columns aligned: the first `words` columns to the left, the numbers to the right. */
function table(header: readonly string[], rows: readonly (readonly string[])[], words: number): string[] {
  const widths = header.map((cell, i) => Math.max(cell.length, ...rows.map((row) => row[i]?.length ?? 0)));
  const line = (row: readonly string[]) =>
    `| ${row.map((cell, i) => (i < words ? cell.padEnd(widths[i] ?? 0) : cell.padStart(widths[i] ?? 0))).join(' | ')} |`;
  const rule = widths.map((width, i) => (i < words ? '-'.repeat(width + 2) : `${'-'.repeat(width + 1)}:`));
  return [line(header), `|${rule.join('|')}|`, ...rows.map(line)];
}

const NAMES = ['COUNTS_READ_URL', 'COUNTS_READ_TOKEN'] as const;

/** The read-only pair: the environment's where set, else apps/web/.env.local's; a refusal names no value. */
export function readPair(root: string, env: NodeJS.ProcessEnv): { url: string; token: string } | string {
  const file = join(root, 'apps/web/.env.local');
  const local = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  const [url, token] = NAMES.map((name) => env[name] || local[name] || '');
  if (!url || !token) return `Set ${NAMES.join(' and ')} in apps/web/.env.local or the environment.`;
  if (!url.startsWith('https://')) return `${NAMES[0]} is not an https URL.`;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return `${NAMES[0]} is not a URL that parses.`;
  }
  if (parsed.username !== '' || parsed.password !== '') return `${NAMES[0]} carries a user or password: remove it.`;
  return { url, token };
}

/** A refusal this file wrote: its message holds a command, a key, a status and fixed words, never a value. */
class Refused extends Error {}

/** An error's name when it is a plain word (TypeError), else Error: a name can be set to anything. */
const nameOf = (error: unknown) => (error instanceof Error && /^\w{1,40}$/.test(error.name) ? error.name : 'Error');

type Read = { from: string; to: string; url: string; token: string; fetch: typeof globalThis.fetch };
type Counts = Record<CountField, number>;

/**
 * Sends one command. A refusal names the command, the day's key and the HTTP status alone: the
 * store's error body and a fetch error's message can echo the URL or a credential, so neither is kept.
 */
async function send(read: Read, command: string[]): Promise<{ result?: unknown; refused?: string }> {
  const named = command.slice(0, 2).join(' ');
  let response: Response;
  try {
    response = await read.fetch(read.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${read.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });
  } catch (error) {
    throw new Refused(`${named}: the request failed before the store answered (${nameOf(error)}).`);
  }
  const body = (await response.json().catch(() => ({}))) as { result?: unknown; error?: unknown };
  if (response.ok && body.error === undefined) return { result: body.result };
  return { refused: `${named}: ${response.status}${response.ok ? ' with an error' : ''}` };
}

const fail = (refused: string) => {
  throw new Refused(refused);
};

/** The report's lines. Throws on a refused read, naming the command, the day's key and the status. */
export async function report(read: Read): Promise<string[]> {
  const lines: string[] = [];
  const notes: string[] = [];
  const days = daysFrom(read.from, read.to);
  const counts = new Map<string, Counts>();
  let hgetall = true;
  for (const day of days) {
    const key = countKey(day as CalendarDate);
    let values: (string | null)[] = [];
    if (hgetall) {
      const { result, refused } = await send(read, ['HGETALL', key]);
      if (refused === undefined) {
        const flat = (result ?? []) as string[];
        const hash = new Map(flat.flatMap((field, i) => (i % 2 === 0 ? [[field, flat[i + 1] ?? null]] : [])));
        values = FIELDS.map((field) => hash.get(field) ?? null);
      } else {
        hgetall = false;
        notes.push(`HGETALL refused (${refused}); reading with HMGET instead, which gives the same numbers.`);
      }
    }
    if (!hgetall) {
      const { result, refused } = await send(read, ['HMGET', key, ...FIELDS]);
      if (refused !== undefined) fail(refused);
      values = result as (string | null)[];
    }
    counts.set(day, Object.fromEntries(FIELDS.map((field, i) => [field, Number(values[i] ?? 0)])) as Counts);
  }

  const sum = (field: CountField, over: readonly string[]) =>
    over.reduce((total, day) => total + (counts.get(day)?.[field] ?? 0), 0);
  const week = days.slice(-7);
  const weekName = week.length === 1 ? 'last day' : `last ${week.length === 7 ? 'seven' : week.length} days`;
  const monthsRead = months(days);
  /** The openings a day of each month read, to one decimal; every month read has a day, so none divides by zero. */
  const averages = (field: CountField) =>
    monthsRead.map((month) => (Math.round((sum(field, month.days) * 10) / month.days.length) / 10).toFixed(1));

  lines.push(
    '## How often the pages were opened',
    '',
    `Read from ${fullDate(read.from)} to ${fullDate(read.to)}. A day runs from midnight to midnight in UTC.`,
    '',
  );
  const pages = pageCounts(PAGES).map(({ field }) => ({ field, name: PAGE_NAMES[field] }));
  if (pages.length === 0) {
    lines.push('No page of the new site is counted yet. Each one is listed here from the day it is built.', '');
  } else {
    lines.push(
      `### The ${weekName}, to ${fullDate(read.to)}`,
      '',
      ...table(
        ['Page', 'Language', ...week.map((day) => written(day, { day: 'numeric', month: 'short' })), 'Total'],
        pages.map(({ field, name }) => [...name, ...week.map((day) => `${sum(field, [day])}`), `${sum(field, week)}`]),
        2,
      ),
      '',
      '### Openings a day, on average',
      '',
      ...table(
        ['Page', 'Language', ...monthsRead.map(({ name }) => name)],
        pages.map(({ field, name }) => [...name, ...averages(field)]),
        2,
      ),
      '',
    );
  }
  const earlier = Object.entries(EARLIER_NAMES) as [EarlierField, string][];
  lines.push(
    '### The earlier pages, until the new ones replace them',
    '',
    `Both languages together: how often in the ${weekName}, then a day on average in each month.`,
    '',
    ...table(
      ['Page', `L${weekName.slice(1)}`, ...monthsRead.map(({ name }) => name)],
      earlier.map(([field, name]) => [name, `${sum(field, week)}`, ...averages(field)]),
      1,
    ),
    '',
  );

  if (FIELDS.every((field) => sum(field, week) === 0)) {
    notes.push(
      `No opening was counted in the ${weekName}. If somebody did open a page, the counting is broken: read docs/research/measurement-2026-12.md §5 (a production deployment without the store's keys counts nothing).`,
    );
  }
  for (const day of week) {
    const { result, refused } = await send(read, ['TTL', countKey(day as CalendarDate)]);
    if (refused !== undefined) fail(refused);
    if (result === -1)
      notes.push(
        `The counts of ${fullDate(day)} have no expiry in the store: they would be kept for ever, not for 24 months.`,
      );
  }
  if (notes.length > 0) lines.push('### To look at', '', ...notes.map((note) => `- ${note}`), '');

  lines.push(
    '### How to read the numbers',
    '',
    '- An opening is not a person. Whoever opens a page twice counts twice, and your own openings count too.',
    '- Search engines and other programs that read pages are in the numbers: the count cannot tell them from people. Read a trend, never a verdict.',
    '- Visits from the United Kingdom may be included, although those visitors are shown a notice and not the page.',
    '- An average is worked out over the days that were read. A page built during a month has zeros before its first day, so its first average is low.',
    '- The record page loads one price file for each coin, so its number is higher than the number of records.',
  );
  return lines;
}

type Run = {
  argv: readonly string[];
  today: string;
  root: string;
  env: NodeJS.ProcessEnv;
  fetch: typeof globalThis.fetch;
  out: (line: string) => void;
  err: (line: string) => void;
};

/** The command: prints the report and returns 0, or one line and 2 for bad input, 1 for a failed read. */
export async function run(io: Run): Promise<number> {
  const args = parseArgs(io.argv, io.today);
  if (typeof args === 'string') {
    io.err(args);
    return 2;
  }
  const pair = readPair(io.root, io.env);
  if (typeof pair === 'string') {
    io.err(pair);
    return 2;
  }
  try {
    io.out((await report({ ...args, ...pair, fetch: io.fetch })).join('\n'));
    return 0;
  } catch (error) {
    // Only this file's own refusals carry a message; any other error shows its name alone.
    io.err(`The read failed: ${error instanceof Refused ? error.message : `${nameOf(error)} while reading.`}`);
    return 1;
  }
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  process.exitCode = await run({
    argv: process.argv.slice(2),
    today: new Date().toISOString().slice(0, 10),
    root: process.cwd(),
    env: process.env,
    fetch: globalThis.fetch,
    out: (line) => console.log(line),
    err: (line) => console.error(line),
  });
}
