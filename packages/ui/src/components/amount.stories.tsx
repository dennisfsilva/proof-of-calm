import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactNode, useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import { cn } from '#lib/utils';
import { ActionButton } from './action-button';
import { Amount, AmountsHidden, Steady } from './amount';
import { Row } from './row';

// The words are the approved drawing's: Home's (docs/design-reference/js/parts.js), a sale's and a fact's (js/more.js).

type Lang = 'en' | 'pt-PT';
type Say = (hidden: boolean) => ReactNode;

const WORD = { en: 'hidden', 'pt-PT': 'oculto' };

/** The formatter holds an amount together with no-break spaces. */
const joined = (amount: string) => amount.replaceAll(' ', String.fromCharCode(0xa0));
const Sum = ({ children, units = false }: { children: string; units?: boolean }) => (
  <Amount units={units}>{joined(children)}</Amount>
);
const Bold = ({ children }: { children: ReactNode }) => <b className="font-strong">{children}</b>;

const home = {
  en:
    (diff: string, percent: string, invested: string): Say =>
    (hidden) =>
      hidden ? (
        <>
          You have invested <Sum>{invested}</Sum> over 27 purchases since January 2024.
        </>
      ) : (
        <>
          <Bold>
            <Sum>{diff}</Sum> less
          </Bold>{' '}
          (<Sum>{percent}</Sum>) than the <Sum>{invested}</Sum> you have invested over 27 purchases since January 2024.
        </>
      ),
  pt:
    (diff: string, percent: string, invested: string): Say =>
    (hidden) =>
      hidden ? (
        <>
          Investiste <Sum>{invested}</Sum> em 27 compras desde janeiro de 2024.
        </>
      ) : (
        <>
          São{' '}
          <Bold>
            <Sum>{diff}</Sum> a menos
          </Bold>{' '}
          (<Sum>{percent}</Sum>) do que os <Sum>{invested}</Sum> que investiste em 27 compras desde janeiro de 2024.
        </>
      ),
};

const saleOf =
  (sold: string, got: string) =>
  (units: string, sum: string): Say =>
  () => (
    <>
      {sold}{' '}
      <Bold>
        <Sum>{units}</Sum>
      </Bold>{' '}
      {got}{' '}
      <Bold>
        <Sum>{sum}</Sum>
      </Bold>
      .
    </>
  );
const sale = {
  en: saleOf('You sold', 'on 14 August 2025, at Kraken, and got'),
  pt: saleOf('Vendeste', 'a 14 de agosto de 2025, na Kraken, e recebeste'),
};

const HOME = home.en('€618.94', '−10.0 %', '€6,195.14');
const INICIO = home.pt('618,94 €', '−10,0 %', '6195,14 €');
const SALE = sale.en('0.15000000 ETH', '€584.47');
const VENDA = sale.pt('0,15000000 ETH', '584,47 €');

const SAID = 'font-serif text-lead text-pretty';
const SOLD = 'font-serif text-head text-pretty';

/** Every sentence with the drawing's amounts, with the longest and with the shortest, and the longest amounts alone. */
const ALL: [lang: Lang, className: string, words: ReactNode][] = [
  ['en', SAID, <Steady say={HOME} />],
  ['pt-PT', SAID, <Steady say={INICIO} />],
  ['en', SOLD, <Steady say={SALE} />],
  ['pt-PT', SOLD, <Steady say={VENDA} />],
  ['en', SAID, <Steady say={home.en('€123,456,789.00', '−10.0 %', '€123,456,789.00')} />],
  ['pt-PT', SAID, <Steady say={home.pt('123 456 789,00 €', '−10,0 %', '123 456 789,00 €')} />],
  ['en', SOLD, <Steady say={sale.en('1250.03791560 LINK', '€123,456,789.00')} />],
  ['pt-PT', SOLD, <Steady say={sale.pt('1250,03791560 LINK', '123 456 789,00 €')} />],
  ['en', SOLD, <Steady say={sale.en('1 SOL', '€1.11')} />],
  ['pt-PT', SOLD, <Steady say={sale.pt('1 SOL', '1,11 €')} />],
  ['en', 'font-strong text-body', <Sum>€123,456,789.00</Sum>],
  ['pt-PT', 'font-strong text-body', <Sum>123 456 789,00 €</Sum>],
  // As a row has it, with a space that may break.
  ['pt-PT', 'text-small', <Amount>1250,03791560 LINK</Amount>],
  ['en', 'font-serif font-strong text-display', <Sum>€123,456,789.00</Sum>],
];

