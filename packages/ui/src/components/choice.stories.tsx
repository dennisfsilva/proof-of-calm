import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { cn } from '#lib/utils';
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
  const edge = group.clientTop;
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
        const inner = option.getBoundingClientRect().left + option.clientLeft;
        return option.clientLeft > 0 && inner > edge + 0.1;
      });
    await expect(lines).toEqual([false, true, true]);
    // Focused, an option keeps square corners, so the chosen one's ink keeps its shape.
    await expect(drawn('With the focus ring').map((style) => style.borderRadius)).toEqual(['0px', '0px']);
  },
};

/** The chart's ranges, by language. */
const SIX = {
  en: ['All', '5Y', '3Y', '1Y', '6M', '1M'],
  'pt-PT': ['Tudo', '5A', '3A', '1A', '6M', '1M'],
};

const OWNERS = ['Três semanas', 'Três anos', 'Onze anos'];
const KINDS = ['Compra', 'Venda', 'Transferência'];
const named = (labels: readonly string[]) => labels.map((label) => ({ value: label, label }));

/** Where each line of an option's words stands. */
const words = (option: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(option);
  return [...range.getClientRects()];
};

const options = (group: HTMLElement) => within(group).getAllByRole('button');
const count = (boxes: readonly DOMRect[]) => new Set(boxes.map((box) => Math.round(box.top))).size;
const rows = (group: HTMLElement) => count(options(group).map((option) => option.getBoundingClientRect()));

/** The options whose words run out of what the group shows of them. */
const cut = (group: HTMLElement) =>
  options(group)
    .filter((option) => {
      const room = shown(option, group);
      return words(option).some(
        (word) => word.left < room.left || word.right > room.right || word.top < room.top || word.bottom > room.bottom,
      );
    })
    .map((option) => option.textContent);

/** The options narrower than a target. */
const narrow = (group: HTMLElement) =>
  options(group)
    .filter((option) => {
      const { left, right } = shown(option, group);
      return right - left < 44;
    })
    .map((option) => option.textContent);

// A parent that does not stretch it: the group still fills the column, so no label breaks with room beside it. In a
// column narrower than a word, the word breaks; short labels take a further row before they are under a target wide.
export const NotStretched: Story = {
  render: (args) => (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex w-[280px] flex-col items-start">
        <Choice {...args} />
      </div>
      <div lang="pt-PT" className="flex w-[90px] flex-col items-start">
        <Choice aria-label="O que adicionar" options={named(KINDS)} />
      </div>
      <div className="flex w-[217px] flex-col items-start">
        <Choice aria-label="Years" options={named(['1', '2', '3', '4', '5'])} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'How far back' });
    await expect(narrow(group)).toEqual([]);
    await expect(options(group).map((option) => count(words(option)))).toEqual([1, 1, 1]);
    await expect(narrow(canvas.getByRole('group', { name: 'Years' }))).toEqual([]);
    await expect(cut(canvas.getByRole('group', { name: 'O que adicionar' }))).toEqual([]);
  },
};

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
    // At 100 % each stands in one row, as drawn. At 200 % both wrap; into how many rows hangs on the platform, whose
    // letters differ in width by a fraction of a pixel.
    for (const [size, wraps] of [
      ['100%', false],
      ['200%', true],
    ] as const) {
      document.documentElement.style.fontSize = size;
      await expect(groups.map(cut), size).toEqual([[], []]);
      await expect(
        groups.map((group) => rows(group) > 1),
        size,
      ).toEqual([wraps, wraps]);
      await expect(groups.map(narrow), size).toEqual([[], []]);
    }
  },
};

/** The play sets the size, since the preview's text-size toolbar sets its own when the story mounts. */
const setTextSize = (size: `${number}%` | '') => {
  document.documentElement.style.fontSize = size;
};

/** How wide the group shows each option, the lines between them left out. */
const widths = (group: HTMLElement) =>
  options(group).map((option) => {
    const { left, right } = shown(option, group);
    return right - Math.max(left, option.getBoundingClientRect().left + option.clientLeft);
  });

