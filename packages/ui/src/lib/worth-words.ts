// Where the words stand in the chart of value over time (docs/DESIGN.md §8, WorthChart): the note on the highest day, the
// euros on their lines and the name of the line of what was paid. The caller measures the text, so nothing here needs a
// canvas or a font.
import { clamp } from './chart-geometry';
import type { Measure } from './strip-years';
import type { WorthDates } from './worth-dates';
import type { WorthLayout, WorthShape } from './worth-layout';

export type WorthFrame = {
  readonly width: number;
  readonly height: number;
  /** The page's side in px. */
  readonly side: number;
  /** The page's text size over 16 px. */
  readonly text: number;
  /** False on the server: 320 px wide, and any page stretches it. */
  readonly measured: boolean;
  /** Of the letters, in px: the note's, the name's, and the euros' and days'. */
  readonly size: { readonly note: number; readonly name: number; readonly small: number };
  readonly measure: { readonly note: Measure; readonly name: Measure; readonly small: Measure };
};

export type WorthWords = {
  /** "Invested" */
  readonly name: string;
  /** "Highest, 6 Oct 2025"; `at` is its index in `points`. */
  readonly highest: { readonly at: number; readonly text: string } | null;
  /** "€5,000", without cents. The lowest first. */
  readonly lines: readonly { readonly at: number; readonly text: string }[];
  readonly dates: WorthDates;
};

type Tab = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

/** `y` is a baseline. */
export type PlacedWords = {
  readonly note: {
    readonly x: number;
    readonly y: number;
    readonly peak: { readonly x: number; readonly y: number };
  } | null;
  /** `years`: the shade under it, null on the ground. */
  readonly euros: readonly {
    readonly text: string;
    readonly x: number;
    readonly y: number;
    readonly line: number;
    readonly width: number;
    readonly years: number | null;
  }[];
  /** `tab`: a piece of the ground behind it. */
  readonly name: { readonly x: number; readonly y: number; readonly tab: Tab | null } | null;
};

type Box = { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };

const touch = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const widened = (box: Box, by: number): Box => ({ ...box, left: box.left - by, right: box.right + by });

/** From its highest to its lowest place in px, so `high` is the smaller number. */
type Span = { readonly high: number; readonly low: number };

const NOTHING: Span = { high: Number.POSITIVE_INFINITY, low: Number.NEGATIVE_INFINITY };
const join = (a: Span, b: Span): Span => ({ high: Math.min(a.high, b.high), low: Math.max(a.low, b.low) });
const reach = (span: Span, y: number) => join(span, { high: y, low: y });

/** The picture from one place to the next, 4 px on. `tops`: of each band, the oldest first; empty on the ground. */
type Column = { line: Span; edge: Span; readonly tops: readonly number[] };

const APART = 4;
const columnAt = (x: number) => Math.max(0, Math.floor(x / APART));

/** Days: beyond them worth-layout.ts leaves a hole. */
const JOINED = 45;

function readColumns(shape: WorthShape, layout: WorthLayout, width: number): readonly Column[] {
  const { points, bands, steps } = shape;
  let last = -1;
  const columns = Array.from({ length: Math.ceil(width / APART) + 1 }, (_, index): Column => {
    const x = Math.min(index * APART, width);
    while ((layout.at[last + 1]?.x ?? width + 1) <= x) last += 1;
    const [point, next] = [points[last], points[last + 1]];
    const [from, to] = [layout.at[last]?.x ?? 0, layout.at[last + 1]?.x ?? 0];
    const isOver = point !== undefined && (next ? next.day - point.day <= JOINED : from === x);
    const part = next ? (x - from) / (to - from) : 0;
    let sum = 0;
    const tops = (isOver ? bands : []).map(({ values }) => {
      const [here = 0, there = 0] = [values[last], values[last + 1]];
      // A band that begins at the next point is not there before it.
      sum += here > 0 ? here + (there - here) * part : 0;
      return layout.y(sum);
    });
    return { line: NOTHING, edge: reach(NOTHING, layout.y(sum)), tops };
  });
  // What lies between two columns: the points, and the line with its risers.
  for (const { x, y } of layout.at) {
    const column = columns[columnAt(x)];
    if (column) column.edge = reach(column.edge, y);
  }
  steps.forEach(({ day, against }, index) => {
    const end = layout.x(steps[index + 1]?.day ?? shape.to);
    for (const column of columns.slice(columnAt(layout.x(day)), columnAt(end) + 1))
      column.line = reach(column.line, layout.y(against));
  });
  return columns;
}

