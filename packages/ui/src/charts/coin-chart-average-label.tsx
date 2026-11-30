import { useLayoutEffect, useRef, useState } from 'react';
import { BACKDROP_STROKE, type Backdrop } from '#lib/backdrop';
import { type LabelLine, labelLines, percent } from '#lib/chart-geometry';
import { cn } from '#lib/utils';

// The coin chart's average-cost label (charts/coin-chart.tsx): SVG text in an overlay without a viewBox, placed in
// percent, so it sits on the level at the plot's right end, never stretches, and needs no style attribute
// (docs/SECURITY.md §4). A label wider than the plot (a coin priced in fractions of a cent, at 125 % text) breaks at
// its spaces into lines that each end at the plot's right edge, the last on the level where one line would sit; a
// word wider than the plot alone is squeezed to its width. A hidden copy of the label is measured on mount, when the
// plot or the label changes and when a web font loads; a label that fits stays one line, drawn as before.

type CoinChartAverageLabelProps = {
  /** The level's y as a fraction of the plot's height. */
  readonly at: number;
  readonly label: string;
  readonly on: Backdrop;
};

/** The step from one line to the next, in em. */
const LINE_STEP = 1.25;

const same = (a: readonly LabelLine[] | null, b: readonly LabelLine[]) =>
  a !== null &&
  a.length === b.length &&
  a.every((line, index) => line.text === b[index]?.text && line.squeeze === b[index]?.squeeze);

function CoinChartAverageLabel({ at, label, on }: CoinChartAverageLabelProps) {
  const overlay = useRef<SVGSVGElement>(null);
  const ruler = useRef<SVGTextElement>(null);
  const [lines, setLines] = useState<readonly LabelLine[] | null>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const svg = overlay.current;
    const text = ruler.current;
    // jsdom lays nothing out: there the label stays one line.
    if (svg === null || text === null || typeof text.getSubStringLength !== 'function') return;
    const check = () => {
      const box = svg.getBoundingClientRect().width;
      if (box <= 0) return;
      const next = labelLines(label, box, (start, end) =>
        end > start ? text.getSubStringLength(start, end - start) : 0,
      );
      setLines((previous) => (same(previous, next) ? previous : next));
      setWidth(box);
    };
    check();
    const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : null;
    sizes?.observe(svg);
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    fonts?.addEventListener('loadingdone', check);
    return () => {
      sizes?.disconnect();
      fonts?.removeEventListener('loadingdone', check);
    };
  }, [label]);

  const shown = lines ?? [{ text: label, squeeze: false }];
  const squeeze = (line: LabelLine) => (line.squeeze ? { textLength: width, lengthAdjust: 'spacingAndGlyphs' } : {});
  const textClass = cn('nums fill-ink-2 text-13', BACKDROP_STROKE[on]);
  const [only] = shown;
  return (
    <svg ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <text ref={ruler} data-slot="coin-chart-average-ruler" visibility="hidden" className="nums text-13">
        {label}
      </text>
      {shown.length === 1 && only !== undefined ? (
        <text
          data-slot="coin-chart-average-label"
          x="100%"
          y={percent(at)}
          dy="-0.5em"
          textAnchor="end"
          paintOrder="stroke"
          strokeWidth={4}
          strokeLinejoin="round"
          className={textClass}
          {...squeeze(only)}
        >
          {only.text}
        </text>
      ) : (
        <text
          data-slot="coin-chart-average-label"
          y={percent(at)}
          textAnchor="end"
          paintOrder="stroke"
          strokeWidth={4}
          strokeLinejoin="round"
          className={textClass}
        >
          {shown.map((line, index) => (
            <tspan
              // The lines are the label's words in order, so a line's place names it.
              key={index}
              x="100%"
              dy={`${index === 0 ? -(0.5 + (shown.length - 1) * LINE_STEP) : LINE_STEP}em`}
              {...squeeze(line)}
            >
              {line.text}
            </tspan>
          ))}
        </text>
      )}
    </svg>
  );
}

export { CoinChartAverageLabel };