/** What no hidden page may hold, in the invisible layers either: every amount of this file has a figure from 1 to 9. */
const FIGURE = /[1-9][\d.,\s]*[.,]\d|\d[.,]\d*[1-9]/;

const meta = {
  title: 'Components/Amount',
  component: Amount,
  args: { children: '€5,576.20' },
} satisfies Meta<typeof Amount>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The top of Home. */
const Page = ({ hidden, children }: { hidden: boolean; children?: ReactNode }) => (
  <AmountsHidden hidden={hidden} word={WORD.en}>
    <div className="flex flex-col gap-stack-sm">
      <p>Your crypto is worth</p>
      <p className="font-serif font-strong text-display">
        <Sum>€5,576.20</Sum>
      </p>
      <p className={SAID}>
        <Steady say={HOME} />
      </p>
      {children}
    </div>
  </AmountsHidden>
);

const SEEN = { visibilityProperty: true };
const bars = (inside: Element) =>
  [...inside.querySelectorAll('svg:has(rect)')].filter((bar) => bar.checkVisibility(SEEN));

/** How wide a bar is, in em: it is 0.74 em high. */
const ems = (bar: Element) => {
  const { width, height } = bar.getBoundingClientRect();
  return Math.round((width / height) * 7.4) / 10;
};

/** The pieces of text and the bars that are drawn, without the word that is only read out. */
const drawn = (inside: Element) => {
  const walk = document.createTreeWalker(inside, NodeFilter.SHOW_TEXT);
  const boxes = bars(inside).map((bar) => bar.getBoundingClientRect());
  while (walk.nextNode()) {
    const parent = walk.currentNode.parentElement as Element;
    if (!parent.checkVisibility(SEEN) || parent.closest('.sr-only')) continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    boxes.push(...range.getClientRects());
  }
  return boxes;
};

/** What is drawn past the left or the right side of `box`. */
const outside = (inside: Element, box: Element) => {
  const { left, right } = box.getBoundingClientRect();
  return drawn(inside).filter((piece) => piece.left < left - 0.5 || piece.right > right + 0.5);
};

/** The large sum starts at the left of its paragraph, which is one line high, in either state. */
const largeInItsPlace = async (canvasElement: HTMLElement) => {
  const paragraph = canvasElement.querySelector('.text-display') as HTMLElement;
  const { left, height } = paragraph.getBoundingClientRect();
  await expect(height).toBeCloseTo(37.4, 1);
  await expect(drawn(paragraph)[0]?.left).toBeCloseTo(left, 0);
};

export const Shown: Story = {
  render: () => (
    <>
      <Page hidden={false} />
      <p>
        <Sum>€5,132.84</Sum>
      </p>
    </>
  ),
  play: async ({ canvas, canvasElement }) => {
    await largeInItsPlace(canvasElement);
    await expect(bars(canvasElement)).toEqual([]);
    // Outside an `AmountsHidden` a figure is text in its paragraph, with nothing around it.
    await expect(canvas.getByText('€5,132.84').tagName).toBe('P');
  },
};

export const Hidden: Story = {
  render: () => (
    <Page hidden>
      <p className={SOLD}>
        <Steady say={SALE} />
      </p>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).not.toMatch(FIGURE);
    await largeInItsPlace(canvasElement);
    const all = bars(canvasElement);
    // The large sum's bar, at 34 px: 4.6 by 0.74 of that, 0.02 below the baseline, in the colour of the words.
    const [first] = all as [SVGSVGElement];
    const { width, height } = first.getBoundingClientRect();
    const { fontSize, verticalAlign, color } = getComputedStyle(first.parentElement as Element);
    await expect([fontSize, verticalAlign]).toEqual(['34px', '-0.68px']);
    await expect(width).toBeCloseTo(156.4, 1);
    await expect(height).toBeCloseTo(25.16, 1);
    await expect(getComputedStyle(first.firstElementChild as Element).fill).toBe(color);
    // A number of units in a sentence has the same bar as a sum.
    await expect(all.map(ems)).toEqual([4.6, 4.6, 4.6, 4.6]);
  },
};

/** What a screen reader hears, with plain spaces. */
const readOut = (element: Element) => {
  const heard = element.cloneNode(true) as Element;
  for (const part of heard.querySelectorAll('[aria-hidden]')) part.remove();
  return heard.textContent?.replace(/\s/g, ' ');
};

