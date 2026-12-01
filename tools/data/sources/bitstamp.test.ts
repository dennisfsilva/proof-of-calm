import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { RateLimited } from '../pace.ts';
import { bitstamp } from './bitstamp.ts';
import type { SourceIo } from './index.ts';

// Synthetic closes only (ADR-0036, Reading of 2026-11-27): no exchange's figure enters this file.
// Five minutes past midnight: inside the allowance, so the day before yesterday is a window too.
const NOW = new Date(Date.UTC(2026, 10, 27, 0, 5, 0));
const at = (time: string) => new Date(`2026-11-27T${time}Z`);
const day = (date: string) => date as CalendarDate;
const seconds = (date: string) => Date.parse(`${date}T00:00:00Z`) / 1000;
const candle = (date: string, close: unknown) => ({
  timestamp: String(seconds(date)),
  open: '1',
  high: '1',
  low: '1',
  close,
  volume: '1',
});
const body = (candles: unknown[]) => ({ data: { pair: 'BTC/EUR', ohlc: candles } });

function io(answer: () => Response | Promise<Response>, now = NOW) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const value: SourceIo = {
    now: () => now,
    sleep: async () => undefined,
    timeout: () => new AbortController().signal,
    fetch: async (input, init) => {
      calls.push({ url: String(input), init });
      return answer();
    },
  };
  return { io: value, calls };
}

const read = (answer: () => Response | Promise<Response>, from = '2026-11-26', to = from) => {
  if (bitstamp === null) throw new Error('the Bitstamp reader is not built');
  return bitstamp.closes('btceur', day(from), day(to), io(answer).io);
};
// The rows of a read, for the cases that are about the closes kept.
const rowsOf = (answer: () => Response | Promise<Response>, from = '2026-11-26', to = from) =>
  read(answer, from, to).then((closes) => closes.rows);

