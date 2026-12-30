import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { AmountsHidden } from './amount';
import { Fold } from './fold';
import { YearTable, type YearTableProps, type YearTableRow } from './year-table';

// The words are the approved drawing's (`yearsHTML` in docs/design-reference/js/parts.js).

type Said = Pick<YearTableProps, 'caption' | 'heads'>;
const EN: Said = {
  caption: 'Invested and value today, by the year of purchase',
  heads: { year: 'Year', invested: 'Invested', value: 'Value today' },
};
const PT: Said = {
  caption: 'Investido e valor de hoje, por ano de compra',
  heads: { year: 'Ano', invested: 'Investido', value: 'Valor hoje' },
};

/** The formatter holds an amount together with no-break spaces; words keep theirs. */
const joined = (cell: string) => (/\d/.test(cell) ? cell.replaceAll(' ', String.fromCharCode(0xa0)) : cell);
const row = (year: number, invested: string, value: string): YearTableRow => ({
  year: String(year),
  years: 2026 - year,
  invested: joined(invested),
  value: joined(value),
});
const foot = (label: string, invested: string, value: string) => ({
  label,
  invested: joined(invested),
  value: joined(value),
});

const ELEVEN: YearTableProps = {
  ...EN,
  rows: [
    row(2016, '€600.00', '€48,214.10'),
    row(2017, '€2,400.00', '€21,907.33'),
    row(2018, '€1,200.00', '€11,480.92'),
    row(2019, '€1,200.00', '€12,016.45'),
    row(2020, '€1,800.00', '€13,377.08'),
    row(2021, '€3,600.00', '€5,021.66'),
    row(2022, '€2,400.00', '€6,618.20'),
    row(2023, '€2,400.00', '€5,730.51'),
    row(2024, '€3,000.00', '€3,412.87'),
    row(2025, '€3,600.00', '€2,988.04'),
    row(2026, '€2,700.00', '€2,310.75'),
  ],
  foot: foot('All', '€24,900.00', '€133,077.91'),
};
const ONE: YearTableProps = {
  ...EN,
  rows: [row(2026, '€1.11', '€1.09')],
  foot: foot('All', '€1.11', '€1.09'),
};
const GIVEN: YearTableProps = {
  ...EN,
  rows: [row(2023, '€0.00', '€412.06'), row(2025, 'not known', '€1,204.77'), row(2026, '€500.00', '€433.18')],
  foot: foot('All', '€500.00', '€2,050.01'),
};
const UNKNOWN: YearTableProps = {
  ...PT,
  rows: [row(2025, 'não se sabe', '1204,77 €')],
  foot: foot('Tudo', 'não se sabe', '1204,77 €'),
};
const LONGEST: YearTableProps = {
  ...PT,
  rows: [row(2024, '1 234 567,89 €', '1 234 567,89 €'), row(2025, '1 234 567,89 €', '1 234 567,89 €')],
  foot: foot('Tudo', '1 234 567,89 €', '1 234 567,89 €'),
};

/** The play sets the size, since the preview's text-size toolbar sets its own when the story mounts. */
const setTextSize = (size: '200%' | '') => {
  document.documentElement.style.fontSize = size;
};

const meta = {
  title: 'Components/YearTable',
  component: YearTable,
  args: ELEVEN,
  beforeEach: () => () => setTextSize(''),
} satisfies Meta<typeof YearTable>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (element: Element) => element.getBoundingClientRect();
const part = <Kind,>(found: Kind | null | undefined) => found as Kind;

/** Where each line of the words and each bar in `inside` stands, without what is only read out or keeps room. */
const drawn = (inside: Element) => {
  const walk = document.createTreeWalker(inside, NodeFilter.SHOW_TEXT);
  const boxes = [...inside.querySelectorAll('svg:has(rect)')]
    .filter((bar) => bar.checkVisibility({ visibilityProperty: true }))
    .map(box);
  while (walk.nextNode()) {
    const parent = walk.currentNode.parentElement as Element;
    if (!parent.checkVisibility({ visibilityProperty: true }) || parent.closest('.sr-only, thead')) continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    boxes.push(...range.getClientRects());
  }
  return boxes;
};

/** Nothing is drawn outside the table's place. */
const holds = async (table: HTMLElement) => {
  const place = box(part(table.parentElement));
  for (const { left, right } of drawn(table)) {
    await expect(left).toBeGreaterThanOrEqual(place.left - 0.5);
    await expect(right).toBeLessThanOrEqual(place.right + 0.5);
  }
  await expect(box(table).width).toBeCloseTo(place.width, 0);
};

