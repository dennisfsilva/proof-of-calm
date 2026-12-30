import { describe, expect, it } from 'vitest';
import { crowdedStrips, randomStrips } from './strip.testing';
import {
  type Cell,
  drawStripes,
  layStripes,
  raisedBar,
  type StripBox,
  type StripeShape,
  stripeAt,
  stripeByKey,
} from './strip-layout';

const PHONE: StripBox = { width: 390, dots: 1, yearGap: 3.5 };

/** One stripe per share, each of the year beside it (or all of one year), none a full year old. */
const stripes = (shares: readonly number[], years: number | readonly number[] = 2025): StripeShape[] =>
  shares.map((share, index) => ({
    id: `p${index}`,
    year: typeof years === 'number' ? years : (years[index] ?? 0),
    years: 0,
    share,
  }));
const equal = (count: number, perYear = count) =>
  stripes(
    Array.from({ length: count }, () => 1),
    Array.from({ length: count }, (_, index) => 2000 + Math.floor(index / perYear)),
  );
const edges = (list: readonly StripeShape[], box: StripBox) =>
  layStripes(list, box).cells.map(({ x0, x1 }) => [x0, x1]);

const FIRST = layStripes(stripes([0.5, 0.25, 0.25], [2024, 2025, 2025]), PHONE);

describe('layStripes', () => {
  it('shares the width by cost and leaves a gap where the year changes', () => {
    expect(FIRST.gap).toBe(3.5);
    expect(FIRST.cells.map(({ x0, x1 }) => [x0, x1])).toEqual([
      [0, 193],
      [197, 293],
      [293, 390],
    ]);
    expect(edges(equal(2, 1), { width: 101, dots: 1, yearGap: 3 })).toEqual([
      [0, 49],
      [52, 101],
    ]);
  });

  it('keeps the gaps to 12 % of the width, and each to a pixel', () => {
    const quarterly = layStripes(equal(60, 4), PHONE);
    expect(quarterly.gap).toBeCloseTo(3.343, 3);
    expect(quarterly.cells.at(-1)?.x1).toBe(390);
    expect(layStripes(equal(60, 1), PHONE).gap).toBe(1);
  });

  it('puts the edges on device pixels', () => {
    expect(edges(equal(3), { ...PHONE, width: 100, dots: 2 })).toEqual([
      [0, 33.5],
      [33.5, 66.5],
      [66.5, 100],
    ]);
  });

  it('lays nothing, one stripe, and stripes that cost nothing', () => {
    expect(layStripes([], PHONE)).toEqual({ cells: [], gap: 0 });
    expect(edges(equal(1), PHONE)).toEqual([[0, 390]]);
    expect(edges(stripes([0, 0]), PHONE)).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });

  it('leaves a gap only for a year in which something has a share', () => {
    const laid = (shares: readonly number[], years: readonly number[]) => {
      const { cells, gap } = layStripes(stripes(shares, years), PHONE);
      return { gap, cells: cells.map(({ x0, x1 }) => [x0, x1]) };
    };
    expect(laid([1, 0], [2024, 2025])).toEqual({
      gap: 0,
      cells: [
        [0, 390],
        [390, 390],
      ],
    });
    expect(laid([0, 1], [2024, 2025])).toEqual({
      gap: 0,
      cells: [
        [0, 0],
        [0, 390],
      ],
    });
    expect(laid([1, 0, 1], [2023, 2024, 2025])).toEqual({
      gap: 3.5,
      cells: [
        [0, 193],
        [193, 193],
        [197, 390],
      ],
    });
    // In a year that has others, it stands after that year's gap.
    expect(laid([1, 0, 1], [2024, 2025, 2025])).toEqual({
      gap: 3.5,
      cells: [
        [0, 193],
        [197, 197],
        [197, 390],
      ],
    });
  });

  it('fills the strip from end to end with the stripes that have a share', () => {
    for (const { list, box } of randomStrips(300)) {
      const cells = layStripes(list, box).cells.filter((_, index) => (list[index]?.share ?? 0) > 0);
      if (cells.length === 0) continue;
      expect([cells[0]?.x0, cells.at(-1)?.x1]).toEqual([0, box.width]);
    }
  });

  it('never overlaps a stripe and never leaves the strip, whatever its width', () => {
    for (const { list, box } of randomStrips(100)) {
      for (const width of [box.width, box.width + 0.7, 0]) {
        let end = 0;
        for (const { x0, x1 } of layStripes(list, { ...box, width }).cells) {
          expect(x0).toBeGreaterThanOrEqual(end);
          expect(x1).toBeGreaterThanOrEqual(x0);
          end = x1;
        }
        expect(end).toBeLessThanOrEqual(width);
      }
    }
  });
});

