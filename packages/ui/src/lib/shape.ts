/** Attribute names as SVG writes them, so that React and a script without it draw the same. */
export type Shape = {
  readonly tag: 'rect' | 'text' | 'g';
  readonly attrs: Readonly<Record<string, string | number>>;
  readonly inside?: string | readonly Shape[];
};
