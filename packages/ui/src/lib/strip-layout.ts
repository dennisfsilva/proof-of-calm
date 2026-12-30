// The strip's geometry (docs/BRAND.md §5): where each stripe, gap and seam stands, what lies under a finger and where a
// key leads. No React and no DOM, so the app, the server and the public site's script all draw the same strip.
import { clamp } from './chart-geometry';

/** A purchase still held: its calendar year, its age in full years, and its part of what was paid, 0 without a cost. */
export type StripeShape = {
  readonly id: string;
  readonly year: number;
  readonly years: number;
  readonly share: number;
};

/** `dots`: device pixels per CSS pixel, a whole number from 1 to 3. `yearGap`: 3.5 on a phone, 5 from 900 px. */
export type StripBox = { readonly width: number; readonly dots: number; readonly yearGap: number };

/** `x0` and `x1` stand on device pixels. `width` is the stripe's own before that, so equal stripes get equal seams. */
export type Cell = StripeShape & {
  readonly x0: number;
  readonly x1: number;
  readonly width: number;
};

export type StripLayout = { readonly cells: readonly Cell[]; readonly gap: number };

/** Oldest first. A year in which nothing has a share gets no gap: its stripes stand between the years around it. */
export function layStripes(stripes: readonly StripeShape[], box: StripBox): StripLayout {
  const shown = new Set(stripes.filter(({ share }) => share > 0).map(({ year }) => year));
  const turns = Math.max(0, shown.size - 1);
  const gap = turns === 0 ? 0 : clamp((box.width * 0.12) / turns, 1, box.yearGap);
  const room = Math.max(0, box.width - gap * turns);
  const sum = stripes.reduce((total, stripe) => total + stripe.share, 0);
  // A width between two device pixels, or one too small for its gaps, still holds every stripe.
  const end = Math.floor(box.width * box.dots);
  const edge = (x: number) => Math.min(Math.round(x * box.dots), end) / box.dots;
  let x = 0;
  let current: number | undefined;
  const cells = stripes.map(({ id, year, years, share }) => {
    if (shown.has(year) && year !== current) {
      if (current !== undefined) x += gap;
      current = year;
    }
    const width = sum === 0 ? 0 : (share / sum) * room;
    const x0 = edge(x);
    x += width;
    return { id, year, years, share, x0, x1: edge(x), width };
  });
  return { cells, gap };
}

export type Bar = { readonly x: number; readonly width: number };

export type StripDrawing = {
  /** Neighbours of one year and one shade, as one block. */
  readonly runs: readonly (Bar & { readonly years: number })[];
  /** Seams in the ground's colour. */
  readonly solid: readonly Bar[];
  /** The same at 0.6. */
  readonly soft: readonly Bar[];
  /** At 0.17: thin seams, and where none fits every second stripe as a whole, but for the place of a thin seam in it. */
  readonly faint: readonly Bar[];
};

/** A stripe that cost nothing, or too little for one device pixel, is not drawn and is nobody's neighbour. */
const isDrawn = (cell: Cell) => cell.x1 > cell.x0;

/** From this width in px a stripe is wide, and keeps an edge beside a thin one. */
const WIDE = 5;

/** The seams of stripes from `from` px wide. */
const SEAMS = [
  { from: 16, width: 2, kind: 'solid' },
  { from: WIDE, width: 1.3, kind: 'solid' },
  { from: 2.6, width: 0.7, kind: 'soft' },
] as const;

/** What parts two stripes of one year; undefined where they are thinner than a line can be. */
function seamBetween(left: Cell, right: Cell, dots: number) {
  const thin = Math.min(left.width, right.width);
  const seam = SEAMS.find(({ from }) => thin >= from);
  if (seam !== undefined) return { kind: seam.kind, width: Math.max(1, Math.round(seam.width * dots)) / dots };
  if (Math.max(left.width, right.width) >= WIDE) return { kind: 'soft', width: 1 / dots } as const;
  return thin * dots >= 3 ? ({ kind: 'faint', width: 1 / dots } as const) : undefined;
}

/** Every second one of stripes with no line between them: the half that takes less of the width, or the later one. */
function faintHalf(chain: readonly Cell[], dots: number): readonly Cell[] {
  const half = (from: 0 | 1) => chain.filter((_, index) => index % 2 === from);
  // In whole device pixels: thirds of a pixel do not add up to equal halves.
  const size = (from: 0 | 1) => half(from).reduce((sum, { x0, x1 }) => sum + Math.round((x1 - x0) * dots), 0);
  return half(size(0) < size(1) ? 0 : 1);
}

