import { describe, expect, it } from 'vitest';
import { date, instant } from '../../test/builders';
import record from '../../test/fixtures/page-record-v1.json';
import { PreviousBuildPlanSchema, previousBuildBackupGate } from '../../test/previous-build';
import type { CalendarDate } from '../dates/calendar';
import { compare, type Money, plus, type Units } from '../money/decimal';
import { actionsNow, slotStatuses } from '../plan/statuses';
import { BackupFileSchema } from '../schema/backup';
import type { Coin } from '../schema/coin';
import type { CoinId, EntityId } from '../schema/ids';
import { planIssues } from '../schema/plan';
import { readBackup } from './backup';
import { type PageCountry, type PagePurchase, pageBackup } from './page-file';

const coin = (id: string, name: string, geckoId: string, decimals: number): Coin => ({
  id: id as CoinId,
  name,
  geckoId,
  decimals,
});

/** The record's coins as the page lists them (synthetic copies of packages/content/coins.json's). */
const COINS: readonly Coin[] = [
  coin('BTC', 'Bitcoin', 'bitcoin', 8),
  coin('ETH', 'Ethereum', 'ethereum', 6),
  coin('SOL', 'Solana', 'solana', 4),
  coin('ADA', 'Cardano', 'cardano', 2),
  coin('XRP', 'XRP', 'ripple', 2),
  coin('DOT', 'Polkadot', 'polkadot', 3),
  coin('LINK', 'Chainlink', 'chainlink', 4),
  coin('AVAX', 'Avalanche', 'avalanche-2', 4),
  coin('ATOM', 'Cosmos', 'cosmos', 3),
  coin('LTC', 'Litecoin', 'litecoin', 4),
  coin('DOGE', 'Dogecoin', 'dogecoin', 2),
  coin('BNB', 'BNB', 'binancecoin', 4),
  coin('TRX', 'TRON', 'tron', 2),
  coin('XLM', 'Stellar', 'stellar', 2),
  coin('ALGO', 'Algorand', 'algorand', 1),
  coin('FIL', 'Filecoin', 'filecoin', 2),
  coin('NEAR', 'NEAR', 'near', 3),
  coin('UNI', 'Uniswap', 'uniswap', 3),
  coin('AAVE', 'Aave', 'aave', 4),
  coin('ETC', 'Ethereum Classic', 'ethereum-classic', 3),
  coin('HBAR', 'Hedera', 'hedera-hashgraph', 1),
  coin('ICP', 'Internet Computer', 'internet-computer', 3),
];

const VENUES = { kraken: 'Kraken', 'trade-republic': 'Trade Republic' } as const;

type StoredPurchase = (typeof record.purchases)[number] & {
  readonly from?: keyof typeof VENUES;
  readonly fee?: string;
};

/** A stored purchase as the island hands it over: the venue named for the file it came from, no fee as null. */
const asPagePurchase = (stored: StoredPurchase): PagePurchase => ({
  id: stored.id as EntityId,
  coin: stored.coin as CoinId,
  paid: stored.paid as Money,
  fee: (stored.fee ?? null) as Money | null,
  date: stored.date as CalendarDate,
  units: stored.units as Units | null,
  estimated: stored.estimated,
  venue: stored.from === undefined ? null : VENUES[stored.from],
});

const PURCHASES = (record.purchases as readonly StoredPurchase[]).map(asPagePurchase);
const PT: PageCountry = { code: 'PT', ruleVersion: 2, holdingRule: { kind: 'days', days: 365, effect: 'exempt' } };
const now = instant('2026-12-09T10:00:00+00:00');
const FIRST_DAY = date('2025-01-06');
/** The latest purchase with units; a later-dated one without units is left out. */
const LAST_DAY = date('2026-04-01');

function written(purchases: readonly PagePurchase[] = PURCHASES) {
  const result = pageBackup({ purchases, country: PT, coins: COINS, now });
  if (!result.ok) throw new Error(`pageBackup refused: ${result.error.code}`);
  return result.value;
}

/** The record file as the app reads it: the written file through JSON, then `readBackup`. */
function restored(purchases: readonly PagePurchase[] = PURCHASES) {
  const read = readBackup(JSON.parse(JSON.stringify(written(purchases).file)));
  if (!read.ok) throw new Error(`readBackup refused: ${JSON.stringify(read.error)}`);
  return read.value;
}

