// What the chart of value over time draws, as plain data (docs/DESIGN.md §8), so that React and a page's own script draw
// the same. No React and no DOM. Where things stand comes from worth-layout.ts.
import { ageShade } from './age-shade';
import { percent } from './chart-geometry';
import { joined, roomy, type Shape, TIGHT } from './shape';
import { type PlacedDate, placeDates } from './worth-dates';
import { againstOn, layWorth, type WorthBox, type WorthLayout, type WorthShape, written } from './worth-layout';
import { type PlacedWords, placeWords, type WorthFrame, type WorthWords } from './worth-words';

export type WorthPicture = {
  readonly layout: WorthLayout;
  /** Inside a stretched svg, below the line's name: grid, bands, seams, the ground around the line. */
  readonly under: readonly Shape[];
  /** The name of the line. */
  readonly name: readonly Shape[];
  /** Inside a second stretched svg, above the name: the line and the floor. */
  readonly line: readonly Shape[];
  /** The euros, none while they are hidden, and the days. */
  readonly amounts: readonly Shape[];
  readonly days: readonly Shape[];
  /** The note on the highest day, above everything. */
  readonly note: readonly Shape[];
  /** From where to where the line of a day meets a word, by its `data-word`: the name and the euros, hidden or not. */
  readonly words: readonly { readonly word: string; readonly left: number; readonly right: number }[];
};

/** The narrowest phone, with the picture as high as it is drawn. */
export const WORTH_SERVER_FRAME: WorthFrame = {
  width: 320,
  height: 206,
  side: 20,
  text: 1,
  measured: false,
  size: { note: 15, name: 15, small: 13 },
  measure: { note: roomy(0.55), name: roomy(0.6), small: roomy(0.6) },
};

/** The room above the axis' end is the note's, the room below the floor the days'. */
export function worthBox({ width, height, text }: WorthFrame): WorthBox {
  return { end: width, height, above: 40 * text, below: 27 * text };
}

// A stroke keeps its px however far the svg around it is stretched. As a class: React refuses the attribute's own name.
const STROKE = 'fill-none [vector-effect:non-scaling-stroke]';
const LEVEL = `${STROKE} stroke-1 [shape-rendering:crispEdges]`;
const ROUND = `${STROKE} [stroke-linejoin:round]`;
/** The ground around a text that can lie on the shades. */
const HALO = 'stroke-background stroke-[0.25rem] [paint-order:stroke] [stroke-linejoin:round]';

type Text = { readonly x: number; readonly wide: number };
type Placed = Shape['attrs'] & { readonly x: number | string };
type Hangs = NonNullable<PlacedWords['note']>['hangs'];

const PART: Record<Hangs, number> = { start: 0, middle: 0.5, end: 1 };
const ANCHOR: Record<Hangs, string | undefined> = {
  start: undefined,
  middle: '[text-anchor:middle]',
  end: '[text-anchor:end]',
};

const euroWord = (index: number) => `euro-${index}`;

/** So many px between two baselines, and the texts on them stand over each other. */
const LEVEL_WITH = 18;

type Reach = { readonly from: number; readonly to: number };
/** With room for a space between them. */
const touch = (a: Reach, b: Reach) => a.from < b.to + 6 && a.to > b.from - 6;
type Said = Reach & { readonly y: number };
const meet = (a: Said, b: Said) => Math.abs(a.y - b.y) < LEVEL_WITH && touch(a, b);

