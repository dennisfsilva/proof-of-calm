import { describe, expect, it } from 'vitest';
import type { Shape } from './shape';
import { randomWorths } from './worth.testing';
import type { WorthShape } from './worth-layout';
import { WORTH_SERVER_FRAME, worthBox, worthPicture } from './worth-shapes';
import type { WorthFrame, WorthWords } from './worth-words';

const frame = (width: number, height: number, text = 1): WorthFrame => ({
  ...WORTH_SERVER_FRAME,
  width,
  height,
  text,
  measured: true,
});

/** Two bands over three points, and a step line of two steps. */
const TWO: WorthShape = {
  from: 0,
  to: 10,
  top: 100,
  points: [
    { day: 0, value: 50 },
    { day: 5, value: 80 },
    { day: 10, value: 70 },
  ],
  bands: [
    { years: 13, values: [50, 60, 40] },
    { years: 0, values: [0, 20, 30] },
  ],
  steps: [
    { day: 0, against: 50 },
    { day: 5, against: 70 },
  ],
};
const EMPTY: WorthShape = { ...TWO, points: [], bands: [], steps: [] };

/** With lines of the grid at these amounts, and no day named. */
const wordsAt = (...lines: readonly number[]): WorthWords => ({
  name: 'Invested',
  highest: null,
  lines: lines.map((at) => ({ at, text: `€${at}` })),
  dates: { all: [], steps: [] },
});
const SAID: WorthWords = {
  ...wordsAt(50, 100),
  highest: { at: 1, text: 'Highest, 6 Oct 2025' },
  dates: { all: [0, 5, 10].map((day) => ({ day, place: 0, text: `day ${day}` })), steps: [1] },
};

const paths = (shapes: readonly Shape[]) => shapes.map(({ attrs }) => attrs.d);
/** With those inside a group. */
const flat = (shapes: readonly Shape[]): Shape[] =>
  shapes.flatMap((shape) => [shape, ...(typeof shape.inside === 'object' ? flat(shape.inside) : [])]);
const texts = (shapes: readonly Shape[]) => flat(shapes).filter(({ tag }) => tag === 'text');
const classes = (shapes: readonly Shape[]) => shapes.map(({ attrs }) => String(attrs.class));

describe('worthBox', () => {
  it('keeps 40 px above and 27 below, and both grow with the text', () => {
    expect(worthBox(frame(390, 206))).toEqual({ end: 390, height: 206, above: 40, below: 27 });
    expect(worthBox(frame(390, 412, 2))).toEqual({ end: 390, height: 412, above: 80, below: 54 });
  });
});

describe('worthPicture', () => {
  it('lays grid, bands, seams and the ground of the line on each other, then the line and the floor', () => {
    const { under, line, layout } = worthPicture(TWO, frame(100, 167), wordsAt(50, 100), false);
    expect(paths(under)).toEqual([
      'M0 90H100M0 40H100',
      ...layout.bands.map(({ path }) => path),
      layout.seams.join(''),
      layout.steps,
    ]);
    expect(paths(line)).toEqual([layout.steps, 'M0 140H100']);
    expect(under).toHaveLength(5);
  });

  it('has the axis, half of it and the floor of the server’s picture where they were worked out', () => {
    const { under, line } = worthPicture(EMPTY, WORTH_SERVER_FRAME, wordsAt(50, 100), false);
    expect(paths([...under, ...line])).toEqual(['M0 109.5H320M0 40H320', 'M0 179H320']);
  });

  it('gives each band the shade of its age, and the line a wider ground', () => {
    const { under, line } = worthPicture(TWO, frame(100, 167), wordsAt(100), false);
    const [grid, older, younger, seams, ground] = classes(under);
    expect(grid).toMatch(/stroke-line /);
    expect([older, younger]).toEqual(['fill-age-11', 'fill-age-0']);
    expect(seams).toMatch(/stroke-background .*stroke-1/);
    expect(ground).toMatch(/stroke-background .*stroke-\[5\.5px\]/);
    expect(classes(line)[0]).toMatch(/stroke-ink .*stroke-\[2\.2px\]/);
    expect(classes(line)[1]).toMatch(/stroke-ink .*stroke-1/);
  });

  it('leaves out what has nothing to draw', () => {
    const { under, line } = worthPicture(EMPTY, frame(100, 167), wordsAt(), false);
    expect(under).toEqual([]);
    expect(paths(line)).toEqual(['M0 140H100']);
  });

  it('runs the line on where no day has a value', () => {
    const { under, line } = worthPicture({ ...TWO, points: [], bands: [] }, frame(100, 167), wordsAt(), false);
    expect(paths(under)).toEqual(['M0 90H50V70H100']);
    expect(line).toHaveLength(2);
  });

  it('writes no amount and no name that React refuses into an attribute', () => {
    const shape: WorthShape = {
      ...TWO,
      top: 987_654,
      points: [{ day: 10, value: 654_321.09 }],
      bands: [{ years: 0, values: [654_321.09] }],
      steps: [{ day: 10, against: 543_219.87 }],
    };
    const { layout: _, ...drawn } = worthPicture(
      shape,
      WORTH_SERVER_FRAME,
      { ...SAID, highest: { at: 0, text: 'Highest' } },
      false,
    );
    const written = flat(Object.values(drawn).flat()).map(({ attrs }) => attrs);
    expect(JSON.stringify(written)).not.toMatch(/987|654|321|543|219/);
    expect(written.flatMap(Object.keys).filter((name) => name.includes('-'))).toEqual([]);
  });

  it('writes only numbers, at any width, height and text', () => {
    randomWorths(200).forEach(({ shape, box }, index) => {
      const text = 1 + (index % 3) / 2;
      const { under, line } = worthPicture(shape, frame(box.end, 150 * text + (index % 100), text), wordsAt(), false);
      const all = paths([...under, ...line]).join('');
      expect(all).toMatch(/^[MLHVZ\d. ]+$/);
      expect(line).toHaveLength(2);
    });
  });
});

