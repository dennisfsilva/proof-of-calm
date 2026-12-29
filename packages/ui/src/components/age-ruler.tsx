import { ageShade } from '#lib/age-shade';
import { type BandAge, type Notch, ruler } from '#lib/band-geometry';
import { percent } from '#lib/chart-geometry';
import { cn } from '#lib/utils';

// The foot of a purchase's own page (docs/DESIGN.md §8): its band seen from close by, with the years written on it. It
// says nothing to a screen reader, since the age stands above it in words.

const HEIGHT = 78;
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

type AgeRulerProps = { age: BandAge; className?: string };

function AgeRuler({ age, className }: AgeRulerProps) {
  const notches = ruler(age);
  const { fill, ink } = ageShade(age.years);
  return (
    <div data-slot="age-ruler" className={cn('@container', className)}>
      <svg width="100%" height={HEIGHT} shapeRendering="crispEdges" aria-hidden="true" className="overflow-visible">
        {/* The page's field has this shade already. Forced colours take a background away and leave a picture its own. */}
        <rect width="100%" height={HEIGHT} className={fill} />
        <g className="fill-background">
          {notches.map(({ year, at, deep }) => (
            <rect
              key={year}
              x={percent(at)}
              y={HEIGHT - DEPTH[deep]}
              width={3}
              height={DEPTH[deep]}
              transform="translate(-1.5)"
            />
          ))}
        </g>
        <g textAnchor="middle" className={cn('font-semibold font-serif text-small', ink)}>
          {notches.map(({ year, at, deep }) => (
            <text
              key={year}
              x={percent(at)}
              y={HEIGHT - DEPTH[deep] - 8}
              className={cn('forced-color-adjust-none', deep === 'year' && between(age.years))}
            >
              {year}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}

export { AgeRuler, type AgeRulerProps };
