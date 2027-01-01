import type { Meta, StoryObj } from '@storybook/react-vite';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, fn, waitFor } from 'storybook/test';
import { movedWhileDrawing, twoFrames } from '#lib/picture.testing';
import { px, watchPicture } from '#lib/picture-measure';
import { type RecordName, worthOf } from '../../test/worth-records';
import { AmountsHidden } from './amount';
import { WorthChart } from './worth-chart';

const MONTHLY = worthOf('monthly');

type Pictured = {
  readonly title: string;
  readonly record: RecordName;
  readonly isHidden?: boolean;
} & Parameters<typeof worthOf>[1];

/** One picture under the other, each as wide as the page or as `className` makes it. */
const Pictures = ({ of, className = '' }: { readonly of: readonly Pictured[]; readonly className?: string }) => (
  <div className={`flex flex-col gap-10 py-6 ${className}`}>
    {of.map(({ title, record, isHidden = false, ...asked }) => (
      <figure key={title}>
        <figcaption className="px-pad pb-3 font-sans text-ink-2 text-small">{title}</figcaption>
        <AmountsHidden hidden={isHidden} word="hidden">
          <div lang={asked.lang}>
            <WorthChart {...worthOf(record, asked)} />
          </div>
        </AmountsHidden>
      </figure>
    ))}
  </div>
);

/** The records whose words have the least room. */
const TIGHT: readonly Pictured[] = [
  { title: '€100 a month since December 2022', record: 'monthly' },
  { title: 'One purchase, yesterday', record: 'yesterday' },
  { title: 'A purchase worth less than was paid', record: 'loss' },
  { title: 'Four purchases, once worth many times what was paid', record: 'manyTimes' },
  { title: 'A coin with no price for half a year', record: 'hole' },
];
const PHONE = 'w-[320px] [--pad:20px]';

const meta = {
  title: 'Components/WorthChart',
  component: WorthChart,
  parameters: { layout: 'fullscreen' },
  args: MONTHLY,
  play: ({ canvasElement }) => wordsStandClear(canvasElement),
  // A play sets the text's size, since the preview's toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
} satisfies Meta<typeof WorthChart>;

export default meta;
type Story = StoryObj<typeof meta>;

const charts = (canvas: Element) => [...canvas.querySelectorAll<HTMLElement>('[data-slot="worth-chart"]')];
const box = (part: Element) => part.getBoundingClientRect();
const views = (chart: Element) => [...chart.querySelectorAll('svg > svg')].map((svg) => svg.getAttribute('viewBox'));
/** Measured by the script: both pictures are as large as the chart, so that nothing in them is stretched. */
const isDrawn = (chart: Element) => {
  const { width, height } = box(chart);
  return views(chart).every((view) => {
    const [, , across, down] = (view ?? '').split(' ').map(Number);
    return Math.abs((across ?? 0) - width) < 0.01 && Math.abs((down ?? 0) - height) < 0.01;
  });
};
const setText = (size: string) => {
  document.documentElement.style.fontSize = size;
};
const bandsOf = (chart: Element) => [...chart.querySelectorAll('path[class^="fill-age"]')];

/** The grid, the bands and the floor go from the chart's left edge to its right one. */
async function reachesBothEdges(chart: Element) {
  const { left, right } = box(chart);
  const floor = chart.querySelector('svg > svg:not(:first-child) > path:last-child') as Element;
  const bands = bandsOf(chart).map(box);
  await expect(Math.abs(box(floor).left - left)).toBeLessThan(0.6);
  await expect(Math.abs(box(floor).right - right)).toBeLessThan(0.6);
  await expect(Math.abs(Math.min(...bands.map((band) => band.left)) - left)).toBeLessThan(0.6);
  await expect(Math.abs(Math.max(...bands.map((band) => band.right)) - right)).toBeLessThan(0.6);
}

type Box = { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };

