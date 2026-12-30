import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, fn, type Mock, waitFor } from 'storybook/test';
import { CADA, EACH, held, LABEL, monthOf } from '#lib/purchase-words.testing';
import { underAFinger } from '#lib/states.testing';
import { Strip } from './strip';
import { TextLink } from './text-link';

// A strip under a finger, a mouse and the keys (docs/UX.md §10). Each play asks after every step what is raised, and
// whether the line and what stands below it kept their place.

const HELD = held([
  ['2023-02-03', 200],
  ['2023-06-12', 75],
  ['2024-05-20', 25],
  ['2025-01-08', 150],
  ['2025-04-02', 25],
  ['2025-09-15', 100],
  ['2026-01-05', 200],
  ['2026-03-05', 50],
  ['2026-10-05', 125],
]);
const OPEN = 'Open this purchase';

const line = (words: string) => <p className="text-ink-2 text-small">{words}</p>;

/** A strip between two links, as on a screen. */
const between = (props: ComponentProps<typeof Strip>) => (
  <div className="flex flex-col items-start gap-stack">
    <TextLink href="#purchase">Add a purchase</TextLink>
    <Strip {...props} className="w-full" />
    <TextLink href="#rule">The rule</TextLink>
  </div>
);

const meta = {
  title: 'Components/Strip/Reading',
  component: Strip,
  args: { stripes: HELD, label: LABEL.en, line: line(EACH), onShow: fn() },
  render: between,
} satisfies Meta<typeof Strip>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (part: Element) => part.getBoundingClientRect();
const px = (length: string) => Number(length.replace('px', ''));
const middle = (part: Element) => box(part).left + box(part).width / 2;
const slot = (root: Element, name: string) => root.querySelector(`[data-slot="${name}"]`) as HTMLElement;

type Read = Pick<ComponentProps<typeof Strip>, 'stripes'>;

