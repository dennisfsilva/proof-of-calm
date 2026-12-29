// What a strip draws, as plain data (docs/DESIGN.md §8), so that React and a page's own script draw the same. No React
// and no DOM. Where things stand comes from strip-layout.ts and strip-years.ts.
import { ageShade } from './age-shade';
import { percent } from './chart-geometry';
import {
  type Bar,
  drawStripes,
  layStripes,
  raisedBar,
  type StripBox,
  type StripeShape,
  type StripLayout,
} from './strip-layout';
import { type Measure, yearNames } from './strip-years';

/** Attribute names as SVG writes them, so that React and a script without it draw the same. */
export type Shape = {
  readonly tag: 'rect' | 'text' | 'g';
  readonly attrs: Readonly<Record<string, string | number>>;
  readonly inside?: string | readonly Shape[];
};

export type StripFrame = {
  readonly box: StripBox;
  readonly side: number;
  /** Of the years' names, in px. */
  readonly year: number;
  /** False on the server: positions are then parts of the width. */
  readonly measured: boolean;
  readonly measure: { readonly year: Measure };
};

export type StripPicture = {
  readonly layout: StripLayout;
  readonly stripes: readonly Shape[];
  readonly years: readonly Shape[];
};

/** The token `--strip-rise` in px: the room above every strip, which a raised stripe fills. */
const RISE = 14;

/** Never less than a character's real width in either typeface. */
const roomy: Measure = (text, size) => text.length * size * 0.66;

/** The narrowest phone: names that fit there do not touch on a wider page. */
export const SERVER_FRAME: StripFrame = {
  box: { width: 320, dots: 3, yearGap: 3.5 },
  side: 20,
  year: 21,
  measured: false,
  measure: { year: roomy },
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

function yearShapes(layout: StripLayout, frame: StripFrame): Shape[] {
  const { box, side, year, measured, measure } = frame;
  const { size, names, ticks } = yearNames(layout, box, { size: year, side, measure: measure.year });
  const snap = (x: number) => (measured ? Math.round(x * box.dots) / box.dots : x);
  // The first name starts at the page's side, a token that grows with page and text. Another keeps its px beside its
  // year, or a wide page would carry it under the year before.
  const served = (x: number, from: number): Shape['attrs'] =>
    from === 0 ? { x: 0, class: 'translate-x-pad' } : { x: percent(from / box.width), dx: x - from };
  return [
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
    ...names.map(
      ({ text, x, from }): Shape => ({
        tag: 'text',
        attrs: {
          ...(measured ? { x } : served(x, from)),
          y: '1em',
          dy: 6,
          'font-size': `${size / year}em`,
        },
        inside: text,
      }),
    ),
  ];
}

export function stripPicture(stripes: readonly StripeShape[], frame: StripFrame): StripPicture {
  const layout = layStripes(stripes, frame.box);
  return { layout, stripes: stripeShapes(layout, frame), years: yearShapes(layout, frame) };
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
