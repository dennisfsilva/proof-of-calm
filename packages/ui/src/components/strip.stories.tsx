import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, waitFor } from 'storybook/test';
import { movedWhileDrawing, twoFrames } from '#lib/picture.testing';
import { CADA, EACH, held, LABEL, monthOf, NEW, said, TODAY } from '#lib/purchase-words.testing';
import { token } from '#lib/states.testing';
import { layStripes, raisedBar } from '#lib/strip-layout';
import { measureStrip } from '#lib/strip-measure';
import { SERVER_FRAME, type StripeFace, type StripMeasure, SUM } from '#lib/strip-shapes';
import { AmountsHidden } from './amount';
import { Button } from './button';
import { Strip } from './strip';

/** One purchase on the third of each month, from a January to the last December. */
const monthly = (from: number, cost: (month: number) => number) =>
  Array.from({ length: (TODAY[0] - from + 1) * 12 }, (_, at): [string, number] => {
    const month = String((at % 12) + 1).padStart(2, '0');
    return [`${from + Math.floor(at / 12)}-${month}-03`, cost(at)];
  });

const ONE = said([['2026-12-14', 50]]);
const NINE = said(['01', '02', '03', '04', '05', '06', '07', '08', '09'].map((month) => [`2023-${month}-03`, 50]));
const sixty = monthly(2022, (month) => [100, 50, 75, 50, 150][month % 5] ?? 50);
const SIXTY = held(sixty);
const UNEVEN = said([
  ['2023-02-03', 200],
  ['2023-06-12', 75],
  ['2024-05-20', 25],
  ['2025-01-08', 150],
  ['2025-04-02', 25],
  ['2025-09-15', 100],
  ['2026-01-05', 200],
  ['2026-03-05', 50],
  ['2026-07-05', 25],
  ['2026-10-05', 125],
  ['2026-12-05', 25],
]);

/** Half of the strip each, so that only the room for the words is tried and not the shares. */
const longs = (lang: 'en' | 'pt') =>
  said(
    [
      ['2026-12-08', 123_456_789.01],
      ['2026-12-11', 1.11, 'Ether'],
    ],
    lang,
  ).map((stripe) => ({ ...stripe, share: 0.5 }));
const LONG = { en: longs('en'), pt: longs('pt') };

/** The two sentences under a strip on Home. */
const line = (age: string, key: string) => (
  <>
    <p className="font-medium text-small">{age}</p>
    <p className="text-ink-2 text-small">{key}</p>
  </>
);
const NEW_LINE = line('The oldest purchase is 6 days old.', EACH);
const NEW_LINE_PT = line('A compra mais antiga tem 6 dias.', CADA);
const UNEVEN_LINE = line('The oldest purchase is 3 years, 10 months old. 6 of the 11 are at least a year old.', EACH);

const meta = {
  title: 'Components/Strip',
  component: Strip,
  args: { stripes: SIXTY, label: LABEL.en, line: line('The oldest purchase is 4 years, 11 months old.', EACH) },
  // A play sets the text's size, since the preview's toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
} satisfies Meta<typeof Strip>;

export default meta;
type Story = StoryObj<typeof meta>;

const strips = (canvas: Element) => [...canvas.querySelectorAll<HTMLElement>('[data-slot="strip"]')];
const slot = (strip: Element, name: string) => strip.querySelector(`[data-slot="strip-${name}"]`) as HTMLElement;
const box = (part: Element) => part.getBoundingClientRect();
const px = (length: string) => Number(length.replace('px', ''));
const yearsOf = (strip: Element) => strip.querySelector(':scope > svg');
const stripesOf = (strip: Element) =>
  [...slot(strip, 'picture').querySelectorAll<SVGRectElement>(':scope > svg:first-child > rect')].map(box);
const drawn = (strip: Element) => {
  const { left, width } = box(strip);
  const last = stripesOf(strip).at(-1);
  return Math.abs((last?.right ?? 0) - left - width) < 1 && strip.querySelector('rect')?.getAttribute('x') === '0';
};