// The chart's ranges: equal widths, small type and no wider than 420 px, in the columns of a phone of 320 px, of one of
// 360 px and of a wide screen. At 200 % text the six take a second row.
export const Ranges: Story = {
  beforeEach: () => () => setTextSize(''),
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      {['w-[280px]', 'w-[320px]', 'w-full'].map((width) => (
        <div key={width} className={cn('flex flex-col gap-stack-sm', width)}>
          <Choice even aria-label="How far back" options={named(SIX.en)} />
          <div lang="pt-PT">
            <Choice even aria-label="Desde quando" options={named(SIX['pt-PT'])} />
          </div>
          <Choice even aria-label="How far back" options={named(['All', '1M'])} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole('group');
    for (const group of groups) {
      const room = (group.parentElement as HTMLElement).clientWidth;
      await expect(group.offsetWidth).toBe(Math.min(420, room));
      await expect(rows(group)).toBe(1);
      const all = widths(group);
      // A line of 1.25 px is drawn as 1 px on a screen of one dot per pixel, and the first option has none.
      await expect(Math.max(...all) - Math.min(...all)).toBeLessThan(0.5);
      for (const option of options(group)) {
        const { left, right, top, bottom } = shown(option, group);
        await expect(right - left).toBeGreaterThanOrEqual(44);
        await expect(bottom - top).toBeCloseTo(44, 1);
        const { fontSize, paddingLeft, paddingRight } = getComputedStyle(option);
        await expect([fontSize, paddingLeft, paddingRight]).toEqual(['15px', '4px', '4px']);
      }
    }
    await expect(groups.flatMap(cut)).toEqual([]);

    setTextSize('200%');
    await expect(groups.slice(0, 3).map(rows)).toEqual([2, 2, 1]);
    await expect(groups.flatMap(cut)).toEqual([]);
    await expect(groups.flatMap(narrow)).toEqual([]);
  },
};

/** How many options stand in each row where they do not all fit in one. */
const SPLIT: Readonly<Record<number, readonly number[]>> = { 4: [2, 2], 5: [3, 2], 6: [3, 3] };
const COUNTS = [2, 3, 4, 5, 6];
// The columns of three phones, and one of 240 px, where at 200 % text not even three stand side by side.
const COLUMNS = [
  [240, 'w-[240px]'],
  [280, 'w-[280px]'],
  [320, 'w-[320px]'],
  [350, 'w-[350px]'],
] as const;

/** The options of each row, from the top. */
const inRows = (group: HTMLElement) => {
  const found = new Map<number, HTMLElement[]>();
  for (const option of options(group)) {
    const top = Math.round(option.getBoundingClientRect().top);
    found.set(top, [...(found.get(top) ?? []), option]);
  }
  return [...found.values()];
};

/** What is wrong with a row of options, each drawn over its neighbour's edge by the line of 1.25 px. */
const wrongInRow = (row: readonly HTMLElement[], group: HTMLElement, least: number) => {
  const room = inside(group);
  const boxes = row.map((option) => shown(option, group));
  const all = boxes.map(({ left, right }) => right - left);
  const sum = all.reduce((total, width) => total + width, 0) - 1.25 * (row.length - 1);
  const apart = row.map((option, at) => (at === 0 ? all[at] : option.getBoundingClientRect().width - 1.25) ?? 0);
  return [
    Math.abs(sum - (room.right - room.left)) > 0.1 && `a row of ${sum} px in ${room.right - room.left} px`,
    Math.max(...apart) - Math.min(...apart) >= 0.5 && `widths of ${apart.join(', ')} px in one row`,
    // The browser lays out in steps of 1/64 px.
    Math.min(...all) < least - 0.05 && `an option of ${Math.min(...all)} px, under ${least} px`,
  ].filter((fault) => fault !== false);
};

// Large text, or a short record's fewer ranges: the options that do not fit in one row stand in rows as even as they
// can be, and none alone under the others.
export const RangesInRows: Story = {
  beforeEach: () => () => setTextSize(''),
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      {COLUMNS.map(([column, width]) => (
        <div key={column} className={cn('flex flex-col gap-stack-sm', width)}>
          {(['en', 'pt-PT'] as const).map((lang) => (
            <div key={lang} lang={lang} className="flex flex-col gap-stack-sm">
              {COUNTS.map((many) => (
                <Choice
                  key={many}
                  even
                  aria-label={`${many} in ${column} px, ${lang}`}
                  options={named([...SIX[lang].slice(0, 1), ...SIX[lang].slice(1 - many)])}
                />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole('group');
    await expect(groups).toHaveLength(COLUMNS.length * 2 * COUNTS.length);
    for (const size of [100, 110, 125, 150, 200]) {
      setTextSize(`${size}%`);
      const least = (44 * size) / 100;
      const split: string[] = [];
      const drawn: string[] = [];
      const wrong: string[] = [];
      for (const group of groups) {
        const name = `${group.getAttribute('aria-label')} at ${size} %`;
        const many = options(group).length;
        const { left, right } = inside(group);
        const found = inRows(group);
        if (3 * least <= right - left) {
          split.push(`${name}: ${many * least <= right - left ? many : SPLIT[many]?.join(' + ')}`);
          drawn.push(`${name}: ${found.map((row) => row.length).join(' + ')}`);
        }
        wrong.push(...found.flatMap((row) => wrongInRow(row, group, least)).map((fault) => `${name}: ${fault}`));
        if (group.scrollWidth > group.clientWidth) wrong.push(`${name}: wider than the group`);
        wrong.push(...cut(group).map((word) => `${name}: ${word} is cut`));
      }
      await expect(drawn).toEqual(split);
      await expect(wrong).toEqual([]);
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
