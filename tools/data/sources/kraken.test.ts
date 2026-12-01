import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { pace, RateLimited, REQUEST_TIMEOUT_MS } from '../pace.ts';
import type { SourceIo } from './index.ts';
import { kraken } from './kraken.ts';

// Synthetic closes only (ADR-0036, Reading of 2026-11-27): no exchange's figure enters this file.
const NOW = new Date(Date.UTC(2026, 10, 27, 0, 30, 0));
const day = (date: string) => date as CalendarDate;
const seconds = (date: string) => Date.parse(`${date}T00:00:00Z`) / 1000;
const candle = (date: string, close: unknown) => [seconds(date), '1', '1', '1', close, '1', '1', 3];
const body = (candles: unknown[]) => ({ error: [], result: { XXBTZEUR: candles, last: seconds('2026-11-27') } });

function io(answer: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const value: SourceIo = {
    now: () => NOW,
    sleep: async () => undefined,
    timeout: () => new AbortController().signal,
    fetch: async (input, init) => {
      calls.push({ url: String(input), init });
      return answer();
    },
  };
  return { io: value, calls };
}

// A clock that moves only when a sleep or a slow answer ends. Its timeouts fire on that clock, each
// recording when it was made, and its fetch honours the signal it is sent, as the platform's does.
function clockIo(answers: (() => Response)[], answerMs: number) {
  let time = NOW.getTime();
  const timers: { at: number; controller: AbortController }[] = [];
  const made: { at: number; ms: number; signal: AbortSignal }[] = [];
  const requests: { at: number; signal: AbortSignal | null | undefined }[] = [];
  const advance = (to: number) => {
    time = Math.max(time, to);
    for (const timer of timers) {
      if (timer.at <= time && !timer.controller.signal.aborted) {
        timer.controller.abort(new DOMException('The operation timed out.', 'TimeoutError'));
      }
    }
  };
  const value: SourceIo = {
    now: () => new Date(time),
    sleep: async (ms) => {
      const wake = time + ms;
      await Promise.resolve();
      advance(wake);
    },
    timeout: (ms) => {
      const controller = new AbortController();
      timers.push({ at: time + ms, controller });
      made.push({ at: time, ms, signal: controller.signal });
      return controller.signal;
    },
    fetch: async (_input, init) => {
      const signal = init?.signal;
      requests.push({ at: time, signal });
      advance(time + answerMs);
      if (signal?.aborted) throw signal.reason;
      return (answers.shift() ?? (() => Response.json(body([candle('2026-11-25', '2'), candle('2026-11-27', '1')]))))();
    },
  };
  return { io: value, made, requests };
}

// Each request went out with its own timeout, made when that request was sent.
function expectFreshTimeouts(fake: ReturnType<typeof clockIo>) {
  expect(fake.made).toHaveLength(fake.requests.length);
  for (const [i, request] of fake.requests.entries()) {
    expect(request.signal).toBe(fake.made[i]?.signal);
    expect(fake.made[i]?.at).toBe(request.at);
    expect(fake.made[i]?.ms).toBe(REQUEST_TIMEOUT_MS);
  }
}

const read = (answer: () => Response | Promise<Response>, from = '2026-11-20', to = '2026-11-27') => {
  if (kraken === null) throw new Error('the Kraken reader is not built');
  return kraken.closes('XBTEUR', day(from), day(to), io(answer).io);
};
// The rows of a read, for the cases that are about the closes kept.
const rowsOf = (answer: () => Response | Promise<Response>, from = '2026-11-20', to = '2026-11-27') =>
  read(answer, from, to).then((closes) => closes.rows);
// A candle without trades in Kraken's layout: time, open, high, low, close, vwap, volume, count (docs.kraken.com,
// Get OHLC Data), its close the last one repeated.
const quiet = (date: string, close: string) => [seconds(date), close, close, close, close, '0', '0.00000000', 0];

