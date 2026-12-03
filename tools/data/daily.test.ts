// The daily job (daily.md): its windows, its pacing per exchange, what it writes, and every line it prints,
// all of the closed set. The exchanges are a fake fetch with synthetic closes; the entry's refusals run as
// the job runs, one node start each, before any request.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addDays, type CalendarDate } from '@proofofcalm/core';
import type { Exchange } from '@proofofcalm/data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type DailyOptions, line, parseOptions, runDaily } from './daily.ts';
import { REQUEST_TIMEOUT_MS } from './pace.ts';
import { PAIRS } from './pairs.ts';
import { dayStart, utcToday } from './sources/read.ts';
import type { Source, SourceIo } from './sources/source.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));
const TODAY = '2026-11-27' as CalendarDate;
const YESTERDAY = addDays(TODAY, -1);

// Every line the job may print (daily.md, Output).
const CLOSED = [
  /^(kraken|bitstamp) (EUR|USD): \d+ pairs, \d+ added, \d+ revised, \d+ failed, \d+ quiet( \(dry: nothing written\))?$/,
  /^(kraken|bitstamp|coinbase): off$/,
  /^kraken: stopped after 3 unreachable$/,
  /^(kraken|bitstamp): \d{4}-\d{2}-\d{2} already read$/,
  /^(kraken|bitstamp): mark not written$/,
  /^refused: (kraken|bitstamp) [A-Za-z0-9]{1,24} (rate limited|unreachable|http \d{3}|error|malformed|out of window|unexpected error)$/,
  /^refused: closes\/(kraken|bitstamp)\/[A-Z0-9]{1,12}-(EUR|USD)\.csv (is malformed|rows are malformed|cannot be (read|written) \([A-Z][A-Z0-9_]{0,31}\))$/,
];

const count = (exchange: Exchange, quote: 'EUR' | 'USD') =>
  Object.values(PAIRS).filter((venues) => venues[exchange]?.[quote] !== undefined).length;
const symbols = (exchange: Exchange, quote: 'EUR' | 'USD') =>
  Object.values(PAIRS).flatMap((venues) => venues[exchange]?.[quote] ?? []);
// The store's pair names in the job's order (`BTC-EUR`).
const pairs = (exchange: Exchange, quote: 'EUR' | 'USD') =>
  Object.entries(PAIRS).flatMap(([coin, venues]) =>
    venues[exchange]?.[quote] === undefined ? [] : [`${coin}-${quote}`],
  );

// Kraken's daily step's own timeout in the store's workflow (closes-store.yml), in milliseconds.
const STEP_TIMEOUT_MS =
  Number(
    /- name: Append Kraken's closes\n(?: {8}.*\n)*? {8}timeout-minutes: (\d+)\n/.exec(
      readFileSync(join(root, 'tools/data/closes-store.yml'), 'utf8').replaceAll('\r\n', '\n'),
    )?.[1] ?? Number.NaN,
  ) * 60_000;

type Request = { url: URL; at: number };

// Synthetic exchanges. Kraken: the three complete days before the clock's UTC day and the running one,
// or, stalled, no answer until the try's timeout. Bitstamp: the daily candle of the day it is asked for,
// or, for its first `bitstampDown` requests, no answer until the try's timeout. A symbol in `quiet` had no
// trades on any day: its candles repeat the close with volume zero (Bitstamp) or a count of zero (Kraken).
// `answer`, when it gives a response for a request, answers that request instead.
function exchanges(
  options: {
    answer?: (url: URL) => Response | undefined;
    bitstampDown?: number;
    close?: string;
    fail?: string;
    quiet?: readonly string[];
    start?: string;
    stall?: boolean;
  } = {},
) {
  const close = options.close ?? '1.5';
  const requests: Request[] = [];
  let clock = Date.parse(options.start ?? `${TODAY}T01:17:00Z`);
  let timeouts = 0;
  let bitstampDown = options.bitstampDown ?? 0;
  const io: SourceIo = {
    now: () => new Date(clock),
    sleep: async (ms) => {
      clock += ms;
    },
    timeout: (ms) => {
      expect(ms).toBe(REQUEST_TIMEOUT_MS);
      timeouts += 1;
      return new AbortController().signal;
    },
    fetch: async (input) => {
      const url = new URL(String(input));
      requests.push({ url, at: clock });
      const given = options.answer?.(url);
      if (given !== undefined) return given;
      if (url.hostname === 'api.kraken.com') {
        if (options.stall) {
          clock += REQUEST_TIMEOUT_MS;
          throw new DOMException('The operation timed out.', 'TimeoutError');
        }
        const pair = url.searchParams.get('pair') ?? '';
        if (pair === options.fail) return new Response('', { status: 500 });
        const days = [-3, -2, -1, 0].map((offset) => dayStart(addDays(utcToday(new Date(clock)), offset)));
        const trades = options.quiet?.includes(pair) ? 0 : 3;
        return Response.json({
          error: [],
          result: { [pair]: days.map((day) => [day, '1', '1', '1', close, '1', String(trades), trades]), last: 0 },
        });
      }
      if (url.hostname === 'www.bitstamp.net') {
        if (bitstampDown > 0) {
          bitstampDown -= 1;
          clock += REQUEST_TIMEOUT_MS;
          throw new DOMException('The operation timed out.', 'TimeoutError');
        }
        const start = url.searchParams.get('start') ?? '';
        const symbol = url.pathname.split('/').at(-2) ?? '';
        const volume = options.quiet?.includes(symbol) ? '0.00000000' : '2.5';
        return Response.json({ data: { pair: 'X/Y', ohlc: [{ timestamp: start, close, volume }] } });
      }
      throw new Error('no network in tests');
    },
  };
  return {
    io,
    requests,
    timeouts: () => timeouts,
    elapsed: () => clock - Date.parse(options.start ?? `${TODAY}T01:17:00Z`),
  };
}

