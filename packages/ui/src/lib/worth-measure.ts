import { measureIn, px } from './picture-measure';
import { WORTH_SERVER_FRAME } from './worth-shapes';
import type { WorthFrame } from './worth-words';

// What the browser measures of the chart, for worth-shapes.ts.

/** Null while the chart has no width: in a closed part of the page, and in jsdom. */
export function measureWorth(root: Element): WorthFrame | null {
  const own = getComputedStyle(root);
  const width = px(own.width);
  if (!(width > 0)) return null;
  const { measure } = WORTH_SERVER_FRAME;
  const styleOf = (part: string) => getComputedStyle(root.querySelector(`[data-slot="worth-${part}"]`) ?? root);
  const [note, name] = [styleOf('note'), styleOf('name')];
  return {
    width,
    height: px(own.height),
    side: px(own.paddingLeft),
    text: px(getComputedStyle(document.documentElement).fontSize) / 16,
    measured: true,
    size: { note: px(note.fontSize), name: px(name.fontSize), small: px(own.fontSize) },
    measure: {
      note: measureIn(note, measure.note),
      name: measureIn(name, measure.name),
      small: measureIn(own, measure.small),
    },
  };
}
