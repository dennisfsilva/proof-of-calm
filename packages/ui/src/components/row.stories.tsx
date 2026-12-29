import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { Row, type RowProps } from './row';

/** A plain block where a purchase's band stands, in the shade of its age. */
const TWO_YEARS = <span className="block h-3.5 w-13 bg-age-2" />;
const UNDER_A_YEAR = <span className="block h-3.5 w-5 bg-age-0" />;

const PURCHASE = {
  href: '#purchase',
  lead: TWO_YEARS,
  title: '2 years, 11 months',
  under: '3 Jan 2024',
  value: '€1,500.00',
  valueUnder: '0.03791560 BTC',
} satisfies RowProps;

/** Everything a row can hold. */
const COMPRA = {
  href: '#compra',
  lead: TWO_YEARS,
  title: '2 anos e 11 meses',
  under: '15 jan. 2024',
  value: <>1500,00&nbsp;€</>,
  valueUnder: '0,03791560 BTC',
  last: '365 dias: 14 jan. 2025',
} satisfies RowProps;

const meta = {
  title: 'Components/Row',
  component: Row,
  args: PURCHASE,
  beforeEach: showStates,
} satisfies Meta<typeof Row>;

export default meta;
type Story = StoryObj<typeof meta>;

type Box = { left: number; right: number; top: number; bottom: number };

/** The words of a row, piece by piece, with the boxes they are drawn in. */
const pieces = (row: HTMLElement) => {
  const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  const found: { words: string; boxes: Box[] }[] = [];
  while (walk.nextNode()) {
    const words = walk.currentNode.textContent?.trim() ?? '';
    if (words === '') continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    found.push({ words, boxes: [...range.getClientRects()] });
  }
  return found;
};

/** The words that stand in two pieces, and the lines that break although they would fit on one. */
const broken = (row: HTMLElement) => {
  const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const range = document.createRange();
    for (const { 0: word, index } of (node.textContent ?? '').matchAll(/\S+/g)) {
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      if (range.getClientRects().length > 1) found.push(`${word} in pieces`);
    }
    range.selectNodeContents(node);
    const own = node.parentElement as HTMLElement;
    if (range.getClientRects().length < 2) continue;
    // The third line is as wide as its column; the other pieces are as wide as their words, in a line that is.
    const line = own.parentElement as HTMLElement;
    const room = (getComputedStyle(line).display === 'grid' ? own : line).getBoundingClientRect().width;
    own.style.whiteSpace = 'nowrap';
    if (range.getBoundingClientRect().width <= room) found.push(`${node.textContent} on two lines`);
    own.style.whiteSpace = '';
  }
  return found;
};

const NEAR = 0.5;
const contains = (outer: Box, inner: Box) =>
  inner.left >= outer.left - NEAR &&
  inner.right <= outer.right + NEAR &&
  inner.top >= outer.top - NEAR &&
  inner.bottom <= outer.bottom + NEAR;
/** A font's box is taller than its line, so that of the next line may reach into it by a few pixels, and no letter does. */
const reach = ({ top, bottom }: Box) => (bottom - top) / 4;
const meet = (one: Box, other: Box) =>
  one.left < other.right - NEAR &&
  other.left < one.right - NEAR &&
  one.top < other.bottom - reach(other) &&
  other.top < one.bottom - reach(one);

/** What leaves the row, and what lies over other words or under the arrow: empty when all is well. */
const astray = (row: HTMLElement) => {
  const room = row.getBoundingClientRect();
  const words = pieces(row);
  const out = words.filter(({ boxes }) => boxes.some((box) => !contains(room, box))).map((piece) => piece.words);
  const over = words.flatMap((one, index) =>
    words
      .slice(index + 1)
      .filter((other) => one.boxes.some((box) => other.boxes.some((second) => meet(box, second))))
      .map((other) => `${one.words} over ${other.words}`),
  );
  const arrow = row.querySelector('svg')?.getBoundingClientRect().left ?? room.right;
  const under = words
    .filter(({ boxes }) => boxes.some((box) => box.right > arrow + NEAR))
    .map((piece) => `${piece.words} under the arrow`);
  const drawn = [...row.querySelectorAll('*')].filter((part) => !contains(room, part.getBoundingClientRect()));
  return [...out, ...over, ...under, ...drawn.map((part) => part.tagName)];
};
const trouble = (row: HTMLElement) => [...astray(row), ...broken(row)];

