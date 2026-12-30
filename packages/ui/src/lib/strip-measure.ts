import { clamp } from './chart-geometry';
import { RISE, SERVER_FRAME, type StripFrame } from './strip-shapes';
import type { Measure } from './strip-years';

// What the browser measures of a strip, for strip-shapes.ts. A token's value comes back as it was written, clamp()
// and rem included, so what a token does to a part is measured and no token is read.

const styleOf = (root: Element, part: string) =>
  getComputedStyle(root.querySelector(`[data-slot="strip-${part}"]`) ?? root);

const px = (length: string) => Number(length.replace('px', ''));

/** By a canvas, without the letter spacing: where there is one it is negative, so no text is drawn wider than this. */
function measureIn({ fontWeight, fontFamily }: CSSStyleDeclaration): Measure {
  // Read once: a computed style is live, and each word asks up to three times.
  const [weight, family] = [fontWeight, fontFamily];
  const canvas = document.createElement('canvas').getContext('2d');
  if (!canvas) return SERVER_FRAME.measure.year;
  return (text, size) => {
    canvas.font = `${weight} ${size}px ${family}`;
    return canvas.measureText(text).width;
  };
}

/** Null while the strip has no width: in a closed part of the page, and in jsdom. */
export function measureStrip(root: Element): StripFrame | null {
  const picture = styleOf(root, 'picture');
  const width = px(picture.width);
  if (!(width > 0)) return null;
  return {
    box: { width, dots: clamp(Math.round(devicePixelRatio), 1, 3), yearGap: px(picture.columnGap) },
    side: px(styleOf(root, 'line').paddingLeft),
    height: px(picture.height) - RISE,
    text: px(getComputedStyle(document.documentElement).fontSize) / 16,
    year: px(picture.fontSize),
    measured: true,
    measure: {
      year: measureIn(picture),
      sum: measureIn(styleOf(root, 'sum')),
      under: measureIn(styleOf(root, 'words')),
    },
  };
}

/** Calls `redraw` when the width, the text size, a typeface or the dots per pixel change; returns what ends it. */
export function watchStrip(root: Element, redraw: () => void): () => void {
  const end = new AbortController();
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(redraw);
  size?.observe(root);
  document.fonts?.ready.then(() => end.signal.aborted || redraw());
  document.fonts?.addEventListener('loadingdone', redraw, { signal: end.signal });
  // Where the whole dots of measureStrip change: two fixed questions, which need not be asked anew.
  for (const ratio of typeof matchMedia === 'undefined' ? [] : [1.5, 2.5])
    matchMedia(`(min-resolution: ${ratio}dppx)`).addEventListener('change', redraw, { signal: end.signal });
  return () => {
    end.abort();
    size?.disconnect();
  };
}
