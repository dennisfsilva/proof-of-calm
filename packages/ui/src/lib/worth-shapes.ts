// What the chart of value over time draws, as plain data (docs/DESIGN.md §8), so that React and a page's own script draw
// the same. No React and no DOM. Where things stand comes from worth-layout.ts.
import { ageShade } from './age-shade';
import { roomy, type Shape } from './shape';
import type { Measure } from './strip-years';
import { layWorth, type WorthBox, type WorthLayout, type WorthShape, written } from './worth-layout';

export type WorthFrame = {
  readonly width: number;
  readonly height: number;
  /** The page's side in px. */
  readonly side: number;
  /** The page's text size over 16 px. */
  readonly text: number;
  /** False on the server: 320 px wide, and any page stretches it. */
  readonly measured: boolean;
  readonly measure: { readonly note: Measure; readonly name: Measure; readonly small: Measure };
};

export type WorthPicture = {
  readonly layout: WorthLayout;
  /** Inside a stretched svg, below the line's name: grid, bands, seams, the ground around the line. */
  readonly under: readonly Shape[];
  /** Inside a second stretched svg, above the name: the line and the floor. */
  readonly line: readonly Shape[];
};

/** The narrowest phone, with the picture as high as it is drawn. */
export const WORTH_SERVER_FRAME: WorthFrame = {
  width: 320,
  height: 206,
  side: 20,
  text: 1,
  measured: false,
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

/** `lines` are the places of the grid's lines, from 0 at the floor to 1 at the axis' end. */
export function worthPicture(shape: WorthShape, frame: WorthFrame, lines: readonly number[]): WorthPicture {
  const layout = layWorth(shape, worthBox(frame));
  const path = (d: string, look: string, more: Shape['attrs'] = {}): Shape[] =>
    d === '' ? [] : [{ tag: 'path', attrs: { d, class: look, ...more } }];
  const level = (amount: number) => `M0 ${written(layout.y(amount))}H${written(frame.width)}`;
  return {
    layout,
    under: [
      ...path(lines.map((at) => level(at * shape.top)).join(''), `stroke-line ${LEVEL}`),
      ...layout.bands.flatMap((band) => path(band.path, ageShade(band.years).fill)),
      ...path(layout.seams.join(''), `stroke-background ${STROKE} stroke-1`, { opacity: 0.42 }),
      ...path(layout.steps, `stroke-background ${ROUND} stroke-[5.5px]`),
    ],
    line: [
      ...path(layout.steps, `stroke-ink ${ROUND} stroke-[2.2px]`),
      ...path(level(0), `stroke-ink ${LEVEL}`, { opacity: 0.5 }),
    ],
  };
}
