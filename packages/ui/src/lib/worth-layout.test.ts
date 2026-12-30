import { describe, expect, it } from 'vitest';
import { randomWorths } from './worth.testing';
import { againstOn, layWorth, pointAt, pointByKey, type WorthBox, type WorthShape } from './worth-layout';

/** With `top` 100 and days 0 to 10: x = 10 × day, y = 110 − amount. */
const BOX: WorthBox = { end: 100, height: 120, above: 10, below: 10 };

/** One band per list, oldest first; the points' values are their sums. */
function shape(days: readonly number[], lists: readonly (readonly number[])[], to = days.at(-1) ?? 0): WorthShape {
  return {
    from: 0,
    to,
    top: 100,
    points: days.map((day, at) => ({ day, value: lists.reduce((sum, list) => sum + (list[at] ?? 0), 0) })),
    bands: lists.map((values, index) => ({ years: lists.length - 1 - index, values })),
    steps: [],
  };
}
const lay = (days: readonly number[], ...lists: readonly (readonly number[])[]) => layWorth(shape(days, lists), BOX);
const paths = (days: readonly number[], ...lists: readonly (readonly number[])[]) =>
  lay(days, ...lists).bands.map(({ path }) => path);

const STEPS = [
  { day: 0, against: 50 },
  { day: 5, against: 70 },
];
const DAYS = [0, 5, 10];
const WORKED = layWorth(
  {
    ...shape(DAYS, [
      [50, 60, 40],
      [0, 20, 30],
    ]),
    steps: STEPS,
  },
  BOX,
);