/** One strip of a story, once it is drawn and listens. */
async function read(at: Element, { stripes }: Read, onShow?: unknown) {
  const strip = slot(at, 'strip');
  const list = slot(strip, 'strip-list');
  const links = () => [...list.querySelectorAll<HTMLElement>('a, button')];
  const places = () => [slot(strip, 'strip-line'), strip].flatMap((part) => [box(part).top, box(part).height]);
  await document.fonts.ready;
  strip.scrollIntoView({ block: 'nearest' });
  await waitFor(() => expect(links()[0]?.style.width).toMatch(/px$/));
  // A press right after the page opened is not always heard.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  const kept = places();

  // What a press opened, by its address. The page itself stays.
  const opened: string[] = [];
  const hear = (event: MouseEvent) => {
    const link = (event.target as Element).closest('a');
    if (link) opened.push(link.getAttribute('href') ?? '');
    event.preventDefault();
  };
  strip.addEventListener('click', hear);

  const y = () => box(slot(strip, 'strip-picture')).top + 60;
  const under = (x: number) => document.elementFromPoint(x, y()) as HTMLElement;
  /** A pointer's event where the browser would send it. */
  const point = (type: string, x: number, pointerType = 'touch') =>
    under(x).dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y(), pointerType, bubbles: true, cancelable: true }),
    );
  const click = (x: number) => under(x).click();
  /** The middle of a stripe, which its link keeps in its style also while it lies over the whole picture. */
  const xOf = (index: number) => {
    const { left = '', width = '' } = links()[index]?.style ?? {};
    return box(list).left + px(left) + px(width) / 2;
  };

  return {
    strip,
    list,
    links,
    opened,
    point,
    under,
    xOf,
    end: () => strip.removeEventListener('click', hear),
    tap(x: number) {
      point('pointerdown', x);
      point('pointerup', x);
      click(x);
    },
    hover: (x: number) => point('pointermove', x, 'mouse'),
    leave: () => list.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })),
    /** A mouse that has not moved: its click goes to what took the press, and to nothing when that is another by then. */
    press(x: number) {
      const at = under(x);
      point('pointerdown', x, 'mouse');
      point('pointerup', x, 'mouse');
      if (under(x) === at) at.click();
    },
    /** The stripe is raised over its own place, and all that has to know does. Null: they rest. */
    async raised(index: number | null) {
      const one = index === null ? undefined : stripes[index];
      if (onShow) await waitFor(() => expect((onShow as Mock).mock.lastCall?.[0] ?? null).toBe(one?.id ?? null));
      await expect(slot(strip, 'strip-raised').hasAttribute('data-up')).toBe(one !== undefined);
      const link = one?.open ? strip.querySelector('[data-slot="strip-line"] a') : null;
      if (one?.open)
        await waitFor(() => expect(slot(strip, 'strip-line').querySelector('a')).toHaveTextContent(one.open ?? ''));
      else await expect(link).toBeNull();
      if (index !== null) {
        const own = slot(strip, 'strip-raised').lastElementChild as Element;
        const layer = links()[index] as HTMLElement;
        // Laid over the whole picture, a link says nothing of its stripe.
        if (!layer.hasAttribute('data-over')) {
          await expect(middle(own)).toBeGreaterThan(box(layer).left);
          await expect(middle(own)).toBeLessThan(box(layer).right);
        }
      }
      await expect(places()).toEqual(kept);
    },
  };
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export const Fingers: Story = {
  beforeEach: underAFinger,
  play: async ({ args, canvasElement }) => {
    const { strip, list, links, opened, point, tap, xOf, raised, end } = await read(canvasElement, args, args.onShow);
    // Up and down stay the page's, whatever the finger is on.
    await expect(getComputedStyle(list).touchAction).toBe('pan-y');
    // A tap chooses, and a second one on the same stripe too. Neither opens.
    for (const _ of [1, 2]) {
      tap(xOf(3));
      await raised(3);
    }
    await expect(links()[3]).toHaveAccessibleName('Bitcoin. 1 year, 11 months. Bought 8 January 2025, €150.00.');
    await expect(opened).toEqual([]);

    // The line's link does, and it is as tall as a thumb.
    const open = slot(strip, 'strip-line').querySelector('a') as HTMLElement;
    await expect(open).toHaveTextContent(OPEN);
    await expect(strip.querySelector('[data-slot="strip-line"] p')).not.toBeVisible();
    await expect(box(open).height).toBeGreaterThanOrEqual(44);
    await expect(document.elementFromPoint(middle(open), box(open).top + 22)).toBe(open);
    open.click();
    await expect(opened).toEqual(['#2025-01-08']);

    // A press on something else rests.
    (canvasElement.querySelector('a') as HTMLElement).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await raised(null);

    // A finger that scrolls the page past the strip raises nothing.
    const calls = (args.onShow as Mock).mock.calls.length;
    point('pointerdown', xOf(5));
    point('pointercancel', xOf(5));
    await wait(200);
    await raised(null);
    await expect((args.onShow as Mock).mock.calls).toHaveLength(calls);

    // One that slides is followed, and lifting keeps the choice.
    point('pointerdown', xOf(6));
    for (const index of [5, 3, 1]) {
      point('pointermove', xOf(index));
      await raised(index);
    }
    point('pointerup', xOf(1));
    await raised(1);
    // One that stays is followed after a moment.
    point('pointerdown', xOf(8));
    await raised(1);
    await wait(200);
    await raised(8);
    point('pointerup', xOf(8));
    await expect(opened).toEqual(['#2025-01-08']);
    end();
  },
};