/** Where a name starts and ends on the screen; the box of an svg text is rounded in Chromium. */
const ends = (name: SVGTextElement) => {
  const at = (point: DOMPoint) => point.matrixTransform(name.getScreenCTM() ?? undefined).x;
  return [at(name.getStartPositionOfChar(0)), at(name.getEndPositionOfChar(name.getNumberOfChars() - 1))] as const;
};

/** The years' names that are there: on a narrow strip some are away until a script has run. */
const namesOf = (strip: Element) =>
  [...strip.querySelectorAll<SVGTextElement>(':scope > svg > text')].filter((name) => name.getClientRects().length > 0);

const apart = async (strip: Element) => {
  let end = box(strip).left;
  for (const name of namesOf(strip)) {
    const [from, to] = ends(name);
    await expect(from, name.textContent ?? '').toBeGreaterThanOrEqual(end - 0.5);
    end = to;
  }
  await expect(end).toBeLessThanOrEqual(box(strip).right + 0.5);
};

const groupsOf = (strip: Element) => [...strip.querySelectorAll<SVGGElement>('[data-words]')];

/** Each group's words stand in its own stripe, under one another and over its foot; `count` stripes speak. */
const within = async (strip: HTMLElement, stripes: readonly StripeFace[], count: number) => {
  // The server's picture has no words yet, which is not the same as none.
  await waitFor(() => expect(drawn(strip)).toBe(true));
  await waitFor(() => expect(groupsOf(strip)).toHaveLength(count));
  const frame = measureStrip(strip);
  if (frame === null) throw new Error('The strip has no width');
  const layout = layStripes(stripes, frame.box);
  for (const group of groupsOf(strip)) {
    const { x, width } = raisedBar(layout, Number(group.dataset['words']), frame.box);
    const left = box(strip).left + x;
    let foot = box(slot(strip, 'picture')).top + 14;
    for (const text of group.querySelectorAll('text')) {
      const [from, to] = ends(text);
      const about = `${text.textContent} from ${from} to ${to}, in ${left} to ${left + width}`;
      await expect(from, about).toBeGreaterThanOrEqual(left + 3);
      await expect(to, about).toBeLessThanOrEqual(left + width - 3);
      const base = text.getStartPositionOfChar(0).matrixTransform(text.getScreenCTM() ?? undefined).y;
      const size = px(getComputedStyle(text).fontSize);
      await expect(base - size * 0.75, about).toBeGreaterThan(foot);
      foot = base;
      await expect(base + size * 0.25, about).toBeLessThan(box(slot(strip, 'picture')).bottom);
    }
  }
};

export const One: Story = {
  args: { stripes: ONE, line: <p className="text-small">One stripe, all yours.</p> },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    await within(strip, ONE, 1);
    const [sum, day] = strip.querySelectorAll('text');
    // 22 % of the stripe, without the room above it.
    await expect(px(getComputedStyle(sum as Element).fontSize)).toBeCloseTo(
      box(slot(strip, 'picture')).height * 0.22 - 3.08,
    );
    const text = box(strip.querySelector('p') as Element).left;
    await expect(Math.abs(ends(day as SVGTextElement)[0] - text)).toBeLessThan(1);
  },
};

/** Somebody's first week: each purchase says what it is, and no year stands below. */
export const New: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip stripes={NEW.en} label={LABEL.en} line={NEW_LINE} />
      <div lang="pt">
        <Strip stripes={NEW.pt} label={LABEL.pt} line={NEW_LINE_PT} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const both = strips(canvasElement).map((strip, at) => [strip, at === 0 ? NEW.en : NEW.pt] as const);
    for (const [strip, stripes] of both) {
      await within(strip, stripes, 3);
      await expect(yearsOf(strip)).toBeNull();
      for (const text of strip.querySelectorAll('text')) {
        await expect(getComputedStyle(text).fill).toBe(token('--on-age-0'));
        // As its stripe's shade does in forced colours; a browser would give a text the page's own.
        await expect(getComputedStyle(text).forcedColorAdjust).toBe('none');
      }
    }
    // With text at 200 % three lines are higher than a stripe, so the years come back.
    for (const [size, count] of [
      ['200%', 0],
      ['', 3],
    ] as const) {
      document.documentElement.style.fontSize = size;
      for (const [strip, stripes] of both) {
        await within(strip, stripes, count);
        await expect(yearsOf(strip) === null).toBe(count > 0);
      }
      await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    }
  },
};

