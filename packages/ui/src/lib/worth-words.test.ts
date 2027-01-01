import { describe, expect, it } from 'vitest';
import { randomWorths } from './worth.testing';
import { layWorth, type WorthShape } from './worth-layout';
import { placeWords, type WorthFrame, type WorthWords } from './worth-words';

/** Every letter half its size wide: 7 px in the note and the name, 6.5 in the others. */
const half = (text: string, size: number) => (text.length * size) / 2;
const frameOf = (width: number, height = 206, text = 1, more: Partial<WorthFrame> = {}): WorthFrame => ({
  width,
  height,
  side: 20,
  text,
  measured: true,
  size: { note: 14 * text, name: 14 * text, small: 13 * text },
  measure: { note: half, name: half, small: half },
  ...more,
});
const layoutOf = (shape: WorthShape, { width, height, text }: WorthFrame) =>
  layWorth(shape, { end: width, height, above: 40 * text, below: 27 * text });

/** Where a wider page has the point of the server's note. */
const pointOn = ({ x, day }: { x: number; day: number }, page: number) => (day / 320) * page + x - day;

type Places = readonly (readonly [day: number, amount: number])[];

/** From day 0 to 100 with an axis to 1; one band, of three years, holds the whole value. */
const shapeOf = (value: Places, steps: Places): WorthShape => ({
  from: 0,
  to: 100,
  top: 1,
  points: value.map(([day, amount]) => ({ day, value: amount })),
  bands: [{ years: 3, values: value.map(([, amount]) => amount) }],
  steps: steps.map(([day, against]) => ({ day, against })),
});
/** From one worth to another, with a price often enough that no hole opens. */
const evenly = (first: number, last: number): Places =>
  [0, 25, 50, 75, 100].map((day) => [day, first + ((last - first) * day) / 100]);
const level = (value: number, steps: Places) => shapeOf(evenly(value, value), steps);
const LINES = [
  { at: 0.5, text: '€500' },
  { at: 1, text: '€1,000' },
];
const wordsOf = (at: number | null, more: Partial<WorthWords> = {}): WorthWords => ({
  name: 'Invested',
  highest: at === null ? null : { at, text: 'Highest, 6 Oct 2025' },
  lines: LINES,
  dates: { all: [], steps: [] },
  ...more,
});
const place = (shape: WorthShape, words: WorthWords, frame = frameOf(390)) =>
  placeWords(shape, layoutOf(shape, frame), words, frame);
const texts = (euros: readonly { readonly text: string }[]) => euros.map(({ text }) => text);

describe('the stem and the dot of the note', () => {
  // The dot has 3.6 px around its middle and half of the 0.11rem of ground around that.
  const reach = 3.6 + (0.11 * 16) / 2;

  it.each([
    ['a phone', frameOf(360)],
    ['a phone with text at 200 %', frameOf(360, 412, 2)],
    ['a computer', frameOf(1028)],
    ['the server', frameOf(320, 206, 1, { measured: false })],
  ])('are whole at the first and the last day on %s, and nowhere else beside their day', (_, frame) => {
    const shape = shapeOf(evenly(0.5, 0.4), [[0, 0.5]]);
    const layout = layoutOf(shape, frame);
    const peakAt = (at: number) => placeWords(shape, layout, wordsOf(at), frame).note?.peak;
    const inside = reach * frame.text;
    const [first, last] = [peakAt(0), peakAt(4)];
    expect(first?.x).toBeGreaterThanOrEqual(inside);
    expect(first?.x).toBeLessThan(inside + frame.text);
    expect(last?.x).toBeLessThanOrEqual(frame.width - inside);
    expect(last?.x).toBeGreaterThan(frame.width - inside - frame.text);
    expect([first?.y, last?.y]).toEqual([layout.at[0]?.y, layout.at[4]?.y]);
    for (const at of [1, 2, 3]) expect(peakAt(at)).toEqual({ ...layout.at[at], day: layout.at[at]?.x });
  });
});

