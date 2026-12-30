import type { Meta, StoryObj } from '@storybook/react-vite';
import { Activity, StrictMode, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, fn, type Mock, waitFor } from 'storybook/test';
import { twoFrames } from '#lib/picture.testing';
import { underAFinger } from '#lib/states.testing';
import type { WorthShape } from '#lib/worth-layout';
import type { WorthWords } from '#lib/worth-words';
import { worthOf } from '../../test/worth-records';
import { AmountsHidden } from './amount';
import { Button } from './button';
import { TextLink } from './text-link';
import { WorthChart } from './worth-chart';

// The chart of worth over time under a finger, a mouse and the keys (docs/UX.md §10). After every step a play asks what
// the hand stands on and which words gave way to it, and at its end whether a move changed anything else in the page.

const LABEL = 'Value over time';
const TODAY = Date.UTC(2026, 11, 30);

type Drawn = { readonly shape: WorthShape; readonly words: WorthWords };
type PageProps = Drawn & { readonly onShow: (index: number | null) => void };

const dateOf = ({ points, to }: WorthShape, index: number) =>
  new Date(TODAY + ((points[index]?.day ?? to) - to) * 86_400_000).toISOString().slice(0, 10);
/** The points are parts of the axis, so a line of the grid says how many euros one of them is. */
const sayIn = ({ shape, words }: Drawn) => {
  const [line] = words.lines;
  const euros = line ? Number(line.text.replace(/\D/g, '')) / line.at : 1;
  return (index: number, hidden: boolean) =>
    `${dateOf(shape, index)}. Worth ${hidden ? 'hidden' : `€${Math.round((shape.points[index]?.value ?? 0) * euros)}`}.`;
};

/** With the day in words above it, as on Home, so it renders with every point. */
function Page({ shape, words, onShow }: PageProps) {
  const [shown, setShown] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const say = sayIn({ shape, words });
  return (
    <AmountsHidden hidden={hidden} word="hidden">
      <div className="px-pad pt-6 pb-3">
        <TextLink href="#purchase">Add a purchase</TextLink>
        <p data-testid="said" className="text-ink-2 text-small">
          {shown === null ? 'The last day' : say(shown, hidden)}
        </p>
      </div>
      <WorthChart
        shape={shape}
        words={words}
        reading={{
          label: LABEL,
          day: (index) => dateOf(shape, index),
          say,
          onShow: (index) => {
            setShown(index);
            onShow(index);
          },
        }}
      />
      <div className="px-pad py-6">
        <Button onClick={() => setHidden(!hidden)}>{hidden ? 'Show amounts' : 'Hide amounts'}</Button>
      </div>
    </AmountsHidden>
  );
}

