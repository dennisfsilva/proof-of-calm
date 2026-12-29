import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { exactYears } from '#lib/band-geometry';
import { token } from '#lib/states.testing';
import { AgeBand } from './age-band';
import { Row } from './row';

/** Each with the years whose notches it shows beside a longest of seventeen. */
const HELD = [
  { title: '17 years', age: { years: 17, sinceYear: 100 }, notches: 17, shade: 11 },
  { title: '11 years', age: { years: 11, sinceYear: 36 }, notches: 10, shade: 11 },
  { title: '5 years', age: { years: 5, sinceYear: 100 }, notches: 5, shade: 5 },
  { title: '2 years, 11 months', age: { years: 2, sinceYear: 334 }, notches: 2, shade: 2 },
  { title: '1 year', age: { years: 1, sinceYear: 0 }, notches: 0, shade: 1 },
  { title: '7 days', age: { years: 0, sinceYear: 7 }, notches: 0, shade: 0 },
  { title: 'Today', age: { years: 0, sinceYear: 0 }, notches: 0, shade: 0 },
] as const;
const LONGEST = exactYears(HELD[0].age);

const meta = {
  title: 'Components/AgeBand',
  component: AgeBand,
  args: { age: HELD[3].age, longest: exactYears(HELD[3].age) },
} satisfies Meta<typeof AgeBand>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (part: Element) => part.getBoundingClientRect();
const part = (found: Element | null | undefined) => found as Element;

const parts = (band: Element) => {
  const [least, whole] = band.querySelectorAll(':scope > rect') as unknown as [Element, Element];
  return { least, whole, notches: [...band.querySelectorAll('g > rect')] };
};

// The lead of a row: 84 px, and 56 px on the smallest phones.
export const InRows: Story = {
  render: () => (
    <ul aria-label="Purchases">
      {HELD.map(({ title, age }) => (
        <Row key={title} href="#purchase" lead={<AgeBand age={age} longest={LONGEST} />} title={title} value="€50.00" />
      ))}
    </ul>
  ),
  // The play sets the text's size, since the preview's toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  play: async ({ canvas, canvasElement }) => {
    const place = window.innerWidth > 371 ? 84 : 56;
    for (const size of ['100%', '200%']) {
      document.documentElement.style.fontSize = size;
      for (const { title, age, notches: count, shade } of HELD) {
        const band = part(canvas.getByRole('link', { name: `${title} €50.00` }).querySelector('svg'));
        const { left, width, height, bottom } = box(band);
        await expect([width, height], title).toEqual([place, 14]);

        const { least, whole, notches } = parts(band);
        const colour = token(`--age-${shade}`);
        await expect([least, whole].map((rect) => getComputedStyle(rect).fill)).toEqual([colour, colour]);
        await expect(box(least).width).toBe(2);
        await expect(box(whole).width, title).toBeCloseTo((place * exactYears(age)) / LONGEST, 1);

        await expect(notches, title).toHaveLength(count);
        for (const [index, notch] of notches.entries()) {
          const year = index + 1;
          const cut = box(notch);
          await expect(getComputedStyle(notch).fill).toBe(token('--background'));
          await expect(cut.width).toBeCloseTo(1, 2);
          await expect(cut.right - left, `${title}, ${year}`).toBeCloseTo((place * year) / LONGEST, 1);
          await expect([cut.height, cut.bottom], `${title}, ${year}`).toEqual([
            expect.closeTo(year % 5 === 0 ? 9.8 : 5.32, 2),
            expect.closeTo(bottom, 2),
          ]);
        }
      }
    }
    // Silent: the age stands beside it, and the names above hold no more than the row's words.
    for (const band of canvasElement.querySelectorAll('[data-slot="age-band"]'))
      await expect(band).toHaveAttribute('aria-hidden', 'true');
  },
};

// Each as the oldest of its own list, so that it fills its place, from less than a year to more than there are shades.
export const Alone: Story = {
  render: () => (
    <div className="grid w-[84px] gap-stack-md">
      {Array.from({ length: 14 }, (_, years) => {
        const age = { years, sinceYear: 100 };
        return <AgeBand key={years} age={age} longest={exactYears(age)} />;
      })}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const bands = [...canvasElement.querySelectorAll('[data-slot="age-band"]')];
    await expect(bands.map((band) => box(parts(band).whole).width)).toEqual(bands.map(() => 84));
    await expect(bands.map((band) => parts(band).notches.length)).toEqual(bands.map((_, years) => years));
    // Finer once the oldest is past seven years, and everywhere on a screen of one dot per pixel, as the tests' is.
    for (const [years, band] of bands.entries()) {
      await expect(getComputedStyle(band).shapeRendering).toBe('crispedges');
      const wide = years < 7 ? 1.5 : 1;
      for (const notch of parts(band).notches) {
        await expect(notch, `${years} years`).toHaveAttribute('width', String(wide));
        await expect(box(notch).width, `${years} years`).toBeCloseTo(window.devicePixelRatio > 1 ? wide : 1, 2);
      }
    }
    await expect(bands.map((band) => getComputedStyle(parts(band).whole).fill)).toEqual(
      bands.map((_, years) => token(`--age-${Math.min(years, 11)}`)),
    );
  },
};
