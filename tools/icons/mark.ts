// The mark of docs/BRAND.md §4: four stripes in a rounded square, dark and wide at the left, light and
// narrow at the right. Drawn as pixels, in the measures each icon file takes and the colours of the tokens.

export type Rgba = readonly [number, number, number, number];

/** Each stripe is [x, width], the oldest first; `box` is the side of the square they are measured on. */
export type Mark = {
  readonly box: number;
  readonly corner: number;
  readonly stripes: readonly (readonly [x: number, width: number])[];
};

// The measures are copied from MARK_ICONS in docs/design-reference/js/brand.js, under the same names.
export const MARKS: Record<'plain' | 'mono' | 'maskable' | 'apple', Mark> = {
  /** The mark in colour. */
  plain: {
    box: 32,
    corner: 7.4,
    stripes: [
      [0, 10.4],
      [11.6, 7.4],
      [20.2, 5.6],
      [27, 5],
    ],
  },
  /** One ink. The ground between the stripes is wider, because it does alone what the shades do in colour. */
  mono: {
    box: 32,
    corner: 7.4,
    stripes: [
      [0, 12],
      [14, 6],
      [22, 4],
      [28, 4],
    ],
  },
  /** No corners of its own: a phone may cut any shape, and all four stripes stand inside the central 80 %. */
  maskable: {
    box: 512,
    corner: 0,
    stripes: [
      [0, 177],
      [194, 104],
      [315, 79],
      [411, 101],
    ],
  },
  /** The proportions of `plain` on a full square, which the phone rounds. */
  apple: {
    box: 180,
    corner: 0,
    stripes: [
      [0, 58],
      [65, 42],
      [114, 31],
      [152, 28],
    ],
  },
};

/** The share of the monochrome icon's side that `mono` takes, so that it stands whole inside the central 80 %. */
export const MONO_SHARE = 0.52;

/** Which stripe stands at (x, y) in the mark's box; 'gap' between two; null outside its corners. */
export function partAt({ box, corner, stripes }: Mark, x: number, y: number): 0 | 1 | 2 | 3 | 'gap' | null {
  if (x < 0 || y < 0 || x > box || y > box) return null;
  // How far the point lies into a corner's square, on each axis; past the corner's radius it is outside.
  const dx = Math.max(corner - x, x - (box - corner), 0);
  const dy = Math.max(corner - y, y - (box - corner), 0);
  if (dx ** 2 + dy ** 2 > corner ** 2) return null;
  const index = stripes.findIndex(([from, width]) => x >= from && x <= from + width);
  return index === -1 ? 'gap' : (index as 0 | 1 | 2 | 3);
}

/** A canvas wider than it is tall, such as the link picture's 1200 × 630, centres the mark's square. */
export type Canvas = number | { readonly width: number; readonly height: number };

type Paint = {
  readonly stripes: readonly [Rgba, Rgba, Rgba, Rgba];
  /** Between the stripes; null leaves it clear. */
  readonly gap: Rgba | null;
  /** Around the mark; null leaves it clear. */
  readonly ground: Rgba | null;
  /** The mark's side as a share of the canvas's shorter side; 1 when left out. */
  readonly share?: number;
};

const CLEAR: Rgba = [0, 0, 0, 0];
/** Samples per pixel and axis: with ten, the edges of `plain` at 16, 32 and 48 px blend by their exact share. */
const SAMPLES = 10;

/** The mean of the samples' colours, weighted by their alpha. */
function blend(samples: readonly Rgba[]): Rgba {
  const alpha = samples.reduce((sum, colour) => sum + colour[3], 0);
  if (alpha === 0) return CLEAR;
  const channel = (index: 0 | 1 | 2) =>
    Math.round(samples.reduce((sum, colour) => sum + colour[index] * colour[3], 0) / alpha);
  return [channel(0), channel(1), channel(2), Math.round(alpha / samples.length)];
}

/** The mark in the middle of the canvas, as RGBA pixels with straight alpha. */
export function renderMark(canvas: Canvas, mark: Mark, paint: Paint): Uint8Array {
  const { width, height } = typeof canvas === 'number' ? { width: canvas, height: canvas } : canvas;
  const side = Math.min(width, height) * (paint.share ?? 1);
  // From a pixel's edge to the mark's box, across and down.
  const toX = (px: number) => ((px - (width - side) / 2) / side) * mark.box;
  const toY = (py: number) => ((py - (height - side) / 2) / side) * mark.box;
  const colourAt = (px: number, py: number): Rgba => {
    const part = partAt(mark, toX(px), toY(py));
    return (part === null ? paint.ground : part === 'gap' ? paint.gap : paint.stripes[part]) ?? CLEAR;
  };
  const pixel = (px: number, py: number): Rgba => {
    if (toX(px + 1) <= 0 || toX(px) >= mark.box || toY(py + 1) <= 0 || toY(py) >= mark.box)
      return paint.ground ?? CLEAR;
    // A stripe is convex: a pixel whose four corners lie in the same one lies in it whole.
    const corners = [0, 1].flatMap((x) => [0, 1].map((y) => partAt(mark, toX(px + x), toY(py + y))));
    const [first] = corners;
    if (typeof first === 'number' && corners.every((part) => part === first)) return paint.stripes[first];
    const offsets = Array.from({ length: SAMPLES }, (_, index) => (index + 0.5) / SAMPLES);
    return blend(offsets.flatMap((y) => offsets.map((x) => colourAt(px + x, py + y))));
  };
  const pixels = new Uint8Array(width * height * 4);
  for (let py = 0; py < height; py += 1)
    for (let px = 0; px < width; px += 1) pixels.set(pixel(px, py), (py * width + px) * 4);
  return pixels;
}

type MarkColours = readonly [string, string, string, string];

/** The four colours of the mark by day and by night, read from the tokens. It throws when one is missing. */
export function markColours(css: string): { day: MarkColours; night: MarkColours } {
  const rules = css.replaceAll(/\/\*[\s\S]*?\*\//g, '');
  const read = (selector: RegExp, when: string): MarkColours => {
    const block = selector.exec(rules)?.[1] ?? '';
    const colour = (stripe: number) => {
      const value = new RegExp(`--mark-${stripe}:\\s*([^;]+);`).exec(block)?.[1];
      if (value === undefined) throw new Error(`the tokens hold no --mark-${stripe} by ${when}`);
      return value.trim();
    };
    return [colour(1), colour(2), colour(3), colour(4)];
  };
  return {
    day: read(/:root\s*\{([^}]*)\}/, 'day'),
    night: read(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/, 'night'),
  };
}