const meta = {
  title: 'Components/WorthChart/Reading',
  component: Page,
  parameters: { layout: 'fullscreen' },
  args: { ...worthOf('monthly'), onShow: fn() },
  beforeEach: () => () => {
    setText('');
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (part: Element) => part.getBoundingClientRect();
const slot = (root: Element, name: string) => root.querySelector(`[data-slot="${name}"]`) as HTMLElement;
const isSeen = (part: Element) => getComputedStyle(part).visibility === 'visible';
const px = (value: string) => Number(value.replace('px', ''));
const setText = (size: string) => {
  document.documentElement.style.fontSize = size;
};
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The chart of a story, once it is measured and listens. */
async function read(at: Element, { shape, words: said, onShow }: PageProps) {
  const say = sayIn({ shape, words: said });
  const chart = slot(at, 'worth-chart');
  const picture = slot(chart, 'worth-picture');
  const [veil, line, paid, worth] = slot(chart, 'worth-hand').children as unknown as readonly [
    SVGElement,
    SVGElement,
    SVGElement,
    SVGElement,
  ];
  const input = chart.querySelector('input') as HTMLInputElement;
  const words = () => [...chart.querySelectorAll('[data-word]')].filter((word) => word.childElementCount > 0);
  const isDrawn = () =>
    expect(Number(chart.querySelector('svg > svg')?.getAttribute('viewBox')?.split(' ')[2])).toBeCloseTo(
      box(chart).width,
      1,
    );
  await document.fonts.ready;
  chart.scrollIntoView({ block: 'nearest' });
  await waitFor(isDrawn);
  await twoFrames();

  const watch = new MutationObserver(() => {});
  watch.observe(chart, { subtree: true, childList: true, characterData: true, attributes: true });

  const xOf = (index: number) => {
    const { from, to, points } = shape;
    const { left, width } = box(chart);
    return left + (((points[index]?.day ?? Number.NaN) - from) / (to - from || 1)) * width;
  };
  /** A pointer's event where the browser would send it: a finger has parts of a px, as phones give them. */
  const point = (type: string, place: number, pointerType = 'touch') => {
    const { left, right, top } = box(chart);
    const [x, y] = [Math.min(Math.max(place, left), right - 0.3), top + 60];
    document
      .elementFromPoint(Math.min(x, right - 1), y)
      ?.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerType, bubbles: true, cancelable: true }));
  };

  return {
    chart,
    picture,
    input,
    paid,
    words,
    point,
    xOf,
    isDrawn,
    tap(index: number) {
      point('pointerdown', xOf(index));
      point('pointerup', xOf(index));
    },
    hover: (index: number) => point('pointermove', xOf(index), 'mouse'),
    leave: () => picture.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })),
    key: (name: string) =>
      input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })),
    /** The hand stands on this point and all that has to know does. Null: at rest. */
    async stands(index: number | null, hidden = false) {
      await waitFor(() => expect((onShow as Mock).mock.lastCall?.[0] ?? null).toBe(index));
      const last = shape.points.length - 1;
      await expect(input.valueAsNumber).toBe(index ?? last);
      await expect(input).toHaveAttribute('aria-valuetext', say(index ?? last, hidden));
      await expect([veil, line, paid, worth].map(isSeen)).toEqual(Array(4).fill(index !== null));
      if (index === null) {
        await expect(words().every(isSeen)).toBe(true);
        return;
      }
      const x = xOf(index);
      const { left, right } = box(chart);
      const text = px(getComputedStyle(document.documentElement).fontSize) / 16;
      await expect(Math.abs((box(worth).left + box(worth).right) / 2 - x)).toBeLessThan(0.1);
      await expect(Math.abs((box(line).left + box(line).right) / 2 - x)).toBeLessThan(2 * text);
      await expect(box(line).left).toBeGreaterThanOrEqual(left - 0.1);
      await expect(box(line).right).toBeLessThanOrEqual(right + 0.1);
      await expect(Math.abs(box(veil).left - x) + Math.abs(box(veil).right - right)).toBeLessThan(0.2);
      const note = slot(chart, 'worth-note');
      await expect(isSeen(note)).toBe(false);
      // Every word the line comes near to, by where it is on the page, and the note always.
      const near = words().filter((word) => {
        const { left: from, right: to } = box(word);
        return word === note || (x > from - 6 * text && x < to + 6 * text);
      });
      await expect(words().filter((word) => !isSeen(word))).toEqual(near);
    },
    /** Nothing in the chart has changed but the hand, the slider and which words are away. */
    async onlyTheHandMoved() {
      await twoFrames();
      const other = watch
        .takeRecords()
        .filter(
          ({ target, attributeName }) =>
            attributeName !== 'data-away' && !(target as Element).closest('input, [data-slot="worth-hand"]'),
        );
      await expect(other.map(({ target, attributeName }) => [target.nodeName, attributeName])).toEqual([]);
      watch.disconnect();
    },
  };
}
type Hand = Awaited<ReturnType<typeof read>>;

/** The point in the middle of a word, and its element. */
const underWord = ({ words, xOf }: Hand, { points }: WorthShape, name: string) => {
  const word = words().find((one) => one.matches(`[data-word^="${name}"]`)) as Element;
  const middle = (box(word).left + box(word).right) / 2;
  const index = points.reduce(
    (best, _, at) => (Math.abs(xOf(at) - middle) < Math.abs(xOf(best) - middle) ? at : best),
    0,
  );
  return { word, index };
};

