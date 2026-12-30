import { useLayoutEffect, useRef, useState } from 'react';
import { drawAll } from '#lib/draw-shapes';
import { watchPicture } from '#lib/picture-measure';
import { cn } from '#lib/utils';
import type { WorthShape } from '#lib/worth-layout';
import { measureWorth } from '#lib/worth-measure';
import { WORTH_SERVER_FRAME, worthPicture } from '#lib/worth-shapes';
import type { WorthWords } from '#lib/worth-words';
import { useAmountsHidden } from './amount';

// What a record is worth over time (docs/DESIGN.md §8). A server draws it 320 px wide and any page stretches it; the
// browser measures it before the first paint. Where things stand is reckoned in lib/worth-layout.ts and worth-shapes.ts.

type WorthChartProps = {
  shape: WorthShape;
  /** In the page's language, with a line of the grid for each of its euros. */
  words: WorthWords;
  /** Its height, in rem, so that it grows with the text: "h-[12.875rem]" is the drawn 206 px. */
  className?: string;
};

function WorthChart({ shape, words, className = 'h-[12.875rem]' }: WorthChartProps) {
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

  const picture = worthPicture(shape, frame, words, useAmountsHidden());
  const stretched = { viewBox: `0 0 ${frame.width} ${frame.height}`, preserveAspectRatio: 'none' };

  return (
    // The padding moves nothing here: it is the page's side, for the script to measure.
    <div ref={root} data-slot="worth-chart" className={cn('relative px-pad font-sans text-fine', className)}>
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        <svg aria-hidden="true" {...stretched}>
          {drawAll(picture.under)}
        </svg>
        {/* This group and the note's stay when they are empty: the script measures their type. */}
        <g data-slot="worth-name" className="fill-ink font-semibold text-small">
          {drawAll(picture.name)}
        </g>
        <svg aria-hidden="true" {...stretched}>
          {drawAll(picture.line)}
        </svg>
        <g data-slot="worth-amounts">{drawAll(picture.amounts)}</g>
        <g data-slot="worth-days" className="fill-ink-2">
          {drawAll(picture.days)}
        </g>
        <g data-slot="worth-note" className="fill-ink font-medium text-small">
          {drawAll(picture.note)}
        </g>
      </svg>
    </div>
  );
}

export { WorthChart, type WorthChartProps };
