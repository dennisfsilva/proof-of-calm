// How wide the words are that the landing page puts into its sentences for a day or a purchase, so that the page can tell
// which of them hold the room of the others (`widestFills`) with no browser at hand.

/** In thousandths of the text's size: the serif, the serif where it is strong, and the text face. */
export type Widths = readonly [serif: number, strong: number, text: number];

/**
 * As the browser sets each at 1,000 px with `lining-nums`, the words with their kerning: figures and signs have none
 * between them. `e2e/landing-charts.spec.ts` measures every row again in the page's own typefaces.
 */
export const WIDTHS: Readonly<Record<string, Widths>> = {
  '0': [590, 627, 497],
  '1': [525, 555, 497],
  '2': [570, 627, 497],
  '3': [530, 565, 497],
  '4': [540, 586, 497],
  '5': [515, 569, 497],
  '6': [550, 596, 497],
  '7': [524, 555, 497],
  '8': [530, 576, 497],
  '9': [550, 596, 497],
  '\u00a0': [300, 300, 200],
  '.': [235, 269, 249],
  ',': [254, 293, 249],
  '€': [815, 847, 497],
  '%': [1000, 1080, 824],
  '+': [530, 530, 497],
  '−': [612, 612, 497],
  Bitcoin: [3541, 3820, 2930],
  Ether: [2739, 2964, 2228],
  January: [4105, 4467, 3417],
  February: [4602, 4991, 3763],
  March: [3248, 3514, 2568],
  April: [2569, 2804, 1947],
  May: [2169, 2332, 1698],
  June: [2452, 2623, 2066],
  July: [2146, 2331, 1745],
  August: [3592, 3839, 2866],
  September: [5307, 5697, 4613],
  October: [3936, 4225, 3372],
  November: [5106, 5451, 4369],
  December: [5027, 5371, 4267],
  janeiro: [3425, 3741, 2920],
  fevereiro: [4416, 4792, 3701],
  março: [3068, 3329, 2647],
  abril: [2307, 2562, 1906],
  maio: [2367, 2565, 2122],
  junho: [2819, 3020, 2424],
  julho: [2458, 2666, 2132],
  agosto: [3139, 3378, 2799],
  setembro: [4529, 4885, 3986],
  outubro: [3883, 4199, 3400],
  novembro: [4919, 5275, 4305],
  dezembro: [4843, 5173, 4223],
  year: [2203, 2401, 1796],
  years: [2685, 2914, 2211],
  month: [3135, 3367, 2800],
  months: [3637, 3901, 3219],
  day: [1774, 1908, 1526],
  days: [2257, 2421, 1945],
  today: [2697, 2914, 2392],
  ano: [1782, 1913, 1593],
  anos: [2285, 2446, 2010],
  mês: [1957, 2088, 1744],
  meses: [3007, 3201, 2659],
  dia: [1519, 1654, 1306],
  dias: [2022, 2187, 1725],
  hoje: [2041, 2186, 1829],
  de: [1174, 1244, 1051],
  e: [548, 580, 496],
};

/** What the serif sentences of a day and of a purchase are set in, 1.125rem, in px with the text at 100 to 200 %. */
export const SIZES = [18, 22.5, 27, 31.5, 36] as const;

/**
 * Of one word, figures and signs included: in thousandths, and then for each of `SIZES` in whole px, since a browser on
 * Linux gives every letter those on a screen of one dot per px, and two words may change places by it.
 */
export function widthsOf(word: string): readonly number[] {
  const pieces = [...word.matchAll(/\p{L}+|./gu)].map(([piece]) => {
    const own = WIDTHS[piece];
    if (!own) throw new Error(`how wide is «${piece}»? letter-widths.ts has no row for it`);
    return [...own, ...SIZES.flatMap((size) => own.map((width) => Math.round((width * size) / 1000)))];
  });
  return (pieces[0] ?? []).map((_, at) => pieces.reduce((sum, widths) => sum + (widths[at] ?? 0), 0));
}