describe('layWorth', () => {
  it('goes from the first day to today, and from nothing at the bottom to the top', () => {
    const { x, y } = layWorth({ ...shape([110], [[5]], 120), from: 100 }, { ...BOX, end: 300, above: 20 });
    expect([x(100), x(110), x(120)]).toEqual([0, 150, 300]);
    expect([y(0), y(50), y(100)]).toEqual([110, 65, 20]);
  });

  it('counts a span under one day as one', () => {
    const { x, at } = lay([0], [50]);
    expect([x(0), x(1)]).toEqual([0, 100]);
    expect(at).toEqual([{ x: 0, y: 60 }]);
  });

  it('puts each point at its value', () => {
    expect(WORKED.at).toEqual([
      { x: 0, y: 60 },
      { x: 50, y: 30 },
      { x: 100, y: 40 },
    ]);
  });

  it('lays the bands on each other, the oldest at the bottom', () => {
    expect(WORKED.bands).toEqual([
      { years: 1, path: 'M0 110L0 60L50 50L100 70L100 110L50 110Z' },
      { years: 0, path: 'M50 50L50 30L100 40L100 70Z' },
    ]);
  });

  it('writes places with one decimal and no trailing zero', () => {
    expect(paths([0, 3, 7], [33.33, 50, 66.66])).toEqual(['M0 110L0 76.7L42.9 60L100 43.3L100 110L42.9 110Z']);
  });

  it('runs a band down to nothing at the point after its last', () => {
    expect(paths([0, 5, 10], [50, 60, 0])).toEqual(['M0 110L0 60L50 50L100 110L50 110Z']);
    expect(paths([0, 5, 10], [50, 0, 0])).toEqual(['M0 110L0 60L50 110Z']);
  });

  it('draws a band sold and bought again in two runs', () => {
    expect(paths([0, 2, 4, 6, 10], [50, 60, 0, 40, 30])).toEqual([
      'M0 110L0 60L20 50L40 110L20 110ZM60 110L60 70L100 80L100 110Z',
    ]);
  });

  it('joins points 45 days apart and none further', () => {
    expect(paths([0, 45, 90], [50, 60, 40])).toEqual(['M0 110L0 60L50 50L100 70L100 110L50 110Z']);
    expect(paths([0, 46], [50, 60])).toEqual(['M0 110V60H2V110ZM98 110V50H100V110Z']);
    expect(layWorth(shape([0, 5, 60, 65], [[50, 50, 50, 50]], 100), BOX).bands[0]?.path).toBe(
      'M0 110L0 60L5 60L5 110ZM60 110L60 60L65 60L65 110Z',
    );
  });

  it('ends a band at its last point when the point after it is too far', () => {
    expect(layWorth(shape([0, 5, 60], [[50, 50, 0]], 100), BOX).bands[0]?.path).toBe('M0 110L0 60L5 60L5 110Z');
  });

  it('draws what is joined on neither side as a bar 2 px wide on its point, inside the picture', () => {
    expect(paths(DAYS, [50, 60, 40], [0, 0, 30])).toEqual([
      'M0 110L0 60L50 50L100 70L100 110L50 110Z',
      'M98 70V40H100V70Z',
    ]);
    expect(paths([0, 60], [50, 50])).toEqual(['M0 110V60H2V110ZM98 110V60H100V110Z']);
    expect(paths([0, 50, 100], [50, 50, 50], [0, 20, 0])).toEqual([
      'M0 110V60H2V110ZM49 110V60H51V110ZM98 110V60H100V110Z',
      'M49 60V40H51V60Z',
    ]);
  });

  it('gives such a bar no seam', () => {
    expect(lay([0, 60], [50, 50], [20, 20]).seams).toEqual([]);
  });

  it('lets what begins at a point rise straight up there, and what lies on it with it', () => {
    expect(paths(DAYS, [0, 50, 50], [20, 20, 20])).toEqual([
      'M50 110L50 60L100 60L100 110Z',
      'M0 110L0 90L50 90L50 40L100 40L100 60L50 60L50 110Z',
    ]);
    expect(paths(DAYS, [20, 20, 20], [0, 30, 30], [10, 10, 10])).toEqual([
      'M0 110L0 90L50 90L100 90L100 110L50 110Z',
      'M50 90L50 60L100 60L100 90Z',
      'M0 90L0 80L50 80L50 50L100 50L100 60L50 60L50 90Z',
    ]);
  });

  it('does so when a band begins again', () => {
    expect(paths([0, 2, 4, 10], [50, 0, 50, 50], [20, 20, 20, 20])).toEqual([
      'M0 110L0 60L20 110ZM40 110L40 60L100 60L100 110Z',
      'M0 60L0 40L20 90L40 90L40 40L100 40L100 60L40 60L40 110L20 110Z',
    ]);
  });

  it('slopes down with what ends at a point where another begins', () => {
    expect(paths(DAYS, [40, 0, 0], [0, 30, 30], [20, 20, 20])).toEqual([
      'M0 110L0 70L50 110Z',
      'M50 110L50 80L100 80L100 110Z',
      'M0 70L0 50L50 90L50 60L100 60L100 80L50 80L50 110Z',
    ]);
  });

  it('leaves a band where it was when another begins at its last point, and stands both there as bars', () => {
    const { bands } = lay([0, 30], [0, 50], [20, 20]);
    expect(bands).toEqual([
      { years: 0, path: 'M0 110L0 90L100 90L100 110Z' },
      { years: 1, path: 'M98 110V60H100V110Z' },
      { years: 0, path: 'M98 60V40H100V60Z' },
    ]);
    expect(paths([0, 5, 60], [0, 50, 50], [20, 20, 20])).toEqual([
      'M0 110L0 90L8.3 90L8.3 110Z',
      'M7.3 110V60H9.3V110ZM98 110V60H100V110Z',
      'M7.3 60V40H9.3V60ZM98 60V40H100V60Z',
    ]);
  });

  it('draws nothing without a point', () => {
    expect(lay([])).toMatchObject({ at: [], bands: [], seams: [], steps: '' });
  });
});