describe('a loss, worked by hand', () => {
  const { note, euros, name } = place(shapeOf(evenly(0.5, 0.4), [[0, 0.5]]), wordsOf(0));

  it('has the note 25 px over its point, and inside the page’s side', () => {
    expect(note).toEqual({ x: 20, y: 84.5, peak: { x: 4.5, y: 109.5, day: 0 }, hangs: 'start' });
  });
  it('leaves out the euros that stand on the line of what was paid', () => {
    expect(euros).toEqual([{ text: '€1,000', x: 20, y: 34, line: 40, width: 39, years: null }]);
  });
  it('has the name on the ground over the line, near 62 % of the width', () => {
    expect(name).toEqual({ x: 212, y: 100 });
  });
});

describe('ten times what was paid, worked by hand', () => {
  const { note, euros, name } = place(level(0.9, [[0, 0.09]]), wordsOf(0));

  it('has the note above the line of the grid', () => {
    expect(note?.x).toBe(20);
    expect(note?.y).toBeCloseTo(28.9);
  });
  it('has the euros on the side that has room for both, with the shade each stands on', () => {
    expect(euros).toEqual([
      { text: '€500', x: 344, y: 103.5, line: 109.5, width: 26, years: 3 },
      { text: '€1,000', x: 331, y: 34, line: 40, width: 39, years: null },
    ]);
  });
  it('has the name on the shades, 6.5 px over the line', () => {
    expect(name?.x).toBe(168);
    expect(name?.y).toBeCloseTo(160, 1);
  });
});

describe('the note', () => {
  // The axis goes from 179 px at 0 to 40 px at 1, so a part of 0.1 is 13.9 px.
  const noteOn = (value: number, steps: Places, frame = frameOf(390)) =>
    place(level(value, steps), wordsOf(2), frame).note;

  it('stands centred over its point', () => {
    expect(noteOn(0.2, [[0, 0.05]])?.x).toBe(195 - 133 / 2);
  });

  it('steps over a line of the grid, and over what was paid', () => {
    // 25 above the point is 109.5 + 3: within 14 above the baseline.
    expect(noteOn((179 - 137.5) / 139, [[0, 0.05]])?.y).toBeCloseTo(102.5);
    // Over what was paid it stands at 116.4, where the line at 109.5 is in its letters.
    expect(noteOn(0.2, [[0, 0.4]])?.y).toBeCloseTo(102.5);
    const alone = wordsOf(2, { lines: [] });
    expect(place(level(0.2, [[0, 0.4]]), alone).note?.y).toBeCloseTo(116.4);
  });

  it('steps over a riser that only passes between its two ends', () => {
    const y = noteOn(0.2, [
      [0, 0.05],
      [50, 0.8],
    ])?.y;
    expect(y).toBeCloseTo(179 - 0.8 * 139 - 7);
  });

  it('may come to 4 px from the edge when it is wider than the room between the sides', () => {
    // 133 px, between sides 20 px wide of a page of 150.
    expect(noteOn(0.2, [[0, 0.05]], frameOf(150))?.x).toBe(8.5);
    expect(noteOn(0.2, [[0, 0.05]], frameOf(139))?.x).toBe(4);
  });

  it('keeps off the page’s top where the axis leaves too little over itself', () => {
    const shape = level(0.99, [[0, 0.05]]);
    const frame = frameOf(390);
    const noteUnder = (above: number, lines: WorthWords['lines']) => {
      const layout = layWorth(shape, { end: 390, height: 206, above, below: 27 });
      return placeWords(shape, layout, wordsOf(2, { lines }), frame).note?.y;
    };
    expect(noteUnder(30, [])).toBe(15);
    expect(noteUnder(16, LINES)).toBe(13);
  });

  it('is away when nothing was worth anything', () => {
    expect(place(level(0, [[0, 0.5]]), wordsOf(null)).note).toBeNull();
  });
});

