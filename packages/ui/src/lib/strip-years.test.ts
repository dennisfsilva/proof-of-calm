import { describe, expect, it } from 'vitest';
import { randomStrips } from './strip.testing';
import { layStripes, type StripBox } from './strip-layout';
import { type Measure, yearNames } from './strip-years';

const measure: Measure = (text, size) => (text.length * size) / 2;
const BOX: StripBox = { width: 390, dots: 1, yearGap: 3.5 };

/** One stripe per year from 2020 on, as wide as its number says, and the names below them. */
const named = (shares: readonly number[], size = 21, text = 1) => {
  const list = shares.map((share, index) => ({ id: `p${index}`, year: 2020 + index, years: 0, share }));
  const width = shares.reduce((sum, share) => sum + share, 0) + 3.5 * (shares.length - 1);
  const box = { ...BOX, width };
  return yearNames(layStripes(list, box), box, { size, side: 20, text, measure });
};
const texts = (names: ReturnType<typeof named>) => names.names.map(({ text }) => text);

describe('yearNames', () => {
  it('starts a name at its year, the first at the side, with a tick in the middle of the gap', () => {
    const list = [2024, 2025, 2025].map((year, index) => ({
      id: `p${index}`,
      year,
      years: 0,
      share: index === 0 ? 0.5 : 0.25,
    }));
    expect(yearNames(layStripes(list, BOX), BOX, { size: 21, side: 20, text: 1, measure })).toMatchObject({
      size: 21,
      names: [
        { text: '2024', x: 20, from: 0 },
        { text: '2025', x: 197, from: 197 },
      ],
      ticks: [{ x: 194.5, named: true }],
      starts: [
        { first: 0, start: 0 },
        { first: 1, start: 195 },
      ],
    });
  });

  const under = (shares: readonly number[], first: number, width = BOX.width) => {
    const list = shares.map((share, index) => ({ id: `p${index}`, year: first + index, years: 0, share }));
    const box = { ...BOX, width };
    const { names, ticks } = yearNames(layStripes(list, box), box, { size: 21, side: 20, text: 1, measure });
    return { names, ticks };
  };

  it('names no year in which nothing has a share, and gives it no tick', () => {
    expect(under([1, 0], 2024)).toEqual({ names: [{ text: '2024', x: 20, from: 0 }], ticks: [] });
    expect(under([0, 1], 2024)).toEqual({ names: [{ text: '2025', x: 20, from: 0 }], ticks: [] });
    expect(under([1, 0, 1], 2023)).toMatchObject({
      names: [
        { text: '2023', x: 20, from: 0 },
        { text: '2025', x: 197, from: 197 },
      ],
      ticks: [{ x: 194.5, named: true }],
    });
    expect(under([0, 0], 2024)).toEqual({ names: [], ticks: [] });
  });

  it('keeps the years that have a share in a strip without a width', () => {
    expect(under([1, 0, 1], 2023, 0).ticks).toHaveLength(2);
  });

  it('keeps the tick of a year too narrow for its name', () => {
    const years = named([150, 20, 150]);
    expect(texts(years)).toEqual(['2020', '2022']);
    expect(years.ticks.map((tick) => tick.named)).toEqual([false, true]);
  });

  it('gives the first year a tick only when it has no name', () => {
    const years = named([20, 150, 150]);
    expect(texts(years)).toEqual(['2021', '2022']);
    expect(years.ticks[0]).toMatchObject({ x: 0, named: false });
    expect(years.ticks).toHaveLength(3);
  });

  it('takes the first way of writing that names the most years', () => {
    // Between two wide years, one that has room for less and less: "2021" is 60 px wide at 30, 46.8 at 23.4 and
    // "’21" 45 and 35.1.
    const middle = (width: number, size = 30) => {
      const { size: used, names } = named([150, width, 150], size);
      return [names[1]?.text, Math.round(used * 100) / 100];
    };
    expect(middle(70)).toEqual(['2021', 30]);
    expect(middle(55)).toEqual(['2021', 23.4]);
    expect(middle(39)).toEqual(['’21', 23.4]);
    expect(middle(20)).toEqual(['2022', 30]);
    // At 16 the smaller size stops at 15.5, where "2021" needs 31 px and "’21" at 16 only 24.
    expect(middle(33, 16)).toEqual(['2021', 15.5]);
    expect(middle(27, 16)).toEqual(['’21', 16]);
  });

  it('ends a name 0.3 of its size before the next year', () => {
    // "2021" at 21 is 42 px wide and asks for 6.3 more; the gap gives 3.5 of them.
    expect(named([150, 45, 150]).size).toBe(21);
    expect(named([150, 44, 150]).size).toBeCloseTo(16.38);
  });

  it('starts the last name up to half its size before its tick, 5 px from the edge', () => {
    const x = (last: number) => named([200, last]).names[1]?.x;
    expect(x(60)).toBe(204);
    // 42 px of name and 5 of edge in 40 px of stripe.
    expect(x(40)).toBeCloseTo(243.5 - 5 - 42);
    expect(named([200, 40]).names[1]?.from).toBe(204);
    for (let last = 38; last < 48; last += 0.1) expect(named([200, last], 21.7).size).toBe(21.7);
    // Too far for size 21, so the smaller one is used.
    expect(named([200, 36]).size).toBeCloseTo(16.38);
  });

  it('never starts the last name on the one before', () => {
    // At 21 "2020" ends at 62, and "2021" would have to start at 61.5 to keep off the edge: both are written smaller.
    const years = named([65, 40]);
    expect(texts(years)).toEqual(['2020', '2021']);
    expect(years.size).toBeCloseTo(16.38);
    expect(years.names[1]?.x).toBe(69);
  });

  it('reaches over a year that has none, a little smaller, where large text leaves every year too little room', () => {
    // No year of eight has room for its own name at twice the size, in any way of writing it.
    const shares = Array.from({ length: 8 }, () => 30);
    expect(named(shares, 42).names).toEqual([]);
    expect(texts(named(shares, 42, 2))).toEqual(['2021', '2023', '2025']);
    expect(named(shares, 42, 2).size).toBeCloseTo(42 * 0.78 * 0.8);
  });

  it('names a strip of one year, and nothing in an empty one', () => {
    expect(named([200])).toMatchObject({
      size: 21,
      names: [{ text: '2020', x: 20, from: 0 }],
      ticks: [],
      starts: [{ first: 0, start: 0 }],
    });
    expect(yearNames(layStripes([], BOX), BOX, { size: 21, side: 20, text: 1, measure })).toEqual({
      size: 21,
      names: [],
      ticks: [],
      starts: [],
    });
  });

  it('never writes a name over another or past the edge', () => {
    for (const { list, box } of randomStrips(300)) {
      const { size, names } = yearNames(layStripes(list, box), box, { size: 21, side: 20, text: 1, measure });
      let end = Number.NEGATIVE_INFINITY;
      for (const { text, x } of names) {
        expect(x).toBeGreaterThan(end);
        end = x + measure(text, size);
      }
      expect(end).toBeLessThan(box.width);
    }
  });
});
