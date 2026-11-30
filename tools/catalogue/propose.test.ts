import type { ContentCoin } from '@proofofcalm/content';
import { describe, expect, it } from 'vitest';

import { apply, decimalsFor, type Listing, type Overrides, type Pairs, propose, type Snapshot } from './propose.ts';

// A synthetic market: each coin a CoinGecko id, listed on Kraken under its symbol against EUR unless the
// spec says otherwise (`null` for no listing), with a made-up last price that only the decimals rule reads.
type Spec = {
  id: string;
  symbol?: string;
  name?: string;
  kraken?: string | null;
  bitstamp?: string;
  bitstampName?: string;
  price?: string;
  listing?: Partial<Listing>;
};

function snapshot(specs: readonly Spec[], categories: readonly string[] = []): Snapshot {
  const out: Snapshot = {
    markets: [],
    categories: new Set(categories),
    tickers: { kraken: new Map(), bitstamp: new Map() },
    listings: { kraken: [], bitstamp: [] },
    prices: { kraken: new Map(), bitstamp: new Map() },
  };
  const markets: Snapshot['markets'][number][] = [];
  const listings = { kraken: [] as Listing[], bitstamp: [] as Listing[] };
  for (const spec of specs) {
    const symbol = spec.symbol ?? spec.id.toUpperCase();
    markets.push({ id: spec.id, symbol: symbol.toLowerCase(), name: spec.name ?? spec.id });
    const kraken = spec.kraken === undefined ? symbol : spec.kraken;
    if (kraken !== null) {
      const listing = { base: kraken, quote: 'EUR', symbol: `${kraken}EUR`, active: true, ...spec.listing };
      listings.kraken.push(listing);
      (out.tickers.kraken as Map<string, string[]>).set(spec.id, [kraken]);
      (out.prices.kraken as Map<string, string>).set(listing.symbol, spec.price ?? '1.5');
    }
    if (spec.bitstamp !== undefined) {
      const symbolOf = (quote: string) => `${spec.bitstamp}${quote}`.toLowerCase();
      for (const quote of ['EUR', 'USD']) {
        listings.bitstamp.push({
          base: spec.bitstamp,
          quote,
          symbol: symbolOf(quote),
          active: true,
          name: spec.bitstampName,
        });
      }
      (out.tickers.bitstamp as Map<string, string[]>).set(spec.id, [spec.bitstamp]);
      (out.prices.bitstamp as Map<string, string>).set(symbolOf('EUR'), spec.price ?? '1.5');
    }
  }
  return { ...out, markets, listings };
}

const coin = (id: string, extra: Partial<ContentCoin> = {}): ContentCoin => ({
  id,
  name: id.toLowerCase(),
  geckoId: id.toLowerCase(),
  decimals: 2,
  ...extra,
});
const none: Overrides = { keep: [], exclude: [], bitstamp: [] };
const today = '2026-11-30';
const options = { size: 3, keep: 4, today };
const many = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `c${index + 1}` }));
const ids = (entries: readonly { coin: ContentCoin }[]) => entries.map((entry) => entry.coin.id);

