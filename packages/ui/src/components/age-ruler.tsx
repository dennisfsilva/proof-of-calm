import type { BandAge } from '#lib/band-geometry';
import { drawAll } from '#lib/draw-shapes';
import { RULER_HEIGHT, rulerShapes } from '#lib/ruler-shapes';
import { cn } from '#lib/utils';

// The foot of a purchase's own page (docs/DESIGN.md §8): its band seen from close by, with the years written on it. It
// says nothing to a screen reader, since the age stands above it in words.

type AgeRulerProps = { age: BandAge; className?: string };

function AgeRuler({ age, className }: AgeRulerProps) {
  return (
    <div data-slot="age-ruler" className={cn('@container', className)}>
      <svg
        width="100%"
        height={RULER_HEIGHT}
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="overflow-visible"
      >
        {drawAll(rulerShapes(age))}
      </svg>
    </div>
  );
}

export { AgeRuler, type AgeRulerProps };