export function drawStripes(layout: StripLayout, dots: number): StripDrawing {
  const runs: { x: number; width: number; years: number }[] = [];
  const seams = { solid: [] as Bar[], soft: [] as Bar[], faint: [] as Bar[] };
  /** The width of the faint line at the end of a stripe. */
  const lines = new Map<Cell, number>();
  const chains: Cell[][] = [];
  const drawn = layout.cells.filter(isDrawn);
  let before: Cell | undefined;
  for (const cell of drawn) {
    const run = runs.at(-1);
    const sameYear = before?.year === cell.year;
    if (run !== undefined && sameYear && run.years === cell.years) run.width = cell.x1 - run.x;
    else runs.push({ x: cell.x0, width: cell.x1 - cell.x0, years: cell.years });
    const seam = before !== undefined && sameYear ? seamBetween(before, cell, dots) : undefined;
    if (before !== undefined && seam?.kind === 'faint') lines.set(before, seam.width);
    else if (before !== undefined && seam !== undefined) {
      // From the left stripe, but never from a thin one beside a wide one: the line could cover it.
      const x = seam.kind === 'soft' && cell.width >= WIDE ? cell.x0 : before.x1 - seam.width;
      seams[seam.kind].push({ x, width: seam.width });
    }
    if (sameYear && seam === undefined) chains.at(-1)?.push(cell);
    else chains.push([cell]);
    before = cell;
  }
  const whole = new Set(chains.flatMap((chain) => faintHalf(chain, dots)));
  for (const cell of drawn) {
    const line = lines.get(cell) ?? 0;
    // A faint line cannot be seen on a faint stripe: there its place stays plain, and is the mark.
    if (whole.has(cell)) seams.faint.push({ x: cell.x0, width: cell.x1 - line - cell.x0 });
    else if (line > 0) seams.faint.push({ x: cell.x1 - line, width: line });
  }
  return { runs, ...seams };
}

/** The least width of a raised stripe, in px. */
const RAISED = 5;

/** The raised stripe: at least 5 px wide, inside the strip, with 2 px of ground at each side when it was thinner. */
export function raisedBar(layout: StripLayout, index: number, box: StripBox): Bar & { readonly edge: 0 | 2 } {
  const cell = layout.cells[index];
  if (cell === undefined) throw new RangeError(`No stripe ${index} in a strip of ${layout.cells.length}`);
  const next = layout.cells.slice(index + 1).find(isDrawn);
  const seam = next?.year === cell.year ? seamBetween(cell, next, box.dots) : undefined;
  const cut = seam?.kind === 'solid' ? seam.width : 0;
  // In whole device pixels, so a stripe of 5 px at 3 dots is not a hair under 5.
  const own = Math.max(1, Math.round((cell.x1 - cell.x0 - cut) * box.dots)) / box.dots;
  const width = Math.max(own, RAISED);
  return { x: clamp(cell.x0 - (width - own) / 2, 0, box.width - width), width, edge: own < RAISED ? 2 : 0 };
}

/**
 * The stripe under `x`; the first left of all, the last right of all; -1 in an empty strip. One without a share is
 * never found, unless there is no other. Where the year changes, half the gap belongs to each side.
 */
export function stripeAt(layout: StripLayout, x: number): number {
  let found = layout.cells.length === 0 ? -1 : 0;
  let before: Cell | undefined;
  layout.cells.forEach((cell, index) => {
    if (cell.share <= 0) return;
    const start = before?.year === cell.year ? cell.x0 : cell.x0 - layout.gap / 2;
    if (before === undefined || x >= start) found = index;
    before = cell;
  });
  return found;
}

const STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  PageUp: 10,
  PageDown: -10,
  Home: Number.NEGATIVE_INFINITY,
  End: Number.POSITIVE_INFINITY,
};

/**
 * Where a key leads from `from` (null: nothing chosen yet, so it comes from beyond the newest); null for a key that is
 * not the strip's.
 */
export function stripeByKey(key: string, from: number | null, count: number): number | null {
  const step = STEPS[key];
  if (step === undefined || count === 0) return null;
  return clamp((from ?? count) + step, 0, count - 1);
}
