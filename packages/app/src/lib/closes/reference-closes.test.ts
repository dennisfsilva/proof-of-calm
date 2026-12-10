import type { CalendarDate, CoinId } from '@proofofcalm/core';
import type { Dataset, DatasetIndex } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';
import {
  closesPath,
  creditOf,
  firstCloses,
  INDEX_PATH,
  loadDatasetIndex,
  loadRates,
  loadReferenceCloses,
  pageClosesPath,
  ratesPath,
  toPriceHistory,
  usdCoinsOf,
} from './reference-closes';

// The simulator's price history (docs/EDUCATION.md §7 and §8, packages/data/README.md): one dataset file per coin
// at a relative path, parsed with the data package's schema. Synthetic figures only (ADR-0036, Reading of
// 2026-11-27): no exchange's close enters this repository.

const BTC = 'BTC' as CoinId;
const DATASET = {
  coin: 'BTC',
  currency: 'EUR',
  days: [
    { date: '2026-01-01', close: '100.5', sources: 2 },
    { date: '2026-01-02', close: '101', sources: 2 },
  ],
};

const answering =
  (response: () => Response): typeof fetch =>
  async () =>
    response();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('loadReferenceCloses', () => {
  it('asks for the coin’s file at the relative path', async () => {
    const asked: string[] = [];
    const fetcher: typeof fetch = async (input) => {
      asked.push(String(input));
      return json(DATASET);
    };
    await loadReferenceCloses(BTC, fetcher);
    expect(asked).toEqual(['/data/prices/BTC-EUR.json']);
    expect(closesPath('ETH' as CoinId)).toBe('/data/prices/ETH-EUR.json');
  });

  // ADR-0063: the record page asks for the same file at the path only it uses, which vercel.json rewrites to
  // /data/prices/ and the measurement record counts; the app keeps its own path.
  it('asks at the path the builder given makes, the record page’s under /data/p/', async () => {
    const asked: string[] = [];
    const fetcher: typeof fetch = async (input) => {
      asked.push(String(input));
      return json(DATASET);
    };
    const result = await loadReferenceCloses(BTC, fetcher, 1_000, pageClosesPath);
    expect(result).toEqual({ ok: true, value: DATASET });
    expect(asked).toEqual(['/data/p/BTC-EUR.json']);
    expect(pageClosesPath('ETH' as CoinId)).toBe('/data/p/ETH-EUR.json');
  });

  it('a 404 is unpublished', async () => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => new Response('Not found', { status: 404 })),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'unpublished' } });
  });

  it('a TypeError from the fetch is offline', async () => {
    const fetcher: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    expect(await loadReferenceCloses(BTC, fetcher)).toEqual({ ok: false, error: { kind: 'offline' } });
  });

  it('sends no credentials and a signal that ends the request', async () => {
    const inits: (RequestInit | undefined)[] = [];
    const fetcher: typeof fetch = async (_, init) => {
      inits.push(init);
      return json(DATASET);
    };
    await loadReferenceCloses(BTC, fetcher);
    expect(inits).toHaveLength(1);
    expect(inits[0]?.credentials).toBe('omit');
    expect(inits[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('a connection that stalls is offline once the timeout ends it', async () => {
    // Settles only when its signal aborts, as the platform's fetch does on a connection never answered.
    const stalling: typeof fetch = (_, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    const started = Date.now();
    expect(await loadReferenceCloses(BTC, stalling, 20)).toEqual({ ok: false, error: { kind: 'offline' } });
    expect(Date.now() - started).toBeLessThan(1_000);
  });

  it.each([500, 502, 503])('a %i is offline', async (status) => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => new Response('', { status })),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'offline' } });
  });

  it('a file of another coin is invalid', async () => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => json({ ...DATASET, coin: 'ETH' })),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'invalid' } });
  });

  it.each([
    ['a close as a number', { ...DATASET, days: [{ date: '2026-01-01', close: 100, sources: 2 }] }],
    ['another currency', { ...DATASET, currency: 'USD' }],
    ['dates out of order', { ...DATASET, days: [...DATASET.days].reverse() }],
  ])('a file with %s is invalid', async (_, body) => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => json(body)),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'invalid' } });
  });

  it('a dataset with no day reads as a 404 does: no closes yet, not a broken file', async () => {
    const empty = await loadReferenceCloses(
      BTC,
      answering(() => json({ ...DATASET, days: [] })),
    );
    const missing = await loadReferenceCloses(
      BTC,
      answering(() => new Response('', { status: 404 })),
    );
    expect(empty).toEqual({ ok: false, error: { kind: 'unpublished' } });
    expect(empty).toEqual(missing);
  });

  it('a body that is not JSON is invalid', async () => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => new Response('<!doctype html><title>App</title>', { status: 200 })),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'invalid' } });
  });

  it('a valid file is ok, with its days as written', async () => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => json(DATASET)),
    );
    expect(result).toEqual({ ok: true, value: DATASET });
  });
});

