import { measureIn, px } from './picture-measure';
import { WORTH_SERVER_FRAME, type WorthFrame } from './worth-shapes';

// What the browser measures of the chart, for worth-shapes.ts.

/** Null while the chart has no width: in a closed part of the page, and in jsdom. */
export function measureWorth(root: Element): WorthFrame | null {
  const own = getComputedStyle(root);
  const width = px(own.width);
  if (!(width > 0)) return null;
  const { measure } = WORTH_SERVER_FRAME;
  const styleOf = (part: string) => getComputedStyle(root.querySelector(`[data-slot="worth-${part}"]`) ?? root);
  return {
    width,
    height: px(own.height),
    side: px(own.paddingLeft),
    text: px(getComputedStyle(document.documentElement).fontSize) / 16,
    measured: true,
    measure: {
      note: measureIn(styleOf('note'), measure.note),
      name: measureIn(styleOf('name'), measure.name),
      small: measureIn(own, measure.small),
    },
  };
}