export const Mouse: Story = {
  play: async ({ args, canvasElement }) => {
    const { links, opened, under, hover, leave, press, tap, xOf, raised, end } = await read(
      canvasElement,
      args,
      args.onShow,
    );
    for (const index of [2, 3, 6]) {
      hover(xOf(index));
      await raised(index);
      // The press is the link's own, so the browser opens a new tab or its menu without our help.
      await expect(under(xOf(index))).toBe(links()[index]);
      await expect(getComputedStyle(under(xOf(index))).cursor).toBe('pointer');
    }
    press(xOf(6));
    await expect(opened).toEqual(['#2026-01-05']);
    leave();
    await raised(null);

    // With the keys on a stripe, leaving goes back to it.
    links()[1]?.focus();
    hover(xOf(7));
    await raised(7);
    leave();
    await raised(1);
    await expect(links()[1]).toHaveFocus();

    // A finger after a mouse, on the stripe that the mouse raised: the link has let go, and nothing opens.
    hover(xOf(4));
    tap(xOf(4));
    await raised(4);
    await expect(opened).toHaveLength(1);
    end();
  },
};

const CROWD = held(
  Array.from({ length: 60 }, (_, at) => [
    `${2022 + Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}-03`,
    50,
  ]),
);

/** Stripes of 5 px, so the unseen links of 24 px lie over one another: a press still means the stripe under it. */
export const Neighbours: Story = {
  args: { stripes: CROWD },
  render: (args) => (
    <div className="flex w-80 flex-col gap-stack-lg">
      <div data-testid="mouse">{between(args)}</div>
      <div data-testid="keys">{between(args)}</div>
    </div>
  ),
  play: async ({ args, canvas }) => {
    const href = (index: number) => `#${CROWD[index]?.id}`;
    const key = (name: string) =>
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    const a = await read(canvas.getByTestId('mouse'), args, args.onShow);
    const chooses = async ({ tap, xOf, opened, raised }: typeof a) => {
      const before = [...opened];
      for (const index of [29, 30, 31, 30]) {
        tap(xOf(index));
        await raised(index);
      }
      await expect(opened).toEqual(before);
    };

    // A screen reader's cursor on a phone: it focuses the link, and its double tap is a touch there.
    a.links()[30]?.focus();
    a.tap(a.xOf(30));
    await a.raised(30);
    await expect(a.opened.splice(0)).toEqual([href(30)]);

    // The mouse opens what is under it, with the focus on the stripe to the right and then to the left.
    for (const [focus, index] of [
      [30, 29],
      [29, 30],
    ] as const) {
      a.links()[focus]?.focus();
      a.hover(a.xOf(index));
      await a.raised(index);
      a.press(a.xOf(index));
      await expect(a.opened.splice(0)).toEqual([href(index)]);
    }

    // It stands still while the keys go on, and its click is still its own.
    const still = a.xOf(10);
    a.hover(still);
    a.links()[50]?.focus();
    key('ArrowLeft');
    await a.raised(49);
    a.press(still);
    await expect(a.opened.splice(0)).toEqual([href(10)]);
    key('ArrowRight');
    key('Escape');
    await a.raised(null);
    a.press(still);
    await expect(a.opened.splice(0)).toEqual([href(10)]);

    // A finger after a click on 30, and after the keys stood there.
    a.links()[30]?.focus();
    a.hover(a.xOf(30));
    a.press(a.xOf(30));
    await expect(a.opened.splice(0)).toEqual([href(30)]);
    await chooses(a);
    a.end();

    const b = await read(canvas.getByTestId('keys'), args, args.onShow);
    b.links()[29]?.focus();
    key('ArrowRight');
    await expect(b.links()[30]).toHaveFocus();
    await chooses(b);
    b.end();
  },
};