describe('the euros', () => {
  it('stand at the left when both sides have room for as many', () => {
    expect(place(level(0.2, [[0, 0.05]]), wordsOf(2)).euros.map(({ x }) => x)).toEqual([20, 20]);
  });

  it('leave out one that would lie on two grounds', () => {
    // The value's edge crosses the figures of the lower line at both sides.
    const shape = level(0.55, [[0, 0.05]]);
    expect(texts(place(shape, wordsOf(2)).euros)).toEqual(['€1,000']);
  });

  it('leave out one that a narrow peak runs through, between two days', () => {
    const value: Places = [
      [0, 0.2],
      [7.096, 0.2],
      [8.75, 0.8],
      [10.404, 0.2],
      [45, 0.2],
      [80, 0.2],
      [97, 0.2],
      [100, 0.9],
    ];
    const lines = [{ at: 0.5, text: '€5,000' }];
    const { euros } = place(shapeOf(value, [[0, 0.1]]), wordsOf(null, { lines }));
    // At the right the ground lies bare up to the last days.
    expect(euros.map(({ x, years }) => ({ x, years }))).toEqual([{ x: 331, years: null }]);
  });
  it('take the shade of their own band and not of the whole stack', () => {
    const shape: WorthShape = {
      ...level(0.9, [[0, 0.05]]),
      bands: [
        { years: 2, values: [0.3, 0.3, 0.3, 0.3, 0.3] },
        { years: 0, values: [0.6, 0.6, 0.6, 0.6, 0.6] },
      ],
    };
    expect(place(shape, wordsOf(null)).euros.map(({ years }) => years)).toEqual([0, null]);
  });

  it('take for ground what lies before a band begins', () => {
    const late = shapeOf(
      [
        [0, 0],
        [20, 0.9],
        [60, 0.9],
        [100, 0.9],
      ],
      [[0, 0.02]],
    );
    const low = wordsOf(null, { lines: [{ at: 0.1, text: '€100' }] });
    expect(place(late, low).euros).toMatchObject([{ x: 20, years: null }]);
  });

  it('take a hole for ground', () => {
    const shape = shapeOf(
      evenly(0.9, 0.9).filter(([day]) => day === 0 || day === 100),
      [[0, 0.05]],
    );
    expect(place(shape, wordsOf(null)).euros.map(({ years }) => years)).toEqual([null, null]);
  });
});

describe('the name', () => {
  it('stands above a thin layer of value that lifts it by at most 9 px, and on the shades beyond', () => {
    const over = (px: number) => level(0.1 + px / 139, [[0, 0.1]]);
    const line = 179 - 13.9;
    expect(place(over(9), wordsOf(null)).name).toMatchObject({ y: line - 9 - 5 - 4.5 });
    expect(place(over(10), wordsOf(null)).name?.y).toBeCloseTo(line - 6.5);
  });

  it('stands under the line where the value leaves room there and not above', () => {
    // Above it the end of the axis would cross the name.
    const { name } = place(level(0.2, [[0, 0.95]]), wordsOf(null));
    expect(name?.y).toBeCloseTo(179 - 0.95 * 139 + 5 + 13.5);
  });

  it('prefers the most level stretch', () => {
    const steps: Places = [
      [0, 0.5],
      [55, 0.6],
      [65, 0.7],
      [75, 0.8],
    ];
    const { name } = place(level(0.1, steps), wordsOf(null, { lines: [] }));
    expect((name?.x ?? 0) + 56 + 6).toBeLessThanOrEqual(0.55 * 390);
  });

  it('stands across a line of the grid only where no place is clear of it', () => {
    // From 11 above the grid's line down to 7 under it.
    const paid = (179 - (109.5 + 12)) / 139;
    const { name } = place(level(0.05, [[0, paid]]), wordsOf(null, { lines: [LINES[0] as (typeof LINES)[0]] }));
    // Under the line of what was paid there is room.
    expect(name?.y).toBeCloseTo(121.5 + 5 + 13.5);
    const above = place(level(paid, [[0, paid]]), wordsOf(null, { lines: [LINES[0] as (typeof LINES)[0]] })).name;
    expect(above?.y).toBeCloseTo(121.5 - 5 - 4.5);
  });

  it('sees a day that is worth more between two of the places it looks at', () => {
    const spike = shapeOf(
      [
        [0, 0.1],
        [30, 0.1],
        [61.5, 0.1],
        [62, 0.9],
        [62.5, 0.1],
        [100, 0.1],
      ],
      [[0, 0.3]],
    );
    const x = place(spike, wordsOf(null, { lines: [] })).name?.x ?? 0;
    expect(x > 0.62 * 390 || x + 56 < 0.62 * 390).toBe(true);
  });

  it('stands whole on the shades before one that crosses the value’s edge', () => {
    // There are 14 px of value over the line, and more only in the first quarter.
    const shape = shapeOf(
      [
        [0, 0.9],
        [27, 0.9],
        [28, 0.4],
        [60, 0.4],
        [100, 0.4],
      ],
      [[0, 0.3]],
    );
    const { name } = place(shape, wordsOf(null, { lines: [] }));
    expect((name?.x ?? 999) + 56 + 7).toBeLessThanOrEqual(0.27 * 390);
  });

  it('stands at the most level stretch on the shades too', () => {
    const steps: Places = [0, 35, 40, 45, 50, 55, 60, 65].map((day, at) => [day, 0.3 + at * 0.02]);
    const { x = 0 } = place(level(0.95, steps), wordsOf(null, { lines: [] })).name ?? {};
    expect(x + 56 <= 0.35 * 390 || x >= 0.65 * 390).toBe(true);
  });

  it('stands above the line beside the note’s stem before a place under it', () => {
    const { name } = place(level(0.53, [[0, 0.35]]), wordsOf(2, { lines: [] }));
    expect(name?.y).toBeCloseTo(179 - 0.35 * 139 - 6.5);
    expect(Math.abs((name?.x ?? 0) + 28 - 195)).toBeGreaterThanOrEqual(35 + 5);
  });

  it('is away where the line has no length', () => {
    const today = shapeOf([[100, 0.5]], [[100, 0.5]]);
    expect(place(today, wordsOf(0)).name).toBeNull();
    expect(place(shapeOf([], []), wordsOf(null)).name).toBeNull();
  });

  it('stands on the line and never before it begins', () => {
    const late = shapeOf(
      [
        [70, 0.5],
        [100, 0.5],
      ],
      [[70, 0.5]],
    );
    expect(place(late, wordsOf(null)).name?.x).toBeGreaterThanOrEqual(0.7 * 390);
  });
});

