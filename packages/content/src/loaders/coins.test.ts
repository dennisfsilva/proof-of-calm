import { CoinSchema } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { COINS, catalogueOf, OFFERED, RETIRED } from './coins.ts';

describe('COINS (ADR-0036)', () => {
  it('keep the 26 coins the price route quoted from apps/web, ticker and CoinGecko id unchanged', () => {
    expect(COINS.map((coin) => `${coin.id}:${coin.geckoId}`)).toEqual(
      expect.arrayContaining([
        'AAVE:aave',
        'ADA:cardano',
        'ARB:arbitrum',
        'ATOM:cosmos',
        'AVAX:avalanche-2',
        'BNB:binancecoin',
        'BTC:bitcoin',
        'DOGE:dogecoin',
        'DOT:polkadot',
        'ETH:ethereum',
        'HYPE:hyperliquid',
        'LINK:chainlink',
        'LTC:litecoin',
        'NEAR:near',
        'OP:optimism',
        'PEPE:pepe',
        'POL:polygon-ecosystem-token',
        'RENDER:render-token',
        'SOL:solana',
        'SUI:sui',
        'TAO:bittensor',
        'TON:the-open-network',
        'TRX:tron',
        'UNI:uniswap',
        'XLM:stellar',
        'XRP:ripple',
      ]),
    );
  });

  it('are the 101 coins of the first review (2026-11-30), in ticker order', () => {
    const ids = COINS.map((coin) => coin.id);
    expect(ids).toHaveLength(101);
    expect(ids).toEqual([...ids].sort());
  });

  it('are valid coins for a plan, with the decimals of docs/DESIGN.md §5 for the four of the templates', () => {
    for (const coin of COINS) expect(CoinSchema.parse(coin)).toEqual(coin);
    const decimals = Object.fromEntries(COINS.map((coin) => [coin.id, coin.decimals]));
    expect([decimals.BTC, decimals.ETH, decimals.SOL, decimals.LINK]).toEqual([8, 6, 4, 4]);
  });

  it('are offered in full while no coin is retired', () => {
    expect(OFFERED).toEqual(COINS);
    expect(RETIRED.size).toBe(0);
  });
});

describe('catalogueOf (ADR-0052: retired, not removed)', () => {
  const catalogue = catalogueOf([
    { id: 'BTC', name: 'Bitcoin', geckoId: 'bitcoin', decimals: 8 },
    { id: 'OLD', name: 'Old', geckoId: 'old', decimals: 2, retired: '2026-11-30' },
  ]);

  it('keeps a retired coin in COINS, stripped of the mark, so core’s strict CoinSchema takes it', () => {
    expect(catalogue.COINS.map((coin) => coin.id)).toEqual(['BTC', 'OLD']);
    for (const coin of catalogue.COINS) expect(CoinSchema.parse(coin)).toEqual(coin);
  });

  it('leaves a retired coin out of OFFERED and maps it to its date in RETIRED', () => {
    expect(catalogue.OFFERED.map((coin) => coin.id)).toEqual(['BTC']);
    expect([...catalogue.RETIRED]).toEqual([['OLD', '2026-11-30']]);
  });
});
