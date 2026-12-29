// A shade for each full year, with the ink that is read on it. Written out, since Tailwind finds a class only by its
// whole name.
const SHADES = [
  { fill: 'fill-age-0', ink: 'fill-on-age-0' },
  { fill: 'fill-age-1', ink: 'fill-on-age-1' },
  { fill: 'fill-age-2', ink: 'fill-on-age-2' },
  { fill: 'fill-age-3', ink: 'fill-on-age-3' },
  { fill: 'fill-age-4', ink: 'fill-on-age-4' },
  { fill: 'fill-age-5', ink: 'fill-on-age-5' },
  { fill: 'fill-age-6', ink: 'fill-on-age-6' },
  { fill: 'fill-age-7', ink: 'fill-on-age-7' },
  { fill: 'fill-age-8', ink: 'fill-on-age-8' },
  { fill: 'fill-age-9', ink: 'fill-on-age-9' },
  { fill: 'fill-age-10', ink: 'fill-on-age-10' },
] as const;
const LAST = { fill: 'fill-age-11', ink: 'fill-on-age-11' } as const;

/** The classes that paint a picture in the shade of an age in full years. From eleven years on it is the last one. */
export function ageShade(years: number): { readonly fill: string; readonly ink: string } {
  return SHADES[years] ?? LAST;
}
