// How a day of the chart compares with what had been invested by it (docs/UX.md §3). The core's own functions bring
// big.js, 3.5 kB of the page's budget, so this stands alone; its test holds it to them.

export type DayStanding = {
  readonly kind: 'less' | 'more' | 'same';
  /** By how many cents, never below 0. */
  readonly difference: number;
  /** Of what had been invested, with its sign, to four places; null where that was nothing. */
  readonly percent: number | null;
};

const PLACES = 10_000;

/** A tie goes to the even one. Exact: every number here is whole, and below 2^53 for a difference of up to €90 million. */
function roundHalfEven(over: number, under: number): number {
  const left = over % under;
  const down = (over - left) / under;
  return 2 * left > under || (2 * left === under && down % 2 === 1) ? down + 1 : down;
}

/** Both in whole cents. */
export function dayStanding(worth: number, against: number): DayStanding {
  const kind = worth < against ? 'less' : worth > against ? 'more' : 'same';
  const difference = Math.abs(worth - against);
  if (against === 0) return { kind, difference, percent: null };
  const part = roundHalfEven(difference * 100 * PLACES, against) / PLACES;
  // Taken from 0, so a part too small to be written is never the -0 that Intl would write with its sign.
  return { kind, difference, percent: kind === 'less' ? 0 - part : part };
}
