import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

// The one colour of the approved look (docs/BRAND.md §4): how long a purchase has been held. Tailwind makes a rule
// only for a class it finds written out, so the twelve stand here in full.
const SHADES = [
  ['Under a year', 'bg-age-0 text-on-age-0'],
  ['1 year', 'bg-age-1 text-on-age-1'],
  ['2 years', 'bg-age-2 text-on-age-2'],
  ['3 years', 'bg-age-3 text-on-age-3'],
  ['4 years', 'bg-age-4 text-on-age-4'],
  ['5 years', 'bg-age-5 text-on-age-5'],
  ['6 years', 'bg-age-6 text-on-age-6'],
  ['7 years', 'bg-age-7 text-on-age-7'],
  ['8 years', 'bg-age-8 text-on-age-8'],
  ['9 years', 'bg-age-9 text-on-age-9'],
  ['10 years', 'bg-age-10 text-on-age-10'],
  ['11 years and more', 'bg-age-11 text-on-age-11'],
] as const;

const meta = {
  title: 'Foundations/Shades',
  render: () => (
    <div className="flex flex-col gap-stack-md">
      <div className="px-pad text-body">
        <p>Each stripe is one purchase, a shade deeper for every year held.</p>
        <p lang="pt-PT">Cada risca é uma compra e escurece um tom a cada ano que passa.</p>
      </div>
      <ol aria-label="Shades of age">
        {SHADES.map(([held, shade]) => (
          <li key={held} className={`flex min-h-action items-center px-pad text-body ${shade}`}>
            {held}
          </li>
        ))}
      </ol>
    </div>
  ),
} satisfies Meta;

export default meta;

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;

export const Shades: StoryObj<typeof meta> = {
  play: async ({ canvas }) => {
    const tokens = getComputedStyle(document.documentElement);
    for (const [years, [held]] of SHADES.entries()) {
      const drawn = getComputedStyle(canvas.getByText(held));
      await expect(drawn.backgroundColor).toBe(rgb(tokens.getPropertyValue(`--age-${years}`)));
      await expect(drawn.color).toBe(rgb(tokens.getPropertyValue(`--on-age-${years}`)));
    }
  },
};