/** A page wider than the server's leaves more room at the right of a word that starts at its place, never less. */
function serverNote(peak: number, wide: number, width: number): number {
  if (peak < width / 3) return peak;
  return peak > (width * 2) / 3 ? peak - wide : peak - wide / 2;
}

/** A `y` is a baseline, and all px but the columns' grow with the page's text. */
export function placeWords(
  shape: WorthShape,
  layout: WorthLayout,
  words: WorthWords,
  { width, side, text: t, measured, size, measure }: WorthFrame,
): PlacedWords {
  const floor = layout.y(0);
  const columns = readColumns(shape, layout, width);
  const grid = words.lines.map(({ at }) => layout.y(at));
  const over = (from: number, to: number) => {
    let [line, edge] = [NOTHING, NOTHING];
    for (let index = columnAt(from); index <= columnAt(Math.min(to, width)); index += 1) {
      line = join(line, columns[index]?.line ?? NOTHING);
      edge = join(edge, columns[index]?.edge ?? NOTHING);
    }
    return { line, edge };
  };

  /** What stands already. */
  const taken: Box[] = [];
  const isFree = (box: Box) => !taken.some((other) => touch(box, other));

  const placeNote = (): PlacedWords['note'] => {
    const peak = words.highest && layout.at[words.highest.at];
    if (!words.highest || !peak) return null;
    const wide = measure.note(words.highest.text, size.note);
    const edge = wide > width - 2 * side ? 4 * t : side;
    const start = measured ? peak.x - wide / 2 : serverNote(peak.x, wide, width);
    const x = clamp(start, edge, Math.max(edge, width - edge - wide));
    let y = Math.max(15 * t, peak.y - 25 * t);
    const lines = [...grid.map((line) => reach(NOTHING, line)), over(x, x + wide).line];
    for (const { high, low } of lines.sort((a, b) => b.low - a.low))
      if (low > y - 14 * t && high < y + 7 * t) y = Math.max(13 * t, high - 7 * t);
    taken.push(
      { left: x, right: x + wide, top: y - 14 * t, bottom: y + 6 * t },
      { left: peak.x - 5 * t, right: peak.x + 5 * t, top: y, bottom: peak.y + 6 * t },
    );
    return { x, y, peak };
  };

  /** The years of the band at a place, null on the ground. */
  const shadeAt = (x: number, y: number) => {
    const tops = columns[Math.round(clamp(x, 0, width) / APART)]?.tops ?? [];
    return shape.bands[tops.findIndex((top) => top <= y)]?.years ?? null;
  };

  const boxOf = ({ x, line, width: wide }: PlacedWords['euros'][number]): Box => ({
    left: x,
    right: x + wide,
    top: line - 21 * t,
    bottom: line + t,
  });
  const eurosAt = (atRight: boolean, name: Box | null): PlacedWords['euros'] =>
    words.lines.flatMap(({ at, text }) => {
      const [line, wide] = [layout.y(at), measure.small(text, size.small)];
      const x = atRight ? width - side - wide : side;
      if (!isFree(widened({ left: x, right: x + wide, top: line - 18 * t, bottom: line - 2 * t }, 8 * t))) return [];
      // On a wider page the figures take a smaller part of it, and all of that part lies between the edge and here.
      const from = measured ? x - 2 * t : atRight ? x : 0;
      const to = measured ? x + wide + 2 * t : atRight ? width : x + wide;
      const paid = over(from, to).line;
      if (paid.low > line - 22 * t && paid.high < line + 2 * t) return [];
      const shades = [0, 0.25, 0.5, 0.75, 1].flatMap((part) =>
        [17, 11, 5].map((above) => shadeAt(from + part * (to - from), line - above * t)),
      );
      const [years = null] = shades;
      if (!shades.every((shade) => shade === years)) return [];
      const euro = { text, x, y: line - 6 * t, line, width: wide, years };
      return name && touch(boxOf(euro), name) ? [] : [euro];
    });

  /** On the side where more of them have room, the left on a tie. */
  const placeEuros = (name: Box | null) => {
    const [left, right] = [eurosAt(false, name), eurosAt(true, name)];
    return right.length > left.length ? right : left;
  };

  /** Its `box` is what it keeps free, and the least score is the best place. */
  type NamePlace = NonNullable<PlacedWords['name']> & { readonly box: Box; readonly score: number };
  const best = (some: readonly NamePlace[]) =>
    some.reduce<NamePlace | null>((least, next) => (least && least.score <= next.score ? least : next), null);
  const wide = measure.name(words.name, size.name);
  const begins = layout.x(shape.steps[0]?.day ?? Number.POSITIVE_INFINITY);
  const fromMiddle = (x: number, part: number) => Math.abs(x + wide / 2 - part * width) / width;
  /** Beside the `euros` that stand already. */
  const placeName = (euros: PlacedWords['euros']): NamePlace | null => {
    const blocked = euros.map(boxOf);
    const hasRoom = (box: Box) => isFree(box) && !blocked.some((other) => touch(box, other));
    const last = width - side - wide;
    const spots = Array.from(
      { length: Math.max(0, Math.floor((last - side) / APART) + 1) },
      (_, at) => side + at * APART,
    );
    if (spots.length === 0) spots.push(Math.max(4 * t, (width - wide) / 2));
    /** Beside the line on the ground, clear of the grid's lines or across one; then in a tab on the shades. */
    const tries: Record<'clear' | 'across' | 'whole' | 'anywhere', NamePlace[]> = {
      clear: [],
      across: [],
      whole: [],
      anywhere: [],
    };

    for (const x of spots.filter((spot) => spot >= begins)) {
      const { line, edge } = over(x - 6 * t, x + wide + 6 * t);
      const above = Math.min(line.high, edge.high) - 5 * t;
      const below = line.low + 23 * t;
      for (const bottom of [...(line.high - above <= 14 * t ? [above] : []), ...(edge.high >= below ? [below] : [])]) {
        const top = bottom - 18 * t;
        const box = widened({ left: x, right: x + wide, top, bottom }, 8 * t);
        if (top < 0 || bottom > floor - t || !hasRoom(box)) continue;
        const isAcross = grid.some((at) => at > top + 2 * t && at < bottom - t);
        const tab = { x: x - 5 * t, y: top + 2 * t, width: wide + 10 * t, height: 16 * t };
        tries[isAcross ? 'across' : 'clear'].push({
          score: (line.low - line.high) * 0.4 + fromMiddle(x, 0.62),
          x,
          y: bottom - 4.5 * t,
          tab: isAcross || !measured ? tab : null,
          box,
        });
      }
    }
    const beside = best(tries.clear) ?? best(tries.across);
    if (beside) return beside;

    for (const x of spots.filter((spot) => spot >= begins)) {
      const { line, edge } = over(x - 8 * t, x + wide + 8 * t);
      const falls = line.low - line.high;
      for (const isBelow of [false, true]) {
        const top = isBelow ? line.low : line.high - 21 * t;
        const box = widened({ left: x, right: x + wide, top, bottom: top + 21 * t }, 7 * t);
        if (top < 0 || box.bottom > floor || !hasRoom(box)) continue;
        const height = 20.5 * t + (isBelow ? 0 : Math.min(falls, 6 * t));
        tries[edge.low <= top - 2 * t ? 'whole' : 'anywhere'].push({
          score: falls * 3 + fromMiddle(x, 0.5) + (isBelow ? 0.6 : 0),
          x,
          y: top + (isBelow ? 15.5 : 14.5) * t,
          tab: { x: box.left, y: top + (isBelow ? 0.5 * t : 0), width: wide + 14 * t, height },
          box,
        });
      }
    }
    return best(tries.whole) ?? best(tries.anywhere);
  };

  /**
   * Where a note in large letters leaves no such place on a phone: as near to the page's edge as the note may come, and
   * away from the line, no further than it must.
   */
  const squeezeName = (): NamePlace | null => {
    const tries: NamePlace[] = [];
    const [high, beside] = [18 * t, 3 * t];
    for (let x = Math.max(4 * t, begins); x <= width - 4 * t - wide; x += APART) {
      const { line } = over(x - beside, x + wide + beside);
      // A picture of a single day has no line but at its edge.
      if (line.low < line.high) continue;
      const put = (top: number, away: number) => {
        const box = widened({ left: x, right: x + wide, top, bottom: top + high }, beside);
        const isRoom = top >= 0 && box.bottom <= floor && isFree(box);
        const tab = { x: box.left, y: top, width: wide + 2 * beside, height: high };
        if (isRoom) tries.push({ score: line.low - line.high + away, x, y: top + 13.5 * t, tab, box });
        return isRoom;
      };
      const [above, below] = [line.high - 1.5 * t - high, line.low + 1.5 * t];
      for (let away = 0; away <= above && !put(above - away, away); away += APART);
      for (let away = 0; below + away + high <= floor && !put(below + away, away); away += APART);
    }
    return best(tries);
  };

  const note = placeNote();
  let euros = placeEuros(null);
  let name = placeName(euros);
  if (!name) {
    // Nothing else says what the line is, so the euros give way to its name.
    name = placeName([]) ?? squeezeName();
    euros = placeEuros(name?.box ?? null);
  }
  return { note, euros, name: name && { x: name.x, y: name.y, tab: name.tab } };
}