const List = ({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) => (
  <ul aria-label={label} className={className}>
    {children}
  </ul>
);

export const Purchase: Story = {
  args: { onClick: fn((event) => event.preventDefault()) },
  render: (args) => (
    <List label="Purchases">
      <Row {...args} />
      <Row
        href="#newer"
        lead={UNDER_A_YEAR}
        title="11 months"
        under="15 Dec 2025"
        value="€100.00"
        valueUnder="0.00135971 BTC"
        last="365 days: 15 Dec 2026"
      />
    </List>
  ),
  play: async ({ args, canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    // One link, and its name keeps the pieces apart.
    const row = canvas.getByRole('link', { name: /^2 years, 11 months €1,500\.00 3 Jan 2024 0\.03791560\sBTC$/ });
    await expect(row).toHaveAttribute('href', '#purchase');
    await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    canvas.getByRole('link', {
      name: /^11 months €100\.00 15 Dec 2025 0\.00135971\sBTC 365 days: 15 Dec 2026$/,
    });
    await userEvent.click(row);
    await expect(args.onClick).toHaveBeenCalledTimes(1);

    const drawn = (words: string) => getComputedStyle(canvas.getByText(words));
    await expect([drawn('2 years, 11 months').fontWeight, drawn('€1,500.00').fontWeight]).toEqual(['650', '650']);
    await expect([drawn('3 Jan 2024').color, drawn('3 Jan 2024').fontSize]).toEqual([token('--ink-2'), '15px']);
    await expect(drawn('365 days: 15 Dec 2026').color).toBe(token('--ink-2'));
    await expect(drawn('€1,500.00').fontVariantNumeric).toContain('tabular-nums');
  },
};

/** Where the sums of a row stand, from its top and its right. */
const sums = (row: HTMLElement) => {
  const room = row.getBoundingClientRect();
  return [/^1500,00/, /BTC$/].map((words) => {
    const box = within(row).getByText(words).getBoundingClientRect();
    return [box.top - room.top, room.right - box.right].map(Math.round);
  });
};

// The third line runs beside the lead to the sums' right edge, and the sums stand where they stand without it.
export const Portuguese: Story = {
  args: COMPRA,
  render: ({ last, ...args }) => (
    <div lang="pt-PT" className="flex flex-col gap-stack-lg">
      {(['w-[320px]', 'w-[280px]'] as const).map((width) => (
        <List key={width} label={width} className={width}>
          <Row {...args} last={last} />
          <Row {...args} />
        </List>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const list of canvas.getAllByRole('list')) {
      const [full, without] = within(list).getAllByRole('link') as [HTMLElement, HTMLElement];
      await expect(full).toHaveAccessibleName(
        /^2 anos e 11 meses 1500,00\s€ 15 jan\. 2024 0,03791560\sBTC 365 dias: 14 jan\. 2025$/,
      );
      await expect(sums(full)).toEqual(sums(without));
      await expect([trouble(full), trouble(without)]).toEqual([[], []]);
      const box = (words: RegExp) => within(full).getByText(words).getBoundingClientRect();
      await expect(box(/^365 dias/).left).toBeCloseTo(box(/^2 anos/).left, 0);
      await expect(box(/^365 dias/).right).toBeCloseTo(box(/BTC$/).right, 0);
      await expect(box(/^365 dias/).top).toBeGreaterThanOrEqual(box(/BTC$/).bottom - NEAR);
    }
    // Phones of 360 and 320 px leave a list 320 and 280 px: every pair stands side by side there.
    if (window.innerWidth > 371) {
      const size = (words: RegExp) => getComputedStyle(canvas.getAllByText(words)[0] as Element).fontSize;
      await expect([size(/^2 anos/), size(/^1500,00/), size(/^15 jan/)]).toEqual(['16.5px', '16.5px', '15px']);
      return;
    }
    for (const list of canvas.getAllByRole('list')) {
      const row = within(list).getAllByRole('link')[0] as HTMLElement;
      const middle = (words: RegExp) => {
        const { top, bottom } = within(row).getByText(words).getBoundingClientRect();
        return (top + bottom) / 2;
      };
      const name = list.getAttribute('aria-label') ?? '';
      await expect(middle(/^1500,00/), name).toBeCloseTo(middle(/^2 anos/), 0);
      await expect(middle(/BTC$/), name).toBeCloseTo(middle(/^15 jan/), 0);
    }
  },
};

// A coin has no lead: its name and what it is worth, the units below.
export const Coins: Story = {
  render: () => (
    <List label="Coins">
      <Row href="#btc" title="Bitcoin" value="€5,132.84" under="0.09454935 BTC" />
      <Row href="#eth" title="Ether" value="€443.36" under="0.29223423 ETH" />
    </List>
  ),
  play: async ({ canvas }) => {
    const coin = canvas.getByRole('link', { name: /^Bitcoin €5,132\.84 0\.09454935\sBTC$/ });
    canvas.getByRole('link', { name: /^Ether €443\.36 0\.29223423\sETH$/ });
    await expect(trouble(coin)).toEqual([]);
    // Nothing is kept free where a lead would stand, and the arrow stands at the right.
    const room = coin.getBoundingClientRect();
    await expect(within(coin).getByText('Bitcoin').getBoundingClientRect().left).toBeCloseTo(room.left, 0);
    await expect(coin.querySelector('svg')?.getBoundingClientRect().right).toBeCloseTo(room.right, 0);
  },
};

// A title and a value alone are lower than a finger needs: the link keeps the target's height around them.
export const OneLine: Story = {
  render: () => (
    <List label="Coins">
      <Row href="#btc" title="Bitcoin" value="€5,132.84" />
      <Row href="#purchase" lead={TWO_YEARS} title="2 years" value="€50.00" />
    </List>
  ),
  play: async ({ canvas }) => {
    const middle = (part: Element) => {
      const { top, bottom } = part.getBoundingClientRect();
      return (top + bottom) / 2;
    };
    for (const row of canvas.getAllByRole('link')) {
      await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      const parts = [/^Bitcoin|^2 years/, /^€/].map((words) => within(row).getByText(words));
      for (const part of [...parts, ...row.querySelectorAll('.bg-age-2')])
        await expect(middle(part)).toBeCloseTo(middle(row), 1);
      await expect(trouble(row)).toEqual([]);
    }
  },
};

// The landing page's sample opens nothing: no link, no arrow and nothing that looks as if it could be pressed.
export const WithoutALink: Story = {
  render: () => (
    <List label="Sample">
      <Row lead={<span className="block h-3.5 w-19 bg-age-11" />} title="11 years" under="23 Nov 2015" value="€50.00" />
      <Row title="Bitcoin" />
    </List>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvasElement.querySelector('svg')).toBeNull();
    await expect(getComputedStyle(canvas.getByText('11 years')).cursor).toBe('auto');
    // The sum takes the room of the arrow that is not there.
    const end = canvas.getByRole('list').getBoundingClientRect().right;
    await expect(canvas.getByText('€50.00').getBoundingClientRect().right).toBeCloseTo(end, 0);
  },
};

const STATES = [
  ['At rest', undefined],
  ['Under a pointer', 'hover'],
  ['Pressed', 'hover active'],
  ['With the focus ring', 'focus-visible'],
] as const;

export const States: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-stack-lg">
      {STATES.map(([state]) => (
        <div key={state} className="flex flex-col gap-stack-xs">
          <p className="text-fine text-ink-3">{state}</p>
          <List label={state}>
            <Row {...PURCHASE} />
          </List>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const row = (state: string) => within(canvas.getByRole('list', { name: state })).getByRole('link');
    for (const [state, shown] of STATES) if (shown !== undefined) row(state).dataset['shown'] = shown;
    const drawn = (state: string) => getComputedStyle(row(state));
    const title = (state: string) => getComputedStyle(within(row(state)).getByText('2 years, 11 months'));

    await expect([drawn('At rest').textDecorationLine, title('At rest').textDecorationLine]).toEqual(['none', 'none']);
    await expect([
      title('Under a pointer').textDecorationLine,
      title('Under a pointer').textDecorationThickness,
    ]).toEqual(['underline', '1.5px']);
    await expect(drawn('Under a pointer').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(drawn('Pressed').backgroundColor).toBe(token('--wash'));
    // The wash runs 10 px past both sides.
    await expect(drawn('Pressed').boxShadow).toContain(`${token('--wash')} -10px 0px 0px 0px`);
    await expect(drawn('Pressed').boxShadow).toContain(`${token('--wash')} 10px 0px 0px 0px`);
    await expect(drawn('With the focus ring').outlineStyle).toBe('solid');
  },
};

const WORDY = { ...COMPRA, title: '8 anos e 11 meses', under: 'Custo, disponibilidade e alterações' };

// Lists as wide and as narrow as a page may give them, one of them in a column that does not stretch it.
export const Parents: Story = {
  render: () => (
    <div lang="pt-PT" className="flex flex-col gap-stack-lg">
      {(['w-[320px]', 'w-[280px]'] as const).map((width) => (
        <List key={width} label={width} className={width}>
          <Row {...COMPRA} />
          <Row {...WORDY} />
        </List>
      ))}
      <div className="grid grid-cols-2 gap-stack-md">
        {['left', 'right'].map((side) => (
          <List key={side} label={side}>
            <Row {...COMPRA} />
            <Row title="Bitcoin" value={<>5132,84&nbsp;€</>} under="0,09454935 BTC" href="#btc" />
          </List>
        ))}
      </div>
      <div className="w-[220px] bg-wash p-stack-md">
        <List label="card">
          <Row {...COMPRA} />
          <Row {...WORDY} />
        </List>
      </div>
      <div className="flex flex-col items-start">
        <List label="not stretched">
          <Row {...COMPRA} />
          <Row {...WORDY} />
        </List>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const list of canvas.getAllByRole('list')) {
      const name = list.getAttribute('aria-label') ?? '';
      const rows = within(list).getAllByRole('link');
      await expect(rows.map(trouble), name).toEqual([[], []]);
      // The sums of a list end on one line, whatever stands at their left.
      const ends = rows.map((row) => Math.round(within(row).getByText(/€$/).getBoundingClientRect().right));
      await expect(new Set(ends).size, name).toBe(1);
    }
  },
};

/** Units that are wider than a whole line when the text is large. */
const LONG = ['125,03791560 SOL', '1250,03791560 LINK'];

// The list of a 320 px phone. The page's sides grow with the text, so it is 280 px wide, and 240 px with text at 200 %:
// what does not fit side by side goes below, and only units wider than a whole line break, before their code.
export const LargeText: Story = {
  // The play sets the size, since the preview's text-size toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div lang="pt-PT" className="w-[calc(320px-2.5rem)]">
      <List label="Compras">
        <Row {...COMPRA} />
        <Row href="#btc" title="Bitcoin" value={<>5132,84&nbsp;€</>} under="0,09454935 BTC" />
        {LONG.map((units) => (
          <Row key={units} {...COMPRA} valueUnder={units} />
        ))}
        {LONG.map((units) => (
          <Row key={units} href="#coin" title="Moeda" value={<>5132,84&nbsp;€</>} under={units} />
        ))}
        <Row {...COMPRA} valueUnder="125000000,03791560 SHIB" />
      </List>
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list');
    for (const [size, width] of [
      ['100%', 280],
      ['200%', 240],
    ] as const) {
      document.documentElement.style.fontSize = size;
      await expect(list.getBoundingClientRect().width, size).toBe(width);
      const rows = within(list).getAllByRole('link');
      await expect(rows.slice(0, -1).flatMap(trouble), size).toEqual([]);
      // The number of the last row is wider than a whole line itself. It has to break, and stays in the row.
      await expect(rows.slice(-1).flatMap(astray), size).toEqual([]);
      await expect(list.scrollWidth, size).toBeLessThanOrEqual(list.clientWidth);
    }
  },
};
