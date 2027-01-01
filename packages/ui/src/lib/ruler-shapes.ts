// What the ruler of a purchase's age draws, as plain data (docs/DESIGN.md §8), so that React and a page's own script
// draw the same. No React and no DOM. Where the notches stand comes from band-geometry.ts.
import { ageShade } from './age-shade';
import { type BandAge, type Notch, ruler } from './band-geometry';
import { percent } from './chart-geometry';
import type { Shape } from './shape';

/** In px, at any width and any size of the text. */
export const RULER_HEIGHT = 78;
const DEPTH = { year: 22, five: 34, ten: 46 } satisfies Record<Notch['deep'], number>;

// The numbers between the fives, from five years on: they show where a year has 25 px, and twice that when the text is
// twice as large. The day before a full year is the tightest, with a year in `1 / (years + 1)` of the width. Written
// out, since Tailwind finds a class only by its whole name.
const BETWEEN = [
  'hidden @min-[9.375rem]:inline',
  'hidden @min-[10.9375rem]:inline',
  'hidden @min-[12.5rem]:inline',
  'hidden @min-[14.0625rem]:inline',
  'hidden @min-[15.625rem]:inline',
  'hidden @min-[17.1875rem]:inline',
  'hidden @min-[18.75rem]:inline',
  'hidden @min-[20.3125rem]:inline',
  'hidden @min-[21.875rem]:inline',
  'hidden @min-[23.4375rem]:inline',
  'hidden @min-[25rem]:inline',
  'hidden @min-[26.5625rem]:inline',
  'hidden @min-[28.125rem]:inline',
  'hidden @min-[29.6875rem]:inline',
  'hidden @min-[31.25rem]:inline',
  'hidden @min-[32.8125rem]:inline',
  'hidden @min-[34.375rem]:inline',
  'hidden @min-[35.9375rem]:inline',
  'hidden @min-[37.5rem]:inline',
  'hidden @min-[39.0625rem]:inline',
] as const;

// Up to four years every number has room at any width. From 24 on the last limit is enough up to 31 years, and no
// purchase can be older before 2041, since Bitcoin began in January 2009.
function between(years: number): string | undefined {
  return years < 5 ? undefined : (BETWEEN[years - 5] ?? BETWEEN.at(-1));
}

/** What stands in the ruler's `svg`: the band, a notch in it for each full year, and the years' numbers. */
export function rulerShapes(age: BandAge): readonly Shape[] {
  const notches = ruler(age);
  const { fill, ink } = ageShade(age.years);
  const limit = between(age.years);
  return [
    // The page's field has this shade already. Forced colours take a background away and leave a picture its own.
    { tag: 'rect', attrs: { width: '100%', height: RULER_HEIGHT, class: fill } },
    {
      tag: 'g',
      attrs: { class: 'fill-background' },
      inside: notches.map(({ at, deep }) => ({
        tag: 'rect',
        attrs: {
          x: percent(at),
          y: RULER_HEIGHT - DEPTH[deep],
          width: 3,
          height: DEPTH[deep],
          transform: 'translate(-1.5)',
        },
      })),
    },
    {
      tag: 'g',
      attrs: { 'text-anchor': 'middle', class: `font-semibold font-serif text-small ${ink}` },
      inside: notches.map(({ year, at, deep }) => ({
        tag: 'text',
        attrs: {
          x: percent(at),
          y: RULER_HEIGHT - DEPTH[deep] - 8,
          class: deep === 'year' && limit ? `forced-color-adjust-none ${limit}` : 'forced-color-adjust-none',
        },
        inside: String(year),
      })),
    },
  ];
}
