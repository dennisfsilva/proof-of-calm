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

/** One day of a chart. Amounts are whole cents. */
export type ChartDay = {
  /** `epochDay`. */
  readonly day: number;
  readonly worth: number;
  readonly against: number;
  /** How many purchases still held something, and how many more had been made. */
  readonly held: number;
  readonly sold: number;
};

const NO_BREAK_SPACE = String.fromCharCode(0xa0);
const MINUS = String.fromCharCode(0x2212);
/** Cents as Intl takes an amount exactly: a decimal text. */
export const euros = (cents: number) => String(cents).padStart(3, '0').replace(/..$/, '.$&') as `${number}`;

/** Which of the page's sentences says a day, and the words for its places. One for the server and the script. */
export function chartDayWords(locale: string | undefined) {
  const days = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
  const part = new Intl.NumberFormat(locale, {
    ...{ style: 'percent', signDisplay: 'exceptZero', roundingMode: 'halfEven' },
    ...{ minimumFractionDigits: 1, maximumFractionDigits: 1 },
  } as Intl.NumberFormatOptions);
  return ({ day, worth, against, held, sold }: ChartDay) => {
    const { kind, difference, percent } = dayStanding(worth, against);
    return {
      say: `${kind} ${sold > 0 ? 'held' : held === 1 ? 'one' : 'over'}`,
      fill: {
        day: days.format(day * 864e5).replaceAll(' ', NO_BREAK_SPACE),
        worth: money.format(euros(worth)),
        invested: money.format(euros(against)),
        difference: money.format(euros(difference)),
        // As a text, so that what Intl rounds is the decimal itself.
        percent: part.format(`${Math.round((percent ?? 0) * PLACES)}e-6` as `${number}`).replace('-', MINUS),
        held: String(held),
      },
    };
  };
}