/** A word as wide as its letters advance, from the top of a capital to under a "g", on the page. */
function wordBox(word: SVGTextElement): Box {
  const page = word.getScreenCTM() as DOMMatrix;
  const from = word.getStartPositionOfChar(0).matrixTransform(page);
  const to = word.getEndPositionOfChar(word.getNumberOfChars() - 1).matrixTransform(page);
  const size = px(getComputedStyle(word).fontSize);
  return { left: from.x, right: to.x, top: from.y - 0.72 * size, bottom: from.y + 0.2 * size };
}
const wordsIn = (chart: Element, part = '') =>
  // A word that is away on a narrow chart has no place, and the browser asks for none.
  [...chart.querySelectorAll<SVGTextElement>(`${part} text`)]
    .filter((word) => word.getClientRects().length > 0)
    .map((word) => ({ text: word.textContent ?? '', ...wordBox(word) }));
const meet = (one: Box, other: Box) =>
  one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom;

/** The line of what was paid, by its points a pixel apart. */
function stepsOf(chart: Element): Box[] {
  const line = chart.querySelector<SVGPathElement>('path[class*="stroke-ink"]:not([opacity])');
  if (!line) return [];
  const page = line.getScreenCTM() as DOMMatrix;
  return Array.from({ length: Math.ceil(line.getTotalLength()) + 1 }, (_, at) => {
    const { x, y } = line.getPointAtLength(at).matrixTransform(page);
    return { left: x, right: x, top: y, bottom: y };
  });
}

/**
 * No word meets another, the line of what was paid or the chart's edge. Only the name may stand on the line, and only
 * before the script: a server's picture is stretched, and the line leaves the place it was written for.
 */
async function standClear(chart: Element, isServed = false) {
  const words = wordsIn(chart);
  const { left, right, top, bottom } = box(chart);
  const steps = stepsOf(chart);
  const onLine = isServed ? wordsIn(chart, '[data-slot="worth-name"]') : [];
  const faults = words.flatMap((word, at) => [
    ...words
      .slice(at + 1)
      .filter((other) => meet(word, other))
      .map((other) => `${word.text} meets ${other.text}`),
    ...(word.left < left + 4 || word.right > right - 4 || word.top < top || word.bottom > bottom
      ? [`${word.text} is cut`]
      : []),
    ...(!onLine.some(({ text }) => text === word.text) && steps.some((step) => meet(word, step))
      ? [`${word.text} is on the line`]
      : []),
  ]);
  const ticks = [...chart.querySelectorAll('[data-slot="worth-days"] rect')].map(box);
  if (ticks.some((tick) => tick.left < left - 0.01 || tick.right > right + 0.01)) faults.push('A tick is cut');
  await expect(faults).toEqual([]);
}

async function wordsStandClear(canvas: Element) {
  await document.fonts.ready;
  for (const chart of charts(canvas)) {
    await waitFor(() => expect(isDrawn(chart)).toBe(true));
    await standClear(chart);
  }
}

export const Monthly: Story = {
  play: async ({ canvasElement }) => {
    await wordsStandClear(canvasElement);
    const [chart] = charts(canvasElement) as [HTMLElement];
    await reachesBothEdges(chart);
    await expect(box(chart).height).toBe(206);
    const widths = [...chart.querySelectorAll('path')].map((path) => getComputedStyle(path).strokeWidth);
    await expect(widths.slice(-4)).toEqual(['1px', '5.5px', '2.2px', '1px']);
    await expect(wordsIn(chart, '[data-slot="worth-note"]').map(({ text }) => text)).toEqual(['Highest, 6 Oct 2025']);
    await expect(wordsIn(chart, '[data-slot="worth-name"]').map(({ text }) => text)).toEqual(['Invested']);
    const sizes = [...chart.querySelectorAll('text')].map((word) => getComputedStyle(word).fontSize);
    // The name, the amounts and days, and the note.
    await expect(sizes.filter((size, at) => size !== sizes[at - 1])).toEqual(['15px', '13px', '15px']);
  },
};

export const FewInFiveYears: Story = { args: worthOf('fewInFiveYears') };

/** Worth less than was paid from the first month on: the line stands above the bands. */
export const Loss: Story = { args: worthOf('loss') };

export const ManyTimes: Story = { args: worthOf('manyTimes') };

export const ElevenYears: Story = {
  args: worthOf('elevenYears'),
  play: async ({ canvasElement }) => {
    await wordsStandClear(canvasElement);
    const [chart] = charts(canvasElement) as [HTMLElement];
    await expect(bandsOf(chart)).toHaveLength(12);
    await reachesBothEdges(chart);
  },
};

