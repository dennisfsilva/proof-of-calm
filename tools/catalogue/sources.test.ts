import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, type Io, readSnapshot, SourceError } from './sources.ts';

// Synthetic answers: two coins, no figure the review reads beyond the last price of one pair each.
const answers: Record<string, unknown> = {
  'https://api.kraken.com/0/public/AssetPairs': {
    error: [],
    result: {
      XXBTZEUR: { altname: 'XBTEUR', wsname: 'XBT/EUR', status: 'online' },
      XXBTZGBP: { altname: 'XBTGBP', wsname: 'XBT/GBP', status: 'online' },
      ETHEUR: { altname: 'ETHEUR', wsname: 'ETH/EUR', status: 'cancel_only' },
    },
  },
  'https://api.kraken.com/0/public/Ticker': { error: [], result: { XXBTZEUR: { c: ['80000.1', '0.1'] } } },
  'https://www.bitstamp.net/api/v2/trading-pairs-info/': [
    { name: 'ETH/USD', url_symbol: 'ethusd', trading: 'Enabled', description: 'Ether / U.S. dollar' },
  ],
  'https://www.bitstamp.net/api/v2/ticker/': [{ pair: 'ETH/USD', last: '2500.5' }],
  markets: [
    { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', current_price: 1 },
    { id: 'ethereum', symbol: 'eth', name: 'Ethereum' },
  ],
  'tickers?page=1': { tickers: [{ base: 'BTC', target: 'EUR', coin_id: 'bitcoin' }] },
  'tickers?page=2': { tickers: [] },
};

function fakeIo(key?: string, override: Record<string, unknown> = {}, statuses: number[] = []) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const sleeps: number[] = [];
  const lines: string[] = [];
  const io: Io = {
    key,
    fetch: async (input, init) => {
      const url = String(input);
      calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
      const status = statuses.shift() ?? 200;
      const all = { ...answers, ...override };
      const match = Object.keys(all).find(
        (part) => url === part || (url.includes(part) && !url.startsWith('https://api.kraken')),
      );
      const body = match === undefined ? [] : all[match];
      return new Response(JSON.stringify(body), { status });
    },
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    now: () => new Date('2026-11-30T12:00:00Z'),
    log: (line) => lines.push(line),
  };
  return { io, calls, sleeps, lines };
}

describe('readSnapshot (ADR-0052, S5 and S6)', () => {
  it('reads the listings, the ranking, the 15 categories and both exchanges’ tickers, and no Coinbase URL', async () => {
    const { io, calls, lines } = fakeIo();
    const snapshot = await readSnapshot(io);
    expect(CATEGORIES).toHaveLength(15);
    expect(calls.filter((call) => call.url.includes('category=')).length).toBe(15);
    expect(calls.some((call) => call.url.includes('/exchanges/bitstamp/tickers'))).toBe(true);
    expect(calls.every((call) => !call.url.toLowerCase().includes('coinbase'))).toBe(true);
    expect(readFileSync(new URL('./sources.ts', import.meta.url), 'utf8').toLowerCase()).not.toContain('coinbase.com');
    expect(lines[0]).toBe('2026-11-30T12:00:00.000Z GET https://api.kraken.com/0/public/AssetPairs');
    expect(snapshot.markets).toEqual([
      { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin' },
      { id: 'ethereum', symbol: 'eth', name: 'Ethereum' },
    ]);
    expect(snapshot.listings.kraken).toEqual([
      { base: 'XBT', quote: 'EUR', symbol: 'XBTEUR', active: true },
      { base: 'XBT', quote: 'GBP', symbol: 'XBTGBP', active: true },
      { base: 'ETH', quote: 'EUR', symbol: 'ETHEUR', active: false },
    ]);
    expect(snapshot.listings.bitstamp).toEqual([
      { base: 'ETH', quote: 'USD', symbol: 'ethusd', active: true, name: 'Ether' },
    ]);
    expect(snapshot.tickers.kraken.get('bitcoin')).toEqual(['BTC']);
    expect([snapshot.prices.kraken.get('XBTEUR'), snapshot.prices.bitstamp.get('ethusd')]).toEqual([
      '80000.1',
      '2500.5',
    ]);
  });

  it('sends the key in the header only, never in a URL or a printed line', async () => {
    const key = 'CG-secret-key';
    const { io, calls, lines } = fakeIo(key);
    await readSnapshot(io);
    const gecko = calls.filter((call) => call.url.startsWith('https://api.coingecko.com/'));
    expect(gecko.every((call) => call.headers['x-cg-demo-api-key'] === key)).toBe(true);
    expect(
      calls
        .filter((call) => !call.url.startsWith('https://api.coingecko.com/'))
        .every((call) => Object.keys(call.headers).length === 0),
    ).toBe(true);
    expect([...calls.map((call) => call.url), ...lines].join('\n')).not.toContain(key);
  });

  it('waits 2.5 s between CoinGecko calls with a key and 15 s without, and retries a 429 once after 60 s', async () => {
    const keyed = fakeIo('k');
    await readSnapshot(keyed.io);
    const keyless = fakeIo();
    await readSnapshot(keyless.io);
    expect(new Set(keyed.sleeps.filter((ms) => ms > 1000))).toEqual(new Set([2500]));
    expect(new Set(keyless.sleeps.filter((ms) => ms > 1000))).toEqual(new Set([15_000]));
    const limited = fakeIo(undefined, {}, [200, 200, 200, 200, 429]);
    await readSnapshot(limited.io);
    expect(limited.sleeps).toContain(60_000);
    const twice = fakeIo(undefined, {}, [200, 200, 200, 200, 429, 429]);
    await expect(readSnapshot(twice.io)).rejects.toThrow(SourceError);
  });

  it('refuses a malformed answer or a Kraken error as a source it cannot read', async () => {
    await expect(readSnapshot(fakeIo(undefined, { markets: { coins: [] } }).io)).rejects.toThrow(SourceError);
    const kraken = { 'https://api.kraken.com/0/public/Ticker': { error: ['EGeneral:Internal error'], result: {} } };
    await expect(readSnapshot(fakeIo(undefined, kraken).io)).rejects.toThrow(/Ticker/);
    const bitstamp = { 'https://www.bitstamp.net/api/v2/trading-pairs-info/': [{ name: 'ETH/USD' }] };
    await expect(readSnapshot(fakeIo(undefined, bitstamp).io)).rejects.toThrow(SourceError);
  });
});
