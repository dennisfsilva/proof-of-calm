import type { Measure } from './strip-years';

/** Attribute names as SVG writes them, so that React and a script without it draw the same. */
export type Shape = {
  readonly tag: 'rect' | 'text' | 'g' | 'path' | 'circle' | 'svg';
  readonly attrs: Readonly<Record<string, string | number>>;
  readonly inside?: string | readonly Shape[];
};

/**
 * A text that would stand on another in letters twice as large is away on a box narrower than a phone's, which is what
 * larger text makes of any phone. Only before a script has measured; the picture's root is the `@container`. Written
 * out, since Tailwind finds a class only by its whole name.
 */
export const TIGHT = 'hidden @min-[17.5rem]:inline';

/** Never less than a text's real width, at so many em a character: a server has no typeface to measure. */
export const roomy =
  (em: number): Measure =>
  (text, size) =>
    text.length * size * em;

/** Class names with a space between them: these files go into a page's own script, without a package. */
export const joined = (...some: readonly (string | false | undefined)[]) => some.filter(Boolean).join(' ');