/** The table as a screen reader meets it: the same in both forms. */
const reads = async (table: HTMLElement, { heads, rows, foot }: YearTableProps, hidden = false) => {
  const said = (text: string) => (hidden && /\d/.test(text) ? 'hidden' : text);
  // Some browsers take the name and the roles from a table laid out in blocks, and Chromium does not: so by markup.
  await expect(table).toHaveAttribute('aria-labelledby', table.querySelector('caption')?.id);
  await expect(table.querySelectorAll(':is(thead, tbody, tfoot, tr, th, td):not([role])')).toHaveLength(0);
  const all = within(table).getAllByRole('row');
  await expect(all).toHaveLength(rows.length + 2);
  const names = within(part(all[0])).getAllByRole('columnheader');
  await expect(names.map((head) => head.textContent)).toEqual([heads.year, heads.invested, heads.value]);
  for (const [at, { invested, value, ...first }] of [...rows, foot].entries()) {
    const line = within(part(all[at + 1]));
    await expect(line.getByRole('rowheader')).toHaveAccessibleName('year' in first ? first.year : first.label);
    const cells = line.getAllByRole('cell');
    await expect(cells).toHaveLength(2);
    await expect(cells[0]).toHaveAccessibleName(said(invested));
    await expect(cells[1]).toHaveAccessibleName(said(value));
  }
};

/** Whether the amounts of a year stand under it. */
const stacked = (table: HTMLElement) => {
  const line = part(table.querySelector('tbody tr'));
  const [year, invested, value] = [...line.children].map(box) as [DOMRect, DOMRect, DOMRect];
  const under = invested.top >= year.bottom - 0.5 && value.top >= invested.bottom - 0.5;
  // One form or the other, and never something between the two.
  if (!under && (invested.top !== year.top || value.top !== year.top)) throw new Error('A row is half stacked');
  return under;
};

/** The names of the columns that stand beside the amounts of the first year. */
const named = (table: HTMLElement) =>
  [...part(table.querySelector('tbody tr')).querySelectorAll('td > [aria-hidden]:first-child')]
    .filter((name) => name.checkVisibility())
    .map((name) => name.textContent);

export const ElevenYears: Story = {
  play: async ({ args, canvas }) => {
    const table = canvas.getByRole('table', { name: EN.caption });
    await reads(table, args);
    await holds(table);
    await expect(stacked(table)).toBe(false);
    await expect(named(table)).toEqual([]);

    // Each column ends on one edge, its head too, and the figures are tabular.
    const lines = [...table.querySelectorAll('tr')];
    for (const at of [1, 2]) {
      const ends = lines.map((line) => {
        const range = document.createRange();
        range.selectNodeContents(part(part(line.cells[at]).lastElementChild ?? line.cells[at]));
        return box(range as unknown as Element).right;
      });
      await expect(Math.max(...ends) - Math.min(...ends)).toBeLessThan(0.5);
    }
    await expect(getComputedStyle(part(lines[1]?.cells[1])).fontVariantNumeric).toContain('tabular-nums');

    // A swatch for each year, in a shade of its own up to the eleventh year, which no screen reader hears.
    const swatches = [...table.querySelectorAll('tbody svg')];
    await expect(swatches.map((swatch) => [box(swatch).width, box(swatch).height])).toEqual(
      args.rows.map(() => [8, 18]),
    );
    await expect(
      new Set(swatches.map((swatch) => getComputedStyle(part(swatch.querySelector('rect'))).fill)).size,
    ).toBe(11);
    await expect(swatches.every((swatch) => swatch.getAttribute('aria-hidden') === 'true')).toBe(true);
    await expect(table.querySelector('tfoot svg')).toBeNull();

    // The line of all the years stands under a darker line than the years do.
    const over = [lines[1], lines.at(-1)].map((line) => getComputedStyle(part(line)));
    await expect(over.map(({ borderTopStyle }) => borderTopStyle)).toEqual(['solid', 'solid']);
    await expect(over[1]?.borderTopColor).toBe(getComputedStyle(table).color);
    await expect(over[0]?.borderTopColor).not.toBe(over[1]?.borderTopColor);
  },
};

/** The shortest amounts, and a year of its own. */
export const OneYear: Story = {
  args: ONE,
  play: async ({ args, canvas }) => {
    const table = canvas.getByRole('table');
    await reads(table, args);
    await holds(table);
  },
};

/** A year of gifts cost nothing; of another nobody knows the cost. Words are smaller and quiet, on the sums' line. */
export const NothingInvested: Story = {
  render: (args) => (
    <div className="flex flex-col gap-stack-lg">
      <YearTable {...args} />
      <div lang="pt-PT">
        <YearTable {...UNKNOWN} />
      </div>
    </div>
  ),
  args: GIVEN,
  play: async ({ canvas }) => {
    const [table, unknown] = canvas.getAllByRole('table') as [HTMLElement, HTMLElement];
    await reads(table, GIVEN);
    await reads(unknown, UNKNOWN);
    await holds(table);
    const [words, sum] = ['not known', '€1,204.77'].map((text) => getComputedStyle(within(table).getByText(text)));
    await expect([words?.fontSize, sum?.fontSize]).toEqual(['15px', '16.5px']);
    await expect(words?.color).not.toBe(sum?.color);
  },
};