// Only the test runner has real keys, so an open Storybook leaves this story out (`!dev`).
export const Keys: Story = {
  tags: ['!dev'],
  play: async ({ args, canvasElement }) => {
    const { userEvent: keys } = await import('vitest/browser');
    const { list, links, opened, tap, xOf, raised, end } = await read(canvasElement, args, args.onShow);
    const [before, after] = [canvasElement.querySelector('a'), [...canvasElement.querySelectorAll('a')].at(-1)];
    const ring = () => getComputedStyle(list).outlineStyle;

    (before as HTMLElement).focus();
    await raised(null);
    await expect(ring()).toBe('none');
    await keys.keyboard('{Tab}');
    await expect(links()[8]).toHaveFocus();
    await expect(ring()).toBe('solid');
    // Round the picture and its years, and in sight.
    const [years] = canvasElement.querySelectorAll('[data-slot="strip"] > svg');
    await expect(Math.abs(box(list).bottom - box(years as Element).bottom)).toBeLessThan(1);
    await raised(8);
    // Tab is a key: a finger chooses from then on, on the stripe with the focus too.
    tap(xOf(8));
    await expect(opened).toEqual([]);

    for (const [key, index] of [
      ['{ArrowRight}', 8],
      ['{ArrowLeft}', 7],
      ['{ArrowLeft}', 6],
      ['{Home}', 0],
      ['{ArrowLeft}', 0],
      ['{ArrowRight}', 1],
      ['{End}', 8],
      ['{PageUp}', 0],
      ['{PageDown}', 8],
      ['{ArrowLeft}', 7],
    ] as const) {
      await keys.keyboard(key);
      await expect(links()[index], key).toHaveFocus();
      await raised(index);
    }
    await keys.keyboard('{Enter}');
    await expect(opened).toEqual(['#2026-03-05']);

    // Escape puts it down and keeps the focus; the next key goes on from there.
    await keys.keyboard('{Escape}');
    await raised(null);
    await expect(links()[7]).toHaveFocus();
    await keys.keyboard('{ArrowLeft}');
    await raised(6);

    // One stop: out again, and back to where it was.
    await keys.keyboard('{Tab}');
    await expect(after).toHaveFocus();
    await raised(null);
    await expect(ring()).toBe('none');
    await keys.keyboard('{Shift>}{Tab}{/Shift}');
    await expect(links()[6]).toHaveFocus();
    await raised(6);
    await keys.keyboard('{Shift>}{Tab}{/Shift}');
    await expect(before).toHaveFocus();
    (before as HTMLElement).blur();
    end();
  },
};

/** €100, a cost nobody knows, a gift at 0 and €300: the two without a width are reached by the keys. */
export const WithoutACost: Story = {
  args: {
    stripes: held([
      ['2024-02-03', 100],
      ['2024-08-03', null],
      ['2025-03-03', 0],
      ['2026-05-03', 300],
    ]),
  },
  play: async ({ args, canvasElement }) => {
    const { list, links, tap, raised, end } = await read(canvasElement, args, args.onShow);
    const met = new Set<unknown>();
    for (let x = box(list).left + 1; x < box(list).right; x += 3) {
      tap(x);
      met.add((args.onShow as Mock).mock.lastCall?.[0]);
    }
    await expect([...met]).toEqual(['2024-02-03', '2026-05-03']);
    for (const [index, link] of links().entries()) {
      link.focus();
      await raised(index);
    }
    await expect(links()[2]).toHaveAccessibleName('Bitcoin. 1 year, 9 months. Bought 3 March 2025, €0.00.');
    links()[3]?.blur();
    end();
  },
};

/** What a sale leaves of the oldest is narrow, and its name still says what was paid. */
export const Sale: Story = {
  args: {
    stripes: held([
      ['2024-02-03', 200, 10],
      ['2025-03-03', 100],
      ['2026-05-03', 100],
    ]),
    line: line('Stripes get narrower with a sale. They never lose a shade.'),
  },
  play: async ({ args, canvasElement }) => {
    const { links, tap, xOf, raised, end } = await read(canvasElement, args, args.onShow);
    tap(xOf(0));
    await raised(0);
    await expect(links()[0]).toHaveAccessibleName('Bitcoin. 2 years, 10 months. Bought 3 February 2024, €200.00.');
    end();
  },
};

const MOVED = [
  ['2024-02-03', 200],
  ['2025-03-03', 100],
  ['2026-05-03', 100],
] as const;

