import { readFileSync } from 'node:fs';
import {
  type CalendarDate,
  type CoinId,
  decimal,
  type ExchangeFile,
  type LeftOutRow,
  type Money,
  plus,
  TR_COLUMNS,
  type Units,
} from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { KRAKEN_SYNTHETIC } from '../../../../../core/test/exchange/kraken-synthetic.expected';
import { TRADE_REPUBLIC_SYNTHETIC } from '../../../../../core/test/exchange/trade-republic-synthetic.expected';
import { epochMs, todayIn } from '../../../lib/adapters/clock';
import { fileId, LEFT_OUT_GROUPS, type LeftOutGroup, type PageFileRead, readPageFile } from './file';
import { PAGE_MAX_PURCHASES } from './limits';
import { type PageRecord, type Purchase, PurchaseSchema } from './record';

// The record page's file read (docs/DOMAIN.md §3.11, the record page's file read): an exchange's export, read by the
// core's readers, becomes the page's purchases and its left-out groups, on the device.

const fixture = (name: string) =>
  readFileSync(new URL(`../../../../../core/test/exchange/${name}`, import.meta.url), 'utf8');
const KRAKEN = fixture('kraken-synthetic-2025-12.csv');
const TRADE_REPUBLIC = fixture('trade-republic-synthetic.csv');

const ZONE = 'Europe/Lisbon';
const TODAY = '2026-12-09' as CalendarDate;
const LISTED: ReadonlySet<string> = new Set(['BTC', 'ETH', 'SOL', 'DOT']);
const EMPTY: PageRecord = { v: 1, country: 'pt', purchases: [] };
const context = (record: PageRecord = EMPTY, more: Partial<Parameters<typeof readPageFile>[1]> = {}) => ({
  listed: LISTED,
  record,
  timeZone: ZONE,
  today: TODAY,
  ...more,
});

/** The read's value; a refusal fails the test. */
function value(text: string, given = context()): PageFileRead {
  const read = readPageFile(text, given);
  if (!read.ok) throw new Error(`Refused: ${read.error.code}`);
  return read.value;
}

// The mapping (docs/DOMAIN.md), written once more here from the core's expected movements and left-out rows.
const GROUP: Record<LeftOutRow['reason'], LeftOutGroup> = {
  reward: 'received',
  'coin-deposit': 'received',
  'coin-withdrawal': 'sent',
  cash: 'cash',
  benefit: 'cash',
  within: 'within',
  conversion: 'conversion',
  cancelled: 'cancelled',
  unpaired: 'unmatched',
  'unpaired-sale': 'unmatched',
  unreadable: 'unreadable',
  other: 'other',
};
const isPurchase = (movement: ExchangeFile['movements'][number]) =>
  movement.role === 'purchase' && movement.currency === 'EUR' && movement.amount !== null && LISTED.has(movement.coin);

function purchasesOf(file: ExchangeFile): Purchase[] {
  return file.movements.filter(isPurchase).map((movement) => ({
    id: fileId(movement.key),
    coin: movement.coin as CoinId,
    paid: plus(movement.amount as Money, movement.fee ?? decimal<Money>('0')),
    date: todayIn(epochMs(movement.at), ZONE),
    units: movement.units,
    estimated: false,
    krakenOnly: false,
    fromUsd: false,
    from: file.exchange,
  }));
}

function leftOutOf(file: ExchangeFile) {
  const groups = new Map<LeftOutGroup, number[]>();
  const put = (group: LeftOutGroup, lines: readonly number[]) =>
    groups.set(group, [...(groups.get(group) ?? []), ...lines]);
  for (const movement of file.movements.filter((each) => !isPurchase(each))) {
    const group =
      movement.role === 'sale'
        ? 'sales'
        : movement.role === 'receipt'
          ? 'received'
          : LISTED.has(movement.coin)
            ? 'currency'
            : 'notListed';
    put(group, movement.lines);
  }
  for (const row of file.leftOut) put(GROUP[row.reason], row.lines);
  return LEFT_OUT_GROUPS.flatMap((group) => {
    const lines = groups.get(group);
    return lines === undefined ? [] : [{ group, lines: [...new Set(lines)].toSorted((a, b) => a - b) }];
  });
}

