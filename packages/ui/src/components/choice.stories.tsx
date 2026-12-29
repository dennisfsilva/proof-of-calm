import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { Choice } from './choice';

const RANGES = [
  { value: '1y', label: '1 year' },
  { value: '3y', label: '3 years' },
  { value: 'all', label: 'All' },
] as const;

const meta = {
  title: 'Components/Choice',
  component: Choice,
  args: { 'aria-label': 'How far back', options: RANGES, defaultValue: 'all', onValueChange: fn() },
  beforeEach: showStates,
} satisfies Meta<typeof Choice>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The words of the options that are pressed. */
const chosen = (group: HTMLElement) =>
  within(group)
    .getAllByRole('button', { pressed: true })
    .map((option) => option.textContent);

export const HowFarBack: Story = {
  play: async ({ args, canvas }) => {
    const group = canvas.getByRole('group', { name: 'How far back' });
    await expect(chosen(group)).toEqual(['All']);
    for (const option of within(group).getAllByRole('button')) {
      const { width, height } = option.getBoundingClientRect();
      await expect(height).toBeCloseTo(44, 1);
      await expect(width).toBeGreaterThanOrEqual(44);
    }

    // The arrows move and choose nothing; Enter chooses.
    await userEvent.tab();
    await expect(group).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard('{Home}{ArrowRight}');
    await expect(canvas.getByRole('button', { name: '3 years' })).toHaveFocus();
    await expect(chosen(group)).toEqual(['All']);
    await userEvent.keyboard('{Enter}');
    await expect(chosen(group)).toEqual(['3 years']);
    await expect(args.onValueChange).toHaveBeenLastCalledWith('3y');

    // Pressing the chosen one keeps it and says nothing.
    await userEvent.keyboard('{Enter}');
    await userEvent.click(canvas.getByRole('button', { name: '3 years' }));
    await expect(chosen(group)).toEqual(['3 years']);
    await expect(args.onValueChange).toHaveBeenCalledTimes(1);
  },
};

// A screen that holds the value itself: what is pressed follows the value, not the press.
export const HeldByTheScreen: Story = {
  args: { value: '1y' },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'All' }));
    await expect(args.onValueChange).toHaveBeenLastCalledWith('all');
    await expect(chosen(canvas.getByRole('group'))).toEqual(['1 year']);
  },
};

const STATES = [
  ['At rest', undefined],
  ['Under a pointer', 'hover'],
  ['With the focus ring', 'focus-visible'],
] as const;

// One group for each state, its first option (not chosen) and its last (chosen) both in that state.
export const States: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-stack-lg">
      {STATES.map(([state]) => (
        <div key={state} className="flex flex-col gap-stack-xs">
          <p className="text-fine text-ink-3">{state}</p>
          <Choice aria-label={state} options={RANGES} defaultValue="all" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const options = (state: string) => {
      const group = within(canvas.getByRole('group', { name: state }));
      return [group.getByRole('button', { name: '1 year' }), group.getByRole('button', { name: 'All' })] as const;
    };
    for (const [state, shown] of STATES)
      if (shown !== undefined) for (const option of options(state)) option.dataset['shown'] = shown;
    const drawn = (state: string) => options(state).map((option) => getComputedStyle(option));

    const none = 'rgba(0, 0, 0, 0)';
    const colours = (state: string) => drawn(state).map((style) => [style.backgroundColor, style.color]);
    const solid = [token('--ink'), token('--on-ink')];
    await expect(colours('At rest')).toEqual([[none, token('--ink')], solid]);
    await expect(colours('Under a pointer')).toEqual([[token('--wash'), token('--ink')], solid]);
    await expect(drawn('At rest').map((style) => style.fontWeight)).toEqual(['500', '600']);

    // The ring lies inside the option, so the group's corners do not cut it, and shows on the chosen one's ink.
    const rings = drawn('With the focus ring').map((style) => [
      style.outlineStyle,
      style.outlineOffset,
      style.outlineColor,
    ]);
    await expect(rings).toEqual([
      ['solid', '-5px', token('--ink')],
      ['solid', '-5px', token('--on-ink')],
    ]);

    // A line between two options, none before the first.
    const lines = within(canvas.getByRole('group', { name: 'At rest' }))
      .getAllByRole('button')
      .map((option) => getComputedStyle(option).borderLeftWidth !== '0px');
    await expect(lines).toEqual([false, true, true]);
  },
};

export const Portuguese: Story = {
  args: {
    'aria-label': 'Desde quando',
    options: [
      { value: '1y', label: '1 ano' },
      { value: '3y', label: '3 anos' },
      { value: 'all', label: 'Tudo' },
    ],
  },
  render: (args) => (
    <div lang="pt-PT">
      <Choice {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'Desde quando' });
    await expect(chosen(group)).toEqual(['Tudo']);
    await userEvent.click(canvas.getByRole('button', { name: '3 anos' }));
    await expect(chosen(group)).toEqual(['3 anos']);
    await userEvent.click(canvas.getByRole('button', { name: '1 ano' }));
    await expect(chosen(group)).toEqual(['1 ano']);
    await expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth);
  },
};
