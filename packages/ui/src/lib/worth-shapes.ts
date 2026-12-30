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

type Text = { readonly x: number; readonly wide: number };
type Placed = Shape['attrs'] & { readonly x: number | string };
type Hangs = NonNullable<PlacedWords['note']>['hangs'];

const PART: Record<Hangs, number> = { start: 0, middle: 0.5, end: 1 };
const ANCHOR: Record<Hangs, string | undefined> = {
  start: undefined,
  middle: '[text-anchor:middle]',
  end: '[text-anchor:end]',
};

/** Shapes of a frame: in px once it is measured, and until then in parts of the picture, which a page may stretch. */
function wordShapes({ width, height, side, text: t, measured, size, measure }: WorthFrame) {
  const across = (x: number) => (measured ? x : percent(x / width));
  const down = (y: number) => (measured ? y : percent(y / height));
  const joined = (...some: readonly (string | false | undefined)[]) => some.filter(Boolean).join(' ');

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

  const euro = ({ text, x, y, line, width: wide, years }: PlacedWords['euros'][number]): Shape => {
    const place = sided({ x, wide }) ?? hung({ x, wide }, 'start');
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

  /** One px wide, and today's ends where the picture ends. */
  const tickAt = (tick: number): Placed => {
    if (tick <= width - 1) return { x: across(tick) };
    return measured ? { x: width - 1 } : { x: '100%', transform: 'translate(-1)' };
  };
  const day =
    (floor: number) =>
    ({ text, tick, x }: PlacedDate): Shape[] => {
      const wide = measure.small(text, size.small);
      const by = tick < wide ? 'start' : tick > width - wide ? 'end' : 'middle';
      const place = sided({ x, wide }) ?? hung({ x, wide }, by, tick);
      return [
        {
          tag: 'rect',
          attrs: { ...tickAt(tick), y: down(floor), width: 1, height: 5 * t, class: 'fill-ink', opacity: 0.5 },
        },
        {
          tag: 'text',
          attrs: { ...place, y: down(floor + 20 * t) },
          inside: text,
        },
      ];
    };

  const name = ({ x, y, tab }: NonNullable<PlacedWords['name']>, text: string): Shape[] => {
    const wide = measure.name(text, size.name);
    const isLate = !measured && x + wide / 2 > width / 2;
    const place = hung({ x, wide }, isLate ? 'end' : 'start');
    const said: Shape = { tag: 'text', attrs: { ...place, y: down(y) }, inside: text };
    if (!tab) return [said];
    const attrs: Shape['attrs'] = {
      x: place.x,
      y: down(tab.y),
      // As wide as the name in the page's own type, before a script knows that.
      width: `${written(tab.width / size.name)}em`,
      height: down(tab.height),
      rx: 2,
      transform: `translate(${isLate ? x - tab.x : tab.x - x})`,
      class: joined('fill-background', isLate && '-translate-x-full [transform-box:fill-box]'),
    };
    return [{ tag: 'rect', attrs }, said];
  };

  const note = ({ x, y, peak, hangs }: NonNullable<PlacedWords['note']>, text: string): Shape[] => {
    const { class: anchor, ...place } = hung({ x, wide: measure.note(text, size.note) }, hangs, peak.x);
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
            anchor as string | undefined,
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
