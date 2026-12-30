import { useLayoutEffect, useRef, useState } from 'react';
import { drawAll } from '#lib/draw-shapes';
import { watchPicture } from '#lib/picture-measure';
import { cn } from '#lib/utils';
import type { WorthShape } from '#lib/worth-layout';
import { measureWorth } from '#lib/worth-measure';
import { WORTH_SERVER_FRAME, worthPicture } from '#lib/worth-shapes';

// What a record is worth over time (docs/DESIGN.md §8). A server draws it 320 px wide and any page stretches it; the
// browser measures it before the first paint. Where things stand is reckoned in lib/worth-layout.ts and worth-shapes.ts.

type WorthChartProps = {
  shape: WorthShape;
  /** Places of the grid's lines, 0 to 1. */
  lines: readonly number[];
  /** Its height, in rem, so that it grows with the text: "h-[12.875rem]" is the drawn 206 px. */
  className?: string;
};

function WorthChart({ shape, lines, className = 'h-[12.875rem]' }: WorthChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(WORTH_SERVER_FRAME);
  useLayoutEffect(() => {
    const chart = root.current;
    if (!chart) return;
    // Measured when told, and not in an updater: see strip.tsx.
    const measure = () => {
      const measured = measureWorth(chart);
      if (measured) setFrame(measured);
    };
    measure();
    return watchPicture(chart, measure);
  }, []);

  const { under, line } = worthPicture(shape, frame, lines);
  const stretched = { viewBox: `0 0 ${frame.width} ${frame.height}`, preserveAspectRatio: 'none' };

  return (
    // The padding moves nothing here: it is the page's side, for the script to measure.
    <div ref={root} data-slot="worth-chart" className={cn('relative px-pad font-sans', className)}>
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        <svg aria-hidden="true" {...stretched}>
          {drawAll(under)}
        </svg>
        {/* Empty: the type of the line's name and of the note, for the script to measure. */}
        <g data-slot="worth-name" className="font-semibold" />
        <g data-slot="worth-note" className="font-medium" />
        <svg aria-hidden="true" {...stretched}>
          {drawAll(line)}
        </svg>
      </svg>
    </div>
  );
}

export { WorthChart, type WorthChartProps };
