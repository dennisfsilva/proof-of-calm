import type { Measure } from './strip-years';

// What the measures of the strip and of the chart share. A token's value comes back as it was written, clamp() and rem
// included, so what a token does to a part is measured and no token is read.

export const px = (length: string) => Number(length.replace('px', ''));

/**
 * By a canvas, or by `reckoned` where there is none. Without the letter spacing: where there is one it is negative, so
 * no text is drawn wider than this.
 */
export function measureIn({ fontWeight, fontFamily }: CSSStyleDeclaration, reckoned: Measure): Measure {
  // Read once: a computed style is live, and each word asks up to three times.
  const [weight, family] = [fontWeight, fontFamily];
  const canvas = document.createElement('canvas').getContext('2d');
  if (!canvas) return reckoned;
  return (text, size) => {
    canvas.font = `${weight} ${size}px ${family}`;
    return canvas.measureText(text).width;
  };
}

const dotsFrom = (ratio: number) => `(min-resolution: ${ratio}dppx)`;

/**
 * Calls `redraw` when the width, the page's side, the text size, a typeface or the dots per pixel change, for paper and
 * for the screen after it; returns what ends it. `padded` is the part, as wide as the root, whose padding is the page's
 * side.
 */
export function watchPicture(root: Element, redraw: () => void, padded = root): () => void {
  const end = new AbortController();
  // The side can grow by what the width gains, which leaves the content box as it was, or grow alone, which leaves the
  // border box. So both are watched, by an observer each, since one holds a single box of an element.
  const sizes = typeof ResizeObserver === 'undefined' ? [] : [new ResizeObserver(redraw), new ResizeObserver(redraw)];
  sizes[0]?.observe(root, { box: 'border-box' });
  sizes[1]?.observe(padded);
  document.fonts?.ready.then(() => end.signal.aborted || redraw());
  document.fonts?.addEventListener('loadingdone', redraw, { signal: end.signal });
  // Fixed questions, which need not be asked anew: where the whole dots of measureStrip change, and paper, since Chromium
  // tells no ResizeObserver that the page is now as wide as a sheet.
  for (const query of typeof matchMedia === 'undefined' ? [] : ['print', ...[1.5, 2.5].map(dotsFrom)])
    matchMedia(query).addEventListener('change', redraw, { signal: end.signal });
  return () => {
    end.abort();
    for (const size of sizes) size.disconnect();
  };
}
