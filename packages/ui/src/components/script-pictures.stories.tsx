import type { StoryObj } from '@storybook/react-vite';
import type { ComponentProps, ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, fn, spyOn, waitFor } from 'storybook/test';
import { drawnAlike } from '#lib/alike.testing';
import { twoFrames, withoutOwnMouse } from '#lib/picture.testing';
import { scriptRuler } from '#lib/script-ruler';
import { scriptStrip } from '#lib/script-strip';
import { scriptWorth, type WorthGiven } from '#lib/script-worth';
import { type Drawn, dateOf, sayIn, thinned, worthOf } from '../../test/worth-records';
import { AgeRuler } from './age-ruler';
import { Button } from './button';
import { Strip } from './strip';
import stripMeta, { Nine, One, Sixty } from './strip.stories';
import stripReading, * as stripPlays from './strip-reading.stories';
import { TextLink } from './text-link';
import { WorthChart } from './worth-chart';
import * as chartPlays from './worth-chart-reading.stories';

// A strip and a chart on a page without React (docs/DESIGN.md §8): the server's markup, and the script that draws and
// reads it. The plays are React's own, unchanged, and what both draw is compared part by part.

let letMouseIn = () => {};

export default {
  title: 'Components/Script pictures',
  // A mouse that rests on one of two pictures leaves its mark there and not on the other. A person's comes back after
  // the play.
  beforeEach: () => {
    letMouseIn = withoutOwnMouse();
    return letMouseIn;
  },
  afterEach: () => letMouseIn(),
};

type StripProps = ComponentProps<typeof Strip>;
type ChartProps = Drawn & { readonly onShow: (index: number | null) => void };

const slot = (root: Element, name: string) => root.querySelector(`[data-slot="${name}"]`) as HTMLElement;
const box = (part: Element) => part.getBoundingClientRect();

type BuiltProps = { readonly markup: ReactElement; readonly script: (page: HTMLElement) => () => void };

/** A page as a server built it, with a script of its own: React puts it there and knows nothing of it. */
const Built = ({ markup, script }: BuiltProps) => (
  <div
    ref={(page) => {
      if (!page) return;
      page.innerHTML = renderToStaticMarkup(markup);
      return script(page);
    }}
  />
);

/** Starts a strip, and does the page's own part: the line gives way to the raised purchase's link. */
function startStrip(strip: HTMLElement, { stripes, raised = '', bare = false, onShow }: StripProps) {
  const under = slot(strip, 'strip-line');
  const line = under.firstElementChild;
  return scriptStrip(strip, {
    stripes,
    raised,
    bare,
    show(index) {
      const one = index === null ? undefined : stripes[index];
      under.querySelector('a')?.remove();
      line?.classList.toggle('invisible', one?.open !== undefined);
      if (one?.open) {
        const link = (
          <TextLink
            href={one.href}
            tabIndex={-1}
            className="col-start-1 row-start-1 mt-[calc((1lh-var(--target))/2)] -mb-target self-start justify-self-start"
          >
            {one.open}
          </TextLink>
        );
        under.insertAdjacentHTML('beforeend', renderToStaticMarkup(link));
      }
      onShow?.(one?.id ?? null);
    },
  });
}

/** Every strip of a page, each with its own script. */
const stripsOf = (props: StripProps) => (page: HTMLElement) => {
  const scripts = [...page.querySelectorAll<HTMLElement>('[data-slot="strip"]')].map((at) => startStrip(at, props));
  return () => {
    for (const { destroy } of scripts) destroy();
  };
};

const between = (props: StripProps) => (
  <div className="flex flex-col items-start gap-stack">
    <TextLink href="#purchase">Add a purchase</TextLink>
    <Strip {...props} className="w-full" />
    <TextLink href="#rule">The rule</TextLink>
  </div>
);

const onStrip = <Story extends { args?: Partial<StripProps> }>(story: Story, page = between) => ({
  ...story,
  args: { ...stripReading.args, ...story.args },
  render: (props: StripProps) => <Built markup={page(props)} script={stripsOf(props)} />,
});

