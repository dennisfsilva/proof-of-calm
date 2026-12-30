// The geometry of the chart of value over time (docs/UX.md §7): where its bands and its step line stand, which point
// lies under a finger and where a key leads. No React and no DOM, so the app and the public site's script share it.
import { clamp } from './chart-geometry';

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
  /** Oldest first; a band with nothing to draw is left out. Then the bars of single points, again oldest first. */
  readonly bands: readonly { readonly years: number; readonly path: string }[];
  /** Between two bands, where both are at least 4 px thick. */
  readonly seams: readonly string[];
  readonly steps: string;
};

/**
 * Days between two points, which are more than the days without a close: by the month, 27 of those at a month's end put
 * 52 between its points. A month's last closes lie up to 37 apart; across a longer hole a band would invent the closes.
 */
export const JOINED = 45;

/** The least thickness in px of two bands with a seam between them: thinner ones would turn to hatching. */
const SEAM = 4;

/** The width in px of a point joined on neither side: a purchase made today, or one day between two holes. */
export const LONE = 2;

/** Two distances in px closer than this are the same one: the places are fractions, and their last digits are rounded. */
const SAME = 1e-6;

/** A place in px as a path holds it. */
export const written = (place: number) => String(Math.round(place * 10) / 10);

/** The points drawn through, run by run: every stretch of points of which each is joined to the one before it. */
function runsOf(joined: readonly boolean[]): readonly (readonly number[])[] {
  const runs: number[][] = [];
  joined.forEach((isJoined, index) => {
    if (!isJoined) return;
    if (joined[index - 1] === true) runs.at(-1)?.push(index);
    else runs.push([index - 1, index]);
  });
  return runs;
}

/**
 * The height of an edge at each point, in amounts. What begins at a point has no place before it, so the edges above it
 * come to the point without it and leave with it.
 */
type Edge = { readonly come: readonly number[]; readonly leave: readonly number[] };

export function layWorth(shape: WorthShape, box: WorthBox): WorthLayout {
  const span = Math.max(1, shape.to - shape.from);
  const zero = box.height - box.below;
  const x = (day: number) => ((day - shape.from) / span) * box.end;
  const y = (amount: number) => zero - (amount / shape.top) * (zero - box.above);
  const days = shape.points.map(({ day }) => day);
  const isNear = days.map((day, index) => day - (days[index - 1] ?? Number.NEGATIVE_INFINITY) <= JOINED);
  const place = (index: number, amount: number) => `${written(x(days[index] ?? 0))} ${written(y(amount))}`;
  /** Along an edge through a run, straight up where something under it begins, but not past the run's two ends. */
  const along = (run: readonly number[], { come, leave }: Edge) =>
    run.flatMap((index, at) => {
      const arriving = at === 0 ? [] : [place(index, come[index] ?? 0)];
      const leaving = at === run.length - 1 ? [] : [place(index, leave[index] ?? 0)];
      return arriving[0] === leaving[0] ? arriving : [...arriving, ...leaving];
    });

  const come = days.map(() => 0);
  const leave = days.map(() => 0);
  const stack = shape.bands.map(({ years, values }) => {
    // From a point with a value to the next, also when that one has none: the band ends there.
    const joined = values.map((_, index) => isNear[index] === true && (values[index - 1] ?? 0) > 0);
    const low: Edge = { come: [...come], leave: [...leave] };
    values.forEach((value, index) => {
      leave[index] = (leave[index] ?? 0) + value;
      if (joined[index] === true) come[index] = (come[index] ?? 0) + value;
    });
    return { years, values, joined, low, high: { come: [...come], leave: [...leave] } };
  });

  const bands = stack.map(({ years, values, joined, low, high }) => {
    const path = runsOf(joined).map((run) => {
      const [start, ...under] = along(run, low);
      // Where the band has come down to nothing its two edges meet, and the point is written once.
      if ((values[run.at(-1) ?? 0] ?? 0) === 0) under.pop();
      return `M${[start, ...along(run, high), ...under.reverse()].join('L')}Z`;
    });
    return { years, path: path.join('') };
  });

  // Before a hole and at the end nothing leaves a point, so what begins there stands as a bar, with all that lies on it.
  // A younger band can end at that point below its bar's foot, so the bars are drawn over every band.
  const bars = stack.map(({ years, values, low, high }) => {
    const path = values.map((value, index) => {
      if (value === 0 || isNear[index + 1] === true || high.come[index] === high.leave[index]) return '';
      const left = clamp(x(days[index] ?? 0) - LONE / 2, 0, box.end - LONE);
      const [foot, top] = [low, high].map(({ leave }) => written(y(leave[index] ?? 0)));
      return `M${written(left)} ${foot}V${top}H${written(left + LONE)}V${foot}Z`;
    });
    return { years, path: path.join('') };
  });

  const isThick = (value: number) => zero - y(value) >= SEAM;
  const seams = stack.map(({ values, joined, high }, band) => {
    const above = stack.slice(band + 1);
    // From one point to the next, both bands are thick at both; one that begins at the later point is not there yet.
    const marks = joined.map((isJoined, index) => {
      const there = above.filter((other) => other.joined[index] === true);
      return (
        isJoined &&
        [index - 1, index].every((at) => {
          const next = there.find((other) => (other.values[at] ?? 0) > 0)?.values[at] ?? 0;
          return isThick(values[at] ?? 0) && isThick(next);
        })
      );
    });
    return runsOf(marks)
      .map((run) => `M${along(run, high).join('L')}`)
      .join('');
  });

  const steps = shape.steps.map(({ day, against }, index) =>
    index === 0 ? `M${written(x(day))} ${written(y(against))}` : `H${written(x(day))}V${written(y(against))}`,
  );

  return {
    x,
    y,
    at: shape.points.map(({ day, value }) => ({ x: x(day), y: y(value) })),
    bands: [...bands, ...bars].filter(({ path }) => path !== ''),
    seams: seams.filter((path) => path !== ''),
    steps: steps.length === 0 ? '' : `${steps.join('')}H${written(x(shape.to))}`,
  };
}

/** The nearest point; the earlier on a tie; -1 without points. */
export function pointAt(layout: WorthLayout, x: number): number {
  const away = layout.at.map((point) => Math.abs(point.x - x));
  const least = Math.min(...away);
  return away.findIndex((distance) => distance - least < SAME);
}

/** Up is later, as on a slider. */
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
