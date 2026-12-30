// The days named under the chart of value over time (docs/UX.md §7). The caller measures the text, so nothing here needs
// a canvas or a font.
import { clamp } from './chart-geometry';
import type { Measure } from './strip-years';
import type { WorthLayout } from './worth-layout';

/** As the core's `worthDrawing` gives them, with the caller's words. */
export type WorthDates = {
  /** "2024", "Jan 2026", "Apr", "8 Dec". A step of n names those whose `place` n divides. */
  readonly all: readonly { readonly day: number; readonly place: number; readonly text: string }[];
  /** The smallest first. */
  readonly steps: readonly number[];
  /** "Dec 2022": where the record begins. Only for the range All. */
  readonly start?: string;
};

type Room = {
  readonly width: number;
  /** The page's side. */
  readonly side: number;
  /** The page's text size over 16 px. */
  readonly text: number;
  readonly size: { readonly small: number };
  readonly measure: { readonly small: Measure };
};

export type PlacedDate = { readonly text: string; readonly tick: number; readonly x: number };

/** Every name has at least so many px of the picture, and at least so many beside it. */
const EACH = 82;
const FREE = 12;

/** The names of the smallest step that has room for all of its own. */
export function placeDates(
  layout: WorthLayout,
  { all, steps, start }: WorthDates,
  { width, side, text: scale, size, measure }: Room,
): readonly PlacedDate[] {
  const wide = (name: string) => measure.small(name, size.small);
  const most = Math.max(3, Math.floor(width / (EACH * scale)));
  /** Where the next name may start. */
  const after = ({ text, x }: PlacedDate) => x + wide(text) + FREE * scale;

  const put = ({ text, day }: WorthDates['all'][number]): PlacedDate => {
    const [tick, own] = [layout.x(day), wide(text)];
    return { text, tick, x: clamp(tick - own / 2, side, Math.max(side, width - side - own)) };
  };
  const named = steps
    .map((step) => all.filter(({ place }) => place % step === 0))
    .filter((some) => some.length > 0 && some.length <= most)
    .map((some) => some.map(put))
    .find((some) => some.slice(1).every((next, before) => next.x >= after(some[before] ?? next)));

  const [first, ...rest] = named ?? [];
  if (start === undefined) return named ?? [];
  const beginning = { text: start, tick: 0, x: side };
  if (first === undefined) return [beginning];
  return first.x >= after(beginning) ? [beginning, first, ...rest] : [first, ...rest];
}