export const StripFingers = onStrip(stripPlays.Fingers);
export const StripMouse = onStrip(stripPlays.Mouse);
export const StripKeys = { ...onStrip(stripPlays.Keys), tags: ['!dev'] };
export const StripSample = onStrip(stripPlays.Sample);
export const StripWords = onStrip(stripPlays.Words);
export const StripNeighbours = onStrip(stripPlays.Neighbours, (props) => (
  <div className="flex w-80 flex-col gap-stack-lg">
    <div data-testid="mouse">{between(props)}</div>
    <div data-testid="keys">{between(props)}</div>
  </div>
));

const plainly = (props: StripProps) => between({ ...props, plain: true });
const sentWith = (strip: HTMLElement) => [
  strip.querySelectorAll('ol > li > span').length,
  strip.querySelectorAll('button').length,
  strip.querySelectorAll('[tabindex="0"]').length,
];

/** Words until a script can answer, and then a sample's buttons: the plays are those of a sample and of its keys. */
export const StripPlain = onStrip(stripPlays.Sample, plainly);

/** The same strip as its server sent it, and with its script: the names are the same, and stand in the same order. */
export const StripPlainBeforeItsScript: StoryObj = {
  render: () => {
    const props: StripProps = { ...stripMeta.args, ...stripPlays.Sample.args, plain: true };
    return (
      <div className="flex flex-col gap-stack-lg">
        <div data-testid="before">
          <Built markup={<Strip {...props} label="Before the script" />} script={() => () => {}} />
        </div>
        <div data-testid="after">
          <Built markup={<Strip {...props} label="After the script" />} script={stripsOf(props)} />
        </div>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const [before, after] = ['before', 'after'].map((id) => canvas.getByTestId(id)) as [HTMLElement, HTMLElement];
    await waitFor(() => expect(sentWith(after)).toEqual([0, 3, 1]));
    await expect(sentWith(before)).toEqual([3, 0, 0]);
    const names = (at: HTMLElement) => [...at.querySelectorAll('li')].map(({ textContent }) => textContent);
    await expect(names(before)[0]).toMatch(/^Bitcoin/);
    await expect(names(after)).toEqual(names(before));
    await twoFrames();
    await expect(box(slot(after, 'strip')).height).toBe(box(slot(before, 'strip')).height);
  },
};

const CROWD = (stripPlays.Neighbours.args?.stripes ?? []).map(({ href: _, open: __, ...stripe }) => stripe);

/** Real keys find a plain strip's first stop, and then a finger, a mouse and the keys go between two thin neighbours. */
export const StripPlainStop = {
  ...onStrip({ args: { stripes: CROWD, raised: CROWD[30]?.id ?? '' } }, (props) => (
    <div className="w-80">{plainly(props)}</div>
  )),
  tags: ['!dev'],
  play: async ({ args, canvasElement }: { args: StripProps; canvasElement: HTMLElement }) => {
    const { userEvent: keys } = await import('vitest/browser');
    const { links, list, tap, hover, leave, xOf, raised, end } = await stripPlays.read(
      canvasElement,
      args,
      args.onShow,
    );
    const taller = async (index: number) => {
      const own = box(slot(canvasElement, 'strip-raised').lastElementChild as Element);
      // Stripes of 5 px, each on the whole pixels of its screen.
      const middle = own.left + own.width / 2;
      await expect(Math.abs(middle - xOf(index))).toBeLessThan(2);
    };
    await taller(30);
    canvasElement.querySelector('a')?.focus();
    await keys.keyboard('{Tab}');
    await expect(links()[30]).toHaveFocus();
    await raised(30);
    await expect(list.querySelectorAll('[tabindex="0"]')).toHaveLength(1);

    tap(xOf(31));
    await raised(31);
    await taller(31);
    hover(xOf(30));
    await raised(30);
    await taller(30);
    hover(xOf(31));
    await raised(31);
    // The mouse gone, it is the stripe again that the keys stand on.
    leave();
    await raised(30);
    await keys.keyboard('{ArrowRight}');
    await expect(links()[31]).toHaveFocus();
    await raised(31);
    await taller(31);
    tap(xOf(30));
    await raised(30);
    await taller(30);
    await keys.keyboard('{Tab}');
    await expect([...canvasElement.querySelectorAll('a')].at(-1)).toHaveFocus();
    await keys.keyboard('{Shift>}{Tab}{/Shift}');
    await expect(links()[31]).toHaveFocus();
    (document.activeElement as HTMLElement).blur();
    end();
  },
};
/** Its play gives the strip other widths. */
export const StripWidths = onStrip({ ...Sixty, args: stripMeta.args }, (props) => <Strip {...props} />);

const LABEL = 'Value over time';

const chartOf = ({ shape, words }: Drawn) => (
  <WorthChart
    shape={shape}
    words={words}
    reading={{ label: LABEL, day: (index) => dateOf(shape, index), say: sayIn({ shape, words }), onShow() {} }}
  />
);

/** What a page gives the script for this drawing, with the sentence that says the day. */
function given({ shape, words, onShow }: ChartProps, said?: Element): WorthGiven {
  const say = sayIn({ shape, words });
  return {
    shape,
    words,
    day: (index) => dateOf(shape, index),
    say: (index) => say(index, false),
    show(index) {
      if (said) said.textContent = index === null ? 'The last day' : say(index, false);
      onShow(index);
    },
  };
}

const MONTHLY = worthOf('monthly');
const LAST_YEAR = worthOf('monthly', { range: '1y' });

const withItsDay = (drawn: Drawn, buttons: readonly string[]) => (
  <>
    <div data-testid="host" className="w-[320px]">
      <TextLink href="#purchase">Add a purchase</TextLink>
      <p data-testid="said" className="text-ink-2 text-small">
        The last day
      </p>
      {chartOf(drawn)}
    </div>
    <div className="flex flex-wrap gap-2 px-pad">
      {buttons.map((name) => (
        <Button key={name}>{name}</Button>
      ))}
    </div>
  </>
);

const onChart = <Story extends { args?: Partial<ChartProps> }>(story: Story) => ({
  ...story,
  args: { ...MONTHLY, onShow: fn(), ...story.args },
  parameters: { layout: 'fullscreen' },
  render: (props: ChartProps) => (
    <Built
      markup={withItsDay(props, ['A button'])}
      script={(page) => scriptWorth(slot(page, 'worth-chart'), given(props, page.querySelector('p') ?? page)).destroy}
    />
  ),
});

export const ChartNeighbours = onChart(chartPlays.Neighbours);
export const ChartScrolledPast = onChart(chartPlays.ScrolledPast);
export const ChartKeys = { ...onChart(chartPlays.Keys), tags: ['!dev'] };
/** Another width, other points and another range under a finger, on the same markup. */
export const ChartDrawnAgain = {
  ...onChart(chartPlays.DrawnAgain),
  render: ({ onShow }: ChartProps) => (
    <Built
      markup={withItsDay(MONTHLY, ['Another width', 'Other points', 'Last year'])}
      script={(page) => {
        const [said, host] = [page.querySelector('p') ?? page, page.firstElementChild as HTMLElement];
        const { change, destroy } = scriptWorth(slot(page, 'worth-chart'), given({ ...MONTHLY, onShow }, said));
        const [width, points, year] = page.querySelectorAll('button');
        width?.addEventListener('click', () => {
          host.style.width = host.style.width === '280px' ? '320px' : '280px';
        });
        points?.addEventListener('click', () => change(given({ ...thinned(MONTHLY), onShow }, said)));
        year?.addEventListener('click', () => change(given({ ...LAST_YEAR, onShow }, said)));
        return destroy;
      }}
    />
  ),
};

/** React's picture and the script's, one under the other in a part of this width. */
const pair = (width: number, react: ReactElement, script: BuiltProps['script'], at: number, sent = react) => (
  <div key={`${width} ${at}`} data-testid="pair" style={{ width }}>
    {react}
    <Built markup={sent} script={script} />
  </div>
);
const WIDTHS = [390, 1280];

/** Both are drawn at their width and hold the same, down to every attribute. */
async function areAlike(at: HTMLElement, picture: string, isDrawn: (root: HTMLElement) => boolean) {
  const both = [...at.querySelectorAll<HTMLElement>(`[data-slot="${picture}"]`)] as [HTMLElement, HTMLElement];
  await expect(both).toHaveLength(2);
  await waitFor(() => expect(both.map(isDrawn)).toEqual([true, true]));
  await drawnAlike(both[1], both[0]);
  return both;
}

const stripIsDrawn = (strip: HTMLElement) => {
  const last = [...strip.querySelectorAll('[data-slot="strip-picture"] > svg:first-child > rect')].at(-1);
  return (
    Math.abs(box(last ?? strip).right - box(strip).right) < 1 && !strip.querySelector('rect[width*="."][width$="%"]')
  );
};

const line = <p className="text-ink-2 text-small">Each purchase is a stripe.</p>;
const BARE = { label: 'Your purchases, oldest first', line };
const STRIPS: readonly StripProps[] = [
  { ...BARE, stripes: [], hollow: 'Your first one fills all of this.' },
  { ...BARE, stripes: One.args?.stripes ?? [] },
  { ...BARE, stripes: Nine.args?.stripes ?? [], raised: Nine.args?.stripes?.[4]?.id ?? '' },
  { ...BARE, stripes: stripMeta.args.stripes },
  { ...BARE, stripes: stripMeta.args.stripes, bare: true },
  { ...BARE, stripes: stripPlays.Sample.args?.stripes ?? [] },
];
/** What opens nothing is sent as words, and the script's buttons are React's own. */
const sentOf = (props: StripProps) => <Strip {...props} plain={!props.stripes.some(({ href }) => href)} />;

export const StripsDrawnBothWays: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-stack-lg overflow-clip">
      {WIDTHS.flatMap((width) =>
        STRIPS.map((props, at) => pair(width, <Strip {...props} />, stripsOf(props), at, sentOf(props))),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    for (const at of canvas.getAllByTestId('pair')) {
      const both = await areAlike(at, 'strip', stripIsDrawn);
      const links = [...both[1].querySelectorAll('a')];
      if (links.length === 0) continue;

      // With a stripe raised by a mouse, whose link then covers the whole picture, and at another width with it.
      for (const strip of both) {
        const { left, width } = box(strip);
        const over = { clientX: left + width * 0.7, pointerType: 'mouse' };
        slot(strip, 'strip-list').dispatchEvent(new PointerEvent('pointermove', over));
      }
      await areAlike(at, 'strip', stripIsDrawn);
      const over = links.filter((link) => link.hasAttribute('data-over'));
      const whole = box(slot(both[1], 'strip-list'));
      await expect(over.map((link) => [box(link).left, box(link).width])).toEqual([[whole.left, whole.width]]);
      at.style.width = '330px';
      await areAlike(at, 'strip', stripIsDrawn);
      at.style.width = `${WIDTHS.find((width) => width > 390)}px`;
      await areAlike(at, 'strip', stripIsDrawn);
    }
  },
};

const veilsOf = (strip: HTMLElement) => [...slot(strip, 'strip-veil').children].map(box) as [DOMRect, DOMRect];
const VEILED = STRIPS.slice(1).flatMap((props) => {
  const count = props.stripes.length;
  return [...new Set([0, 1, Math.floor(count / 2), count - 1, count])].map((bought) => ({ ...props, bought }));
});

/** What was not bought yet on a day that is read beside the strip, under the veil: a tap still opens it, and nothing moves. */
export const StripsVeiled: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-stack-lg overflow-clip">
      {WIDTHS.flatMap((width) =>
        VEILED.map((props, at) => {
          const veil = (page: HTMLElement) => {
            const { veil, destroy } = startStrip(slot(page, 'strip'), props);
            veil(props.bought);
            return destroy;
          };
          return pair(width, <Strip {...props} />, veil, at, sentOf({ ...props, bought: null }));
        }),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const pairs = canvas.getAllByTestId('pair');
    for (const [index, at] of pairs.entries()) {
      const { bought, stripes, bare } = VEILED[index % VEILED.length] as (typeof VEILED)[number];
      const near = (one: number, other: number) => Math.abs(one - other) < 0.5;
      const wrong: string[] = [];
      const hold = (ok: boolean, what: string) => {
        if (!ok) wrong.push(`${what} at ${at.style.width}`);
      };
      const look = async () => {
        for (const strip of await areAlike(at, 'strip', stripIsDrawn)) {
          const [[veil, under], whole] = [veilsOf(strip), box(strip)];
          if (bought === stripes.length) {
            hold(veil.width === 0 && under.width === 0, 'nothing is left to veil');
            continue;
          }
          hold(near(veil.right, whole.right), 'the veil goes to the end');
          hold(near(veil.bottom, box(slot(strip, 'strip-picture')).bottom), 'the veil goes down to the years');
          const years = bare ? null : strip.querySelector(':scope > svg');
          if (years) {
            hold(near(under.top, box(years).top), 'no seam over the years');
            hold(box(slot(strip, 'strip-veil')).bottom >= box(years).bottom - 1, 'the years are under it');
            const cut = [...years.children]
              .map(box)
              .some(({ left, right }) => left < under.left - 0.5 && under.left + 0.5 < right);
            hold(under.width === 0 || !cut, 'a name and a tick are wholly under it or beside it');
          }
          strip.scrollIntoView({ block: 'center' });
          const [seen] = veilsOf(strip);
          const end = Math.min(seen.right, window.innerWidth);
          if (seen.left >= end) continue;
          const top = document.elementFromPoint((seen.left + end) / 2, seen.top + 40);
          hold(slot(strip, 'strip-list').contains(top), 'the list is over it and takes a press');
        }
      };
      await look();
      // Drawn again at another width, the veil goes with it.
      if (index < VEILED.length) {
        at.style.width = '330px';
        await look();
        at.style.width = '390px';
      }
      await expect(wrong).toEqual([]);
    }
  },
};

const chartIsDrawn = (chart: HTMLElement) =>
  chart.querySelector('svg > svg')?.getAttribute('viewBox')?.split(' ')[2] === String(box(chart).width);

const CHARTS = [MONTHLY, worthOf('today'), worthOf('elevenYears', { lang: 'pt' }), chartPlays.NoPoint.args as Drawn];
const readNothing = (drawn: Drawn) => given({ ...drawn, onShow() {} });
const chartsOf = (drawn: Drawn) => (page: HTMLElement) =>
  scriptWorth(slot(page, 'worth-chart'), readNothing(drawn)).destroy;

export const ChartsDrawnBothWays: StoryObj = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="flex flex-col gap-stack-lg overflow-clip">
      {WIDTHS.flatMap((width) => CHARTS.map((drawn, at) => pair(width, chartOf(drawn), chartsOf(drawn), at)))}
      <div data-testid="changed">
        {chartOf(LAST_YEAR)}
        <Built
          markup={chartOf(MONTHLY)}
          script={(page) => {
            const { change, destroy } = scriptWorth(slot(page, 'worth-chart'), readNothing(MONTHLY));
            change(readNothing(LAST_YEAR));
            return destroy;
          }}
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    for (const at of [...canvas.getAllByTestId('pair'), canvas.getByTestId('changed')]) {
      const both = await areAlike(at, 'worth-chart', chartIsDrawn);
      for (const chart of both) {
        const { left, width } = box(chart);
        const over = { clientX: left + width * 0.4, pointerType: 'mouse' };
        slot(chart, 'worth-picture').dispatchEvent(new PointerEvent('pointermove', over));
      }
      await areAlike(at, 'worth-chart', chartIsDrawn);
      at.style.width = '330px';
      await areAlike(at, 'worth-chart', chartIsDrawn);
    }
  },
};