export const Sentence: Story = {
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-stack-lg">
      {(
        [
          ['en', HOME],
          ['pt-PT', INICIO],
        ] as const
      ).flatMap(([lang, say]) =>
        [false, true].map((hidden) => (
          <AmountsHidden key={`${lang} ${hidden}`} hidden={hidden} word={WORD[lang]}>
            <p lang={lang} className={SAID}>
              <Steady say={say} />
            </p>
          </AmountsHidden>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const read = [...canvasElement.querySelectorAll('p')].map((sentence) => readOut(sentence));
    await expect(read).toEqual([
      '€618.94 less (−10.0 %) than the €6,195.14 you have invested over 27 purchases since January 2024.',
      'You have invested hidden over 27 purchases since January 2024.',
      'São 618,94 € a menos (−10,0 %) do que os 6195,14 € que investiste em 27 compras desde janeiro de 2024.',
      'Investiste oculto em 27 compras desde janeiro de 2024.',
    ]);
  },
};

type InState = (hidden: boolean) => ReactNode;

/** The same page twice, with its amounts shown and hidden, in columns of one width. */
const BothStates = ({ page }: { page: InState }) => (
  <div className="flex flex-wrap items-start gap-stack-lg">
    {[false, true].map((hidden) => (
      <div key={String(hidden)} data-column className="w-60 shrink-0">
        {page(hidden)}
      </div>
    ))}
  </div>
);

/**
 * Every sentence and every long amount, in paragraphs that fill their column and in some that are as wide as their
 * words. These need `max-w-full`, as plain text does, or an amount wider than the column runs out of it.
 */
const everything: InState = (hidden) =>
  ['', 'max-w-full'].map((narrow) => (
    <div key={narrow} className={cn('flex flex-col gap-stack-sm', narrow && 'items-start pt-stack-lg')}>
      {ALL.map(([lang, className, words], index) => (
        <AmountsHidden key={String(index)} hidden={hidden} word={WORD[lang]}>
          <p lang={lang} className={cn(className, narrow)}>
            {words}
          </p>
        </AmountsHidden>
      ))}
    </div>
  ));

type Columns = [shown: HTMLElement, hidden: HTMLElement];
const columns = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll<HTMLElement>('[data-column]')] as Columns;

/** The play sets the size, since the preview's text-size toolbar sets its own when the story mounts. */
const setTextSize = (size: '200%' | '') => {
  document.documentElement.style.fontSize = size;
};
const resetTextSize = () => () => setTextSize('');

/** What is wrong in the two columns, at every width from 240 to 700 px. */
const atEveryWidth = async (canvasElement: HTMLElement, wrong: (both: Columns) => string[]) => {
  await document.fonts.ready;
  const both = columns(canvasElement);
  const found: string[] = [];
  for (let width = 240; width <= 700; width++) {
    for (const column of both) column.style.width = `${width}px`;
    found.push(...wrong(both).map((what) => `${width} px: ${what}`));
  }
  for (const column of both) column.style.width = '';
  return found;
};

/** The paragraphs and rows that are not equally high in both states. */
const unequal = (both: Columns) => {
  const [shown, hidden] = both.map((column) =>
    [...column.querySelectorAll('p, li, dl > div')].map((part) => part.getBoundingClientRect().height),
  ) as [number[], number[]];
  return shown.flatMap((height, at) =>
    Math.abs(height - (hidden[at] ?? 0)) > 0.5 ? [`part ${at} is ${height} and ${hidden[at]} high`] : [],
  );
};

export const EquallyHigh: Story = {
  render: () => <BothStates page={everything} />,
  play: async ({ canvasElement }) => {
    await expect(await atEveryWidth(canvasElement, unequal)).toEqual([]);
  },
};

export const EquallyHighInLargeText: Story = {
  beforeEach: resetTextSize,
  render: () => <BothStates page={everything} />,
  play: async ({ canvasElement }) => {
    setTextSize('200%');
    await expect(await atEveryWidth(canvasElement, unequal)).toEqual([]);
  },
};

// The list of a 320 px phone with text at 200 %: an amount wider than its line breaks, and a bar gets narrower.
export const LargeText: Story = {
  beforeEach: resetTextSize,
  render: () => <BothStates page={everything} />,
  play: async ({ canvasElement }) => {
    setTextSize('200%');
    for (const column of columns(canvasElement)) {
      column.style.width = '240px';
      for (const sentence of column.querySelectorAll('p')) {
        await expect(outside(sentence, column), sentence.textContent ?? '').toEqual([]);
      }
      await expect(column.scrollWidth).toBeLessThanOrEqual(column.clientWidth);
    }
  },
};

/** The row of a purchase, with its amounts and with the shortest ones, which are narrower than a bar. */
const ROWS: [lang: Lang, held: string, day: string, sum: string, units: string][] = [
  ['en', '2 years, 11 months', '3 Jan 2024', '€1,500.00', '0.03791560 BTC'],
  ['en', '2 years, 11 months', '3 Jan 2024', '€50.00', '1 SOL'],
  ['pt-PT', '2 anos e 11 meses', '3 jan. 2024', '50,00 €', '1 SOL'],
];

const rows: InState = (hidden) => (
  <ul>
    {ROWS.map(([lang, held, day, sum, units]) => (
      <AmountsHidden key={sum} hidden={hidden} word={WORD[lang]}>
        <Row href="#purchase" title={held} under={day} value={<Sum>{sum}</Sum>} valueUnder={<Amount>{units}</Amount>} />
      </AmountsHidden>
    ))}
  </ul>
);

/** A figure and its bar end at the right of their line. */
const atTheRight = async (values: Iterable<Element>) => {
  for (const value of values) {
    const line = value.parentElement as Element;
    const ends = Math.max(...drawn(value).map((box) => box.right));
    await expect(ends).toBeCloseTo(line.getBoundingClientRect().right, 0);
  }
};

export const InARow: Story = {
  beforeEach: resetTextSize,
  render: () => <BothStates page={rows} />,
  play: async ({ canvas, canvasElement }) => {
    const links = canvas.getAllByRole('link');
    const [shown, hidden] = [links[0], links[ROWS.length]] as [HTMLElement, HTMLElement];
    await expect(shown).toHaveAccessibleName('2 years, 11 months €1,500.00 3 Jan 2024 0.03791560 BTC');
    await expect(hidden).toHaveAccessibleName('2 years, 11 months hidden 3 Jan 2024 hidden');
    await expect(hidden.textContent).not.toMatch(FIGURE);
    await atTheRight(canvasElement.querySelectorAll('.nums'));
    await expect(await atEveryWidth(canvasElement, unequal)).toEqual([]);
    setTextSize('200%');
    await expect(await atEveryWidth(canvasElement, unequal)).toEqual([]);
  },
};

const FACT = { en: 'Purchases held 365 days or more', 'pt-PT': 'Compras com 365 dias ou mais' };
const FACTS: [lang: Lang, amount: string, units?: boolean][] = [
  ['en', '€1.11'],
  ['en', '€123,456,789.00'],
  ['en', '1250.03791560 LINK', true],
  ['pt-PT', '1,11 €'],
  ['pt-PT', '123 456 789,00 €'],
  ['pt-PT', '1250,03791560 LINK', true],
];

const facts = (hidden: boolean, wraps: boolean) => (
  <dl>
    {FACTS.map(([lang, amount, units = false]) => (
      <AmountsHidden key={amount} hidden={hidden} word={WORD[lang]}>
        <div lang={lang} className={wraps ? 'flex flex-wrap gap-x-2' : 'flex justify-between gap-2'}>
          <dt className={cn(wraps && 'min-w-0')}>{FACT[lang]}</dt>
          <dd className={cn('text-right font-strong', wraps && 'ml-auto min-w-0')}>
            <Sum units={units}>{amount}</Sum>
          </dd>
        </div>
      </AmountsHidden>
    ))}
  </dl>
);

const values = (column: HTMLElement) => [...column.querySelectorAll('dd')];

/** The amounts that do not stand on one line. */
const inPieces = ([shown]: Columns) =>
  values(shown).flatMap((value) => (drawn(value).length > 1 ? [`${value.textContent} in pieces`] : []));

/** The bars, when one of them has another width than its kind. */
const uneven = ([, hidden]: Columns) => {
  const wide = values(hidden).flatMap((value) => bars(value).map(ems));
  return wide.join() === '4.6,4.6,6.6,4.6,4.6,6.6' ? [] : [`bars of ${wide} em`];
};

/** The rows with words, a figure or a bar outside them. */
const pushedOut = (both: Columns) =>
  both.flatMap((column) =>
    [...column.querySelectorAll('dl > div')].flatMap((row, at) =>
      outside(row, row).length > 0 ? [`row ${at} does not hold what is in it`] : [],
    ),
  );

// How a list of facts is built. Its rows wrap, as `Row` does: an amount that lacks room beside its label goes below it,
// and stays inside the row in large text too.
export const ListOfFacts: Story = {
  beforeEach: resetTextSize,
  render: () => <BothStates page={(hidden) => facts(hidden, true)} />,
  play: async ({ canvasElement }) => {
    await atTheRight(values(canvasElement));
    const wrong = (both: Columns) => [...pushedOut(both), ...unequal(both), ...uneven(both)];
    await expect(await atEveryWidth(canvasElement, (both) => [...wrong(both), ...inPieces(both)])).toEqual([]);
    setTextSize('200%');
    await expect(await atEveryWidth(canvasElement, wrong)).toEqual([]);
  },
};

// What the component holds by itself. A row that does not wrap squeezes what it can: an amount keeps its line there,
// and a bar its width, which would tell something about the amount if it changed.
export const RowsThatDoNotWrap: Story = {
  render: () => <BothStates page={(hidden) => facts(hidden, false)} />,
  play: async ({ canvasElement }) => {
    await expect(
      await atEveryWidth(canvasElement, (both) => [...inPieces(both), ...unequal(both), ...uneven(both)]),
    ).toEqual([]);
  },
};

// A browser may break a line on either side of a picture, before a full stop too. `text-pretty` would keep the stop in
// company by itself, so this sentence goes without it.
export const FullStop: Story = {
  render: () => (
    <AmountsHidden hidden word={WORD.en}>
      <p className="font-serif text-head">
        <Steady say={SALE} />
      </p>
    </AmountsHidden>
  ),
  play: async ({ canvasElement }) => {
    const sentence = canvasElement.querySelector('p') as HTMLElement;
    const last = bars(sentence).at(-1) as Element;
    // Safari breaks the line here without the word joiner, and Chromium does not.
    await expect(last.parentElement?.nextSibling?.textContent?.charCodeAt(0)).toBe(0x2060);
    const words = last.closest('b')?.nextSibling as ChildNode;
    await expect(words.textContent).toBe('.');
    const stop = document.createRange();
    stop.selectNodeContents(words);
    const alone: number[] = [];
    for (let width = 240; width <= 700; width++) {
      sentence.style.width = `${width}px`;
      if (stop.getBoundingClientRect().left < last.getBoundingClientRect().right - 1) alone.push(width);
    }
    sentence.style.width = '';
    await expect(alone).toEqual([]);
  },
};

// The word that is only read out stands outside the flow. Without a place of its own it would make the page as long as
// the list, though the list scrolls in its box.
export const InAScrollingBox: Story = {
  render: () => (
    <AmountsHidden hidden word={WORD.en}>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard */}
      <section aria-label="Purchases" tabIndex={0} className="h-[200px] overflow-y-auto">
        <div>
          {Array.from({ length: 100 }, (_, index) => (
            <p key={String(index)} className={SAID}>
              <Steady say={HOME} />
            </p>
          ))}
        </div>
      </section>
    </AmountsHidden>
  ),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('section') as HTMLElement;
    const sentences = box.firstElementChild as HTMLElement;
    const page = () => document.documentElement.scrollHeight;
    await expect(box.scrollHeight).toBeGreaterThan(2000);
    const height = page();
    sentences.hidden = true;
    const without = page();
    sentences.hidden = false;
    await expect(height).toBe(without);
  },
};