describe('the seams', () => {
  it('lie on the upper edge of a band where the next one lies on it', () => {
    expect(WORKED.seams).toEqual(['M50 50L100 70']);
  });

  it('need both bands to be 4 px thick', () => {
    expect(lay(DAYS, [4, 4, 4], [4, 4, 4]).seams).toEqual(['M0 106L50 106L100 106']);
    expect(lay(DAYS, [3.9, 3.9, 3.9], [4, 4, 4]).seams).toEqual([]);
    expect(lay(DAYS, [4, 4, 4], [3.9, 3.9, 3.9]).seams).toEqual([]);
  });

  it('look past a band that has nothing there', () => {
    expect(lay(DAYS, [50, 50, 50], [0, 0, 0], [20, 20, 20]).seams).toEqual(['M0 60L50 60L100 60']);
  });

  it('rise with their edge where an older band begins, but not at their last point', () => {
    expect(lay(DAYS, [0, 50, 50], [20, 20, 20], [10, 10, 10]).seams).toEqual([
      'M50 60L100 60',
      'M0 90L50 90L50 40L100 40',
    ]);
    expect(lay([0, 5], [0, 50], [20, 20], [10, 10]).seams).toEqual(['M0 90L100 90']);
  });

  it('take a band that begins above them from its first point on, not before', () => {
    expect(lay([0, 5], [30, 30], [20, 0], [0, 20]).seams).toEqual([]);
    expect(lay(DAYS, [30, 30, 30], [0, 1, 1], [20, 20, 20]).seams).toEqual(['M0 80L50 80']);
  });

  it('stop where a band is thin and where the points are too far apart, and need two points', () => {
    expect(lay([0, 2, 4, 6, 8, 10], [50, 50, 50, 50, 50, 50], [20, 20, 1, 20, 1, 20]).seams).toEqual(['M0 60L20 60']);
    expect(
      layWorth(
        shape(
          [0, 5, 60, 65],
          [
            [50, 50, 50, 50],
            [20, 20, 20, 20],
          ],
          100,
        ),
        BOX,
      ).seams,
    ).toEqual(['M0 60L5 60M60 60L65 60']);
  });
});

describe('the step line', () => {
  it('is level until the day it changes, and runs on to today', () => {
    expect(WORKED.steps).toBe('M0 60H50V40H100');
    expect(layWorth({ ...shape([2], [[50]], 10), steps: [{ day: 2, against: 50 }] }, BOX).steps).toBe('M20 60H100');
  });
});

describe('pointAt', () => {
  it('finds the nearest point, the earlier on a tie', () => {
    expect([24, 26, 25, 75, 76].map((x) => pointAt(WORKED, x))).toEqual([0, 1, 0, 1, 2]);
    expect([-20, 120].map((x) => pointAt(WORKED, x))).toEqual([0, 2]);
  });

  it('gives the earlier on a tie at every span, whatever the rounding of the places', () => {
    const DAY_BY_DAY = Array.from({ length: 401 }, (_, day) => day);
    const wrong: string[] = [];
    let ties = 0;
    for (const span of DAY_BY_DAY.slice(1)) {
      const layout = layWorth(shape(DAY_BY_DAY.slice(0, span + 1), []), { ...BOX, end: 320 });
      for (let finger = 1; finger < 320; finger += 1) {
        // In half days from the first point: an odd whole number is exactly halfway between two points.
        const halves = (2 * span * finger) / 320;
        if (halves % 2 !== 1) continue;
        ties += 1;
        if (pointAt(layout, finger) !== (halves - 1) / 2) wrong.push(`${span} days, ${finger} px`);
      }
    }
    expect(wrong).toEqual([]);
    expect(ties).toBeGreaterThan(1000);
  });

  it('is -1 without points', () => {
    expect(pointAt(lay([]), 5)).toBe(-1);
  });
});