/** Shapes of a frame: in px once it is measured, and until then in parts of the picture, which a page may stretch. */
function wordShapes({ width, height, side, text: t, measured, size, measure }: WorthFrame) {
  const across = (x: number) => (measured ? x : percent(x / width));
  const down = (y: number) => (measured ? y : percent(y / height));

  /**
   * Before the script a text hangs by one of its ends, or by its middle, so many px from a place of the picture. Its
   * letters may be twice as large as they are here, and they grow away from what it hangs by.
   */
  const hung = ({ x, wide }: Text, by: Hangs, at = x + PART[by] * wide): Placed => {
    if (measured) return { x };
    const away = x + PART[by] * wide - at;
    return { x: across(at), ...(away !== 0 && { dx: written(away) }), ...(ANCHOR[by] && { class: ANCHOR[by] }) };
  };
  /** At the page's side, which a page may have wider than here. */
  const sided = ({ x, wide }: Text): Placed | null => {
    if (measured) return { x };
    if (x === side) return { x: 0, class: 'translate-x-pad' };
    return x === width - side - wide ? { x: '100%', class: '-translate-x-pad [text-anchor:end]' } : null;
  };

  /** From where to where a text reaches in letters twice as large, which a page's side grows with. */
  const twice = ({ x, wide }: Text, by: Hangs, isSided = false): Reach => {
    const from = x - PART[by] * wide + (isSided ? side * (1 - 2 * PART[by]) : 0);
    return { from, to: from + 2 * wide };
  };
  const nameHangs = (x: number, wide: number): Hangs => (x + wide / 2 > width / 2 ? 'end' : 'start');

  /**
   * What an amount gives way to where larger letters would meet, before the script: the name of the line, which nothing
   * else says, and the note unless it has to give way to the name itself.
   */
  const first = ({ name, note }: PlacedWords, said: WorthWords): readonly Said[] => {
    if (measured) return [];
    const [named, noted] = [measure.name(said.name, size.name), measure.note(said.highest?.text ?? '', size.note)];
    const line = name && { y: name.y, ...twice({ x: name.x, wide: named }, nameHangs(name.x, named)) };
    const peak = note && { y: note.y, ...twice({ x: note.x, wide: noted }, note.hangs) };
    return [line, peak && line && meet(peak, line) ? null : peak].filter((one) => one !== null);
  };

  const euro = (
    { text, x, y, line, width: wide, years }: PlacedWords['euros'][number],
    index: number,
    others: readonly Said[],
  ): Shape => {
    const own = { y, ...twice({ x, wide }, x === side ? 'start' : 'end', true) };
    const isTight = others.some((other) => meet(own, other));
    const place = sided({ x, wide }) ?? hung({ x, wide }, 'start');
    const piece: Shape = {
      tag: 'rect',
      attrs: {
        ...place,
        ...(place.x === '100%' && { transform: `translate(${-wide})` }),
        y: down(line - 0.5),
        width: wide,
        height: 1,
        opacity: 0.55,
      },
    };
    return {
      tag: 'g',
      // Forced colours leave the shade, so they leave the ink that is read on it.
      attrs: {
        'data-word': euroWord(index),
        class: joined(
          years === null ? 'fill-ink-2' : `${ageShade(years).ink} *:forced-color-adjust-none`,
          isTight && TIGHT,
        ),
      },
      inside: [...(years === null ? [] : [piece]), { tag: 'text', attrs: { ...place, y: down(y) }, inside: text }],
    };
  };

  /** One px wide, and today's ends where the picture ends. */
  const tickAt = (tick: number): Placed => {
    if (tick <= width - 1) return { x: across(tick) };
    return measured ? { x: width - 1 } : { x: '100%', transform: 'translate(-1)' };
  };
  /**
   * Where a name hangs before the script: at the page's side only when its tick is the picture's end, and else by its
   * tick, or a wide page would part the two.
   */
  const dayHangs = ({ text, tick, x }: PlacedDate) => {
    const wide = measure.small(text, size.small);
    const by: Hangs = tick < wide ? 'start' : tick > width - wide ? 'end' : 'middle';
    return { own: { x, wide }, by, isSided: tick === 0 || tick > width - 1 };
  };
  const day = (date: PlacedDate, floor: number, isTight: boolean): Shape[] => {
    const { own, by, isSided } = dayHangs(date);
    const { class: anchor, ...place } = (isSided && sided(own)) || hung(own, by, date.tick);
    const look = joined(anchor as string | undefined, isTight && TIGHT);
    return [
      {
        tag: 'rect',
        attrs: { ...tickAt(date.tick), y: down(floor), width: 1, height: 5 * t, class: 'fill-ink', opacity: 0.5 },
      },
      {
        tag: 'text',
        attrs: { ...place, ...(look && { class: look }), y: down(floor + 20 * t) },
        inside: date.text,
      },
    ];
  };
  /** Before the script a name that larger letters would put on another is away: the record's beginning first. */
  const days = (dates: readonly PlacedDate[], floor: number): Shape[] => {
    const shown: (readonly [PlacedDate, Reach])[] = [];
    for (const date of dates.toSorted((a, b) => Number(a.tick === 0) - Number(b.tick === 0))) {
      const { own, by, isSided } = dayHangs(date);
      const reach = twice(own, by, isSided);
      if (measured || !shown.some(([, other]) => touch(reach, other))) shown.push([date, reach]);
    }
    return dates.flatMap((date) => day(date, floor, !shown.some(([one]) => one === date)));
  };

  const name = ({ x, y }: NonNullable<PlacedWords['name']>, text: string): Shape[] => {
    const wide = measure.name(text, size.name);
    const { class: anchor, ...place } = hung({ x, wide }, nameHangs(x, wide));
    const look = joined(anchor as string | undefined, HALO);
    return [{ tag: 'text', attrs: { ...place, y: down(y), class: look }, inside: text }];
  };

  const note = ({ x, y, peak, hangs }: NonNullable<PlacedWords['note']>, text: string, isTight: boolean): Shape[] => {
    const { class: anchor, ...place } = hung({ x, wide: measure.note(text, size.note) }, hangs, peak.day);
    // A wider page stretches the place of the day, and the few px from there into the page stay px.
    const [at, inwards] = measured ? [peak.x, 0] : [across(peak.day), peak.x - peak.day];
    return [
      {
        tag: 'rect',
        attrs: {
          x: at,
          y: down(y + 5 * t),
          width: 1.25 * t,
          height: down(Math.max(0, peak.y - y - 9 * t)),
          transform: `translate(${inwards - 0.625 * t})`,
          ...(isTight && { class: TIGHT }),
        },
      },
      {
        tag: 'circle',
        attrs: {
          cx: at,
          cy: down(peak.y),
          r: 3.6 * t,
          ...(inwards !== 0 && { transform: `translate(${inwards})` }),
          class: joined('stroke-background stroke-[0.11rem]', isTight && TIGHT),
        },
      },
      {
        tag: 'text',
        attrs: {
          ...place,
          y: down(y),
          class: joined(anchor as string | undefined, HALO, isTight && TIGHT),
        },
        inside: text,
      },
    ];
  };
  return { first, euro, days, name, note };
}