/** The network took a little of the oldest purchase; what it cost stays with the rest, so nothing on the strip changes. */
export const TransferWithFee: Story = {
  render: ({ onShow = () => {} }) => (
    <div className="flex flex-col gap-stack-lg">
      {between({
        stripes: held(MOVED),
        label: LABEL.en,
        line: line('A transfer is not a sale. Every purchase keeps its date and its shade.'),
        onShow,
      })}
      <div lang="pt" data-testid="pt">
        <Strip
          stripes={held(MOVED, 'pt')}
          label={LABEL.pt}
          line={line('Uma transferência não é uma venda. Cada compra fica com a sua data e o seu tom.')}
        />
      </div>
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const en = await read(canvasElement, { stripes: held(MOVED) }, args.onShow);
    en.tap(en.xOf(0));
    await en.raised(0);
    await expect(en.links()[0]).toHaveAccessibleName('Bitcoin. 2 years, 10 months. Bought 3 February 2024, €200.00.');
    en.end();

    const pt = await read(canvas.getByTestId('pt'), { stripes: held(MOVED, 'pt') });
    pt.tap(pt.xOf(0));
    await pt.raised(0);
    await expect(pt.links()[0]).toHaveAccessibleName(
      'Bitcoin. 2 anos e 10 meses. Comprada a 3 de fevereiro de 2024, 200,00\u00a0€.',
    );
    pt.end();
  },
};

const MONTHS = [
  ['2021-02-03', 28, 2800],
  ['2021-03-03', 31, 3100],
  ['2022-11-03', 30, 1500],
  ['2024-06-03', 30, 3000],
  ['2026-11-03', 30, 6000],
] as const;

export const Months: Story = {
  args: {
    stripes: held(MONTHS.map(([date, , cost]) => [date, cost])).map((stripe, at) => {
      const [date, count, cost] = MONTHS[at] as (typeof MONTHS)[number];
      return { ...stripe, ...monthOf(date, count, cost) };
    }),
    line: line('A stripe for each month: wider for more money, deeper for longer held.'),
  },
  play: async ({ args, canvasElement }) => {
    const { links, tap, xOf, raised, end } = await read(canvasElement, args, args.onShow);
    tap(xOf(1));
    await raised(1);
    await expect(links()[1]).toHaveAccessibleName('March 2021. 31 purchases. 5 years, 9 months. €3,100.00.');
    await expect(canvasElement.querySelector('[data-slot="strip-line"] a')).toHaveTextContent('Open March 2021');
    end();
  },
};

const sample = (lang: 'en' | 'pt') => held(MOVED, lang).map(({ open: _, href: __, ...stripe }) => stripe);

/** Nothing to open: a press raises, and the line stays. */
export const Sample: Story = {
  args: { stripes: sample('en'), label: 'The sample’s purchases, oldest first' },
  render: (args) => (
    <div className="flex flex-col gap-stack-lg">
      {between(args)}
      <div lang="pt">
        <Strip stripes={sample('pt')} label="As compras do exemplo, da mais antiga à mais recente" line={line(CADA)} />
      </div>
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const { strip, links, tap, hover, press, xOf, raised, end } = await read(canvasElement, args, args.onShow);
    await expect(strip.querySelectorAll('a')).toHaveLength(0);
    tap(xOf(1));
    await raised(1);
    const x = xOf(2);
    hover(x);
    press(x);
    await raised(2);
    // A screen reader presses the button itself.
    links()[0]?.click();
    await raised(0);
    await expect(canvas.getByText(EACH)).toBeVisible();
    end();
  },
};