describe('before a script has measured the page', () => {
  const server = frameOf(320, 206, 1, { measured: false });
  const noteAt = (day: number) => {
    const shape = shapeOf(
      [
        [day - 1, 0.1],
        [day, 0.2],
        [day + 1, 0.1],
      ],
      [[day - 1, 0.05]],
    );
    return place(shape, wordsOf(1), server).note;
  };

  it('has the note at the page’s side or in its middle, by thirds of the picture', () => {
    // 133 px of note on 320.
    expect(noteAt(30)).toMatchObject({ x: 20, hangs: 'start' });
    expect(noteAt(50)).toMatchObject({ x: 93.5, hangs: 'middle' });
    expect(noteAt(70)).toMatchObject({ x: 167, hangs: 'end' });
  });

  it('has a note of up to 280 px whole on every page, with its point under it', () => {
    const part = { start: 0, middle: 0.5, end: 1 };
    for (let day = 1; day < 100; day += 1) {
      const note = noteAt(day);
      if (!note) throw new Error('no note');
      const kept = note.x + part[note.hangs] * 133 - note.peak.x;
      for (const page of [320, 390, 768, 1280])
        for (const wide of [133, 280]) {
          const point = pointOn(note.peak, page);
          const left = point + kept - part[note.hangs] * wide;
          expect(left, `day ${day}, ${page} px`).toBeGreaterThan(-0.01);
          expect(left + wide).toBeLessThan(page + 0.01);
          // A point within the page's side stands beside its note, as far from it as on the phone.
          expect(left).toBeLessThan(point + Math.max(0, 20 - note.peak.x) + 0.01);
          expect(left + wide).toBeGreaterThan(point - Math.max(0, note.peak.x - 300) - 0.01);
        }
    }
  });

  it('keeps the note off the line up to its point, which a wider page brings under it', () => {
    // The line is as high as the note only in the first 16 px, beside the note and over its point.
    const shape = shapeOf(
      [
        [0, 0.5],
        [1, 0.6],
        [50, 0.5],
        [100, 0.5],
      ],
      [
        [0, 0.85],
        [5, 0.1],
      ],
    );
    const { note } = place(shape, wordsOf(1), server);
    // Letters of 14 px reach 3 px under their baseline.
    expect((note?.y ?? 0) + 3).toBeLessThan(layoutOf(shape, server).y(0.85));
  });

  it('tests a euro from the page’s edge on, which a wider page brings nearer to it', () => {
    // A purchase of long ago, sold within the first 15 px: a page's side has it, and the figures begin after it.
    const shape = shapeOf(
      [
        [0, 0.9],
        [2, 0.9],
        [3, 0],
        [40, 0],
        [80, 0],
        [97, 0],
        [98, 0.9],
        [100, 0.9],
      ],
      [[0, 0.05]],
    );
    expect(texts(place(shape, wordsOf(null), { ...server, measured: true }).euros)).toEqual(['€500', '€1,000']);
    expect(texts(place(shape, wordsOf(null), server).euros)).toEqual(['€1,000']);
  });

  /** The highest of its days is `day`, at half the axis, where a line of the grid has a euro. */
  const peakOn = (day: number, others: number, paid: number) =>
    shapeOf(
      [0, 25, 50, 75, 100]
        .filter((at) => at !== day)
        .map((at): [number, number] => [at, others])
        .concat([[day, 0.5]])
        .sort(([a], [b]) => a - b),
      [[0, paid]],
    );
  const highestAt = ({ points }: WorthShape, day: number) => points.findIndex((point) => point.day === day);

  it('has no euro where a wider page brings the line under the note', () => {
    const shape = peakOn(2, 0.35, 0.2);
    const words = wordsOf(highestAt(shape, 2), { lines: LINES.slice(0, 1) });
    // The point stands at 6.4 of 320 px and at 25.6 of 1280, and the figures of a euro at the left begin at 20.
    expect(place(shape, words, server).note?.peak.x).toBeCloseTo(6.4, 6);
    expect(place(shape, words, { ...server, measured: true }).euros).toMatchObject([{ x: 20 }]);
    // The other side has the euro: there the line only goes away from it.
    expect(place(shape, words, server).euros).toMatchObject([{ x: 320 - 20 - 26 }]);
  });

  it('has none at the right either, where the line comes in from that side', () => {
    // What was paid runs through the figures at the left, so only the right has room for a euro.
    const paid: Places = [
      [0, 0.57],
      [50, 0.2],
    ];
    const shape = { ...peakOn(98, 0.35, 0), steps: shapeOf([], paid).steps };
    const words = wordsOf(highestAt(shape, 98), { lines: LINES.slice(0, 1) });
    expect(place(shape, words, { ...server, measured: true }).euros).toMatchObject([{ x: 320 - 20 - 26 }]);
    expect(place(shape, words, server).euros).toEqual([]);
  });

  it('has the line and the dot of the note off the euros of every page', () => {
    const sides = { left: 0, right: 0 };
    for (let day = 1; day < 100; day += 1)
      for (const [others, paid] of [0.1, 0.2, 0.35, 0.45].flatMap((low) => [0.15, 0.3, 0.8].map((at) => [low, at])) as [
        number,
        number,
      ][]) {
        const shape = peakOn(day, others, paid);
        const { note, euros } = place(shape, wordsOf(highestAt(shape, day)), server);
        if (!note) throw new Error('no note');
        for (const { x, y, width } of euros) {
          const isLeft = x === 20;
          sides[isLeft ? 'left' : 'right'] += 1;
          // The dot has 3.6 px around its middle, with the ground around it; the letters 9.4 over the line they stand on.
          if (note.y > y + 3 || note.peak.y + 5 < y - 9.4) continue;
          for (let page = 320; page <= 1280; page += 20) {
            const left = isLeft ? 20 : page - 20 - width;
            const at = pointOn(note.peak, page);
            expect(at + 5 <= left || at - 5 >= left + width, `day ${day}, ${page} px, ${others}, ${paid}`).toBe(true);
          }
        }
      }
    expect(Math.min(sides.left, sides.right)).toBeGreaterThan(50);
  });
});