let store: string;
beforeEach(() => {
  store = mkdtempSync(join(tmpdir(), 'daily-store-'));
});
afterEach(() => rmSync(store, { recursive: true, force: true }));

async function run(io: SourceIo, options: Partial<DailyOptions> = {}, sources?: Record<Exchange, Source | null>) {
  const out: string[] = [];
  const err: string[] = [];
  const print = { out: (text: string) => out.push(text), err: (text: string) => err.push(text) };
  const every: Exchange[] = ['bitstamp', 'kraken', 'coinbase'];
  const clean = await runDaily({ store, dry: false, today: TODAY, exchanges: every, ...options }, io, print, sources);
  for (const text of [...out, ...err]) expect(CLOSED.some((pattern) => pattern.test(text))).toBe(true);
  return { clean, out, err };
}

const summary = (
  exchange: Exchange,
  quote: 'EUR' | 'USD',
  added: number,
  revised = 0,
  failed = 0,
  quiet = 0,
  tail = '',
) =>
  `${exchange} ${quote}: ${count(exchange, quote)} pairs, ${added} added, ${revised} revised, ${failed} failed, ${quiet} quiet${tail}`;
const file = (exchange: Exchange, pair: string) => join(store, 'closes', exchange, `${pair}.csv`);

// Each case runs the whole job over every pair, and its time is the store's writes in the temporary folder: nothing
// waits for real (the pacers' sleeps and the tries' timeouts only move the fake clock). Alone the slowest case took
// 191 ms in three runs (the second-run case; the across-midnight one 180 ms, both run the job twice). Under the load
// of `pnpm check`'s turbo step (six forced runs of `turbo run typecheck lint test validate`, 2026-11-27) the same
// cases took up to 5.4 s at Vitest's 5,000 ms default, which timed out 3 and then 2 of them in the first three runs, and
// up to 10,897 ms (the across-midnight case; others 7,065 and 5,083 ms) in the three runs at a 60 s timeout.
// docs/BUILD-PROMPT.md's rule keeps the worst under a third of the timeout: 10,897 ms is under 15 s, a third of 45 s.
describe('runDaily', { timeout: 45_000 }, () => {
  it('fills every pair, Bitstamp first, then Kraken, and prints one line per exchange and quote', async () => {
    const { clean, out, err } = await run(exchanges().io);
    expect(err).toEqual([]);
    expect(out).toEqual([
      summary('bitstamp', 'EUR', count('bitstamp', 'EUR')),
      summary('bitstamp', 'USD', count('bitstamp', 'USD')),
      summary('kraken', 'EUR', 3 * count('kraken', 'EUR')),
      summary('kraken', 'USD', 3 * count('kraken', 'USD')),
      'coinbase: off',
    ]);
    expect(clean).toBe(true);
    const days = [-3, -2, -1].map((offset) => `${addDays(TODAY, offset)},1.5\n`);
    expect(readFileSync(file('kraken', 'BTC-EUR'), 'utf8')).toBe(`date,close\n${days.join('')}`);
    expect(readFileSync(file('bitstamp', 'BTC-USD'), 'utf8')).toBe(`date,close\n${YESTERDAY},1.5\n`);
    expect(existsSync(join(store, 'closes', 'coinbase'))).toBe(false);
  });

  it('reads Kraken from 720 days back and Bitstamp from yesterday, each through its own pacer', async () => {
    const { io, requests, timeouts } = exchanges();
    await run(io);
    const kraken = requests.filter(({ url }) => url.hostname === 'api.kraken.com');
    const bitstamp = requests.filter(({ url }) => url.hostname === 'www.bitstamp.net');
    expect(kraken).toHaveLength(count('kraken', 'EUR') + count('kraken', 'USD'));
    expect(bitstamp).toHaveLength(count('bitstamp', 'EUR') + count('bitstamp', 'USD'));
    for (const { url } of kraken)
      expect(url.searchParams.get('since')).toBe(String(dayStart(addDays(TODAY, -720)) - 1));
    for (const { url } of bitstamp) expect(url.searchParams.get('start')).toBe(String(dayStart(YESTERDAY)));
    for (const list of [kraken, bitstamp]) {
      for (const [index, { at }] of list.entries()) if (index > 0) expect(at - (list[index - 1]?.at ?? 0)).toBe(1000);
    }
    // A fresh pacer for Kraken: its first request does not wait for Bitstamp's next slot.
    expect(kraken[0]?.at).toBe(bitstamp.at(-1)?.at);
    expect(timeouts()).toBe(requests.length);
  });

  it('counts a revised close of a stored day without writing it, and adds the new day', async () => {
    // A run of the day before stored Kraken's days up to two days ago; today's run reads them again.
    await run(exchanges().io, { today: YESTERDAY, exchanges: ['kraken'] });
    const before = readFileSync(file('kraken', 'ETH-USD'), 'utf8');
    const revised = await run(exchanges({ close: '2.5' }).io, { exchanges: ['kraken'] });
    expect(revised.out[0]).toBe(summary('kraken', 'EUR', count('kraken', 'EUR'), 2 * count('kraken', 'EUR')));
    expect(readFileSync(file('kraken', 'ETH-USD'), 'utf8')).toBe(`${before}${YESTERDAY},2.5\n`);
  });

  it('reads only the exchanges named, Bitstamp alone reading no Kraken pair', async () => {
    const { io, requests } = exchanges();
    const { clean, out, err } = await run(io, { exchanges: ['bitstamp'] });
    expect(err).toEqual([]);
    expect(out).toEqual([
      summary('bitstamp', 'EUR', count('bitstamp', 'EUR')),
      summary('bitstamp', 'USD', count('bitstamp', 'USD')),
    ]);
    expect(clean).toBe(true);
    expect(requests.filter(({ url }) => url.hostname !== 'www.bitstamp.net')).toEqual([]);
    expect(existsSync(join(store, 'closes', 'kraken'))).toBe(false);
  });

  it('runs the exchanges named in ORDER whatever order they are given in', async () => {
    const { io, requests } = exchanges();
    const { out } = await run(io, { exchanges: ['coinbase', 'kraken'] });
    expect(out).toEqual([
      summary('kraken', 'EUR', 3 * count('kraken', 'EUR')),
      summary('kraken', 'USD', 3 * count('kraken', 'USD')),
      'coinbase: off',
    ]);
    expect(requests.filter(({ url }) => url.hostname !== 'api.kraken.com')).toEqual([]);
  });

  it('writes nothing under --dry and says so on each count line', async () => {
    const { clean, out } = await run(exchanges().io, { dry: true });
    expect(out[2]).toBe(summary('kraken', 'EUR', 3 * count('kraken', 'EUR'), 0, 0, 0, ' (dry: nothing written)'));
    expect(out[1]).toBe(summary('bitstamp', 'USD', count('bitstamp', 'USD'), 0, 0, 0, ' (dry: nothing written)'));
    expect(clean).toBe(true);
    expect(existsSync(join(store, 'closes'))).toBe(false);
  });

  it('counts a failed pair, prints its refusal and still writes every other pair', async () => {
    const { clean, out, err } = await run(exchanges({ fail: 'XBTEUR' }).io);
    expect(err).toEqual(['refused: kraken XBTEUR http 500']);
    expect(out[2]).toBe(summary('kraken', 'EUR', 3 * (count('kraken', 'EUR') - 1), 0, 1));
    expect(out[3]).toBe(summary('kraken', 'USD', 3 * count('kraken', 'USD')));
    expect(clean).toBe(false);
    expect(existsSync(file('kraken', 'BTC-EUR'))).toBe(false);
    expect(existsSync(file('kraken', 'ETH-EUR'))).toBe(true);
  });

  it('prints a fixed line for a reader error outside the closed set, never its message', async () => {
    const thrower: Source = {
      exchange: 'kraken',
      closes: async (pair) => {
        if (pair === 'XBTUSD') throw new TypeError('close 61234.5 at https://api.kraken.com');
        if (pair === 'ETHUSD') throw new Error('refused: kraken ETHUSD 61234.5');
        return { rows: [], quiet: 0 };
      },
    };
    const { clean, out, err } = await run(exchanges().io, {}, { kraken: thrower, bitstamp: null, coinbase: null });
    expect(err).toEqual(['refused: kraken XBTUSD unexpected error', 'refused: kraken ETHUSD unexpected error']);
    expect(out[0]).toBe('bitstamp: off');
    expect(clean).toBe(false);
  });

  it('stops Kraken after 3 unreachable pairs, counting the rest as failed, with Bitstamp’s day kept', async () => {
    const { io, requests, elapsed } = exchanges({ stall: true });
    const { clean, out, err } = await run(io);
    const unread = symbols('kraken', 'EUR').slice(0, 3);
    expect(err).toEqual([
      ...unread.map((symbol) => `refused: kraken ${symbol} unreachable`),
      'kraken: stopped after 3 unreachable',
    ]);
    expect(out).toEqual([
      summary('bitstamp', 'EUR', count('bitstamp', 'EUR')),
      summary('bitstamp', 'USD', count('bitstamp', 'USD')),
      summary('kraken', 'EUR', 0, 0, count('kraken', 'EUR')),
      summary('kraken', 'USD', 0, 0, count('kraken', 'USD')),
      'coinbase: off',
    ]);
    expect(clean).toBe(false);
    expect(requests.filter(({ url }) => url.hostname === 'api.kraken.com')).toHaveLength(3);
    expect(readFileSync(file('bitstamp', 'ETH-EUR'), 'utf8')).toBe(`date,close\n${YESTERDAY},1.5\n`);
    expect(existsSync(join(store, 'closes', 'kraken'))).toBe(false);
    // Well inside Kraken's step timeout, with Bitstamp's pairs counted too, so the commit step runs in time.
    expect(STEP_TIMEOUT_MS).toBeGreaterThan(0);
    expect(elapsed()).toBeLessThan(STEP_TIMEOUT_MS / 2);
  });

  it.each([3, 4])(
    'never stops Bitstamp, whose day cannot be read again: after %i unreachable pairs it reads the rest',
    async (down) => {
      const { io, requests } = exchanges({ bitstampDown: down, stall: true });
      const { clean, out, err } = await run(io);
      const unreachable = symbols('bitstamp', 'EUR').slice(0, down);
      expect(err).toEqual([
        ...unreachable.map((symbol) => `refused: bitstamp ${symbol} unreachable`),
        ...symbols('kraken', 'EUR')
          .slice(0, 3)
          .map((symbol) => `refused: kraken ${symbol} unreachable`),
        'kraken: stopped after 3 unreachable',
      ]);
      expect(out.slice(0, 2)).toEqual([
        summary('bitstamp', 'EUR', count('bitstamp', 'EUR') - down, 0, down),
        summary('bitstamp', 'USD', count('bitstamp', 'USD')),
      ]);
      expect(clean).toBe(false);
      const bitstamp = requests.filter(({ url }) => url.hostname === 'www.bitstamp.net');
      expect(bitstamp).toHaveLength(count('bitstamp', 'EUR') + count('bitstamp', 'USD'));
      expect(requests.filter(({ url }) => url.hostname === 'api.kraken.com')).toHaveLength(3);
      const pairs = Object.entries(PAIRS).filter(([, venues]) => venues.bitstamp?.EUR !== undefined);
      expect(existsSync(file('bitstamp', `${pairs[down - 1]?.[0]}-EUR`))).toBe(false);
      expect(readFileSync(file('bitstamp', `${pairs[down]?.[0]}-EUR`), 'utf8')).toBe(`date,close\n${YESTERDAY},1.5\n`);
    },
  );

  it('counts only consecutive unreachable pairs: another answer resets the count', async () => {
    let calls = 0;
    const flaky: Source = {
      exchange: 'kraken',
      closes: async (pair) => {
        calls += 1;
        if (calls % 3 === 0) return { rows: [], quiet: 0 };
        throw new Error(`refused: kraken ${pair} unreachable`);
      },
    };
    const { clean, out, err } = await run(exchanges().io, {}, { kraken: flaky, bitstamp: null, coinbase: null });
    expect(calls).toBe(count('kraken', 'EUR') + count('kraken', 'USD'));
    expect(err).not.toContain('kraken: stopped after 3 unreachable');
    expect(out[1]).toMatch(/^kraken EUR: \d+ pairs, 0 added, 0 revised, \d+ failed, 0 quiet$/);
    expect(clean).toBe(false);
  });

  // A day without trades is no close (ADR-0036, Reading of 2026-12-01): neither a failure nor a refusal.
  it('counts a day without trades as quiet, never as failed, and writes every other pair', async () => {
    const quietBitstamp = symbols('bitstamp', 'EUR').slice(0, 4);
    const quietKraken = symbols('kraken', 'EUR').slice(0, 4);
    const { io, requests } = exchanges({ quiet: [...quietBitstamp, ...quietKraken] });
    const { clean, out, err } = await run(io);
    expect(err).toEqual([]);
    expect(out).toEqual([
      summary('bitstamp', 'EUR', count('bitstamp', 'EUR') - 4, 0, 0, 4),
      summary('bitstamp', 'USD', count('bitstamp', 'USD')),
      summary('kraken', 'EUR', 3 * (count('kraken', 'EUR') - 4), 0, 0, 3 * 4),
      summary('kraken', 'USD', 3 * count('kraken', 'USD')),
      'coinbase: off',
    ]);
    expect(clean).toBe(true);
    const all = (exchange: Exchange) => count(exchange, 'EUR') + count(exchange, 'USD');
    expect(requests).toHaveLength(all('bitstamp') + all('kraken'));
    for (const pair of pairs('bitstamp', 'EUR').slice(0, 4)) expect(existsSync(file('bitstamp', pair))).toBe(false);
    for (const pair of pairs('kraken', 'EUR').slice(0, 4)) expect(existsSync(file('kraken', pair))).toBe(false);
    expect(readFileSync(file('bitstamp', pairs('bitstamp', 'EUR')[4] ?? ''), 'utf8')).toBe(
      `date,close\n${YESTERDAY},1.5\n`,
    );
    expect(existsSync(file('kraken', pairs('kraken', 'EUR')[4] ?? ''))).toBe(true);
  });

  it('does not count a quiet pair toward the unreachable pairs that stop Kraken', async () => {
    let calls = 0;
    const sparse: Source = {
      exchange: 'kraken',
      closes: async (pair) => {
        calls += 1;
        if (calls % 3 === 0) return { rows: [], quiet: 1 };
        throw new Error(`refused: kraken ${pair} unreachable`);
      },
    };
    const { out, err } = await run(exchanges().io, {}, { kraken: sparse, bitstamp: null, coinbase: null });
    expect(calls).toBe(count('kraken', 'EUR') + count('kraken', 'USD'));
    expect(err).not.toContain('kraken: stopped after 3 unreachable');
    const quiet = Math.floor(count('kraken', 'EUR') / 3);
    expect(out[1]).toBe(summary('kraken', 'EUR', 0, 0, count('kraken', 'EUR') - quiet, quiet));
  });

  it.each([
    ['a week in the past', -7],
    ['yesterday, at 01:17 UTC', -1],
  ])('fails every Bitstamp pair, unread, when --today is %s, and Kraken still runs', async (_, offset) => {
    const { io, requests } = exchanges();
    const { clean, out, err } = await run(io, { today: addDays(TODAY, offset) });
    expect(err).toEqual(
      [...symbols('bitstamp', 'EUR'), ...symbols('bitstamp', 'USD')].map(
        (symbol) => `refused: bitstamp ${symbol} out of window`,
      ),
    );
    expect(out[0]).toBe(summary('bitstamp', 'EUR', 0, 0, count('bitstamp', 'EUR')));
    expect(out[1]).toBe(summary('bitstamp', 'USD', 0, 0, count('bitstamp', 'USD')));
    expect(clean).toBe(false);
    expect(requests.filter(({ url }) => url.hostname === 'www.bitstamp.net')).toHaveLength(0);
    expect(existsSync(join(store, 'closes', 'bitstamp'))).toBe(false);
  });

  it('reads the entry’s yesterday across midnight, and Kraken keeps only complete days of its window', async () => {
    const tomorrow = addDays(TODAY, 1);
    const first = exchanges({ start: `${TODAY}T23:59:30Z` });
    const { clean, out } = await run(first.io);
    expect(clean).toBe(true);
    const bitstamp = first.requests.filter(({ url }) => url.hostname === 'www.bitstamp.net');
    // The clock passes midnight among Bitstamp's requests and before Kraken's.
    expect(utcToday(new Date(bitstamp[0]?.at ?? 0))).toBe(TODAY);
    expect(utcToday(new Date(bitstamp.at(-1)?.at ?? 0))).toBe(tomorrow);
    for (const { url } of bitstamp) expect(url.searchParams.get('start')).toBe(String(dayStart(YESTERDAY)));
    expect(out[1]).toBe(summary('bitstamp', 'USD', count('bitstamp', 'USD')));
    expect(readFileSync(file('bitstamp', 'BTC-USD'), 'utf8')).toBe(`date,close\n${YESTERDAY},1.5\n`);
    // Kraken answers by the real clock: today's candle is complete but after the window, tomorrow's runs.
    const window = [-2, -1].map((offset) => `${addDays(TODAY, offset)},1.5\n`);
    expect(readFileSync(file('kraken', 'BTC-EUR'), 'utf8')).toBe(`date,close\n${window.join('')}`);
    // The next day's run adds the day the window left out: nothing complete is lost.
    const next = await run(exchanges({ start: `${tomorrow}T01:17:00Z` }).io, { today: tomorrow });
    expect(next.out[2]).toBe(summary('kraken', 'EUR', count('kraken', 'EUR')));
    expect(readFileSync(file('kraken', 'BTC-EUR'), 'utf8')).toBe(`date,close\n${window.join('')}${TODAY},1.5\n`);
    expect(readFileSync(file('bitstamp', 'BTC-USD'), 'utf8')).toBe(`date,close\n${YESTERDAY},1.5\n${TODAY},1.5\n`);
  });

  // A store refusal fails its pair only: Bitstamp's later pairs, whose day cannot be read again, and
  // every Kraken pair are still read and written.
  it.each([
    [
      'a malformed store file',
      (pair: string) => writeFileSync(file('bitstamp', pair), '<<<<<<< HEAD\ndate,close\n'),
      (pair: string) => `refused: closes/bitstamp/${pair}.csv is malformed`,
      0,
    ],
    [
      'a store file that cannot be written',
      // The temporary file's path is a folder with a file in it, on Windows and Linux alike.
      (pair: string) => mkdirSync(join(`${file('bitstamp', pair)}.tmp`, 'held'), { recursive: true }),
      (pair: string) => new RegExp(`^refused: closes/bitstamp/${pair}\\.csv cannot be written \\([A-Z]`),
      1,
    ],
  ])('fails only the pair of %s and reads every later pair of both exchanges', async (_, spoil, refusal, read) => {
    const pair = pairs('bitstamp', 'EUR')[3] ?? '';
    mkdirSync(join(store, 'closes', 'bitstamp'), { recursive: true });
    spoil(pair);
    const { io, requests } = exchanges();
    const { clean, out, err } = await run(io);
    expect(err).toHaveLength(1);
    expect(err[0]).toMatch(refusal(pair));
    expect(out).toEqual([
      summary('bitstamp', 'EUR', count('bitstamp', 'EUR') - 1, 0, 1),
      summary('bitstamp', 'USD', count('bitstamp', 'USD')),
      summary('kraken', 'EUR', 3 * count('kraken', 'EUR')),
      summary('kraken', 'USD', 3 * count('kraken', 'USD')),
      'coinbase: off',
    ]);
    expect(clean).toBe(false);
    const reads = (host: string) => requests.filter(({ url }) => url.hostname === host).length;
    expect(reads('www.bitstamp.net')).toBe(count('bitstamp', 'EUR') + count('bitstamp', 'USD') - 1 + read);
    expect(reads('api.kraken.com')).toBe(count('kraken', 'EUR') + count('kraken', 'USD'));
    const later = [...pairs('bitstamp', 'EUR').slice(4), ...pairs('bitstamp', 'USD')];
    for (const kept of later)
      expect(readFileSync(file('bitstamp', kept), 'utf8')).toBe(`date,close\n${YESTERDAY},1.5\n`);
    expect(existsSync(file('kraken', 'BTC-EUR'))).toBe(true);
  });
});