describe('loadRates', () => {
  // Synthetic rates, not the ECB's.
  const RATES = {
    base: 'EUR',
    currency: 'USD',
    days: [
      { date: '2026-01-02', rate: '1.5' },
      { date: '2026-01-05', rate: '1.25' },
    ],
  };

  it('asks for the currency’s rates file at the relative path and reads it as written', async () => {
    const asked: string[] = [];
    const fetcher: typeof fetch = async (input) => {
      asked.push(String(input));
      return json(RATES);
    };
    expect(await loadRates('USD', fetcher)).toEqual({ ok: true, value: RATES });
    expect(asked).toEqual(['/data/prices/EUR-USD.json']);
    expect(ratesPath('CHF')).toBe('/data/prices/EUR-CHF.json');
  });

  it('a 404 is unpublished', async () => {
    const result = await loadRates(
      'USD',
      answering(() => new Response('Not found', { status: 404 })),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'unpublished' } });
  });

  it.each([
    ['another currency', { ...RATES, currency: 'GBP' }],
    ['a rate as a number', { ...RATES, days: [{ date: '2026-01-02', rate: 1.5 }] }],
    ['dates out of order', { ...RATES, days: [...RATES.days].reverse() }],
  ])('a file with %s is invalid', async (_, body) => {
    const result = await loadRates(
      'USD',
      answering(() => json(body)),
    );
    expect(result).toEqual({ ok: false, error: { kind: 'invalid' } });
  });

  it('a connection that stalls is offline once the timeout ends it', async () => {
    const stalling: typeof fetch = (_, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    expect(await loadRates('USD', stalling, 20)).toEqual({ ok: false, error: { kind: 'offline' } });
  });
});