/** The strip and the chart as a server sends them, out of sight, each with a picture of React's to compare. */
const HIDDEN = (
  <>
    <Strip {...(STRIPS[2] as StripProps)} />
    {chartOf(MONTHLY)}
  </>
);
const inPage = (host: HTMLElement) => [slot(host, 'strip'), slot(host, 'worth-chart')] as const;

/** Started in a closed part of the page, they wait as they were sent, and draw once it is opened. */
export const ShownLater: StoryObj = {
  render: () => (
    <>
      <div data-testid="react">{HIDDEN}</div>
      <div data-testid="host" className="hidden" />
    </>
  ),
  play: async ({ canvas }) => {
    const host = canvas.getByTestId('host');
    host.innerHTML = renderToStaticMarkup(HIDDEN);
    const sent = host.innerHTML;
    const [strip, chart] = inPage(host);
    const ends = [startStrip(strip, STRIPS[2] as StripProps), scriptWorth(chart, readNothing(MONTHLY))];
    await twoFrames();
    await expect(host.querySelector('[data-slot="strip-picture"] svg')?.outerHTML).toBe(
      new DOMParser().parseFromString(sent, 'text/html').querySelector('[data-slot="strip-picture"] svg')?.outerHTML,
    );
    await expect(chart.querySelector('input')).toHaveAttribute('hidden');

    host.classList.remove('hidden');
    await waitFor(() => expect([stripIsDrawn(strip), chartIsDrawn(chart)]).toEqual([true, true]));
    const [reactStrip, reactChart] = inPage(canvas.getByTestId('react'));
    await drawnAlike(strip, reactStrip);
    await drawnAlike(chart, reactChart);

    // Told once more with nothing new, the chart leaves its picture alone.
    const before = chart.querySelector('svg > svg');
    document.fonts.dispatchEvent(new Event('loadingdone'));
    await twoFrames();
    await expect(chart.querySelector('svg > svg')).toBe(before);
    for (const { destroy } of ends) destroy();
  },
};