describe('drawStripes', () => {
  /** The one seam of two equal stripes of one year, each `width` wide. */
  const seamAt = (width: number, dots: number) => {
    const { solid, soft, faint } = drawStripes(layStripes(equal(2), { width: width * 2, dots, yearGap: 5 }), dots);
    return { solid: solid.map((bar) => bar.width), soft: soft.map((bar) => bar.width), faint: faint.length };
  };

  it('cuts the seam from the left stripe, and none where the year changes', () => {
    expect(drawStripes(FIRST, 1)).toEqual({
      runs: [
        { x: 0, width: 193, years: 0 },
        { x: 197, width: 193, years: 0 },
      ],
      solid: [{ x: 291, width: 2 }],
      soft: [],
      faint: [],
    });
  });

  it('draws neighbours of one year and one shade as one block', () => {
    const list = stripes([1, 1, 1, 1], [2024, 2024, 2024, 2025]).map((stripe, index) => ({
      ...stripe,
      years: index < 2 ? 1 : 0,
    }));
    const { runs } = drawStripes(layStripes(list, { ...PHONE, width: 403.5, dots: 2 }), 2);
    expect(runs).toEqual([
      { x: 0, width: 200, years: 1 },
      { x: 200, width: 100, years: 0 },
      { x: 303.5, width: 100, years: 0 },
    ]);
  });

  it('makes the seam finer as the stripes get narrower', () => {
    expect([1, 2, 3].map((dots) => seamAt(16, dots).solid)).toEqual([[2], [2], [2]]);
    for (const width of [5, 15]) {
      const widths = [1, 2, 3].map((dots) => seamAt(width, dots).solid[0]);
      expect(widths).toEqual([1, 1.5, 4 / 3]);
    }
    for (const width of [3, 4]) {
      const widths = [1, 2, 3].map((dots) => seamAt(width, dots).soft[0]);
      expect(widths).toEqual([1, 0.5, 2 / 3]);
    }
    expect(seamAt(2, 2)).toEqual({ solid: [], soft: [], faint: 1 });
  });

  it('parts stripes of three device pixels with a faint line of one', () => {
    const { faint } = drawStripes(layStripes(equal(3), { ...PHONE, width: 4.5, dots: 2 }), 2);
    expect(faint).toEqual([
      { x: 1, width: 0.5 },
      { x: 2.5, width: 0.5 },
    ]);
  });

  it('draws every second stripe fainter where no seam fits', () => {
    for (const dots of [1, 3]) {
      const layout = layStripes(equal(400), { ...PHONE, dots });
      const drawn = layout.cells.filter(({ x0, x1 }) => x1 > x0);
      const { solid, soft, faint } = drawStripes(layout, dots);
      expect([solid, soft]).toEqual([[], []]);
      expect(faint).toEqual(
        drawn.filter((_, index) => index % 2 === 1).map(({ x0, x1 }) => ({ x: x0, width: x1 - x0 })),
      );
    }
  });

  it('parts narrow stripes of uneven widths, where no line fits, by one fainter than the last', () => {
    expect(drawStripes(layStripes(stripes([2, 4, 2, 4, 2, 4]), { ...PHONE, width: 18 }), 1)).toEqual({
      runs: [{ x: 0, width: 18, years: 0 }],
      solid: [],
      soft: [],
      faint: [
        { x: 0, width: 2 },
        { x: 6, width: 2 },
        { x: 12, width: 2 },
      ],
    });
  });

  it('makes the first stripe after a line faint where it is the thin one', () => {
    const { solid, soft, faint } = drawStripes(layStripes(stripes([90, 2, 4, 2, 4]), { ...PHONE, width: 102 }), 1);
    expect([solid, soft]).toEqual([[], [{ x: 89, width: 1 }]]);
    expect(faint).toEqual([
      { x: 90, width: 2 },
      { x: 96, width: 2 },
    ]);
  });

  it('makes the second stripe faint where both halves are as wide, in thirds of a pixel too', () => {
    for (let start = 1; start < 60; start += 1) {
      // Of 1, 2, 2 and 1 device pixels: three in each half.
      const list = stripes([start, 1, 2, 2, 1, 60 - start], [2024, 2025, 2025, 2025, 2025, 2026]);
      const layout = layStripes(list, { width: 24, dots: 3, yearGap: 1 });
      const faint = drawStripes(layout, 3).faint.map(({ x }) => x);
      expect(faint).toEqual([layout.cells[2]?.x0, layout.cells[4]?.x0]);
    }
  });

  it('starts plain in each year and after each line', () => {
    const faintAt = (list: readonly StripeShape[], width: number) =>
      drawStripes(layStripes(list, { width, dots: 1, yearGap: 1 }), 1).faint.map(({ x }) => x);
    // Three of 2 px in each year, the second year from x 7.
    expect(faintAt(equal(6, 3), 13)).toEqual([2, 9]);
    // The wide one has a line at each side; the thin ones before and after it start again.
    expect(faintAt(stripes([2, 2, 90, 2, 2, 2]), 100)).toEqual([2, 96]);
  });

  it('cuts the soft line beside a thin stripe from the wide one, at either side', () => {
    const marks = (shares: readonly number[]) => {
      const { solid, soft, faint } = drawStripes(layStripes(stripes(shares), { ...PHONE, width: 100 }), 1);
      expect([solid, faint]).toEqual([[], []]);
      return soft;
    };
    expect(marks([98, 2])).toEqual([{ x: 97, width: 1 }]);
    expect(marks([2, 98])).toEqual([{ x: 2, width: 1 }]);
    expect(marks([3, 97])).toEqual([{ x: 3, width: 1 }]);
    expect(marks([49, 1, 50])).toEqual([
      { x: 48, width: 1 },
      { x: 50, width: 1 },
    ]);
  });

  it('leaves the last dot of a faint stripe plain where a faint line would lie on it', () => {
    // Of 4, 1, 2, 3, 3, 2, 1 and 7 device pixels, with room for a line only between the two of 3, both faint.
    const layout = layStripes(stripes([4, 1, 2, 3, 3, 2, 1, 7]), { width: 23 / 3, dots: 3, yearGap: 1 });
    const { solid, soft, faint } = drawStripes(layout, 3);
    expect([solid, soft]).toEqual([[], []]);
    expect(faint.map(({ x, width }) => [Math.round(x * 3), Math.round(width * 3)])).toEqual([
      [4, 1],
      [7, 2],
      [10, 3],
      [15, 1],
    ]);
  });

  it('puts a mark between any two stripes of one year', () => {
    const crowded = [1, 2, 2.625, 3].flatMap((dots) => crowdedStrips(40, dots));
    for (const { list, box } of [...randomStrips(100), ...crowded]) {
      const layout = layStripes(list, box);
      const { solid, soft, faint } = drawStripes(layout, box.dots);
      const pixel = (x: number) => Math.round(x * box.dots);
      // What is painted on each device pixel: nothing, or the strongest of what lies there.
      const tones = new Uint8Array(pixel(box.width) + 1);
      [faint, soft, solid].forEach((bars, at) => {
        for (const { x, width } of bars) tones.fill(at + 1, pixel(x), pixel(x + width));
      });
      const drawn = layout.cells.filter(({ x0, x1 }) => x1 > x0);
      const unmarked = drawn.filter((cell, index) => {
        const before = drawn[index - 1];
        return before?.year === cell.year && new Set(tones.subarray(pixel(before.x0), pixel(cell.x1))).size === 1;
      });
      expect(unmarked).toEqual([]);
    }
  });

  it('takes at most half of the width of any stripes without a line between them for the faint ones', () => {
    for (const { list, box } of randomStrips(100)) {
      const layout = layStripes(list, box);
      const { solid, soft, faint } = drawStripes(layout, box.dots);
      const drawn = layout.cells.filter(({ x0, x1 }) => x1 > x0);
      const whole = new Map(faint.filter(({ x }) => drawn.some(({ x0 }) => x === x0)).map((bar) => [bar.x, bar.width]));
      const lines = [...solid, ...soft, ...faint.filter(({ x }) => !whole.has(x))];
      const chains: Cell[][] = [];
      drawn.forEach((cell, index) => {
        const meets = (x: number) => Math.abs(x - cell.x0) < 1e-6;
        const before = drawn[index - 1];
        // A faint stripe that ends early has a plain dot in place of a line.
        const isCut = before !== undefined && (whole.get(before.x0) ?? Infinity) < before.x1 - before.x0 - 1e-6;
        const isParted = isCut || lines.some(({ x, width }) => meets(x) || meets(x + width));
        if (before?.year !== cell.year || isParted) chains.push([]);
        chains.at(-1)?.push(cell);
      });
      const widthOf = (cells: readonly Cell[]) => cells.reduce((sum, { x0, x1 }) => sum + x1 - x0, 0);
      for (const chain of chains) {
        expect(widthOf(chain.filter(({ x0 }) => whole.has(x0)))).toBeLessThanOrEqual(widthOf(chain) / 2 + 1e-6);
      }
    }
  });

  it('passes over a stripe without a width', () => {
    const layout = layStripes(stripes([0.5, 0, 0.5]), PHONE);
    expect(layout.cells.map(({ x0, x1 }) => [x0, x1])).toEqual([
      [0, 195],
      [195, 195],
      [195, 390],
    ]);
    expect(drawStripes(layout, 1)).toEqual({
      runs: [{ x: 0, width: 390, years: 0 }],
      solid: [{ x: 193, width: 2 }],
      soft: [],
      faint: [],
    });
    const thin = drawStripes(layStripes(stripes([1, 0, 1, 1]), { ...PHONE, width: 6 }), 1);
    expect(thin.faint).toEqual([{ x: 2, width: 2 }]);
  });
});

