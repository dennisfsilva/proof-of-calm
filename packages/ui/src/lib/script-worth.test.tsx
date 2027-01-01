// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorthChart } from '../components/worth-chart';
import { scriptWorth, type WorthGiven } from './script-worth';

// Paper on a page without React, as in script-strip.test.tsx: what is drawn when `beforeprint` is over has to fit a sheet
// of any width, as the server's drawing does.

const show = vi.fn();

/** A record of three days, `worth` on each of them. */
const given = (worth: number, year: number): WorthGiven => ({
  shape: {
    from: 0,
    to: 60,
    top: 100,
    points: [0, 30, 60].map((day) => ({ day, value: worth })),
    bands: [{ years: 1, values: [worth, worth, worth] }],
    steps: [{ day: 0, against: 40 }],
  },
  words: {
    name: 'Invested',
    highest: { at: 1, text: `Highest, 31 Jan ${year}` },
    lines: [{ at: 50, text: '€50' }],
    dates: {
      all: ['Jan', 'Feb', 'Mar'].map((month, place) => ({ day: place * 30, place, text: `${month} ${year}` })),
      steps: [1, 2],
    },
  },
  day: (index) => `${year}, day ${index}`,
  say: (index) => `Day ${index} of ${year}`,
  show,
});
const [FIRST, NEXT] = [given(80, 2025), given(60, 2026)];

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  document.documentElement.style.fontSize = '16px';
  document.head.innerHTML = '<style>[data-slot="worth-note"], [data-slot="worth-name"] { font-size: 15px }</style>';
});
afterEach(() => {
  vi.restoreAllMocks();
  show.mockReset();
  document.head.replaceChildren();
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
});

/** Every shape that the server draws, its attributes in one order, without the hand that lies over them. */
const drawnIn = (page: Element) =>
  [...page.querySelectorAll('svg *')]
    .filter((shape) => !shape.closest('[data-slot="worth-hand"]'))
    .map((shape) => [
      shape.tagName,
      ...Array.from(shape.attributes, ({ name, value }) => `${name}=${value}`).toSorted(),
      shape.textContent,
    ]);

/** A page with the chart as a server sends it. */
function built({ shape, words }: WorthGiven) {
  const page = document.createElement('div');
  const reading = { label: 'Day', day: () => '', say: () => '', onShow: () => {} };
  page.innerHTML = renderToStaticMarkup(<WorthChart shape={shape} words={words} reading={reading} />);
  return page;
}
const serverOf = (one: WorthGiven) => drawnIn(built(one));

/** A chart as the server sent it, `width` px wide, or without a width as in a closed panel. */
function sent(width: number | null) {
  const page = built(FIRST);
  document.body.append(page);
  const root = page.firstElementChild as HTMLElement;
  const part = (name: string) => page.querySelector(`[data-slot="worth-${name}"]`) as HTMLElement;
  const open = (px: number | null) => {
    if (px === null) return root.removeAttribute('style');
    root.style.cssText = `width: ${px}px; height: 206px; padding-left: 20px; font-size: 13px`;
  };
  const server = page.innerHTML;
  open(width);
  return {
    page,
    open,
    server,
    drawn: () => drawnIn(page),
    isUp: () => part('hand').hasAttribute('data-up'),
    /** With a mouse, which stays there. */
    read: (x: number) =>
      part('picture').dispatchEvent(new PointerEvent('pointermove', { clientX: x, pointerType: 'mouse' })),
    start: () => scriptWorth(root, FIRST),
  };
}
const tell = (type: 'beforeprint' | 'afterprint') => window.dispatchEvent(new Event(type));

describe('on paper', () => {
  it('a chart is what the server drew, and for the screen after it what was measured before', () => {
    const { page, drawn, start } = sent(1280);
    expect(drawn()).toEqual(serverOf(FIRST));
    start();
    const screen = page.innerHTML;
    expect(drawn()).not.toEqual(serverOf(FIRST));
    // The second print comes right after the first, which was called off.
    for (const print of ['first', 'second']) {
      tell('beforeprint');
      expect(drawn(), print).toEqual(serverOf(FIRST));
      tell('afterprint');
      expect(page.innerHTML, print).toBe(screen);
    }
  });

  it('no day is read, and the page is told so once', () => {
    const { drawn, isUp, read, start } = sent(1280);
    start();
    const screen = drawn();
    read(1279);
    expect([isUp(), show.mock.calls]).toEqual([true, [[2]]]);
    tell('beforeprint');
    expect([isUp(), drawn()]).toEqual([false, serverOf(FIRST)]);
    tell('afterprint');
    expect([isUp(), drawn()]).toEqual([false, screen]);
    expect(show.mock.calls).toEqual([[2], [null]]);
  });

  it.each(['before the print', 'while it is made'])('a chart is the one it was changed to %s', (when) => {
    const { drawn, start } = sent(1280);
    const { change } = start();
    if (when === 'before the print') change(NEXT);
    tell('beforeprint');
    if (when !== 'before the print') change(NEXT);
    expect(drawn()).toEqual(serverOf(NEXT));
    tell('afterprint');
    const screen = drawn();
    expect(screen).not.toEqual(serverOf(NEXT));
    change(NEXT);
    expect(drawn()).toEqual(screen);
  });

  it('a chart that was never measured stays as the server sent it', () => {
    const { page, server, start } = sent(null);
    start();
    tell('beforeprint');
    tell('afterprint');
    expect(page.innerHTML).toBe(server);
  });

  it('one that is closed now is drawn too, and for the screen once it has a width again', () => {
    const { open, drawn, start } = sent(1280);
    start();
    const screen = drawn();
    open(null);
    tell('beforeprint');
    tell('afterprint');
    expect(drawn()).toEqual(serverOf(FIRST));
    open(1280);
    tell('afterprint');
    expect(drawn()).toEqual(screen);
  });

  it('one that has ended stays as it is', () => {
    const { page, open, start } = sent(1280);
    start().destroy();
    open(390);
    const screen = page.innerHTML;
    tell('beforeprint');
    tell('afterprint');
    expect(page.innerHTML).toBe(screen);
  });

  it('one that the page ends, told that its day is at rest, stays as it is too', () => {
    const { drawn, read, start } = sent(1280);
    const { destroy } = start();
    const screen = drawn();
    read(0);
    show.mockImplementation(destroy);
    tell('beforeprint');
    expect(drawn()).toEqual(screen);
    expect(show.mock.calls).toEqual([[0], [null]]);
  });
});

describe('a page that puts the day to rest', () => {
  it('is told so once, and nothing where no day is read', () => {
    const { isUp, read, start } = sent(1280);
    const { rest } = start();
    rest();
    expect(show).not.toHaveBeenCalled();
    read(0);
    rest();
    rest();
    expect([isUp(), show.mock.calls]).toEqual([false, [[0], [null]]]);
  });

  it('hears nothing before the first drawing and after the end', () => {
    const { page, server, open, read, start } = sent(null);
    const { rest, destroy } = start();
    rest();
    expect(page.innerHTML).toBe(server);
    open(1280);
    tell('afterprint');
    read(0);
    destroy();
    show.mockClear();
    const ended = page.innerHTML;
    rest();
    expect([page.innerHTML, show.mock.calls]).toEqual([ended, []]);
  });
});