/** A place of this page in the runner's own window, which shows the page in a frame and may scale it. */
function onScreen(x: number, y: number) {
  const frame = window.frameElement?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth);
  const scale = frame.width / innerWidth;
  return { x: frame.left + x * scale, y: frame.top + y * scale };
}

/** The same where the machine's mouse rests as React's strip is drawn under it, as it does in CI. */
export const ShownUnderAMouse: StoryObj = {
  ...ShownLater,
  // Only the test runner can move that mouse.
  tags: ['!dev'],
  beforeEach: async () => {
    const { cdp } = await import('vitest/browser');
    const rest = (x: number, y: number) =>
      cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...onScreen(x, y) });
    await rest(100, 60);
    return () => rest(0, 0);
  },
};

/** Ended while they draw for the first time, before the typefaces have come: nothing listens or watches any more. */
export const EndedWhileDrawing: StoryObj = {
  render: () => <div data-testid="host" className="hidden" />,
  beforeEach: () => () => {
    // The page's own again.
    Reflect.deleteProperty(document.fonts, 'ready');
  },
  play: async ({ canvas }) => {
    let typefacesCome = () => {};
    const ready = new Promise<void>((done) => {
      typefacesCome = done;
    });
    Object.defineProperty(document.fonts, 'ready', { configurable: true, value: ready });
    const listens = spyOn(EventTarget.prototype, 'addEventListener');
    const observes = spyOn(ResizeObserver.prototype, 'observe');
    const stops = spyOn(ResizeObserver.prototype, 'disconnect');

    const host = canvas.getByTestId('host');
    host.innerHTML = renderToStaticMarkup(HIDDEN);
    const [strip, chart] = inPage(host);
    const onStripe = startStrip(strip, STRIPS[2] as StripProps);
    // A strip asks its page for nothing while it draws, so it ends right after.
    const drawing = new MutationObserver(() => {
      drawing.disconnect();
      onStripe.destroy();
    });
    drawing.observe(strip, { subtree: true, childList: true });
    const say = fn(() => {
      onChart.destroy();
      return '';
    });
    const onChart = scriptWorth(chart, { ...readNothing(MONTHLY), say });
    host.classList.remove('hidden');
    await waitFor(() => expect([stripIsDrawn(strip), say.mock.calls.length > 0]).toEqual([true, true]));

    const changed: Node[] = [];
    const after = new MutationObserver((records) => changed.push(...records.map(({ target }) => target)));
    after.observe(host, { subtree: true, childList: true, characterData: true, attributes: true });
    typefacesCome();
    document.fonts.dispatchEvent(new Event('loadingdone'));
    host.style.width = '300px';
    onChart.change(readNothing(LAST_YEAR));
    await twoFrames();
    await expect(changed.filter((target) => target !== host)).toEqual([]);
    after.disconnect();
    await expect(chart.querySelector('input')).toHaveAttribute('hidden');

    const left = listens.mock.calls.filter(([, , how], call) => {
      // Either its signal has ended it, or it stands on such a signal itself.
      const on: unknown = listens.mock.contexts[call];
      const signal = on instanceof AbortSignal ? on : typeof how === 'object' ? how.signal : null;
      return !signal?.aborted;
    });
    await expect(listens.mock.calls.length).toBeGreaterThan(20);
    await expect(left).toEqual([]);
    const watching = observes.mock.contexts.filter((one) => !stops.mock.contexts.includes(one));
    await expect(observes.mock.contexts.length).toBeGreaterThanOrEqual(4);
    await expect(watching).toEqual([]);
  },
};