/** A finger, a mouse and the keys one after the other, each on two neighbours. */
export const Neighbours: Story = {
  beforeEach: underAFinger,
  play: async ({ args, canvas, canvasElement }) => {
    const { picture, input, point, xOf, tap, hover, leave, key, stands, onlyTheHandMoved } = await read(
      canvasElement,
      args,
    );
    await stands(null);
    // Up and down stay the page's, and the slider takes no press.
    await expect(getComputedStyle(picture).touchAction).toBe('pan-y');
    await expect(getComputedStyle(input).pointerEvents).toBe('none');
    for (const index of [60, 61]) {
      tap(index);
      await stands(index);
      await expect(canvas.getByTestId('said')).toHaveTextContent(dateOf(args.shape, index));
    }
    // One that slides is followed, while the words above render with every point.
    point('pointerdown', xOf(80));
    for (const index of [78, 77]) {
      point('pointermove', xOf(index));
      await stands(index);
    }
    point('pointerup', xOf(77));
    for (const index of [120, 121]) {
      hover(index);
      await stands(index);
    }
    // The page is elsewhere for the keys, so a mouse that leaves takes everything with it.
    leave();
    await stands(null);

    input.focus();
    await stands(null);
    for (const [name, index] of [
      ['ArrowLeft', args.shape.points.length - 2],
      ['ArrowLeft', args.shape.points.length - 3],
      ['Home', 0],
      ['ArrowRight', 1],
      ['Escape', null],
      ['PageDown', args.shape.points.length - 13],
    ] as const) {
      key(name);
      await stands(index);
    }
    // With the keys on a day, a mouse that leaves goes back to it.
    hover(60);
    await stands(60);
    leave();
    await stands(args.shape.points.length - 13);
    tap(61);
    await stands(61);
    await onlyTheHandMoved();
  },
};

/** A finger that scrolls the page past the chart reads nothing, and what was read before it comes back. */
export const ScrolledPast: Story = {
  beforeEach: underAFinger,
  play: async ({ args, canvasElement }) => {
    const { point, xOf, tap, stands, onlyTheHandMoved } = await read(canvasElement, args);
    const calls = () => (args.onShow as Mock).mock.calls.length;
    point('pointerdown', xOf(90));
    point('pointercancel', xOf(90));
    await wait(200);
    await stands(null);
    await expect(calls()).toBe(0);

    tap(60);
    await stands(60);
    // The page takes it only after the hand has followed.
    point('pointerdown', xOf(90));
    await stands(90);
    point('pointercancel', xOf(90));
    await stands(60);
    await onlyTheHandMoved();
  },
};

// Only the test runner has real keys, so an open Storybook leaves this story out (`!dev`).
export const Keys: Story = {
  tags: ['!dev'],
  play: async ({ args, canvas, canvasElement }) => {
    const { userEvent: keys } = await import('vitest/browser');
    const { picture, input, stands } = await read(canvasElement, args);
    const last = args.shape.points.length - 1;
    const ring = () => getComputedStyle(picture).outlineStyle;
    (canvasElement.querySelector('a') as HTMLElement).focus();
    await expect(ring()).toBe('none');
    await keys.keyboard('{Tab}');
    await expect(input).toHaveFocus();
    await expect(canvas.getByRole('slider', { name: LABEL })).toBe(input);
    await expect(ring()).toBe('solid');
    await stands(null);
    for (const [name, index] of [
      ['{ArrowRight}', last],
      ['{ArrowLeft}', last - 1],
      ['{PageDown}', last - 13],
      ['{PageUp}', last - 1],
      ['{Home}', 0],
      ['{ArrowUp}', 1],
      ['{ArrowDown}', 0],
      ['{End}', last],
      ['{Escape}', null],
      ['{ArrowLeft}', last - 1],
    ] as const) {
      await keys.keyboard(name);
      await stands(index);
    }
    // One stop, and what the keys read goes with them.
    await keys.keyboard('{Tab}');
    await expect(canvas.getByRole('button')).toHaveFocus();
    await stands(null);
    await expect(ring()).toBe('none');
  },
};

