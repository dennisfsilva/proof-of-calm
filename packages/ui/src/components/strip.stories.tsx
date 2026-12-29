import type { Meta, StoryObj } from '@storybook/react-vite';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, waitFor } from 'storybook/test';
import { token } from '#lib/states.testing';
import type { StripeShape } from '#lib/strip-layout';
import { measureStrip } from '#lib/strip-measure';
import { SERVER_FRAME } from '#lib/strip-shapes';
import { Strip } from './strip';

const TODAY = [2026, 12, 14] as const;

/** Purchases as a day and a cost, null when nobody knows it. */
function held(purchases: readonly (readonly [date: string, cost: number | null])[]): StripeShape[] {
  const total = purchases.reduce((sum, [, cost]) => sum + (cost ?? 0), 0);
  return purchases.map(([date, cost]) => {
    const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
    const passed = month < TODAY[1] || (month === TODAY[1] && day <= TODAY[2]);
    return { id: date, year, years: TODAY[0] - year - (passed ? 0 : 1), share: (cost ?? 0) / total };
  });
}

/** One purchase on the third of each month, from a January to the last December. */
const monthly = (from: number, cost: (month: number) => number) =>
  Array.from({ length: (TODAY[0] - from + 1) * 12 }, (_, at): [string, number] => {
    const month = String((at % 12) + 1).padStart(2, '0');
    return [`${from + Math.floor(at / 12)}-${month}-03`, cost(at)];
  });

const NINE = held(['01', '02', '03', '04', '05', '06', '07', '08', '09'].map((month) => [`2023-${month}-03`, 50]));
const SIXTY = held(monthly(2022, (month) => [100, 50, 75, 50, 150][month % 5] ?? 50));
const UNEVEN = held([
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

/** The two sentences under a strip on Home. */
const line = (age: string, key: string) => (
  <>
    <p className="font-medium text-small">{age}</p>
    <p className="text-ink-2 text-small">{key}</p>
  </>
);
const EACH = 'A stripe for each purchase: wider for more money, deeper for longer held.';
const CADA = 'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.';
const UNEVEN_LINE = line('The oldest purchase is 3 years, 10 months old. 6 of the 11 are at least a year old.', EACH);

const meta = {
  title: 'Components/Strip',
  component: Strip,
  args: { stripes: SIXTY, line: line('The oldest purchase is 4 years, 11 months old.', EACH) },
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
  [...slot(strip, 'picture').querySelectorAll<SVGRectElement>(':scope > svg > rect')].map(box);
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

const apart = async (strip: Element) => {
  let end = box(strip).left;
  for (const name of strip.querySelectorAll<SVGTextElement>(':scope > svg > text')) {
    const [from, to] = ends(name);
    await expect(from, name.textContent ?? '').toBeGreaterThanOrEqual(end - 0.5);
    end = to;
  }
  await expect(end).toBeLessThanOrEqual(box(strip).right + 0.5);
};

export const One: Story = {
  args: { stripes: held([['2026-12-14', 50]]), line: <p className="text-small">One stripe, all yours.</p> },
};

export const Nine: Story = {
  args: { stripes: NINE, line: line('The oldest purchase is 3 years, 11 months old.', EACH) },
};

export const Sixty: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip
        stripes={SIXTY}
        line={line('The oldest purchase is 4 years, 11 months old. 48 of the 60 are at least a year old.', EACH)}
      />
      <div lang="pt">
        <Strip
          stripes={SIXTY}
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

/** 416 purchases, about one a week for eight years: a stripe is a month. */
export const Months: Story = {
  args: {
    stripes: held(monthly(2019, (month) => [200, 250, 200, 200, 250][month % 5] ?? 200)),
    line: line(
      'The oldest purchase is 7 years, 11 months old.',
      'A stripe for each month: wider for more money, deeper for longer held.',
    ),
  },
};

export const Hollow: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <Strip stripes={[]} hollow="Your first one fills all of this." bare line={<p className="text-small">{EACH}</p>} />
      <div lang="pt">
        <Strip stripes={[]} hollow="A primeira enche isto tudo." bare line={<p className="text-small">{CADA}</p>} />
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

/** From €25 to €200, and 2024 with one small purchase. */
export const Uneven: Story = {
  args: {
    stripes: UNEVEN,
    line: UNEVEN_LINE,
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    await apart(strips(canvasElement)[0] as HTMLElement);
  },
};

export const Raised: Story = {
  args: { stripes: UNEVEN, line: UNEVEN_LINE, raised: '2025-04-02' },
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
        <Strip stripes={held(purchases)} line={<p className="text-small">{EACH}</p>} />
        <Strip
          stripes={held([['2024-02-03', 50], ...purchases.slice(1)])}
          line={<p className="text-small">Stripes get narrower with a sale. They never lose a shade.</p>}
        />
        <div lang="pt">
          <Strip
            stripes={held([['2024-02-03', 50], ...purchases.slice(1)])}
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

/** The server reckons 0.66 em for a character, and no year is wider in the typeface itself. */
export const RoomOnTheServer: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const frame = measureStrip(strips(canvasElement)[0] as HTMLElement);
    // Long, so that a wrong weight or typeface shows by more than a machine's own rounding.
    const long = '2024'.repeat(25);
    const written = document.createElement('span');
    written.className = 'absolute font-semibold font-serif text-(length:--strip-year)';
    written.textContent = long;
    canvasElement.append(written);
    const { width } = box(written);
    written.remove();
    await expect(Math.abs((frame?.measure.year(long, frame.year) ?? 0) - width)).toBeLessThan(width / 100);

    for (let year = 2009; year <= 2050; year++) {
      for (const name of [String(year), `’${String(year).slice(2)}`]) {
        const real = frame?.measure.year(name, 21) ?? Number.NaN;
        await expect(real, name).toBeGreaterThan(0);
        await expect(real, name).toBeLessThanOrEqual(SERVER_FRAME.measure.year(name, 21));
      }
    }
  },
};
