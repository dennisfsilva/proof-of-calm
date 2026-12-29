// Where the notches of a purchase's age stand, one for each full year (docs/BRAND.md §5): in a list on a band as long as
// the age, and on the ruler of the purchase's own page, whose right end is today.

/** The part of the core's Age that a band needs. */
export type BandAge = { readonly years: number; readonly sinceYear: number };

/** `at` runs from 0 to 1 over the whole place, not over the band. */
export type Notch = { readonly year: number; readonly at: number; readonly deep: 'year' | 'five' | 'ten' };

/** One pixel of the 84 that a row gives a band. A notch nearer to the band's end would only nibble its corner. */
const NIBBLE = 0.012;
/** Where the ruler's newest notch stops: 20 px before the edge of a 320 px phone. */
const LAST = 0.9375;

export function exactYears({ years, sinceYear }: BandAge): number {
  return years + sinceYear / 365.25;
}

function notches(years: number, perYear: number): Notch[] {
  return Array.from({ length: years }, (_, index) => {
    const year = index + 1;
    return { year, at: year * perYear, deep: year % 10 === 0 ? 'ten' : year % 5 === 0 ? 'five' : 'year' };
  });
}

/** `longest` is `exactYears` of the oldest purchase in the list; 0 when all of them are from today. */
export function band(age: BandAge, longest: number): { readonly length: number; readonly notches: readonly Notch[] } {
  const length = longest > 0 ? exactYears(age) / longest : 0;
  return { length, notches: notches(age.years, 1 / longest).filter(({ at }) => length - at >= NIBBLE) };
}

export function ruler(age: BandAge): readonly Notch[] {
  return notches(age.years, Math.min(1 / exactYears(age), LAST / age.years));
}
