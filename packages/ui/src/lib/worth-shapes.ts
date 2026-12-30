// What the chart of value over time draws, as plain data (docs/DESIGN.md §8), so that React and a page's own script draw
// the same. No React and no DOM. Where things stand comes from worth-layout.ts.
import { ageShade } from './age-shade';
import { percent } from './chart-geometry';
import { roomy, type Shape } from './shape';
import { type PlacedDate, placeDates } from './worth-dates';
import { layWorth, type WorthBox, type WorthLayout, type WorthShape, written } from './worth-layout';
import { type PlacedWords, placeWords, type WorthFrame, type WorthWords } from './worth-words';

export type WorthPicture = {
  readonly layout: WorthLayout;
  /** Inside a stretched svg, below the line's name: grid, bands, seams, the ground around the line. */
  readonly under: readonly Shape[];
  /** The name of the line, with the ground behind it. */
  readonly name: readonly Shape[];
  /** Inside a second stretched svg, above the name: the line and the floor. */
  readonly line: readonly Shape[];
  /** The euros, none while they are hidden, and the days. */
  readonly amounts: readonly Shape[];
  readonly days: readonly Shape[];
  /** The note on the highest day, above everything. */
  readonly note: readonly Shape[];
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

type Text = { readonly text: string; readonly x: number; readonly wide: number };

/** Shapes of a frame: in px once it is measured, and until then in parts of the picture, which a page may stretch. */
function wordShapes({ width, height, side, text: t, measured, size, measure }: WorthFrame) {
  const across = (x: number) => (measured ? x : percent(x / width));
  const down = (y: number) => (measured ? y : percent(y / height));
  const joined = (...some: readonly (string | false | undefined)[]) => some.filter(Boolean).join(' ');

  /** Before the script a text hangs on the page's side, or on `at` by its start, its middle or its end. */
  const hung = ({ x, wide }: Text, at: number): Shape['attrs'] => {
    if (measured) return { x };
    if (x === side) return { x: 0, class: 'translate-x-pad' };
    if (x === width - side - wide) return { x: '100%', class: '-translate-x-pad [text-anchor:end]' };
    const part = (at - x) / wide;
    if (Math.abs(part - 0.5) < 0.001) return { x: across(at), class: '[text-anchor:middle]' };
    if (Math.abs(part - 1) < 0.001) return { x: across(at), class: '[text-anchor:end]' };
    return { x: across(at), dx: x - at };
  };

  const euro = ({ text, x, y, line, width: wide, years }: PlacedWords['euros'][number]): Shape => {
    const place = hung({ text, x, wide }, x);
    const own: Shape = {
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
      attrs: { class: years === null ? 'fill-ink-2' : `${ageShade(years).ink} *:forced-color-adjust-none` },
      inside: [...(years === null ? [] : [own]), { tag: 'text', attrs: { ...place, y: down(y) }, inside: text }],
    };
  };

  const day =
    (floor: number) =>
    ({ text, tick, x }: PlacedDate): Shape[] => [
      {
        tag: 'rect',
        attrs: { x: across(tick), y: down(floor), width: 1, height: 5 * t, class: 'fill-ink', opacity: 0.5 },
      },
      {
        tag: 'text',
        attrs: { ...hung({ text, x, wide: measure.small(text, size.small) }, tick), y: down(floor + 20 * t) },
        inside: text,
      },
    ];

  const name = ({ x, y, tab }: NonNullable<PlacedWords['name']>, text: string): Shape[] => [
    ...(tab
      ? [
          {
            tag: 'rect' as const,
            attrs: {
              x: across(x),
              y: down(tab.y),
              // As wide as the name in the page's own type, before a script knows that.
              width: `${written(tab.width / size.name)}em`,
              height: down(tab.height),
              rx: 2,
              transform: `translate(${tab.x - x})`,
              class: 'fill-background',
            },
          },
        ]
      : []),
    { tag: 'text', attrs: { x: across(x), y: down(y) }, inside: text },
  ];

  const note = ({ x, y, peak }: NonNullable<PlacedWords['note']>, text: string): Shape[] => {
    const { class: hangs, ...place } = hung({ text, x, wide: measure.note(text, size.note) }, peak.x);
    return [
      {
        tag: 'rect',
        attrs: {
          x: across(peak.x),
          y: down(y + 5 * t),
          width: 1.25 * t,
          height: down(Math.max(0, peak.y - y - 9 * t)),
          transform: `translate(${-0.625 * t})`,
        },
      },
      {
        tag: 'circle',
        attrs: { cx: across(peak.x), cy: down(peak.y), r: 3.6 * t, class: 'stroke-background stroke-[0.11rem]' },
      },
      {
        tag: 'text',
        attrs: {
          ...place,
          y: down(y),
          class: joined(
            hangs as string | undefined,
            'stroke-background stroke-[0.25rem] [paint-order:stroke] [stroke-linejoin:round]',
          ),
        },
        inside: text,
      },
    ];
  };
  return { euro, day, name, note };
}

/** While `hidden` no shape holds an amount, and everything else stands where it stood. */
export function worthPicture(shape: WorthShape, frame: WorthFrame, words: WorthWords, hidden: boolean): WorthPicture {
  const layout = layWorth(shape, worthBox(frame));
  const { note, euros, name } = placeWords(shape, layout, words, frame);
  const draw = wordShapes(frame);
  const path = (d: string, look: string, more: Shape['attrs'] = {}): Shape[] =>
    d === '' ? [] : [{ tag: 'path', attrs: { d, class: look, ...more } }];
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
    amounts: hidden ? [] : euros.map(draw.euro),
    days: placeDates(layout, words.dates, frame).flatMap(draw.day(layout.y(0))),
    note: note && words.highest ? draw.note(note, words.highest.text) : [],
  };
}
