import { describe, expect, it } from 'vitest';
import { type Shape, TIGHT } from './shape';
import { randomStrips } from './strip.testing';
import {
  stripPicture as pictureOf,
  raisedShapes,
  SERVER_FRAME,
  type StripeFace,
  type StripFrame,
  veilBars,
} from './strip-shapes';
import type { Measure } from './strip-years';

const half: Measure = (text, size) => (text.length * size) / 2;

const frame = (width: number, more: Partial<StripFrame> = {}): StripFrame => ({
  box: { width, dots: 1, yearGap: width < 900 ? 3.5 : 5 },
  side: 20,
  height: width < 900 ? 106 : 124,
  text: 1,
  year: 21,
  measured: true,
  measure: { year: half, sum: half, under: half },
  ...more,
});

const stripPicture = (list: readonly StripeFace[], at: StripFrame, hidden = false) => pictureOf(list, at, hidden);

const stripes = (list: readonly Partial<StripeFace>[]): StripeFace[] =>
  list.map((stripe, index) => ({ id: `p${index}`, year: 2026, years: 0, share: 1 / list.length, ...stripe }));

const flat = (shapes: readonly Shape[]): Shape[] =>
  shapes.flatMap((shape) => [shape, ...(typeof shape.inside === 'object' ? flat(shape.inside) : [])]);
const texts = (shapes: readonly Shape[]) =>
  flat(shapes).flatMap(({ inside }) => (typeof inside === 'string' ? inside : []));
const runs = (shapes: readonly Shape[]) => shapes.filter(({ tag }) => tag === 'rect');
const seams = (shapes: readonly Shape[]) => shapes.filter(({ tag }) => tag === 'g');

/** Where an attribute's place lies on a page this wide. */
const px = (place: string | number | undefined, width: number) =>
  typeof place === 'string' ? (Number(place.replace('%', '')) / 100) * width : Number(place);

/** Where a name starts on a page this wide, whose side is `--pad`. */
const start = ({ attrs }: Shape, width: number, text = 1) =>
  px(attrs.x, width) +
  Number(attrs.dx ?? 0) +
  (String(attrs.class).startsWith('translate-x-pad') ? (width < 900 ? 20 : 36) * text : 0);

const em = (name: Shape | undefined) => Number(String(name?.attrs['font-size']).replace('em', ''));

const TWO_YEARS = stripes([{ year: 2025, years: 1 }, {}, {}]);

describe('stripPicture', () => {
  it('draws a run in its shade, from under the room of a raised stripe to past the edge', () => {
    const { stripes: shapes } = stripPicture(TWO_YEARS, frame(390));
    expect(runs(shapes).map(({ attrs }) => attrs)).toEqual([
      { x: 0, width: 129, y: 14, height: '100%', class: 'fill-age-1' },
      { x: 132, width: 258, y: 14, height: '100%', class: 'fill-age-0' },
    ]);
  });

  it('draws the seams over the runs, in the ground’s colour and by their strength', () => {
    const uneven = stripes([
      { share: 100 },
      { share: 100 },
      { share: 3 },
      { share: 3 },
      { share: 0.6 },
      { share: 0.6 },
    ]);
    const shapes = stripPicture(uneven, frame(207.2)).stripes;
    expect(shapes.map(({ tag }) => tag)).toEqual(['rect', 'g', 'g', 'g']);
    expect(seams(shapes).map(({ attrs }) => attrs)).toEqual(
      [1, 0.6, 0.17].map((opacity) => ({ class: 'fill-background', opacity })),
    );
  });

  it('names the years at the side and at their stripes, with a tick before each but the first', () => {
    expect(stripPicture(TWO_YEARS, frame(390)).years).toEqual([
      { tag: 'rect', attrs: { x: 130, width: 1.5, height: 7, opacity: 1 } },
      { tag: 'text', attrs: { x: 20, y: '1em', dy: 6, 'font-size': '1em' }, inside: '2025' },
      { tag: 'text', attrs: { x: 132, y: '1em', dy: 6, 'font-size': '1em' }, inside: '2026' },
    ]);
  });

  it('writes smaller names in parts of the row’s own size, and a tick without a name short and pale', () => {
    const { years } = stripPicture(
      stripes([
        { year: 2024, share: 3 },
        { year: 2025, share: 37 },
        { year: 2026, share: 60 },
      ]),
      frame(107),
    );
    expect(years.filter(({ tag }) => tag === 'rect').map(({ attrs }) => [attrs.height, attrs.opacity])).toEqual([
      [5, 0.4],
      [7, 1],
      [7, 1],
    ]);
    const [name] = years.filter(({ tag }) => tag === 'text');
    expect(em(name)).toBeCloseTo(16.38 / 21, 5);
  });

  it('has no shape for no purchase, and none for a stripe without a share', () => {
    expect(stripPicture([], frame(390))).toMatchObject({ stripes: [], years: [] });
    const { stripes: shapes, years } = stripPicture(
      stripes([{ share: 1 }, { share: 0, year: 2020, years: 6 }]),
      frame(390),
    );
    expect(flat(shapes)).toHaveLength(1);
    expect(texts(years)).toEqual(['2026']);
  });
});