describe('raisedBar', () => {
  it('stands where a wide stripe does, without its seam', () => {
    expect(raisedBar(FIRST, 0, PHONE)).toEqual({ x: 0, width: 193, edge: 0 });
    expect(raisedBar(FIRST, 1, PHONE)).toEqual({ x: 197, width: 94, edge: 0 });
  });

  it('widens a thin stripe around its middle, inside the strip', () => {
    const thin = layStripes(stripes([2, 94, 2, 0, 2]), { ...PHONE, width: 100 });
    const at = (index: number) => raisedBar(thin, index, { ...PHONE, width: 100 });
    expect(at(0)).toEqual({ x: 0, width: 5, edge: 2 });
    expect(at(2)).toEqual({ x: 94.5, width: 5, edge: 2 });
    expect(at(4)).toEqual({ x: 95, width: 5, edge: 2 });
  });

  it('leaves a soft seam to the stripe it is cut from', () => {
    const box = { ...PHONE, width: 12 };
    expect(raisedBar(layStripes(equal(3), box), 1, box)).toEqual({ x: 3.5, width: 5, edge: 2 });
  });

  it('takes a stripe of 5 px for one at 3 dots too', () => {
    // Thirds of a pixel do not subtract to a whole 5 everywhere.
    const box = { ...PHONE, width: 100, dots: 3 };
    for (let start = 1; start < 60; start += 1) {
      const list = stripes([start / 3, 5, 91.5 - start / 3], [2024, 2024, 2025]);
      const { width, edge } = raisedBar(layStripes(list, box), 1, box);
      expect([width, edge]).toEqual([5, 0]);
    }
  });

  it('shows a stripe without a width', () => {
    const layout = layStripes(stripes([0.5, 0, 0.5]), PHONE);
    expect(raisedBar(layout, 0, PHONE)).toEqual({ x: 0, width: 193, edge: 0 });
    expect(raisedBar(layout, 1, PHONE)).toEqual({ x: 193, width: 5, edge: 2 });
  });

  it('refuses a stripe the strip does not have', () => {
    expect(() => raisedBar(FIRST, 3, PHONE)).toThrow(RangeError);
  });
});

