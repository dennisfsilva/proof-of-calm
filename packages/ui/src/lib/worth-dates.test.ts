import { describe, expect, it } from 'vitest';
import { randomWorths } from './worth.testing';
import { placeDates, type WorthDates } from './worth-dates';
import { layWorth, type WorthShape } from './worth-layout';

/** A page of a width, on which every letter is half its size wide. */
const room = (width: number, text = 1) => ({
  width,
  side: 20,
  text,
  size: { small: 13 * text },
  measure: { small: (name: string, size: number) => (name.length * size) / 2 },
});
const layoutOf = (from: number, to: number, width: number) => {
  const shape: WorthShape = { from, to, top: 1, points: [], bands: [], steps: [] };
  return layWorth(shape, { end: width, height: 206, above: 40, below: 27 });
};
const day = (date: string) => Date.parse(date) / 86_400_000;
const names = (placed: readonly { readonly text: string }[]) => placed.map(({ text }) => text);

/** A day is a px here. */
const LEVEL = layoutOf(0, 400, 400);
/** Every day of `days`, the last with place 0. */
const each = (days: readonly number[], text: (day: number) => string): WorthDates => ({
  all: days.map((on, at) => ({ day: on, place: days.length - 1 - at, text: text(on) })),
  steps: days.map((_, at) => at + 1),
});

describe('placeDates', () => {
  it('stands each year under its tick and inside the page’s sides', () => {
    const from = day('2022-12-15');
    const layout = layoutOf(from, from + 1476, 390);
    const years = [2023, 2024, 2025, 2026];
    const dates: WorthDates = {
      all: years.map((year) => ({ day: day(`${year}-01-01`), place: 2026 - year, text: String(year) })),
      steps: [1, 2, 3, 4],
      start: 'Dec 2022',
    };
    const placed = placeDates(layout, dates, room(390));
    expect(names(placed)).toEqual(['2023', '2024', '2025', '2026']);
    expect(placed.map(({ x }) => Math.round(x * 10) / 10)).toEqual([20, 87.9, 184.6, 281.1]);
    expect(placed.map(({ tick }) => tick)).toEqual(dates.all.map((year) => layout.x(year.day)));
  });

  it('says where the record begins when the first name leaves 12 px beside it', () => {
    const from = (first: number) => ({ ...each([first, 300], (on) => `d${on}`.padEnd(4)), start: 'Dec 2022' });
    // Eight letters end at 72, and four centred on day 97 start at 84.
    expect(placeDates(LEVEL, from(97), room(400))[0]).toEqual({ text: 'Dec 2022', tick: 0, x: 20 });
    expect(names(placeDates(LEVEL, from(96), room(400)))).toEqual(['d96 ', 'd300']);
  });

  it('names nothing but the beginning when there is no other date', () => {
    const none = { all: [], steps: [] };
    expect(placeDates(LEVEL, { ...none, start: 'Dec 2022' }, room(400))).toEqual([
      { text: 'Dec 2022', tick: 0, x: 20 },
    ]);
    expect(placeDates(LEVEL, none, room(400))).toEqual([]);
  });

  it('takes the smallest step whose names are few enough', () => {
    const dates = each([40, 80, 120, 160, 200, 240, 280, 320, 360], () => 'd');
    // Four on a page 400 px wide: 400 / 82.
    expect(placeDates(LEVEL, dates, room(400)).map(({ tick }) => tick)).toEqual([120, 240, 360]);
    expect(placeDates(layoutOf(0, 400, 820), dates, room(820))).toHaveLength(9);
  });

  it('takes a larger step where two names would stand closer than 12 px', () => {
    const wide = (letters: number) => each([100, 200, 300], () => 'd'.repeat(letters));
    // Names 100 px apart: 13 letters are 84.5 px wide, 14 are 91.
    expect(placeDates(LEVEL, wide(13), room(400))).toHaveLength(3);
    expect(placeDates(LEVEL, wide(14), room(400)).map(({ tick }) => tick)).toEqual([100, 300]);
  });

  it('skips a step that names nothing, as with months and no January', () => {
    const months: WorthDates = {
      all: [1, 2, 3, 4, 5, 6, 7].map((place) => ({ day: place * 50, place, text: 'm'.repeat(12) })),
      steps: [1, 12, 3],
    };
    expect(placeDates(LEVEL, months, room(400)).map(({ tick }) => tick)).toEqual([150, 300]);
  });

  it('grows with the text', () => {
    const dates = each([50, 150, 250, 350], () => 'd');
    expect(placeDates(LEVEL, dates, room(400, 1))).toHaveLength(4);
    expect(placeDates(LEVEL, dates, room(400, 2)).map(({ tick }) => tick)).toEqual([150, 350]);
  });

  it('keeps every name on the page, 12 px from the next, and the ticks as far from each other as the days', () => {
    let named = 0;
    for (const [index, { shape, box }] of randomWorths(200).entries()) {
      const text = 1 + (index % 3) / 2;
      const { width, side, size, measure } = room(box.end, text);
      const pace = [1, 7, 30, 365][index % 4] ?? 1;
      const span = Math.max(1, shape.to - shape.from);
      const days = Array.from(
        { length: Math.min(46, Math.floor(span / pace) + 1) },
        (_, at) => shape.to - at * pace,
      ).reverse();
      const letters = 'letters'.slice(0, 2 + (index % 6));
      const layout = layWorth(shape, box);
      const placed = placeDates(layout, { ...each(days, () => letters), start: 'start' }, room(width, text));
      placed.forEach(({ text: name, x }, at) => {
        const end = x + measure.small(name, size.small);
        expect(x).toBeGreaterThanOrEqual(side);
        expect(end).toBeLessThanOrEqual(width - side + 1e-6);
        const next = placed[at + 1];
        if (next) expect(next.x - end).toBeGreaterThanOrEqual(12 * text - 1e-6);
      });
      const ticks = placed.filter(({ text: name }) => name === letters).map(({ tick }) => tick);
      expect(ticks.length).toBeLessThanOrEqual(Math.max(3, Math.floor(width / (82 * text))));
      const gaps = ticks.slice(1).map((tick, at) => tick - (ticks[at] ?? 0));
      for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0] ?? 0, 6);
      if (ticks.length > 1) named += 1;
    }
    expect(named).toBeGreaterThan(100);
  });
});
