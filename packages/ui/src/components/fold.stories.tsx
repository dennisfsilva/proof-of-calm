import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { onPaper, showStates, token } from '#lib/states.testing';
import { cn } from '#lib/utils';
import { Fold } from './fold';

const meta = {
  title: 'Components/Fold',
  component: Fold,
  args: { title: 'I bought years ago. Do I need every purchase?' },
  beforeEach: showStates,
} satisfies Meta<typeof Fold>;

export default meta;
type Story = StoryObj<typeof meta>;

const part = <Kind extends Element = HTMLElement>(found: Kind | null | undefined) => found as Kind;
/** The line that opens a fold, by its words: a `<summary>` has no role that every tool agrees on. */
const opener = (canvas: ReturnType<typeof within>, words: string) => part(canvas.getByText(words).closest('summary'));
const foldOf = (summary: HTMLElement) => summary.parentElement as HTMLDetailsElement;
const chevron = (summary: HTMLElement) => getComputedStyle(part(summary.querySelector('svg'))).rotate;
const box = (element: Element) => element.getBoundingClientRect();

export const Line: Story = {
  render: (args) => (
    <>
      <Fold {...args}>
        <p>
          Begin with the ones you remember. The day and what you paid are enough: the units are worked out from that
          day’s closing price and marked as an estimate until you type the real figure. If that day has no price, you
          type the units.
        </p>
        <p>
          If you bought at Kraken or Trade Republic, <a href="#import">import their file</a> instead.
        </p>
      </Fold>
      <Fold title="Already in your record" aside="36" open>
        <p>Same day, coin, amount and units. They are not added again.</p>
      </Fold>
    </>
  ),
  play: async ({ canvas }) => {
    const summary = opener(canvas, 'I bought years ago. Do I need every purchase?');
    const fold = foldOf(summary);
    const link = part(fold.querySelector('a'));
    // Closed, nothing in it can be seen or reached.
    await expect(fold.open).toBe(false);
    await expect(link.checkVisibility()).toBe(false);
    link.focus();
    await expect(link).not.toHaveFocus();
    await userEvent.tab();
    await expect(summary).toHaveFocus();

    // Enter and Space are the browser's own here, and a play's keys do not reach them: a click stands for them.
    await userEvent.click(summary);
    await expect(fold.open).toBe(true);
    await expect(link.checkVisibility()).toBe(true);
    await waitFor(() => expect(chevron(summary)).toBe('180deg'));
    link.focus();
    await expect(link).toHaveFocus();

    // The drawn text: quiet, 32 px free at the right, 12 px below, its links in ink.
    const [first] = fold.querySelectorAll('p') as unknown as [HTMLElement];
    const { color, paddingRight, paddingBottom } = getComputedStyle(first);
    await expect([color, paddingRight, paddingBottom]).toEqual([token('--ink-2'), '32px', '12px']);
    await expect(getComputedStyle(link).color).toBe(token('--ink'));

    await userEvent.click(summary);
    await expect(fold.open).toBe(false);

    // Open from the start, with a count beside its title.
    const counted = opener(canvas, 'Already in your record');
    await expect(foldOf(counted).open).toBe(true);
    await expect(box(counted).height).toBeCloseTo(52, 1);
    await expect(getComputedStyle(within(counted).getByText('36')).color).toBe(token('--ink-2'));
  },
};

const ON_THIS_PAGE = ['Who provides it', 'What it is and is not', 'Age', 'Where it is not available', 'Your record'];