/** The highest day is a little over a round amount, so the axis ends far above it. */
export const JustOverAStep: Story = { args: worthOf('overAStep') };

export const BegunAgain: Story = { args: worthOf('begunAgain') };

/** Half of the units have no known cost: the line tells only what is known. */
export const UnknownCost: Story = { args: worthOf('unknownCost') };

/** Half a year without a close: the bands end and begin again, and the line of what was paid runs on. */
export const HoleOfHalfAYear: Story = {
  args: worthOf('hole'),
  play: async ({ args, canvasElement }) => {
    await wordsStandClear(canvasElement);
    const [chart] = charts(canvasElement) as [HTMLElement];
    const { from, to, points } = args.shape;
    const next = points.findIndex(({ day }, at) => day - (points[at - 1]?.day ?? day) > 45);
    const [left, right] = [next - 1, next].map(
      (at) => (((points[at]?.day ?? from) - from) / (to - from)) * box(chart).width,
    ) as [number, number];
    await expect(right - left).toBeGreaterThan(40);
    // A fifth of the way from the floor at 179 px to the end of the axis at 40.
    const isDrawnAt = (x: number) =>
      bandsOf(chart).some((band) => (band as SVGPathElement).isPointInFill(new DOMPoint(x, 179 - 139 / 5)));
    await expect([left - 1, left + 1, (left + right) / 2, right - 1, right + 1].map(isDrawnAt)).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
  },
};

export const FirstDays: Story = {
  render: () => (
    <Pictures
      of={[
        { title: 'One purchase, today', record: 'today' },
        { title: 'One purchase, yesterday', record: 'yesterday' },
        { title: 'One purchase, last month', record: 'lastMonth' },
        { title: 'Many, and one today', record: 'manyAndToday' },
      ]}
    />
  ),
};

/** A purchase made today, over what was bought long before: one day has no width, and it is seen all the same. */
export const LoneAtTheEdge: Story = {
  args: worthOf('loneToday'),
  play: async ({ canvasElement }) => {
    await wordsStandClear(canvasElement);
    const [chart] = charts(canvasElement) as [HTMLElement];
    const lone = box(bandsOf(chart).at(-1) as Element);
    await expect(lone.width).toBeCloseTo(2, 1);
    await expect(lone.right).toBeCloseTo(box(chart).right, 1);
    await expect(lone.height).toBeGreaterThan(20);
  },
};

export const LargeAndSmall: Story = {
  render: () => (
    <Pictures
      of={[
        { title: '€123,456,789.01', record: 'large' },
        { title: 'Fifty cents', record: 'small' },
      ]}
    />
  ),
};

export const Ranges: Story = {
  render: () => (
    <Pictures
      of={(['all', '5y', '3y', '1y', '6m', '1m'] as const).map((range) => ({
        title: `Eleven years, range ${range}`,
        record: 'elevenYears',
        range,
      }))}
    />
  ),
};

export const Narrow: Story = { render: () => <Pictures className={PHONE} of={TIGHT} /> };

export const NarrowWithLargeText: Story = {
  ...Narrow,
  play: async ({ canvasElement }) => {
    setText('200%');
    await wordsStandClear(canvasElement);
  },
};

export const InPortuguese: Story = {
  render: () => <Pictures className={PHONE} of={TIGHT.map((one) => ({ ...one, lang: 'pt' }))} />,
  play: async ({ canvasElement }) => {
    await wordsStandClear(canvasElement);
    // As the reference writes them: "Mai", "Jan 2026", and a day with its dot, "8 dez.".
    const named = charts(canvasElement).flatMap((chart) => wordsIn(chart, '[data-slot="worth-days"]'));
    const other = named.filter(({ text }) => !/^(\d{4}|[A-Z][a-zç]{2}( \d{4})?|\d{1,2} [a-zç]{3}\.)$/.test(text));
    await expect(other.map(({ text }) => text)).toEqual([]);
  },
};