// The day guard and the marks (daily.md, Where it runs): each exchange is read at most once a UTC day per pair.
describe('the day guard', { timeout: 45_000 }, () => {
  const seed = (exchange: Exchange, date: CalendarDate) => {
    mkdirSync(join(store, 'closes', exchange), { recursive: true });
    writeFileSync(file(exchange, 'BTC-EUR'), `date,close\n${date},1\n`);
  };
  const guarded = (exchange: Exchange) => `${exchange}: ${YESTERDAY} already read`;
  let marks: string;
  beforeEach(() => {
    marks = mkdtempSync(join(tmpdir(), 'daily-marks-'));
  });
  afterEach(() => rmSync(marks, { recursive: true, force: true }));

  it('sends no request on a second run of the day, printing the guard line for each exchange', async () => {
    await run(exchanges().io);
    const { io, requests } = exchanges({ start: `${TODAY}T09:00:00Z` });
    const { clean, out, err } = await run(io);
    expect(requests).toEqual([]);
    expect(out).toEqual([guarded('bitstamp'), guarded('kraken'), 'coinbase: off']);
    expect(err).toEqual([]);
    expect(clean).toBe(true);
  });

  it('skips Bitstamp once Kraken, whose step runs after it, holds yesterday, and Kraken only by its own', async () => {
    seed('kraken', YESTERDAY);
    const first = exchanges();
    expect((await run(first.io, { exchanges: ['bitstamp'] })).out).toEqual([guarded('bitstamp')]);
    expect(first.requests).toEqual([]);
    rmSync(join(store, 'closes'), { recursive: true });
    seed('bitstamp', YESTERDAY);
    const second = exchanges();
    const { out } = await run(second.io, { exchanges: ['kraken'] });
    expect(out[0]).toBe(summary('kraken', 'EUR', 3 * count('kraken', 'EUR')));
    expect(second.requests).toHaveLength(count('kraken', 'EUR') + count('kraken', 'USD'));
  });

  // A malformed file holds no day the guard can see; its own pair is refused unread, the others are read.
  it.each([
    ['an empty store', () => undefined, 0],
    ['a store whose newest close is two days old', () => seed('kraken', addDays(TODAY, -2)), 0],
    ['a store with a malformed file', () => seed('kraken', 'yesterday' as CalendarDate), 1],
  ])('reads %s', async (_, prepare, unread) => {
    prepare();
    const { io, requests } = exchanges();
    const { out } = await run(io);
    expect(out[0]).toBe(summary('bitstamp', 'EUR', count('bitstamp', 'EUR')));
    const pairs = (['bitstamp', 'kraken'] as const).map((name) => count(name, 'EUR') + count(name, 'USD'));
    expect(requests).toHaveLength((pairs[0] ?? 0) + (pairs[1] ?? 0) - unread);
  });

  it('holds both windows to the pinned --today when the steps cross midnight', async () => {
    const before = exchanges({ start: `${TODAY}T23:59:30Z` });
    await run(before.io, { exchanges: ['bitstamp'] });
    for (const { url } of before.requests) expect(url.searchParams.get('start')).toBe(String(dayStart(YESTERDAY)));
    // Kraken's step starts after midnight with the same --today: its window still ends the pinned day's yesterday.
    const after = exchanges({ start: `${addDays(TODAY, 1)}T00:03:00Z` });
    const { out } = await run(after.io, { exchanges: ['kraken'] });
    expect(out[0]).toBe(summary('kraken', 'EUR', 2 * count('kraken', 'EUR')));
    const days = [-2, -1].map((offset) => `${addDays(TODAY, offset)},1.5\n`);
    expect(readFileSync(file('kraken', 'BTC-EUR'), 'utf8')).toBe(`date,close\n${days.join('')}`);
  });

  it('marks an exchange read once it answered, so a rerun on a store the push never reached sends nothing', async () => {
    const first = await run(exchanges().io, { marks });
    expect(first.clean).toBe(true);
    expect(readdirSync(marks).sort()).toEqual([`bitstamp-${YESTERDAY}`, `kraken-${YESTERDAY}`]);
    // The rerun checks out the store as it was: the first run's closes never reached it.
    rmSync(join(store, 'closes'), { recursive: true });
    const { io, requests } = exchanges();
    const { out } = await run(io, { marks });
    expect(requests).toEqual([]);
    expect(out).toEqual([guarded('bitstamp'), guarded('kraken'), 'coinbase: off']);
  });

  it('marks nothing for an exchange that never answered, so the next run reads it', async () => {
    const pairs = count('bitstamp', 'EUR') + count('bitstamp', 'USD');
    await run(exchanges({ bitstampDown: pairs }).io, { exchanges: ['bitstamp'], marks });
    expect(readdirSync(marks)).toEqual([]);
    const { io, requests } = exchanges();
    await run(io, { exchanges: ['bitstamp'], marks });
    expect(requests).toHaveLength(pairs);
  });

  // The delivered answers (daily.md, The day guard; counsel's ruling on C2, #672): a read, or a 200 body the reader
  // refuses as malformed, which may hold the closes, marks the day; an answer that carries no candle leaves it open.
  const HOST = { bitstamp: 'www.bitstamp.net', kraken: 'api.kraken.com' } as const;
  const listed = (exchange: 'bitstamp' | 'kraken') => count(exchange, 'EUR') + count(exchange, 'USD');
  // The exchange alone, twice with the marks: every request of the first run gets `answer`, the second run's are read.
  async function twice(exchange: 'bitstamp' | 'kraken', answer: () => Response) {
    const first = exchanges({ answer: (url) => (url.hostname === HOST[exchange] ? answer() : undefined) });
    await run(first.io, { exchanges: [exchange], marks });
    const marked = readdirSync(marks);
    const second = exchanges();
    await run(second.io, { exchanges: [exchange], marks });
    return { marked, again: second.requests.length };
  }

  it.each([
    ['bitstamp', 'http 500', () => new Response('', { status: 500 })],
    ['kraken', 'http 500', () => new Response('', { status: 500 })],
    ['bitstamp', 'a rate limit', () => new Response('', { status: 429 })],
    ['kraken', 'its error array', () => Response.json({ error: ['EQuery:Unknown asset pair'] })],
    ['bitstamp', 'its error object', () => Response.json({ code: 'API0005', errors: [] })],
  ] as const)(
    'marks no %s day whose every pair answers %s, so a second run reads it again',
    async (exchange, _, answer) => {
      const { marked, again } = await twice(exchange, answer);
      expect(marked).toEqual([]);
      expect(again).toBe(listed(exchange));
    },
  );

  it.each([
    ['bitstamp', 'a 200 body in a changed shape', () => Response.json({ changed: { ohlc: [] } })],
    ['kraken', 'a 200 body in a changed shape', () => Response.json({ changed: [] })],
    ['bitstamp', 'a 200 body that is not JSON', () => new Response('<html>', { status: 200 })],
  ] as const)(
    'marks the %s day whose every pair answers %s, so a second run sends nothing',
    async (exchange, _, answer) => {
      const { marked, again } = await twice(exchange, answer);
      expect(marked).toEqual([`${exchange}-${YESTERDAY}`]);
      expect(again).toBe(0);
    },
  );

  it('marks once when one malformed pair comes before good ones', async () => {
    const [symbol] = symbols('bitstamp', 'EUR');
    const malformed = (url: URL) => (url.pathname.includes(`/${symbol}/`) ? Response.json({ changed: [] }) : undefined);
    const { io, requests } = exchanges({ answer: malformed });
    await run(io, { exchanges: ['bitstamp'], marks });
    expect(readdirSync(marks)).toEqual([`bitstamp-${YESTERDAY}`]);
    expect(requests).toHaveLength(listed('bitstamp'));
    // With the marks folder unwritable and the store emptied, the try at the malformed pair is the only mark line.
    rmSync(join(store, 'closes'), { recursive: true });
    const blocked = join(marks, 'file');
    writeFileSync(blocked, '');
    const { err } = await run(exchanges({ answer: malformed }).io, {
      exchanges: ['bitstamp'],
      marks: join(blocked, 'm'),
    });
    expect(err).toEqual([`refused: bitstamp ${symbol} malformed`, 'bitstamp: mark not written']);
  });

  // The day is the exchange's, not the pair's (ADR-0036, Reading of 2026-12-03): once one Bitstamp pair delivered,
  // the pairs that failed after it have no Bitstamp close that day.
  const [first] = symbols('bitstamp', 'EUR');
  const firstOnly = (url: URL) =>
    url.hostname === HOST.bitstamp && !url.pathname.includes(`/${first}/`)
      ? new Response('', { status: 500 })
      : undefined;

  it('marks the Bitstamp day once its first pair delivered and the rest answered http 500, so a rerun sends nothing', async () => {
    const { clean, out, err } = await run(exchanges({ answer: firstOnly }).io, { exchanges: ['bitstamp'], marks });
    expect(readdirSync(marks)).toEqual([`bitstamp-${YESTERDAY}`]);
    expect(out).toEqual([
      summary('bitstamp', 'EUR', 1, 0, count('bitstamp', 'EUR') - 1),
      summary('bitstamp', 'USD', 0, 0, count('bitstamp', 'USD')),
    ]);
    expect(err).toHaveLength(listed('bitstamp') - 1);
    expect(clean).toBe(false);
    const { io, requests } = exchanges();
    expect((await run(io, { exchanges: ['bitstamp'], marks })).out).toEqual([guarded('bitstamp')]);
    expect(requests).toEqual([]);
  });

  it('reads the Bitstamp day once by the store alone, with no mark, when its first pair’s close is kept', async () => {
    await run(exchanges({ answer: firstOnly }).io, { exchanges: ['bitstamp'] });
    expect(readFileSync(file('bitstamp', pairs('bitstamp', 'EUR')[0] ?? ''), 'utf8')).toBe(
      `date,close\n${YESTERDAY},1.5\n`,
    );
    const { io, requests } = exchanges();
    expect((await run(io, { exchanges: ['bitstamp'] })).out).toEqual([guarded('bitstamp')]);
    expect(requests).toEqual([]);
    expect(readdirSync(marks)).toEqual([]);
  });

  it('reads every pair when the mark cannot be written, and fails the run with one line', async () => {
    const blocked = join(marks, 'file');
    writeFileSync(blocked, '');
    const { io, requests } = exchanges();
    const { clean, err } = await run(io, { exchanges: ['bitstamp'], marks: join(blocked, 'marks') });
    expect(err).toEqual(['bitstamp: mark not written']);
    expect(requests).toHaveLength(count('bitstamp', 'EUR') + count('bitstamp', 'USD'));
    expect(clean).toBe(false);
  });

  it('sends Kraken one request per pair of pairs.json, one a second: its window never pages', async () => {
    const { io, requests } = exchanges();
    await run(io, { exchanges: ['kraken'] });
    const listed = Object.values(PAIRS).flatMap((venues) => Object.values(venues.kraken ?? {}));
    expect(requests).toHaveLength(listed.length);
    expect(new Set(requests.map(({ url }) => url.searchParams.get('pair'))).size).toBe(listed.length);
    for (const [index, { at }] of requests.entries())
      if (index > 0) expect(at - (requests[index - 1]?.at ?? 0)).toBe(1000);
  });
});

