import { describe, expect, it, vi } from 'vitest';
import type { PageRow } from '../site/pages';
import { DOOR_SLUGS } from './fields';

vi.mock('server-only', () => ({}));
const { default: countMiddleware, handleCount } = await import('./count');
const { memoryStore } = await import('../server/store');

const ORIGIN = 'https://proofofcalm.example';
const DAY = '2026-12-10';
const NOON = Date.parse(`${DAY}T12:00:00Z`);

function run(path: string, { method = 'GET', now = NOON, store = memoryStore() } = {}) {
  const pending: Promise<unknown>[] = [];
  const response = handleCount(
    new Request(`${ORIGIN}${path}`, { method }),
    { waitUntil: (promise) => pending.push(promise) },
    { store, now: () => now },
  );
  return { response, store, settled: Promise.all(pending), pending };
}

async function countsOf(path: string, options: Parameters<typeof run>[1] = {}) {
  const { response, store, settled } = run(path, options);
  await settled;
  return { response, counts: await store.counts(`count:${DAY}`) };
}

describe('the counting middleware (ADR-0063; docs/research/measurement-2026-12.md §4)', () => {
  const counted: [string, string][] = [
    ...DOOR_SLUGS.flatMap((slug): [string, string][] => [
      [`/en/door/${slug}`, `door:${slug}`],
      [`/pt/door/${slug}`, `door:${slug}`],
    ]),
    ['/en/keep', 'keep'],
    ['/pt/keep', 'keep'],
    ['/pt/acoes-e-etfs/sim', 'answer:yes'],
    ['/pt/acoes-e-etfs/nao', 'answer:no'],
    ['/data/p/BTC-EUR.json', 'prices'],
  ];

  it.each(counted)('counts %s as %s by one and passes it through', async (path, field) => {
    const { response, counts } = await countsOf(path);
    expect(counts).toEqual({ [field]: 1 });
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it.each([
    ['HEAD', '/en/keep'],
    ['HEAD', '/pt/acoes-e-etfs/sim'],
    ['HEAD', '/pt/acoes-e-etfs/nao'],
    ['GET', '/pt/acoes-e-etfs'],
    ['POST', '/en/door/bitpanda'],
    ['GET', '/en/door/nope'],
    ['GET', '/en/door/bitpanda/'],
    ['GET', '/data/p/index.json'],
    ['GET', '/data/p/btc-EUR.json'],
    ['GET', '/data/prices/BTC-EUR.json'],
    ['GET', '/de/keep'],
    ['POST', '/en/price'],
    ['PUT', '/pt/price'],
  ])('counts nothing for %s %s and passes it through', async (method, path) => {
    const { response, store, pending } = run(path, { method });
    expect(pending).toHaveLength(0);
    expect(await store.counts(`count:${DAY}`)).toEqual({});
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });

  // A link checker or crawler sends HEAD: the price page must answer it as it answers GET, never 404.
  it.each(['en', 'pt'])('rewrites HEAD /%s/price to the week’s offer and counts nothing', async (lang) => {
    const { response, store, pending } = run(`/${lang}/price`, { method: 'HEAD' });
    expect(pending).toHaveLength(0);
    expect(await store.counts(`count:${DAY}`)).toEqual({});
    expect(response.headers.get('x-middleware-rewrite')).toBe(`${ORIGIN}/${lang}/price/yearly-pass`);
    expect(response.headers.get('x-middleware-next')).toBeNull();
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('counts a GET of the price page once, under the week’s offer', async () => {
    const { response, counts } = await countsOf('/en/price');
    expect(counts).toEqual({ 'price:yearly-pass': 1 });
    expect(response.headers.get('x-middleware-rewrite')).toBe(`${ORIGIN}/en/price/yearly-pass`);
  });

  // With the table of the day What to keep is built, in Portuguese alone, and no other counted page.
  it('counts a page of the table from the day it is built, by its language, and not before', async () => {
    vi.resetModules();
    vi.doMock('../site/pages', async (original) => {
      const pages = await original<typeof import('../site/pages')>();
      const built = (page: PageRow) => (page.name === 'keep' ? (['pt-PT'] as const) : []);
      return { ...pages, PAGES: pages.PAGES.map((page): PageRow => ({ ...page, built: built(page) })) };
    });
    try {
      const count = (await import('./count')).handleCount;
      const store = memoryStore();
      const ask = async (path: string, method = 'GET') => {
        const pending: Promise<unknown>[] = [];
        const context = { waitUntil: (promise: Promise<unknown>) => pending.push(promise) };
        const response = count(new Request(`${ORIGIN}${path}`, { method }), context, { store, now: () => NOON });
        await Promise.all(pending);
        return response.headers.get('x-middleware-next');
      };
      expect(await ask('/pt/o-que-guardar-para-o-irs?utm_source=x')).toBe('1');
      expect(await store.counts(`count:${DAY}`)).toEqual({ 'page:keep:pt': 1 });
      expect(await ask('/pt/o-que-guardar-para-o-irs', 'HEAD')).toBe('1');
      for (const path of [
        '/en/what-to-keep',
        '/en',
        '/pt/preco',
        '/pt/acoes-e-etfs/sim',
        '/pt/o-que-guardar-para-o-irs/',
      ])
        await ask(path);
      expect(await store.counts(`count:${DAY}`)).toEqual({ 'page:keep:pt': 1 });
    } finally {
      vi.doUnmock('../site/pages');
      vi.resetModules();
    }
  });

  it('counts one opening of the landing page or of Pricing once, in its language, and none for a HEAD or a POST', async () => {
    for (const [path, field] of [
      ['/en', 'page:landing:en'],
      ['/pt', 'page:landing:pt'],
      ['/en/pricing', 'page:pricing:en'],
      ['/pt/preco', 'page:pricing:pt'],
    ] as const) {
      const { response, counts } = await countsOf(path);
      expect(counts, path).toEqual({ [field]: 1 });
      expect(response.headers.get('x-middleware-next'), path).toBe('1');
      for (const method of ['HEAD', 'POST']) {
        const { store, pending } = run(path, { method });
        expect(pending, `${method} ${path}`).toHaveLength(0);
        expect(await store.counts(`count:${DAY}`), `${method} ${path}`).toEqual({});
      }
    }
  });

  it('ignores the query string', async () => {
    const { counts } = await countsOf('/en/door/projection?utm_source=x&door=bitpanda');
    expect(counts).toEqual({ 'door:projection': 1 });
  });

  it('counts into the UTC day of the request', async () => {
    const store = memoryStore();
    await run('/en/keep', { store, now: Date.parse('2026-12-10T23:59:59.999Z') }).settled;
    await run('/en/keep', { store, now: Date.parse('2026-12-11T00:00:00.000Z') }).settled;
    await run('/en/keep', { store, now: Date.parse('2026-12-11T00:30:00+01:00') }).settled;
    expect(await store.counts('count:2026-12-10')).toEqual({ keep: 2 });
    expect(await store.counts('count:2026-12-11')).toEqual({ keep: 1 });
  });

  it('leaves the response unchanged when the store throws or rejects', async () => {
    for (const count of [
      () => {
        throw new Error('down');
      },
      async () => {
        throw new Error('down');
      },
    ]) {
      const { response, settled } = run('/en/keep', { store: { count } as never });
      await expect(settled).resolves.toEqual([undefined]);
      expect(response.status).toBe(200);
      expect(response.headers.get('x-middleware-next')).toBe('1');
    }
  });

  it('rewrites the price page to the week’s offer, counted under that offer', async () => {
    const weeks: [string, string][] = [
      ['1970-01-05T00:00:00Z', 'yearly-pass'],
      ['1970-01-11T23:59:59Z', 'yearly-pass'],
      ['1970-01-12T00:00:00Z', 'after-60-days'],
      ['1970-01-19T00:00:00Z', 'once'],
      ['1970-01-26T00:00:00Z', 'yearly-pass'],
      ['1970-01-04T23:59:59Z', 'once'],
    ];
    for (const [instant, offer] of weeks) {
      for (const lang of ['en', 'pt']) {
        const store = memoryStore();
        const now = Date.parse(instant);
        const { response, settled } = run(`/${lang}/price?x=1`, { store, now });
        await settled;
        expect(response.headers.get('x-middleware-rewrite')).toBe(`${ORIGIN}/${lang}/price/${offer}`);
        expect(response.headers.get('x-middleware-next')).toBeNull();
        expect(await store.counts(`count:${instant.slice(0, 10)}`)).toEqual({ [`price:${offer}`]: 1 });
      }
    }
  });

  it('answers as ever when production’s store cannot be built, its URL malformed', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://eu1-example.upstash.io ');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token');
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const context = { waitUntil: (promise: Promise<unknown>) => void promise };
      for (const path of ['/en/keep', '/en/door/bitpanda']) {
        expect(countMiddleware(new Request(`${ORIGIN}${path}`), context).headers.get('x-middleware-next')).toBe('1');
      }
      const price = countMiddleware(new Request(`${ORIGIN}/en/price`), context);
      expect(price.headers.get('x-middleware-rewrite')).toMatch(
        /^https:\/\/proofofcalm\.example\/en\/price\/[a-z0-9-]+$/,
      );
    } finally {
      error.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it('keeps the weekly rotation across a 53-week ISO year (2026 has 53 ISO weeks)', () => {
    const offers = ['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18'].map((monday) => {
      const { response } = run('/en/price', { now: Date.parse(`${monday}T08:00:00Z`) });
      return response.headers.get('x-middleware-rewrite')?.split('/').at(-1);
    });
    // Consecutive Mondays move one step through the three offers, whatever the ISO week number says.
    const order = ['yearly-pass', 'after-60-days', 'once'];
    const steps = offers.slice(1).map((offer, i) => {
      const from = order.indexOf(offers[i] ?? '');
      return (order.indexOf(offer ?? '') - from + 3) % 3;
    });
    expect(steps).toEqual([1, 1, 1]);
  });
});
