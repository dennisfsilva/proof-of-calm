import type { CalendarDate, CoinId, Money, Units } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import {
  createDateFormatter,
  createFormatters,
  createNumberInput,
  deviceTimeZone,
  loadPageCloses,
  todayIn,
} from './island.ts';

// #126: a date the page writes is kept whole, so a line never breaks between its day, month and year.

describe('the record page’s dates', () => {
  it('holds no plain space (U+0020)', () => {
    const text = createDateFormatter('en-GB')('2026-12-05' as CalendarDate);
    expect(text).toContain('2026');
    expect(text).not.toContain(' ');
  });
});

// Design-check change 2: the page's script reads the clock once, in the device's zone, and the amount and the money it
// writes go through the one formatting layer (ADR-0023, ADR-0034).
describe('what the page’s script takes from the island', () => {
  it('the device’s day in its own zone', () => {
    expect(todayIn(Date.UTC(2026, 11, 8, 23, 30), 'Pacific/Auckland')).toBe('2026-12-09');
    expect(todayIn(Date.UTC(2026, 11, 8, 23, 30), 'Europe/Lisbon')).toBe('2026-12-08');
    expect(typeof deviceTimeZone()).toBe('string');
  });

  // ADR-0063 and session 6's fetch-order answer: every closes file the page fetches goes through /data/p/, which the
  // measurement record counts and vercel.json rewrites to /data/prices/; no other path, and nothing typed, in it.
  it('every coin’s closes at /data/p/, one request each, with no cookie', async () => {
    const asked: [string, RequestInit | undefined][] = [];
    const fetcher: typeof fetch = async (input, init) => {
      asked.push([String(input), init]);
      return new Response(JSON.stringify({ coin: String(input).slice(8, 11), currency: 'EUR', days: [] }));
    };
    await loadPageCloses('BTC' as CoinId, fetcher);
    await loadPageCloses('ETH' as CoinId, fetcher);
    expect(asked.map(([path]) => path)).toEqual(['/data/p/BTC-EUR.json', '/data/p/ETH-EUR.json']);
    expect(asked.map(([, init]) => init?.credentials)).toEqual(['omit', 'omit']);
  });

  it('the number input and the money and units formatters', () => {
    const typed = createNumberInput('en-GB').parse<Money>('100,50');
    expect(typed).toEqual({ ok: true, value: '100.5' });
    const { money, units } = createFormatters('en-GB', 'en');
    expect(money('100.5' as Money, 'EUR')).toBe('€100.50');
    expect(units('0.00333333' as Units, 'BTC', 8)).toBe('0.00333333 BTC');
  });
});
