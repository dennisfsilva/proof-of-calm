import { CalendarDateSchema, CoinIdSchema, MoneySchema, type Units, UnitsSchema } from '@proofofcalm/core';
import * as z from 'zod/mini';

// The record page's record: the tab's own copy of what the person typed, kept in sessionStorage so a reload keeps it
// and a new tab does not (.claude/rules/record-page.md). It is never the backup format (docs/DOMAIN.md §3.13); the
// record file the page hands over is written from it.

/**
 * One purchase as typed: what was paid and when, and the units estimated from that day's reference close, null on a day
 * with none (a missing day is never filled, packages/data/DATA-LICENSE.md). The day's close is Kraken's alone
 * (`krakenOnly`) or Kraken's US dollar close converted at the ECB's rate (`fromUsd`), for the credit line; both are
 * false without units. Units the person typed are not `estimated`, name no close and so carry neither flag; a value
 * stored before units could be typed still reads, so `v` stays 1. A purchase read from an exchange's file names it in
 * `from` (its units are the file's); typing its units drops it, and a value stored before files were read still reads.
 */
export const PurchaseSchema = z
  .strictObject({
    id: z.string(),
    coin: CoinIdSchema,
    paid: MoneySchema,
    date: CalendarDateSchema,
    units: z.nullable(UnitsSchema),
    estimated: z.boolean(),
    krakenOnly: z.boolean(),
    fromUsd: z.boolean(),
    from: z.optional(z.enum(['kraken', 'trade-republic'])),
  })
  .check(
    z.refine(
      (p) =>
        (p.units !== null || !p.krakenOnly) &&
        (!p.fromUsd || p.krakenOnly) &&
        (p.estimated || (p.units !== null && !p.krakenOnly)),
      'Expected the day flags',
    ),
  );
export type Purchase = z.infer<typeof PurchaseSchema>;

export const PageRecordSchema = z.strictObject({
  v: z.literal(1),
  country: z.nullable(z.enum(['pt', 'other'])),
  purchases: z.array(PurchaseSchema),
});
export type PageRecord = z.infer<typeof PageRecordSchema>;
export type PageCountry = PageRecord['country'];

export const RECORD_KEY = 'poc.page-record';

// No country is chosen at first; null states no date, as `other` does. Germany is not offered (docs/ROADMAP.md M3).
const emptyRecord = (): PageRecord => ({ v: 1, country: null, purchases: [] });

/** The tab's record; empty when none is stored, and a stored value the schema refuses is removed. */
export function readRecord(storage: Pick<Storage, 'getItem' | 'removeItem'>): PageRecord {
  const text = storage.getItem(RECORD_KEY);
  if (text === null) return emptyRecord();
  const record = parseRecord(text);
  if (record !== null) return record;
  storage.removeItem(RECORD_KEY);
  return emptyRecord();
}

function parseRecord(text: string): PageRecord | null {
  try {
    const parsed = PageRecordSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeRecord(storage: Pick<Storage, 'setItem'>, record: PageRecord): void {
  storage.setItem(RECORD_KEY, JSON.stringify(record));
}

/** The record with `purchase` after the others; the record given is left as it was. */
export function addPurchase(record: PageRecord, purchase: Purchase): PageRecord {
  return { ...record, purchases: [...record.purchases, purchase] };
}

/** The record without the purchase `id`; unchanged when none has it. Remove takes no confirmation and has no undo. */
export function removePurchase(record: PageRecord, id: string): PageRecord {
  const purchases = record.purchases.filter((each) => each.id !== id);
  return purchases.length === record.purchases.length ? record : { ...record, purchases };
}

/**
 * The record with `units` typed over the purchase `id`'s: not estimated, so no day's close is credited for it, and no
 * longer the file's, so `from` goes.
 */
export function setUnits(record: PageRecord, id: string, units: Units): PageRecord {
  if (!record.purchases.some((each) => each.id === id)) return record;
  const typed = ({ from: _, ...each }: Purchase): Purchase => ({
    ...each,
    units,
    estimated: false,
    krakenOnly: false,
    fromUsd: false,
  });
  const retype = (each: Purchase): Purchase => (each.id === id ? typed(each) : each);
  return { ...record, purchases: record.purchases.map(retype) };
}
