import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowLeftIcon } from 'lucide-react';
import { expect } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { IconButton } from './icon-button';

const STATES = [
  ['At rest', undefined],
  ['Under a pointer', 'hover'],
  ['Pressed', 'hover active'],
  ['With the focus ring', 'focus-visible'],
] as const;

const meta = {
  title: 'Components/Icon button',
  component: IconButton,
  args: { 'aria-label': 'Back', children: <ArrowLeftIcon /> },
  beforeEach: showStates,
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-stack-lg">
      {STATES.map(([state, shown]) => (
        <div key={state} className="flex flex-col items-start gap-stack-xs">
          <p className="text-fine text-ink-3">{state}</p>
          <IconButton {...args} data-shown={shown} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const buttons = canvas.getAllByRole('button', { name: 'Back' });
    const [rest, hover, pressed, focused] = buttons as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    const { width, height } = rest.getBoundingClientRect();
    await expect([width, height]).toEqual([44, 44]);
    await expect(getComputedStyle(rest).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(rest).color).toBe(token('--ink'));
    await expect(getComputedStyle(hover).backgroundColor).toBe(token('--wash'));
    await expect(getComputedStyle(pressed).scale).toBe('0.94');
    await expect(getComputedStyle(focused).outlineStyle).toBe('solid');
    // The picture stands in the middle of its target.
    const icon = rest.querySelector('svg')?.getBoundingClientRect();
    const box = rest.getBoundingClientRect();
    await expect((icon?.left ?? 0) - box.left).toBeCloseTo(box.right - (icon?.right ?? 0), 1);
    await expect((icon?.top ?? 0) - box.top).toBeCloseTo(box.bottom - (icon?.bottom ?? 0), 1);
  },
};

export const Portuguese: Story = {
  args: { 'aria-label': 'Voltar' },
  render: (args) => (
    <div lang="pt-PT">
      <IconButton {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Voltar' })).toBeVisible();
  },
};
