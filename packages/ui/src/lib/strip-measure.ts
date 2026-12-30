import { clamp } from './chart-geometry';
import { measureIn, px } from './picture-measure';
import { RISE, SERVER_FRAME, type StripFrame } from './strip-shapes';

// What the browser measures of a strip, for strip-shapes.ts.

const styleOf = (root: Element, part: string) =>
  getComputedStyle(root.querySelector(`[data-slot="strip-${part}"]`) ?? root);

/** Null while the strip has no width: in a closed part of the page, and in jsdom. */
export function measureStrip(root: Element): StripFrame | null {
  const picture = styleOf(root, 'picture');
  const width = px(picture.width);
  if (!(width > 0)) return null;
  const type = (style: CSSStyleDeclaration) => measureIn(style, SERVER_FRAME.measure.year);
  return {
    box: { width, dots: clamp(Math.round(devicePixelRatio), 1, 3), yearGap: px(picture.columnGap) },
    side: px(styleOf(root, 'line').paddingLeft),
    height: px(picture.height) - RISE,
    text: px(getComputedStyle(document.documentElement).fontSize) / 16,
    year: px(picture.fontSize),
    measured: true,
    measure: {
      year: type(picture),
      sum: type(styleOf(root, 'sum')),
      under: type(styleOf(root, 'words')),
    },
  };
}