describe('propose: the eligible listed coins (ADR-0052, S2 and S6)', () => {
  it('leaves out a coin in an exclusion category or on the hand list, and keeps one the hand list keeps', () => {
    const overrides: Overrides = {
      keep: [{ geckoId: 'spx', reason: 'listed by Kraken' }],
      exclude: [{ geckoId: 'c2', reason: 'a fund' }],
      bitstamp: [],
    };
    const result = propose(snapshot([{ id: 'usdx' }, { id: 'spx' }, ...many(4)], ['usdx', 'spx']), [], {}, overrides, {
      ...options,
      keep: 3,
    });
    expect(result.enter.map((entry) => `${entry.position} ${entry.coin.id}`)).toEqual(['1 SPX', '2 C1', '3 C3']);
    const excluded = propose(snapshot([{ id: 'usdx' }, ...many(4)], ['usdx']), [], {}, none, options);
    expect(ids(excluded.enter)).toEqual(['C1', 'C2', 'C3']);
  });

  it('counts a pair only when it is online or Enabled and quoted in EUR or USD', () => {
    const specs = [
      { id: 'off', listing: { active: false } },
      { id: 'gbp', listing: { quote: 'GBP' } },
      { id: 'usd', listing: { quote: 'USD', symbol: 'USDUSD' } },
      ...many(3),
    ];
    const result = propose(snapshot(specs), [], {}, none, options);
    expect(ids(result.enter)).toEqual(['USD', 'C1', 'C2']);
    expect(result.pairs.USD).toEqual({ kraken: { USD: 'USDUSD' } });
  });

  it('takes a listing only where CoinGecko’s tickers name the coin and the exchange’s own listing holds it', () => {
    const market = snapshot([{ id: 'ghost' }, ...many(4)]);
    const unconfirmed = { ...market, tickers: { ...market.tickers, kraken: new Map([['c1', ['C1']]]) } };
    expect(() => propose(unconfirmed, [], {}, none, options)).toThrow(/1 eligible listed coins, fewer than 4/);
    const unlisted = { ...market, listings: { ...market.listings, kraken: market.listings.kraken.slice(1) } };
    expect(ids(propose(unlisted, [], {}, none, options).enter)).toEqual(['C1', 'C2', 'C3']);
  });

  it('writes no pair whose exchange code differs from the ticker, and says so; a note in parentheses is no drift', () => {
    const specs = [
      { id: 'the-open-network', symbol: 'GRAM', name: 'Gram (prev. Toncoin)', kraken: 'TON', bitstamp: 'GRAM' },
      { id: 'lighter', symbol: 'LIT', name: 'Lighter', kraken: 'LIGHTER', bitstamp: 'LIT', bitstampName: 'Lighter' },
      { id: 'polygon-ecosystem-token', symbol: 'POL', name: 'POL (ex-MATIC)', kraken: 'POL' },
      ...many(1),
    ];
    const ton = coin('TON', { name: 'Toncoin', geckoId: 'the-open-network' });
    const pairs: Pairs = { TON: { kraken: { EUR: 'TONEUR' } } };
    const pol = coin('POL', { name: 'POL', geckoId: 'polygon-ecosystem-token' });
    const result = propose(snapshot(specs), [pol, ton], pairs, none, options);
    expect(result.needsHuman).toEqual([
      'TON: bitstamp lists it as GRAM (grameur, gramusd); add the pairs by hand if they are the same asset',
      'LIT: kraken lists it as LIGHTER (LIGHTEREUR); add the pairs by hand if they are the same asset',
    ]);
    expect(result.pairs.TON).toEqual({ kraken: { EUR: 'TONEUR' } });
    expect(result.pairs.LIT).toEqual({ bitstamp: { EUR: 'liteur', USD: 'litusd' } });
    expect(result.enter[0]).toEqual({
      position: 2,
      coin: coin('LIT', { name: 'Lighter', geckoId: 'lighter', decimals: 3 }),
      bitstamp: 'Lighter',
    });
    expect(result.drift).toEqual(['TON: CoinGecko now gives GRAM, “Gram (prev. Toncoin)”']);
  });
});

