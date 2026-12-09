import type { CalendarDate, CoinId, Instant, Money, Units } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { KeptSchema, keepState, recordDigest, withKept } from './kept.ts';
import {
  addPurchase,
  PageRecordSchema,
  type PageRecord,
  type Purchase,
  RECORD_KEY,
  readRecord,
  removePurchase,
  setUnits,
  writeRecord,
} from './record.ts';

// The Keep bar's state (docs/DOMAIN.md §3.11): when the keep page last handed the record file to the browser, and a
// digest of the record then, kept on the tab's record so the record page can tell never kept, kept and changed since.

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
const other: Purchase = { ...purchase, id: 'p2', coin: 'ETH' as CoinId, units: null, krakenOnly: false };
const AT = '2026-12-09T10:15:00.000Z' as Instant;
const record: PageRecord = { v: 1, country: 'pt', purchases: [purchase, other] };

describe('the kept stamp', () => {
  it('a 5c record without kept reads as never kept', () => {
    const stored = JSON.stringify({ v: 1, country: 'other', purchases: [purchase] });
    const read = readRecord(memoryStorage({ [RECORD_KEY]: stored }));
    expect('kept' in read).toBe(false);
    expect(keepState(read)).toEqual({ kind: 'never' });
  });

  it('hidden with no purchases', () => {
    expect(keepState({ v: 1, country: null, purchases: [] })).toEqual({ kind: 'hidden' });
    expect(keepState(withKept({ v: 1, country: 'pt', purchases: [] }, AT))).toEqual({ kind: 'hidden' });
  });

  it('reads as kept at its time until the purchases or the country change', () => {
    const kept = withKept(record, AT);
    expect(KeptSchema.parse(kept.kept)).toEqual({ at: AT, digest: recordDigest(record) });
    expect(keepState(kept)).toEqual({ kind: 'current', at: AT });
    expect(keepState(addPurchase(kept, { ...purchase, id: 'p3' }))).toEqual({ kind: 'changed' });
    expect(keepState(removePurchase(kept, 'p2'))).toEqual({ kind: 'changed' });
    expect(keepState(setUnits(kept, 'p2', '2' as Units))).toEqual({ kind: 'changed' });
    expect(keepState({ ...kept, country: 'other' })).toEqual({ kind: 'changed' });
    // Kept again, the changed record reads as kept at the new time.
    const later = '2026-12-09T11:00:00.000Z' as Instant;
    expect(keepState(withKept(addPurchase(kept, { ...purchase, id: 'p3' }), later))).toEqual({
      kind: 'current',
      at: later,
    });
  });

  // A rollback read (.claude/rules/app-storage.md): today's schema and every rewrite keep the key a later build wrote.
  it("a record holding kept reads under today's PageRecordSchema and keeps kept through addPurchase, removePurchase, setUnits and writeRecord", () => {
    const stamped = withKept(record, AT);
    const storage = memoryStorage({ [RECORD_KEY]: JSON.stringify(stamped) });
    expect(PageRecordSchema.safeParse(JSON.parse(storage.values.get(RECORD_KEY) as string)).success).toBe(true);
    const read = readRecord(storage);
    expect(read).toEqual(stamped);
    const rewritten = setUnits(removePurchase(addPurchase(read, { ...purchase, id: 'p3' }), 'p1'), 'p2', '2' as Units);
    writeRecord(storage, rewritten);
    const again = JSON.parse(storage.values.get(RECORD_KEY) as string);
    expect(again.kept).toEqual(stamped.kept);
    expect(keepState(readRecord(storage))).toEqual({ kind: 'changed' });
  });

  it('a refused kept leaves the purchases and reads as never', () => {
    for (const kept of [
      { at: 'yesterday', digest: recordDigest(record) },
      { at: AT, digest: 'ABCDEF12' },
      { at: AT, digest: recordDigest(record), extra: true },
      'kept',
      null,
    ]) {
      const storage = memoryStorage({ [RECORD_KEY]: JSON.stringify({ ...record, kept }) });
      const read = readRecord(storage);
      expect(read.purchases).toEqual(record.purchases);
      expect(read.country).toBe('pt');
      expect(keepState(read)).toEqual({ kind: 'never' });
    }
  });

  it('the digest ignores key order and changes with a purchase, a units edit or the country', () => {
    const digest = recordDigest(record);
    expect(digest).toMatch(/^[0-9a-f]{8}$/);
    const reordered = Object.fromEntries(Object.entries(purchase).reverse()) as Purchase;
    expect(recordDigest({ purchases: [reordered, other], country: 'pt' })).toBe(digest);
    // Keys the digest does not name, the day flags and a later build's, leave it as it was.
    expect(recordDigest({ ...record, purchases: [{ ...purchase, later: 1 } as Purchase, other] })).toBe(digest);
    expect(recordDigest(addPurchase(record, { ...purchase, id: 'p3' }))).not.toBe(digest);
    expect(recordDigest(setUnits(record, 'p2', '2' as Units))).not.toBe(digest);
    expect(recordDigest({ ...record, country: 'other' })).not.toBe(digest);
    expect(recordDigest({ ...record, country: null })).not.toBe(digest);
    expect(recordDigest({ ...record, purchases: [other, purchase] })).not.toBe(digest);
  });

  it('is FNV-1a over the canonical JSON, as 8 hex digits', () => {
    // FNV-1a 32-bit of the UTF-8 bytes of `[null,[]]`, worked out apart from the module.
    expect(recordDigest({ country: null, purchases: [] })).toBe(fnv1a('[null,[]]'));
    expect(fnv1a('')).toBe('811c9dc5');
    expect(fnv1a('a')).toBe('e40c292c');
  });
});

/** A reference FNV-1a 32-bit, in BigInt arithmetic, for the test only. */
function fnv1a(text: string): string {
  let hash = 0x811c9dc5n;
  for (const byte of new TextEncoder().encode(text)) hash = ((hash ^ BigInt(byte)) * 0x01000193n) % 0x100000000n;
  return hash.toString(16).padStart(8, '0');
}