/** The page may end a chart from any function that it gave, and none of them is called after that. */
export const EndedByItsPage: StoryObj = {
  render: () => <div data-testid="host" />,
  play: async ({ canvas }) => {
    const host = canvas.getByTestId('host');
    const cases = [
      ['drawn', 'day', []],
      ['drawn', 'say', []],
      ['read', 'say', []],
      ['read', 'show', ['number', null]],
      ['changed', 'day', ['number', null]],
      ['changed', 'say', ['number', null]],
    ] as const;
    for (const [when, who, told] of cases) {
      host.className = 'hidden';
      host.innerHTML = renderToStaticMarkup(chartOf(MONTHLY));
      const chart = slot(host, 'worth-chart');
      const [shown, late]: [unknown[], string[]] = [[], []];
      let ends = '';
      let isOver = false;
      const asked = (name: string) => {
        if (isOver) late.push(name);
        if (name !== ends) return;
        script.destroy();
        isOver = true;
      };
      const page = (drawn: Drawn) => ({
        ...drawn,
        day(index: number) {
          asked('day');
          return dateOf(drawn.shape, index);
        },
        say(index: number) {
          asked('say');
          return String(index);
        },
        show(index: number | null) {
          shown.push(index === null ? null : 'number');
          asked('show');
        },
      });
      const script = scriptWorth(chart, page(MONTHLY));
      const read = () => {
        const picture = slot(chart, 'worth-picture');
        const clientX = box(picture).left + 100;
        picture.dispatchEvent(new PointerEvent('pointermove', { clientX, pointerType: 'mouse' }));
      };

      if (when === 'drawn') ends = who;
      host.className = '';
      await waitFor(() => expect(chartIsDrawn(chart)).toBe(true));
      if (when === 'changed') read();
      ends = who;
      if (when === 'read') read();
      if (when === 'changed') script.change(page(LAST_YEAR));
      await expect({ when, who, isOver, shown, late }).toEqual({ when, who, isOver: true, shown: told, late: [] });
      await expect(chart.querySelector('input')).toHaveAttribute('hidden');
      await expect(chart.querySelector('[data-up]')).toBeNull();
    }
  },
};