export const Nine: Story = {
  args: { stripes: NINE, line: line('The oldest purchase is 3 years, 11 months old.', EACH) },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    const wide = window.innerWidth >= 900;
    await within(strip, NINE, wide ? 9 : 0);
    await expect(yearsOf(strip) === null).toBe(wide);
  },
};

export const Sixty: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip
        stripes={SIXTY}
        label={LABEL.en}
        line={line('The oldest purchase is 4 years, 11 months old. 48 of the 60 are at least a year old.', EACH)}
      />
      <div lang="pt">
        <Strip
          stripes={held(sixty, 'pt')}
          label={LABEL.pt}
          line={line('A compra mais antiga tem 4 anos e 11 meses. 48 das 60 já fizeram um ano.', CADA)}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const wide = window.innerWidth >= 900;
    for (const strip of strips(canvasElement)) {
      await waitFor(() => expect(drawn(strip)).toBe(true));
      await expect(box(slot(strip, 'picture')).height).toBe(wide ? 138 : 120);
      for (const { top, bottom } of stripesOf(strip)) {
        await expect(top - box(strip).top).toBe(14);
        await expect(bottom).toBeGreaterThanOrEqual(box(slot(strip, 'picture')).bottom);
      }
      await apart(strip);
      await expect(measureStrip(strip)).toMatchObject({
        box: { width: box(strip).width, yearGap: wide ? 5 : 3.5 },
        side: wide ? 36 : 20,
        year: wide ? 23 : 21,
      });
      const [first] = strip.querySelectorAll<SVGTextElement>(':scope > svg > text');
      const text = box(strip.querySelector('p') as Element).left;
      await expect(Math.abs(ends(first as SVGTextElement)[0] - text)).toBeLessThan(2);

      const under = () => box(slot(strip, 'line')).top - box(strip).top;
      strip.style.width = '390px';
      await waitFor(() => expect(drawn(strip)).toBe(true));
      const before = under();
      strip.style.width = '320px';
      await waitFor(() => expect(drawn(strip)).toBe(true));
      await expect(under()).toBe(before);
      await apart(strip);
      strip.style.width = '';
    }
  },
};

export const LargeText: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    const heights: number[] = [];
    for (const size of ['100%', '200%']) {
      document.documentElement.style.fontSize = size;
      await waitFor(() => apart(strip));
      heights.push(box(yearsOf(strip) as Element).height);
    }
    const [normal = 0, large = 0] = heights;
    await expect(large).toBeGreaterThan(normal * 1.5);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    document.documentElement.style.fontSize = '';
  },
};

const months = monthly(2019, (month) => [200, 250, 200, 200, 250][month % 5] ?? 200);

/** 416 purchases, about one a week for eight years: a stripe is a month. */
export const Months: Story = {
  args: {
    stripes: held(months).map((stripe, at) => {
      const [date, cost] = months[at] as [string, number];
      return { ...stripe, ...monthOf(date, cost / 50, cost) };
    }),
    line: line(
      'The oldest purchase is 7 years, 11 months old.',
      'A stripe for each month: wider for more money, deeper for longer held.',
    ),
  },
};