/** While `hidden` no shape holds an amount, and everything else stands where it stood. */
export function worthPicture(shape: WorthShape, frame: WorthFrame, words: WorthWords, hidden: boolean): WorthPicture {
  const layout = layWorth(shape, worthBox(frame));
  const placed = placeWords(shape, layout, words, frame);
  const { note, euros, name } = placed;
  const draw = wordShapes(frame);
  const path = (d: string, look: string, more: Shape['attrs'] = {}): Shape[] =>
    d === '' ? [] : [{ tag: 'path', attrs: { d, class: look, ...more } }];
  const first = draw.first(placed, words);
  const level = (amount: number) => `M0 ${written(layout.y(amount))}H${written(frame.width)}`;
  return {
    layout,
    under: [
      ...path(words.lines.map(({ at }) => level(at)).join(''), `stroke-line ${LEVEL}`),
      ...layout.bands.flatMap((band) => path(band.path, ageShade(band.years).fill)),
      ...path(layout.seams.join(''), `stroke-background ${STROKE} stroke-1`, { opacity: 0.42 }),
      ...path(layout.steps, `stroke-background ${ROUND} stroke-[5.5px]`),
    ],
    name: name ? draw.name(name, words.name) : [],
    line: [
      ...path(layout.steps, `stroke-ink ${ROUND} stroke-[2.2px]`),
      ...path(level(0), `stroke-ink ${LEVEL}`, { opacity: 0.5 }),
    ],
    amounts: hidden ? [] : euros.map((euro, index) => draw.euro(euro, index, first)),
    days: draw.days(placeDates(layout, words.dates, frame), layout.y(0)),
    note:
      note && words.highest
        ? draw.note(note, words.highest.text, !frame.measured && !first.some(({ y }) => y === note.y))
        : [],
    words: [
      ...(name
        ? [{ word: 'name', left: name.x, right: name.x + frame.measure.name(words.name, frame.size.name) }]
        : []),
      ...euros.map(({ x, width }, index) => ({ word: euroWord(index), left: x, right: x + width })),
    ],
  };
}

