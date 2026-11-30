// The quarterly review's proposal (ADR-0052; packages/content/README.md, The catalogue): pure, so the
// sources and the clock come in. The eligible listed coins are CoinGecko's ranking without the exclusion
// categories and the hand list's exclusions, kept where Kraken or Bitstamp lists them against EUR or USD;
// the first `size` enter, a coin stays to position `keep`, and one beyond, delisted or excluded is retired.
// A price is read only for an entering coin's decimals, and nothing here returns one.
import { type ContentCoin, plainName } from '@proofofcalm/content';
// The core's own file, not its index: the index's extensionless imports need tools/data/hooks.ts, and the review
// runs without it (review.ts).
import { KRAKEN_HELD_CODES } from '../../packages/core/src/import/exchange/kraken-types.ts';
// pairs.json's shape (tools/data/pairs.ts), keyed by plain tickers: the proposal names coins before they are typed.
export type Pairs = Record<string, Partial<Record<Exchange, Partial<Record<Quote, string>>>>>;

export const EXCHANGES = ['kraken', 'bitstamp'] as const;
type Exchange = (typeof EXCHANGES)[number];
type Quote = 'EUR' | 'USD';
type ByExchange<T> = Readonly<Record<Exchange, T>>;

export type Market = { readonly id: string; readonly symbol: string; readonly name: string };
/** A spot pair as the exchange's own listing gives it; `name` is Bitstamp's description of the base. */
export type Listing = { base: string; quote: string; symbol: string; active: boolean; name?: string | undefined };
export type Snapshot = {
  /** CoinGecko's ranking, largest first: ids, symbols and names only. */
  readonly markets: readonly Market[];
  /** The CoinGecko ids in the exclusion categories (S6). */
  readonly categories: ReadonlySet<string>;
  /** CoinGecko's tickers per exchange: a coin's id to the base codes the exchange trades it under. */
  readonly tickers: ByExchange<ReadonlyMap<string, readonly string[]>>;
  readonly listings: ByExchange<readonly Listing[]>;
  /** A pair's last price, held in memory for the decimals rule; never printed or stored. */
  readonly prices: ByExchange<ReadonlyMap<string, string>>;
};
type Entry = { readonly geckoId: string; readonly reason: string };
/** A person's yes to Bitstamp markets that only the description matched: the catalogue ticker and its symbols. */
type Confirmed = { readonly id: string; readonly symbols: readonly string[]; readonly reason: string };
export type Overrides = {
  readonly keep: readonly Entry[];
  readonly exclude: readonly Entry[];
  readonly bitstamp: readonly Confirmed[];
};
type Options = { readonly size: number; readonly keep: number; readonly today: string };

export type Proposal = {
  enter: { position: number; coin: ContentCoin; bitstamp?: string | undefined }[];
  retire: { id: string; date: string; why: string }[];
  restore: { id: string; position: number }[];
  drift: string[];
  needsHuman: string[];
  pairs: Pairs;
  decimals: Record<string, number>;
};

// Kraken's own codes for two assets (its AssetPairs `wsname`: XBT/EUR, XDG/EUR).
const ALIASES: Readonly<Record<string, string>> = { XBT: 'BTC', XDG: 'DOGE' };
const QUOTES: readonly string[] = ['EUR', 'USD'];
const TICKER = /^[A-Z0-9]{1,12}$/;
const code = (base: string) => ALIASES[base] ?? base;
/** The name without CoinGecko's trailing note: "POL (ex-MATIC)" is POL. */
const withoutNote = (name: string) => name.replace(/\s*\([^()]*\)\s*$/, '');
/** A Kraken code the import gives to a plan that holds it as another coin (ADR-0056): LUNA is Terra Classic there. */
const heldCode = (id: string) =>
  KRAKEN_HELD_CODES.includes(id)
    ? `the ticker ${id} is a Kraken code the import gives to a plan that holds ${id}; settle it by hand`
    : null;

/** price ≤ 10^k, read from its digits so that no price becomes a float. */
function atMostPowerOfTen(price: string, k: number): boolean {
  const [whole = '', fraction = ''] = price.split('.');
  const int = whole.replace(/^0+/, '');
  if (k >= 0) return int.length < k + 1 || (int === `1${'0'.repeat(k)}` && /^0*$/.test(fraction));
  const target = `${'0'.repeat(-k - 1)}1`;
  const width = Math.max(fraction.length, target.length);
  return int === '' && fraction.padEnd(width, '0') <= target.padEnd(width, '0');
}

/** The fewest decimals d, 0 to 8, at which 10^-d × the price is at most 0.01 (docs/DESIGN.md §5 rule 7). */
export function decimalsFor(price: string): number {
  for (let d = 0; d < 8; d += 1) if (atMostPowerOfTen(price, d - 2)) return d;
  return 8;
}