describe("Bitstamp's reader", () => {
  it("asks for the window's daily candle only, without the open one and with no header of its own", async () => {
    const fake = io(() => Response.json(body([candle('2026-11-26', '2')])));
    const closes = await bitstamp?.closes('btceur', day('2026-11-26'), day('2026-11-26'), fake.io);
    expect(closes).toEqual({ rows: [{ date: '2026-11-26', close: '2' }], quiet: 0 });
    expect(fake.calls).toHaveLength(1);
    const url = new URL(fake.calls[0]?.url ?? '');
    expect(`${url.origin}${url.pathname}`).toBe('https://www.bitstamp.net/api/v2/ohlc/btceur/');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      step: '86400',
      limit: '1',
      start: String(seconds('2026-11-26')),
      exclude_current_candle: 'true',
    });
    expect(fake.calls[0]?.init?.headers).toBeUndefined();
  });

  it.each(['00:00:00.000', '00:07:59.999'])(
    'reads the day before yesterday at %s UTC, for a daily step that passed midnight after it started',
    async (time) => {
      const fake = io(() => Response.json(body([candle('2026-11-25', '2')])), at(time));
      expect((await bitstamp?.closes('btceur', day('2026-11-25'), day('2026-11-25'), fake.io))?.rows).toEqual([
        { date: '2026-11-25', close: '2' },
      ]);
      expect(new URL(fake.calls[0]?.url ?? '').searchParams.get('start')).toBe(String(seconds('2026-11-25')));
    },
  );

  it.each(['00:08:00.000', '12:00:00.000', '23:59:59.999'])(
    'refuses the day before yesterday at %s UTC, past the daily step’s timeout, before any request',
    async (time) => {
      const fake = io(() => Response.json(body([candle('2026-11-25', '2')])), at(time));
      await expect(bitstamp?.closes('btceur', day('2026-11-25'), day('2026-11-25'), fake.io)).rejects.toThrow(
        /^refused: bitstamp btceur out of window$/,
      );
      expect(fake.calls).toHaveLength(0);
    },
  );

  it.each(['00:00:00.000', '00:07:59.999', '00:08:00.000', '12:00:00.000', '23:59:59.999'])(
    'reads yesterday at %s UTC',
    async (time) => {
      const fake = io(() => Response.json(body([candle('2026-11-26', '2')])), at(time));
      expect((await bitstamp?.closes('btceur', day('2026-11-26'), day('2026-11-26'), fake.io))?.rows).toEqual([
        { date: '2026-11-26', close: '2' },
      ]);
    },
  );

  it.each([
    ['a window of two days', '2026-11-25', '2026-11-26'],
    ['a window of 720 days', '2024-12-07', '2026-11-26'],
    ['a day three days back: there is no catch-up', '2026-11-24', '2026-11-24'],
    ['a week back, as a past --today asks', '2026-11-19', '2026-11-19'],
    ['today, whose candle is still open', '2026-11-27', '2026-11-27'],
    ['a day after today', '2026-11-28', '2026-11-28'],
    ['a window that ends before it starts', '2026-11-26', '2026-11-25'],
  ])('refuses %s before any request, as a failure', async (_, from, to) => {
    const fake = io(() => Response.json(body([candle(from, '2')])));
    await expect(bitstamp?.closes('btceur', day(from), day(to), fake.io)).rejects.toThrow(
      /^refused: bitstamp btceur out of window$/,
    );
    expect(fake.calls).toHaveLength(0);
  });

  it("drops a candle dated other than the window's day", async () => {
    const candles = [candle('2026-11-25', '1'), candle('2026-11-26', '2'), candle('2026-11-27', '3')];
    expect(await rowsOf(() => Response.json(body(candles)))).toEqual([{ date: '2026-11-26', close: '2' }]);
    expect(await rowsOf(() => Response.json(body([candle('2026-11-27', '3')])))).toEqual([]);
    expect(await rowsOf(() => Response.json(body([candle('2026-11-26', '2')])), '2026-11-25')).toEqual([]);
    expect(await rowsOf(() => Response.json(body([])))).toEqual([]);
  });

  // A day without trades: Bitstamp repeats the last close with volume zero, which is no close of that day.
  it.each(['0', '0.00000000'])(
    'leaves out a candle of volume %s, its close repeated, and counts the day as quiet',
    async (volume) => {
      const quiet = { ...candle('2026-11-26', '2'), open: '2', high: '2', low: '2', volume };
      expect(await read(() => Response.json(body([quiet])))).toEqual({ rows: [], quiet: 1 });
    },
  );

  it('keeps a traded candle, however small its volume, and counts no quiet day', async () => {
    const traded = { ...candle('2026-11-26', '2'), volume: '0.00000001' };
    expect(await read(() => Response.json(body([traded])))).toEqual({
      rows: [{ date: '2026-11-26', close: '2' }],
      quiet: 0,
    });
    // A quiet candle of another day is neither a close nor a quiet day of the window.
    const other = { ...candle('2026-11-25', '2'), volume: '0' };
    expect(await read(() => Response.json(body([other])))).toEqual({ rows: [], quiet: 0 });
  });

  it('keeps the close an exact decimal string and converts exponent notation exactly', async () => {
    expect(await rowsOf(() => Response.json(body([candle('2026-11-26', '98765.432100000000000001')])))).toEqual([
      { date: '2026-11-26', close: '98765.432100000000000001' },
    ]);
    expect(await rowsOf(() => Response.json(body([candle('2026-11-26', '2.5E-6')])))).toEqual([
      { date: '2026-11-26', close: '0.0000025' },
    ]);
  });

  it.each([
    ['a float close', candle('2026-11-26', 2.5)],
    ['a malformed close', candle('2026-11-26', '2,5')],
    ['a zero close', candle('2026-11-26', '0')],
    ['a float volume', { ...candle('2026-11-26', '2'), volume: 0 }],
    ['a malformed volume', { ...candle('2026-11-26', '2'), volume: '0,0' }],
    ['a negative volume', { ...candle('2026-11-26', '2'), volume: '-1' }],
    ['a missing volume', { timestamp: String(seconds('2026-11-26')), close: '2' }],
    ['a timestamp that is not whole seconds', { ...candle('2026-11-26', '2'), timestamp: '1.5e9' }],
    [
      'a timestamp that does not start a UTC day',
      { ...candle('2026-11-26', '2'), timestamp: String(seconds('2026-11-26') + 60) },
    ],
  ])('refuses %s without naming it', async (_, bad) => {
    await expect(read(() => Response.json(body([bad])))).rejects.toThrow(/^refused: bitstamp btceur malformed$/);
  });

  it.each([
    ['a body that is not JSON', () => new Response('{"data":{"ohlc":[{"close":"secret 42.1', { status: 200 })],
    ['a body of another shape', () => Response.json({ data: { ohlc: 'secret 42.1' } })],
  ])('refuses %s as malformed, quoting none of it', async (_, answer) => {
    const failure = await read(answer).catch((e: unknown) => e);
    expect((failure as Error).message).toBe('refused: bitstamp btceur malformed');
    expect((failure as Error).cause).toBeUndefined();
  });

  it("refuses an error answer, naming the status and not Bitstamp's words", async () => {
    const answer = () => Response.json({ errors: [{ message: 'secret 42.1' }], code: 'API0001' });
    await expect(read(answer)).rejects.toThrow(/^refused: bitstamp btceur error$/);
    await expect(read(() => new Response('secret 42.1', { status: 404 }))).rejects.toThrow(
      /^refused: bitstamp btceur http 404$/,
    );
    await expect(read(() => new Response('', { status: 429 }))).rejects.toThrow(
      /^refused: bitstamp btceur rate limited$/,
    );
    await expect(read(() => Promise.reject(new RateLimited()))).rejects.toThrow(
      /^refused: bitstamp btceur rate limited$/,
    );
    await expect(read(() => Promise.reject(new TypeError('fetch failed: https://x 42.1')))).rejects.toThrow(
      /^refused: bitstamp btceur unreachable$/,
    );
  });

  it('refuses a symbol outside the listing shape before any request', async () => {
    const fake = io(() => Response.json(body([])));
    await expect(bitstamp?.closes('../btceur', day('2026-11-26'), day('2026-11-26'), fake.io)).rejects.toThrow(
      /^refused: bitstamp unknown pair$/,
    );
    expect(fake.calls).toHaveLength(0);
  });
});
