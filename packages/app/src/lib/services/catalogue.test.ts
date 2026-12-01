import { catalogueOf } from '@proofofcalm/content';
import {
  type CalendarDate,
  type CoinId,
  type EntityId,
  type Instant,
  importPrototype,
  type Plan,
  PlanSchema,
} from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { listedCoin, listedForPlan } from './catalogue';

// A stored plan coin reads as the catalogue's coin only under the catalogue's CoinGecko id for its ticker
// (docs/DOMAIN.md §3.11). ETH under another id stands for a ticker the catalogue later gives to another coin, as
// LIT, Litentry in a prototype file, becomes Lighter (ADR-0052's Reading of 2026-11-30); KAS for one it lists
// under no coin yet. Neither stored value changes: the check reads the plan as it is stored. The tests pass their own
// catalogue of BTC and ETH, so a review that adds KAS to coins.json changes none of them.
const { COINS: CATALOGUE } = catalogueOf([
  { id: 'BTC', name: 'Bitcoin', geckoId: 'bitcoin', decimals: 8 },
  { id: 'ETH', name: 'Ethereum', geckoId: 'ethereum', decimals: 6 },
]);
const listed = (plan: Parameters<typeof listedForPlan>[0], coin: CoinId) => listedForPlan(plan, coin, CATALOGUE);
const ID = '00000000-0000-4000-8000-000000000001' as EntityId;
const prototypeCoin = (id: string, gecko: string) => ({ id, name: id, gecko, dec: 6, color: '#2a78d6' });
const purchase = (n: number, coin: string) => ({
  id: `p${n}`,
  kind: 'dca',
  date: '2026-02-01',
  coin,
  eur: 100,
  units: 1,
});

function imported(coins: readonly ReturnType<typeof prototypeCoin>[]): Plan {
  const file = {
    version: 4,
    settings: { base: 'EUR', monthly: 300, firstBuy: '2026-01-05', coins, split: { BTC: 50, ETH: 30, KAS: 20 } },
    purchases: coins.map((coin, n) => purchase(n, coin.id)),
  };
  const result = importPrototype(file, {
    planId: ID,
    country: 'PT',
    countryRuleVersion: 1,
    ids: coins.map((_, n) => `00000000-0000-4000-8000-00000000001${n}` as EntityId),
    now: '2026-11-30T10:00:00.000Z' as Instant,
    today: '2026-11-30' as CalendarDate,
  });
  if (!result.ok) throw new Error(result.error.code);
  return result.value.plan;
}

describe('listedForPlan', () => {
  const plan = imported([
    prototypeCoin('BTC', 'bitcoin'),
    prototypeCoin('ETH', 'other'),
    prototypeCoin('KAS', 'kaspa'),
  ]);

  it('keeps the file’s CoinGecko ids in the stored plan, which reads forward unchanged', () => {
    expect(plan.coins.map((coin) => [coin.id, coin.geckoId])).toEqual([
      ['BTC', 'bitcoin'],
      ['ETH', 'other'],
      ['KAS', 'kaspa'],
    ]);
    expect(PlanSchema.parse(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
  });

  it('lists a catalogue plan coin as before, and a ticker under another id as it lists one outside the catalogue', () => {
    expect((['BTC', 'ETH', 'KAS'] as CoinId[]).map((coin) => listed(plan, coin))).toEqual([true, false, false]);
  });

  it('reads a coin whose entries stay after it left the plan by its ticker alone', () => {
    expect(listed({ coins: [] }, 'ETH' as CoinId)).toBe(true);
    expect(listed({ coins: [] }, 'KAS' as CoinId)).toBe(false);
  });
});

describe('listedCoin', () => {
  it('gives the coin the catalogue lists under a ticker, and none for a ticker it lacks', () => {
    expect(listedCoin('ETH' as CoinId, CATALOGUE)?.name).toBe('Ethereum');
    expect(listedCoin('KAS' as CoinId, CATALOGUE)).toBeUndefined();
  });

  it('reads coins.json by default, where LIT is Lighter (ADR-0052’s Reading of 2026-11-30)', () => {
    expect(listedCoin('LIT' as CoinId)).toMatchObject({ name: 'Lighter', geckoId: 'lighter' });
  });
});