const WORDS = { sum: '€50', day: '8 Dec', coin: 'Bitcoin' };
const THREE = stripes([{ words: WORDS }, { years: 1, words: WORDS }, { words: { ...WORDS, coin: 'Ether' } }]);
const places = (group: Shape | undefined) => (group ? flat([group]) : []).map(({ attrs }) => attrs);

describe('the words', () => {
  it('stand in a group for each stripe, in its ink, on three lines', () => {
    const { words } = stripPicture(THREE, frame(390));
    expect(words.map(({ tag, attrs }) => [tag, attrs['data-words']])).toEqual([
      ['g', 0],
      ['g', 1],
      ['g', 2],
    ]);
    expect(words.map(({ attrs }) => String(attrs.class).split(' ')[0])).toEqual([
      'fill-on-age-0',
      'fill-on-age-1',
      'fill-on-age-0',
    ]);
    expect(texts(words.slice(2))).toEqual(['€50', '8 Dec', 'Ether']);
    const [, sum, day, coin] = places(words[0]);
    expect(sum).toMatchObject({ x: 20, dx: -0.5 });
    expect([sum?.['font-size'], day?.['font-size'], coin?.['font-size']].map(Number)).toEqual([
      expect.closeTo(23.32),
      expect.closeTo(15.052),
      expect.closeTo(15.052),
    ]);
    expect([sum?.y, day?.y, coin?.y].map(Number)).toEqual([
      expect.closeTo(30.316),
      expect.closeTo(51.696),
      expect.closeTo(71.866),
    ]);
  });

  it('leave no row of years while they stand, and give way to it when there is no room', () => {
    expect(stripPicture(THREE, frame(390)).years).toEqual([]);
    const large = stripPicture(THREE, frame(390, { text: 2, side: 40 }));
    expect(large.words).toEqual([]);
    expect(texts(large.years)).toEqual(['2026']);
  });

  it('start 11 px from the edge where the strip has no side of its own', () => {
    const first = (side: number, width = 390) => places(stripPicture(THREE, frame(width, { side })).words[0])[2]?.x;
    expect([0, 10, 20].map((side) => first(side))).toEqual([11, 11, 20]);
  });

  it('start on the server at the page’s side, and else at a part of the width with their px beside it', () => {
    const { words } = stripPicture(THREE.slice(1), SERVER_FRAME);
    const [, sum, day] = places(words[0]);
    // Where `--pad` is nothing, as in a card, they keep the 11 px that every other stripe's have.
    expect(sum).toMatchObject({
      x: 0,
      dx: -0.5,
      class: expect.stringMatching(/ translate-x-\[max\(var\(--pad\),11px\)\]$/),
    });
    expect(day).toMatchObject({ x: 0, class: 'translate-x-[max(var(--pad),11px)]' });
    const [, next, under] = places(words[1]);
    expect(next).toMatchObject({ x: '50%', dx: 10.5, class: expect.not.stringContaining('translate-x') });
    expect(under).toMatchObject({ x: '50%', dx: 11 });
  });
});