/**
 * Puts a finger down, moves it on, lets `redraw` change the page under it, and lifts it at the end. The browser itself
 * makes these touches, and it gives up one whose element has left the page; events that a play makes are never given up.
 */
async function heldThrough(part: HTMLElement, y: number, redraw: () => void, reads: (x: number) => Promise<void>) {
  const { cdp } = await import('vitest/browser');
  const lifted = fn();
  part.addEventListener('pointerup', lifted);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: number) => {
    const point = onScreen(box(part).left + (at ?? 0), box(part).top + y);
    return cdp().send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [point] });
  };
  try {
    await send('touchStart', 150);
    await reads(150);
    await send('touchMove', 170);
    await reads(170);
    const shape = part.parentElement?.querySelector('rect, path');
    redraw();
    await waitFor(() => expect(shape?.isConnected).toBe(false));
    for (const x of [200, 230, 260]) {
      await send('touchMove', x);
      await reads(x);
    }
  } finally {
    await send('touchEnd');
  }
  await waitFor(() => expect(lifted).toHaveBeenCalledTimes(1));
}

const narrower = (host: HTMLElement) => () => {
  host.style.width = `${box(host).width - 10}px`;
};

// Only the test runner has real touches, so an open Storybook leaves the next two stories out (`!dev`).

