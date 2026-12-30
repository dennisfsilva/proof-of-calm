import { describe, expect, it } from 'vitest';
import { randomStrips } from './strip.testing';
import { layStripes, type StripeShape } from './strip-layout';
import { type StripeWords, stripeWords } from './strip-words';
import type { Measure } from './strip-years';

const half: Measure = (text, size) => (text.length * size) / 2;

const words = (sum: string, day = '3 Dec', coin = 'Bitcoin'): StripeWords => ({ sum, day, coin });

type Said = Partial<StripeShape> & { readonly words?: StripeWords };

/** What a strip says on a page this wide. */
const speak = (list: readonly Said[], width: number, text = 1, dots = 1, height = width < 900 ? 106 : 124) => {
  const stripes = list.map((stripe, index) => ({ id: `p${index}`, year: 2026, years: 0, share: 1, ...stripe }));
  const box = { width, dots, yearGap: width < 900 ? 3.5 : 5 };
  return stripeWords(
    list.map((stripe) => stripe.words),
    layStripes(stripes, box),
    box,
    { height, text, side: 20 * text, measure: { sum: half, under: half } },
  );
};
const rounded = (spoken: ReturnType<typeof speak>) =>
  spoken.map(({ index, x, big, small }) => [index, x, Math.round(big * 100) / 100, Math.round(small * 100) / 100]);

describe('stripeWords', () => {
  it('starts at the page’s side and grows with the stripe’s height and the text', () => {
    const one = [{ words: words('€50.00') }];
    expect(rounded(speak(one, 390))).toEqual([[0, 20, 23.32, 15.05]]);
    expect(rounded(speak(one, 1280))).toEqual([[0, 20, 27.28, 17.61]]);
    expect(rounded(speak(one, 390, 1.5))).toEqual([[0, 30, 30, 21.75]]);
  });

  it('is silent where three lines are higher than the stripe', () => {
    expect(speak([{ words: words('€50.00') }], 390, 2)).toEqual([]);
  });

  it('leaves out a stripe that is too narrow, as long as more than half speak', () => {
    const three = [
      { share: 0.1, words: words('€50.00') },
      { share: 0.3, words: words('€150.00') },
      { share: 0.6, words: words('€300.00') },
    ];
    expect(rounded(speak(three, 390))).toEqual([
      [1, 50, 20, 14.5],
      [2, 167, 20, 14.5],
    ]);
    expect(speak(three, 1280).map(({ index }) => index)).toEqual([0, 1, 2]);

    const two = [
      { share: 0.1, words: words('€50.00') },
      { share: 0.9, words: words('€450.00') },
    ];
    expect(speak(two, 390)).toEqual([]);
  });

  it('writes smaller before it leaves one out, and stands closer to the edges before that', () => {
    const pair = (sum: string, width: number) => rounded(speak([{ words: words('€1') }, { words: words(sum) }], width));
    // The second stripe is half the page. Its amount of 14 characters needs 7 times its size.
    expect(pair('€1,234,567,890', 1280)[1]).toEqual([1, 651, 27.28, 17.61]);
    expect(pair('€1,234,567,890', 316)[1]).toEqual([1, 169, 20, 14.5]);
    expect(pair('€1,234,567,890', 312)[1]).toEqual([1, 166, 20, 14.5]);
    expect(pair('€1,234,567,890', 302)[1]).toEqual([1, 158, 20, 14.5]);
    expect(pair('€1,234,567,890', 300)).toEqual([]);
  });

  it('takes the largest of its three sizes that fits', () => {
    const long = [{ words: words('€12,345,678,901,234,567,890.00') }];
    const at = (width: number) => rounded(speak(long, width, 1, 1, 160))[0]?.slice(2);
    expect([600, 430, 330].map(at)).toEqual([
      [35.2, 19],
      [25.6, 16],
      [20, 14.5],
    ]);
  });

  it('speaks for nine equal purchases of three years only where all have room', () => {
    const nine = Array.from({ length: 9 }, (_, at) => ({
      year: 2024 + Math.floor(at / 3),
      words: words('€100.00', '3 Jan 2024'),
    }));
    expect(speak(nine, 390)).toEqual([]);
    expect(speak(nine, 768)).toEqual([]);
    const wide = rounded(speak(nine, 1280));
    expect(wide).toHaveLength(9);
    for (const [, , big, small] of wide) expect([big, small]).toEqual([27.28, 17.61]);
  });

  it('is silent for ten, for none, and when one has no words', () => {
    const ten = Array.from({ length: 10 }, () => ({ words: words('€1', '3', 'E') }));
    expect(speak(ten.slice(1), 1920)).toHaveLength(9);
    expect(speak(ten, 1920)).toEqual([]);
    expect(speak([], 390)).toEqual([]);
    expect(speak([...ten.slice(7), {}], 1920)).toEqual([]);
  });

  it('gives a stripe without a width no words, and the others theirs', () => {
    const gift = [{ words: words('€100.00') }, { share: 0, words: words('€0.00') }, { words: words('€300.00') }];
    expect(speak(gift, 390).map(({ index }) => index)).toEqual([0, 2]);
  });

  it('keeps the room of the bar that hides an amount, however short this is', () => {
    const short = [{ words: words('€1', '3', 'E') }];
    // 7 px, 2.6 times 20 px and 4 px.
    expect(speak(short, 63)).toHaveLength(1);
    expect(speak(short, 62)).toEqual([]);
  });

  it('never lets a word leave its stripe or its height', () => {
    let spoken = 0;
    for (const [at, { list }] of randomStrips(3000).entries()) {
      const few = list.slice(0, 1 + (at % 9)).map((stripe, index) => ({
        ...stripe,
        words: words(
          '€1,234,567.00'.slice(0, 2 + ((at + index) % 12)),
          '3 Jan 2024'.slice(0, 5 + (index % 6)),
          index % 2 === 0 ? 'Ether' : 'Bitcoin Cash',
        ),
      }));
      const [width, text, dots] = [240 + ((at * 37) % 1681), 1 + (at % 5) / 4, 1 + (at % 3)] as const;
      const box = { width, dots, yearGap: width < 900 ? 3.5 : 5 };
      const { cells } = layStripes(few, box);
      for (const { index, words: own, x, big, small } of speak(few, width, text, dots)) {
        spoken += 1;
        const right = Math.max(half(own.sum, big), half(own.day, small), half(own.coin, small), 2.6 * big) + x;
        expect(x).toBeGreaterThanOrEqual((cells[index]?.x0 ?? Number.NaN) + 4);
        expect(right).toBeLessThanOrEqual((cells[index]?.x1 ?? Number.NaN) - 4 + 1e-9);
        expect(1.3 * big + 3.06 * small).toBeLessThanOrEqual(width < 900 ? 106 : 124);
      }
    }
    expect(spoken).toBeGreaterThan(1000);
  });
});