describe('pointByKey', () => {
  it('goes one point, twelve, or to an end: left and down back, right and up forward', () => {
    const lead = (key: string) => pointByKey(key, 14, 30);
    expect([lead('ArrowLeft'), lead('ArrowDown'), lead('ArrowRight'), lead('ArrowUp')]).toEqual([13, 13, 15, 15]);
    expect([lead('PageDown'), lead('PageUp')]).toEqual([2, 26]);
    expect([lead('Home'), lead('End')]).toEqual([0, 29]);
  });

  it('takes no step past an end', () => {
    expect([pointByKey('ArrowLeft', 0, 30), pointByKey('PageDown', 5, 30)]).toEqual([0, 0]);
    expect([pointByKey('ArrowRight', 29, 30), pointByKey('PageUp', 25, 30)]).toEqual([29, 29]);
  });

  it('comes from the last point when nothing is chosen', () => {
    expect([pointByKey('ArrowLeft', null, 30), pointByKey('ArrowRight', null, 30)]).toEqual([28, 29]);
    expect(pointByKey('PageDown', null, 30)).toBe(17);
  });

  it('leaves every other key, and a chart without points, alone', () => {
    expect(pointByKey('Escape', 3, 30)).toBeNull();
    expect(pointByKey('toString', 3, 30)).toBeNull();
    expect(pointByKey('End', null, 0)).toBeNull();
  });
});

describe('againstOn', () => {
  it('is what the last step up to that day says, and nothing before the first', () => {
    expect([4, 5, 99].map((day) => againstOn(STEPS, day))).toEqual([50, 70, 70]);
    expect(againstOn(STEPS, -1)).toBeNull();
    expect(againstOn([], 5)).toBeNull();
  });
});

