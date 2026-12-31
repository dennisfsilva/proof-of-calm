import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, userEvent, within } from 'storybook/test';
import { onPaper, showStates, token } from '#lib/states.testing';
import { cn } from '#lib/utils';
import { contrast, rgbToLinear } from '../../test/colour';
import { TickRow, type TickRowProps } from './tick-row';

// The words follow the approved drawing's list What to keep, some of them shorter (docs/design-reference/js/tools.js).
const PURCHASE = [
  ['The day', 'The 365 days are counted from it.'],
  ['What you paid, in euros', 'A gain or a loss is measured against it.'],
  ['The fee', 'It can be deducted if it was necessary and was really paid.'],
  ['The units', 'A sale may take only part of a purchase.'],
  ['The exchange or the wallet', 'Each exchange counts on its own: the oldest there go first.'],
] as const;
const COMPRA = [
  ['O histórico completo, desde o primeiro dia', 'Numa venda saem primeiro as compras mais antigas.'],
  ['Também das corretoras que já não usas', 'E antes de fechares uma conta: depois pode não haver como entrar.'],
  ['As unidades', 'Staking, recompensas e ofertas têm regras próprias.'],
  [
    'O dia, os euros que recebeste, a comissão, as unidades e o sítio',
    'Também depois dos 365 dias: uma venda que não paga IRS declara-se na mesma, no Anexo\u00a0G1.',
  ],
] as const;

type ListProps = Omit<TickRowProps, 'name' | 'detail'> & {
  rows: readonly (readonly [string, string])[];
  lang?: string;
};

/** The caller's part: the list, its name and the line under its last row. */
const List = ({ rows, lang, ...props }: ListProps) => (
  <ul aria-label="List" lang={lang} className="border-line border-b">
    {rows.map(([name, detail]) => (
      <li key={name}>
        <TickRow name={name} detail={detail} {...props} />
      </li>
    ))}
  </ul>
);

const meta = {
  title: 'Components/TickRow',
  component: TickRow,
  args: { name: 'The day', detail: 'The 365 days are counted from it.' },
} satisfies Meta<typeof TickRow>;

export default meta;
type Story = StoryObj<typeof meta>;

const part = (input: HTMLElement, name: 'box' | 'check') =>
  (input.closest('label') as HTMLElement).querySelector(name === 'box' ? '[data-slot=tick-row-box]' : 'svg') as Element;
const rowOf = (input: HTMLElement) => input.closest('label') as HTMLElement;
const rect = (element: Element) => element.getBoundingClientRect();
const px = (length: string) => Number(length.replace('px', ''));
/** How a row says that it is ticked: the check is there or it is not, whatever the colours are. */
const marked = (input: HTMLElement) => part(input, 'check').checkVisibility({ visibilityProperty: true });

export const OneRow: Story = {
  play: async ({ canvas }) => {
    const tick = canvas.getByRole('checkbox', { name: 'The day' });
    // The reason follows the state and is no part of the name.
    await expect(tick).toHaveAccessibleName('The day');
    await expect(tick).toHaveAccessibleDescription('The 365 days are counted from it.');
    // A browser that fills the page in again after a reload would bring back ticks the page calls lost.
    await expect(tick).toHaveAttribute('autocomplete', 'off');
    await expect([(tick as HTMLInputElement).checked, marked(tick)]).toEqual([false, false]);

    // Every word is a place to press, and so is the empty end of the row.
    await userEvent.click(canvas.getByText('The day'));
    await expect([(tick as HTMLInputElement).checked, marked(tick)]).toEqual([true, true]);
    await userEvent.click(canvas.getByText('The 365 days are counted from it.'));
    await expect([(tick as HTMLInputElement).checked, marked(tick)]).toEqual([false, false]);
    const { right, top, height } = rect(rowOf(tick));
    await expect(rowOf(tick).contains(document.elementFromPoint(right - 2, top + height / 2))).toBe(true);
    await expect(getComputedStyle(rowOf(tick)).cursor).toBe('pointer');
  },
};