describe('what gives way to the name of the line', () => {
  /** A phone with text at 200 %. */
  const LARGE = frameOf(320, 412, 2);
  const lines = [
    { at: 0.5, text: '€5,000' },
    { at: 1, text: '€10,000' },
  ];
  const steps: Places = [[0, 0.7]];
  const value: Places = [
    [0, 0.4],
    [25, 0.4],
    [50, 0.42],
    [75, 0.45],
    [100, 0.4],
  ];

  it('is a euro where both have no room, and only the one that is in its way', () => {
    const { note, euros, name } = place(shapeOf(value, steps), wordsOf(3, { lines }), LARGE);
    expect(note).not.toBeNull();
    // The line stands at 163.4 and the stem of the note goes from there to 233: the name is under the line at its left.
    expect(name?.x).toBeLessThan(240 - 10 - 112);
    expect(name?.y).toBeGreaterThan(358 - 0.7 * 278);
    expect(texts(euros)).not.toContain('€5,000');
  });

  it('is no euro where the name has another place', () => {
    const { euros, name } = place(shapeOf(value, steps), wordsOf(3, { lines }), frameOf(390));
    expect(name).not.toBeNull();
    expect(texts(euros)).toEqual(['€5,000', '€10,000']);
  });

  it('is the page’s side, which the name crosses as the note may', () => {
    // The side grows with the text, and the stem in the middle leaves 150 px beside it.
    const low = shapeOf(evenly(0.225, 0.225), [[0, 0.55]]);
    const { name } = place(low, wordsOf(2, { lines }), { ...LARGE, side: 40 });
    expect(name?.x).toBeGreaterThanOrEqual(8);
    expect(name?.x).toBeLessThan(40);
    expect((name?.x ?? 0) + 112).toBeLessThanOrEqual(150);
  });
});

