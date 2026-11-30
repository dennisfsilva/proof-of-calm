import { useLayoutEffect, useRef, useState } from 'react';
import { BACKDROP_STROKE, type Backdrop } from '#lib/backdrop';
import { type LabelLine, LINE_STEP, type LineMetrics, labelLines, percent, stackGoesDown } from '#lib/chart-geometry';
import { cn } from '#lib/utils';

// The coin chart's average-cost label (charts/coin-chart.tsx): SVG text in an overlay without a viewBox, placed in
// percent, so it sits on the level at the plot's right end, never stretches, and needs no style attribute
// (docs/SECURITY.md §4). A label wider than the plot (a coin priced in fractions of a cent, at 125 % text) breaks at
// its spaces into lines that each end at the plot's right edge, stacked upward from the level, the last where one line
// would sit, or downward below the level when that leaves less of them outside the plot (a level near the top); a
// word wider than the plot alone is squeezed to its width. A hidden copy of the label is measured on mount, when the
// plot or the label changes and when a web font loads; a label that fits stays one line, drawn as before.

type CoinChartAverageLabelProps = {
  /** The level's y as a fraction of the plot's height. */
  readonly at: number;
  readonly label: string;
  readonly on: Backdrop;
};

/** The plot's size and the label's line, in pixels, as last measured. */
type Measured = LineMetrics & { readonly width: number; readonly height: number };

const same = (a: readonly LabelLine[] | null, b: readonly LabelLine[]) =>
  a !== null &&
  a.length === b.length &&
  a.every((line, index) => line.text === b[index]?.text && line.squeeze === b[index]?.squeeze);

const sameSize = (a: Measured | null, b: Measured) =>
  a !== null &&
  a.width === b.width &&
  a.height === b.height &&
  a.em === b.em &&
  a.ascent === b.ascent &&
  a.descent === b.descent;

function CoinChartAverageLabel({ at, label, on }: CoinChartAverageLabelProps) {
  const overlay = useRef<SVGSVGElement>(null);
  const ruler = useRef<SVGTextElement>(null);
  const [lines, setLines] = useState<readonly LabelLine[] | null>(null);
  const [size, setSize] = useState<Measured | null>(null);

  useLayoutEffect(() => {
    const svg = overlay.current;
    const text = ruler.current;
    // jsdom lays nothing out: there the label stays one line.
    if (svg === null || text === null || typeof text.getSubStringLength !== 'function') return;
    const check = () => {
      const { width, height } = svg.getBoundingClientRect();
      if (width <= 0) return;
      const next = labelLines(label, width, (start, end) =>
        end > start ? text.getSubStringLength(start, end - start) : 0,
      );
      // The ruler's baseline sits 1 em down, so its y, resolved by the browser, is the em in pixels, and its box spans
      // the glyph cell around that baseline.
      const em = text.y.baseVal.numberOfItems > 0 ? text.y.baseVal.getItem(0).value : 0;
      const cell = text.getBBox();
      const measured = { width, height, em, ascent: em - cell.y, descent: cell.y + cell.height - em };
      setLines((previous) => (same(previous, next) ? previous : next));
      setSize((previous) => (sameSize(previous, measured) ? previous : measured));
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
  const squeeze = (line: LabelLine) =>
    line.squeeze && size !== null ? { textLength: size.width, lengthAdjust: 'spacingAndGlyphs' } : {};
  const down = size !== null && shown.length > 1 && stackGoesDown(shown.length, at * size.height, size.height, size);
  const first = down ? LINE_STEP : -(0.5 + (shown.length - 1) * LINE_STEP);
  const textClass = cn('nums fill-ink-2 text-13', BACKDROP_STROKE[on]);
  const [only] = shown;
  return (
    <svg ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <text ref={ruler} data-slot="coin-chart-average-ruler" y="1em" visibility="hidden" className="nums text-13">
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
              dy={`${index === 0 ? first : LINE_STEP}em`}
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