describe('readPageFile, the synthetic exports', () => {
  it.each([
    ['Kraken', KRAKEN, KRAKEN_SYNTHETIC],
    ['Trade Republic', TRADE_REPUBLIC, TRADE_REPUBLIC_SYNTHETIC],
  ])('reads %s’s export as its euro purchases of listed coins, in order', (_, text, file) => {
    const read = value(text);
    expect(read.exchange).toBe(file.exchange);
    expect(read.record.purchases).toEqual(purchasesOf(file));
    expect(read.added).toBe(purchasesOf(file).length);
    expect(read.already).toBe(0);
    expect(read.record.country).toBe('pt');
    expect(read.coins).toEqual([...new Set(purchasesOf(file).map((each) => each.coin))]);
  });

  it.each([
    ['Kraken', KRAKEN, KRAKEN_SYNTHETIC],
    ['Trade Republic', TRADE_REPUBLIC, TRADE_REPUBLIC_SYNTHETIC],
  ])('leaves out %s’s other rows in their groups, in display order, each line once', (_, text, file) => {
    const read = value(text);
    expect(read.leftOut).toEqual(leftOutOf(file));
    expect(read.leftOutRows).toBe(new Set(leftOutOf(file).flatMap((item) => item.lines)).size);
  });

  it('reads Trade Republic’s purchases as worked out by hand: paid with the fee, dated in the device’s zone', () => {
    const read = value(TRADE_REPUBLIC);
    expect(read.record.purchases.map(({ coin, paid, date, units, from }) => [coin, paid, date, units, from])).toEqual([
      ['BTC', '50.92', '2026-05-04', '0.00052', 'trade-republic'],
      ['ETH', '49.93', '2026-05-02', '0.0166123456', 'trade-republic'],
      ['BTC', '4.5', '2026-05-21', '0.000047', 'trade-republic'],
    ]);
    expect(read.leftOut).toEqual([
      { group: 'received', lines: [9] },
      { group: 'sent', lines: [10] },
      { group: 'sales', lines: [8] },
      { group: 'cash', lines: [4, 6, 17] },
      { group: 'within', lines: [11, 12] },
      { group: 'cancelled', lines: [13, 14] },
      { group: 'other', lines: [7, 16] },
    ]);
    expect(read.leftOutRows).toBe(12);
  });

  it('counts Trade Republic’s buys of other assets, and none in Kraken’s ledger', () => {
    expect(value(TRADE_REPUBLIC).otherBuys).toBe(1);
    expect(value(KRAKEN).otherBuys).toBe(0);
  });

  it('adds nothing when a file is read twice, and leaves the record as it was', () => {
    const first = value(TRADE_REPUBLIC);
    const second = value(TRADE_REPUBLIC, context(first.record));
    expect([second.added, second.already]).toEqual([0, first.added]);
    expect(second.record).toEqual(first.record);
    expect(second.coins).toEqual([]);
  });

  it('holds no cell of a column the reader never reads in any result', () => {
    const first = value(TRADE_REPUBLIC);
    const results = [first, value(TRADE_REPUBLIC, context(first.record)), readPageFile(TRADE_REPUBLIC, context())];
    for (const result of results) expect(JSON.stringify(result)).not.toContain('SENTINEL');
  });
});

describe('readPageFile, the cap', () => {
  const filled = (count: number): PageRecord => ({
    ...EMPTY,
    purchases: Array.from({ length: count }, (_, index) => ({
      ...purchasesOf(KRAKEN_SYNTHETIC)[0],
      id: `p${index}`,
    })) as Purchase[],
  });

  it('refuses the whole file when the purchases would pass the cap, and leaves the record as it was', () => {
    const record = filled(PAGE_MAX_PURCHASES - 2);
    expect(readPageFile(TRADE_REPUBLIC, context(record))).toEqual({
      ok: false,
      error: { code: 'too-many', count: PAGE_MAX_PURCHASES + 1, max: PAGE_MAX_PURCHASES },
    });
    expect(record.purchases).toHaveLength(PAGE_MAX_PURCHASES - 2);
  });

  it('reads a file that brings the record to the cap exactly', () => {
    expect(value(TRADE_REPUBLIC, context(filled(PAGE_MAX_PURCHASES - 3))).record.purchases).toHaveLength(
      PAGE_MAX_PURCHASES,
    );
  });
});

/** A Trade Republic export of the rows given, each over a crypto buy of 0.001 BTC for €50 and a €1 fee. */
const trade = (...rows: Record<string, string>[]) =>
  [
    TR_COLUMNS.join(','),
    ...rows.map((row, index) => {
      const cells: Record<string, string> = {
        datetime: '2026-05-04T08:15:30.123Z',
        category: 'TRADING',
        type: 'BUY',
        asset_class: 'CRYPTO',
        symbol: 'BTC',
        shares: '0.001',
        amount: '-50.00',
        fee: '-1.00',
        currency: 'EUR',
        transaction_id: `T${index}`,
        ...row,
      };
      return TR_COLUMNS.map((column) => cells[column] ?? '').join(',');
    }),
  ].join('\n');

