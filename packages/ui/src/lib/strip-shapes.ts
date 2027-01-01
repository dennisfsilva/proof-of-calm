// What a strip draws, as plain data (docs/DESIGN.md §8), so that React and a page's own script draw the same. No React
// and no DOM. Where things stand comes from strip-layout.ts, strip-years.ts and strip-words.ts.
import { ageShade } from './age-shade';
import { percent } from './chart-geometry';
import { joined, roomy, type Shape, TIGHT } from './shape';
import {
  type Bar,
  drawStripes,
  layStripes,
  raisedBar,
  type StripBox,
  type StripeShape,
  type StripLayout,
} from './strip-layout';
import { type SpokenWords, type StripeWords, stripeWords } from './strip-words';
import { keptApart, type Measure, type YearNames, yearNames } from './strip-years';

/** A stripe, with what it says of its purchase. Up to nine speak, and only when each has words. */
export type StripeFace = StripeShape & { readonly words?: StripeWords };

/** The widths of a year's name, of an amount in a stripe, and of the day and the coin under it. */
export type StripMeasure = { readonly year: Measure; readonly sum: Measure; readonly under: Measure };

export type StripFrame = {
  readonly box: StripBox;
  readonly side: number;
  /** Of a stripe, in px. */
  readonly height: number;
  /** The page's text size over 16 px. */
  readonly text: number;
  /** Of the years' names, in px. */
  readonly year: number;
  /** False on the server: positions are then parts of the width. */
  readonly measured: boolean;
  readonly measure: StripMeasure;
};

export type StripPicture = {
  readonly layout: StripLayout;
  readonly stripes: readonly Shape[];
  /** A group for each stripe that speaks; none when the years stand below. */
  readonly words: readonly Shape[];
  readonly years: readonly Shape[];
  /** Where each year's part of the row below begins. */
  readonly starts: YearNames['starts'];
};

/** The token `--strip-rise` in px: the room above every strip, which a raised stripe fills. */
export const RISE = 14;

/** A raised stripe and its words, up by the one attribute `data-up`, and down again at once. */
export const RISES = 'translate-y-(--strip-rise) data-up:translate-y-0 data-up:transition-transform';

/** The type of an amount in a stripe; strip-measure.ts reads it from the page. */
export const SUM = 'font-serif font-strong tracking-[-0.02em]';

/** The years' type, on the picture too, where the script reads it: a strip may have no row of years. */
export const YEARS = 'font-semibold font-serif text-(length:--strip-year)';

/** The height of the list of purchases: the picture's alone, and with the row of years below it. */
export const LIST_HEIGHTS = ['h-full', 'h-[calc(100%+1.28em+7px)]'] as const;

/**
 * The narrowest phone: names that fit there do not touch on a wider page. A year is as wide as its widest one in its own
 * type, and a little more; a short amount is the widest, with its "€".
 */
export const SERVER_FRAME: StripFrame = {
  box: { width: 320, dots: 3, yearGap: 3.5 },
  side: 20,
  height: 106,
  text: 1,
  year: 21,
  measured: false,
  measure: {
    year: (text, size) => (text.startsWith('’') ? 1.56 : 2.52) * size,
    sum: roomy(0.74),
    under: roomy(0.66),
  },
};

/** A bar that is wider on a wider page. */
function span({ x, width }: Bar, { box, measured }: StripFrame) {
  if (measured) return { x, width };
  // Both ends are rounded, so that a neighbour starts exactly where this one ends.
  const part = (at: number) => Math.round((at / box.width) * 10000) / 10000;
  return { x: percent(part(x)), width: percent(part(x + width) - part(x)) };
}

/** A bar that keeps its px on a wider page: `before` of them lie at the left of its place. */
function line({ x, width }: Bar, before: number, { box, measured }: StripFrame) {
  if (measured) return { x, width };
  return { x: percent((x + before) / box.width), width, transform: `translate(${-before})` };
}

