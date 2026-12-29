import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

// The steps between things and the heights of controls (docs/DESIGN.md §6), each as wide as it is.
const STEPS = [
  ['stack-xs', 'w-stack-xs'],
  ['stack-sm', 'w-stack-sm'],
  ['stack-md', 'w-stack-md'],
  ['stack-lg', 'w-stack-lg'],
  ['stack-xl', 'w-stack-xl'],
  ['pad', 'w-pad'],
  ['target-gap', 'w-target-gap'],
  ['target', 'w-target'],
  ['row', 'w-row'],
  ['action', 'w-action'],
] as const;

const meta = {
  title: 'Foundations/Spacing',
  render: () => (
    <dl>
      {STEPS.map(([step, width]) => (
        <div key={step} className="flex items-center gap-stack-md border-line border-b py-stack-sm">
          <dt className="w-24 text-fine text-ink-3">{step}</dt>
          <dd>
            <span data-step={step} className={`${width} block h-stack-md bg-ink`} />
          </dd>
        </div>
      ))}
    </dl>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Spacing: Story = {
  play: async ({ canvasElement }) => {
    // The token itself, measured beside each bar.
    const probe = canvasElement.appendChild(document.createElement('div'));
    for (const [step] of STEPS) {
      probe.style.width = `var(--${step})`;
      const bar = canvasElement.querySelector(`[data-step="${step}"]`);
      await expect(bar?.getBoundingClientRect().width, step).toBeCloseTo(probe.getBoundingClientRect().width, 1);
    }
    probe.remove();
  },
};