/** Purchases and some sales at a price that wanders, on an axis that ends at a round amount. */
function randomRecords(count: number): WorthShape[] {
  let state = 5;
  const part = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  return Array.from({ length: count }, () => {
    const to = [1, 3, 10, 40, 200, 900, 4000][Math.floor(part() * 7)] ?? 1;
    const pace = Math.ceil(to / 150);
    const more = Math.floor(part() * (part() < 0.4 ? 3 : 60));
    const bought = new Set([0, ...Array.from({ length: more }, () => Math.floor((part() * to) / pace) * pace)]);
    const [swing, drift] = [0.02 + part() * 0.4, (part() - 0.5) * 0.1];
    let [price, units, paid] = [1, 0, 0];
    const steps: { day: number; against: number }[] = [];
    const points = Array.from({ length: Math.ceil(to / pace) + 1 }, (_, at) => {
      const day = Math.min(to, at * pace);
      price *= Math.exp((part() - 0.5) * swing + drift);
      if (bought.has(day)) {
        const kept = units > 0 && part() < 0.12 ? part() : 1;
        const amount = kept < 1 ? 0 : 10 ** (part() * 2);
        [units, paid] = [units * kept + amount / price, paid * kept + amount];
        steps.push({ day, against: paid });
      }
      return { day, value: units * price };
    });
    const most = Math.max(...points.map(({ value }) => value), ...steps.map(({ against }) => against));
    const unit = 10 ** Math.floor(Math.log10(most));
    const top = ([1, 2, 4, 6, 8].find((times) => times * unit >= most) ?? 10) * unit;
    return { from: 0, to, top, points, bands: [{ years: 3, values: points.map(({ value }) => value) }], steps };
  });
}
const highestOf = ({ points }: WorthShape) =>
  points.reduce((most, { value }, at) => (value > (points[most]?.value ?? 0) ? at : most), 0);
const halves = ({ top }: WorthShape, ...said: readonly string[]) =>
  said.map((text, at) => ({ at: (top * (at + 1)) / 2, text }));

describe('the name of the line', () => {
  // The page's side is 1.25rem, and it may be told in px.
  const frames = [
    ...[320, 390, 1280].flatMap((width) =>
      [1, 1.5, 2].flatMap((text) => [20, 20 * text].map((side) => frameOf(width, 206 * text, text, { side }))),
    ),
    ...[320, 390, 1280].map((width) => frameOf(width, 206, 1, { measured: false })),
  ];

  it('stands in every record, on every page', () => {
    const without = randomRecords(60).flatMap((shape, index) =>
      frames
        .filter((frame) => {
          const words = wordsOf(highestOf(shape), { lines: halves(shape, '€5,000', '€10,000') });
          return place(shape, words, frame).name === null;
        })
        .map(({ width, text, side }) => `record ${index}, ${width} px, text ${text}, side ${side}`),
    );
    expect(without).toEqual([]);
  });

  it('stands for one purchase, whatever it is worth', () => {
    const parts = [0.15, 0.4, 0.55, 0.7, 0.85, 1];
    const without = parts.flatMap((paid) =>
      parts.flatMap((first) =>
        parts.flatMap((last) =>
          [0, 1, 2, 3, 4].flatMap((peak) => {
            const value = evenly(first, last).map(([day, amount], at): [number, number] => [
              day,
              Math.min(1, amount + (at === peak ? 0.05 : 0)),
            ]);
            const shape = shapeOf(value, [[0, paid]]);
            const words = wordsOf(highestOf(shape), { lines: halves(shape, '€5,000', '€10,000') });
            return [20, 40]
              .filter((side) => place(shape, words, frameOf(320, 412, 2, { side })).name === null)
              .map((side) => `${paid} paid, worth ${first} to ${last}, ${peak}, side ${side}`);
          }),
        ),
      ),
    );
    expect(without).toEqual([]);
  });
});

