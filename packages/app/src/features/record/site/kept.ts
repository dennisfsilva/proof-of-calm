import { type Instant, InstantSchema } from '@proofofcalm/core';
import * as z from 'zod/mini';
import type { PageRecord } from './record';

// The Keep bar's stamp (docs/DOMAIN.md §3.11): the keep page's island writes `kept` onto the tab's record when it hands
// the record file to the browser, and the record page's bar reads it. It rides on the record's envelope, which keeps
// keys it does not name, so `v` stays 1 and a stamp the schema refuses never costs the record: it reads as never kept.

/** When the record file was last handed to the browser, and the record's digest then. */
export const KeptSchema = z.strictObject({
  at: InstantSchema,
  digest: z.string().check(z.regex(/^[0-9a-f]{8}$/)),
});
export type Kept = z.infer<typeof KeptSchema>;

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

/** The record stamped as handed to the browser at `at`; the record given is left as it was. */
export function withKept(record: PageRecord, at: Instant): PageRecord {
  const kept: Kept = { at, digest: recordDigest(record) };
  return { ...record, kept };
}

export type KeepState =
  | { readonly kind: 'hidden' }
  | { readonly kind: 'never' }
  | { readonly kind: 'current'; readonly at: Instant }
  | { readonly kind: 'changed' };

/** The bar's state: hidden with no purchase; never kept, or a stamp the schema refuses; kept and unchanged; changed. */
export function keepState(record: PageRecord): KeepState {
  if (record.purchases.length === 0) return { kind: 'hidden' };
  const kept = KeptSchema.safeParse(record.kept);
  if (!kept.success) return { kind: 'never' };
  return kept.data.digest === recordDigest(record) ? { kind: 'current', at: kept.data.at } : { kind: 'changed' };
}
