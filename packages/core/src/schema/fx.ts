import * as z from 'zod/mini';
import { CalendarDateSchema } from '../dates/calendar';
import { isDecimalString, isPositive, type Ratio, RatioSchema } from '../money/decimal';
import { ascending } from './prices';

// Not in ./prices: Today imports that module, and the bundler keeps a module's top-level schema calls
// even when nothing reads them, so these would cost Today's chunks bytes (docs/BUILD-PROMPT.md).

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
  .check(
    z.refine((days) => ascending(days.map((day) => [day.date])), 'Expected rates in ascending date order, one per day'),
  );
export type FxRates = z.infer<typeof FxRatesSchema>;