type Box = { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };

describe('any record', () => {
  /** The letters of a text: up to 0.72 of its size over the baseline and 0.22 under it. */
  const letters = (x: number, y: number, width: number, size: number): Box => ({
    left: x,
    right: x + width,
    top: y - 0.72 * size,
    bottom: y + 0.22 * size,
  });
  const touch = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

  it('has no two words over each other, none beyond the page and none on the line', () => {
    let named = 0;
    for (const [index, { shape, box }] of randomWorths(250, 3).entries()) {
      const text = 1 + (index % 3) / 2;
      const frame = frameOf(box.end, 160 * text + (index % 100), text, { measured: index % 4 !== 0 });
      const layout = layoutOf(shape, frame);
      const highest = shape.points.reduce((most, { value }, at) => {
        return value > (shape.points[most]?.value ?? 0) ? at : most;
      }, 0);
      const words = wordsOf(highest, { lines: LINES.map((line) => ({ ...line, at: line.at * shape.top })) });
      const { note, euros, name } = placeWords(shape, layout, words, frame);
      const nameWidth = half(words.name, frame.size.name);
      const said = [
        ...(note ? [letters(note.x, note.y, half('Highest, 6 Oct 2025', frame.size.note), frame.size.note)] : []),
        ...euros.map(({ x, y, width }) => letters(x, y, width, frame.size.small)),
        ...(name ? [letters(name.x, name.y, nameWidth, frame.size.name)] : []),
      ];
      const steps = shape.steps.map(({ day, against }, at): Box => {
        const [y, before] = [layout.y(against), layout.y(shape.steps[at - 1]?.against ?? against)];
        const right = layout.x(shape.steps[at + 1]?.day ?? shape.to);
        // A step and the riser to it.
        return { left: layout.x(day), right, top: Math.min(y, before), bottom: Math.max(y, before) };
      });
      const line = steps.flatMap((step, at): Box[] => {
        const y = layout.y(shape.steps[at]?.against ?? 0);
        return [
          { ...step, top: y, bottom: y + 0.01 },
          { ...step, right: step.left + 0.01 },
        ];
      });
      for (const [at, one] of said.entries()) {
        expect(said.slice(at + 1).filter((other) => touch(one, other))).toEqual([]);
        expect(line.filter((part) => touch(one, part))).toEqual([]);
        expect(Math.min(one.left, one.top)).toBeGreaterThan(0);
        expect(one.right).toBeLessThanOrEqual(frame.width - 4);
        expect(one.bottom).toBeLessThan(layout.y(0));
      }
      const begins = Math.max(20, layout.x(shape.steps[0]?.day ?? shape.to));
      if (frame.width - 20 - begins >= nameWidth + 4 && shape.to > shape.from) {
        named += 1;
        expect(name, `record ${index}`).not.toBeNull();
      }
    }
    expect(named).toBeGreaterThan(200);
  });
});