/** Without its amounts a picture keeps every other word in its place. */
export const ShownAndHidden: Story = {
  render: () => (
    <div className="grid sm:grid-cols-2">
      <Pictures of={TIGHT} />
      <Pictures of={TIGHT.map((one) => ({ ...one, title: `${one.title}, amounts hidden`, isHidden: true }))} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await wordsStandClear(canvasElement);
    const all = charts(canvasElement);
    const placed = (chart: Element) => {
      const { left, top } = box(chart);
      return wordsIn(chart)
        .filter(({ text }) => !text.includes('€'))
        .map((word) => [word.text, Math.round(word.left - left), Math.round(word.top - top)]);
    };
    for (const [at, shown] of all.slice(0, TIGHT.length).entries()) {
      const hidden = all[at + TIGHT.length] as HTMLElement;
      await expect(shown.textContent).toContain('€');
      await expect(hidden.textContent).not.toContain('€');
      await expect(placed(hidden)).toEqual(placed(shown));
    }
  },
};

export const Empty: Story = {
  args: { shape: { ...MONTHLY.shape, points: [], bands: [], steps: [] }, words: { ...MONTHLY.words, highest: null } },
  play: async ({ canvasElement }) => {
    const [chart] = charts(canvasElement) as [HTMLElement];
    await expect(chart.querySelectorAll('path')).toHaveLength(2);
  },
};

export const LargeText: Story = {
  play: async ({ canvasElement }) => {
    const [chart] = charts(canvasElement) as [HTMLElement];
    const { height } = box(chart);
    setText('200%');
    await expect(box(chart).height).toBe(height * 2);
    await wordsStandClear(canvasElement);
    // The room above the axis' end has grown with it.
    const grid = chart.querySelector('path') as Element;
    await expect(box(grid).bottom - box(chart).top).toBeCloseTo(219, 0);
    await expect(box(grid).top - box(chart).top).toBeCloseTo(80, 0);
  },
};

/** A window snapped past 900 px: the page's side grows by what the width gains, and the room between stays as wide. */
export const SideAndWidth: Story = {
  render: (args) => (
    <div data-testid="host" className="w-[320px] [--pad:20px]">
      <WorthChart {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const host = canvas.getByTestId('host');
    const [chart] = charts(canvasElement) as [HTMLElement];
    const room = () => chart.clientWidth - 2 * px(getComputedStyle(chart).paddingLeft);
    // Nothing shows the side yet, so a second watch counts what the chart is told.
    const told = fn();
    const end = watchPicture(chart, told);
    for (const [width, side] of [
      [352, 36],
      [320, 20],
    ] as const) {
      await twoFrames();
      told.mockClear();
      host.className = '';
      host.style.width = `${width}px`;
      host.style.setProperty('--pad', `${side}px`);
      await expect(room()).toBe(280);
      await waitFor(() => expect(views(chart)).toEqual([`0 0 ${width} 206`, `0 0 ${width} 206`]));
      await expect(told).toHaveBeenCalled();
    }
    // The side alone, as where a scrollbar takes what the window gained.
    await twoFrames();
    told.mockClear();
    host.style.setProperty('--pad', '36px');
    await waitFor(() => expect(told).toHaveBeenCalled());
    end();
  },
};

/** The width moves while React draws and moves back before a frame: the chart stays as wide as it was last told. */
export const WidthWhileDrawing: Story = {
  ...SideAndWidth,
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const { style } = canvas.getByTestId('host');
    const [chart] = charts(canvasElement) as [HTMLElement];
    await movedWhileDrawing(
      () => style.setProperty('width', '352px'),
      () => style.removeProperty('width'),
    );
    await expect(views(chart)).toEqual(['0 0 320 206', '0 0 320 206']);
  },
};

/** What a server sends, before any script: drawn 320 px wide, and stretched where the page is wider. */
export const BeforeTheScript: Story = {
  render: (args) => (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, and the keys must reach it
    <section aria-label="Three widths" tabIndex={0} className="flex gap-8 overflow-x-auto">
      {['w-[320px]', 'w-[390px]', 'w-[1280px]'].map((width) => (
        <div
          key={width}
          className={`flex-none ${width}`}
          ref={(host) => {
            if (host) host.innerHTML = renderToString(<WorthChart {...args} />);
          }}
        />
      ))}
    </section>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const served = charts(canvasElement);
    await expect(served.map((chart) => box(chart).width)).toEqual([320, 390, 1280]);
    for (const chart of served) {
      await expect(views(chart)).toEqual(['0 0 320 206', '0 0 320 206']);
      await reachesBothEdges(chart);
      await standClear(chart, true);
    }
  },
};

