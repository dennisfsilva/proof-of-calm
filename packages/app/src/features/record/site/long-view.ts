import {
  abs,
  type CalendarDate,
  type CoinId,
  compare,
  compareDates,
  dateScale,
  decimal,
  downsample,
  linearScale,
  linePath,
  type Money,
  max,
  min,
  minus,
  type Pixel,
  type Point,
  type Price,
  type PriceHistory,
  paddedDomain,
  plus,
  round,
  ticks,
  type Units,
  type ValuePoint,
  valueAt,
} from '@proofofcalm/core';
import type { Purchase } from './record';

// The record page's long view (docs/DOMAIN.md §3.11, its last list; the chart's helpers in §3.14): the money put in
// as it grew, what the units bought were worth on each day, and the chart of both on one axis. Amounts stay exact
// decimals; only pixels are numbers.

/** The money put in up to and including `date`. */
export type PutInStep = { readonly date: CalendarDate; readonly putIn: Money };

const ZERO = decimal<Money>('0');
const byDate = (a: { readonly date: CalendarDate }, b: { readonly date: CalendarDate }) => compareDates(a.date, b.date);

/** One step a purchase day, oldest first: the running total of what was paid. Every purchase counts, units or none. */
export function putInSteps(purchases: readonly Purchase[]): PutInStep[] {
  const steps: PutInStep[] = [];
  let total = ZERO;
  for (const each of [...purchases].sort(byDate)) {
    total = plus(total, each.paid);
    if (steps.at(-1)?.date === each.date) steps.pop();
    steps.push({ date: each.date, putIn: total });
  }
  return steps;
}

type Lot = { readonly coin: CoinId; readonly date: CalendarDate; readonly units: Units };

/** The units held each day times that coin's close on that day; null when a held coin has no close dated that day. */
function worthOn(
  held: ReadonlyMap<CoinId, Units>,
  closes: ReadonlyMap<CoinId, ReadonlyMap<CalendarDate, Price>>,
  date: CalendarDate,
): Money | null {
  let total = ZERO;
  for (const [coin, units] of held) {
    const close = closes.get(coin)?.get(date);
    if (close === undefined) return null;
    total = plus(total, valueAt(units, close));
  }
  return total;
}

/**
 * What the units bought were worth on each day from the first purchase to `through`: the units held that day times
 * that day's own close (never core `closeOn`, which fills a missing day from a neighbour's close and carries the last
 * close forward, packages/data/DATA-LICENSE.md). A day a held coin has no close for is left out, so the series ends at
 * the last day every held coin has a close. Null when a purchase has no units, a bought coin's closes are not loaded,
 * or no day is left.
 */
export function worthSeries(
  purchases: readonly Purchase[],
  histories: ReadonlyMap<CoinId, PriceHistory>,
  through: CalendarDate,
): ValuePoint[] | null {
  const lots: Lot[] = [];
  const closes = new Map<CoinId, ReadonlyMap<CalendarDate, Price>>();
  for (const { coin, date, units } of [...purchases].sort(byDate)) {
    const history = histories.get(coin);
    if (units === null || history === undefined) return null;
    lots.push({ coin, date, units });
    if (!closes.has(coin)) closes.set(coin, new Map(history));
  }
  const first = lots[0];
  if (first === undefined) return null;
  const days = [...new Set([...closes.values()].flatMap((byDay) => [...byDay.keys()]))]
    .filter((date) => date >= first.date && date <= through)
    .sort(compareDates);

  const held = new Map<CoinId, Units>();
  const series: ValuePoint[] = [];
  let next = 0;
  for (const date of days) {
    for (let lot = lots[next]; lot !== undefined && lot.date <= date; lot = lots[++next]) {
      held.set(lot.coin, plus(held.get(lot.coin) ?? decimal<Units>('0'), lot.units));
    }
    const value = worthOn(held, closes, date);
    if (value !== null) series.push({ date, value });
  }
  return series.length === 0 ? null : series;
}

/**
 * Why `worthSeries` gave null, in its order: a purchase without units, a bought coin's file not loaded, a bought coin's
 * file holding no day (so no end date to name), no day left after the closes' end.
 */
export type NoWorth = 'noUnits' | 'notLoaded' | 'noClosesNone' | 'noCloses';

export function noWorthReason(purchases: readonly Purchase[], histories: ReadonlyMap<CoinId, PriceHistory>): NoWorth {
  if (purchases.some((each) => each.units === null)) return 'noUnits';
  if (purchases.some((each) => !histories.has(each.coin))) return 'notLoaded';
  return closesEnd(purchases, histories) === null ? 'noClosesNone' : 'noCloses';
}

/**
 * The last day every coin bought has a close on: the earliest of their files' last close days, which `noCloses` names.
 * Null when a bought coin's closes are not loaded or hold no day.
 */
export function closesEnd(
  purchases: readonly Purchase[],
  histories: ReadonlyMap<CoinId, PriceHistory>,
): CalendarDate | null {
  let end: CalendarDate | null = null;
  for (const coin of new Set(purchases.map((each) => each.coin))) {
    const days = [...(histories.get(coin) ?? [])].map(([date]) => date);
    const last = days.sort(compareDates).at(-1);
    if (last === undefined) return null;
    if (end === null || compareDates(last, end) < 0) end = last;
  }
  return end;
}