describe('the words while amounts are hidden', () => {
  it('have a bar as high as the figures in place of the amount, and keep the day and the coin', () => {
    const shown = stripPicture(THREE, frame(390)).words;
    const { words } = stripPicture(THREE, frame(390), true);
    expect(texts(words)).toEqual(['8 Dec', 'Bitcoin', '8 Dec', 'Bitcoin', '8 Dec', 'Ether']);
    expect(JSON.stringify(words)).not.toContain('€');
    const [, bar, ...under] = flat(words.slice(0, 1));
    expect(bar).toMatchObject({ tag: 'rect', attrs: { x: 20 } });
    expect(Number(bar?.attrs.width)).toBeCloseTo(2.5 * 23.32);
    expect(Number(bar?.attrs.y) + Number(bar?.attrs.height)).toBeCloseTo(Number(places(shown[0])[1]?.y));
    expect(under).toEqual(flat(shown.slice(0, 1)).slice(2));
  });

  it('start on the server where the words do', () => {
    const { words } = stripPicture(THREE.slice(1), SERVER_FRAME, true);
    const [, bar] = places(words[0]);
    expect(bar).toMatchObject({ x: 0, class: 'translate-x-[max(var(--pad),11px)]', transform: 'translate(0)' });
    const [, next] = places(words[1]);
    expect(next).toMatchObject({ x: '50%', transform: 'translate(11)' });
    expect(next).not.toHaveProperty('dx');
  });

  it('stand beside a very long amount as they do for the figures', () => {
    const long = stripes(
      ['123\u00a0456\u00a0789,00\u00a0€', '€1.11'].map((sum) => ({ words: { sum, day: '3 Dec', coin: 'Ether' } })),
    );
    for (const hidden of [false, true]) {
      expect(stripPicture(long, frame(320), hidden).words).toEqual([]);
      expect(stripPicture(long, frame(390), hidden).words).toHaveLength(2);
    }
  });

  it('are there at any width and text size exactly when the figures are, and the years as well', () => {
    let spoke = 0;
    for (const [at, { list }] of randomStrips(1500).entries()) {
      const few = list.slice(0, 1 + (at % 9)).map((stripe, index) => ({
        ...stripe,
        words: { sum: '€'.padEnd(2 + ((at + index) % 12), '8'), day: '3 Dec 2024', coin: 'Bitcoin' },
      }));
      const text = 1 + (at % 5) / 4;
      const on = frame(240 + ((at * 37) % 1681), { text, side: 20 * text });
      const [shown, hidden] = [stripPicture(few, on), stripPicture(few, on, true)];
      const which = (words: readonly Shape[]) => words.map(({ attrs }) => attrs['data-words']);
      expect(which(hidden.words)).toEqual(which(shown.words));
      expect(hidden.years).toEqual(shown.years);
      expect(JSON.stringify(hidden.words)).not.toContain('€');
      if (shown.words.length > 0) spoke += 1;
    }
    expect(spoke).toBeGreaterThan(300);
  });
});