export const Hollow: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip
        stripes={[]}
        label={LABEL.en}
        hollow="Your first one fills all of this."
        bare
        line={<p className="text-small">{EACH}</p>}
      />
      <div lang="pt">
        <Strip
          stripes={[]}
          label={LABEL.pt}
          hollow="A primeira enche isto tudo."
          bare
          line={<p className="text-small">{CADA}</p>}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const size of ['100%', '200%']) {
      document.documentElement.style.fontSize = size;
      for (const strip of strips(canvasElement)) {
        const picture = box(slot(strip, 'picture'));
        const text = document.createRange();
        text.selectNodeContents(strip.querySelector('p') as Element);
        const words = text.getBoundingClientRect();
        await expect(box(strip.querySelector('rect') as Element).top - picture.top).toBe(14);
        await expect(words.top).toBeGreaterThanOrEqual(picture.top + 14);
        await expect(words.bottom).toBeLessThanOrEqual(picture.bottom);
        await expect(box(strip.querySelector('rect') as Element).bottom).toBeGreaterThanOrEqual(picture.bottom);
        await expect(yearsOf(strip)).toBeNull();
      }
      await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    }
    document.documentElement.style.fontSize = '';
  },
};

/** From €25 to €200, and 2024 with one small purchase: eleven, so none of them speaks. */
export const Uneven: Story = {
  args: {
    stripes: UNEVEN,
    line: UNEVEN_LINE,
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    await within(strip, UNEVEN, 0);
    await apart(strip);
  },
};

function HidingAmounts() {
  const [hidden, setHidden] = useState(true);
  return (
    <AmountsHidden hidden={hidden} word="hidden">
      <Strip stripes={NEW.en} label={LABEL.en} line={NEW_LINE} />
      <Button className="mx-pad mt-6" onClick={() => setHidden(!hidden)}>
        {hidden ? 'Show amounts' : 'Hide amounts'}
      </Button>
    </AmountsHidden>
  );
}

/** A bar for each amount; the days and the coins stay, and nothing moves. */
export const Hidden: Story = {
  render: () => <HidingAmounts />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    const button = canvasElement.querySelector('button') as HTMLButtonElement;
    await waitFor(() => expect(strip.querySelectorAll('[data-words] rect')).toHaveLength(3));
    const below = box(slot(strip, 'line')).top;
    await expect(strip.innerHTML).not.toMatch(/€/);
    const texts = () => [...strip.querySelectorAll<SVGTextElement>('[data-words] text')];
    const under = texts().map((text) => [text.textContent, ...ends(text)]);
    const bars = [...strip.querySelectorAll('[data-words] rect')].map((bar) => box(bar));

    // Shown, the figures stand where their bars did, and nothing else has moved.
    button.click();
    await waitFor(() => expect(texts()).toHaveLength(9));
    await expect(box(slot(strip, 'line')).top).toBe(below);
    const all = texts();
    await expect(all.filter((_, at) => at % 3 > 0).map((text) => [text.textContent, ...ends(text)])).toEqual(under);
    for (const [at, bar] of bars.entries()) {
      const figure = all[at * 3] as SVGTextElement;
      const base = figure.getStartPositionOfChar(0).matrixTransform(figure.getScreenCTM() ?? undefined).y;
      await expect(Math.abs(bar.bottom - base)).toBeLessThan(0.1);
      await expect(Math.abs(bar.left - ends(figure)[0])).toBeLessThan(1);
    }
    button.click();
    await waitFor(() => expect(strip.querySelectorAll('[data-words] rect')).toHaveLength(3));
    await expect(box(slot(strip, 'line')).top).toBe(below);
  },
};