const THIRDS = ['aYearAgo', 'overAStep', 'monthly'] as const;

/** Served charts one under the other: by themselves, those whose highest day stands in each third of the picture. */
const Served = ({
  width,
  records = THIRDS,
  lang = 'en',
}: {
  readonly width: string;
  readonly records?: readonly RecordName[];
  readonly lang?: 'en' | 'pt';
}) => (
  <section
    aria-label={`Served records, ${lang}`}
    lang={lang}
    // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, and the keys must reach it
    tabIndex={0}
    className="flex flex-col gap-8 overflow-x-auto"
  >
    {records.map((record) => (
      <div
        key={record}
        className={`flex-none ${width}`}
        ref={(host) => {
          if (host) host.innerHTML = renderToString(<WorthChart {...worthOf(record, { lang })} />);
        }}
      />
    ))}
  </section>
);

/** Each note is whole on the page and has its point under it, one in each third. */
async function notesHoldTheirPoints(canvas: Element, width: number) {
  const thirds: number[] = [];
  for (const chart of charts(canvas)) {
    const page = box(chart);
    await expect(page.width).toBe(width);
    await expect(views(chart).map((view) => view?.split(' ')[2])).toEqual(['320', '320']);
    const note = wordsIn(chart, '[data-slot="worth-note"]')[0] as Box;
    const { left, right } = box(chart.querySelector('[data-slot="worth-note"] circle') as Element);
    const point = (left + right) / 2;
    thirds.push(Math.floor(((point - page.left) / page.width) * 3));
    await expect(note.left).toBeLessThan(point);
    await expect(note.right).toBeGreaterThan(point);
    const cut = wordsIn(chart).filter((word) => word.left < page.left || word.right > page.right);
    await expect(cut.map(({ text }) => text)).toEqual([]);
  }
  await expect(thirds).toEqual([0, 1, 2]);
}

/** The narrowest phone with the largest text, still without a script: no word meets another or leaves the page. */
export const BeforeTheScriptWithLargeText: Story = {
  render: () => (
    <>
      <Served
        width="w-[320px] [--pad:1.25rem]"
        records={['aYearAgo', 'overAStep', 'elevenYears', ...TIGHT.map(({ record }) => record)]}
      />
      <Served
        width="w-[320px] [--pad:1.25rem]"
        records={['elevenYears', ...TIGHT.map(({ record }) => record)]}
        lang="pt"
      />
    </>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const served = charts(canvasElement);
    const said = (chart: Element, part = '') => wordsIn(chart, part).map(({ text }) => text);
    const whole = served.map((chart) => said(chart));
    await expect(whole).toEqual(
      served.map((chart) => [...chart.querySelectorAll('text')].map((word) => word.textContent)),
    );
    setText('200%');
    await twoFrames();
    for (const chart of served) {
      await standClear(chart, true);
      await expect(said(chart, '[data-slot="worth-name"]')).toHaveLength(1);
      await expect(said(chart, '[data-slot="worth-days"]')).not.toEqual([]);
    }
  },
};

export const BeforeTheScriptOnAWidePage: Story = {
  render: () => <Served width="w-[1280px]" />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    await notesHoldTheirPoints(canvasElement, 1280);
    for (const chart of charts(canvasElement)) await standClear(chart, true);
  },
};

export const ServerFirst: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ args, canvas }) => {
    await document.fonts.ready;
    const host = canvas.getByTestId('host');
    const chart = <WorthChart {...args} />;
    host.innerHTML = renderToString(chart);
    const [before] = charts(host) as [HTMLElement];
    const { height } = box(before);
    await reachesBothEdges(before);

    const errors: unknown[] = [];
    const root = hydrateRoot(host, chart, { onRecoverableError: (error) => errors.push(error) });
    await waitFor(() => expect(isDrawn(before)).toBe(true));
    await expect(box(before).height).toBe(height);
    await expect(charts(host)[0]).toBe(before);
    await reachesBothEdges(before);
    await expect(errors).toEqual([]);
    root.unmount();
    host.innerHTML = renderToString(chart);
  },
};