/**
 * A text's place, `from` being its stripe's. The first text starts at the page's side, a token that grows with page and
 * text. Another keeps its px beside its stripe, or a wide page would carry it onto the one before.
 */
function textAt(
  x: number,
  from: number,
  { box, side, measured }: StripFrame,
): { readonly x: number | string; readonly dx?: number; readonly class?: string } {
  if (measured) return { x };
  if (from === 0 && x === side) return { x: 0, class: 'translate-x-pad' };
  return { x: percent(from / box.width), dx: x - from };
}

function stripeShapes(layout: StripLayout, frame: StripFrame): Shape[] {
  const { runs, solid, soft, faint } = drawStripes(layout, frame.box.dots);
  const starts = new Set(layout.cells.map(({ x0 }) => x0));
  const rect = (attrs: Shape['attrs']): Shape => ({ tag: 'rect', attrs: { ...attrs, y: RISE, height: '100%' } });
  // A seam starts or ends where two stripes meet, and stays there on a wider page.
  const seam = (bar: Bar) => rect(line(bar, starts.has(bar.x) ? 0 : bar.width, frame));
  const ground = (opacity: number, inside: Shape[]): Shape[] =>
    inside.length === 0 ? [] : [{ tag: 'g', attrs: { class: 'fill-background', opacity }, inside }];
  return [
    ...runs.map((run) => rect({ ...span(run, frame), class: ageShade(run.years).fill })),
    ...ground(1, solid.map(seam)),
    ...ground(0.6, soft.map(seam)),
    // One that starts with a stripe is that whole stripe, a little lighter.
    ...ground(
      0.17,
      faint.map((bar) => (starts.has(bar.x) ? rect(span(bar, frame)) : seam(bar))),
    ),
  ];
}

function wordShapes(
  spoken: readonly SpokenWords[],
  { cells }: StripLayout,
  frame: StripFrame,
  hidden: boolean,
): Shape[] {
  return spoken.map(({ index, words, x, from, big, small }) => {
    // By the page's side too, but never nearer to the edge than another stripe's words.
    const place =
      frame.measured || from > 0 ? textAt(x, from, frame) : { x: 0, class: 'translate-x-[max(var(--pad),11px)]' };
    const { dx: beside = 0, ...edge } = place;
    // As high as the figures were, and as wide for any amount.
    const bar: Shape = {
      tag: 'rect',
      attrs: {
        ...edge,
        y: 0.58 * big,
        width: 2.5 * big,
        height: 0.72 * big,
        rx: 1.5,
        transform: `translate(${beside})`,
      },
    };
    const amount: Shape = {
      tag: 'text',
      // Half a px to the left, where a figure looks level with the letters under it.
      attrs: {
        ...place,
        dx: (place.dx ?? 0) - 0.5,
        y: 1.3 * big,
        'font-size': big,
        class: place.class ? `${SUM} ${place.class}` : SUM,
      },
      inside: words.sum,
    };
    const under = [words.day, words.coin].map((inside, line): Shape => {
      const y = 1.3 * big + 1.34 * small * (line + 1.06);
      return { tag: 'text', attrs: { ...place, y, 'font-size': small }, inside };
    });
    return {
      tag: 'g',
      attrs: {
        'data-words': index,
        // Forced colours leave the shade, so they leave the ink that is read on it.
        class: `${ageShade(cells[index]?.years ?? 0).ink} ${RISES} *:forced-color-adjust-none`,
      },
      inside: [hidden ? bar : amount, ...under],
    };
  });
}

