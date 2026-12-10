// The weekly report of the counts (docs/research/measurement-2026-12.md §6 and §7; ADR-0063): `node
// tools/counts/report.ts --from <first share> [--to <day>]`, run by hand from the repository root. It
// reads the store with the read-only pair alone, `COUNTS_READ_URL` and `COUNTS_READ_TOKEN` from the
// environment or apps/web/.env.local (docs/SECURITY.md §8), and sends reads only: HGETALL on each day's
// hash, named one by one, or HMGET with the eleven fields if the token refuses HGETALL, and TTL on the
// last seven days. It prints Markdown for the gate issue and never a value of the pair.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import type { CalendarDate } from '@proofofcalm/core';
import { COUNTED, type CountField, countKey, OFFERS } from '../../apps/web/lib/counts/fields.ts';

/** The eleven fields, in fields.ts's order: the counted paths' fields, then the price page's offers. */
export const FIELDS: readonly CountField[] = [
  ...new Set(COUNTED.map(({ field }) => field)),
  ...OFFERS.map((offer) => `price:${offer}` as const),
];

/** docs/ROADMAP.md's Gate 1, which owns the numbers (report.test.ts parses them from there). */
export const GATE = { weeks: 4, records: 150, keepOneIn: 5, priceOpens: 25, watchedFinishing: 3, watchedOf: 5 };

const DAY_MS = 86_400_000;
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day: string, days: number) => toDay(toMs(day) + days * DAY_MS);
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && toDay(toMs(value)) === value;
const daysFrom = (from: string, to: string) =>
  Array.from({ length: (toMs(to) - toMs(from)) / DAY_MS + 1 }, (_, i) => addDays(from, i));

/** The arguments, or the line that refuses them; `today` is the UTC day the run starts. */
export function parseArgs(argv: readonly string[], today: string): { from: string; to: string } | string {
  const values: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    const [flag = '', value = ''] = [argv[i], argv[i + 1]];
    if (flag !== '--from' && flag !== '--to')
      return `Unknown argument ${flag}: use --from <YYYY-MM-DD> [--to <YYYY-MM-DD>].`;
    if (!isDay(value)) return `${flag} ${value} is not a day YYYY-MM-DD.`;
    values[flag] = value;
  }
  const from = values['--from'];
  if (from === undefined) return 'Name the first share with --from <YYYY-MM-DD>.';
  const to = values['--to'] ?? addDays(today, -1);
  return to < from ? `--to ${to} is before --from ${from}.` : { from, to };
}

/** Each four-week window from `from` that has started by `to`; partial while it ends after `to`. */
export function windows(from: string, to: string): { start: string; end: string; partial: boolean }[] {
  const out = [];
  for (let start = from; start <= to; start = addDays(start, GATE.weeks * 7)) {
    const end = addDays(start, GATE.weeks * 7 - 1);
    out.push({ start, end, partial: end > to });
  }
  return out;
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
        lines.push(`HGETALL refused (${refused}); reading with HMGET and the eleven fields.`, '');
      }
    }
    if (!hgetall) {
      const { result, refused } = await send(read, ['HMGET', key, ...FIELDS]);
      if (refused !== undefined) fail(refused);
      values = result as (string | null)[];
    }
    counts.set(day, Object.fromEntries(FIELDS.map((field, i) => [field, Number(values[i] ?? 0)])) as Counts);
  }

  const sum = (from: string, to: string) => {
    const total = Object.fromEntries(FIELDS.map((field) => [field, 0])) as Counts;
    for (const day of days.filter((d) => d >= from && d <= to)) {
      for (const field of FIELDS) total[field] += counts.get(day)?.[field] ?? 0;
    }
    return total;
  };
  const row = (label: string, c: Counts) => `| ${label} | ${FIELDS.map((field) => c[field]).join(' | ')} |`;
  const header = [`| Day | ${FIELDS.join(' | ')} |`, `|---|${FIELDS.map(() => '---:').join('|')}|`];

  const week = days.slice(-7);
  const weekStart = week[0] ?? read.to;
  const weekTotal = sum(weekStart, read.to);
  lines.push(`### The last seven days, ${weekStart} to ${read.to} (UTC)`, '', ...header);
  for (const day of week) lines.push(row(day, sum(day, day)));
  lines.push(row('Total', weekTotal), '');
  if (FIELDS.every((field) => weekTotal[field] === 0)) {
    lines.push(
      'The last seven days hold no count: read docs/research/measurement-2026-12.md §5 (a production deployment without the pair counts nothing).',
      '',
    );
  }
  for (const day of week) {
    const { result, refused } = await send(read, ['TTL', countKey(day as CalendarDate)]);
    if (refused !== undefined) fail(refused);
    if (result === -1) lines.push(`count:${day} has no expiry.`);
  }

  lines.push(`### Totals since ${read.from}`, '', ...header, row('Total', sum(read.from, read.to)), '');

  for (const [i, w] of windows(read.from, read.to).entries()) {
    const c = sum(w.start, w.end);
    const records = c.prices;
    const opens = OFFERS.reduce((n, offer) => n + c[`price:${offer}`], 0);
    const verdict = (met: boolean) => (met ? 'met' : w.partial ? 'not met so far' : 'not met');
    const share = records === 0 ? 'no record' : `${Math.round((c.keep / records) * 100)} %`;
    lines.push(
      `### Window ${i + 1}, ${w.start} to ${w.end}${w.partial ? ` (so far, through ${read.to})` : ''}`,
      '',
      '| Gate 1 | Counted | Threshold | |',
      '|---|---|---|---|',
      `| records | ${records} | at least ${GATE.records} | ${verdict(records >= GATE.records)} |`,
      `| Keep | ${c.keep} of ${records} (${share}) | at least one in ${GATE.keepOneIn} | ${verdict(records > 0 && c.keep * GATE.keepOneIn >= records)} |`,
      `| price page | ${opens} | at least ${GATE.priceOpens} | ${verdict(opens >= GATE.priceOpens)} |`,
      `| watched | not counted | ${GATE.watchedFinishing} of ${GATE.watchedOf} | the owner's notes in the gate issue |`,
      '',
    );
  }

  lines.push(
    'Errors (design §6): `prices` counts closes files, not records, so records err high by the coins per record and the Keep share errs low by the same factor.',
    "No count tells a stranger from the owner: the owner's own records and price-page opens, noted in the gate issue, are not subtracted here.",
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
