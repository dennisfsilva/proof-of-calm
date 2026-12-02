import * as z from 'zod/mini';
import { CalendarDateSchema, InstantSchema } from '../dates/calendar';
import { CurrencyCodeSchema } from '../money/currency';
import { PercentSchema, PriceSchema } from '../money/decimal';
import { GeckoIdSchema } from './coin';
import { CoinIdSchema } from './ids';

// docs/DOMAIN.md §3.11. Live prices are decoration and estimates; plan maths never depends on them.
export const PriceSnapshotSchema = z.strictObject({
  at: InstantSchema,
  /** Coin → currency → price; a coin may lack a currency. */
  prices: z.record(CoinIdSchema, z.partialRecord(CurrencyCodeSchema, PriceSchema)),
  /** Coin → change over 24 hours in percent, in the pay currency. */
  change24h: z.exactOptional(z.record(CoinIdSchema, PercentSchema)),
  /** Coin → the CoinGecko id whose price this is; answered only to `v=2`. */
  geckoIds: z.exactOptional(z.record(CoinIdSchema, GeckoIdSchema)),
});
export type PriceSnapshot = z.infer<typeof PriceSnapshotSchema>;

/**
 * True when the items' dates, each item's first element, are strictly ascending: one item per day, in
 * order; the closes' check and the rates' (./fx). It takes tuples, the closes' own shape, beside the
 * schemas Today reads: a date-getter argument cost Today's chunks 29 bytes (docs/BUILD-PROMPT.md).
 */
export function ascending(items: readonly (readonly [date: string, ...rest: unknown[]])[]): boolean {
  let previous = '';
  for (const [date] of items) {
    if (date <= previous) return false;
    previous = date;
  }
  return true;
}

/** Daily closes of one coin in one currency, strictly ascending by date. */
export const PriceHistorySchema = z
  .array(z.tuple([CalendarDateSchema, PriceSchema]))
  .check(z.refine(ascending, 'Expected closes in ascending date order, one per day'));
export type PriceHistory = z.infer<typeof PriceHistorySchema>;

/** The daily closes of several coins, all in one currency (the pay currency for the value chart). */
export const PriceHistoriesSchema = z.strictObject({
  currency: CurrencyCodeSchema,
  coins: z.record(CoinIdSchema, PriceHistorySchema),
});
export type PriceHistories = z.infer<typeof PriceHistoriesSchema>;
