// A shade for each full year, with the ink that is read on it. Written out, since Tailwind finds a class only by its
// whole name.
const SHADES = [
  { fill: 'fill-age-0', ink: 'fill-on-age-0', field: 'bg-age-0 text-on-age-0' },
  { fill: 'fill-age-1', ink: 'fill-on-age-1', field: 'bg-age-1 text-on-age-1' },
  { fill: 'fill-age-2', ink: 'fill-on-age-2', field: 'bg-age-2 text-on-age-2' },
  { fill: 'fill-age-3', ink: 'fill-on-age-3', field: 'bg-age-3 text-on-age-3' },
  { fill: 'fill-age-4', ink: 'fill-on-age-4', field: 'bg-age-4 text-on-age-4' },
  { fill: 'fill-age-5', ink: 'fill-on-age-5', field: 'bg-age-5 text-on-age-5' },
  { fill: 'fill-age-6', ink: 'fill-on-age-6', field: 'bg-age-6 text-on-age-6' },
  { fill: 'fill-age-7', ink: 'fill-on-age-7', field: 'bg-age-7 text-on-age-7' },
  { fill: 'fill-age-8', ink: 'fill-on-age-8', field: 'bg-age-8 text-on-age-8' },
  { fill: 'fill-age-9', ink: 'fill-on-age-9', field: 'bg-age-9 text-on-age-9' },
  { fill: 'fill-age-10', ink: 'fill-on-age-10', field: 'bg-age-10 text-on-age-10' },
] as const;
const LAST = { fill: 'fill-age-11', ink: 'fill-on-age-11', field: 'bg-age-11 text-on-age-11' } as const;

/**
 * The classes of an age in full years: the two that paint a picture, and `field`, the ground and the ink of a part of
 * the page that words stand on. From eleven years on the shade is the last one.
 */
export function ageShade(years: number): { readonly fill: string; readonly ink: string; readonly field: string } {
  return SHADES[years] ?? LAST;
}