describe('propose: Bitstamp markets CoinGecko does not map, matched by description (ADR-0052, S6)', () => {
  // Aptos enters through Kraken, Sui is in the catalogue; CoinGecko's Bitstamp tickers name neither.
  const market = (description = 'Aptos', active = true) => {
    const specs = [
      { id: 'aptos', symbol: 'APT', name: 'Aptos', bitstamp: 'APT', bitstampName: description },
      { id: 'sui', symbol: 'SUI', name: 'Sui', bitstamp: 'SUI', bitstampName: 'Sui' },
      ...many(3),
    ];
    const out = snapshot(specs);
    for (const id of ['aptos', 'sui']) (out.tickers.bitstamp as Map<string, string[]>).delete(id);
    for (const listing of out.listings.bitstamp) if (listing.symbol === 'aptusd') listing.active = active;
    return out;
  };
  const current = [coin('SUI', { name: 'Sui', geckoId: 'sui' })];
  const confirm = (...bitstamp: Overrides['bitstamp']): Overrides => ({ ...none, bitstamp });
  const apt = { id: 'APT', symbols: ['apteur', 'aptusd'], reason: 'Bitstamp describes both as Aptos' };
  const line = (id: string, symbols: string, name: string, gecko: string) =>
    `${id}: bitstamp lists ${symbols} as “${name}”, a market CoinGecko does not map to ${gecko}; ` +
    'confirm the pairs under bitstamp in tools/catalogue/overrides.json if they are the same asset';

  it('names a same-ticker, same-name market for a person and records no Bitstamp pair', () => {
    const result = propose(market(), current, {}, none, options);
    expect(ids(result.enter)).toEqual(['APT', 'C1']);
    expect(result.needsHuman).toEqual([
      line('APT', 'apteur, aptusd', 'Aptos', 'aptos'),
      line('SUI', 'suieur, suiusd', 'Sui', 'sui'),
    ]);
    expect(result.pairs.APT).toEqual({ kraken: { EUR: 'APTEUR' } });
    expect(result.pairs.SUI).toEqual({ kraken: { EUR: 'SUIEUR' } });
  });

  it('records the pairs a confirmation in overrides.json names', () => {
    const result = propose(market(), current, {}, confirm(apt), options);
    expect(result.needsHuman).toEqual([line('SUI', 'suieur, suiusd', 'Sui', 'sui')]);
    expect(result.pairs.APT).toEqual({ kraken: { EUR: 'APTEUR' }, bitstamp: { EUR: 'apteur', USD: 'aptusd' } });
  });

  it('matches nothing when Bitstamp’s description differs from the name', () => {
    const result = propose(market('Aptos Classic'), current, {}, none, options);
    expect(result.needsHuman).toEqual([line('SUI', 'suieur, suiusd', 'Sui', 'sui')]);
    expect(result.pairs.APT).toEqual({ kraken: { EUR: 'APTEUR' } });
  });

  it('drops a confirmed symbol that is not active', () => {
    const result = propose(market('Aptos', false), current, {}, confirm(apt), options);
    expect(result.needsHuman).toEqual([line('SUI', 'suieur, suiusd', 'Sui', 'sui')]);
    expect(result.pairs.APT).toEqual({ kraken: { EUR: 'APTEUR' }, bitstamp: { EUR: 'apteur' } });
  });

  it('leaves a Kraken-held code to a person first, confirmed or not (ADR-0056)', () => {
    const specs = [{ id: 'terra-luna-2', symbol: 'LUNA', name: 'Terra', bitstamp: 'LUNA', bitstampName: 'Terra' }];
    const luna = snapshot([...specs, ...many(4)]);
    (luna.tickers.bitstamp as Map<string, string[]>).delete('terra-luna-2');
    const held = 'the ticker LUNA is a Kraken code the import gives to a plan that holds LUNA; settle it by hand';
    expect(propose(luna, [], {}, none, options).needsHuman).toEqual([`position 1, terra-luna-2: ${held}`]);
    const confirmed = propose(luna, [], {}, confirm({ ...apt, id: 'LUNA', symbols: ['lunaeur'] }), options);
    expect(confirmed.needsHuman).toEqual([
      `position 1, terra-luna-2: ${held}`,
      'LUNA: tools/catalogue/overrides.json confirms bitstamp’s lunaeur for a coin neither in the catalogue nor ' +
        'entering; nothing is recorded',
    ]);
    expect(confirmed.pairs.LUNA).toBeUndefined();
  });

  it('reports a confirmation for an unknown coin or of a symbol Bitstamp does not list, and applies neither', () => {
    const overrides = confirm({ ...apt, symbols: ['apteur', 'apteur2', 'suiusd'] }, { ...apt, id: 'NOPE' });
    const result = propose(market(), current, {}, overrides, options);
    expect(result.needsHuman).toEqual([
      line('APT', 'aptusd', 'Aptos', 'aptos'),
      line('SUI', 'suieur, suiusd', 'Sui', 'sui'),
      'APT: bitstamp lists no EUR or USD pair apteur2 with the base APT; nothing is recorded for it',
      'APT: bitstamp lists no EUR or USD pair suiusd with the base APT; nothing is recorded for it',
      'NOPE: tools/catalogue/overrides.json confirms bitstamp’s apteur, aptusd for a coin neither in the ' +
        'catalogue nor entering; nothing is recorded',
    ]);
    expect(result.pairs.APT).toEqual({ kraken: { EUR: 'APTEUR' }, bitstamp: { EUR: 'apteur' } });
    expect(result.pairs.NOPE).toBeUndefined();
  });
});