const onPoint = (part: number): Story => ({
  play: async ({ args, canvasElement }) => {
    const hand = await read(canvasElement, args);
    const index = Math.round((args.shape.points.length - 1) * part);
    hand.tap(index);
    await hand.stands(index);
    await hand.onlyTheHandMoved();
  },
});
export const InTheMiddle: Story = onPoint(0.4);
export const OnTheFirstDay: Story = onPoint(0);
/** At rest the last day has no hand, and here it is read. */
export const OnTheLastDay: Story = onPoint(1);

const underA = (name: string): Story => ({
  play: async ({ args, canvasElement }) => {
    const hand = await read(canvasElement, args);
    const { word, index } = underWord(hand, args.shape, name);
    await expect(isSeen(word)).toBe(true);
    hand.tap(index);
    await hand.stands(index);
    await expect(isSeen(word)).toBe(false);
    await hand.onlyTheHandMoved();
  },
});
/** A mouse stands on whole px, and the last of them is one short of the last day. */
export const MouseOnTheLastPx: Story = {
  play: async ({ args, canvasElement }) => {
    const { chart, point, stands } = await read(canvasElement, args);
    point('pointermove', box(chart).left, 'mouse');
    await stands(0);
    point('pointermove', box(chart).right - 1, 'mouse');
    await stands(args.shape.points.length - 1);
  },
};

/** The name and its ground are away, and so nothing is between the line and the shades. */
export const UnderTheName: Story = underA('name');
export const UnderAEuro: Story = underA('euro');

/** Before the first cost that is known there is no hollow dot. */
export const NothingPaidYet: Story = {
  args: (({ shape, words }) => ({ shape: { ...shape, steps: shape.steps.slice(12) }, words }))(worthOf('monthly')),
  play: async ({ args, canvasElement }) => {
    const { tap, stands, paid } = await read(canvasElement, args);
    tap(20);
    await stands(20);
    await expect(box(paid).width).toBe(0);
  },
};

/** The amounts go while a day is read, as the key H does it: the day stays, and no figure is left. */
export const AmountsHiddenWhileRead: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const { chart, input, tap, stands } = await read(canvasElement, args);
    tap(70);
    await stands(70);
    const calls = (args.onShow as Mock).mock.calls.length;
    for (const [press, hidden] of [
      ['Hide amounts', true],
      ['Show amounts', false],
      ['Hide amounts', true],
    ] as const) {
      canvas.getByRole('button', { name: press }).click();
      await waitFor(() => expect(chart.textContent?.includes('€')).toBe(!hidden));
      await stands(70, hidden);
      if (hidden) await expect(chart.outerHTML).not.toContain('€');
      await expect(input).toHaveAttribute('aria-valuetext', sayIn(args)(70, hidden));
    }
    await expect((args.onShow as Mock).mock.calls).toHaveLength(calls);
  },
};

/** Bought today: one day, at the picture's edge. */
export const OnePoint: Story = {
  args: worthOf('today'),
  play: async ({ args, canvasElement }) => {
    const { input, tap, key, stands } = await read(canvasElement, args);
    await expect(args.shape.points).toHaveLength(1);
    await stands(null);
    tap(0);
    await stands(0);
    for (const name of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) key(name);
    await stands(0);
    await expect(input.max).toBe('0');
  },
};

/** Nothing to read: no stop for the keys, and a finger finds nothing. */
export const NoPoint: Story = {
  args: (({ shape, words }) => ({
    shape: { ...shape, points: [], bands: [], steps: [] },
    words: { ...words, highest: null },
  }))(worthOf('monthly')),
  play: async ({ args, canvas, canvasElement }) => {
    const { chart, input, point, xOf } = await read(canvasElement, args);
    await expect(input).not.toBeVisible();
    await expect(canvas.queryByRole('slider')).toBeNull();
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) point(type, box(chart).left + 100);
    point('pointermove', xOf(0) || box(chart).left + 100, 'mouse');
    await twoFrames();
    await expect(args.onShow).not.toHaveBeenCalled();
    await expect(slot(chart, 'worth-hand')).not.toHaveAttribute('data-up');
  },
};

