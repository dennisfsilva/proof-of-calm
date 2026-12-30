// Random strips for the property tests of the strip's geometry. Seeded, so that a failure comes back on the next run.
import type { StripBox, StripeShape } from './strip-layout';

type Strip = { readonly list: readonly StripeShape[]; readonly box: StripBox };

/** Whole numbers from 0 to under a limit, the same ones for the same seed. */
function numbers(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (state * 48271) % 2147483647;
    return state % limit;
  };
}

/** `count` strips of 1 to 400 stripes in 1 to 12 years, with shares from nothing to a thousand times another's. */
export function randomStrips(count: number, seed = 1): Strip[] {
  const below = numbers(seed);
  return Array.from({ length: count }, () => {
    const stripes = 1 + below(below(2) === 0 ? 12 : 400);
    const years = 1 + below(12);
    const list = Array.from({ length: stripes }, (_, index) => {
      const back = years - 1 - Math.floor((index * years) / stripes);
      return {
        id: `p${index}`,
        year: 2026 - back,
        years: back,
        share: below(9) === 0 ? 0 : 10 ** (below(3000) / 1000),
      };
    });
    const width = [320, 390, 768, 1280][below(4)] ?? 390;
    return { list, box: { width, dots: 1 + below(3), yearGap: below(2) === 0 ? 3.5 : 5 } };
  });
}

/** `count` phones, each with 100 to 349 stripes in ten years, the widest twenty times the thinnest: most are thin. */
export function crowdedStrips(count: number, dots: number): Strip[] {
  const below = numbers(1);
  return Array.from({ length: count }, (_, at) => {
    const stripes = 100 + below(250);
    const list = Array.from({ length: stripes }, (_, index) => {
      const back = 9 - Math.floor((index * 10) / stripes);
      return { id: `p${index}`, year: 2026 - back, years: back, share: 20 ** (below(1000) / 1000) };
    });
    return { list, box: { width: at % 2 === 0 ? 390 : 320, dots, yearGap: 3.5 } };
  });
}
