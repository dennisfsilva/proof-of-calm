import { type CalendarDate, type Coin, type CoinId, type Instant, TR_COLUMNS } from '@proofofcalm/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type PageFileRead, readPageFile } from './file';
import { type KeepCountries, keepFile } from './keep-file';
import { PAGE_MAX_PURCHASES } from './limits';
import { type PageRecord, type Purchase, PurchaseSchema } from './record';

// The record page's file read (docs/DOMAIN.md §3.11, the record page's file read) over any text and over generated
// Trade Republic exports. Measured on 2026-12-09 alone: 9, 30, 8, 48 (the record file's, worst of three) and 202 ms, each under a sixth of Vitest's 5 s timeout,
// so CI's coverage run, about six times slower, stays inside it.
const RUNS = { numRuns: 100 };

const LISTED: ReadonlySet<string> = new Set(['BTC', 'ETH']);
const context = (record: PageRecord, timeZone = 'Europe/Lisbon') => ({
  listed: LISTED,
  record,
  timeZone,
  today: '2026-12-09' as CalendarDate,
});
const EMPTY: PageRecord = { v: 1, country: null, purchases: [] };
// Any instant the readers accept, years 0001 to 9999, which Intl names no calendar date for in some zones.
const accepted = fc
  .date({ min: new Date('0001-01-01T00:00:00.000Z'), max: new Date('9999-12-31T23:59:59.999Z'), noInvalidDate: true })
  .map((at) => at.toISOString());
// The zones furthest east and west of UTC, beside the page's own.
const zone = fc.constantFrom('Europe/Lisbon', 'Pacific/Kiritimati', 'Pacific/Pago_Pago');

const ROWS: Record<string, readonly [string, string, string, string, string]> = {
  buy: ['TRADING', 'BUY', 'CRYPTO', '', '-'],
  sell: ['TRADING', 'SELL', 'CRYPTO', '-', ''],
  fund: ['TRADING', 'BUY', 'FUND', '', '-'],
  cash: ['CASH', 'DEPOSIT', '', '', ''],
  receipt: ['DELIVERY', 'FREE_RECEIPT', 'CRYPTO', '', ''],
};
const row = fc.record({
  kind: fc.constantFrom(...Object.keys(ROWS)),
  symbol: fc.constantFrom('BTC', 'ETH', 'SOL', 'XF0RENDER015'),
  shares: fc.constantFrom('0.001', '0.00012345678912', '0'),
  amount: fc.constantFrom('50.00', '0.10', ''),
  fee: fc.constantFrom('-1.00', ''),
  currency: fc.constantFrom('EUR', 'USD'),
  datetime: fc.oneof(fc.constantFrom('2026-05-04T23:30:00Z', '2027-01-01T00:00:00Z', '2026-13-01T00:00:00Z'), accepted),
  id: fc.nat({ max: 12 }),
});
type Row = typeof row extends fc.Arbitrary<infer T> ? T : never;

function exportOf(rows: readonly Row[]): string {
  const lines = rows.map((each) => {
    const [category, type, assetClass, shares, amount] = ROWS[each.kind] as (typeof ROWS)[string];
    const cells: Record<string, string> = {
      datetime: each.datetime,
      category,
      type,
      asset_class: assetClass,
      symbol: assetClass === 'CRYPTO' ? each.symbol : '',
      shares: `${shares}${each.shares}`,
      amount: each.amount === '' ? '' : `${amount}${each.amount}`,
      fee: each.fee,
      currency: each.currency,
      transaction_id: `T${each.id}`,
    };
    return TR_COLUMNS.map((column) => cells[column] ?? '').join(',');
  });
  return [TR_COLUMNS.join(','), ...lines].join('\n');
}

// Kraken's euro buys of Bitcoin, the euro leg possibly 0 or below the coin fee's share, so an amount, paid less the fee,
// can come to 0 or below.
const krakenBuy = fc.record({
  cash: fc.constantFrom('-50.0000', '-0.0060', '-0.0000', '0.0000'),
  cashFee: fc.constantFrom('0.0000', '0.2600', '1.0000'),
  units: fc.constantFrom('0.0010000000', '0.00012345678912'),
  coinFee: fc.constantFrom('0.0000000000', '0.0009900000'),
});
type KrakenBuy = typeof krakenBuy extends fc.Arbitrary<infer T> ? T : never;

function ledgerOf(buys: readonly KrakenBuy[]): string {
  const leg = (id: string, ref: string, asset: string, amount: string, fee: string) =>
    `"${id}","${ref}","2026-05-04 08:15:30","trade","","currency","${asset === 'EUR' ? 'fiat' : 'crypto'}","${asset}","spot / main","${amount}","${fee}","0"`;
  const header = '"txid","refid","time","type","subtype","aclass","subclass","asset","wallet","amount","fee","balance"';
  return [
    header,
    ...buys.flatMap((buy, index) => [
      leg(`LE${index}`, `T${index}`, 'EUR', buy.cash, buy.cashFee),
      leg(`LB${index}`, `T${index}`, 'BTC', buy.units, buy.coinFee),
    ]),
  ].join('\n');
}