describe('readPageFile, row by row', () => {
  it('reads a buy as paid with its fee, its units as the file gives them, from the exchange', () => {
    expect(value(trade({})).record.purchases).toEqual([
      {
        id: fileId('poc-csv-1|trade-republic|T0|BTC|in'),
        coin: 'BTC',
        paid: '51',
        date: '2026-05-04',
        units: '0.001' as Units,
        estimated: false,
        krakenOnly: false,
        fromUsd: false,
        from: 'trade-republic',
      },
    ]);
  });

  it('dates a buy in the device’s zone', () => {
    const late = trade({ datetime: '2026-05-04T23:30:00Z' });
    expect(value(late).record.purchases[0]?.date).toBe('2026-05-05');
    expect(value(late, context(EMPTY, { timeZone: 'UTC' })).record.purchases[0]?.date).toBe('2026-05-04');
  });

  it('leaves out a buy in another currency, of a coin not listed, or dated after today', () => {
    const read = value(
      trade({ currency: 'USD' }, { symbol: 'PEPE' }, { datetime: '2026-12-10T08:00:00Z' }, {}),
      context(EMPTY, { today: '2026-12-09' as CalendarDate }),
    );
    expect(read.leftOut).toEqual([
      { group: 'unreadable', lines: [4] },
      { group: 'currency', lines: [2] },
      { group: 'notListed', lines: [3] },
    ]);
    expect([read.added, read.leftOutRows]).toEqual([1, 3]);
  });

  it.each([
    ['a year below 1000', '0999-05-04T08:15:30Z', ZONE],
    ['the first instant the readers accept', '0001-01-01T00:00:00Z', ZONE],
    ['the last hour of 9999 east of UTC, year 10000 there', '9999-12-31T23:00:00Z', 'Asia/Tokyo'],
    ['a day before the first block', '2008-05-04T08:15:30Z', ZONE],
  ])('leaves out a buy dated at %s as unreadable, without throwing', (_, datetime, timeZone) => {
    const read = value(trade({ datetime }), context(EMPTY, { timeZone }));
    expect(read.leftOut).toEqual([{ group: 'unreadable', lines: [2] }]);
    expect([read.added, read.leftOutRows]).toEqual([0, 1]);
  });

  it('reads a buy dated inside the bounds beside rows dated outside them', () => {
    const read = value(trade({ datetime: '0999-05-04T08:15:30Z' }, { datetime: '2026-05-04T08:15:30Z' }));
    expect(read.record.purchases.map((each) => each.date)).toEqual(['2026-05-04']);
    expect(read.leftOut).toEqual([{ group: 'unreadable', lines: [2] }]);
  });

  it('names a purchase already in the record as already there, never as a second line', () => {
    const record = value(trade({})).record;
    const read = value(trade({}, { transaction_id: 'T9' }), context(record));
    expect([read.added, read.already, read.record.purchases.length]).toEqual([1, 1, 2]);
  });
});

describe('readPageFile, what it refuses', () => {
  it.each([
    ['a PNG', '\u0089PNG\r\n\u001a\n\u0000\u0000\u0000\rIHDR', 'not-recognised'],
    ['an empty text', '', 'not-recognised'],
    ['a ZIP archive’s text', 'PK\u0003\u0004rest', 'zip-unsupported'],
    ['Kraken’s trades export', 'txid,ordertxid,pair,time\n', 'kraken-trades'],
    ['a Trade Republic header without a read column', TR_COLUMNS.filter((c) => c !== 'shares').join(','), 'columns'],
    ['a Trade Republic header with an unknown column', `${TR_COLUMNS.join(',')},iban_owner`, 'columns'],
    ['a Trade Republic header alone', TR_COLUMNS.join(','), 'no-rows'],
    ['a Kraken header alone', 'txid,refid,time,type,subtype,aclass,asset,amount,fee,balance', 'no-rows'],
  ])('refuses %s', (_, text, code) => {
    expect(readPageFile(text, context())).toEqual({ ok: false, error: { code } });
  });

  it('reads a row with an open quote without throwing, leaving it out', () => {
    const read = readPageFile(`${trade({})}\n"2026-05-04T08:15:30Z,TRADING`, context());
    expect(() => JSON.stringify(read)).not.toThrow();
    if (read.ok) expect(read.value.leftOutRows).toBeGreaterThan(0);
  });
});

describe('fileId', () => {
  it('is stable, starts with f- and holds only base-36 digits', () => {
    const key = 'poc-csv-1|kraken|TQ1AAA-SYNTH-000001|BTC|in';
    expect(fileId(key)).toBe(fileId(key));
    expect(fileId(key)).toMatch(/^f-[0-9a-z]+$/u);
    expect(fileId(key)).not.toBe(fileId(key.replace('|in', '|out')));
    expect(fileId('')).toMatch(/^f-[0-9a-z]+$/u);
  });

  it('gives every purchase of both fixtures a schema-valid id of its own', () => {
    const purchases = [...value(KRAKEN).record.purchases, ...value(TRADE_REPUBLIC).record.purchases];
    expect(new Set(purchases.map((each) => each.id)).size).toBe(purchases.length);
    for (const each of purchases) expect(PurchaseSchema.safeParse(each).success).toBe(true);
  });
});