describe('random charts', () => {
  const charts = randomWorths(200).map(({ shape: drawn, box }) => ({ drawn, box, layout: layWorth(drawn, box) }));
  const BAR = /M([\d.]+) [\d.]+V([\d.]+)H([\d.]+)V[\d.]+Z/g;
  /** The corners of paths made of M, L and Z: the bars of single points, written with V and H, have none. */
  const corners = (path: string) =>
    [...path.replaceAll(BAR, '').matchAll(/[ML]([^ ]+) ([^MLZ]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

  const bars = (path: string) =>
    [...path.matchAll(BAR)].map(([, left, top, right]) => ({
      left: Number(left),
      top: Number(top),
      right: Number(right),
    }));

  it('have their topmost edge at the value of each point', () => {
    let seen = 0;
    let lone = 0;
    for (const { drawn, layout } of charts) {
      const highest = new Map<number, number>();
      for (const [x = 0, y = 0] of layout.bands.flatMap(({ path }) => corners(path)))
        highest.set(x, Math.min(y, highest.get(x) ?? y));
      const standing = layout.bands.flatMap(({ path }) => bars(path));
      const isAt = (edge: number, value: number) => Math.abs(edge - layout.y(value)) < 0.0501;
      drawn.points.forEach(({ day, value }, index) => {
        if (value === 0) return;
        const x = Math.round(layout.x(day) * 10) / 10;
        const edge = highest.get(x) ?? Number.POSITIVE_INFINITY;
        const next = drawn.points[index + 1];
        // Before a hole, or at the end, what stands at this point alone is a bar over it.
        const isLast = next === undefined || next.day - day > 45;
        const isCovered = standing.some(({ left, top, right }) => left <= x && x <= right && isAt(top, value));
        expect(isAt(edge, value) || (isLast && isCovered), `${x} ${edge} ${layout.y(value)}`).toBe(true);
        seen += 1;
        if (!isAt(edge, value)) lone += 1;
      });
      for (const { left, right } of standing) expect(right - left).toBeCloseTo(2, 5);
    }
    expect(seen).toBeGreaterThan(5000);
    expect(lone).toBeGreaterThan(100);
  });

  it('leave nothing blank and cover nothing twice between two joined points', () => {
    const outlines = (path: string) => path.split(/(?=M)/);
    /** Halfway from each point to the next, the heights at which an outline crosses, from the bottom up. */
    const crossed = (outline: string, across: readonly number[]) => {
      const heights = across.slice(1).map((): number[] => []);
      const places = corners(outline);
      const ends = outline.endsWith('Z') ? [...places.slice(1), ...places.slice(0, 1)] : places.slice(1);
      ends.forEach(([x2 = 0, y2 = 0], index) => {
        const [x1 = 0, y1 = 0] = places[index] ?? [];
        const right = Math.max(x1, x2);
        for (let at = across.indexOf(Math.min(x1, x2)); (across[at] ?? right) < right; at += 1) {
          const middle = ((across[at] ?? 0) + (across[at + 1] ?? 0)) / 2;
          heights[at]?.push(y1 + ((y2 - y1) * (middle - x1)) / (x2 - x1));
        }
      });
      return heights.map((found) => found.sort((one, other) => other - one));
    };
    let seen = 0;
    let late = 0;
    for (const { drawn, box, layout } of charts) {
      const ground = box.height - box.below;
      const across = drawn.points.map(({ day }) => Math.round(layout.x(day) * 10) / 10);
      const inBands = layout.bands.flatMap(({ path }) => outlines(path)).map((path) => crossed(path, across));
      const inSeams = layout.seams.flatMap(outlines).map((path) => crossed(path, across));
      const faults = drawn.points.slice(1).filter(({ day }, at) => {
        const isJoined = day - (drawn.points[at]?.day ?? 0) <= 45;
        const there = drawn.bands.map(({ values }) => isJoined && (values[at] ?? 0) > 0);
        const begins = drawn.bands.findIndex(({ values }, band) => !there[band] && (values[at + 1] ?? 0) > 0);
        if (begins !== -1 && there.includes(true, begins)) late += 1;
        if (isJoined) seen += 1;
        // Oldest first: the first lies on the ground, and each other one on the one before it.
        const slices = inBands.map((heights) => heights[at] ?? []).filter(({ length }) => length > 0);
        const edges = [ground, ...slices.map(([, top = Number.NaN]) => top)];
        const gaps = slices.map(([bottom = Number.NaN], band) => Math.abs(bottom - (edges[band] ?? Number.NaN)));
        const thick = slices.reduce((sum, [bottom = 0, top = 0]) => sum + bottom - top, 0);
        const strays = inSeams
          .flatMap((heights) => heights[at] ?? [])
          .map((seam) => Math.min(...edges.map((edge) => Math.abs(edge - seam))));
        const isWhole =
          slices.length === there.filter(Boolean).length &&
          slices.every(({ length }) => length === 2) &&
          Math.max(0, ...gaps, ...strays, Math.abs(ground - Math.min(...edges) - thick)) < 1e-6;
        return !isWhole;
      });
      expect(faults).toEqual([]);
    }
    expect(seen).toBeGreaterThan(5000);
    // Points where a band begins under a younger one that is there already.
    expect(late).toBeGreaterThan(300);
  });

  it('write only numbers, inside the box', () => {
    for (const { box, layout } of charts) {
      const all = [...layout.bands.map(({ path }) => path), ...layout.seams, layout.steps].join('');
      expect(all).not.toMatch(/NaN|Infinity|undefined|e/);
      const across = [...all.matchAll(/[MLH](-?[\d.]+)/g)].map((m) => Number(m[1]));
      const down = [...all.matchAll(/(?: |V)(-?[\d.]+)/g)].map((m) => Number(m[1]));
      expect(Math.min(...across)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...across)).toBeLessThanOrEqual(box.end);
      expect(Math.min(...down)).toBeGreaterThanOrEqual(box.above);
      expect(Math.max(...down)).toBeLessThanOrEqual(box.height - box.below);
    }
  });

  it('find each point at its own place', () => {
    for (const { layout } of charts) {
      layout.at.forEach(({ x }, index) => {
        const found = pointAt(layout, x);
        expect(found).toBeLessThanOrEqual(index);
        expect(layout.at[found]?.x).toBe(x);
      });
    }
  });

  it('are walked from the last point to the first, each once', () => {
    for (const { drawn } of charts) {
      const count = drawn.points.length;
      const walked = [count - 1];
      for (let step = 1; step < count; step += 1)
        walked.push(pointByKey('ArrowLeft', walked.at(-1) ?? null, count) ?? -1);
      expect(walked).toEqual(Array.from({ length: count }, (_, index) => count - 1 - index));
    }
  });
});
