import { ageShade } from '#lib/age-shade';
import { type BandAge, band, type Notch } from '#lib/band-geometry';
import { percent } from '#lib/chart-geometry';

// How long a purchase has been held, as the `lead` of its Row (docs/DESIGN.md §8). It says nothing to a screen reader,
// since the age stands beside it in words.

const HEIGHT = 14;
const DEPTH = { year: 0.38 * HEIGHT, five: 0.7 * HEIGHT, ten: 0.7 * HEIGHT } satisfies Record<Notch['deep'], number>;
/** With an older purchase than this a year has less than 12 of a row's 84 px, and its notch is finer. */
const LONG = 7;

type AgeBandProps = {
  age: BandAge;
  /** `exactYears` of the oldest purchase in the list, whose band fills the place. */
  longest: number;
  className?: string;
};

function AgeBand({ age, longest, className }: AgeBandProps) {
  const { length, notches } = band(age, longest);
  const { fill } = ageShade(age.years);
  const cut = longest > LONG ? 1 : 1.5;
  return (
    // Whole pixels keep the notches sharp. At one dot per pixel 1.5 px would be 1 here and 2 there, so there it is 1.
    <svg
      data-slot="age-band"
      width="100%"
      height={HEIGHT}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* The least a band shows: a day beside ten years is no line at all. */}
      <rect width={2} height={HEIGHT} className={fill} />
      <rect width={percent(length)} height={HEIGHT} className={fill} />
      <g className="fill-background">
        {notches.map(({ year, at, deep }) => (
          <rect
            key={year}
            x={percent(at)}
            y={HEIGHT - DEPTH[deep]}
            width={cut}
            height={DEPTH[deep]}
            transform={`translate(${-cut})`}
            className="[@media(max-resolution:1dppx)]:w-px"
          />
        ))}
      </g>
    </svg>
  );
}

export { AgeBand, type AgeBandProps };