describe("Kraken's reader", () => {
  it('asks for daily candles of the pair since the first day, with no header of its own', async () => {
    const fake = io(() => Response.json(body([candle('2026-11-27', '9')])));
    await kraken?.closes('XBTEUR', day('2026-11-20'), day('2026-11-26'), fake.io);
    expect(fake.calls).toHaveLength(1);
    const url = new URL(fake.calls[0]?.url ?? '');
    expect(`${url.origin}${url.pathname}`).toBe('https://api.kraken.com/0/public/OHLC');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      pair: 'XBTEUR',
      interval: '1440',
      since: String(seconds('2026-11-20') - 1),
    });
    expect(fake.calls[0]?.init?.headers).toBeUndefined();
  });

  it('drops the running candle, the last one, even when it is dated before today', async () => {
    const rows = await rowsOf(() =>
      Response.json(body([candle('2026-11-24', '1.5'), candle('2026-11-25', '2.5'), candle('2026-11-26', '3.5')])),
    );
    expect(rows).toEqual([
      { date: '2026-11-24', close: '1.5' },
      { date: '2026-11-25', close: '2.5' },
    ]);
  });

  it('keeps only complete days from `from` to `to`, none dated today or later', async () => {
    const candles = ['2026-11-19', '2026-11-20', '2026-11-21', '2026-11-27', '2026-11-28', '2026-11-29'];
    const rows = await rowsOf(() => Response.json(body(candles.map((date) => candle(date, '4')))), '2026-11-20');
    expect(rows.map((row) => row.date)).toEqual(['2026-11-20', '2026-11-21']);
    const narrow = await rowsOf(
      () => Response.json(body(candles.map((date) => candle(date, '4')))),
      '2026-11-19',
      '2026-11-20',
    );
    expect(narrow.map((row) => row.date)).toEqual(['2026-11-19', '2026-11-20']);
  });

  it("maps each candle's UTC epoch seconds to its UTC day", async () => {
    const rows = await rowsOf(
      () => Response.json(body([[1_764_288_000, '1', '1', '1', '7', '1', '1', 1], candle('2026-11-27', '1')])),
      '2025-01-01',
    );
    expect(rows).toEqual([{ date: '2025-11-28', close: '7' }]);
  });

  it('keeps closes as exact decimal strings and converts exponent notation exactly', async () => {
    const closes = ['12345.678900000000000123', '1.5e-7', '12E3', '0.05e1'];
    const dates = ['2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24'];
    const rows = await rowsOf(() =>
      Response.json(body([...dates.map((date, i) => candle(date, closes[i])), candle('2026-11-27', '1')])),
    );
    expect(rows.map((row) => row.close)).toEqual(['12345.678900000000000123', '0.00000015', '12000', '0.5']);
  });

  // A day without trades is no close: Kraken's bulk files have no candle for it, so neither does the store.
  it('leaves out a candle with no trades and counts each such day of the window as quiet', async () => {
    const candles = [
      quiet('2026-11-19', '2'),
      candle('2026-11-20', '2'),
      quiet('2026-11-21', '2'),
      quiet('2026-11-22', '2'),
      candle('2026-11-23', '3'),
      candle('2026-11-27', '1'),
    ];
    expect(await read(() => Response.json(body(candles)))).toEqual({
      rows: [
        { date: '2026-11-20', close: '2' },
        { date: '2026-11-23', close: '3' },
      ],
      quiet: 2,
    });
  });

  it('keeps a candle with one trade, and leaves out a quiet running candle without counting it', async () => {
    const one = [seconds('2026-11-24'), '5', '5', '5', '5', '5', '0.00000001', 1];
    expect(await read(() => Response.json(body([one, quiet('2026-11-27', '5')])))).toEqual({
      rows: [{ date: '2026-11-24', close: '5' }],
      quiet: 0,
    });
  });

  it.each([
    ['a float count', 1.5],
    ['a negative count', -1],
    ['a count as a string', '3'],
    ['a missing count', undefined],
  ])('refuses %s without naming it', async (_, count) => {
    const bad = [seconds('2026-11-25'), '1', '1', '1', '2', '1', '1', count];
    const answer = () => Response.json(body([bad, candle('2026-11-27', '1')]));
    await expect(read(answer)).rejects.toThrow(/^refused: kraken XBTEUR malformed$/);
  });

  it.each([
    ['a float', 1.5],
    ['a malformed exponent', '1.5e'],
    ['a zero', '0'],
    ['a negative', '-2'],
    ['a missing close', undefined],
  ])('refuses %s close without naming it', async (_, close) => {
    const answer = () => Response.json(body([candle('2026-11-25', close), candle('2026-11-27', '1')]));
    await expect(read(answer)).rejects.toThrow(/^refused: kraken XBTEUR malformed$/);
  });

  it('refuses a candle that does not start a UTC day, or two of one day', async () => {
    const offDay = [seconds('2026-11-25') + 3600, '1', '1', '1', '2', '1', '1', 1];
    await expect(read(() => Response.json(body([offDay, candle('2026-11-27', '1')])))).rejects.toThrow(
      /^refused: kraken XBTEUR malformed$/,
    );
    const twice = [candle('2026-11-25', '2'), candle('2026-11-25', '3'), candle('2026-11-27', '1')];
    await expect(read(() => Response.json(body(twice)))).rejects.toThrow(/^refused: kraken XBTEUR malformed$/);
  });

  it("refuses an answer with a non-empty `error` array, naming the status and not Kraken's words", async () => {
    const failure = await read(() => Response.json({ error: ['EQuery:Unknown asset pair'] })).catch((e: unknown) => e);
    expect((failure as Error).message).toBe('refused: kraken XBTEUR error');
    expect((failure as Error).cause).toBeUndefined();
  });

  it.each([
    ['a body that is not JSON', () => new Response('{"error":[],"result":{"secret 42.1', { status: 200 })],
    ['a body of another shape', () => Response.json({ result: { XXBTZEUR: 'secret 42.1' } })],
    ['two series', () => Response.json({ error: [], result: { A: [], B: [], last: 1 } })],
    ['a candle that is not an array', () => Response.json(body(['secret 42.1', candle('2026-11-27', '1')]))],
  ])('refuses %s as malformed, quoting none of it', async (_, answer) => {
    const failure = await read(answer).catch((e: unknown) => e);
    expect((failure as Error).message).toBe('refused: kraken XBTEUR malformed');
    expect((failure as Error).cause).toBeUndefined();
  });

  it('names the HTTP status, a limit, or an unreachable exchange, and nothing else', async () => {
    await expect(read(() => new Response('secret 42.1', { status: 503 }))).rejects.toThrow(
      /^refused: kraken XBTEUR http 503$/,
    );
    await expect(read(() => new Response('', { status: 429 }))).rejects.toThrow(
      /^refused: kraken XBTEUR rate limited$/,
    );
    await expect(read(() => Promise.reject(new RateLimited()))).rejects.toThrow(
      /^refused: kraken XBTEUR rate limited$/,
    );
    await expect(read(() => Promise.reject(new TypeError('fetch failed: https://x 42.1')))).rejects.toThrow(
      /^refused: kraken XBTEUR unreachable$/,
    );
  });

  it('reads every pair of a run whose queue outlasts the request timeout', async () => {
    const fake = clockIo([], 0);
    const paced = pace(1000, fake.io);
    const reads = Array.from({ length: 40 }, () =>
      kraken?.closes('XBTEUR', day('2026-11-20'), day('2026-11-26'), paced),
    );
    const results = await Promise.allSettled(reads);
    expect(results.filter((result) => result.status === 'rejected')).toEqual([]);
    expect((fake.requests.at(-1)?.at ?? 0) - (fake.requests[0]?.at ?? 0)).toBeGreaterThan(REQUEST_TIMEOUT_MS);
    expectFreshTimeouts(fake);
  });

  it('reads a pair limited three times and then answered, each answer slow', async () => {
    const tooMany = () => new Response('', { status: 429 });
    const fake = clockIo([tooMany, tooMany, tooMany], 5000);
    const closes = await kraken?.closes('XBTEUR', day('2026-11-20'), day('2026-11-26'), pace(1000, fake.io));
    expect(closes).toEqual({ rows: [{ date: '2026-11-25', close: '2' }], quiet: 0 });
    expect(fake.requests).toHaveLength(4);
    // The read as a whole outlasts one request's timeout: 4 answers of 5 s and 14 s of back-off.
    expect(fake.io.now().getTime() - NOW.getTime()).toBe(34_000);
    expectFreshTimeouts(fake);
  });

  it('refuses as unreachable a request that outlasts the timeout', async () => {
    const fake = clockIo([], REQUEST_TIMEOUT_MS + 1000);
    await expect(kraken?.closes('XBTEUR', day('2026-11-20'), day('2026-11-26'), pace(1000, fake.io))).rejects.toThrow(
      /^refused: kraken XBTEUR unreachable$/,
    );
    expect(fake.requests).toHaveLength(1);
    expectFreshTimeouts(fake);
  });

  it('refuses a symbol outside the listing shape before any request', async () => {
    const fake = io(() => Response.json(body([])));
    await expect(kraken?.closes('XBT/EUR?x=1', day('2026-11-20'), day('2026-11-26'), fake.io)).rejects.toThrow(
      /^refused: kraken unknown pair$/,
    );
    expect(fake.calls).toHaveLength(0);
  });
});