/** The money put in up to and including `date`: the gap's put-in on the worth line's last day. */
export const putInOn = (steps: readonly PutInStep[], date: CalendarDate): Money =>
  steps.findLast((step) => compareDates(step.date, date) <= 0)?.putIn ?? ZERO;

export type Gap = { readonly kind: 'above' | 'below' | 'even'; readonly amount: Money };

/** The cents the gap sentence writes euros in, rounded half to even as lib/format's money rounds. */
const asWritten = (value: Money): Money => round(value, 2, 'half-even');

/**
 * How far the worth stands above or below the money put in, in exact cents: the worth as the sentence writes it less
 * the money put in as it writes it. Two amounts written alike are even, never "€0.00 below"; the three amounts the
 * sentence writes always agree.
 */
export function gap(putIn: Money, worth: Money): Gap {
  const [paid, worthWritten] = [asWritten(putIn), asWritten(worth)];
  const order = compare(worthWritten, paid);
  return { kind: order > 0 ? 'above' : order < 0 ? 'below' : 'even', amount: abs(minus(worthWritten, paid)) };
}

/** Years of daily closes become about one point every few pixels of the page's chart. */
const WORTH_POINTS = 240;
const Y_TICKS = 4;

export type LongViewGeometry = {
  readonly putInPath: string;
  /** Empty when there is no worth series, or when it is one point on a chart of several days (then `worthDot`). */
  readonly worthPath: string;
  /** The worth's one point on a chart of several days, on its own day: a line from it would fill days with no close. */
  readonly worthDot: { readonly x: Pixel; readonly y: Pixel } | null;
  readonly yTicks: readonly { readonly value: Money; readonly y: Pixel }[];
  /** The first and the last day drawn; one when they are the same day. */
  readonly xTicks: readonly { readonly date: CalendarDate; readonly x: Pixel }[];
};

const NOTHING_DRAWN: LongViewGeometry = { putInPath: '', worthPath: '', worthDot: null, yTicks: [], xTicks: [] };

/**
 * On a chart of one day every point shares one x, and a lone moveto draws nothing: the line becomes a level segment
 * across the plot at its last y. Never on a chart of several days, where it would draw days that have no close.
 */
function levelWhenOneDay(points: readonly Point[], oneDay: boolean, width: number): readonly Point[] {
  const last = points.at(-1);
  if (!oneDay || last === undefined) return points;
  return [
    [0, last[1]],
    [width, last[1]],
  ];
}

/**
 * Both lines in viewBox units on one value axis from zero (ADR-0022: never a dual axis). The put-in line holds its level
 * until the next purchase day and runs on to the last day drawn; the worth line is downsampled, its axis is not, and
 * draws only at days the worth series holds.
 */
export function chartGeometry(
  steps: readonly PutInStep[],
  worth: readonly ValuePoint[] | null,
  view: { readonly width: number; readonly height: number },
): LongViewGeometry {
  const first = steps[0];
  const last = steps.at(-1);
  if (first === undefined || last === undefined) return NOTHING_DRAWN;
  const lastWorth = worth?.at(-1);
  const end = lastWorth !== undefined && compareDates(lastWorth.date, last.date) > 0 ? lastWorth.date : last.date;
  const values = [...steps.map((step) => step.putIn), ...(worth ?? []).map((point) => point.value)];
  const [low, high] = [min(ZERO, ...values), max(ZERO, ...values)];
  const top = paddedDomain([low, high])[1];
  const x = dateScale([first.date, end], [0, view.width]);
  const y = linearScale<Money>([low, top], [view.height, 0]);

  const putIn: Point[] = [];
  steps.forEach((step, index) => {
    const before = steps[index - 1];
    if (before !== undefined) putIn.push([x(step.date), y(before.putIn)]);
    putIn.push([x(step.date), y(step.putIn)]);
  });
  if (end !== last.date) putIn.push([x(end), y(last.putIn)]);

  const drawn = (worth === null ? [] : downsample(worth, WORTH_POINTS)).map((p) => [x(p.date), y(p.value)] as const);
  const oneDay = end === first.date;
  const [lone] = !oneDay && drawn.length === 1 ? drawn : [];
  return {
    putInPath: linePath(levelWhenOneDay(putIn, oneDay, view.width)),
    worthPath: lone === undefined ? linePath(levelWhenOneDay(drawn, oneDay, view.width)) : '',
    worthDot: lone === undefined ? null : { x: lone[0], y: lone[1] },
    yTicks: ticks(low, top, Y_TICKS).map((value) => ({ value, y: y(value) })),
    xTicks: (oneDay ? [first.date] : [first.date, end]).map((date) => ({ date, x: x(date) })),
  };
}

/** A viewBox coordinate as a percent of the viewBox, to three places, for the chart's labels svg, which has none. */
export const percent = (value: number, of: number): string => `${Math.round((value / of) * 100_000) / 1000}%`;

/**
 * The decimals every money tick is written with: whole euros while every tick is one, else the finest tick's fraction
 * digits and at least cents, on all of them. A chart whose top is a euro reads €0.20 steps, never €0, €0, €1, and one
 * whose top is a cent reads €0.002 steps, never €0.00, €0.00, €0.01. Counted from the ticks' exact strings.
 */
export const tickDecimals = (yTicks: readonly { readonly value: Money }[]): number => {
  const digits = (value: Money) => (value.split('.')[1] ?? '').replace(/0+$/, '').length;
  const finest = Math.max(0, ...yTicks.map((tick) => digits(tick.value)));
  return finest === 0 ? 0 : Math.max(2, finest);
};