describe('the server’s picture', () => {
  const strips = randomStrips(200);

  it('gives every run a part of the width, each from where the one before it ends', () => {
    for (const { list } of strips) {
      const shapes = runs(stripPicture(list, SERVER_FRAME).stripes);
      let end = 0;
      for (const { attrs } of shapes) {
        expect(attrs.x).toMatch(/^[\d.]+%$/);
        expect(attrs.width).toMatch(/^[\d.]+%$/);
        expect(px(attrs.x, 100)).toBeGreaterThanOrEqual(end - 1e-9);
        end = px(attrs.x, 100) + px(attrs.width, 100);
      }
      expect(end).toBeLessThanOrEqual(100 + 1e-9);
    }
  });

  it('keeps a seam’s px and its place between two stripes on a wider page', () => {
    const { layout, stripes: shapes } = stripPicture(stripes([{}, {}]), SERVER_FRAME);
    const [seam] = flat(seams(shapes)).filter(({ tag }) => tag === 'rect');
    expect(layout.cells[1]?.x0).toBe(160);
    expect(seam?.attrs).toMatchObject({ x: '50%', width: 2, transform: 'translate(-2)' });
  });

  it('widens a pale stripe with the page, and keeps the px of an edge that starts a wide stripe', () => {
    const crowd = stripPicture(stripes(Array.from({ length: 400 }, () => ({}))), SERVER_FRAME);
    const [faint] = seams(crowd.stripes);
    expect(faint?.attrs.opacity).toBe(0.17);
    for (const { attrs } of flat(faint?.inside as Shape[])) expect(attrs.width).toMatch(/%$/);

    // After a line, 1 device pixel and 2 by turns: the first of them is the faint one.
    const thin = [957, 1, 2].map((share) => ({ share }));
    const { layout, stripes: shapes } = stripPicture(stripes(thin), SERVER_FRAME);
    const [first, ...others] = flat(seams(shapes).at(-1)?.inside as Shape[]);
    expect(others).toEqual([]);
    expect(first?.attrs).toMatchObject({ width: expect.stringMatching(/%$/) });
    expect(px(first?.attrs.x, 320)).toBeCloseTo(layout.cells[1]?.x0 ?? 0, 1);

    const edge = stripPicture(stripes([{ share: 0.002 }, { share: 0.998 }]), SERVER_FRAME);
    const [soft] = flat(seams(edge.stripes)[0]?.inside as Shape[]);
    expect(soft?.attrs).toMatchObject({ width: 1 / 3, transform: 'translate(0)' });
  });

  it('writes no name over another or past the edge at any width', () => {
    for (const { list } of strips) {
      const { years } = stripPicture(list, SERVER_FRAME);
      for (const [width, year] of [
        [320, 21],
        [390, 21],
        [1280, 23],
      ] as const) {
        let end = 0;
        for (const name of years.filter(({ tag }) => tag === 'text')) {
          expect(start(name, width)).toBeGreaterThanOrEqual(end);
          end = start(name, width) + SERVER_FRAME.measure.year(String(name.inside), em(name) * year);
        }
        expect(end).toBeLessThanOrEqual(width);
      }
    }
  });

  /** Two years that touch in letters twice as large, then three, and eleven as somebody has who bought every month. */
  const YEARS = [[3, 2, 4], [1, 1], [1, 2, 3, 4], Array.from({ length: 11 }, (_, at) => 1 + (at % 3))].map((shares) =>
    stripes(shares.map((share, index) => ({ year: 2027 - shares.length + index, share }))),
  );
  const isTight = ({ attrs }: Shape) => String(attrs.class).endsWith(TIGHT);
  const named = (years: readonly Shape[]) => years.filter(({ tag }) => tag === 'text');

  it('has the years that would touch another in letters twice as large away on a narrow strip', () => {
    let tight = 0;
    for (const list of [...YEARS, ...strips.map((strip) => strip.list)]) {
      const names = named(stripPicture(list, SERVER_FRAME).years);
      const shown = names.filter((name) => !isTight(name));
      expect(shown.length).toBeGreaterThanOrEqual(Math.min(1, names.length));
      tight += names.length - shown.length;
      let end = 0;
      for (const name of shown) {
        expect(start(name, 320, 2)).toBeGreaterThanOrEqual(end);
        end = start(name, 320, 2) + SERVER_FRAME.measure.year(String(name.inside), em(name) * 42);
      }
      expect(end).toBeLessThanOrEqual(320);
    }
    expect(tight).toBeGreaterThan(20);
  });

  it('names no year that the script’s own drawing would not have room to name', () => {
    const fewer: string[] = [];
    for (const [index, list] of [...YEARS, ...strips.map((strip) => strip.list)].entries()) {
      const names = named(stripPicture(list, SERVER_FRAME).years);
      const narrow = names.filter((name) => !isTight(name)).length;
      for (let width = 300; width <= 1440; width += 10)
        for (const text of [1, 1.25, 1.5, 2]) {
          const isWide = width >= 900;
          const script = frame(width, {
            text,
            side: (isWide ? 36 : 20) * text,
            year: (isWide ? 23 : 21) * text,
            // The widest year in its own typeface, in each way of writing it.
            measure: { ...SERVER_FRAME.measure, year: (said, size) => (said.length === 3 ? 1.503 : 2.46) * size },
          });
          const drawn = named(stripPicture(list, script).years).length;
          const before = width >= 280 * text ? names.length : narrow;
          if (drawn < before) fewer.push(`${index}: ${drawn} for ${before} at ${width} px, ${text}`);
        }
    }
    expect(fewer).toEqual([]);
  });

  it('keeps every name under its own year on a wide page', () => {
    const pulled = stripes([11, 26, 26, 26, 10.3].map((share, index) => ({ year: 2022 + index, share })));
    for (const list of [pulled, ...strips.map((strip) => strip.list)]) {
      const { layout, years } = stripPicture(list, SERVER_FRAME);
      for (const name of years.filter(({ tag }) => tag === 'text')) {
        const own = layout.cells.filter(
          ({ year, share }) => share > 0 && String(year).slice(2) === String(name.inside).slice(-2),
        );
        const from = own[0]?.x0 ?? Number.NaN;
        const to = own.at(-1)?.x1 ?? Number.NaN;
        const left = Math.max(0, from - start(name, 320));
        for (const width of [320, 390, 900, 1280, 1920]) {
          const at = start(name, width);
          // A place is rounded to a hundredth of a percent, 0.1 px on the widest page.
          expect((from / 320) * width - at, `${name.inside} at ${width}`).toBeLessThanOrEqual(left + 0.2);
          expect(at, `${name.inside} at ${width}`).toBeLessThan((to / 320) * width);
        }
      }
    }
  });

  it('starts the first year’s name at the page’s side, and another one at its stripes', () => {
    const places = (list: StripeFace[]) =>
      stripPicture(list, SERVER_FRAME).years.flatMap(({ tag, attrs }) => (tag === 'text' ? [attrs] : []));
    const atStripes = { x: expect.stringMatching(/%$/), dx: 0 };
    const [first, second] = places(TWO_YEARS);
    // By the token: the side is wider from 900 px on, and grows with the text.
    expect(first).toMatchObject({ x: 0, class: 'translate-x-pad' });
    expect(second).toMatchObject(atStripes);
    const [only] = places(stripes([{ year: 2025, share: 0.02 }, { share: 0.98 }]));
    expect(only).toMatchObject(atStripes);
    expect(only).not.toHaveProperty('class');
  });
});

