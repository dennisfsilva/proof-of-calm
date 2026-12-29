import { ageShade } from '#lib/age-shade';
import { type BandAge, type Notch, ruler } from '#lib/band-geometry';
import { percent } from '#lib/chart-geometry';
import { cn } from '#lib/utils';

// The foot of a purchase's own page (docs/DESIGN.md §8): its band seen from close by, with the years written on it. It
// says nothing to a screen reader, since the age stands above it in words.

const HEIGHT = 78;
const DEPTH = { year: 22, five: 34, ten: 46 } satisfies Record<Notch['deep'], number>;

/** The numbers between the fives go where they have no room. In rem, so that they go when the text grows too. */
function between(years: number): string | undefined {
  if (years <= 6) return undefined;
  return years <= 12 ? 'hidden @min-[20rem]:inline' : 'hidden @min-[32rem]:inline';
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
