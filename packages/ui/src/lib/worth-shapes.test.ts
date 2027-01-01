import { describe, expect, it } from 'vitest';
import { type Shape, TIGHT } from './shape';
import { randomWorths } from './worth.testing';
import type { WorthShape } from './worth-layout';
import { HAND_AT_REST, handShapes, WORTH_SERVER_FRAME, worthBox, worthPicture } from './worth-shapes';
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
    const {
      layout: _,
      words: __,
      ...drawn
    } = worthPicture(shape, WORTH_SERVER_FRAME, { ...SAID, highest: { at: 0, text: 'Highest' } }, false);
    const written = flat(Object.values(drawn).flat()).map(({ attrs }) => attrs);
    expect(JSON.stringify(written)).not.toMatch(/987|654|321|543|219/);
    expect(written.flatMap(Object.keys).filter((name) => /^(?!data-).*-/.test(name))).toEqual([]);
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

describe('handShapes', () => {
  const read = (index: number, shape = TWO, at = frame(390, 206), words = SAID) =>
    handShapes(worthPicture(shape, at, words, false), shape, index, at);
  const attrsAt = (index: number, shape = TWO, at = frame(390, 206)) =>
    read(index, shape, at).shapes.map(({ attrs }) => attrs);

  it('veils what comes after the day, down to the floor', () => {
    expect([0, 1, 2].map((index) => attrsAt(index)[0])).toMatchObject([
      { x: 0, y: 0, width: 390, height: 179 },
      { x: 195, y: 0, width: 195, height: 179 },
      { x: 390, y: 0, width: 0, height: 179 },
    ]);
    expect(attrsAt(1)[0]).toMatchObject({ opacity: 0.62, class: 'fill-background' });
  });

  it('draws the line on whole px and inside the picture, wider with the text', () => {
    for (const text of [1, 1.5, 2])
      for (const width of [320, 390, 391.4])
        for (const index of [0, 1, 2]) {
          const line = attrsAt(index, TWO, frame(width, 206 * text, text))[1];
          const [x, wide] = [Number(line?.x), Number(line?.width)];
          expect(wide).toBe(1.25 * text);
          expect(Number.isInteger(x)).toBe(true);
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x + wide).toBeLessThanOrEqual(width);
          // As near to its day as whole px let it.
          expect(Math.abs(x + wide / 2 - (width * index) / 2)).toBeLessThan(wide / 2 + 1);
          expect(line).toMatchObject({ y: 0, height: 206 * text - 27 * text, class: 'fill-ink' });
        }
  });

  it('puts the hollow dot on what was paid by then and the other on the worth', () => {
    const { layout } = worthPicture(TWO, frame(390, 206), SAID, false);
    for (const [index, value, against] of [
      [0, 50, 50],
      [1, 80, 70],
      [2, 70, 70],
    ] as const) {
      const { x } = layout.at[index] ?? { x: Number.NaN };
      expect(attrsAt(index).slice(2)).toMatchObject([
        { cx: x, cy: layout.y(against), r: 4, class: expect.stringMatching(/^fill-background stroke-ink /) },
        { cx: x, cy: layout.y(value), r: 5.5, class: expect.stringMatching(/^fill-ink stroke-background /) },
      ]);
    }
    expect(attrsAt(1, TWO, frame(390, 412, 2)).map(({ r }) => r)).toEqual([undefined, undefined, 8, 11]);
  });

  it('has no hollow dot before the first cost that is known', () => {
    const late: WorthShape = { ...TWO, steps: [{ day: 5, against: 70 }] };
    expect([0, 1].map((index) => attrsAt(index, late)[2]?.r)).toEqual([0, 4]);
    expect(attrsAt(0, late)[3]?.r).toBe(5.5);
  });

  it('is the same parts with the same attributes for every point and at rest, where none is seen', () => {
    const parts = (shapes: readonly Shape[]) => shapes.map(({ tag, attrs }) => [tag, Object.keys(attrs), attrs.class]);
    let count = 0;
    for (const { shape, box } of randomWorths(40)) {
      const at = frame(box.end, 206);
      const picture = worthPicture(shape, at, wordsAt(), false);
      for (const index of [0, shape.points.length >> 1, shape.points.length - 1]) {
        const { shapes } = handShapes(picture, shape, index, at);
        expect(parts(shapes)).toEqual(parts(HAND_AT_REST));
        for (const { attrs } of shapes)
          for (const value of Object.values(attrs)) if (typeof value === 'number') expect(value).not.toBeNaN();
        count += 1;
      }
      expect(handShapes(picture, shape, -1, at)).toEqual({ shapes: HAND_AT_REST, away: [] });
    }
    expect(count).toBe(120);
    expect(HAND_AT_REST.map(({ attrs }) => attrs.width ?? attrs.r)).toEqual([0, 0, 0, 0]);
  });

  it('puts the note away on every day, and another word from 6 px beside it on', () => {
    // A name of 80 px and euros of 40, with a day in the middle of each px.
    const daily: WorthShape = {
      ...TWO,
      to: 390,
      points: Array.from({ length: 390 }, (_, at) => ({ day: at + 0.5, value: 80 })),
      bands: [{ years: 0, values: Array.from({ length: 390 }, () => 80) }],
      steps: [{ day: 0, against: 40 }],
    };
    for (const text of [1, 2]) {
      const at = {
        ...frame(390, 206 * text, text),
        measure: { note: () => 120, name: () => 80, small: () => 40 },
      };
      const picture = worthPicture(daily, at, SAID, false);
      expect(picture.words.map(({ word }) => word)).toEqual(expect.arrayContaining(['name', 'euro-0']));
      for (const { word, left, right } of picture.words) {
        const days = daily.points.flatMap(({ day }, index) =>
          handShapes(picture, daily, index, at).away.includes(word) ? [day] : [],
        );
        const near = daily.points.flatMap(({ day }) => (day > left - 6 * text && day < right + 6 * text ? [day] : []));
        expect(near.length).toBeGreaterThan(40);
        expect(days).toEqual(near);
      }
      expect(daily.points.every((_, index) => handShapes(picture, daily, index, at).away[0] === 'note')).toBe(true);
    }
  });

  it('knows where each word stands by the name it has in the page', () => {
    for (const { shape, box } of randomWorths(120)) {
      const lines = [0.5, 1].map((part) => ({ at: shape.top * part, text: '€1,000' }));
      const at = frame(box.end, 206);
      const { words, amounts, name } = worthPicture(shape, at, { ...SAID, highest: null, lines }, false);
      expect(words.flatMap(({ word }) => (word === 'name' ? [] : [word]))).toEqual(
        amounts.map(({ attrs }) => attrs['data-word']),
      );
      for (const { word, left, right } of words) {
        const own = word === 'name' ? name : amounts.filter(({ attrs }) => attrs['data-word'] === word);
        const [said] = texts(own);
        const from = Number(said?.attrs.x);
        const { measure, size } = at;
        const part = word === 'name' ? 'name' : 'small';
        expect(left).toBe(from);
        expect(right).toBeCloseTo(from + measure[part](String(said?.inside), size[part]));
      }
    }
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
        { x: 0, class: `translate-x-pad ${TIGHT}`, y: '96.6%' },
        { x: '50%', class: '[text-anchor:middle]', y: '96.6%' },
        { x: '100%', class: `-translate-x-pad [text-anchor:end] ${TIGHT}`, y: '96.6%' },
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

    it('have the stem and the dot 4.5 px inside a page of any width on the first and the last day, and else on the day', () => {
      for (const day of [0, 2, 5, 8, 10]) {
        const days = [...new Set([0, day, 5, 10])].toSorted((a, b) => a - b);
        const points = days.map((one) => ({ day: one, value: one === day ? 80 : 1 }));
        const shape = { ...TWO, points, bands: [{ years: 0, values: points.map(({ value }) => value) }] };
        const [stem, dot] = served(shape, { ...SAID, highest: { at: days.indexOf(day), text: 'Highest' } }).note;
        for (const page of [320, 680, 1280]) {
          const on = (place: unknown, { transform = '' }: Shape['attrs'] = {}) =>
            (Number(String(place).replace('%', '')) / 100) * page +
            Number(/^translate\((.+)\)$/.exec(String(transform))?.[1] ?? 0);
          const middle = Math.min(Math.max((day / 10) * page, 4.5), page - 4.5);
          expect(on(dot?.attrs.cx, dot?.attrs), `the dot on day ${day}, ${page} px`).toBeCloseTo(middle, 1);
          expect(on(stem?.attrs.x, stem?.attrs) + 0.625, `the stem on day ${day}, ${page} px`).toBeCloseTo(middle, 1);
        }
        if (day > 0 && day < 10) expect(dot?.attrs).not.toHaveProperty('transform');
      }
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

    it('have the name in a halo of its own letters, before the script and after it, and no plate behind it', () => {
      for (const at of [WORTH_SERVER_FRAME, frame(390, 206)])
        for (const shape of [TWO, { ...TWO, steps: [{ day: 0, against: 5 }] }]) {
          const { name } = worthPicture(shape, at, SAID, false);
          expect(name.map(({ tag, inside }) => [tag, inside])).toEqual([['text', 'Invested']]);
          expect(name[0]?.attrs.class).toMatch(/stroke-background .*\[paint-order:stroke\]/);
        }
    });

    it('have the last year’s name at its tick, and today’s at the page’s side', () => {
      const end = (day: number) =>
        served(TWO, { ...SAID, dates: { all: [{ day, place: 0, text: '2026' }], steps: [1] } }).days.at(-1)?.attrs;
      // A year that began a little before today: at 320 px the name keeps 20 px of the edge, and on any page so many px.
      expect(end(9.7)).toMatchObject({ x: '97%', dx: '-10.4', class: '[text-anchor:end]' });
      expect(end(9.2)).toMatchObject({ x: '92%', dx: '5.6', class: '[text-anchor:end]' });
      expect(end(10)).toMatchObject({ x: '100%', class: '-translate-x-pad [text-anchor:end]' });
    });

    it('touch no other in letters twice as large, but those that are away on a narrow picture', () => {
      const seen = { small: 0, name: 0, note: 0, clear: 0 };
      for (const [index, { shape }] of randomWorths(400, 5).entries()) {
        const highest = index % shape.points.length;
        const span = shape.to - shape.from;
        const some = [0.02 + (index % 7) / 50, 0.35, 0.68, 0.99 - (index % 9) / 70];
        const { amounts, days, name, note } = served(shape, {
          name: index % 2 === 0 ? 'Invested' : 'Investido',
          highest: { at: highest, text: index % 2 === 0 ? 'Highest, 6 Oct 2025' : 'Máximo, 6 out. 2025' },
          lines: [0.5, 1].map((at) => ({ at: at * shape.top, text: '400\u00a0000\u00a0€' })),
          dates: {
            all: some.map((at, place) => ({
              day: shape.from + at * span,
              place,
              text: index % 3 ? '2026' : 'Jan 2026',
            })),
            steps: [1, 3],
            ...(index % 4 > 0 && { start: 'Dec 2022' }),
          },
        });
        const parts = [
          [amounts, 'small'],
          [days, 'small'],
          [name, 'name'],
          [note, 'note'],
        ] as const;
        const all = parts.flatMap(([shapes, part]) =>
          flat(shapes)
            .filter(({ tag }) => tag === 'text')
            .map((text) => {
              const look = String(text.attrs.class);
              const wide = 2 * WORTH_SERVER_FRAME.measure[part](String(text.inside), WORTH_SERVER_FRAME.size[part]);
              const pad = /(-?)translate-x-pad/.exec(look);
              const at = (Number(String(text.attrs.x).replace('%', '')) / 100) * 320;
              const from = at + (pad ? (pad[1] ? -40 : 40) : Number(text.attrs.dx ?? 0));
              const left = from - (look.includes('anchor:end') ? wide : look.includes('anchor:middle') ? wide / 2 : 0);
              const owner = shapes.find(({ inside }) => typeof inside === 'object' && inside.includes(text)) ?? text;
              const isTight = String(owner.attrs.class).endsWith(TIGHT);
              const y = (Number(String(text.attrs.y).replace('%', '')) / 100) * 412;
              return { said: String(text.inside), part, isTight, left, right: left + wide, top: y - 20, bottom: y + 6 };
            }),
        );
        for (const { part, isTight } of all) if (isTight) seen[part] += 1;
        const shown = all.filter(({ isTight }) => !isTight);
        for (const [at, one] of shown.entries())
          for (const other of shown.slice(at + 1)) {
            seen.clear += 1;
            const isOver = one.left < other.right && other.left < one.right;
            expect(
              isOver && one.top < other.bottom && other.top < one.bottom,
              `${one.said}, ${other.said}, ${index}`,
            ).toBe(false);
          }
        // Of the days that are named, one at least is on every page.
        const named = texts(days).map(({ attrs }) => String(attrs.class).endsWith(TIGHT));
        expect(named.length === 0 || named.includes(false)).toBe(true);
      }
      // The line's own name never gives way.
      expect(seen.name).toBe(0);
      expect(Math.min(seen.small, seen.note)).toBeGreaterThan(20);
      expect(seen.clear).toBeGreaterThan(2000);
    });
  });
});