/** Nine figures beside three: both speak, or neither does. */
export const LongAmounts: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip stripes={LONG.en} label={LABEL.en} line={NEW_LINE} />
      <div lang="pt">
        <Strip stripes={LONG.pt} label={LABEL.pt} line={NEW_LINE_PT} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const [width, count] of [
      ['320px', 0],
      ['390px', 2],
    ] as const) {
      canvasElement.style.width = width;
      for (const [at, strip] of strips(canvasElement).entries())
        await within(strip, at === 0 ? LONG.en : LONG.pt, count);
    }
    canvasElement.style.width = '';
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** The page's side changes and the strip's own box does not: words without room at the side move to 10 px. */
export const Side: Story = {
  args: { stripes: ONE, bare: true, line: <span /> },
  render: (args) => (
    <div data-testid="host" className="w-[115px]">
      <Strip {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    const day = strip.querySelectorAll('text')[1] as SVGTextElement;
    const { width, height } = box(strip);
    for (const [side, start] of [
      ['20px', 20],
      ['56px', 10],
      ['20px', 20],
    ] as const) {
      canvas.getByTestId('host').style.setProperty('--pad', side);
      await waitFor(() => expect(ends(day)[0] - box(strip).left).toBeCloseTo(start, 0));
      await expect([box(strip).width, box(strip).height]).toEqual([width, height]);
    }
  },
};

/** The side moves while React draws and moves back before a frame: the words stay where the side last told puts them. */
export const SideWhileDrawing: Story = {
  ...Side,
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const [strip] = strips(canvasElement) as [HTMLElement];
    const day = strip.querySelectorAll('text')[1] as SVGTextElement;
    const { style } = canvas.getByTestId('host');
    style.setProperty('--pad', '20px');
    await movedWhileDrawing(
      () => style.setProperty('--pad', '56px'),
      () => style.setProperty('--pad', '20px'),
    );
    await expect(ends(day)[0] - box(strip).left).toBeCloseTo(20, 0);
  },
};

export const Raised: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip stripes={UNEVEN} label={LABEL.en} line={UNEVEN_LINE} raised="2025-04-02" />
      <Strip stripes={NEW.en} label={LABEL.en} line={NEW_LINE} raised="2026-12-11" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [strip] = strips(canvasElement) as [HTMLElement];
    await waitFor(() => expect(drawn(strip)).toBe(true));
    const group = slot(strip, 'raised');
    const [ground, own] = [...group.querySelectorAll('rect')] as [SVGRectElement, SVGRectElement];
    await waitFor(() => expect(box(own).top).toBe(box(strip).top));
    await expect(getComputedStyle(group).visibility).toBe('visible');
    await expect(box(own).bottom).toBe(box(slot(strip, 'picture')).bottom);
    await expect(getComputedStyle(ground).fill).toBe(token('--background'));
    await expect(getComputedStyle(own).fill).toBe(token('--age-1'));

    // At rest it waits 14 px lower, out of sight, and goes there at once.
    group.removeAttribute('data-up');
    await expect(getComputedStyle(group).visibility).toBe('hidden');
    await expect(getComputedStyle(group).transitionDuration).toBe('0s');
    await expect(box(own).top - box(strip).top).toBe(14);
    group.setAttribute('data-up', '');

    // A raised stripe takes its words along by the same attribute, in the same time.
    await document.fonts.ready;
    const speaking = strips(canvasElement)[1] as HTMLElement;
    await waitFor(() => expect(groupsOf(speaking)).toHaveLength(3));
    const [first, middle, last] = groupsOf(speaking) as [SVGGElement, SVGGElement, SVGGElement];
    const top = (words: SVGGElement) => box(words.querySelector('text') as Element).top;
    await waitFor(() => expect(top(first) - top(middle)).toBeCloseTo(14, 3));
    await expect(top(last)).toBe(top(first));
    const time = (at: Element) => getComputedStyle(at).transition;
    await expect(time(middle)).toBe(time(slot(speaking, 'raised')));
    middle.removeAttribute('data-up');
    await expect(top(middle)).toBe(top(first));
    middle.setAttribute('data-up', '');
  },
};

