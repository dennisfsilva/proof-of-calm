// The record's chart as places on its two axes (docs/DOMAIN.md §3.20): the picture lays them out and works no figure
// out itself.
import { type CalendarDate, epochDay } from '../dates/calendar';
import { decimalPlaces, type Money, max } from '../money/decimal';
import { roundHalfEven, toSteps } from '../money/steps';
import { defined } from '../result';
import { type AxisDate, type AxisDates, axisDates, moneyLines } from './worth-axis';
import type { AgeBand } from './worth-bands';
import type { WorthView } from './worth-view';

export type WorthDrawing = {
  /**
   * Days are `epochDay`; each amount is a part of the axis, 0 to 1. The same shape as `WorthShape` of packages/ui, which
   * this package may not import: change the two together.
   */
  readonly shape: {
    readonly from: number;
    readonly to: number;
    readonly top: 1;
    readonly points: readonly { readonly day: number; readonly value: number }[];
    readonly bands: readonly { readonly years: number; readonly values: readonly number[] }[];
    readonly steps: readonly { readonly day: number; readonly against: number }[];
  };
  /** The lowest first; the last is the axis' upper end. */
  readonly lines: readonly { readonly at: number; readonly amount: Money }[];
  /** `at`: its index in `points`. */
  readonly highest: { readonly at: number; readonly date: CalendarDate } | null;
  readonly dates: {
    readonly kind: AxisDates['kind'];
    readonly all: readonly (AxisDate & { readonly day: number })[];
    readonly steps: readonly number[];
  };
};

/** A part of the axis has six places. */
const PART_STEPS = 1_000_000;

/** Null without a point. `most`: 2 lines on Home, 4 on the large chart. */
export function worthDrawing(
  view: WorthView,
  bands: readonly AgeBand[],
  today: CalendarDate,
  most: number,
): WorthDrawing | null {
  if (view.points.length === 0) return null;
  const { highest } = view;
  const reached = max(highest?.value ?? ('0' as Money), ...view.steps.map(({ against }) => against));
  const lines = moneyLines(reached, most);
  const top = defined(lines.at(-1), 'line');
  const end = toSteps(top, 0);
  // A part of the axis is a place on the picture, so no amount becomes a number (ADR-0017). Whole steps, as many places
  // as the amount has: a chart has some thousands of parts, and dividing decimals took most of its time.
  const part = (amount: Money) => {
    const places = decimalPlaces(amount);
    const over = toSteps(amount, places) * BigInt(PART_STEPS);
    return Number(roundHalfEven(over, end * 10n ** BigInt(places))) / PART_STEPS;
  };
  const to = epochDay(today);
  const { kind, dates, steps } = axisDates(view.from, today);
  return {
    shape: {
      // A day before today at least, so that a record bought today stands at the right edge.
      from: Math.min(epochDay(view.from), to - 1),
      to,
      top: 1,
      points: view.points.map(({ date, value }) => ({ day: epochDay(date), value: part(value) })),
      bands: bands.map(({ years, values }) => ({ years, values: values.map(part) })),
      steps: view.steps.map(({ date, against }) => ({ day: epochDay(date), against: part(against) })),
    },
    lines: lines.map((amount) => ({ at: part(amount), amount })),
    highest: highest && { at: view.points.findIndex(({ date }) => date === highest.date), date: highest.date },
    dates: { kind, all: dates.map((each) => ({ ...each, day: epochDay(each.date) })), steps },
  };
}