// The real keys: the ring is the browser's own answer to them, and it stands around the box.
export const Keys: Story = {
  render: () => <List rows={PURCHASE} />,
  play: async ({ canvas }) => {
    const { userEvent: keys } = await import('vitest/browser');
    const [first, second] = canvas.getAllByRole('checkbox') as [HTMLInputElement, HTMLInputElement];
    const ring = (input: HTMLElement) => getComputedStyle(part(input, 'box')).outlineStyle;
    await expect(ring(first)).toBe('none');
    first.focus();
    await keys.keyboard('{Tab}');
    await expect(second).toHaveFocus();
    await expect([ring(first), ring(second)]).toEqual(['none', 'solid']);
    const { outlineWidth, outlineOffset, outlineColor } = getComputedStyle(part(second, 'box'));
    await expect([outlineOffset, outlineColor]).toEqual(['2px', token('--ink')]);
    await expect(px(outlineWidth)).toBeGreaterThanOrEqual(2);
    await keys.keyboard('[Space]');
    await expect([first.checked, second.checked, marked(second)]).toEqual([false, true, true]);
    await keys.keyboard('[Space]');
    await expect([second.checked, marked(second)]).toEqual([false, false]);
  },
};

export const ListOfRows: Story = {
  render: () => <List rows={PURCHASE} />,
  play: async ({ canvas }) => {
    const ticks = canvas.getAllByRole('checkbox') as HTMLInputElement[];
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    for (const [at, [name, detail]] of PURCHASE.entries()) {
      const tick = ticks[at] as HTMLInputElement;
      await expect(tick).toHaveAccessibleName(name);
      await expect(tick).toHaveAccessibleDescription(detail);
      const row = getComputedStyle(rowOf(tick));
      await expect([row.borderTopWidth, row.borderTopColor]).toEqual(['1px', token('--line')]);
    }
    // One tick is one row's.
    await userEvent.click(canvas.getByText('The fee'));
    await expect(ticks.map((tick) => tick.checked)).toEqual([false, false, true, false, false]);
    await expect(ticks.map(marked)).toEqual([false, false, true, false, false]);
  },
};

// The row is at least 44 px high without a reason and in the small step too, and so is the box itself, which a screen
// reader on a phone finds by touch.
export const Target: Story = {
  render: () => (
    <>
      <TickRow name="The fee" />
      <TickRow name="The units" className="text-small" />
    </>
  ),
  play: async ({ canvas }) => {
    for (const tick of canvas.getAllByRole('checkbox')) {
      await expect(tick).not.toHaveAttribute('aria-describedby');
      await expect(rect(rowOf(tick)).height).toBeGreaterThanOrEqual(44);
      await expect([rect(tick).width, rect(tick).height]).toEqual([44, 44]);
      const [box, room] = [rect(part(tick, 'box')), rect(rowOf(tick))];
      await expect([box.width, box.height]).toEqual([24, 24]);
      const [x, y] = [box.left + 12, box.top + 12];
      await expect(document.elementFromPoint(x, y)).toBe(tick);
      await expect(rect(tick).top).toBeGreaterThanOrEqual(room.top);
      await expect(rect(tick).bottom).toBeLessThanOrEqual(room.bottom);
    }
  },
};

const STATES = [
  ['Not ticked', false, undefined],
  ['Ticked', true, undefined],
  ['Not ticked, with the focus ring', false, 'focus-visible'],
  ['Ticked, with the focus ring', true, 'focus-visible'],
] as const;

