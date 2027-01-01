// The years' names and ticks under the strip (docs/BRAND.md §5). The caller measures the text, so nothing here needs a
// canvas or a font.
import type { Cell, StripBox, StripLayout } from './strip-layout';

/** The drawn width of `text` at `size` px. */
export type Measure = (text: string, size: number) => number;

export type YearNames = {
  /** The size all the names are written at. */
  readonly size: number;
  /** `from`: where the name's own year starts. */
  readonly names: readonly { readonly text: string; readonly x: number; readonly from: number }[];
  readonly ticks: readonly { readonly x: number; readonly named: boolean }[];
  /** Of every year its first stripe, and where its own part of the row begins, before its tick and its name. */
  readonly starts: readonly { readonly first: number; readonly start: number }[];
};

type Year = { readonly year: number; readonly first: number; readonly x0: number; x1: number };

/** The years in which something has a share: the others have no place in the strip. */
function yearsOf(cells: readonly Cell[]): Year[] {
  const years: Year[] = [];
  for (const [first, { year, share, x0, x1 }] of cells.entries()) {
    if (share <= 0) continue;
    const last = years.at(-1);
    if (last?.year === year) last.x1 = x1;
    else years.push({ year, first, x0, x1 });
  }
  return years;
}

/** The width in px of the phone the server draws for, and how much smaller letters are where that is not to be had. */
const PHONE = 320;
const LESS = 0.8;

type Name = { readonly text: string; readonly x: number };

/** Of the names of a strip, those that keep clear of one another and of its end when they are written at `size`. */
export function keptApart<Some extends Name>(names: readonly Some[], size: number, end: number, measure: Measure) {
  let used = Number.NEGATIVE_INFINITY;
  return names.filter(({ text, x }) => {
    const right = x + measure(text, size);
    if (x < used || right > end) return false;
    used = right + size * 0.3;
    return true;
  });
}

/**
 * A name stands under its own year. All are written one way: in full or as "’24", at `size` or smaller, whichever names
 * the most years, the earlier way on a tie. `side`: where the first name starts, the page's margin. `text`: the page's
 * text size over 16 px.
 */
export function yearNames(
  layout: StripLayout,
  box: StripBox,
  {
    size,
    side,
    text: scale,
    measure,
  }: { readonly size: number; readonly side: number; readonly text: number; readonly measure: Measure },
): YearNames {
  const years = yearsOf(layout.cells);
  const small = Math.max(15.5, size * 0.78);
  const short = (year: number) => `’${String(year).slice(2)}`;

  const write = (name: (year: number) => string, at: number, start = side) => {
    const names: { year: Year; text: string; x: number }[] = [];
    let used = Number.NEGATIVE_INFINITY;
    years.forEach((year, index) => {
      const text = name(year.year);
      const width = measure(text, at);
      const last = index === years.length - 1;
      let x = index === 0 ? Math.max(year.x0, start) : year.x0;
      // The last name has the edge after it: a little too wide, it starts before its tick, never on another name.
      if (last && index > 0) x = Math.min(x, Math.max(box.width - 5 - width, x - at / 2, used + at * 0.3));
      // 4.9, so that a name set to end 5 px before the edge is not refused by a rounding error.
      const end = last ? box.width - 4.9 : year.x1 + layout.gap - at * 0.3;
      if (x + width > end) return;
      names.push({ year, text, x });
      used = x + width;
    });
    return { size: at, names };
  };

  /** The years that have room in the usual size, and of them those that the larger letters leave. */
  const thin = (name: (year: number) => string, at: number) => {
    const { names } = write(name, at / scale, side / scale);
    const moved = names.map((one) => (one.year === years[0] ? { ...one, x: Math.max(one.x, side) } : one));
    return { size: at, names: keptApart(moved, at, box.width, measure) };
  };

  // Text too large for the strip takes names from it that the server's drawing had: there is less room for a letter than
  // on the phone that one is drawn for. So they may be a little smaller, or reach over a year that has none.
  const isTight = box.width < PHONE * scale;
  const sizes = [size, small, ...(isTight ? [size * LESS, small * LESS] : [])];
  const ways = [write, ...(isTight ? [thin] : [])].flatMap((way) =>
    [String, short].flatMap((name) => sizes.map((at) => way(name, at))),
  );
  const best = ways.reduce((most, next) => (next.names.length > most.names.length ? next : most));
  let used = 0;
  const row = years.map((year, index) => {
    const name = best.names.find((one) => one.year === year);
    const x = index && year.x0 - layout.gap / 2 - 0.75;
    // The last name may start before its tick, and a name may reach over a year that has none.
    const start = Math.max(used, Math.min(Math.round(x * box.dots) / box.dots, name?.x ?? x));
    if (name) used = name.x + measure(name.text, best.size);
    return { x, named: name !== undefined, first: year.first, start };
  });
  return {
    size: best.size,
    names: best.names.map(({ text, x, year }) => ({ text, x, from: year.x0 })),
    // The first year has no gap before it, so it has a tick only in place of a name.
    ticks: row.filter((tick, index) => index > 0 || !tick.named),
    starts: row,
  };
}