function yearShapes(layout: StripLayout, frame: StripFrame): Pick<StripPicture, 'years' | 'starts'> {
  const { box, side, year, text, measured, measure } = frame;
  const { size, names, ticks, starts } = yearNames(layout, box, { size: year, side, text, measure: measure.year });
  // The page's side is a token that grows with the text, as the first name does.
  const larger = names.map((name) => (name.x === side && name.from === 0 ? { ...name, x: 2 * side } : name));
  const kept = new Set(keptApart(larger, 2 * size, box.width, measure.year));
  const snap = (x: number) => (measured ? Math.round(x * box.dots) / box.dots : x);
  const years = [
    ...ticks.map(
      ({ x, named }): Shape => ({
        tag: 'rect',
        attrs: {
          ...line({ x: snap(x), width: 1.5 }, x === 0 ? 0 : 0.75, frame),
          height: named ? 7 : 5,
          opacity: named ? 1 : 0.4,
        },
      }),
    ),
    ...names.map((name, index): Shape => {
      const { class: atSide, ...place } = textAt(name.x, name.from, frame);
      const isTight = !measured && !kept.has(larger[index] ?? name);
      const look = joined(atSide, isTight && TIGHT);
      return {
        tag: 'text',
        attrs: { ...place, ...(look && { class: look }), y: '1em', dy: 6, 'font-size': `${size / year}em` },
        inside: name.text,
      };
    }),
  ];
  return { years, starts };
}

/** While `hidden`, a bar stands for each amount, and no shape holds the figure. */
export function stripPicture(stripes: readonly StripeFace[], frame: StripFrame, hidden: boolean): StripPicture {
  const layout = layStripes(stripes, frame.box);
  const said = stripes.map(({ words }) => words);
  const words = wordShapes(stripeWords(said, layout, frame.box, frame), layout, frame, hidden);
  return {
    layout,
    stripes: stripeShapes(layout, frame),
    words,
    ...(words.length > 0 ? { years: [], starts: [] } : yearShapes(layout, frame)),
  };
}

/** What stands below the picture: nothing where no year is named. */
export const yearRow = ({ years }: StripPicture): readonly Shape[] =>
  years.length === 0
    ? []
    : [
        {
          tag: 'svg',
          attrs: {
            'data-slot': 'strip-years',
            width: '100%',
            'aria-hidden': 'true',
            class: `block h-[calc(1.28em+7px)] fill-current *:tracking-[-0.015em] ${YEARS}`,
          },
          inside: years,
        },
      ];

/**
 * Where the veil lies over what was not bought yet: over the stripes from the middle of the gap before the first of
 * them, over the row of years from the first year that has none yet, so that no name is cut, and both to the end.
 * `bought` is how many had been, since a strip knows the order of its purchases and not their days; null veils nothing.
 */
export function veilBars({ layout: { cells }, starts }: StripPicture, bought: number | null, frame: StripFrame) {
  const at = bought ?? cells.length;
  const { width } = frame.box;
  // Where nothing is left to veil it has no width, at the strip's edge.
  const from = (start: number) => {
    const x = Math.min(start, width);
    return span({ x, width: width - x }, frame);
  };
  return [
    from(((cells[at - 1]?.x1 ?? 0) + (cells[at]?.x0 ?? Number.POSITIVE_INFINITY)) / 2),
    // The last name may start before the tick of a year that has no name, so the furthest to the left counts.
    from(Math.min(...starts.map(({ first, start }) => (first >= at ? start : Number.POSITIVE_INFINITY)))),
  ] as const;
}

/** The two bars of the raised stripe, the ground's and its own; null when none is raised. */
export function raisedShapes(
  { layout }: StripPicture,
  index: number | null,
  frame: StripFrame,
): readonly [Shape, Shape] | null {
  const cell = index === null ? undefined : layout.cells[index];
  if (index === null || cell === undefined) return null;
  const { x, width, edge } = raisedBar(layout, index, frame.box);
  const bar = (at: Bar, fill: string): Shape => ({
    tag: 'rect',
    attrs: { ...span(at, frame), height: '100%', class: fill },
  });
  return [
    bar({ x: x - edge, width: width + 2 * edge }, 'fill-background'),
    bar({ x, width }, ageShade(cell.years).fill),
  ];
}