const PLACES = [240, 271, 272, 280, 350] as const;

/** The longest amounts in the columns of small phones: side by side from 272 px on, and below that under each other. */
export const Narrow: Story = {
  render: () => (
    <div lang="pt-PT" className="flex flex-col gap-stack-lg">
      <YearTable {...LONGEST} className="w-[240px]" />
      <YearTable {...LONGEST} className="w-[271px]" />
      <YearTable {...LONGEST} className="w-[272px]" />
      <YearTable {...LONGEST} className="w-[280px]" />
      <YearTable {...LONGEST} className="w-[350px]" />
      <YearTable {...ONE} className="w-[240px]" />
    </div>
  ),
  play: async ({ canvas }) => {
    const tables = canvas.getAllByRole('table');
    for (const [at, width] of PLACES.entries()) {
      const table = part(tables[at]);
      await expect(box(part(table.parentElement)).width).toBe(width);
      await expect(stacked(table), String(width)).toBe(width < 272);
      await expect(named(table)).toEqual(width < 272 ? ['Investido:', 'Valor hoje:'] : []);
      await holds(table);
      await reads(table, LONGEST);
    }
    // Each amount stands beside its name, with a place to spare.
    for (const table of [part(tables[0]), part(tables[5])]) {
      const cell = part(table.querySelector('td'));
      await expect(new Set(drawn(cell).map(({ bottom }) => Math.round(bottom))).size).toBe(1);
    }
  },
};

/** 320 px wide with text at 200 %: the page leaves 240 px, and a long amount goes under its name, whole. */
export const LargeText: Story = {
  render: () => (
    <div className="flex w-[240px] flex-col gap-stack-lg">
      <div lang="pt-PT">
        <YearTable {...LONGEST} />
      </div>
      <YearTable {...GIVEN} />
    </div>
  ),
  play: async ({ canvas }) => {
    setTextSize('200%');
    const [longest, given] = canvas.getAllByRole('table') as [HTMLElement, HTMLElement];
    for (const table of [longest, given]) {
      await expect(stacked(table)).toBe(true);
      await holds(table);
    }
    await reads(longest, LONGEST);
    // Two lines in the cell: the name, and the amount in one piece.
    await expect(drawn(part(longest.querySelector('td')))).toHaveLength(2);
  },
};

const Hiding = ({ hidden }: { hidden: boolean }) => (
  <AmountsHidden hidden={hidden} word="hidden">
    <div className="flex flex-col gap-stack-lg">
      <YearTable {...ELEVEN} />
      <YearTable {...GIVEN} className="w-[240px]" />
    </div>
  </AmountsHidden>
);

/** Hidden, the page holds none of the figures; the years and "not known" stay, and nothing moves. */
export const AmountsAreHidden: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-xl">
      <Hiding hidden />
      <Hiding hidden={false} />
    </div>
  ),
  play: async ({ canvas }) => {
    const [wide, narrow, wideShown, narrowShown] = canvas.getAllByRole('table') as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];
    for (const table of [wide, narrow]) {
      const cells = [...table.querySelectorAll('td')].map((cell) => cell.textContent).join(' ');
      await expect(cells).not.toMatch(/[1-9]/);
      await holds(table);
    }
    await reads(wide, ELEVEN, true);
    await reads(narrow, GIVEN, true);
    await expect(within(narrow).getByText('not known')).toBeVisible();
    for (const [hidden, shown] of [
      [wide, wideShown],
      [narrow, narrowShown],
    ] as const) {
      const heights = (table: HTMLElement) => [...table.querySelectorAll('tr')].map((line) => box(line).height);
      await expect(heights(hidden)).toEqual(heights(shown));
    }
    await expect(stacked(narrow)).toBe(true);
    // The bar stands beside the column's name, as an amount does.
    const [name, bar] = drawn(part(narrow.querySelector('td'))).sort((one, other) => one.left - other.left);
    await expect(part(name).bottom).toBeGreaterThan(part(bar).top);
  },
};

/** One tap away, as Home has it. */
export const InAFold: Story = {
  render: (args) => (
    <Fold shape="small" quiet title="Show as a table">
      <YearTable {...args} />
    </Fold>
  ),
  play: async ({ args, canvas }) => {
    const table = canvas.getByRole('table', { hidden: true });
    await expect(table.checkVisibility()).toBe(false);
    await userEvent.click(canvas.getByText('Show as a table'));
    await expect(table.checkVisibility()).toBe(true);
    await holds(table);
    await reads(table, args);
  },
};