/** The hand goes on under a finger while the chart is drawn again, whether the finger came down on a shade or beside. */
export const ChartHeldWhileDrawnAgain: StoryObj = {
  tags: ['!dev'],
  parameters: { layout: 'fullscreen' },
  render: () => <div data-testid="host" />,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const host = canvas.getByTestId('host');
    for (const y of [170, 8])
      for (const why of ['width', 'points', 'typeface']) {
        host.style.width = '';
        host.innerHTML = renderToStaticMarkup(chartOf(MONTHLY));
        const chart = slot(host, 'worth-chart');
        const { change, destroy } = scriptWorth(chart, readNothing(MONTHLY));
        await twoFrames();
        const redraw = {
          width: narrower(host),
          points: () => change(readNothing(thinned(MONTHLY))),
          typeface() {
            chart.style.setProperty('--font-sans', 'monospace');
            document.fonts.dispatchEvent(new Event('loadingdone'));
          },
        }[why];
        await heldThrough(slot(chart, 'worth-picture'), y, redraw as () => void, (x) =>
          waitFor(() => {
            const { left, width } = box(slot(chart, 'worth-hand').lastElementChild as Element);
            expect(Math.abs(left + width / 2 - box(chart).left - x), `${why}, at ${x} from ${y}`).toBeLessThan(4);
          }),
        );
        destroy();
      }
  },
};

