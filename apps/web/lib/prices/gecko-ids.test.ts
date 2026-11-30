import { COINS } from '@proofofcalm/content';
import type { PriceSnapshot } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { geckoIdsOf } from './gecko-ids';

const priced = (...coins: string[]) =>
  Object.fromEntries(coins.map((coin) => [coin, { EUR: '1' }])) as PriceSnapshot['prices'];

describe('geckoIdsOf (docs/DOMAIN.md §3.11, ADR-0052)', () => {
  it("names each priced ticker's catalogue coin: LIT is Lighter", () => {
    expect(geckoIdsOf(priced('BTC', 'LIT'))).toStrictEqual({ BTC: 'bitcoin', LIT: 'lighter' });
  });

  it('names only the priced coins, and none outside the catalogue', () => {
    expect(geckoIdsOf(priced())).toStrictEqual({});
    expect(geckoIdsOf(priced('ETH', 'NOPE'))).toStrictEqual({ ETH: 'ethereum' });
  });

  it('names every catalogue coin by its own id when all are priced', () => {
    const ids = geckoIdsOf(priced(...COINS.map((coin) => coin.id)));
    expect(ids).toStrictEqual(Object.fromEntries(COINS.map((coin) => [coin.id, coin.geckoId])));
  });
});