function Switched() {
  const [hidden, setHidden] = useState(false);
  return (
    <div className="flex flex-col items-start gap-stack-md">
      <ActionButton size="small" onClick={() => setHidden(!hidden)}>
        {hidden ? 'Show amounts' : 'Hide amounts'}
      </ActionButton>
      <Page hidden={hidden}>
        <p className={SOLD}>
          <Steady say={SALE} />
        </p>
        <ul>
          <Row title="Bitcoin" value={<Sum>€5,132.84</Sum>} under={<Amount>0.09454935 BTC</Amount>} />
          <Row title="Ether" />
        </ul>
      </Page>
    </div>
  );
}

export const Switch: Story = {
  render: () => <Switched />,
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const places = () =>
      [...canvasElement.querySelectorAll('p, li')].map((part) => {
        const { top, bottom } = part.getBoundingClientRect();
        return [top, bottom];
      });
    const before = places();
    await userEvent.click(canvas.getByRole('button', { name: 'Hide amounts' }));
    await expect(canvasElement.textContent).not.toMatch(FIGURE);
    await expect(places()).toEqual(before);
    await userEvent.click(canvas.getByRole('button', { name: 'Show amounts' }));
    canvas.getByText('€5,576.20');
    await expect(places()).toEqual(before);
  },
};
