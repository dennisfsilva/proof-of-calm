// Random charts for the property tests of the worth chart's geometry. Seeded, so that a failure comes back on the next run.
import type { WorthBox, WorthShape } from './worth-layout';

type Chart = { readonly shape: WorthShape; readonly box: WorthBox };

/** Whole numbers from 0 to under a limit, the same ones for the same seed. */
function numbers(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (state * 48271) % 2147483647;
    return state % limit;
  };
}

/**
 * `count` charts of 1 to 300 points and 1 to 12 bands, a day, a week or a month apart, with up to three holes of up to
 * 200 days. A band starts late or at once, so an older one may begin under a younger one, and may be sold and bought
 * again. Any two points stand over 0.1 px apart.
 */
export function randomWorths(count: number, seed = 1): Chart[] {
  const below = numbers(seed);
  return Array.from({ length: count }, () => {
    const size = 1 + below(below(2) === 0 ? 8 : 300);
    const pace = [1, 7, 30][below(3)] ?? 1;
    const holes = new Set([below(size), below(size), below(size)]);
    const from = 15_000 + below(5_000);
    let day = from + (below(4) === 0 ? below(60) : 0);
    const days = Array.from({ length: size }, (_, index) => {
      if (index > 0) day += holes.has(index) ? 1 + below(200) : pace;
      return day;
    });
    const many = 1 + below(12);
    const bands = Array.from({ length: many }, (_, index) => {
      const start = below(3) === 0 ? 0 : below(size);
      const sold = start + below(size);
      const again = sold + below(20);
      const base = 1 + below(500_000);
      const values = days.map((_, at) => (at < start || (at >= sold && at < again) ? 0 : 1 + below(base)));
      return { years: many - 1 - index, values };
    });
    const points = days.map((on, at) => ({
      day: on,
      value: bands.reduce((sum, { values }) => sum + (values[at] ?? 0), 0),
    }));
    const steps = days
      .filter((_, at) => at === 0 || below(6) === 0)
      .map((on) => ({ day: on, against: below(1_000_000) }));
    const highest = Math.max(1, ...points.map(({ value }) => value), ...steps.map(({ against }) => against));
    return {
      shape: { from, to: day, top: highest * (1 + below(30) / 100), points, bands, steps },
      box: {
        end: [320, 343, 700, 1180][below(4)] ?? 343,
        height: 120 + below(300),
        above: below(40),
        below: below(30),
      },
    };
  });
}
