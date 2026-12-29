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

/** The group's box inside its border: what lies outside is cut. */
const inside = (group: HTMLElement) => {
  const { left, right, top, bottom } = group.getBoundingClientRect();
  const edge = Number.parseFloat(getComputedStyle(group).borderTopWidth);
  return { left: left + edge, right: right - edge, top: top + edge, bottom: bottom - edge };
};

/** What the group shows of an option. */
const shown = (option: HTMLElement, group: HTMLElement) => {
  const own = option.getBoundingClientRect();
  const room = inside(group);
  return {
    left: Math.max(own.left, room.left),
    right: Math.min(own.right, room.right),
    top: Math.max(own.top, room.top),
    bottom: Math.min(own.bottom, room.bottom),
  };
};

export const HowFarBack: Story = {
  play: async ({ args, canvas }) => {
    const group = canvas.getByRole('group', { name: 'How far back' });
    await expect(chosen(group)).toEqual(['All']);
    for (const option of within(group).getAllByRole('button')) {
      const { left, right, top, bottom } = shown(option, group);
      await expect(bottom - top).toBeCloseTo(44, 1);
      await expect(right - left).toBeGreaterThanOrEqual(44);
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

    // A line between two options: the first one's lies under the group's edge.
    const group = canvas.getByRole('group', { name: 'At rest' });
    const edge = inside(group).left;
    const lines = within(group)
      .getAllByRole('button')
      .map((option) => {
        const { borderLeftStyle, borderLeftWidth } = getComputedStyle(option);
        const inner = option.getBoundingClientRect().left + Number.parseFloat(borderLeftWidth);
        return borderLeftStyle === 'solid' && inner > edge + 0.1;
      });
    await expect(lines).toEqual([false, true, true]);
    // Focused, an option keeps square corners, so the chosen one's ink keeps its shape.
    await expect(drawn('With the focus ring').map((style) => style.borderRadius)).toEqual(['0px', '0px']);
  },
};

const OWNERS = ['Três semanas', 'Três anos', 'Onze anos'];
const KINDS = ['Compra', 'Venda', 'Transferência'];
const named = (labels: readonly string[]) => labels.map((label) => ({ value: label, label }));

// The narrowest phone's column with text at 200 %: words that do not fit side by side go below each other, whole.
export const LargeText: Story = {
  // The play sets the size, since the preview's text-size toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div lang="pt-PT" className="flex w-[280px] flex-col gap-stack-lg">
      <Choice aria-label="De quem é o registo" options={named(OWNERS)} />
      <Choice aria-label="O que adicionar" options={named(KINDS)} />
    </div>
  ),
  play: async ({ canvas }) => {
    const groups = ['De quem é o registo', 'O que adicionar'].map((name) => canvas.getByRole('group', { name }));
    const rows = (group: HTMLElement) =>
      new Set([...group.children].map((option) => Math.round(option.getBoundingClientRect().top))).size;
    const cut = (group: HTMLElement) =>
      within(group)
        .getAllByRole('button')
        .filter((option) => {
          const words = document.createRange();
          words.selectNodeContents(option);
          const room = shown(option, group);
          return [...words.getClientRects()].some(
            (word) =>
              word.left < room.left || word.right > room.right || word.top < room.top || word.bottom > room.bottom,
          );
        })
        .map((option) => option.textContent);

    // At 100 % each stands in one row, as drawn.
    for (const [size, high] of [
      ['100%', [1, 1]],
      ['200%', [2, 3]],
    ] as const) {
      document.documentElement.style.fontSize = size;
      await expect(groups.map(cut), size).toEqual([[], []]);
      await expect(groups.map(rows), size).toEqual(high);
    }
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
