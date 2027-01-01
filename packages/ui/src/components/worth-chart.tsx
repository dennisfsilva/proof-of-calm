import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { drawAll } from '#lib/draw-shapes';
import { watchPicture } from '#lib/picture-measure';
import { readWorth } from '#lib/read-worth';
import { cn } from '#lib/utils';
import type { WorthShape } from '#lib/worth-layout';
import { measureWorth, seenIn } from '#lib/worth-measure';
import {
  HAND_AT_REST,
  handShapes,
  WORTH_SERVER_FRAME,
  type WorthPicture,
  worthParts,
  worthPicture,
} from '#lib/worth-shapes';
import type { WorthFrame, WorthWords } from '#lib/worth-words';
import { useAmountsHidden } from './amount';

// What a record is worth over time (docs/DESIGN.md §8). A server draws it 320 px wide and any page stretches it; the
// browser measures it before the first paint. Where things stand is reckoned in lib/worth-layout.ts and worth-shapes.ts.

/** For a finger, a mouse, the keys and a screen reader. */
type Reading = {
  /** What is read, for a screen reader. */
  label: string;
  /** The date of a point: a redraw finds the day that is read again by it. */
  day(index: number): string;
  /** A point in words, with no amount in them while the amounts are hidden. */
  say(index: number, hidden: boolean): string;
  /** Null at rest. */
  onShow(index: number | null): void;
};

/**
 * While a day is read `shape` and `words` stay the same objects. What says the day renders with every point, and a new
 * object would lay the whole picture out again each time.
 */
type WorthChartProps = {
  shape: WorthShape;
  /** In the page's language, with a line of the grid for each of its euros. */
  words: WorthWords;
  /** Its height, in rem, so that it grows with the text: "h-[12.875rem]" is the drawn 206 px. */
  className?: string;
  /** Without it the chart is a picture and nothing else. */
  reading?: Reading;
};

type SliderProps = {
  shape: WorthShape;
  picture: WorthPicture;
  frame: WorthFrame;
  reading: Reading;
};

/**
 * The slider and the script that reads the picture with it. A component of its own, since the script tells `reading`
 * when it ends: where the chart loses its `reading`, this one leaves with the last that it had.
 */
function Slider({ shape, picture, frame, reading }: SliderProps) {
  const input = useRef<HTMLInputElement>(null);
  const hidden = useAmountsHidden();
  const drawn = useEffectEvent(() => ({ picture, shape, frame }));
  const day = useEffectEvent((index: number) => reading.day(index));
  const say = useEffectEvent((index: number) => reading.say(index, hidden));
  const show = useEffectEvent((index: number | null) => reading.onShow(index));
  const script = useRef<ReturnType<typeof readWorth>>(null);
  useLayoutEffect(() => {
    // The chart's own ref is not set yet when this runs first.
    const chart = input.current?.closest<HTMLElement>('[data-slot="worth-chart"]');
    if (!chart) return;
    const worth = readWorth(chart, {
      layout: () => drawn().picture.layout,
      day: (index) => day(index),
      hand: (index) => handShapes(drawn().picture, drawn().shape, index, drawn().frame),
      say: (index) => say(index),
      show: (index) => show(index),
    });
    script.current = worth;
    return worth.destroy;
  }, []);
  useLayoutEffect(() => script.current?.refresh(), [picture]);

  return (
    // Hidden until a script moves it. The finger goes to the picture: a slider would jump to it on its own.
    <input
      ref={input}
      type="range"
      hidden
      aria-label={reading.label}
      className="pointer-events-none absolute inset-0 size-full opacity-0"
    />
  );
}

function WorthChart({ shape, words, className = 'h-[12.875rem]', reading }: WorthChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(WORTH_SERVER_FRAME);
  useLayoutEffect(() => {
    const chart = root.current;
    if (!chart) return;
    let seen = '';
    // Measured when told, and not in an updater: see strip.tsx.
    const measure = () => {
      const measured = measureWorth(chart);
      if (!measured) return;
      // Two observers and the typefaces all tell at the start, mostly of nothing new.
      const now = seenIn(measured, chart);
      if (now !== seen) setFrame(measured);
      seen = now;
    };
    measure();
    return watchPicture(chart, measure);
  }, []);

  const picture = worthPicture(shape, frame, words, useAmountsHidden());

  const drawing = (
    <svg aria-hidden="true" className="absolute inset-0 size-full **:data-away:invisible">
      {drawAll(worthParts(picture, frame))}
      {/* Drawn once: from then on the script moves it, and no render writes over that. */}
      {reading && (
        <g data-slot="worth-hand" className="invisible data-up:visible">
          {drawAll(HAND_AT_REST)}
        </g>
      )}
    </svg>
  );

  return (
    // The padding moves nothing here: it is the page's side, for the script to measure.
    <div ref={root} data-slot="worth-chart" className={cn('@container relative px-pad font-sans text-fine', className)}>
      {reading ? (
        // It takes every touch itself: a browser gives up the finger whose shape a redraw replaces (script-worth.ts).
        <div
          data-slot="worth-picture"
          className="absolute inset-0 touch-pan-y select-none outline-offset-1 [-webkit-touch-callout:none] not-print:has-focus-visible:outline-(length:--focus-width) has-focus-visible:outline-focus not-print:has-focus-visible:outline-solid [&>svg]:pointer-events-none"
        >
          {drawing}
          <Slider shape={shape} picture={picture} frame={frame} reading={reading} />
        </div>
      ) : (
        drawing
      )}
    </div>
  );
}

export { WorthChart, type WorthChartProps };
