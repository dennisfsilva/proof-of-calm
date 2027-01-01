// What a stripe says of its purchase while there are few (docs/BRAND.md §5). The caller measures the text, so nothing
// here needs a canvas or a font.
import { clamp } from './chart-geometry';
import { raisedBar, type StripBox, type StripLayout } from './strip-layout';
import type { Measure } from './strip-years';

/** As the caller writes them, a line each: the whole amount, the day, the coin. */
export type StripeWords = { readonly sum: string; readonly day: string; readonly coin: string };

export type SpokenWords = {
  /** Of the stripe. */
  readonly index: number;
  readonly words: StripeWords;
  readonly x: number;
  /** Where the stripe starts. */
  readonly from: number;
  /** The amount's size and the other two lines', in px. */
  readonly big: number;
  readonly small: number;
};

type Room = {
  /** Of a stripe, in px. */
  readonly height: number;
  /** The page's text size over 16 px. */
  readonly text: number;
  /** The page's side. */
  readonly side: number;
  readonly measure: { readonly sum: Measure; readonly under: Measure };
};

/** With more than these, no stripe speaks. */
const MOST = 9;

/** Each a part of the height, kept between two sizes in px that grow with the page's text. */
const SIZES = [
  { sum: [0.22, 20, 38], under: [0.142, 14.5, 19] },
  { sum: [0.16, 20, 28], under: [0.1, 14.5, 17] },
  { sum: [0, 20, 20], under: [0, 14.5, 14.5] },
] as const;

/** The px left free at both sides of the words, the roomiest first. */
const FREE = [
  [11, 7],
  [10, 6],
  [7, 4],
] as const;

/** The width of the bar for a hidden amount, with a little room, in parts of the amount's size. */
const BAR = 2.6;

/**
 * All stripes at the largest sizes that fit them all; else, at the least sizes, those that have room, when they are
 * more than half; else none. An amount takes the room of its bar as well, so hiding it changes nothing here.
 */
export function stripeWords(
  said: readonly (StripeWords | undefined)[],
  layout: StripLayout,
  box: StripBox,
  { height, text, side, measure }: Room,
): readonly SpokenWords[] {
  if (said.length > MOST || said.includes(undefined)) return [];

  const speakAt = (big: number, small: number): SpokenWords[] => {
    // The last line's own depth is the 0.3 beyond its two steps (`wordShapes` in strip-shapes.ts).
    if (1.3 * big + 3.06 * small > height) return [];
    return said.flatMap((words, index) => {
      if (words === undefined) return [];
      const { x, width } = raisedBar(layout, index, box);
      const need = Math.max(
        BAR * big,
        measure.sum(words.sum, big),
        measure.under(words.day, small),
        measure.under(words.coin, small),
      );
      const free = FREE.map(([left, right], at) => [at === 0 && x < 1 ? Math.max(side, left) : left, right] as const);
      const left = free.find(([before, after]) => before + need + after <= width)?.[0];
      return left === undefined ? [] : [{ index, words, x: x + left, from: x, big, small }];
    });
  };
  const size = ([part, least, most]: readonly [number, number, number]) =>
    clamp(height * part, least * text, most * text);
  const tries = SIZES.map(({ sum, under }) => speakAt(size(sum), size(under)));
  const least = tries.at(-1) ?? [];
  return tries.find((spoken) => spoken.length === said.length) ?? (least.length * 2 > said.length ? least : []);
}