describe('the words of worthPicture', () => {
  it('stand in px once the page is measured, with the stem and the dot of the note', () => {
    const { name, amounts, days, note } = worthPicture(TWO, frame(390, 206), SAID, false);
    expect(texts(days).map(({ inside }) => inside)).toEqual(['day 0', 'day 5', 'day 10']);
    expect(texts(amounts).map(({ inside }) => inside)).toEqual(['€50', '€100']);
    expect(texts(name).map(({ inside }) => inside)).toEqual(['Invested']);
    const [stem, dot, said] = note;
    // Worth 80 of 100, whose place is 179 - 0.8 * 139; the axis' end at 40 lifts the note to 33.
    expect(stem?.attrs).toMatchObject({ x: 195, y: 38, width: 1.25, transform: 'translate(-0.625)' });
    expect(Number(stem?.attrs.height)).toBeCloseTo(67.8 - 4 - 38);
    expect(dot?.attrs).toMatchObject({ cx: 195, r: 3.6 });
    expect(said).toMatchObject({ inside: 'Highest, 6 Oct 2025', attrs: { y: 33 } });
    expect(JSON.stringify([name, amounts, days, note])).not.toContain('%');
  });

  it('stand under the floor by a room that grows with the text', () => {
    const { layout, days } = worthPicture(TWO, frame(390, 412, 2), SAID, false);
    expect(texts(days).map(({ attrs }) => attrs.y)).toEqual([1, 1, 1].map(() => layout.y(0) + 40));
  });

  it('have the whole of each tick on the picture, the last day’s as well', () => {
    for (const at of [frame(390, 206), frame(1280, 412, 2), WORTH_SERVER_FRAME]) {
      const ticks = worthPicture(TWO, at, SAID, false).days.filter(({ tag }) => tag === 'rect');
      const places = ticks.map(({ attrs }) => {
        const x = Number(String(attrs.x).replace('%', ''));
        const moved = Number(/translate\((.*)\)/.exec(String(attrs.transform))?.[1] ?? 0);
        return (at.measured ? x : (x / 100) * at.width) + moved;
      });
      expect(places).toEqual([0, at.width / 2, at.width - 1]);
      expect(ticks.map(({ attrs }) => attrs.width)).toEqual([1, 1, 1]);
    }
  });

  it('leave no amount in the page while hidden, and everything else where it was', () => {
    randomWorths(60).forEach(({ shape, box }, index) => {
      const words: WorthWords = {
        ...SAID,
        highest: { at: 0, text: 'Highest' },
        lines: SAID.lines.map(({ text }, at) => ({ at: (shape.top * (at + 1)) / 2, text })),
      };
      const at = { ...frame(box.end, 206), measured: index % 2 === 0 };
      const [shown, hidden] = [false, true].map((isHidden) => {
        const { layout: _, ...drawn } = worthPicture(shape, at, words, isHidden);
        return drawn;
      });
      expect(hidden).toEqual({ ...shown, amounts: [] });
      expect(JSON.stringify(hidden)).not.toContain('€');
    });
  });

  it('put a piece of its line under a euro on a shade, in the ink of that shade', () => {
    const full: WorthShape = {
      ...TWO,
      bands: [{ years: 3, values: [100, 100, 100] }],
      steps: [{ day: 0, against: 10 }],
    };
    const points = TWO.points.map((point) => ({ ...point, value: 100 }));
    const { amounts } = worthPicture({ ...full, points }, frame(390, 206), wordsAt(50, 100), false);
    const [half, end] = amounts;
    expect(half?.attrs.class).toMatch(/^fill-on-age-3 /);
    expect(flat(half ? [half] : []).map(({ tag }) => tag)).toEqual(['g', 'rect', 'text']);
    expect(flat(half ? [half] : [])[1]?.attrs).toMatchObject({ x: 20, y: 109, height: 1, opacity: 0.55 });
    expect(end?.attrs.class).toBe('fill-ink-2');
    expect(flat(end ? [end] : []).map(({ tag }) => tag)).toEqual(['g', 'text']);
  });

  describe('before a script', () => {
    const served = (shape: WorthShape, words = SAID) => worthPicture(shape, WORTH_SERVER_FRAME, words, false);
    const attrsOf = (shapes: readonly Shape[]) => texts(shapes).map(({ attrs }) => attrs);

    it('hang on the page’s side, on their point or on their tick, and stand in parts of the height', () => {
      const { amounts, days, note } = served(TWO);
      expect(attrsOf(amounts)).toEqual([
        { x: '100%', class: '-translate-x-pad [text-anchor:end]', y: '50.24%' },
        { x: '100%', class: '-translate-x-pad [text-anchor:end]', y: '16.5%' },
      ]);
      expect(attrsOf(days)).toEqual([
        { x: 0, class: 'translate-x-pad', y: '96.6%' },
        { x: '50%', class: '[text-anchor:middle]', y: '96.6%' },
        { x: '100%', class: '-translate-x-pad [text-anchor:end]', y: '96.6%' },
      ]);
      expect(attrsOf(note)).toMatchObject([{ x: '50%', class: expect.stringMatching(/^\[text-anchor:middle\] /) }]);
    });

    it('have the note as far from its point as at 320 px, by the end at the page’s side', () => {
      const on = (day: number) =>
        served({ ...TWO, points: TWO.points.map((point, at) => (at === 1 ? { ...point, day } : point)) }).note;
      // The points stand at 64 and at 256, the page's sides end at 20 and at 300.
      expect(attrsOf(on(2))).toMatchObject([{ x: '20%', dx: '-44', class: expect.not.stringMatching(/anchor/) }]);
      expect(attrsOf(on(8))).toMatchObject([
        { x: '80%', dx: '44', class: expect.stringMatching(/^\[text-anchor:end\] /) },
      ]);
    });

    it('are whole on any page, also with letters twice as large', () => {
      const part = (attrs: Shape['attrs']) =>
        String(attrs.class).includes('anchor:end') ? 1 : String(attrs.class).includes('anchor:middle') ? 0.5 : 0;
      let count = 0;
      for (const [index, { shape }] of randomWorths(120).entries()) {
        const highest = shape.points.reduce(
          (most, { value }, at) => (value > (shape.points[most]?.value ?? 0) ? at : most),
          0,
        );
        const span = shape.to - shape.from;
        const days = [0.05 + (index % 20) / 100, 0.5, 0.95 - (index % 20) / 100].map((at) => shape.from + at * span);
        const {
          name,
          days: named,
          amounts,
          note,
        } = served(shape, {
          name: 'Invested',
          highest: { at: highest, text: 'Highest, 6 Oct 2025' },
          lines: [{ at: shape.top / 2, text: '€10,000' }],
          dates: { all: days.map((day, place) => ({ day, place, text: 'Sep 2025' })), steps: [1] },
        });
        // The width of a letter at 16 px of the page: a sentence has narrower ones than a word.
        for (const [shapes, each] of [
          [name, 8.1],
          [note, 7.2],
          [[...named, ...amounts], 7.1],
        ] as const)
          for (const { attrs, inside } of texts(shapes))
            for (const [page, text] of [
              [320, 2],
              [320, 1],
              [390, 2],
              [1280, 1],
            ] as const) {
              const wide = String(inside).length * each * text;
              const pad = /(-?)translate-x-pad/.exec(String(attrs.class));
              const moved = pad ? (pad[1] ? -20 : 20) * text : Number(attrs.dx ?? 0);
              const left = (Number(String(attrs.x).replace('%', '')) / 100) * page + moved - part(attrs) * wide;
              expect(left, `${inside} on ${page} px`).toBeGreaterThan(0);
              expect(left + wide, `${inside} on ${page} px`).toBeLessThan(page);
              count += 1;
            }
      }
      expect(count).toBeGreaterThan(1000);
    });

    it('have a tab behind the name as wide as the name’s own letters make it', () => {
      const [tab, text] = served(TWO).name;
      expect(tab?.attrs.width).toMatch(/^[\d.]+em$/);
      expect(tab?.attrs.x).toBe(text?.attrs.x);
      expect(tab?.attrs.transform).toMatch(/^translate\(5\)/);
    });
  });
});