export const States: Story = {
  beforeEach: showStates,
  render: () => (
    <div>
      {STATES.map(([name, ticked, shown]) => (
        <TickRow key={name} name={name} defaultChecked={ticked} data-shown={shown} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [name, ticked, shown] of STATES) {
      const tick = canvas.getByRole('checkbox', { name });
      const { backgroundColor, borderColor, color, outlineStyle } = getComputedStyle(part(tick, 'box'));
      await expect(marked(tick), name).toBe(ticked);
      await expect(borderColor, name).toBe(token(ticked ? '--ink' : '--line-2'));
      if (ticked) await expect([backgroundColor, color], name).toEqual([token('--ink'), token('--on-ink')]);
      await expect(outlineStyle, name).toBe(shown ? 'solid' : 'none');
    }
  },
};

const onWhite = (colour: string) => contrast(rgbToLinear(colour), rgbToLinear('rgb(255, 255, 255)'));

// Browsers leave backgrounds out on paper, where a check in the colour of the page would be lost. What is left stands
// on white, whatever the screen wears, so each part is measured against white and not against a token.
export const OnPaper: Story = {
  beforeEach: onPaper,
  render: () => (
    <div>
      <TickRow name="The day" detail="The 365 days are counted from it." defaultChecked />
      <TickRow name="The fee" />
    </div>
  ),
  play: async ({ canvas }) => {
    const [ticked, open] = canvas.getAllByRole('checkbox') as [HTMLElement, HTMLElement];
    const box = getComputedStyle(part(ticked, 'box'));
    await expect(box.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect([marked(ticked), marked(open)]).toEqual([true, false]);
    // A smaller row, which no sheet cuts, with its box and its reason in ink.
    await expect([box.width, box.height]).toEqual(['16px', '16px']);
    await expect(getComputedStyle(rowOf(ticked)).breakInside).toBe('avoid');
    await expect(getComputedStyle(canvas.getByText('The 365 days are counted from it.')).color).toBe(token('--ink'));
    await expect(onWhite(box.color), 'the check').toBeGreaterThanOrEqual(3);
    await expect(onWhite(box.borderTopColor), 'the edge, ticked').toBeGreaterThanOrEqual(3);
    const { borderTopColor } = getComputedStyle(part(open, 'box'));
    await expect(onWhite(borderTopColor), 'the edge, not ticked').toBeGreaterThanOrEqual(3);
    await expect(borderTopColor).toBe(token('--ink'));
    for (const words of ['The day', 'The 365 days are counted from it.', 'The fee'])
      await expect(onWhite(getComputedStyle(canvas.getByText(words)).color), words).toBeGreaterThanOrEqual(4.5);
  },
};

// A page of the site has no script at all: what the server wrote ticks by itself, with its name and its reason.
export const WithoutAScript: Story = {
  render: () => <div data-testid="page" />,
  play: async ({ canvas }) => {
    const page = canvas.getByTestId('page');
    page.innerHTML = renderToStaticMarkup(<List rows={PURCHASE} />);
    const tick = within(page).getByRole('checkbox', { name: 'The units' }) as HTMLInputElement;
    await expect(tick).toHaveAccessibleDescription('A sale may take only part of a purchase.');
    await userEvent.click(within(page).getByText('The units'));
    await expect([tick.checked, marked(tick)]).toEqual([true, true]);
    await expect(within(page).getAllByRole('checkbox', { checked: true })).toEqual([tick]);
  },
};

// Two lists on one page that the server wrote apart would share the ids React makes: an id of the caller parts them.
export const NamedByTheCaller: Story = {
  render: () => (
    <>
      <p id="rule">In Portugal, the tax rule counts the days too.</p>
      <TickRow id="k-1-0" name="The day" detail="The 365 days are counted from it." aria-describedby="rule" />
    </>
  ),
  play: async ({ canvas }) => {
    const tick = canvas.getByRole('checkbox', { name: 'The day' });
    await expect(tick.id).toBe('k-1-0');
    await expect(document.getElementById('k-1-0-name')).toHaveTextContent('The day');
    await expect(tick).toHaveAccessibleDescription(
      'In Portugal, the tax rule counts the days too. The 365 days are counted from it.',
    );
  },
};

/** The words of a row that stand in two pieces, and whether all of them stand inside the row and clear of the box. */
const wordsOf = (input: HTMLElement) => {
  const room = rect(rowOf(input));
  const { right } = rect(part(input, 'box'));
  const texts = [...rowOf(input).querySelectorAll('[id]')].flatMap((words) =>
    words.firstChild instanceof Text ? [words.firstChild] : [],
  );
  const range = document.createRange();
  const found = texts.flatMap((text) =>
    [...text.data.matchAll(/\S+/g)].map(({ 0: word, index }) => {
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      return { word, lines: [...range.getClientRects()] };
    }),
  );
  return {
    count: found.length,
    broken: found.filter(({ lines }) => lines.length > 1).map(({ word }) => word),
    outside: found
      .filter(({ lines }) => lines.some((line) => line.left < right || line.right > room.right + 0.5))
      .map(({ word }) => word),
  };
};

const setText = (size: string) => {
  document.documentElement.style.fontSize = size;
};
const asBefore = () => () => setText('');

// The 240 px that a phone of 320 px leaves a list with text at 200 %, where the page's side grows with the text, and
// the 280 px it leaves one at 100 %. The larger step is the one the list What to keep takes.
export const LargeText: Story = {
  // The play sets the size, since the preview's text-size toolbar sets its own when the story mounts.
  beforeEach: asBefore,
  render: () => (
    <div data-testid="column">
      <List lang="pt-PT" rows={COMPRA} className="text-lead" />
    </div>
  ),
  play: async ({ canvas }) => {
    const column = canvas.getByTestId('column');
    const ticks = canvas.getAllByRole('checkbox');
    await document.fonts.ready;
    for (const [size, width] of [
      ['100%', '280px'],
      ['200%', '240px'],
    ] as const) {
      setText(size);
      column.style.width = width;
      for (const tick of ticks) {
        const { count, broken, outside } = wordsOf(tick);
        await expect(count, size).toBeGreaterThan(5);
        await expect([broken, outside], size).toEqual([[], []]);
        // The box stays beside the first line, whatever its size.
        const line = rect(rowOf(tick).querySelector('[id$=-name]') as Element).top;
        const middle = rect(part(tick, 'box')).top + 12;
        const half = px(getComputedStyle(rowOf(tick)).lineHeight) / 2;
        await expect(middle, size).toBeCloseTo(line + half, 0);
      }
      await expect(column.scrollWidth, size).toBeLessThanOrEqual(column.clientWidth);
    }
    // Narrower still, a word wider than its line breaks and does not leave the row.
    column.style.width = '150px';
    const narrow = ticks.map(wordsOf);
    await expect(narrow.flatMap(({ broken }) => broken)).toContain('recompensas');
    await expect(narrow.flatMap(({ outside }) => outside)).toEqual([]);
  },
};

const PLACES = [
  ['stretching', 'flex flex-col'],
  ['not stretching', 'flex flex-col items-start'],
  ['a grid', 'grid justify-items-start'],
  ['narrow', 'w-[180px]'],
] as const;

// A row fills its place whatever the parent does with its children, so the line above it does too.
export const Parents: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      {PLACES.map(([place, layout]) => (
        <section key={place} aria-label={place} className={cn('min-w-0', layout)}>
          <TickRow name="The day" detail="The 365 days are counted from it." />
          <TickRow name="The fee" />
        </section>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [place] of PLACES) {
      const section = canvas.getByRole('region', { name: place });
      for (const tick of within(section).getAllByRole('checkbox')) {
        await expect(rect(rowOf(tick)).width, place).toBeCloseTo(rect(section).width, 0);
        await expect(wordsOf(tick), place).toMatchObject({ broken: [], outside: [] });
      }
      await expect(section.scrollWidth, place).toBeLessThanOrEqual(section.clientWidth);
    }
  },
};