describe('loadDatasetIndex', () => {
  const INDEX = {
    currency: 'EUR',
    coins: [
      { coin: 'BTC', first: '2013-09-10', last: '2026-11-30' },
      { coin: 'ETH', first: '2016-05-23', last: '2026-11-30' },
    ],
  };

  it('asks for the index at the relative path, with no credentials and a signal', async () => {
    const asked: [string, RequestInit | undefined][] = [];
    const fetcher: typeof fetch = async (input, init) => {
      asked.push([String(input), init]);
      return json(INDEX);
    };
    await loadDatasetIndex(fetcher);
    expect(asked.map(([path]) => path)).toEqual([INDEX_PATH]);
    expect(INDEX_PATH).toBe('/data/prices/index.json');
    expect(asked[0]?.[1]?.credentials).toBe('omit');
    expect(asked[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('a valid index is ok, with its coins as written', async () => {
    expect(await loadDatasetIndex(answering(() => json(INDEX)))).toEqual({ ok: true, value: INDEX });
  });

  it('a 404 is unpublished', async () => {
    const result = await loadDatasetIndex(answering(() => new Response('Not found', { status: 404 })));
    expect(result).toEqual({ ok: false, error: { kind: 'unpublished' } });
  });

  it('a network failure or an error status is offline', async () => {
    const fetcher: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    expect(await loadDatasetIndex(fetcher)).toEqual({ ok: false, error: { kind: 'offline' } });
    const failed = await loadDatasetIndex(answering(() => new Response('', { status: 503 })));
    expect(failed).toEqual({ ok: false, error: { kind: 'offline' } });
  });

  it('a connection that stalls is offline once the timeout ends it', async () => {
    const stalling: typeof fetch = (_, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    expect(await loadDatasetIndex(stalling, 20)).toEqual({ ok: false, error: { kind: 'offline' } });
  });

  it('a body that is not JSON is invalid', async () => {
    const result = await loadDatasetIndex(answering(() => new Response('<!doctype html>', { status: 200 })));
    expect(result).toEqual({ ok: false, error: { kind: 'invalid' } });
  });

  it.each([
    ['another currency', { ...INDEX, currency: 'USD' }],
    ['coins out of order', { ...INDEX, coins: [...INDEX.coins].reverse() }],
    ['a date that is not a day', { ...INDEX, coins: [{ coin: 'BTC', first: '2013-09', last: '2026-11-30' }] }],
  ])('an index with %s is invalid', async (_, body) => {
    expect(await loadDatasetIndex(answering(() => json(body)))).toEqual({ ok: false, error: { kind: 'invalid' } });
  });

  it('firstCloses maps each coin of the index to its first close, by ticker as a coin’s own file is named', () => {
    const firsts = firstCloses(INDEX as DatasetIndex);
    expect(firsts.get(BTC)).toBe('2013-09-10');
    expect(firsts.get('ETH' as CoinId)).toBe('2016-05-23');
    expect(firsts.has('DCR' as CoinId)).toBe(false);
  });
});

describe('toPriceHistory', () => {
  it('gives the simulation its closes as decimal strings, in date order', async () => {
    const result = await loadReferenceCloses(
      BTC,
      answering(() => json(DATASET)),
    );
    if (!result.ok) throw new Error('the fixture did not load');
    expect(toPriceHistory(result.value)).toEqual([
      ['2026-01-01', '100.5'],
      ['2026-01-02', '101'],
    ]);
  });
});

describe('creditOf', () => {
  const day = (date: string, only?: 'kraken') =>
    only === undefined ? { date, close: '1', sources: 2 as const } : { date, close: '1', sources: 1 as const, only };
  const file = (coin: string, ...days: ReturnType<typeof day>[]) => ({ coin, currency: 'EUR', days }) as Dataset;
  const [from, to] = ['2026-01-02', '2026-01-03'] as [CalendarDate, CalendarDate];
  const MEAN = file('BTC', day('2026-01-02'), day('2026-01-03'));
  const KRAKEN = file('SOL', day('2026-01-02', 'kraken'), day('2026-01-03', 'kraken'));

  it('names the mean when every day of the range has two sources', () => {
    expect(creditOf([MEAN], from, to)).toBe('mean');
  });

  it('names Kraken alone when every day of the range is Kraken’s close alone', () => {
    expect(creditOf([KRAKEN], from, to)).toBe('kraken');
  });

  it('is mixed when some days of the range are Kraken’s alone, in one file or across files', () => {
    expect(creditOf([file('BTC', day('2026-01-02', 'kraken'), day('2026-01-03'))], from, to)).toBe('mixed');
    expect(creditOf([MEAN, KRAKEN], from, to)).toBe('mixed');
  });

  it('counts only the days of the range, its first and last included', () => {
    const edges = file(
      'BTC',
      day('2026-01-01', 'kraken'),
      day('2026-01-02'),
      day('2026-01-03'),
      day('2026-01-04', 'kraken'),
    );
    expect(creditOf([edges], from, to)).toBe('mean');
    const inside = file(
      'SOL',
      day('2026-01-01'),
      day('2026-01-02', 'kraken'),
      day('2026-01-03', 'kraken'),
      day('2026-01-04'),
    );
    expect(creditOf([inside], from, to)).toBe('kraken');
  });
});

describe('usdCoinsOf', () => {
  const day = (date: string, from?: 'USD') =>
    from === undefined
      ? { date, close: '1', sources: 2 as const }
      : { date, close: '1', sources: 1 as const, only: 'kraken' as const, from };
  const file = (coin: string, ...days: ReturnType<typeof day>[]) => ({ coin, currency: 'EUR', days }) as Dataset;
  const [from, to] = ['2026-01-02', '2026-01-03'] as [CalendarDate, CalendarDate];

  it('names the coins with a converted day between from and to, in order', () => {
    const datasets = [
      file('SOL', day('2026-01-02'), day('2026-01-03', 'USD')),
      file('BTC', day('2026-01-02'), day('2026-01-03')),
      file('DCR', day('2026-01-02', 'USD'), day('2026-01-03', 'USD')),
      file('OKB', day('2026-01-01', 'USD'), day('2026-01-04', 'USD')),
    ];
    expect(usdCoinsOf(datasets, from, to)).toEqual(['SOL', 'DCR']);
    expect(usdCoinsOf(datasets, '2026-01-04' as CalendarDate, '2026-01-04' as CalendarDate)).toEqual(['OKB']);
    expect(usdCoinsOf([datasets[1] as Dataset], from, to)).toEqual([]);
  });
});