describe('pageBackup', () => {
  it("reads forward: the page's record file passes readBackup and BackupFileSchema", () => {
    const file = restored();
    expect(BackupFileSchema.safeParse(file).success).toBe(true);
    expect(file.plan.payCurrency).toBe('EUR');
    expect(file.plan.country).toBe('PT');
    expect(file.plan.countryRuleVersion).toBe(2);
    expect(file.entries.map((entry) => entry.id)).toEqual(
      PURCHASES.filter((purchase) => purchase.units !== null).map((purchase) => purchase.id),
    );
  });

  it('the written version is at most 4, so earlier builds import it', () => {
    const { file } = written();
    expect(file.schemaVersion).toBeLessThanOrEqual(4);
    expect(previousBuildBackupGate(file)).toBeNull();
    expect(PreviousBuildPlanSchema.safeParse(file.plan).success).toBe(true);
  });

  it('a 21-coin record keeps 20 in the plan', () => {
    const file = restored(PURCHASES.filter((purchase) => purchase.coin !== 'ICP'));
    const plan = file.plan.coins.map((each) => each.id);
    expect(plan).toEqual([
      ...['BTC', 'ETH', 'SOL', 'XRP', 'DOT', 'LINK', 'AVAX', 'ATOM', 'LTC', 'DOGE'],
      ...['BNB', 'TRX', 'XLM', 'ALGO', 'FIL', 'NEAR', 'UNI', 'AAVE', 'ETC', 'ADA'],
    ]);
    expect(Object.values(file.plan.split)).toEqual(Array.from({ length: 20 }, () => '5'));
    expect(file.entries.filter((entry) => entry.coin === 'HBAR')).toHaveLength(1);
    expect(restored().plan.coins.map((each) => each.id)).toEqual(plan);
  });

  it('splits the plan equally to four decimals, the parts summing to 100', () => {
    const three = PURCHASES.filter((purchase) => purchase.date === FIRST_DAY && purchase.units !== null);
    expect(restored(three).plan.split).toEqual({ BTC: '33.3334', ETH: '33.3333', SOL: '33.3333' });
  });

  it('units null left out and counted', () => {
    const { file, leftOut } = written();
    expect(leftOut).toBe(2);
    const ids = new Set(file.entries.map((entry) => entry.id));
    expect(ids.has('00000000-0000-4000-8000-000000000004' as EntityId)).toBe(false);
    expect(ids.has('00000000-0000-4000-8000-000000000025' as EntityId)).toBe(false);
  });

  it('amount + fee = paid', () => {
    const { entries } = restored();
    for (const purchase of PURCHASES.filter((each) => each.units !== null)) {
      const entry = entries.find((each) => each.id === purchase.id);
      expect(entry?.fee).toBe(purchase.fee);
      expect(compare(plus(entry?.amount as Money, purchase.fee ?? ('0' as Money)), purchase.paid)).toBe(0);
    }
  });

  it("keeps each purchase's units, source and venue, the first day's as the starting amount", () => {
    const { plan, entries } = restored();
    const byId = (value: string) => entries.find((entry) => entry.id === value);
    expect(byId('00000000-0000-4000-8000-000000000001')).toMatchObject({ source: 'manual', venue: null, kind: 'lump' });
    expect(byId('00000000-0000-4000-8000-000000000002')).toMatchObject({ source: 'one-tap', units: '0.1' });
    expect(byId('00000000-0000-8000-8000-000000000103')).toMatchObject({ source: 'import-csv', venue: 'Kraken' });
    expect(byId('00000000-0000-8000-8000-000000000105')).toMatchObject({ venue: 'Trade Republic', kind: 'extra' });
    expect(entries.filter((entry) => entry.kind === 'lump')).toHaveLength(3);
    expect(entries.every((entry) => entry.slot === null && entry.deletedAt === null)).toBe(true);
    // 500 + 300 + 99.997, to the cent upward, so a starting amount above 0 is never 0.
    expect(plan.startingAmount).toBe('900');
    expect(plan).toMatchObject({
      monthlyAmount: '0',
      firstBuy: FIRST_DAY,
      lastBuy: FIRST_DAY,
      endedBuyingOn: FIRST_DAY,
    });
    expect(plan).toMatchObject({ riskAcknowledgedAt: null, why: '', templateId: null, sellWindow: null });
  });

  it("the plan's buying ends on the latest kept purchase's date, with lastBuy equal to endedBuyingOn", () => {
    const [first] = PURCHASES as [PagePurchase];
    const later = { ...first, id: '00000000-0000-4000-8000-000000000098' as EntityId, date: date('2026-06-01') };
    const { plan } = restored([...PURCHASES, { ...later, units: null }]);
    expect(plan).toMatchObject({ firstBuy: FIRST_DAY, lastBuy: LAST_DAY, endedBuyingOn: LAST_DAY, buyDay: 6 });
  });

  it('planIssues is empty and slotStatuses holds no due or missed slot', () => {
    const { plan, entries } = restored();
    expect(planIssues(plan)).toEqual([]);
    const between = [date('2025-02-06'), date('2025-06-28'), date('2025-12-31'), date('2026-03-02')];
    const after = [LAST_DAY, date('2026-04-02'), date('2026-05-06'), date('2026-12-09'), date('2028-02-29')];
    for (const today of [FIRST_DAY, ...between, ...after]) {
      expect(slotStatuses(plan, entries, today)).toEqual([]);
      expect(actionsNow(plan, entries, today)).toEqual([]);
    }
  });

  it('refuses a record without a purchase that has units, or with a coin the list lacks', () => {
    const none = PURCHASES.filter((purchase) => purchase.units === null);
    expect(pageBackup({ purchases: none, country: PT, coins: COINS, now })).toEqual({
      ok: false,
      error: { code: 'no-purchases' },
    });
    const short = COINS.filter((each) => each.id !== 'ICP');
    expect(pageBackup({ purchases: PURCHASES, country: PT, coins: short, now })).toEqual({
      ok: false,
      error: { code: 'unknown-coin' },
    });
  });

  it('leaves out and counts a purchase no entry can hold and a second purchase under one id', () => {
    const [first] = PURCHASES as [PagePurchase];
    const allFee = { ...first, id: '00000000-0000-4000-8000-000000000099' as EntityId, fee: first.paid };
    const { file, leftOut } = written([...PURCHASES, allFee, { ...first, date: date('2026-05-01') }]);
    expect(leftOut).toBe(4);
    expect(file.entries).toHaveLength(23);
  });
});