export function propose(
  snapshot: Snapshot,
  current: readonly ContentCoin[],
  pairs: Pairs,
  overrides: Overrides,
  { size, keep, today }: Options,
): Proposal {
  const kept = new Set(overrides.keep.map((entry) => entry.geckoId));
  const dropped = new Set(overrides.exclude.map((entry) => entry.geckoId));
  const excluded = (id: string) => dropped.has(id) || (snapshot.categories.has(id) && !kept.has(id));
  const listed = (exchange: Exchange, id: string) => {
    const codes = new Set((snapshot.tickers[exchange].get(id) ?? []).map(code));
    return snapshot.listings[exchange].filter((l) => l.active && QUOTES.includes(l.quote) && codes.has(code(l.base)));
  };
  const ranked = snapshot.markets.filter((m) => !excluded(m.id) && EXCHANGES.some((e) => listed(e, m.id).length > 0));
  if (ranked.length < keep)
    throw new Error(`the snapshot holds ${ranked.length} eligible listed coins, fewer than ${keep}`);
  const position = new Map(ranked.map((market, index) => [market.id, index + 1]));
  const byGecko = new Map(current.map((coin) => [coin.geckoId, coin]));
  const symbols = ranked.map((market) => market.symbol.toUpperCase());
  const result: Proposal = { enter: [], retire: [], restore: [], drift: [], needsHuman: [], pairs: {}, decimals: {} };

  // When CoinGecko maps no Bitstamp market to the coin, one whose base is the ticker and whose description is
  // the name goes to a person; its pair is recorded once overrides.json confirms it, never for a held code.
  const confirmed = (id: string) =>
    heldCode(id) === null ? overrides.bitstamp.filter((c) => c.id === id).flatMap((c) => c.symbols) : [];
  const described = (id: string, geckoId: string, name: string, quotes: Partial<Record<Quote, string>>) => {
    const own = snapshot.listings.bitstamp.filter((l) => l.active && QUOTES.includes(l.quote) && code(l.base) === id);
    for (const l of own) if (confirmed(id).includes(l.symbol)) quotes[l.quote as Quote] ??= l.symbol;
    if (listed('bitstamp', geckoId).length > 0) return;
    const open = own.filter((l) => l.name === name && !Object.values(quotes).includes(l.symbol));
    if (open.length === 0) return;
    const names = QUOTES.flatMap((quote) => open.filter((l) => l.quote === quote).map((l) => l.symbol)).join(', ');
    result.needsHuman.push(
      `${id}: bitstamp lists ${names} as “${name}”, a market CoinGecko does not map to ${geckoId}; ` +
        'confirm the pairs under bitstamp in tools/catalogue/overrides.json if they are the same asset',
    );
  };

  // The coin's pairs: its standing ones the exchange still lists, plus each listed one under its own ticker.
  // Recorded only for a coin of the catalogue the proposal leads to: a needs-a-human case is never written (S6).
  const pairsOf = (id: string, geckoId: string, name: string): Pairs[string] => {
    const out: Record<string, Partial<Record<Quote, string>>> = {};
    for (const exchange of EXCHANGES) {
      const active = snapshot.listings[exchange].filter((l) => l.active && QUOTES.includes(l.quote));
      const quotes: Partial<Record<Quote, string>> = {};
      for (const [quote, symbol] of Object.entries(pairs[id]?.[exchange] ?? {})) {
        if (active.some((l) => l.symbol === symbol)) quotes[quote as Quote] = symbol;
      }
      const odd = listed(exchange, geckoId).filter(
        (l) => code(l.base) !== id && !Object.values(quotes).includes(l.symbol),
      );
      for (const l of listed(exchange, geckoId)) if (code(l.base) === id) quotes[l.quote as Quote] ??= l.symbol;
      if (exchange === 'bitstamp') described(id, geckoId, name, quotes);
      if (odd.length > 0) {
        const names = odd.map((l) => l.symbol).join(', ');
        result.needsHuman.push(
          `${id}: ${exchange} lists it as ${odd[0]?.base} (${names}); add the pairs by hand if they are the same asset`,
        );
      }
      const ordered = QUOTES.flatMap((quote) =>
        quotes[quote as Quote] === undefined ? [] : [[quote, quotes[quote as Quote]]],
      );
      if (ordered.length > 0) out[exchange] = Object.fromEntries(ordered);
    }
    return out;
  };
  const record = (id: string, found: Pairs[string]) => {
    if (Object.keys(found).length > 0) result.pairs[id] = found;
  };
  const priceOf = (found: Pairs[string]): string | undefined => {
    const quotes = (exchange: Exchange) => [found[exchange]?.EUR, found[exchange]?.USD];
    const symbols = EXCHANGES.flatMap((exchange) => quotes(exchange).map((symbol) => [exchange, symbol] as const));
    for (const [exchange, symbol] of symbols) {
      const price = symbol === undefined ? undefined : snapshot.prices[exchange].get(symbol);
      if (price !== undefined) return price;
    }
    return undefined;
  };

  for (const [index, market] of ranked.entries()) {
    const at = index + 1;
    const coin = byGecko.get(market.id);
    if (coin !== undefined) {
      record(coin.id, pairsOf(coin.id, coin.geckoId, coin.name));
      result.decimals[coin.id] = coin.decimals;
      const held = heldCode(coin.id);
      if (held !== null) result.needsHuman.push(`${coin.id}: ${held}`);
      else if (coin.retired !== undefined && at <= size) result.restore.push({ id: coin.id, position: at });
      continue;
    }
    if (at > size) continue;
    const id = market.symbol.toUpperCase();
    const name = withoutNote(market.name);
    const problem = !TICKER.test(id)
      ? `the ticker ${id} is not 1 to 12 capitals and digits`
      : symbols.indexOf(id) !== symbols.lastIndexOf(id)
        ? `another listed coin also has the symbol ${id}`
        : current.some((other) => other.id === id)
          ? `the ticker ${id} is already the catalogue's`
          : !plainName(name)
            ? 'its name holds an invisible character or a parenthesis; check the asset by hand, and if it belongs, ' +
              'add it with a plain name in the content PR that applies the review'
            : heldCode(id);
    if (problem !== null) {
      result.needsHuman.push(`position ${at}, ${market.id}: ${problem}`);
      continue;
    }
    const found = pairsOf(id, market.id, name);
    if (Object.keys(found).length === 0) continue;
    const price = priceOf(found);
    if (price === undefined) {
      result.needsHuman.push(`position ${at}, ${id}: no listed pair has a price`);
      continue;
    }
    const entered = { id, name, geckoId: market.id, decimals: decimalsFor(price) };
    const bitstamp = listed('bitstamp', market.id).find((l) => code(l.base) === id)?.name;
    result.enter.push({ position: at, coin: entered, ...(bitstamp === undefined ? {} : { bitstamp }) });
    result.decimals[id] = entered.decimals;
    record(id, found);
  }

  for (const coin of current) {
    const at = position.get(coin.geckoId);
    const market = snapshot.markets.find((m) => m.id === coin.geckoId);
    if (market !== undefined && (market.symbol.toUpperCase() !== coin.id || withoutNote(market.name) !== coin.name)) {
      result.drift.push(`${coin.id}: CoinGecko now gives ${market.symbol.toUpperCase()}, “${market.name}”`);
    }
    if (at === undefined) {
      record(coin.id, pairsOf(coin.id, coin.geckoId, coin.name));
      result.decimals[coin.id] = coin.decimals;
    }
    if (coin.retired !== undefined || (at !== undefined && at <= keep)) continue;
    const why = excluded(coin.geckoId)
      ? 'excluded'
      : at !== undefined
        ? `position ${at}`
        : market === undefined
          ? `beyond position ${ranked.length}`
          : 'not listed';
    result.retire.push({ id: coin.id, date: today, why });
  }

  // A confirmation is applied or reported, never ignored without a line.
  const coins = new Set([...current.map((coin) => coin.id), ...result.enter.map((entry) => entry.coin.id)]);
  for (const { id, symbols } of overrides.bitstamp) {
    const coin = !coins.has(id)
      ? 'neither in the catalogue nor entering'
      : heldCode(id) !== null
        ? 'whose ticker a person settles first'
        : null;
    if (coin !== null) {
      const confirms = `tools/catalogue/overrides.json confirms bitstamp’s ${symbols.join(', ')}`;
      result.needsHuman.push(`${id}: ${confirms} for a coin ${coin}; nothing is recorded`);
      continue;
    }
    for (const symbol of symbols) {
      const own = (l: Listing) => l.symbol === symbol && QUOTES.includes(l.quote) && code(l.base) === id;
      if (snapshot.listings.bitstamp.some(own)) continue;
      result.needsHuman.push(
        `${id}: bitstamp lists no EUR or USD pair ${symbol} with the base ${id}; nothing is recorded for it`,
      );
    }
  }
  return result;
}

/** The catalogue the proposal leads to, in ticker order (the content PR's `coins.json`). */
export function apply(current: readonly ContentCoin[], proposal: Proposal): ContentCoin[] {
  const retire = new Map(proposal.retire.map((entry) => [entry.id, entry.date]));
  const restore = new Set(proposal.restore.map((entry) => entry.id));
  const next = current.map((coin): ContentCoin => {
    const { retired: _, ...open } = coin;
    if (restore.has(coin.id)) return open;
    const date = retire.get(coin.id);
    return date === undefined ? coin : { ...coin, retired: date };
  });
  return [...next, ...proposal.enter.map((entry) => entry.coin)].sort((a, b) => (a.id < b.id ? -1 : 1));
}
