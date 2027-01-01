// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Strip } from '../components/strip';
import { scriptStrip } from './script-strip';

// Paper on a page without React. Firefox prints a copy of the page that is made after `beforeprint`, and no script runs
// on it: what is drawn by then has to fit a sheet of any width, as the server's drawing does.

const STRIPES = ['2022', '2024', '2024', '2026'].map((year, index) => ({
  id: `p${index}`,
  year: Number(year),
  years: 2026 - Number(year),
  share: (index + 1) / 10,
  name: () => `Purchase ${index}`,
}));

const show = vi.fn();

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  document.documentElement.style.fontSize = '16px';
});
afterEach(() => {
  vi.restoreAllMocks();
  show.mockReset();
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
});

/** A strip as the server sent it, `width` px wide, or without a width as in a closed panel. */
function sent(width: number | null, raised?: string) {
  const page = document.createElement('div');
  page.innerHTML = renderToStaticMarkup(
    <Strip stripes={STRIPES} label="Purchases" line={<p>One line</p>} {...(raised ? { raised } : {})} plain />,
  );
  document.body.append(page);
  const part = (name: string) => page.querySelector(`[data-slot="strip-${name}"]`) as HTMLElement;
  const open = (px: number | null) => {
    if (px === null) return part('picture').removeAttribute('style');
    part('picture').style.cssText = `width: ${px}px; height: 120px; font-size: 21px; column-gap: 5px`;
  };
  const server = page.innerHTML;
  open(width);
  return {
    page,
    part,
    open,
    server,
    /** Every shape of the picture and of its years, its attributes in one order. */
    drawn: () =>
      Array.from(page.querySelectorAll('svg *'), (shape) => [
        shape.tagName,
        ...Array.from(shape.attributes, ({ name, value }) => `${name}=${value}`).toSorted(),
        shape.textContent,
      ]),
    start: () =>
      scriptStrip(page.firstElementChild as HTMLElement, {
        stripes: STRIPES,
        raised: raised ?? null,
        bare: false,
        show,
      }),
  };
}
const tell = (type: 'beforeprint' | 'afterprint') => window.dispatchEvent(new Event(type));

it.each([undefined, 'p1'])(
  'draws for a sheet of any width before the copy is made, and for the screen after: %s',
  (raised) => {
    const { page, drawn, start } = sent(1280, raised);
    const server = drawn();
    start();
    const screen = page.innerHTML;
    expect(drawn()).not.toEqual(server);
    tell('beforeprint');
    expect(drawn()).toEqual(server);
    tell('afterprint');
    expect(page.innerHTML).toBe(screen);
  },
);

it('keeps the stripe that somebody reads, on paper by parts of the width too', () => {
  const { page, part, start } = sent(1280);
  start();
  page.querySelectorAll('button')[2]?.focus();
  const bars = () => Array.from(part('raised').children, (bar) => bar.getAttribute('x') ?? '');
  const screen = [page.innerHTML, ...bars()];
  tell('beforeprint');
  expect(part('raised').hasAttribute('data-up')).toBe(true);
  for (const x of bars()) expect(x).toMatch(/%$/);
  tell('afterprint');
  expect([page.innerHTML, ...bars()]).toEqual(screen);
});

it('leaves a strip that was never measured as the server sent it', () => {
  const { page, server, start } = sent(null);
  start();
  tell('beforeprint');
  tell('afterprint');
  expect(page.innerHTML).toBe(server);
});

it('draws one that is closed now for paper, and leaves it until it has a width again', () => {
  const { open, drawn, start } = sent(1280);
  const server = drawn();
  start();
  open(null);
  tell('beforeprint');
  tell('afterprint');
  expect(drawn()).toEqual(server);
  open(390);
  tell('afterprint');
  expect(drawn()).not.toEqual(server);
});

it('hears of no paper once it has ended', () => {
  const { page, start } = sent(1280);
  const { destroy } = start();
  destroy();
  const screen = page.innerHTML;
  tell('beforeprint');
  expect(page.innerHTML).toBe(screen);
});

it('puts down what is read when its page says so, and tells that once', () => {
  const { page, part, start } = sent(1280);
  const { rest, destroy } = start();
  rest();
  expect(show).not.toHaveBeenCalled();
  const button = () => page.querySelectorAll('button')[2];
  button()?.click();
  rest();
  rest();
  expect([part('raised').hasAttribute('data-up'), show.mock.calls]).toEqual([false, [[2], [null]]]);
  button()?.click();
  destroy();
  show.mockClear();
  rest();
  expect(show).not.toHaveBeenCalled();
});

it('has nothing to put down before it is drawn', () => {
  const { page, server, start } = sent(null);
  start().rest();
  expect([page.innerHTML, show.mock.calls]).toEqual([server, []]);
});
