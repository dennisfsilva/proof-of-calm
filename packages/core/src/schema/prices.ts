import * as z from 'zod/mini';
import { CalendarDateSchema, InstantSchema } from '../dates/calendar';
import { CurrencyCodeSchema } from '../money/currency';
import { isDecimalString, isPositive, PercentSchema, PriceSchema, type Ratio, RatioSchema } from '../money/decimal';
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

function ascending<T>(items: readonly T[], dateOf: (item: T) => string): boolean {
  let previous = '';
  for (const item of items) {
    const date = dateOf(item);
    if (date <= previous) return false;
    previous = date;
  }
  return true;
}

/** Daily closes of one coin in one currency, strictly ascending by date. */
export const PriceHistorySchema = z
  .array(z.tuple([CalendarDateSchema, PriceSchema]))
  .check(
    z.refine((closes) => ascending(closes, ([date]) => date), 'Expected closes in ascending date order, one per day'),
  );
export type PriceHistory = z.infer<typeof PriceHistorySchema>;

/** The daily closes of several coins, all in one currency (the pay currency for the value chart). */
export const PriceHistoriesSchema = z.strictObject({
  currency: CurrencyCodeSchema,
  coins: z.record(CoinIdSchema, PriceHistorySchema),
});
export type PriceHistories = z.infer<typeof PriceHistoriesSchema>;

// The refine runs after the decimal check fails as well, so it tests the shape before reading the value.
const aboveZero = (value: Ratio) => isDecimalString(value) && isPositive(value);

/** One euro reference rate (docs/DOMAIN.md §3.11, Converted closes): units of a currency per euro. */
export const FxDaySchema = z.strictObject({
  date: CalendarDateSchema,
  rate: RatioSchema.check(z.refine(aboveZero, 'Expected a rate above zero')),
});

/** The rates of one currency, strictly ascending by date, none on the days the ECB published none. */
export const FxRatesSchema = z
  .array(FxDaySchema)
  .check(z.refine((days) => ascending(days, (day) => day.date), 'Expected rates in ascending date order, one per day'));
export type FxRates = z.infer<typeof FxRatesSchema>;