// The index of a long page: what is no paragraph stands in the fold as it is, over the whole width.
export const IndexOfAPage: Story = {
  render: () => (
    <Fold title="On this page" open className="border-b">
      <nav aria-label="On this page">
        <ol className="pb-2">
          {ON_THIS_PAGE.map((name) => (
            <li key={name}>
              <a href="#section" className="flex min-h-target items-center py-1.25 leading-[1.3] no-underline">
                {name}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </Fold>
  ),
  play: async ({ canvas }) => {
    const links = within(canvas.getByRole('navigation', { name: 'On this page' })).getAllByRole('link');
    await expect(links.map((link) => link.textContent)).toEqual(ON_THIS_PAGE);
    const fold = foldOf(opener(canvas, 'On this page'));
    for (const link of links) {
      await expect(getComputedStyle(link).color).toBe(token('--ink'));
      await expect(box(link).width).toBeCloseTo(box(fold).width, 1);
      await expect(box(link).height).toBeGreaterThanOrEqual(43.9);
    }
    await expect(fold.lastElementChild?.tagName).toBe('NAV');
  },
};

export const Small: Story = {
  render: () => (
    <Fold shape="small" title="Conditions and source" open>
      <p>
        A sale that this rule leaves untaxed is still declared, in Anexo G1. One line of its instructions says “more
        than 365 days”; its table and the Code say “365 or more”.
      </p>
      <p>Checked 24 December 2026.</p>
    </Fold>
  ),
  play: async ({ canvas }) => {
    const summary = opener(canvas, 'Conditions and source');
    await expect(box(summary).height).toBeCloseTo(44, 1);
    await expect(getComputedStyle(summary).fontWeight).toBe('600');
    // The arrow comes before the words.
    const words = document.createRange();
    words.selectNodeContents(canvas.getByText('Conditions and source'));
    await expect(box(part(summary.querySelector('svg'))).right).toBeLessThanOrEqual(words.getBoundingClientRect().left);
    const { color, fontSize, paddingBottom } = getComputedStyle(canvas.getByText('Checked 24 December 2026.'));
    await expect([color, fontSize, paddingBottom]).toEqual([token('--ink-2'), '15px', '10px']);
  },
};

// A sheet cannot be tapped: a line stands open there without its arrow, and a small one stays as the reader left it.
export const OnPaper: Story = {
  beforeEach: onPaper,
  render: () => (
    <>
      <Fold title="How do I move to another device?">
        <p>Download a copy, open the app on the other device and restore it there.</p>
      </Fold>
      <Fold shape="small" title="Conditions and source">
        <p>Checked 24 December 2026.</p>
      </Fold>
    </>
  ),
  play: async ({ canvas }) => {
    const question = opener(canvas, 'How do I move to another device?');
    const answer = canvas.getByText(/^Download a copy/);
    await expect(foldOf(question).open).toBe(false);
    await expect(answer.checkVisibility()).toBe(true);
    await expect(box(foldOf(question)).height).toBeGreaterThanOrEqual(box(question).height + box(answer).height);
    await expect(getComputedStyle(part(question.querySelector('svg'))).display).toBe('none');
    // The question and its answer share a sheet.
    await expect(getComputedStyle(foldOf(question)).breakInside).toBe('avoid');
    const small = opener(canvas, 'Conditions and source');
    await expect(canvas.getByText('Checked 24 December 2026.').checkVisibility()).toBe(false);
    await expect(getComputedStyle(part(small.querySelector('svg'))).display).not.toBe('none');
  },
};

const TABLE = [
  ['2024', '3945,14', '3963,83'],
  ['2025', '1150,00', '662,89'],
  ['2026', '1100,00', '949,48'],
] as const;

const Years = () => (
  <table className="nums w-full text-right">
    <caption className="sr-only">Investido e valor de hoje, por ano de compra</caption>
    <thead>
      <tr>
        <th scope="col" className="text-left">
          Ano
        </th>
        <th scope="col">Investido</th>
        <th scope="col">Valor hoje</th>
      </tr>
    </thead>
    <tbody>
      {TABLE.map(([year, invested, worth]) => (
        <tr key={year}>
          <th scope="row" className="text-left">
            {year}
          </th>
          <td>{invested}&nbsp;€</td>
          <td>{worth}&nbsp;€</td>
        </tr>
      ))}
    </tbody>
  </table>
);

// Under the chart: the quiet one, with a table that keeps its own look. It stands clear of the page's corner: a test
// has no margin there, and Chromium in CI may rest a pointer on it, under which the quiet one is in ink.
export const SmallAndQuiet: Story = {
  render: () => (
    <div lang="pt-PT" className="p-stack-md">
      <Fold shape="small" quiet title="Ver em tabela">
        <Years />
      </Fold>
    </div>
  ),
  play: async ({ canvas }) => {
    const summary = opener(canvas, 'Ver em tabela');
    await expect(box(summary).height).toBeCloseTo(44, 1);
    await expect([getComputedStyle(summary).fontWeight, getComputedStyle(summary).color]).toEqual([
      '500',
      token('--ink-2'),
    ]);
    await expect(canvas.queryByRole('table')?.checkVisibility()).not.toBe(true);
    await userEvent.click(summary);
    const table = canvas.getByRole('table', { name: 'Investido e valor de hoje, por ano de compra' });
    await expect(box(table).width).toBeCloseTo(box(foldOf(summary)).width, 1);
    await expect(getComputedStyle(within(table).getByRole('columnheader', { name: 'Ano' })).color).toBe(token('--ink'));
  },
};

const SHAPES = [
  ['Line', {}],
  ['Small', { shape: 'small' }],
  ['Small and quiet', { shape: 'small', quiet: true }],
] as const;
const STATES = [
  ['At rest', undefined],
  ['Under a pointer', 'hover'],
  ['With the focus ring', 'focus-visible'],
] as const;

export const States: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-stack-lg">
      {SHAPES.map(([shape, props]) => (
        <section key={shape} aria-label={shape} className="flex flex-col gap-stack-xs">
          {STATES.map(([state]) => (
            <Fold key={state} title={`${shape}: ${state.toLowerCase()}`} {...props}>
              <p>Checked 24 December 2026.</p>
            </Fold>
          ))}
        </section>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [shape] of SHAPES) {
      const summaries = STATES.map(([state, shown]) => {
        const summary = opener(canvas, `${shape}: ${state.toLowerCase()}`);
        if (shown !== undefined) summary.dataset['shown'] = shown;
        return summary;
      }) as [HTMLElement, HTMLElement, HTMLElement];
      const [rest, hover, focused] = summaries.map((summary) => getComputedStyle(summary)) as [
        CSSStyleDeclaration,
        CSSStyleDeclaration,
        CSSStyleDeclaration,
      ];
      await expect(rest.cursor).toBe('pointer');
      await expect(focused.outlineStyle).toBe('solid');
      const line = (index: 0 | 1) =>
        getComputedStyle(canvas.getByText(summaries[index].textContent.trim())).textDecorationLine;
      await expect([line(0), line(1)]).toEqual(['none', shape === 'Line' ? 'underline' : 'none']);
      await expect([rest.color, hover.color]).toEqual([
        token(shape === 'Small and quiet' ? '--ink-2' : '--ink'),
        token('--ink'),
      ]);
    }
  },
};

// Opening a fold turns its own arrow and no other, inside it or around it.
export const Nested: Story = {
  render: () => (
    <Fold title="What does “invested” mean?" open>
      <p>What you paid, fees included, for the purchases you still hold.</p>
      <Fold shape="small" title="Conditions and source">
        <p>Checked 24 December 2026.</p>
      </Fold>
    </Fold>
  ),
  play: async ({ canvas }) => {
    const outer = opener(canvas, 'What does “invested” mean?');
    const inner = opener(canvas, 'Conditions and source');
    await expect([chevron(outer), chevron(inner)]).toEqual(['180deg', 'none']);
    await userEvent.click(inner);
    await waitFor(() => expect([chevron(outer), chevron(inner)]).toEqual(['180deg', '180deg']));
    await userEvent.click(outer);
    await waitFor(() => expect([chevron(outer), chevron(inner)]).toEqual(['none', '180deg']));
  },
};

const PLACES = [
  ['stretching', 'flex flex-col'],
  ['not stretching', 'flex flex-col items-start'],
  ['in a row', 'flex flex-row gap-stack-md'],
  ['card', 'w-[180px] bg-wash p-stack-md'],
] as const;
const LONG = 'Compro há anos. Tenho de escrever tudo?';

/** A summary's words stand inside it and clear of its arrow. */
const clear = (summary: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(part(summary.querySelector('span')));
  const arrow = box(part(summary.querySelector('svg')));
  const room = box(summary);
  return [...range.getClientRects()].every(
    (line) =>
      line.left >= room.left - 0.5 &&
      line.right <= room.right + 0.5 &&
      (line.right <= arrow.left + 0.5 || line.left >= arrow.right - 0.5),
  );
};

/** How many lines a title takes, and which of its words stand in two pieces. */
const linesOf = (summary: HTMLElement) => {
  const words = part(summary.querySelector('span')).firstChild as Text;
  const range = document.createRange();
  range.selectNodeContents(words);
  const lines = new Set([...range.getClientRects()].map((line) => Math.round(line.top))).size;
  const pieces = [...words.data.matchAll(/\S+/g)].flatMap(({ 0: word, index }) => {
    range.setStart(words, index);
    range.setEnd(words, index + word.length);
    return range.getClientRects().length > 1 ? [word] : [];
  });
  return { lines, pieces };
};

// A line fills its place and a small one is as wide as its words, whatever the parent does with its children. A long
// title breaks beside the arrow, and a short one stays on one line where it has the room.
export const Parents: Story = {
  render: () => (
    <div lang="pt-PT" className="flex flex-col gap-stack-lg">
      {PLACES.map(([place, layout]) => (
        <section key={place} aria-label={place} className={layout}>
          <Fold title={LONG}>
            <p>Verificado a 24 de dezembro de 2026.</p>
          </Fold>
          <Fold shape="small" title="Condições e fonte">
            <p>Verificado a 24 de dezembro de 2026.</p>
          </Fold>
        </section>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [place] of PLACES) {
      const section = canvas.getByRole('region', { name: place });
      const here = within(section);
      const line = opener(here, LONG);
      const small = opener(here, 'Condições e fonte');
      await expect([clear(line), clear(small)], place).toEqual([true, true]);
      await expect([linesOf(line).pieces, linesOf(small).pieces], place).toEqual([[], []]);
      if (place !== 'in a row') await expect(linesOf(small).lines, place).toBe(1);
      // As far from the left side of its place as from the right one.
      const [filled, room] = [box(foldOf(line)), box(section)];
      if (place !== 'in a row') await expect(filled.left - room.left, place).toBeCloseTo(room.right - filled.right, 0);
      if (place !== 'card') await expect(box(small).width, place).toBeLessThan(200);
      await expect(section.scrollWidth, place).toBeLessThanOrEqual(section.clientWidth);
    }
  },
};

// The narrowest phone's column with text at 200 %, and two cards in it that are narrower still.
export const LargeText: Story = {
  // The play sets the size, since the preview's text-size toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div lang="pt-PT" data-testid="column" className="w-[280px]">
      <Fold title={LONG} open>
        <p>O último fecho diário, na divisa do teu registo.</p>
      </Fold>
      <Fold title="Já no teu registo" aside="36" />
      <Fold shape="small" title="Condições e fonte" open>
        <p>Verificado a 24 de dezembro de 2026.</p>
      </Fold>
      {['', 'flex flex-col items-start'].map((layout) => (
        <div key={layout} data-testid="card" className={cn('w-[180px] bg-wash p-stack-md', layout)}>
          <Fold shape="small" title="Condições e fonte" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const column = canvas.getByTestId('column');
    for (const size of ['100%', '200%']) {
      document.documentElement.style.fontSize = size;
      await expect([...column.querySelectorAll('summary')].map(clear), size).toEqual([true, true, true, true, true]);
      for (const place of [column, ...canvas.getAllByTestId('card')])
        await expect(place.scrollWidth, size).toBeLessThanOrEqual(place.clientWidth);
    }
  },
};

export const Portuguese: Story = {
  render: () => (
    <div lang="pt-PT">
      <Fold title={LONG} open>
        <p>
          Se compraste na Kraken ou na Trade Republic, <a href="#importar">importa o ficheiro delas</a>.
        </p>
      </Fold>
      <Fold shape="small" title="Condições e fonte" open>
        <p>Verificado a 24 de dezembro de 2026.</p>
      </Fold>
    </div>
  ),
  play: async ({ canvas }) => {
    canvas.getByRole('link', { name: 'importa o ficheiro delas' });
    await userEvent.click(opener(canvas, LONG));
    await expect(foldOf(opener(canvas, LONG)).open).toBe(false);
    await expect(foldOf(opener(canvas, 'Condições e fonte')).open).toBe(true);
  },
};