/** €100, a cost nobody knows, a gift at 0 and €300: the two without one have no width, and still rise. */
export const WithoutACost: Story = {
  args: {
    stripes: held([
      ['2024-02-03', 100],
      ['2024-08-03', null],
      ['2025-03-03', 0],
      ['2026-05-03', 300],
    ]),
    line: line('The oldest purchase is 2 years, 10 months old. 3 of the 4 are at least a year old.', EACH),
    raised: '2025-03-03',
  },
  play: async ({ canvasElement }) => {
    const [strip] = strips(canvasElement) as [HTMLElement];
    await waitFor(() => expect(drawn(strip)).toBe(true));
    await expect(stripesOf(strip)).toHaveLength(2);
    const [ground, own] = [...slot(strip, 'raised').querySelectorAll('rect')] as [SVGRectElement, SVGRectElement];
    await expect(box(own).width).toBe(5);
    await expect(box(ground).width).toBe(9);
    await expect(getComputedStyle(own).fill).toBe(token('--age-1'));
  },
};

/** The same purchases before and after a sale from the oldest. */
export const SoldInPart: Story = {
  render: () => {
    const purchases = [
      ['2024-02-03', 200],
      ['2025-03-03', 100],
      ['2026-05-03', 100],
    ] as const;
    return (
      <div className="flex flex-col gap-stack-lg">
        <Strip stripes={held(purchases)} label={LABEL.en} line={<p className="text-small">{EACH}</p>} />
        <Strip
          stripes={held([['2024-02-03', 200, 50], ...purchases.slice(1)])}
          label={LABEL.en}
          line={<p className="text-small">Stripes get narrower with a sale. They never lose a shade.</p>}
        />
        <div lang="pt">
          <Strip
            stripes={held([['2024-02-03', 200, 50], ...purchases.slice(1)], 'pt')}
            label={LABEL.pt}
            line={<p className="text-small">Com uma venda as riscas ficam mais estreitas. Nunca perdem tom.</p>}
          />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const [before, after] = strips(canvasElement).map((strip) => strip.querySelector('rect') as SVGRectElement) as [
      SVGRectElement,
      SVGRectElement,
    ];
    await expect(box(after).width).toBeLessThan(box(before).width);
    await expect(getComputedStyle(after).fill).toBe(getComputedStyle(before).fill);
  },
};

/** The server's markup before a script, and what takes over: no height changes. */
export const ServerFirst: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ args, canvas }) => {
    await document.fonts.ready;
    const host = canvas.getByTestId('host');
    const strip = <Strip {...args} raised="2025-04-02" stripes={UNEVEN} />;
    host.innerHTML = renderToString(strip);
    const heights = () => {
      const [shown] = strips(host) as [HTMLElement];
      return [slot(shown, 'picture'), yearsOf(shown) as Element, slot(shown, 'line'), shown].map(
        (part) => box(part).height,
      );
    };
    const [before] = strips(host) as [HTMLElement];
    const served = heights();
    await expect(before.querySelector('rect')?.getAttribute('x')).toBe('0%');
    await expect(Math.abs((stripesOf(before).at(-1)?.right ?? 0) - box(before).right)).toBeLessThan(1);
    await apart(before);
    // At any text size, the first name starts where the line's words do.
    for (const size of ['200%', '100%']) {
      document.documentElement.style.fontSize = size;
      const [first] = ends(before.querySelector(':scope > svg > text') as SVGTextElement);
      await expect(Math.abs(first - box(before.querySelector('p') as Element).left), size).toBeLessThan(0.1);
    }

    // Spaced as drawn, by the name's own size, which is smaller than the row's in a crowd of years.
    const name = before.querySelector(':scope > svg > text') as SVGTextElement;
    for (const size of ['0.78em', '1em']) {
      name.setAttribute('font-size', size);
      const { letterSpacing, fontSize } = getComputedStyle(name);
      await expect(px(letterSpacing) / px(fontSize)).toBeCloseTo(-0.015, 3);
    }

    const errors: unknown[] = [];
    const root = hydrateRoot(host, strip, { onRecoverableError: (error) => errors.push(error) });
    await waitFor(() => expect(drawn(before)).toBe(true));
    await expect(heights()).toEqual(served);
    await expect(errors).toEqual([]);
    root.unmount();
    host.innerHTML = renderToString(strip);
  },
};

