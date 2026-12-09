import { type Instant, InstantSchema } from '@proofofcalm/core';
import * as z from 'zod/mini';
import type { PageRecord } from './record';

// The Keep bar's stamp (docs/DOMAIN.md §3.11): the keep page's island writes it under its own sessionStorage key when it
// hands the record file to the browser, and the record page's bar reads it. Never inside the record: the builds before
// b2b568532 read the record with a strict envelope and remove it whole when it holds a key they do not know. A stamp
// that is absent or refused reads as never kept, and its read never touches the record.

export const KEPT_KEY = 'poc.page-kept';

/** When the record file was last handed to the browser, and the record's digest then. */
const KeptSchema = z.strictObject({
  v: z.literal(1),
  at: InstantSchema,
  digest: z.string().check(z.regex(/^[0-9a-f]{8}$/)),
});
type Kept = z.infer<typeof KeptSchema>;

/** The tab's stamp, or null when none is stored or the schema refuses it; nothing is removed. */
export function readKept(storage: Pick<Storage, 'getItem'>): Kept | null {
  const text = storage.getItem(KEPT_KEY);
  if (text === null) return null;
  try {
    const kept = KeptSchema.safeParse(JSON.parse(text));
    return kept.success ? kept.data : null;
  } catch {
    return null;
  }
}

/** FNV-1a, 32 bits, over the text's UTF-8 bytes, as 8 hex digits: a change check, never a secret or a signature. */
function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  return hash.toString(16).padStart(8, '0');
}

/**
 * The record's digest: the country and each purchase's typed and read fields, in the record's order and a fixed field
 * order, so the order of keys in storage never matters and the day flags, derived from the units, are left out.
 */
export function recordDigest(record: Pick<PageRecord, 'country' | 'purchases'>): string {
  const purchases = record.purchases.map((p) => [
    p.id,
    p.coin,
    p.paid,
    p.fee ?? null,
    p.date,
    p.units,
    p.estimated,
    p.from ?? null,
  ]);
  return fnv1a(JSON.stringify([record.country, purchases]));
}

/**
 * Stamps `record` as handed to the browser at `at`, under the stamp's own key, only when the file left no purchase out
 * (`leftOut` is keepFile's count): a purchase in no file is lost with the tab, so the bar must not say kept.
 * Otherwise it writes nothing and an earlier stamp stays, so the bar says never kept or changed. The record's key is
 * never written.
 */
export function writeKept(storage: Pick<Storage, 'setItem'>, record: PageRecord, at: Instant, leftOut: number): void {
  if (leftOut > 0) return;
  const kept: Kept = { v: 1, at, digest: recordDigest(record) };
  storage.setItem(KEPT_KEY, JSON.stringify(kept));
}

export type KeepState =
  | { readonly kind: 'hidden' }
  | { readonly kind: 'never' }
  | { readonly kind: 'current'; readonly at: Instant }
  | { readonly kind: 'changed' };

/** The bar's state: hidden with no purchase; never kept (no stamp, or one refused); kept and unchanged; changed. */
export function keepState(record: PageRecord, kept: Kept | null): KeepState {
  if (record.purchases.length === 0) return { kind: 'hidden' };
  if (kept === null) return { kind: 'never' };
  return kept.digest === recordDigest(record) ? { kind: 'current', at: kept.at } : { kind: 'changed' };
}