const group = (part: string, look: string, inside: readonly Shape[], word?: string): Shape => ({
  tag: 'g',
  attrs: { 'data-slot': `worth-${part}`, ...(word && { 'data-word': word }), class: look },
  inside,
});

/**
 * The picture's parts in the order they lie over one another, the same for every shape: what has nothing to show stays
 * as an empty group, since the script measures the type of two of them.
 */
export function worthParts(picture: WorthPicture, { width, height }: WorthFrame): readonly Shape[] {
  const stretched = (inside: readonly Shape[]): Shape => ({
    tag: 'svg',
    attrs: { 'aria-hidden': 'true', viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none' },
    inside,
  });
  return [
    stretched(picture.under),
    group('name', 'fill-ink font-semibold text-small', picture.name, 'name'),
    stretched(picture.line),
    { tag: 'g', attrs: { 'data-slot': 'worth-amounts' }, inside: picture.amounts },
    group('days', 'fill-ink-2', picture.days),
    group('note', 'fill-ink font-medium text-small', picture.note, 'note'),
  ];
}

type Hand = { readonly x: number; readonly value: number; readonly paid: number | null } & {
  readonly [part in 'width' | 'floor' | 'text']: number;
};

/** What has nothing to show is 0 wide, so that a script only writes numbers into the same parts. */
const drawHand = ({ x, value, paid, width, floor, text: t }: Hand): readonly Shape[] => [
  {
    tag: 'rect',
    attrs: { x, y: 0, width: Math.max(0, width - x), height: floor, class: 'fill-background', opacity: 0.62 },
  },
  {
    tag: 'rect',
    attrs: {
      x: Math.max(0, Math.min(Math.round(x - 0.625 * t), Math.floor(width - 1.25 * t))),
      y: 0,
      width: 1.25 * t,
      height: floor,
      class: 'fill-ink',
    },
  },
  {
    tag: 'circle',
    attrs: {
      cx: x,
      cy: paid ?? 0,
      r: paid === null ? 0 : 4 * t,
      class: 'fill-background stroke-ink stroke-[0.125rem]',
    },
  },
  { tag: 'circle', attrs: { cx: x, cy: value, r: 5.5 * t, class: 'fill-ink stroke-background stroke-[0.156rem]' } },
];

/** For the page's first drawing, a server's too: a script moves it from there. */
export const HAND_AT_REST = drawHand({ x: 0, value: 0, paid: null, width: 0, floor: 0, text: 0 });

/**
 * What lies over the picture while a point is read, and the words that give way to it. Only of a measured frame, since
 * it is all in px.
 */
export function handShapes({ layout, words }: WorthPicture, shape: WorthShape, index: number, frame: WorthFrame) {
  const [place, point] = [layout.at[index], shape.points[index]];
  if (!place || !point) return { shapes: HAND_AT_REST, away: [] };
  const { x, y } = place;
  const { width, text } = frame;
  const against = againstOn(shape.steps, point.day);
  const paid = against === null ? null : layout.y(against);
  return {
    shapes: drawHand({ x, value: y, paid, width, floor: layout.y(0), text }),
    away: [
      'note',
      ...words.flatMap(({ word, left, right }) => (x > left - 6 * text && x < right + 6 * text ? [word] : [])),
    ],
  };
}