/** The most and the least that a name can hold. */
export const LongestAndShortest: Story = {
  args: {
    stripes: [
      {
        id: 'long',
        year: 2015,
        years: 11,
        share: 0.999,
        name: () => 'Bitcoin. 11 anos e 11 meses. Comprada a 23 de novembro de 2015, 123 456 789,00 €.',
        href: '#long',
        open: 'Abrir esta compra',
      },
      {
        id: 'short',
        year: 2026,
        years: 0,
        share: 0.001,
        name: () => 'Ether. today. Bought 14 December 2026, €1.11.',
        href: '#short',
        open: OPEN,
      },
    ],
  },
  play: async ({ args, canvasElement }) => {
    const { list, links, raised, end } = await read(canvasElement, args, args.onShow);
    for (const index of [0, 1]) {
      links()[index]?.focus();
      await raised(index);
      await expect(links()[index]).toHaveAccessibleName(args.stripes[index]?.name(false) ?? '');
      // Wide enough for a screen reader's own cursor. It goes past the strip's edge, and nothing scrolls there.
      await expect(box(links()[index] as Element).width).toBeGreaterThanOrEqual(24);
      list.scrollLeft = 24;
      await expect(list.scrollLeft).toBe(0);
      links()[index]?.blur();
    }
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
    end();
  },
};

/** With reduced motion the raised stripe is up at once. */
export const Still: Story = {
  play: async ({ args, canvasElement }) => {
    const root = document.documentElement;
    const before = root.dataset.motion;
    root.dataset.motion = 'reduce';
    try {
      const { strip, tap, xOf, raised, end } = await read(canvasElement, args, args.onShow);
      tap(xOf(3));
      await raised(3);
      const group = slot(strip, 'strip-raised');
      const longest = Math.max(
        ...getComputedStyle(group)
          .transitionDuration.split(',')
          .map((one) => Number(one.replace('s', ''))),
      );
      await expect(longest).toBeLessThanOrEqual(0.001);
      await waitFor(() => expect(box(group).top).toBe(box(strip).top));
      end();
    } finally {
      if (before === undefined) root.removeAttribute('data-motion');
      else root.dataset.motion = before;
    }
  },
};

/** The page draws the strip again under somebody's finger: with the same purchases, with one more, and narrower. */
export const DrawnAgain: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ args, canvas }) => {
    const host = canvas.getByTestId('host');
    const root = createRoot(host);
    const dates = HELD.map(({ id, share }): [string, number] => [id, share * 950]);
    const draw = (purchases: typeof dates) => root.render(between({ ...args, stripes: held(purchases) }));
    draw(dates);
    await waitFor(() => expect(slot(host, 'strip')).toBeVisible());
    const { links, opened, tap, hover, press, leave, xOf, end } = await read(host, args, args.onShow);
    const stops = () => links().flatMap((link, index) => (link.tabIndex === 0 ? [index] : []));
    tap(xOf(3));

    const more: typeof dates = [...dates, ['2026-12-05', 300]];
    for (const [purchases, stop] of [
      [dates, 8],
      [more, 9],
    ] as const) {
      draw([...purchases]);
      await waitFor(() => expect(links()).toHaveLength(purchases.length));
      const now = await read(host, { stripes: held(purchases) }, args.onShow);
      await now.raised(3);
      await expect(stops()).toEqual([stop]);
      now.end();
    }

    // One purchase more under a mouse that stands still: its click opens what lies there now.
    draw(dates);
    await waitFor(() => expect(links()).toHaveLength(9));
    const edge = xOf(3) + px(links()[3]?.style.width ?? '') / 2 - 4;
    hover(edge);
    await waitFor(() => expect((args.onShow as Mock).mock.lastCall?.[0]).toBe('2025-01-08'));
    draw(more);
    await waitFor(() => expect(links()).toHaveLength(10));
    press(edge);
    const there = (args.onShow as Mock).mock.lastCall?.[0];
    await expect(there).not.toBe('2025-01-08');
    await expect(opened).toEqual([`#${there}`]);
    leave();

    // The keys move the stop, and it stays with its purchase.
    links()[2]?.focus();
    draw(dates);
    await waitFor(() => expect(links()).toHaveLength(9));
    await expect(links()[2]).toHaveFocus();
    await expect(stops()).toEqual([2]);
    host.style.width = '240px';
    await waitFor(() => expect(box(links().at(-1) as Element).right).toBeLessThan(box(host).left + 241));
    const narrow = await read(host, args, args.onShow);
    await narrow.raised(2);
    links()[2]?.blur();
    host.style.width = '';
    narrow.end();
    end();
  },
};
