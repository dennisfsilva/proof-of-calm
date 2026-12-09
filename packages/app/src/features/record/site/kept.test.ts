import type { CalendarDate, CoinId, Instant, Money, Units } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { KEPT_KEY, keepState, readKept, recordDigest, writeKept } from './kept.ts';
import {
  addPurchase,
  type PageRecord,
  PageRecordSchema,
  type Purchase,
  RECORD_KEY,
  readRecord,
  removePurchase,
  setUnits,
  writeRecord,
} from './record.ts';

// The Keep bar's state (docs/DOMAIN.md §3.11): when the keep page last handed the record file to the browser, and a
// digest of the record then, kept under its own key beside the tab's record so the record page can tell never kept,
// kept and changed since.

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
const other: Purchase = { ...purchase, id: 'p2', coin: 'ETH' as CoinId, units: '0.5' as Units, krakenOnly: false };
/** A purchase without units: the keep page's record file leaves it out (keep-file.ts). */
const unitless: Purchase = { ...purchase, id: 'p4', coin: 'ETH' as CoinId, units: null, estimated: true };
const AT = '2026-12-09T10:15:00.000Z' as Instant;
const record: PageRecord = { v: 1, country: 'pt', purchases: [purchase, other] };

/** The record envelope of every build before b2b568532 (ee41cb21e's PageRecordSchema): strict, so an extra key empties. */
const STRICT_ENVELOPE = z.strictObject({
  v: z.literal(1),
  country: z.nullable(z.enum(['pt', 'other'])),
  purchases: z.array(z.unknown()),
});

/**
 * What the keep page's island does on its press once the file is handed: reads the record and writes only the stamp,
 * the file leaving out each purchase without units as keepFile does.
 */
function pressKeep(storage: ReturnType<typeof memoryStorage>, at: Instant) {
  const record = readRecord(storage);
  writeKept(storage, record, at, record.purchases.filter((each) => each.units === null).length);
}

describe('the kept stamp', () => {
  it('a tab with no stamp reads as never kept', () => {
    const storage = memoryStorage({ [RECORD_KEY]: JSON.stringify({ v: 1, country: 'other', purchases: [purchase] }) });
    expect(readKept(storage)).toBeNull();
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'never' });
  });

  it('hidden with no purchases', () => {
    const storage = memoryStorage();
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'hidden' });
    pressKeep(storage, AT);
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'hidden' });
  });

  it('writes the stamp under its own key and reads as kept at its time until the purchases or the country change', () => {
    const storage = memoryStorage({ [RECORD_KEY]: JSON.stringify(record) });
    pressKeep(storage, AT);
    expect(JSON.parse(storage.values.get(KEPT_KEY) as string)).toEqual({ v: 1, at: AT, digest: recordDigest(record) });
    const kept = readKept(storage);
    expect(keepState(record, kept)).toEqual({ kind: 'current', at: AT });
    expect(keepState(addPurchase(record, { ...purchase, id: 'p3' }), kept)).toEqual({ kind: 'changed' });
    expect(keepState(removePurchase(record, 'p2'), kept)).toEqual({ kind: 'changed' });
    expect(keepState(setUnits(record, 'p2', '2' as Units), kept)).toEqual({ kind: 'changed' });
    expect(keepState({ ...record, country: 'other' }, kept)).toEqual({ kind: 'changed' });
    // Kept again, the changed record reads as kept at the new time.
    const later = '2026-12-09T11:00:00.000Z' as Instant;
    writeRecord(storage, addPurchase(record, { ...purchase, id: 'p3' }));
    pressKeep(storage, later);
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'current', at: later });
  });

  // The record file leaves a purchase without units out, so a stamp would say kept while closing the tab loses it.
  it('writes no stamp when the file leaves a purchase out, so the bar still says never kept', () => {
    const partial = addPurchase(record, unitless);
    const storage = memoryStorage({ [RECORD_KEY]: JSON.stringify(partial) });
    pressKeep(storage, AT);
    expect(storage.values.has(KEPT_KEY)).toBe(false);
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'never' });
  });

  it('leaves an earlier stamp as it was when a later file leaves a purchase out, so the bar says changed', () => {
    const storage = memoryStorage({ [RECORD_KEY]: JSON.stringify(record) });
    pressKeep(storage, AT);
    const earlier = storage.values.get(KEPT_KEY);
    writeRecord(storage, addPurchase(record, unitless));
    pressKeep(storage, '2026-12-09T11:00:00.000Z' as Instant);
    expect(storage.values.get(KEPT_KEY)).toBe(earlier);
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'changed' });
    // Its units typed, the record's every purchase goes in the next file, and that press stamps it.
    const later = '2026-12-09T12:00:00.000Z' as Instant;
    writeRecord(storage, setUnits(readRecord(storage), 'p4', '1' as Units));
    pressKeep(storage, later);
    expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'current', at: later });
  });

  // A rollback read (.claude/rules/app-storage.md): the builds before b2b568532 read the record with a strict envelope
  // and remove the whole stored value when it holds a key they do not know, so the stamp never enters the record.
  it('leaves the record as stored, which the strict envelope of the builds before b2b568532 still reads', () => {
    const stored = JSON.stringify(record);
    const storage = memoryStorage({ [RECORD_KEY]: stored });
    pressKeep(storage, AT);
    expect(storage.values.get(RECORD_KEY)).toBe(stored);
    // The record page's next write, after a Keep press, holds no key beyond v, country and purchases either.
    writeRecord(storage, addPurchase(readRecord(storage), { ...purchase, id: 'p3' }));
    const after = JSON.parse(storage.values.get(RECORD_KEY) as string);
    expect(Object.keys(after).sort()).toEqual(['country', 'purchases', 'v']);
    expect(STRICT_ENVELOPE.safeParse(after).success).toBe(true);
    expect(PageRecordSchema.safeParse(after).success).toBe(true);
  });

  it('a missing or refused stamp reads as never and leaves the record untouched', () => {
    const stored = JSON.stringify(record);
    for (const kept of [
      undefined,
      JSON.stringify({ v: 1, at: 'yesterday', digest: recordDigest(record) }),
      JSON.stringify({ v: 1, at: AT, digest: 'ABCDEF12' }),
      JSON.stringify({ v: 1, at: AT, digest: recordDigest(record), extra: true }),
      JSON.stringify({ v: 2, at: AT, digest: recordDigest(record) }),
      JSON.stringify({ at: AT, digest: recordDigest(record) }),
      JSON.stringify('kept'),
      'null',
      '{not json',
    ]) {
      const storage = memoryStorage({ [RECORD_KEY]: stored, ...(kept === undefined ? {} : { [KEPT_KEY]: kept }) });
      expect(readKept(storage), String(kept)).toBeNull();
      expect(keepState(readRecord(storage), readKept(storage))).toEqual({ kind: 'never' });
      expect(storage.values.get(RECORD_KEY)).toBe(stored);
      expect(storage.values.get(KEPT_KEY)).toBe(kept);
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
