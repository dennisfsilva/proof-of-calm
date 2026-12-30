// The geometry of the chart of value over time (docs/UX.md §7): where its bands and its step line stand, which point
// lies under a finger and where a key leads. No React and no DOM, so the app and the public site's script share it.
import { clamp, nearestIndex } from './chart-geometry';

/** Days are whole numbers, the core's `epochDay`. Amounts are numbers here because they become pixels and nothing else. */
export type WorthShape = {
  readonly from: number;
  /** Today. */
  readonly to: number;
  /** The axis' upper end, above 0; it begins at 0. */
  readonly top: number;
  readonly points: readonly { readonly day: number; readonly value: number }[];
  /** Oldest first, one value for each point. */
  readonly bands: readonly { readonly years: number; readonly values: readonly number[] }[];
  readonly steps: readonly { readonly day: number; readonly against: number }[];
};

export type WorthBox = {
  /** Where the picture ends; the large chart keeps room at its right. */
  readonly end: number;
  readonly height: number;
  /** Room for words above and below. */
  readonly above: number;
  readonly below: number;
};

export type WorthLayout = {
  readonly x: (day: number) => number;
  readonly y: (amount: number) => number;
  readonly at: readonly { readonly x: number; readonly y: number }[];
  /** Oldest first; a band with nothing to draw is left out. */
  readonly bands: readonly { readonly years: number; readonly path: string }[];
  /** Between two bands, where both are at least 4 px thick. */
  readonly seams: readonly string[];
  readonly steps: string;
};

/** Days. A month's last closes lie up to 37 apart; across a longer hole a straight band would invent the closes. */
const JOINED = 45;

/** The least thickness in px of two bands with a seam between them: thinner ones would turn to hatching. */
const SEAM = 4;

const written = (place: number) => String(Math.round(place * 10) / 10);

/**
 * The points a band is drawn through, run by run: from one with a value to its last, and to the one after it if that has
 * none. A run of one point is left out, since it has no width.
 */
function runsOf(values: readonly number[], days: readonly number[]): readonly (readonly number[])[] {
  const runs: number[][] = [];
  values.forEach((value, index) => {
    const near = (days[index] ?? 0) - (days[index - 1] ?? 0) <= JOINED;
    if (near && (values[index - 1] ?? 0) > 0) runs.at(-1)?.push(index);
    else if (value > 0) runs.push([index]);
  });
  return runs.filter((run) => run.length > 1);
}

export function layWorth(shape: WorthShape, box: WorthBox): WorthLayout {
  const span = Math.max(1, shape.to - shape.from);
  const zero = box.height - box.below;
  const x = (day: number) => ((day - shape.from) / span) * box.end;
  const y = (amount: number) => zero - (amount / shape.top) * (zero - box.above);
  const days = shape.points.map(({ day }) => day);
  const place = (index: number, amount: number) => `${written(x(days[index] ?? 0))} ${written(y(amount))}`;

  const sums = days.map(() => 0);
  const stack = shape.bands.map(({ years, values }) => {
    const low = [...sums];
    values.forEach((value, index) => {
      sums[index] = (sums[index] ?? 0) + value;
    });
    return { years, values, low, high: [...sums] };
  });

  const bands = stack.map(({ years, values, low, high }) => {
    const path = runsOf(values, days).map((run) => {
      const over = run.map((index) => place(index, high[index] ?? 0));
      const under = run.filter((index) => (values[index] ?? 0) > 0).map((index) => place(index, low[index] ?? 0));
      const [start, ...rest] = under;
      return `M${[start, ...over, ...rest.reverse()].join('L')}Z`;
    });
    return { years, path: path.join('') };
  });

  const isThick = (value: number) => zero - y(value) >= SEAM;
  const seams = stack.map(({ values, high }, band) => {
    const above = stack.slice(band + 1);
    const marks = values.map((value, index) => {
      const next = above.find((other) => (other.values[index] ?? 0) > 0)?.values[index] ?? 0;
      return isThick(value) && isThick(next) ? 1 : 0;
    });
    return runsOf(marks, days)
      .map((run) => run.filter((index) => marks[index] === 1))
      .filter((run) => run.length > 1)
      .map((run) => `M${run.map((index) => place(index, high[index] ?? 0)).join('L')}`)
      .join('');
  });

  const steps = shape.steps.map(({ day, against }, index) =>
    index === 0 ? `M${written(x(day))} ${written(y(against))}` : `H${written(x(day))}V${written(y(against))}`,
  );

  return {
    x,
    y,
    at: shape.points.map(({ day, value }) => ({ x: x(day), y: y(value) })),
    bands: bands.filter(({ path }) => path !== ''),
    seams: seams.filter((path) => path !== ''),
    steps: steps.length === 0 ? '' : `${steps.join('')}H${written(x(shape.to))}`,
  };
}

/** The nearest point; the earlier on a tie; -1 without points. */
export function pointAt(layout: WorthLayout, x: number): number {
  return nearestIndex(
    layout.at.map((point) => point.x),
    x,
  );
}

/** Up is later here, as on a slider; on the strip Page Up goes back. */
const KEYS = new Map([
  ['ArrowLeft', -1],
  ['ArrowDown', -1],
  ['ArrowRight', 1],
  ['ArrowUp', 1],
  ['PageDown', -12],
  ['PageUp', 12],
  ['Home', Number.NEGATIVE_INFINITY],
  ['End', Number.POSITIVE_INFINITY],
]);

/** Null for a key that is not the chart's. `from` null: nothing chosen yet, so it comes from the last point. */
export function pointByKey(key: string, from: number | null, count: number): number | null {
  const step = KEYS.get(key);
  if (step === undefined || count === 0) return null;
  return clamp((from ?? count - 1) + step, 0, count - 1);
}

/** What had been paid by a day, for the second dot; null before the first step. */
export function againstOn(steps: WorthShape['steps'], day: number): number | null {
  return steps.findLast((step) => step.day <= day)?.against ?? null;
}
