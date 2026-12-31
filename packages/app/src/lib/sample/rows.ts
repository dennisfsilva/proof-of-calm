import {
  type CalendarDate,
  CalendarDateSchema,
  type Money,
  MoneySchema,
  type Units,
  UnitsSchema,
} from '@proofofcalm/core';
import * as z from 'zod/mini';
import elevenYears from './eleven-years.json' with { type: 'json' };
import threeYears from './three-years.json' with { type: 'json' };
import weeks from './weeks.json' with { type: 'json' };

const FILES = { weeks, threeYears, elevenYears };
export type SampleName = keyof typeof FILES;

export type SampleRow = {
  readonly kind: 'buy' | 'sell' | 'move';
  readonly date: CalendarDate;
  readonly coin: 'BTC' | 'ETH';
  /** In euros: what a purchase cost or a sale brought in. Null on a move. */
  readonly amount: Money | null;
  readonly units: Units;
  readonly place: string;
  /** A move's alone, as `received` is. */
  readonly to?: string;
  readonly received?: Units;
};

const CoinSchema = z.enum(['BTC', 'ETH']);
const PlaceSchema = z.string().check(z.minLength(1));

const TradeSchema = z.pipe(
  z.tuple([z.enum(['buy', 'sell']), CalendarDateSchema, CoinSchema, MoneySchema, UnitsSchema, PlaceSchema]),
  z.transform(([kind, date, coin, amount, units, place]): SampleRow => ({ kind, date, coin, amount, units, place })),
);
const MoveSchema = z.pipe(
  z.tuple([z.literal('move'), CalendarDateSchema, CoinSchema, UnitsSchema, PlaceSchema, PlaceSchema, UnitsSchema]),
  z.transform(
    ([kind, date, coin, units, place, to, received]): SampleRow => ({
      kind,
      date,
      coin,
      amount: null,
      units,
      place,
      to,
      received,
    }),
  ),
);
const RowsSchema = z.array(z.union([TradeSchema, MoveSchema]));

/** A row that does not read is refused with its number, which counts from 1. */
export function parseRows(name: SampleName, source: unknown): readonly SampleRow[] {
  const parsed = RowsSchema.safeParse(source);
  if (parsed.success) return parsed.data;
  const [issue] = parsed.error.issues;
  const [index] = issue?.path ?? [];
  throw new Error(`Sample ${name}${typeof index === 'number' ? `, row ${index + 1}` : ''}: ${issue?.message}`);
}

const read = new Map<SampleName, readonly SampleRow[]>();

/** The rows of a sample, the oldest first. */
export function sampleRows(name: SampleName): readonly SampleRow[] {
  const rows = read.get(name) ?? parseRows(name, FILES[name]);
  read.set(name, rows);
  return rows;
}