const DAYS = Array.from({ length: 400 }, (_, at) => at);
/** As many points as there are px on a phone: each move draws the hand and nothing else. */
export const ManyPoints: Story = {
  args: (({ words }) => ({
    shape: {
      from: 0,
      to: 399,
      top: 2_000,
      points: DAYS.map((day) => ({ day, value: 900 + 700 * Math.sin(day / 60) + 100 * Math.sin(day / 7) })),
      bands: [{ years: 0, values: DAYS.map((day) => 900 + 700 * Math.sin(day / 60) + 100 * Math.sin(day / 7)) }],
      steps: [{ day: 0, against: 800 }],
    },
    words: { ...words, highest: null, lines: [], dates: { all: [], steps: [] } },
  }))(worthOf('monthly')),
  play: async ({ args, canvasElement }) => {
    const { hover, stands, onlyTheHandMoved } = await read(canvasElement, args);
    for (const index of DAYS.filter((at) => at % 3 === 0)) hover(index);
    await stands(399);
    hover(151);
    await stands(151);
    await onlyTheHandMoved();
  },
};

const MONTHLY = worthOf('monthly');
const LAST_YEAR = worthOf('monthly', { range: '1y' });
/** One point less before the day that is read, as when the record gets longer and its points stand further apart. */
const THINNER: Drawn = (({ shape, words }) => {
  const without = <T,>(all: readonly T[]) => all.filter((_, at) => at !== 5);
  return {
    shape: {
      ...shape,
      points: without(shape.points),
      bands: shape.bands.map((band) => ({ ...band, values: without(band.values) })),
    },
    words: { ...words, highest: null },
  };
})(MONTHLY);

/** Redrawn under a finger: the day stays while it is a point of the same range. */
export const DrawnAgain: Story = {
  render: function Changing({ onShow }) {
    const [drawn, setDrawn] = useState<Drawn>(MONTHLY);
    const [width, setWidth] = useState('320px');
    return (
      <>
        <div data-testid="host" style={{ width }}>
          <Page {...drawn} onShow={onShow} />
        </div>
        <div className="flex flex-wrap gap-2 px-pad">
          <Button onClick={() => setWidth(width === '320px' ? '280px' : '320px')}>Another width</Button>
          <Button onClick={() => setDrawn(THINNER)}>Other points</Button>
          <Button onClick={() => setDrawn(LAST_YEAR)}>Last year</Button>
        </div>
      </>
    );
  },
  play: async ({ args, canvas, canvasElement }) => {
    const press = (name: string) => canvas.getByRole('button', { name }).click();
    const calls = () => (args.onShow as Mock).mock.calls.map(([index]) => index);
    const whole = await read(canvasElement, args);
    whole.tap(70);
    await whole.stands(70);
    for (const width of [280, 320]) {
      press('Another width');
      await waitFor(() => expect(box(whole.chart).width).toBe(width));
      await waitFor(whole.isDrawn);
      await whole.stands(70);
    }
    await expect(calls()).toEqual([70]);

    press('Other points');
    const thinner = await read(canvasElement, { ...args, ...THINNER });
    await thinner.stands(69);
    await expect(calls()).toEqual([70, 69]);

    press('Last year');
    const lastYear = await read(canvasElement, { ...args, ...LAST_YEAR });
    await lastYear.stands(null);
    await expect(calls()).toEqual([70, 69, null]);
    lastYear.tap(20);
    await lastYear.stands(20);
  },
};

