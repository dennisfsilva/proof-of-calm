// Small geometry helpers for the chart components. The core computes every position (docs/DOMAIN.md
// §3.14); these only place what it computed: keep a mark inside the plot, find the point under the
// pointer, write a fraction as an SVG percentage, break a label into lines that fit the plot and stack them inside it. Pixels are not amounts, so numbers are right here.

/** `value` kept within `low` and `high`. */
export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/**
 * The index of the value nearest to `target` in `values`, which ascend (the x of a series' points);
 * a tie goes to the earlier point. -1 when there are no values.
 */
export function nearestIndex(values: readonly number[], target: number): number {
  let low = 0;
  let high = values.length - 1;
  if (high < 0) return -1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((values[middle] ?? 0) < target) low = middle + 1;
    else high = middle;
  }
  const before = values[low - 1];
  const at = values[low] ?? 0;
  return before !== undefined && target - before <= at - target ? low - 1 : low;
}

/** A fraction of a box (0 to 1) as an SVG length in percent, at two decimals ("42.5%"). */
export function percent(fraction: number): string {
  return `${Math.round(fraction * 10000) / 100}%`;
}

/** One line of a label broken to fit a box; `squeeze` when the line alone is still wider than the box. */
export type LabelLine = { readonly text: string; readonly squeeze: boolean };

/** Below half a pixel, a label that overhangs its box is taken to fit: sub-pixel measuring moves nothing. */
const SLACK = 0.5;

/**
 * `text` in lines no wider than `width`: one line, as written, when it fits; otherwise broken at its spaces (U+0020
 * only, so a no-break space inside an amount holds), each line filled with as many words as fit before the next
 * starts. A word wider than the box alone keeps a line of its own, marked to be squeezed. `measure` gives the drawn
 * width of the substring from `start` to `end` (exclusive), in the units of `width`.
 */
export function labelLines(text: string, width: number, measure: (start: number, end: number) => number): LabelLine[] {
  const fits = (start: number, end: number) => measure(start, end) <= width + SLACK;
  if (fits(0, text.length)) return [{ text, squeeze: false }];
  const words = [...text.matchAll(/[^ ]+/g)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
  const lines: { start: number; end: number }[] = [];
  for (const word of words) {
    const line = lines.at(-1);
    if (line !== undefined && fits(line.start, word.end)) line.end = word.end;
    else lines.push({ ...word });
  }
  return lines.map(({ start, end }) => ({ text: text.slice(start, end), squeeze: !fits(start, end) }));
}

/** The step from one line of a label to the next, in em. */
export const LINE_STEP = 1.25;

/** A label's drawn line, in pixels: its em and the glyph cell above and below the baseline. */
export type LineMetrics = { readonly em: number; readonly ascent: number; readonly descent: number };

/**
 * Whether a label of `count` lines, on a level `level` pixels below the top of a plot `height` pixels tall, stacks
 * downward from the level instead of upward. Upward the last line's baseline sits 0.5 em above the level and the
 * stack rises (count - 1) steps from it; downward the first baseline sits one step below the level and the stack
 * falls from it. The stack goes the way that leaves less of it outside the plot, upward when both fit.
 */
export function stackGoesDown(count: number, level: number, height: number, line: LineMetrics): boolean {
  const top = level - (0.5 + (count - 1) * LINE_STEP) * line.em - line.ascent;
  const bottom = level + count * LINE_STEP * line.em + line.descent;
  const above = Math.max(0, -top - SLACK);
  const below = Math.max(0, bottom - height - SLACK);
  return below < above;
}