const NOW = '2026-12-09T10:00:00.000Z' as Instant;
const COINS: Coin[] = [
  { id: 'BTC' as CoinId, name: 'Bitcoin', geckoId: 'bitcoin', decimals: 8 },
  { id: 'ETH' as CoinId, name: 'Ethereum', geckoId: 'ethereum', decimals: 8 },
];
const COUNTRIES: KeepCountries = {
  PT: { code: 'PT', ruleVersion: 3, holdingRule: { kind: 'days', days: 365, effect: 'exempt' } },
  XX: { code: 'XX', ruleVersion: 1, holdingRule: { kind: 'none' } },
};

/** The read's laws:every purchase passes the schema, the cap holds, and the left-out count is the lines' union. */
function lawful(read: PageFileRead, given: PageRecord) {
  for (const each of read.record.purchases) expect(PurchaseSchema.safeParse(each).success).toBe(true);
  expect(read.record.purchases.length).toBeLessThanOrEqual(PAGE_MAX_PURCHASES);
  expect(read.record.purchases.length).toBe(given.purchases.length + read.added);
  expect(read.leftOutRows).toBe(new Set(read.leftOut.flatMap((item) => item.lines)).size);
  for (const item of read.leftOut) expect(item.lines).toEqual([...new Set(item.lines)].toSorted((a, b) => a - b));
}

const text = fc.oneof(
  fc.string(),
  fc.string().map((tail) => `${TR_COLUMNS.join(',')}\n${tail}`),
  fc.string().map((tail) => `txid,refid,time,type,subtype,aclass,asset,amount,fee,balance\n${tail}`),
);

describe('readPageFile (property)', () => {
  it('never throws on any text, and a read keeps its laws', () => {
    fc.assert(
      fc.property(text, (given) => {
        const read = readPageFile(given, context(EMPTY));
        if (read.ok) lawful(read.value, EMPTY);
      }),
      RUNS,
    );
  });

  it('reads a generated export lawfully, and a second read adds nothing', () => {
    fc.assert(
      fc.property(fc.array(row, { maxLength: 16 }), zone, (rows, timeZone) => {
        const first = readPageFile(exportOf(rows), context(EMPTY, timeZone));
        if (!first.ok) return;
        lawful(first.value, EMPTY);
        const again = readPageFile(exportOf(rows), context(first.value.record, timeZone));
        expect(again.ok && [again.value.added, again.value.already]).toEqual([0, first.value.added]);
      }),
      RUNS,
    );
  });

  it('reads a buy dated at any accepted instant in any zone, or leaves it out as unreadable', () => {
    const buy = {
      kind: 'buy',
      symbol: 'BTC',
      shares: '0.001',
      amount: '50.00',
      fee: '-1.00',
      currency: 'EUR',
      id: 0,
    } as const;
    fc.assert(
      fc.property(accepted, zone, (datetime, timeZone) => {
        const read = readPageFile(exportOf([{ ...buy, datetime }]), context(EMPTY, timeZone));
        expect(read.ok).toBe(true);
        if (!read.ok) return;
        lawful(read.value, EMPTY);
        if (read.value.added === 0) expect(read.value.leftOut).toEqual([{ group: 'unreadable', lines: [2] }]);
      }),
      RUNS,
    );
  });

  it('every purchase the read writes down becomes an entry EntrySchema accepts (keepFile leaves out none with units)', () => {
    fc.assert(
      fc.property(fc.array(row, { maxLength: 8 }), fc.array(krakenBuy, { maxLength: 8 }), (trades, buys) => {
        for (const text of [exportOf(trades), ledgerOf(buys)]) {
          const read = readPageFile(text, context(EMPTY));
          // An empty record writes no file (`no-purchases`).
          if (!read.ok || read.value.added === 0) continue;
          const file = keepFile(read.value.record, COINS, COUNTRIES, NOW);
          expect(file.ok && file.value.leftOut).toBe(0);
        }
      }),
      RUNS,
    );
  });

  it('never passes the cap, and a refusal leaves the record as it was', () => {
    const filler = (count: number): PageRecord => ({
      ...EMPTY,
      purchases: Array.from({ length: count }, (_, index) => ({
        id: `filler-${index}`,
        coin: 'BTC',
        paid: '1',
        date: '2026-01-01',
        units: '0.0001',
        estimated: false,
        krakenOnly: false,
        fromUsd: false,
      })) as Purchase[],
    });
    const near = fc.integer({ min: PAGE_MAX_PURCHASES - 8, max: PAGE_MAX_PURCHASES });
    fc.assert(
      fc.property(near, fc.array(row, { maxLength: 12 }), (count, rows) => {
        const record = filler(count);
        const read = readPageFile(exportOf(rows), context(record));
        expect(record.purchases).toHaveLength(count);
        if (read.ok) lawful(read.value, record);
        else if (read.error.code === 'too-many') expect(read.error.count).toBeGreaterThan(PAGE_MAX_PURCHASES);
      }),
      { numRuns: 50 },
    );
  });
});