/** Eleven years, the later ones with more bought in them. */
const eleven = monthly(2016, (month) => 40 + month);
const ELEVEN = { en: held(eleven), pt: held(eleven, 'pt') };

const sizeText = (percent: number) => {
  document.documentElement.style.fontSize = `${percent}%`;
};

/**
 * The narrowest phone with the largest text: no year touches another before the script, and the script names as many.
 */
export const BeforeTheScriptWithLargeText: Story = {
  render: () => (
    <div className="flex w-[320px] flex-col gap-8 [--pad:1.25rem] [--strip-year:1.3125rem]">
      <div data-testid="en" />
      <div data-testid="pt" lang="pt" />
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const some = [
      ['en', ELEVEN.en, line('The oldest purchase is 10 years, 11 months old.', EACH)],
      ['pt', ELEVEN.pt, line('A compra mais antiga tem 10 anos e 11 meses.', CADA)],
    ] as const;
    for (const [lang, stripes, under] of some) {
      const host = canvas.getByTestId(lang);
      const element = <Strip stripes={stripes} label={LABEL[lang]} line={under} />;
      const markup = renderToString(element);
      host.innerHTML = markup;
      const [served] = strips(host) as [HTMLElement];
      const all = namesOf(served).length;
      await expect(all).toBe(served.querySelectorAll(':scope > svg > text').length);
      await apart(served);
      sizeText(200);
      await twoFrames();
      const before = namesOf(served).length;
      await expect(before).toBeGreaterThan(0);
      await apart(served);

      const root = hydrateRoot(host, element);
      await waitFor(() => expect(drawn(served)).toBe(true));
      await expect(namesOf(served).length).toBeGreaterThanOrEqual(before);
      await apart(served);
      sizeText(100);
      await waitFor(() => expect(namesOf(served).length).toBeGreaterThanOrEqual(all));
      root.unmount();
      host.innerHTML = markup;
    }
    sizeText(200);
  },
};

/** The server reckons a width for each character, and nothing it writes is wider than that in the typeface itself. */
export const RoomOnTheServer: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const frame = measureStrip(strips(canvasElement)[0] as HTMLElement);
    const all = [ONE, NEW.en, NEW.pt, NINE, UNEVEN, LONG.en, LONG.pt].flat().flatMap(({ words }) => words ?? []);
    const years = Array.from({ length: 42 }, (_, at) => String(2009 + at));
    const written: [keyof StripMeasure, string, string[]][] = [
      ['year', 'font-semibold font-serif', years.flatMap((year) => [year, `’${year.slice(2)}`])],
      // The letter spacing is the drawing's alone: a canvas measures without it.
      ['sum', SUM.replace(/ tracking.*/, ''), ['€2', ...all.map(({ sum }) => sum)]],
      ['under', 'font-medium font-sans', all.flatMap(({ day, coin }) => [day, coin])],
    ];
    for (const [kind, type, texts] of written) {
      // Long, so that a wrong weight or typeface shows by more than a machine's own rounding.
      const long = (texts[0] ?? '').repeat(25);
      const probe = document.createElement('span');
      probe.className = `absolute whitespace-nowrap text-(length:--strip-year) ${type}`;
      probe.textContent = long;
      canvasElement.append(probe);
      const drawn = box(probe).width;
      // One size for both: a machine may give each character a whole number of pixels, a different part of each size.
      const size = px(getComputedStyle(probe).fontSize);
      probe.remove();
      const width = (text: string) => frame?.measure[kind](text, size) ?? Number.NaN;
      await expect(Math.abs(width(long) - drawn), kind).toBeLessThan(drawn / 100);
      for (const text of texts) {
        await expect(width(text), text).toBeGreaterThan(0);
        await expect(width(text), text).toBeLessThanOrEqual(SERVER_FRAME.measure[kind](text, size));
      }
    }
  },
};