describe('veilBars, over the stripes', () => {
  const at = frame(400);
  const over = (...given: Parameters<typeof veilBars>) => veilBars(...given)[0];
  const four = stripPicture(stripes([{ year: 2024 }, { year: 2024 }, { year: 2025 }, {}]), at);
  const cells = four.layout.cells;

  it('begins in the middle of the gap before the first stripe not bought yet, and ends at the edge', () => {
    for (const bought of [1, 2, 3]) {
      const { x, width } = over(four, bought, at);
      const [last, next] = [cells[bought - 1], cells[bought]];
      expect(Number(x) - (last?.x1 ?? NaN)).toBeCloseTo((next?.x0 ?? NaN) - Number(x));
      expect(Number(x) + Number(width)).toBe(400);
    }
  });

  it('lies over the whole strip before the first purchase', () => {
    expect(over(four, 0, at)).toEqual({ x: 0, width: 400 });
  });

  it('is nowhere once all had been bought, while no day is read, and on a strip without a stripe', () => {
    const none = { x: 400, width: 0 };
    expect(over(four, 4, at)).toEqual(none);
    expect(over(four, null, at)).toEqual(none);
    expect(over(stripPicture(stripes([{}]), at), 1, at)).toEqual(none);
    expect(over(stripPicture([], at), 0, at)).toEqual(none);
  });

  it('is in parts of the width on the server and on paper', () => {
    const { x, width } = over(stripPicture(TWO_YEARS, SERVER_FRAME), 1, SERVER_FRAME);
    expect([x, width]).toEqual([expect.stringMatching(/%$/), expect.stringMatching(/%$/)]);
    expect(px(x, 100) + px(width, 100)).toBeCloseTo(100);
  });
});

