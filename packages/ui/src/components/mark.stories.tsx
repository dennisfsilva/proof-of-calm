import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { token } from '#lib/states.testing';
import { Mark } from './mark';

const SIZES = [16, 32, 64, 192];

const meta = {
  title: 'Components/Mark',
  component: Mark,
  args: { size: 32 },
} satisfies Meta<typeof Mark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-stack-lg">
      {SIZES.map((size) => (
        <Mark key={size} size={size} />
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const marks = [...canvasElement.querySelectorAll('svg')];
    await expect(marks.map((mark) => mark.getBoundingClientRect().width)).toEqual(SIZES);
    await expect(canvas.queryByRole('img')).toBeNull();
    for (const mark of marks) {
      await expect(mark).toHaveAttribute('aria-hidden', 'true');
      const stripes = [...mark.querySelectorAll('g > rect')];
      // Where the drawing puts them (docs/design-reference/js/brand.js, MARK_ICONS.plain), the oldest first.
      await expect(stripes.map((stripe) => [stripe.getAttribute('x'), stripe.getAttribute('width')])).toEqual([
        ['0', '10.4'],
        ['11.6', '7.4'],
        ['20.2', '5.6'],
        ['27', '5'],
      ]);
      await expect(stripes.map((stripe) => getComputedStyle(stripe).fill)).toEqual([
        token('--mark-1'),
        token('--mark-2'),
        token('--mark-3'),
        token('--mark-4'),
      ]);
      const clip = mark.querySelector('clipPath');
      await expect(mark.querySelector('g')).toHaveAttribute('clip-path', `url(#${clip?.id})`);
      await expect(clip?.querySelector('rect')).toHaveAttribute('rx', '7.4');
    }
    await expect(new Set(marks.map((mark) => mark.querySelector('clipPath')?.id)).size).toBe(SIZES.length);
  },
};

// Beside words the mark adds nothing to what is read out.
export const Portuguese: Story = {
  render: (args) => (
    <a href="#inicio" lang="pt-PT" className="inline-flex min-h-target items-center gap-stack-sm">
      <Mark {...args} />
      Voltar
    </a>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Voltar' })).toBeVisible();
  },
};