describe('the ground under a euro', () => {
  type Corner = readonly [x: number, y: number];
  /** The drawn areas, in the order in which they are painted. */
  const areasOf = (shape: WorthShape, frame: WorthFrame) =>
    layoutOf(shape, frame).bands.flatMap(({ years, path }) =>
      path
        .split('M')
        .slice(1)
        .map((area) => {
          const corners: Corner[] = [];
          for (const [, letter, first = '', second] of `L${area}`.matchAll(/([LVHZ])([-\d.]*)(?: ([-\d.]+))?/g)) {
            const [x, y] = corners.at(-1) ?? [0, 0];
            if (letter === 'L') corners.push([Number(first), Number(second)]);
            if (letter === 'V') corners.push([x, Number(first)]);
            if (letter === 'H') corners.push([Number(first), y]);
          }
          const across = corners.map(([x]) => x);
          return { years, corners, left: Math.min(...across), right: Math.max(...across) };
        }),
    );
  type Area = ReturnType<typeof areasOf>[number];
  /** What is painted last at a place; null for the ground. */
  const paintedAt = (areas: readonly Area[], x: number, y: number) => {
    const holds = ({ corners, left, right }: Area) =>
      x >= left &&
      x <= right &&
      corners.reduce((isIn, [ax, ay], at) => {
        const [bx, by] = corners.at(at - 1) ?? [0, 0];
        return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay) ? !isIn : isIn;
      }, false);
    return areas.findLast(holds)?.years ?? null;
  };
  /** Few days on slopes, or many near one height with one here and there that stands out; up to three bands. */
  const random = (count: number) => {
    let state = 11;
    const part = () => {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    };
    return Array.from({ length: count }, (): WorthShape => {
      const [size, swing] = part() < 0.5 ? [3 + Math.floor(part() * 8), 0.8] : [100, 0.06];
      const [span, many] = [part() < 0.5 ? 90 : 1500, 1 + Math.floor(part() * 3)];
      const days = Array.from({ length: size }, () => Math.floor(part() * span)).sort((a, b) => a - b);
      const once = [...new Set(days)];
      const bands = Array.from({ length: many }, (_, years) => {
        const begins = part() < 0.5 ? 0 : Math.floor(part() * once.length);
        const level = (0.3 + part() * 0.7) / many;
        const values = once.map((_day, at) => {
          if (at < begins) return 0;
          return level * (part() < 0.01 ? part() * 1.8 : 1 - part() * swing);
        });
        return { years: 9 - years, values };
      });
      const points = once.map((day, at) => ({
        day,
        value: bands.reduce((sum, { values }) => sum + (values[at] ?? 0), 0),
      }));
      const from = once[0] ?? 0;
      const top = Math.max(1, ...points.map(({ value }) => value));
      return { from, to: once.at(-1) ?? 0, top, points, bands, steps: [{ day: from, against: part() * top }] };
    });
  };

  it('is one and the same at every px of the figures', () => {
    const seen = { ground: 0, shade: 0 };
    for (const [index, shape] of [...random(300), ...randomWorths(80, 8).map((chart) => chart.shape)].entries()) {
      const text = 1 + (index % 3) / 2;
      const isServer = index % 5 === 0;
      const frame = frameOf(isServer ? 320 : ([320, 390, 1280][(index % 7) % 3] ?? 390), 206 * text, text, {
        measured: !isServer,
      });
      const lines = [0.25, 0.5].map((at) => ({ at: at * shape.top, text: `€${at * 20},000` }));
      const { euros } = place(shape, wordsOf(null, { lines }), frame);
      const areas = areasOf(shape, frame);
      for (const { text: said, x, y, width, years } of euros) {
        // On the server the figures are narrower on a wide page, and nearer to its edge.
        const [from, to] = isServer ? (x === 20 ? [0, x + width] : [x, frame.width]) : [x, x + width];
        const size = frame.size.small;
        const heights = [0.72, 0.5, 0.25, 0, -0.2].map((above) => y - above * size);
        const under = new Set(
          Array.from({ length: Math.floor(to - from) }, (_, at) => from + 0.5 + at).flatMap((at) =>
            heights.map((height) => paintedAt(areas, at, height)),
          ),
        );
        expect([...under], `${said} in record ${index}`).toEqual([years]);
        seen[years === null ? 'ground' : 'shade'] += 1;
      }
    }
    expect(Math.min(seen.ground, seen.shade)).toBeGreaterThan(50);
  });
});

describe('a hole', () => {
  // worth-layout.ts joins what lies up to 45 days apart, and the words must see the same picture.
  it('begins where the drawn band ends', () => {
    for (const [gap, isJoined] of [
      [45, true],
      [46, false],
    ] as const) {
      const shape: WorthShape = {
        ...shapeOf(
          [
            [0, 0.9],
            [gap, 0.9],
          ],
          [[0, 0.05]],
        ),
        to: gap,
      };
      const parts = layoutOf(shape, frameOf(390)).bands[0]?.path.match(/M/g);
      expect(parts).toHaveLength(isJoined ? 1 : 2);
      expect(place(shape, wordsOf(null)).euros.map(({ years }) => years)).toEqual([isJoined ? 3 : null, null]);
    }
  });
});
