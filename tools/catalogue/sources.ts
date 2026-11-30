// The review's sources (ADR-0052; packages/content/README.md, The catalogue): Kraken's and Bitstamp's own
// listings and public tickers, and CoinGecko's ranking, exclusion categories and per-exchange tickers. No
// Coinbase endpoint: no agent reads its data until it consents in writing (ADR-0036). Each answer passes a
// zod schema that keeps only what the review reads; a price stays in memory for the decimals rule. The
// CoinGecko key goes in a header only, and each request prints its URL with its UTC time.
import * as z from 'zod/mini';
import type { Listing, Snapshot } from './propose.ts';

export type Io = {
  readonly fetch: typeof fetch;
  readonly sleep: (ms: number) => Promise<void>;
  readonly now: () => Date;
  readonly log: (line: string) => void;
  /** CoinGecko's Demo key (`COINGECKO_API_KEY`), when one is set. */
  readonly key?: string | undefined;
};

/** A source answered with an error, an unexpected shape, or a second 429. */
export class SourceError extends Error {}

const GECKO = 'https://api.coingecko.com/api/v3';
const PER_PAGE = 250;
const MARKET_PAGES = 3;
const TICKER_PAGES = 50;
const RETRY_MS = 60_000;
// The exclusion categories (S6, ids from CoinGecko's /coins/categories/list); never real-world-assets-rwa.
export const CATEGORIES = [
  ...['stablecoins', 'yield-bearing-stablecoins', 'synthetic-dollar', 'wrapped-tokens', 'bridged-tokens'],
  ...['liquid-staking-tokens', 'liquid-restaking-tokens', 'tokenized-gold', 'tokenized-commodities'],
  ...['tokenized-btc', 'tokenized-treasuries', 'tokenized-money-market-fund-mmfs', 'tokenized-credit'],
  ...['tokenized-private-credit', 'tokenized-stock'],
];

const KrakenSchema = <T extends z.ZodMiniType>(entry: T) =>
  z.object({ error: z.array(z.string()), result: z.record(z.string(), entry) });
const AssetPairs = KrakenSchema(z.object({ altname: z.string(), wsname: z.optional(z.string()), status: z.string() }));
const KrakenTicker = KrakenSchema(z.object({ c: z.array(z.string()) }));
const BitstampPairs = z.array(
  z.object({ name: z.string(), url_symbol: z.string(), trading: z.string(), description: z.string() }),
);
const BitstampTicker = z.array(z.object({ pair: z.string(), last: z.string() }));
const Markets = z.array(z.object({ id: z.string(), symbol: z.string(), name: z.string() }));
const Tickers = z.object({ tickers: z.array(z.object({ base: z.string(), coin_id: z.nullish(z.string()) })) });

async function get<T extends z.ZodMiniType>(io: Io, url: string, schema: T, gecko = false): Promise<z.infer<T>> {
  const headers: Record<string, string> = gecko && io.key ? { 'x-cg-demo-api-key': io.key } : {};
  io.log(`${io.now().toISOString()} GET ${url}`);
  const send = () =>
    io.fetch(url, { headers, signal: AbortSignal.timeout(30_000) }).catch((error: unknown) => {
      throw new SourceError(`${url}: ${error instanceof Error ? error.name : 'no answer'}`);
    });
  let response = await send();
  if (response.status === 429) {
    await io.sleep(RETRY_MS);
    io.log(`${io.now().toISOString()} GET ${url} (after a 429)`);
    response = await send();
  }
  if (!response.ok) throw new SourceError(`${url}: HTTP ${response.status}`);
  const parsed = schema.safeParse(await response.json().catch(() => undefined));
  if (!parsed.success) throw new SourceError(`${url}: an answer of another shape`);
  const errors = (parsed.data as { error?: string[] }).error ?? [];
  if (errors.length > 0) throw new SourceError(`${url}: ${errors.join(', ')}`);
  return parsed.data;
}

const split = (pair: string) => pair.split('/') as [string, string];

export async function readSnapshot(io: Io): Promise<Snapshot> {
  const kraken = await get(io, 'https://api.kraken.com/0/public/AssetPairs', AssetPairs);
  await io.sleep(1000);
  const krakenTicker = await get(io, 'https://api.kraken.com/0/public/Ticker', KrakenTicker);
  const bitstamp = await get(io, 'https://www.bitstamp.net/api/v2/trading-pairs-info/', BitstampPairs);
  await io.sleep(1000);
  const bitstampTicker = await get(io, 'https://www.bitstamp.net/api/v2/ticker/', BitstampTicker);

  let first = true;
  const gecko = async <T extends z.ZodMiniType>(path: string, schema: T) => {
    if (!first) await io.sleep(io.key ? 2500 : 15_000);
    first = false;
    return get(io, `${GECKO}${path}`, schema, true);
  };
  const markets = async (query: string, pages: number) => {
    const out: z.infer<typeof Markets> = [];
    for (let page = 1; page <= pages; page += 1) {
      const answer = await gecko(
        `/coins/markets?vs_currency=eur&order=market_cap_desc${query}&per_page=${PER_PAGE}&page=${page}`,
        Markets,
      );
      out.push(...answer);
      if (answer.length < PER_PAGE) break;
    }
    return out;
  };
  const tickers = async (exchange: string) => {
    const codes = new Map<string, string[]>();
    for (let page = 1; ; page += 1) {
      if (page > TICKER_PAGES) throw new SourceError(`${exchange}'s tickers: more than ${TICKER_PAGES} pages`);
      const { tickers: answer } = await gecko(`/exchanges/${exchange}/tickers?page=${page}`, Tickers);
      if (answer.length === 0) return codes;
      for (const { base, coin_id: id } of answer) {
        if (typeof id === 'string' && !codes.get(id)?.includes(base)) codes.set(id, [...(codes.get(id) ?? []), base]);
      }
    }
  };

  const ranking = await markets('', MARKET_PAGES);
  const categories = new Set<string>();
  for (const category of CATEGORIES) {
    for (const coin of await markets(`&category=${category}`, 1)) categories.add(coin.id);
  }
  const krakenListings = Object.entries(kraken.result).flatMap(([key, pair]): (Listing & { key: string })[] => {
    if (pair.wsname === undefined) return [];
    const [base, quote] = split(pair.wsname);
    return [{ key, base, quote, symbol: pair.altname, active: pair.status === 'online' }];
  });
  return {
    markets: ranking.map(({ id, symbol, name }) => ({ id, symbol, name })),
    categories,
    tickers: { kraken: await tickers('kraken'), bitstamp: await tickers('bitstamp') },
    listings: {
      kraken: krakenListings.map(({ key: _, ...listing }) => listing),
      bitstamp: bitstamp.map((pair) => {
        const [base, quote] = split(pair.name);
        const name = pair.description.split(' / ')[0];
        return { base, quote, symbol: pair.url_symbol, active: pair.trading === 'Enabled', name };
      }),
    },
    prices: {
      kraken: new Map(
        krakenListings.flatMap(({ key, symbol }) => {
          const last = krakenTicker.result[key]?.c[0];
          return last === undefined ? [] : [[symbol, last]];
        }),
      ),
      bitstamp: new Map(bitstampTicker.map(({ pair, last }) => [pair.replace('/', '').toLowerCase(), last])),
    },
  };
}
