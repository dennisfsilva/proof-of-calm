import {
  type AgeLine,
  addDays,
  ageBands,
  ageLine,
  type CalendarDate,
  type CoinId,
  defined,
  type Entry,
  firstWeeks,
  type HeldPurchase,
  type HeldRecord,
  heldRecord,
  type LastCloses,
  type Money,
  type PriceHistories,
  type PurchaseStrip,
  purchaseStrip,
  type RecordWorth,
  rangesOf,
  recordWorth,
  type WorthDrawing,
  type WorthRange,
  type WorthView,
  worthDays,
  worthDrawing,
  worthView,
} from '@proofofcalm/core';
import type { Dataset, ReferenceDay } from '@proofofcalm/data';
import { creditOf, toPriceHistory } from '../closes/reference-closes';
import { sampleEntries } from './entries';
import type { SampleName, SampleRow } from './rows';

const COINS = ['BTC', 'ETH'] as const satisfies readonly SampleRow['coin'][];
export type SampleCloses = Readonly<Record<SampleRow['coin'], readonly ReferenceDay[]>>;

/**
 * Two days well down. The approved one shows closes of two exchanges, and the stand-in is shown while they have not
 * answered. To change the day, change `HARD_DAY` and nothing else.
 */
export const HARD_DAYS = {
  approved: '2026-12-06' as CalendarDate,
  standIn: '2026-11-21' as CalendarDate,
} as const;
export const HARD_DAY = HARD_DAYS.standIn;

/** The day each sample is shown on. */
export const SAMPLE_DAY: Readonly<Record<SampleName, CalendarDate>> = {
  weeks: '2026-02-06' as CalendarDate,
  threeYears: HARD_DAY,
  elevenYears: HARD_DAY,
};

const CURRENCY = 'EUR';
/** The lines in euros of a drawing, at the most. */
const LINES = 2;

export type SamplePurchases = { readonly strip: PurchaseStrip; readonly line: AgeLine };

export type SampleFigures = SamplePurchases & {
  readonly day: CalendarDate;
  /** The day of the closes behind `worth`: the one before `day`. */
  readonly closeOf: CalendarDate;
  /** Every purchase, those sold since too. */
  readonly bought: number;
  readonly invested: Money;
  readonly worth: RecordWorth;
  /** The calendar of a record's first month; it has no `ranges` yet. */
  readonly weeks: ReturnType<typeof firstWeeks>;
  readonly ranges: readonly {
    readonly range: WorthRange;
    readonly view: WorthView;
    readonly drawing: WorthDrawing;
  }[];
  /** Whose closes these are, from the first purchase to `closeOf`: of two exchanges, of Kraken alone, or some of each. */
  readonly credit: 'both' | 'kraken' | 'mixed';
};

const recordOf = (entries: readonly Entry[]) =>
  heldRecord(entries, { lotScope: 'per-venue', lotRule: 'fifo' }, CURRENCY);
const purchasesIn = ({ coins }: HeldRecord) => coins.flatMap(({ purchases }) => purchases);
const drawnFrom = (purchases: readonly HeldPurchase[], today: CalendarDate): SamplePurchases => ({
  strip: purchaseStrip(purchases, today),
  line: ageLine(purchases, today),
});

/** Without a price, for a page that shows no worth. */
export const samplePurchases = (name: SampleName, today: CalendarDate): SamplePurchases =>
  drawnFrom(purchasesIn(recordOf(sampleEntries(name, today))), today);

/** Throws when a coin has no close of the day before `day`. A day further back without one is no point (DOMAIN §3.19). */
export function sampleFigures(name: SampleName, day: CalendarDate, closes: SampleCloses): SampleFigures {
  const closeOf = addDays(day, -1);
  const datasets = COINS.map((coin): Dataset => {
    const days = closes[coin].filter(({ date }) => date <= closeOf);
    if (days.at(-1)?.date !== closeOf) {
      throw new Error(`No ${coin} close of ${closeOf}, which the sample ${name} needs`);
    }
    return { coin: coin as string as CoinId, currency: CURRENCY, days };
  });
  const histories: PriceHistories = {
    currency: CURRENCY,
    coins: Object.fromEntries(datasets.map((dataset) => [dataset.coin, toPriceHistory(dataset)])),
  };
  const last: LastCloses = {
    currency: CURRENCY,
    coins: Object.fromEntries(datasets.map(({ coin, days }) => [coin, days.at(-1)?.close])),
  };

  const entries = sampleEntries(name, day);
  const first = defined(entries[0], `row of ${name} by ${day}`).date;
  const record = recordOf(entries);
  const purchases = purchasesIn(record);
  const weeks = firstWeeks(first, day);
  const days = worthDays(record, histories, last, CURRENCY, day);
  const bandsOf = ageBands(record, histories, last, CURRENCY, day);
  const ranges = (weeks === null ? rangesOf(first, day) : []).map((range) => {
    const view = worthView(days, range, first, day);
    return {
      range,
      view,
      drawing: defined(worthDrawing(view, bandsOf(view.points), day, LINES) ?? undefined, 'point'),
    };
  });
  const credit = creditOf(datasets, first, closeOf);
  return {
    ...drawnFrom(purchases, day),
    day,
    closeOf,
    bought: purchases.length,
    invested: record.invested,
    worth: recordWorth(record, last, CURRENCY),
    weeks,
    ranges,
    credit: credit === 'mean' ? 'both' : credit,
  };
}
