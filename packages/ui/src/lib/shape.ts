import type { Measure } from './strip-years';

/** Attribute names as SVG writes them, so that React and a script without it draw the same. */
export type Shape = {
  readonly tag: 'rect' | 'text' | 'g' | 'path' | 'circle' | 'svg';
  readonly attrs: Readonly<Record<string, string | number>>;
  readonly inside?: string | readonly Shape[];
};

/** Never less than a text's real width, at so many em a character: a server has no typeface to measure. */
export const roomy =
  (em: number): Measure =>
  (text, size) =>
    text.length * size * em;
