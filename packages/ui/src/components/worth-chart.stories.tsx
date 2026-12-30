import type { Meta, StoryObj } from '@storybook/react-vite';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, fn, waitFor } from 'storybook/test';
import { movedWhileDrawing, twoFrames } from '#lib/picture.testing';
import { px, watchPicture } from '#lib/picture-measure';
import type { WorthShape } from '#lib/worth-layout';
import { WorthChart } from './worth-chart';

const day = (date: string) => Date.parse(date) / 86_400_000;
const TODAY = day('2026-12-30');

/** An invented price for each day up to today: long waves, with a walk of small steps over them, never a smooth curve. */
const PRICES = (() => {
  const from = day('2016-01-01');
  let state = 7;
  let walk = 0;
  return Array.from({ length: TODAY - from + 1 }, (_, at) => {
    state = (state * 48_271) % 2_147_483_647;
    walk = walk * 0.985 + (state / 2_147_483_647 - 0.5) * 0.09;
    return 400 * Math.exp(at / 1900 + 0.45 * Math.sin(at / 230 - 0.6) + 0.12 * Math.sin(at / 47) + walk);
  });
})();
const price = (on: number) => PRICES[PRICES.length - 1 - (TODAY - on)] ?? 0;

type Bought = readonly [on: number, cost: number];

/** One purchase on the third of each month, from a January to the last December, of changing amounts. */
const monthly = (from: number, to: number, cost: number): Bought[] =>
  Array.from({ length: (to - from + 1) * 12 }, (_, at) => [
    Date.UTC(from, at, 3) / 86_400_000,
    cost * ([1, 0.5, 2, 1, 1.5][at % 5] ?? 1),
  ]);

/** What the purchases are worth every `pace` days and today, by the whole years each has been held. */
function worth(bought: readonly Bought[], pace: number, hole: readonly [number, number] = [0, 0]): WorthShape {
  const from = bought[0]?.[0] ?? TODAY - 365;
  const days = Array.from({ length: Math.ceil((TODAY - from) / pace) }, (_, at) => from + at * pace)
    .concat(TODAY)
    .filter((on) => on < hole[0] || on > hole[1]);
  const age = ([on]: Bought) => Math.floor((TODAY - on) / 365.25);
  const bands = [...new Set(bought.map(age))].map((years) => ({
    years,
    values: days.map((on) =>
      bought
        .filter((one) => age(one) === years && one[0] <= on)
        .reduce((sum, [at, cost]) => sum + (cost / price(at)) * price(on), 0),
    ),
  }));
  const points = days.map((on, at) => ({
    day: on,
    value: bands.reduce((sum, { values }) => sum + (values[at] ?? 0), 0),
  }));
  // The first round amount above all of them, as an axis ends.
  const highest = Math.max(...points.map(({ value }) => value));
  const unit = 10 ** Math.floor(Math.log10(highest));
  let against = 0;
  return {
    from,
    to: TODAY,
    top: Math.ceil(highest / unit) * unit,
    points,
    bands,
    steps: bought.map(([on, cost]) => {
      against += cost;
      return { day: on, against };
    }),
  };
}

const MONTHLY = worth(monthly(2023, 2026, 120), 3);
const ELEVEN = worth(monthly(2016, 2026, 150), 14);
const JOINED_TODAY = worth([...monthly(2024, 2024, 100), [TODAY, 1500]], 3);
const HOLE = worth(monthly(2023, 2026, 120), 3, [day('2024-09-10'), day('2025-03-10')]);
const EMPTY: WorthShape = { from: TODAY - 365, to: TODAY, top: 100, points: [], bands: [], steps: [] };

const meta = {
  title: 'Components/WorthChart',
  component: WorthChart,
  parameters: { layout: 'fullscreen' },
  args: { shape: MONTHLY, lines: [0.5, 1] },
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
  const floor = chart.querySelector('svg > svg:last-child > path:last-child') as Element;
  const bands = bandsOf(chart).map(box);
  await expect(Math.abs(box(floor).left - left)).toBeLessThan(0.6);
  await expect(Math.abs(box(floor).right - right)).toBeLessThan(0.6);
  await expect(Math.abs(Math.min(...bands.map((band) => band.left)) - left)).toBeLessThan(0.6);
  await expect(Math.abs(Math.max(...bands.map((band) => band.right)) - right)).toBeLessThan(0.6);
}

export const Monthly: Story = {
  play: async ({ canvasElement }) => {
    const [chart] = charts(canvasElement) as [HTMLElement];
    await waitFor(() => expect(isDrawn(chart)).toBe(true));
    await reachesBothEdges(chart);
    await expect(box(chart).height).toBe(206);
    const widths = [...chart.querySelectorAll('path')].map((path) => getComputedStyle(path).strokeWidth);
    await expect(widths.slice(-4)).toEqual(['1px', '5.5px', '2.2px', '1px']);
  },
};

export const ElevenBands: Story = {
  args: { shape: ELEVEN },
  play: async ({ canvasElement }) => {
    const [chart] = charts(canvasElement) as [HTMLElement];
    await expect(bandsOf(chart)).toHaveLength(11);
    await reachesBothEdges(chart);
  },
};

/** A purchase made today, over what was bought long before: one day has no width, and it is seen all the same. */
export const LoneAtTheEdge: Story = {
  args: { shape: JOINED_TODAY },
  play: async ({ canvasElement }) => {
    const [chart] = charts(canvasElement) as [HTMLElement];
    await waitFor(() => expect(isDrawn(chart)).toBe(true));
    const lone = box(bandsOf(chart).at(-1) as Element);
    await expect(lone.width).toBeCloseTo(2, 1);
    await expect(lone.right).toBeCloseTo(box(chart).right, 1);
    await expect(lone.height).toBeGreaterThan(20);
  },
};

/** Half a year without a close: the bands end and begin again, and the line of what was paid runs on. */
export const HoleOfHalfAYear: Story = { args: { shape: HOLE } };

export const Empty: Story = {
  args: { shape: EMPTY },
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
    await waitFor(() => expect(isDrawn(chart)).toBe(true));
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
    const served = charts(canvasElement);
    await expect(served.map((chart) => box(chart).width)).toEqual([320, 390, 1280]);
    for (const chart of served) {
      await expect(views(chart)).toEqual(['0 0 320 206', '0 0 320 206']);
      await reachesBothEdges(chart);
    }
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
