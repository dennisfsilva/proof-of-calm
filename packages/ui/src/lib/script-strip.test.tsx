// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Strip } from '../components/strip';
import { scriptStrip } from './script-strip';
import { LIST_HEIGHTS } from './strip-shapes';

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

it('veils what was not bought yet, at the width it has now, until its page lifts the veil', () => {
  const { page, part, open, drawn, start } = sent(1280);
  const { veil } = start();
  const bar = (at = 0) => {
    const rect = part('veil').children[at];
    return [Number(rect?.getAttribute('x')), Number(rect?.getAttribute('width'))] as const;
  };
  const [rest, names] = [page.innerHTML, part('list').innerHTML];
  veil(2);
  const [x, width] = bar();
  expect([x > 0, x + width]).toEqual([true, 1280]);
  // In the middle of 2024: its name stays as it is, and the one after it does not.
  const [under, wide] = bar(1);
  const [name2024, name2026] = [...page.querySelectorAll('[data-slot="strip-years"] text')]
    .slice(1)
    .map((name) => Number(name.getAttribute('x')));
  expect([name2024 ?? NaN, x, under, name2026 ?? NaN]).toEqual(
    [name2024, x, under, name2026].sort((a = 0, b = 0) => a - b),
  );
  expect([under > x, under + wide]).toEqual([true, 1280]);
  // Only the veil's own bar is another one: no shade and no name.
  const veiled = drawn();
  expect(part('list').innerHTML).toBe(names);

  open(390);
  tell('afterprint');
  const [narrow, over] = bar();
  expect([narrow > 0, narrow < x, narrow + over]).toEqual([true, true, 390]);
  // As high as the list: with the years, where the words leave them room, and else without.
  for (const height of LIST_HEIGHTS)
    expect(part('veil').classList.contains(height)).toBe(part('list').classList.contains(height));
  open(1280);
  tell('afterprint');
  expect(drawn()).toEqual(veiled);

  veil(3);
  expect(bar()[0]).toBeGreaterThan(x);
  veil(4);
  expect(page.innerHTML).toBe(rest);
  veil(1);
  veil(null);
  expect(page.innerHTML).toBe(rest);
});

it('lays a veil it was given before it had a width once it has one, and takes it along when it ends', () => {
  const { page, part, server, open, start } = sent(null);
  const { veil, destroy } = start();
  veil(1);
  expect(page.innerHTML).toBe(server);
  open(390);
  tell('afterprint');
  const width = () => Number(part('veil').querySelector('rect')?.getAttribute('width'));
  expect(width()).toBeGreaterThan(0);
  destroy();
  expect(width()).toBe(0);
});