describe('stripeAt', () => {
  it('finds the stripe under a point, half a gap early where the year changes', () => {
    const points = [-5, 195.2, 195.3, 292.9, 293, 999];
    expect(points.map((x) => stripeAt(FIRST, x))).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('finds none in an empty strip, and the later stripe where one has no width', () => {
    expect(stripeAt(layStripes([], PHONE), 10)).toBe(-1);
    expect(stripeAt(layStripes(stripes([0.5, 0, 0.5]), PHONE), 195)).toBe(2);
  });

  it('passes over stripes without a share', () => {
    const between = layStripes(stripes([1, 0, 1], [2023, 2024, 2025]), PHONE);
    expect([195.2, 195.3].map((x) => stripeAt(between, x))).toEqual([0, 2]);
    const inside = layStripes(stripes([0, 1, 0]), PHONE);
    expect([-5, 999].map((x) => stripeAt(inside, x))).toEqual([1, 1]);
    expect(stripeAt(layStripes(stripes([0, 0]), PHONE), 10)).toBe(0);
  });

  it('knows a share by itself, not by a width', () => {
    const at = (shares: readonly number[], width: number) => {
      const layout = layStripes(stripes(shares, [2024, 2025, 2026]), { ...PHONE, width });
      return [-5, 5].map((x) => stripeAt(layout, x));
    };
    expect(at([0, 1], 0)).toEqual([1, 1]);
    expect(at([1, 1], 0)).toEqual([0, 1]);
    // The one gap takes the whole pixel.
    expect(at([0, 1, 1], 1)).toEqual([1, 2]);
  });

  it('finds a stripe at every point, one with a share if there is any, whatever the width', () => {
    for (const { list, box } of randomStrips(100)) {
      const hasShares = list.some(({ share }) => share > 0);
      for (const width of [box.width, 0, 0.3, 1, 4]) {
        const layout = layStripes(list, { ...box, width });
        for (let x = -7.3; x <= width + 7.3; x += 7.3) {
          const found = list[stripeAt(layout, x)];
          expect(found).toBeDefined();
          expect((found?.share ?? 0) > 0).toBe(hasShares);
        }
      }
    }
  });

  it('finds each drawn stripe at its middle', () => {
    for (const { list, box } of randomStrips(100)) {
      const layout = layStripes(list, box);
      layout.cells.forEach(({ x0, x1 }, index) => {
        if (x1 > x0) expect(stripeAt(layout, (x0 + x1) / 2)).toBe(index);
      });
    }
  });
});

describe('stripeByKey', () => {
  it('goes one stripe, ten, or to an end, and stays inside the strip', () => {
    const lead = (key: string, from: number) => stripeByKey(key, from, 30);
    expect([lead('ArrowLeft', 4), lead('ArrowRight', 4)]).toEqual([3, 5]);
    expect([lead('PageUp', 14), lead('PageDown', 14)]).toEqual([24, 4]);
    expect([lead('Home', 14), lead('End', 14)]).toEqual([0, 29]);
    expect([lead('ArrowLeft', 0), lead('ArrowRight', 29)]).toEqual([0, 29]);
    expect([lead('PageUp', 25), lead('PageDown', 4)]).toEqual([29, 0]);
  });

  it('starts at the newest when nothing is chosen', () => {
    expect(stripeByKey('ArrowLeft', null, 9)).toBe(8);
    expect(stripeByKey('ArrowRight', null, 9)).toBe(8);
    expect(stripeByKey('PageDown', null, 30)).toBe(20);
    expect(stripeByKey('Home', null, 9)).toBe(0);
  });

  it('leaves every other key, and an empty strip, alone', () => {
    expect(stripeByKey('ArrowUp', 3, 9)).toBeNull();
    expect(stripeByKey('ArrowDown', 3, 9)).toBeNull();
    expect(stripeByKey('End', null, 0)).toBeNull();
  });
});