describe('line', () => {
  it('passes the store’s closed refusals and replaces anything else with one fixed line', () => {
    expect(line(new Error('refused: closes/bitstamp/BTC-USD.csv cannot be written (ENOSPC)'))).toBe(
      'refused: closes/bitstamp/BTC-USD.csv cannot be written (ENOSPC)',
    );
    expect(line(new Error('refused: closes/kraken/BTC-EUR.csv is 61234.5'))).toBe('daily refused: unexpected error');
    expect(line(new SyntaxError('Unexpected token 6 in JSON at 61234.5'))).toBe('daily refused: unexpected error');
    expect(line('61234.5')).toBe('daily refused: unexpected error');
  });
});

// The entry as the job runs it: each refusal comes before any request.
const daily = (...args: string[]) =>
  spawnSync(process.execPath, ['--import', './tools/data/hooks.ts', 'tools/data/daily.ts', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 20_000,
  });

describe('parseOptions', () => {
  const now = new Date(`${TODAY}T01:17:00Z`);

  it('runs every exchange without --exchange, and the ones named, in ORDER and once, with it', () => {
    expect(parseOptions(['--store', '.'], now)).toEqual({
      store: '.',
      dry: false,
      today: TODAY,
      exchanges: ['bitstamp', 'kraken', 'coinbase'],
    });
    const named = ['--exchange', 'coinbase', '--exchange', 'kraken', '--exchange', 'bitstamp', '--exchange', 'kraken'];
    expect(parseOptions(['--store', '.', ...named], now).exchanges).toEqual(['bitstamp', 'kraken', 'coinbase']);
    expect(parseOptions(['--exchange', 'kraken', '--store', '.', '--exchange', 'coinbase'], now).exchanges).toEqual([
      'kraken',
      'coinbase',
    ]);
  });

  it('takes the marks folder from --marks, and keeps none without it', () => {
    expect(parseOptions(['--store', '.', '--marks', '../marks'], now).marks).toBe('../marks');
    expect(parseOptions(['--store', '.'], now)).not.toHaveProperty('marks');
  });

  it.each([
    ['an unknown exchange', ['--exchange', 'binance']],
    ['an exchange in another case', ['--exchange', 'Kraken']],
    ['an empty exchange', ['--exchange', '']],
    ['an --exchange without a name', ['--exchange']],
  ])('refuses %s as usage', (_, args) => {
    expect(() => parseOptions(['--store', '.', ...args], now)).toThrow('usage');
  });
});

describe('the entry', () => {
  it.each([
    ['no arguments', []],
    ['no --store', ['--dry']],
    ['an unknown exchange', ['--store', '.', '--exchange', 'binance']],
    ['an unknown flag', ['--store', '.', '--since', '2026-01-01']],
    ['a positional', ['--store', '.', 'extra']],
    ['a --today that is not a date', ['--store', '.', '--today', '2026-02-30']],
  ])('refuses %s with the usage line', { timeout: 30_000 }, (_, args) => {
    const result = daily(...args);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe('daily refused: usage\n');
    expect(result.status).toBe(1);
  });

  it('refuses a store inside this repository', { timeout: 30_000 }, () => {
    const result = daily('--store', join(root, 'node_modules', '.daily-store'), '--dry');
    expect(result.stderr).toBe('daily refused: --store is inside this repository\n');
    expect(result.status).toBe(1);
  });

  it('refuses a store that is not a folder', { timeout: 30_000 }, () => {
    const path = join(store, 'file');
    writeFileSync(path, '');
    const result = daily('--store', path, '--dry', '--today', TODAY);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe('daily refused: --store is not a folder\n');
    expect(result.status).toBe(1);
  });
});
