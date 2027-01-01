import { describe, expect, it } from 'vitest';
import type { BandAge } from './band-geometry';
import { RULER_HEIGHT, rulerShapes } from './ruler-shapes';
import type { Shape } from './shape';

const age = (years: number, sinceYear = 0): BandAge => ({ years, sinceYear });

const insideOf = (shape: Shape | undefined) => (typeof shape?.inside === 'object' ? shape.inside : []);

/** The three parts of a ruler, its notches and numbers as the attributes that place them. */
function partsOf(own: BandAge) {
  const [band, cuts, names, ...more] = rulerShapes(own);
  expect(more).toEqual([]);
  return { band, cuts, names, notches: insideOf(cuts), numbers: insideOf(names) };
}

/** Where a notch stands and how deep it is, with the number over it: "93.75% 22 1". */
const read = (own: BandAge) => {
  const { notches, numbers } = partsOf(own);
  expect(numbers.map(({ attrs }) => attrs.x)).toEqual(notches.map(({ attrs }) => attrs.x));
  return notches.map(({ attrs }, at) => `${attrs.x} ${attrs.height} ${numbers[at]?.inside}`);
};

const ALWAYS = 'forced-color-adjust-none';

describe('rulerShapes', () => {
  it.each([
    ['0 days', age(0)],
    ['1 day', age(0, 1)],
    ['11 months', age(0, 334)],
  ])('has no notch and no number at %s', (_, own) => {
    expect(rulerShapes(own)).toEqual([
      { tag: 'rect', attrs: { width: '100%', height: RULER_HEIGHT, class: 'fill-age-0' } },
      { tag: 'g', attrs: { class: 'fill-background' }, inside: [] },
      {
        tag: 'g',
        attrs: { 'text-anchor': 'middle', class: 'font-semibold font-serif text-small fill-on-age-0' },
        inside: [],
      },
    ]);
  });

  it.each([
    ['1 year', age(1), ['93.75% 22 1']],
    ['2 years, 11 months', age(2, 334), ['34.31% 22 1', '68.62% 22 2']],
    ['3 years', age(3), ['31.25% 22 1', '62.5% 22 2', '93.75% 22 3']],
    [
      '11 years',
      age(11),
      [
        '8.52% 22 1',
        '17.05% 22 2',
        '25.57% 22 3',
        '34.09% 22 4',
        '42.61% 34 5',
        '51.14% 22 6',
        '59.66% 22 7',
        '68.18% 22 8',
        '76.7% 22 9',
        '85.23% 46 10',
        '93.75% 22 11',
      ],
    ],
  ])('cuts a notch with its number for every year of %s', (_, own, wanted) => {
    expect(read(own)).toEqual(wanted);
  });

  it('goes on past the last shade, deeper at every five and ten', () => {
    const all = read(age(18));
    expect(all).toHaveLength(18);
    expect(all.filter((notch) => !notch.includes(' 22 '))).toEqual(['26.04% 34 5', '52.08% 46 10', '78.13% 34 15']);
    expect(all.at(-1)).toBe('93.75% 22 18');
  });

  it.each([
    [age(1), 1],
    [age(2, 334), 2],
    [age(3), 3],
    [age(11), 11],
    [age(18), 11],
  ])('fills the whole place in the shade of the age, with the ink that is read on it: %o', (own, shade) => {
    const { band, names } = partsOf(own);
    expect(band?.attrs).toEqual({ width: '100%', height: 78, class: `fill-age-${shade}` });
    expect(names?.attrs.class).toBe(`font-semibold font-serif text-small fill-on-age-${shade}`);
  });

  it('stands a notch on the foot of the band, its middle on the year, and the number 8 px over it', () => {
    const { notches, numbers } = partsOf(age(11));
    expect([notches[0], notches[4], notches[9]].map((notch) => notch?.attrs)).toEqual([
      { x: '8.52%', y: 56, width: 3, height: 22, transform: 'translate(-1.5)' },
      { x: '42.61%', y: 44, width: 3, height: 34, transform: 'translate(-1.5)' },
      { x: '85.23%', y: 32, width: 3, height: 46, transform: 'translate(-1.5)' },
    ]);
    expect([numbers[0], numbers[4], numbers[9]].map((number) => number?.attrs.y)).toEqual([48, 36, 24]);
  });

  it.each([
    ['always up to four years', age(4), ALWAYS],
    ['from six times 25 px at five', age(5), `${ALWAYS} hidden @min-[9.375rem]:inline`],
    ['from twelve times 25 px at eleven', age(11), `${ALWAYS} hidden @min-[18.75rem]:inline`],
    ['from nineteen times 25 px at eighteen', age(18), `${ALWAYS} hidden @min-[29.6875rem]:inline`],
    ['from the last limit at 24', age(24), `${ALWAYS} hidden @min-[39.0625rem]:inline`],
    ['from the same one at 31', age(31), `${ALWAYS} hidden @min-[39.0625rem]:inline`],
  ])('shows the numbers between the fives %s, and the fives at any width', (_, own, between) => {
    for (const { attrs, inside } of partsOf(own).numbers)
      expect(attrs.class, `${inside}`).toBe(Number(inside) % 5 === 0 ? ALWAYS : between);
  });
});
