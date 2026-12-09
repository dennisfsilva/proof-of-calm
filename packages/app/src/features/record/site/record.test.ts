import type { CalendarDate, CoinId, Money, Units } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import {
  addPurchase,
  type PageRecord,
  type Purchase,
  RECORD_KEY,
  readRecord,
  removePurchase,
  setUnits,
  writeRecord,
} from './record.ts';

// The record page's record (the tab's copy only, never the backup format): what the island keeps in the tab's
// sessionStorage between reloads, read back through the schema so a stale or foreign value never reaches a render.

/** The tab's storage, as the three methods the record uses, over a Map. */
function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

// No country is chosen at first, and Germany is not offered (docs/ROADMAP.md M3).
const EMPTY: PageRecord = { v: 1, country: null, purchases: [] };

const purchase: Purchase = {
  id: 'p1',
  coin: 'BTC' as CoinId,
  paid: '100' as Money,
  date: '2026-03-01' as CalendarDate,
  units: '0.00123456' as Units,
  estimated: true,
  krakenOnly: false,
  fromUsd: false,
};
// A day with no reference close leaves the units blank, so the day's flags are false.
const unpriced: Purchase = { ...purchase, id: 'p2', units: null };

describe('the page record', () => {
  it('is empty when nothing is stored', () => {
    expect(readRecord(memoryStorage())).toEqual(EMPTY);
  });

  it('reads back what it wrote, under its one key', () => {
    const storage = memoryStorage();
    const record = addPurchase({ v: 1, country: 'pt', purchases: [] }, purchase);
    writeRecord(storage, record);
    expect([...storage.values.keys()]).toEqual([RECORD_KEY]);
    expect(readRecord(storage)).toEqual({ v: 1, country: 'pt', purchases: [purchase] });
  });

  it('reads back a purchase with no units and a record with no country', () => {
    const storage = memoryStorage();
    writeRecord(storage, addPurchase(EMPTY, unpriced));
    expect(readRecord(storage)).toEqual({ v: 1, country: null, purchases: [unpriced] });
  });

  it('reads back the day’s flags of Kraken’s close alone and of a close converted from US dollars', () => {
    const storage = memoryStorage();
    const record = addPurchase(EMPTY, { ...purchase, krakenOnly: true, fromUsd: true });
    writeRecord(storage, record);
    expect(readRecord(storage)).toEqual(record);
  });

  it('adds a purchase after the others, leaving the record it was given unchanged', () => {
    const first = addPurchase(EMPTY, purchase);
    const second = addPurchase(first, { ...purchase, id: 'p2' });
    expect(second.purchases.map((each) => each.id)).toEqual(['p1', 'p2']);
    expect(first.purchases).toHaveLength(1);
    expect(EMPTY.purchases).toHaveLength(0);
  });

  it('sets typed units over an estimate: not estimated, the day’s flags cleared, and a reload keeps them', () => {
    const storage = memoryStorage();
    const estimated = addPurchase(EMPTY, { ...purchase, krakenOnly: true, fromUsd: true });
    const typed = setUnits(estimated, 'p1', '0.5' as Units);
    expect(typed.purchases).toEqual([
      { ...purchase, units: '0.5', estimated: false, krakenOnly: false, fromUsd: false },
    ]);
    expect(estimated.purchases[0]).toMatchObject({ units: '0.00123456', estimated: true, krakenOnly: true });
    writeRecord(storage, typed);
    expect(readRecord(storage)).toEqual(typed);
  });

  it('sets typed units on a purchase that had none, and only on the purchase named', () => {
    const record = addPurchase(addPurchase(EMPTY, purchase), unpriced);
    const typed = setUnits(record, 'p2', '2' as Units);
    expect(typed.purchases).toEqual([purchase, { ...unpriced, units: '2', estimated: false }]);
  });

  it('still reads a stored value written before units could be typed', () => {
    const stored = JSON.stringify({ v: 1, country: 'pt', purchases: [purchase, unpriced] });
    expect(readRecord(memoryStorage({ [RECORD_KEY]: stored }))).toEqual({
      v: 1,
      country: 'pt',
      purchases: [purchase, unpriced],
    });
  });

  it('still reads a stored value written before a purchase could come from a file', () => {
    const stored = JSON.stringify({ v: 1, country: null, purchases: [purchase] });
    expect(readRecord(memoryStorage({ [RECORD_KEY]: stored })).purchases).toEqual([purchase]);
  });

  it('reads back a purchase read from a file, and typing its units drops where it came from', () => {
    const storage = memoryStorage();
    const read: Purchase = { ...purchase, estimated: false, from: 'trade-republic' };
    writeRecord(storage, addPurchase(EMPTY, read));
    expect(readRecord(storage).purchases).toEqual([read]);
    const typed = setUnits(addPurchase(EMPTY, read), 'p1', '0.5' as Units);
    expect(typed.purchases).toEqual([{ ...purchase, units: '0.5', estimated: false }]);
    expect('from' in (typed.purchases[0] as Purchase)).toBe(false);
  });

  it('removes the purchase named and keeps the others in order, leaving the record it was given unchanged', () => {
    const record = addPurchase(addPurchase(addPurchase(EMPTY, purchase), unpriced), { ...purchase, id: 'p3' });
    expect(removePurchase(record, 'p2').purchases.map((each) => each.id)).toEqual(['p1', 'p3']);
    expect(record.purchases).toHaveLength(3);
  });

  it('leaves the record unchanged when the purchase to remove or type over is unknown', () => {
    const record = addPurchase({ ...EMPTY, country: 'other' }, purchase);
    expect(removePurchase(record, 'gone')).toEqual(record);
    expect(setUnits(record, 'gone', '1' as Units)).toEqual(record);
  });

  it.each([
    ['text that is not JSON', '{"v":1,'],
    ['another version', JSON.stringify({ v: 2, country: 'pt', purchases: [] })],
    ['an unknown country', JSON.stringify({ v: 1, country: 'fr', purchases: [] })],
    ['Germany, which the page does not offer', JSON.stringify({ v: 1, country: 'de', purchases: [] })],
    ['purchases that are not a list', JSON.stringify({ v: 1, country: 'pt', purchases: { p1: purchase } })],
  ])('removes %s and gives the empty record', (_, stored) => {
    const storage = memoryStorage({ [RECORD_KEY]: stored, other: 'kept' });
    expect(readRecord(storage)).toEqual(EMPTY);
    expect(storage.values.has(RECORD_KEY)).toBe(false);
    expect(storage.values.get('other')).toBe('kept');
  });

  it.each([
    ['a purchase without its flags', { ...unpriced, krakenOnly: undefined }],
    ['flags beside no units', { ...unpriced, krakenOnly: true }],
    ['from US dollars beside another close', { ...purchase, fromUsd: true }],
    ['typed units beside the day’s flags', { ...purchase, estimated: false, krakenOnly: true }],
    ['typed units that are blank', { ...unpriced, estimated: false }],
    ['an exchange the page does not read', { ...purchase, from: 'binance' }],
    ['an amount as a number', { ...purchase, paid: 100 }],
    ['a date that does not exist', { ...purchase, date: '2025-02-29' }],
    ['a fee above what was paid', { ...purchase, fee: '100.01' }],
    ['a fee of nothing', { ...purchase, fee: '0' }],
    ['a fee as a number', { ...purchase, fee: 1 }],
    ['a fee that is not a decimal', { ...purchase, fee: 'x' }],
    ['a fee beside an amount that is not a decimal', { ...purchase, paid: '1e3', fee: '1' }],
    ['a fee beside an amount as a number', { ...purchase, paid: 100, fee: '1' }],
    ['a value that is not an object', 'p9'],
  ])('drops %s alone, keeping the other purchases and the country', (_, refused: unknown) => {
    const kept = { ...purchase, id: 'p3' };
    const stored = JSON.stringify({ v: 1, country: 'pt', purchases: [purchase, refused, kept] });
    expect(readRecord(memoryStorage({ [RECORD_KEY]: stored }))).toEqual({
      v: 1,
      country: 'pt',
      purchases: [purchase, kept],
    });
  });

  // A rollback: a build that does not know a key a later build wrote keeps it through the read and every rewrite.
  it('keeps the keys it does not know on the record and on a purchase, through the read and a rewrite', () => {
    const later = { ...purchase, fee: '1', source: 'later' };
    const stored = JSON.stringify({ v: 1, country: 'pt', purchases: [later], plan: { monthly: '50' } });
    const storage = memoryStorage({ [RECORD_KEY]: stored });
    const read = readRecord(storage);
    expect(read).toEqual({ v: 1, country: 'pt', purchases: [later], plan: { monthly: '50' } });
    writeRecord(storage, setUnits(addPurchase(read, unpriced), 'p2', '2' as Units));
    const again = JSON.parse(storage.values.get(RECORD_KEY) as string);
    expect(again.plan).toEqual({ monthly: '50' });
    expect(again.purchases[0]).toEqual(later);
  });

  // A forward read: a value stored before files were read (no `from`) and before fees were kept (no `fee`).
  it('still reads a stored value written before a purchase had a fee or came from a file', () => {
    const stored = JSON.stringify({ v: 1, country: 'other', purchases: [purchase, unpriced] });
    const read = readRecord(memoryStorage({ [RECORD_KEY]: stored }));
    expect(read).toEqual({ v: 1, country: 'other', purchases: [purchase, unpriced] });
    for (const each of read.purchases) expect('fee' in each || 'from' in each).toBe(false);
  });

  it('reads back a fee up to what was paid, and typing the units keeps it', () => {
    const storage = memoryStorage();
    const read: Purchase = { ...purchase, estimated: false, paid: '51' as Money, fee: '1' as Money, from: 'kraken' };
    const whole: Purchase = { ...purchase, id: 'p2', estimated: false, paid: '1' as Money, fee: '1' as Money };
    writeRecord(storage, addPurchase(addPurchase(EMPTY, read), whole));
    expect(readRecord(storage).purchases).toEqual([read, whole]);
    const typed = setUnits(addPurchase(EMPTY, read), 'p1', '0.5' as Units);
    expect(typed.purchases).toEqual([{ ...purchase, paid: '51', fee: '1', units: '0.5', estimated: false }]);
  });
});