describe('veilBars, over the years', () => {
  const at = frame(400);
  const under = (...given: Parameters<typeof veilBars>) => veilBars(...given)[1];
  const none = { x: 400, width: 0 };
  // Two stripes of 2024, three of 2025 and one of 2026.
  const six = stripPicture(stripes([2024, 2024, 2025, 2025, 2025, 2026].map((year) => ({ year }))), at);
  const [tick2025, tick2026] = six.years.filter(({ tag }) => tag === 'rect').map(({ attrs }) => Number(attrs.x));

  it('leaves a year’s name and its tick whole from the first stripe of that year on', () => {
    expect(texts(six.years)).toEqual(['2024', '2025', '2026']);
    // In the middle of 2024, and on its last stripe: 2025 has none yet.
    for (const bought of [1, 2]) expect(under(six, bought, at)).toEqual({ x: tick2025, width: 400 - Number(tick2025) });
    // From the first stripe of 2025 to its last: nothing of 2026 yet.
    for (const bought of [3, 4, 5])
      expect(under(six, bought, at)).toEqual({ x: tick2026, width: 400 - Number(tick2026) });
  });

  it('lies over every year before the first purchase, and over none in the last year', () => {
    expect(under(six, 0, at)).toEqual({ x: 0, width: 400 });
    const lately = stripPicture(stripes([{ year: 2025 }, {}, {}]), at);
    expect(under(lately, 2, at)).toEqual(none);
    for (const bought of [6, null]) expect(under(six, bought, at)).toEqual(none);
  });

  it('is nowhere on a strip without a row of years', () => {
    const spoken = stripPicture(
      stripes([2024, 2025].map((year) => ({ year, words: { sum: '€50', day: '3 Jan', coin: 'BTC' } }))),
      frame(1000),
    );
    expect(spoken.years).toEqual([]);
    expect(under(spoken, 1, frame(1000))).toEqual({ x: 1000, width: 0 });
  });

  it('shows a name wholly once its year has a stripe, and else veils it wholly, whatever the strip and its text', () => {
    const wrong: string[] = [];
    for (const { list } of randomStrips(60))
      for (const [width, text] of [
        [320, 1],
        [390, 2],
        [1280, 1],
      ] as const) {
        const here = frame(width, { text, year: 21 * text });
        const picture = stripPicture(list, here);
        const names = picture.years.filter(({ tag }) => tag === 'text');
        const begins = list.map((_, bought) => {
          const { x, width: veiled } = under(picture, bought, here);
          return veiled === 0 ? width : Number(x);
        });
        for (const name of names) {
          const [from, said] = [Number(name.attrs.x), String(name.inside)];
          const first = list.findIndex(({ year, share }) => share > 0 && String(year).endsWith(said.slice(-2)));
          const end = from + half(said, em(name) * here.year);
          for (const [bought, x] of begins.entries())
            if (bought > first ? x < end : x > from) wrong.push(`${said} at ${from}, ${bought} bought, veil at ${x}`);
        }
      }
    expect(wrong).toEqual([]);
  });
});

describe('raisedShapes', () => {
  const thin = stripPicture(stripes([{ share: 1 }, { share: 0, years: 3 }, { share: 1 }]), frame(400));

  it('has the ground’s bar and the stripe’s own, as high as the whole picture', () => {
    expect(raisedShapes(thin, 0, frame(400))).toEqual([
      { tag: 'rect', attrs: { x: 0, width: 198, height: '100%', class: 'fill-background' } },
      { tag: 'rect', attrs: { x: 0, width: 198, height: '100%', class: 'fill-age-0' } },
    ]);
  });

  it('gives a stripe without a width 5 px, with ground at each side', () => {
    const [ground, own] = raisedShapes(thin, 1, frame(400)) ?? [];
    expect(own?.attrs).toMatchObject({ width: 5, class: 'fill-age-3' });
    expect(ground?.attrs.width).toBe(9);
  });

  it('is null when none is raised, and in parts of the width on the server', () => {
    expect(raisedShapes(thin, null, frame(400))).toBeNull();
    expect(raisedShapes(thin, -1, frame(400))).toBeNull();
    const [, own] = raisedShapes(stripPicture(TWO_YEARS, SERVER_FRAME), 0, SERVER_FRAME) ?? [];
    expect(own?.attrs).toMatchObject({ x: '0%', width: expect.stringMatching(/%$/) });
  });
});