/** The picture goes while what says its day stays: it puts the day to rest as it goes, and comes back at rest. */
export const GoneWhileRead: Story = {
  args: MONTHLY,
  render: function Going({ shape, words, onShow }) {
    const [way, setWay] = useState('');
    const [shown, setShown] = useState<number | null>(null);
    const reading = {
      label: LABEL,
      day: (index: number) => dateOf(shape, index),
      say: sayIn({ shape, words }),
      onShow: (index: number | null) => {
        setShown(index);
        onShow(index);
      },
    };
    return (
      // It starts every script twice, and nobody hears of that.
      <StrictMode>
        <p data-testid="said">{shown === null ? 'The last day' : dateOf(shape, shown)}</p>
        <Activity mode={way === 'Hidden' ? 'hidden' : 'visible'}>
          {way !== 'Gone' && <WorthChart shape={shape} words={words} {...(way !== 'Not read' && { reading })} />}
        </Activity>
        <div className="flex flex-wrap gap-2 px-pad">
          {['Hidden', 'Gone', 'Not read'].map((name) => (
            <Button key={name} onClick={() => setWay(way === name ? '' : name)}>
              {name}
            </Button>
          ))}
        </div>
      </StrictMode>
    );
  },
  play: async ({ args, canvas, canvasElement }) => {
    const { onShow } = args;
    await read(canvasElement, args);
    await expect(onShow).not.toHaveBeenCalled();
    for (const name of ['Hidden', 'Gone', 'Not read']) {
      const press = () => canvas.getByRole('button', { name }).click();
      const { tap, stands } = await read(canvasElement, args);
      tap(70);
      await stands(70);
      (onShow as Mock).mockClear();
      press();
      await waitFor(() => expect(canvas.getByTestId('said')).toHaveTextContent('The last day'));
      await expect(canvasElement.querySelector('[data-away]')).toBeNull();
      press();
      await waitFor(() => expect(slot(canvasElement, 'worth-picture')).toBeVisible());
      const back = await read(canvasElement, args);
      await back.stands(null);
      await expect((onShow as Mock).mock.calls).toEqual([[null]]);
    }
  },
};

/** What tells the chart to measure does so for nothing at the start; only what moves something lays it out again. */
export const MeasuredForNothing: Story = {
  args: MONTHLY,
  render: ({ shape, words, onShow }) => (
    <div data-testid="host">
      <WorthChart
        shape={shape}
        words={words}
        // Asked once for each drawing of the picture.
        reading={{ label: LABEL, day: String, say: SAID, onShow }}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const chart = slot(canvasElement, 'worth-chart');
    const tellsOfFonts = async () => {
      SAID.mockClear();
      document.fonts.dispatchEvent(new Event('loadingdone'));
      await twoFrames();
    };
    await twoFrames();
    await tellsOfFonts();
    await expect(SAID).not.toHaveBeenCalled();

    // Another typeface changes how wide the words are and no other number.
    const x = () => Number(chart.querySelector('[data-slot="worth-note"] text')?.getAttribute('x'));
    const before = x();
    canvas.getByTestId('host').style.setProperty('--font-sans', 'monospace');
    await tellsOfFonts();
    await waitFor(() => expect(SAID).toHaveBeenCalled());
    await expect(Math.abs(x() - before)).toBeGreaterThan(1);
  },
};
const SAID = fn((index: number) => `Day ${index}`);

/** The narrowest phone with the largest text: the dots and the room beside the line grow with it. */
export const NarrowWithLargeText: Story = {
  render: (args) => (
    <div className="w-[320px] [--pad:20px]">
      <Page {...args} />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    setText('200%');
    const hand = await read(canvasElement, args);
    const { index } = underWord(hand, args.shape, 'name');
    hand.tap(index);
    await hand.stands(index);
    await expect(box(hand.paid).width).toBeGreaterThanOrEqual(16);
    hand.tap(90);
    await hand.stands(90);
  },
};

/** The server's slider is hidden until the script moves it, and hidden again when the script ends. */
export const ServerFirst: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ args, canvas }) => {
    const host = canvas.getByTestId('host');
    host.innerHTML = renderToString(<Page {...args} />);
    const input = host.querySelector('input') as HTMLInputElement;
    await expect(input).not.toBeVisible();
    const errors: unknown[] = [];
    const root = hydrateRoot(host, <Page {...args} />, { onRecoverableError: (error) => errors.push(error) });
    await waitFor(() => expect(input).not.toHaveAttribute('hidden'));
    const { tap, stands } = await read(host, args);
    tap(70);
    await stands(70);
    await expect(errors).toEqual([]);
    root.unmount();
    host.innerHTML = renderToString(<Page {...args} />);
  },
};
