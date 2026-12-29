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
};

type Year = { readonly year: number; readonly x0: number; x1: number };

/** The years in which something has a share: the others have no place in the strip. */
function yearsOf(cells: readonly Cell[]): Year[] {
  const years: Year[] = [];
  for (const { year, share, x0, x1 } of cells) {
    if (share <= 0) continue;
    const last = years.at(-1);
    if (last?.year === year) last.x1 = x1;
    else years.push({ year, x0, x1 });
  }
  return years;
}

/**
 * A name stands under its own year. All are written one way: in full or as "’24", at `size` or smaller, whichever names
 * the most years, the earlier way on a tie. `side`: where the first name starts, the page's margin.
 */
export function yearNames(
  layout: StripLayout,
  box: StripBox,
  { size, side, measure }: { readonly size: number; readonly side: number; readonly measure: Measure },
): YearNames {
  const years = yearsOf(layout.cells);
  const small = Math.max(15.5, size * 0.78);
  const short = (year: number) => `’${String(year).slice(2)}`;

  const write = (name: (year: number) => string, at: number) => {
    const names: { year: Year; text: string; x: number }[] = [];
    let used = Number.NEGATIVE_INFINITY;
    years.forEach((year, index) => {
      const text = name(year.year);
      const width = measure(text, at);
      const last = index === years.length - 1;
      let x = index === 0 ? Math.max(year.x0, side) : year.x0;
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

  const best = [write(String, size), write(String, small), write(short, size), write(short, small)].reduce(
    (most, next) => (next.names.length > most.names.length ? next : most),
  );
  const ticks = years.map((year, index) => ({
    x: index === 0 ? 0 : year.x0 - layout.gap / 2 - 0.75,
    named: best.names.some((name) => name.year === year),
  }));
  return {
    size: best.size,
    names: best.names.map(({ text, x, year }) => ({ text, x, from: year.x0 })),
    // The first year has no gap before it, so it has a tick only in place of a name.
    ticks: ticks.filter((tick, index) => index > 0 || !tick.named),
  };
}