describe('propose: the cut and the margin (S2, S7)', () => {
  it('enters the first `size`, keeps a coin at positions size + 1 to keep, and retires one beyond with today’s date', () => {
    const current = [coin('C4'), coin('C5')];
    const result = propose(snapshot(many(6)), current, {}, none, options);
    expect(ids(result.enter)).toEqual(['C1', 'C2', 'C3']);
    expect(result.retire).toEqual([{ id: 'C5', date: today, why: 'position 5' }]);
    expect(result.restore).toEqual([]);
  });

  it('retires a delisted or newly excluded coin at once, and restores a retired one back within `size`', () => {
    const current = [coin('C1', { retired: '2026-08-30' }), coin('C2'), coin('GONE'), coin('USDX')];
    const result = propose(
      snapshot([...many(5), { id: 'gone', kraken: null }, { id: 'usdx' }], ['usdx']),
      current,
      {},
      none,
      options,
    );
    expect(result.restore).toEqual([{ id: 'C1', position: 1 }]);
    expect(result.retire).toEqual([
      { id: 'GONE', date: today, why: 'not listed' },
      { id: 'USDX', date: today, why: 'excluded' },
    ]);
  });

  it('keeps an existing coin’s decimals and applies the rule to an entering one; reads XBT and XDG as BTC and DOGE', () => {
    const specs = [
      { id: 'bitcoin', symbol: 'BTC', kraken: 'XBT', price: '80000.5' },
      { id: 'dogecoin', symbol: 'DOGE', kraken: 'XDG', price: '0.15' },
      { id: 'ethereum', symbol: 'ETH', price: '2500' },
      ...many(1),
    ];
    const result = propose(snapshot(specs), [coin('ETH', { geckoId: 'ethereum', decimals: 6 })], {}, none, options);
    expect(result.decimals).toEqual({ BTC: 7, DOGE: 2, ETH: 6 });
    expect(result.pairs.BTC).toEqual({ kraken: { EUR: 'XBTEUR' } });
    expect(result.pairs.DOGE).toEqual({ kraken: { EUR: 'XDGEUR' } });
    expect(result.needsHuman).toEqual([]);
  });

  it('writes no coin with an invalid ticker, a duplicate symbol or an invisible character, and names each', () => {
    const specs = [
      { id: 'meme', symbol: '币安人生', kraken: 'MEME' },
      { id: 'usdf-a', symbol: 'USDF' },
      { id: 'usdf-b', symbol: 'USDF' },
      { id: 'stable', name: 'Stable​​' },
      ...many(4),
    ];
    const result = propose(snapshot(specs), [], {}, none, { ...options, size: 7, keep: 8 });
    expect(ids(result.enter)).toEqual(['C1', 'C2', 'C3']);
    expect(result.needsHuman).toEqual([
      'position 1, meme: the ticker 币安人生 is not 1 to 12 capitals and digits',
      'position 2, usdf-a: another listed coin also has the symbol USDF',
      'position 3, usdf-b: another listed coin also has the symbol USDF',
      'position 4, stable: its name holds an invisible character or a parenthesis; check the asset by hand, and if it' +
        ' belongs, add it with a plain name in the content PR that applies the review',
    ]);
  });

  it('neither enters nor restores a coin under a Kraken code the import reads as another coin (ADR-0056)', () => {
    const held = 'the ticker LUNA is a Kraken code the import gives to a plan that holds LUNA; settle it by hand';
    const entering = propose(snapshot([{ id: 'terra-luna-2', symbol: 'LUNA' }, ...many(4)]), [], {}, none, options);
    expect(entering.needsHuman).toEqual([`position 1, terra-luna-2: ${held}`]);
    expect(ids(entering.enter)).toEqual(['C1', 'C2']);
    expect(Object.keys(entering.pairs)).toEqual(['C1', 'C2']);

    const current = [coin('LUNA', { geckoId: 'terra-luna-2', retired: '2026-08-30' })];
    const settled = propose(snapshot([{ id: 'terra-luna-2', symbol: 'LUNA' }, ...many(4)]), current, {}, none, options);
    expect(settled.restore).toEqual([]);
    expect(settled.needsHuman).toEqual([`LUNA: ${held}`]);
  });

  it('neither enters nor pairs a new coin whose listed pairs have no price on either ticker (S6)', () => {
    const market = snapshot([{ id: 'c1' }, { id: 'quiet' }, ...many(4).slice(1)]);
    (market.prices.kraken as Map<string, string>).delete('QUIETEUR');
    const result = propose(market, [], {}, none, options);
    expect(result.needsHuman).toEqual(['position 2, QUIET: no listed pair has a price']);
    expect(ids(result.enter)).toEqual(['C1', 'C2']);
    expect(Object.keys(result.pairs)).toEqual(['C1', 'C2']);
  });

  it('pairs only coins of the catalogue it leads to, whatever needs a human (S6)', () => {
    const specs = [
      { id: 'meme', symbol: '币安人生', kraken: 'MEME' },
      { id: 'usdf-a', symbol: 'USDF' },
      { id: 'usdf-b', symbol: 'USDF' },
      { id: 'stable', name: 'Stable​​' },
      { id: 'wrapped', name: 'Wrapped (old) Coin' },
      { id: 'taken', symbol: 'C9' },
      { id: 'quiet' },
      { id: 'other-code', symbol: 'OTH', kraken: 'OTHX' },
      { id: 'half', symbol: 'HALF', kraken: 'HALFX', bitstamp: 'HALF' },
      ...many(10),
    ];
    const market = snapshot(specs);
    (market.prices.kraken as Map<string, string>).delete('QUIETEUR');
    const current = [coin('C9', { geckoId: 'elsewhere' }), coin('OLD', { retired: '2026-08-30' })];
    const result = propose(market, current, {}, none, { ...options, size: 12, keep: 14 });
    expect(result.needsHuman).toHaveLength(9);
    const catalogue = apply(current, result).map((entry) => entry.id);
    for (const id of Object.keys(result.pairs)) expect(catalogue, id).toContain(id);
    expect(result.pairs.HALF).toEqual({ bitstamp: { EUR: 'halfeur', USD: 'halfusd' } });
  });

  it('proposes nothing when run on its own output', () => {
    const market = snapshot([{ id: 'bitcoin', symbol: 'BTC', kraken: 'XBT', bitstamp: 'BTC' }, ...many(5)]);
    const current = [coin('C5'), coin('OLD', { retired: '2026-08-30' })];
    const first = propose(market, current, { OLD: { kraken: { EUR: 'OLDEUR' } } }, none, options);
    const second = propose(market, apply(current, first), first.pairs, none, options);
    expect([second.enter, second.retire, second.restore]).toEqual([[], [], []]);
    expect(second.pairs).toEqual(first.pairs);
  });
});

describe('decimalsFor (docs/DESIGN.md §5 rule 7)', () => {
  it('is the fewest decimals d, 0 to 8, at which 10^-d times the price is at most 0.01', () => {
    const cases = {
      '0.00001': 0,
      '0.01': 0,
      '0.0100001': 1,
      '0.1': 1,
      '1': 2,
      '1.5': 3,
      '10': 3,
      '100': 4,
      '1000000.1': 8,
    };
    for (const [price, decimals] of Object.entries(cases)) expect(decimalsFor(price), price).toBe(decimals);
  });
});