/** A finger on a strip is on the list, which no redraw replaces. */
export const StripHeldWhileDrawnAgain: StoryObj = {
  tags: ['!dev'],
  render: () => <div data-testid="host" />,
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const host = canvas.getByTestId('host');
    const props = STRIPS[3] as StripProps;
    host.innerHTML = renderToStaticMarkup(<Strip {...props} />);
    const strip = slot(host, 'strip');
    const { destroy } = startStrip(strip, props);
    await twoFrames();
    await heldThrough(slot(strip, 'strip-list'), 60, narrower(host), (x) =>
      waitFor(() => {
        const { left, right } = box(slot(strip, 'strip-raised').lastElementChild as Element);
        const at = box(strip).left + x;
        expect([left - 1 < at, at < right + 1], `at ${x}`).toEqual([true, true]);
      }),
    );
    destroy();
  },
};

const RULERS = [
  { years: 0, sinceYear: 0 },
  { years: 0, sinceYear: 1 },
  { years: 0, sinceYear: 334 },
  { years: 1, sinceYear: 0 },
  { years: 2, sinceYear: 334 },
  { years: 3, sinceYear: 0 },
  { years: 11, sinceYear: 0 },
  { years: 18, sinceYear: 0 },
];

/** The ruler of each age by React, and by the script in the place of another that the server wrote, older or younger. */
export const RulersDrawnBothWays: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      {RULERS.map((age, at) => (
        <div key={`${age.years} ${age.sinceYear}`} data-testid="pair">
          <AgeRuler age={age} />
          <Built
            markup={<AgeRuler age={RULERS.at(at - 3) ?? age} />}
            script={(page) => {
              scriptRuler(slot(page, 'age-ruler'), age);
              return () => {};
            }}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    // A number without room is not drawn, and has no place.
    const places = (ruler: HTMLElement) =>
      [...ruler.querySelectorAll('rect, text')]
        .filter((part) => part.checkVisibility())
        .map((part) => {
          const { left, top, width, height } = box(part);
          return [left, top - box(ruler).top, width, height].map(Math.round);
        });
    for (const [index, at] of canvas.getAllByTestId('pair').entries()) {
      const both = await areAlike(at, 'age-ruler', (ruler) => ruler.querySelector('svg') !== null);
      await expect(both[1].querySelectorAll('text')).toHaveLength(RULERS[index]?.years ?? -1);
      await expect(places(both[1])).toEqual(places(both[0]));
    }
  },
};
