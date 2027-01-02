// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ownText, reached } from './reached.testing';
import { readStrip } from './read-strip';
import type { StripeShape } from './strip-layout';
import { SERVER_FRAME, stripPicture } from './strip-shapes';

// Stripes of 100 px, held for as many years as their place says. Real fingers, keys and rings are in the stories.

const shape = (id: string, years: number): StripeShape => ({ id, year: 2026, years, share: 1 });
const frameOf = (count: number) => ({
  ...SERVER_FRAME,
  measured: true,
  box: { width: count * 100, dots: 1, yearGap: 0 },
});

let stripes: StripeShape[] = [];
let resting: number | null = null;
let strip: ReturnType<typeof readStrip>;
const show = vi.fn();
const outside = vi.fn();

const root = () => document.querySelector('#strip') as HTMLElement;
const links = () => [...root().querySelectorAll('a')];
const link = (at: number) => links()[at] as HTMLAnchorElement;
const button = (id: string) => document.getElementById(id) as HTMLButtonElement;
const group = () => root().querySelector('[data-slot="strip-raised"]') as SVGGElement;
const stops = () => links().flatMap(({ tabIndex }, at) => (tabIndex === 0 ? [at] : []));
/** The stripe that stands taller, read from the shade it was given; null at rest. */
const up = () => {
  const own = group().lastElementChild;
  return group().hasAttribute('data-up') ? Number(/\d+/.exec(own?.getAttribute('class') ?? '')?.[0]) : null;
};
const words = () =>
  [...root().querySelectorAll<SVGGElement>('[data-words][data-up]')].map(({ dataset }) => dataset.words);
const key = (name: string, held: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...held });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};
const pointer = (type: string, x: number, pointerType: string, to: Element = link(0)) =>
  to.dispatchEvent(new PointerEvent(type, { bubbles: type !== 'pointerleave', clientX: x, pointerType }));
const list = () => root().querySelector('[data-slot="strip-list"]') as HTMLElement;

const written = (ids: readonly string[]) =>
  ids.map((id) => `<li><a href="#${id}" id="${id}" tabindex="-1">${id}</a></li>`).join('');

const start = () =>
  readStrip(root(), {
    picture: () => stripPicture(stripes, frameOf(stripes.length), false),
    frame: () => frameOf(stripes.length),
    resting: () => resting,
    show,
  });

beforeEach(() => {
  vi.useFakeTimers();
  stripes = ['a', 'b', 'c', 'd', 'e'].map(shape);
  resting = null;
  document.body.innerHTML = `
    <button id="before"></button>
    <div id="around"><div id="strip">
      <svg><g data-slot="strip-raised"><rect /><rect /></g><g data-words="1"></g><g data-words="3"></g></svg>
      <ol data-slot="strip-list">${written(stripes.map(({ id }) => id))}</ol>
      <button id="inside"></button>
    </div></div>
    <button id="after"></button>`;
  document.querySelector('#around')?.addEventListener('keydown', outside);
  strip = start();
});

afterEach(() => {
  strip.destroy();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('the keys', () => {
  it('start at the newest stripe, and the one Tab stop goes with the focus and stays', () => {
    expect(stops()).toEqual([4]);
    link(4).focus();
    key('ArrowLeft');
    expect(document.activeElement).toBe(link(3));
    expect([up(), stops()]).toEqual([3, [3]]);
    button('after').focus();
    expect([up(), stops()]).toEqual([null, [3]]);
    expect(show.mock.calls).toEqual([[4], [3], [null]]);
  });

  it('start at the stripe that always stands taller, and only until somebody was here', () => {
    resting = 1;
    strip.refresh();
    expect(stops()).toEqual([1]);
    link(3).focus();
    button('after').focus();
    expect([up(), stops()]).toEqual([1, [3]]);
    // A strip that names a purchase it does not hold.
    stripes = stripes.filter(({ id }) => id !== 'd');
    list().innerHTML = written(stripes.map(({ id }) => id));
    resting = -1;
    strip.refresh();
    expect(stops()).toEqual([3]);
  });

  it('go to either end, stop there, and leave the page still', () => {
    link(4).focus();
    const seen = ['Home', 'ArrowLeft', 'ArrowRight', 'End', 'ArrowRight', 'PageDown', 'PageUp'].map((name) => [
      key(name).defaultPrevented,
      up(),
    ]);
    expect(seen).toEqual([0, 0, 1, 4, 4, 0, 4].map((at) => [true, at]));
  });

  it('are the browser’s with a modifier, and so are the others', () => {
    link(2).focus();
    for (const held of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])
      for (const name of ['ArrowLeft', 'Home', 'Escape'])
        expect(key(name, { [held]: true }).defaultPrevented, held).toBe(false);
    for (const name of ['ArrowUp', 'ArrowDown', 'Enter', 'Tab']) expect(key(name).defaultPrevented, name).toBe(false);
    expect(up()).toBe(2);
  });

  it('rest with Escape, which goes on to what lies around only when nothing was raised', () => {
    link(2).focus();
    key('Escape');
    expect([up(), document.activeElement]).toEqual([null, link(2)]);
    expect(outside).not.toHaveBeenCalled();
    key('Escape');
    expect(outside).toHaveBeenCalledTimes(1);
    key('ArrowRight');
    expect(up()).toBe(3);
  });

  it('raise the stripe at the end again after Escape', () => {
    link(4).focus();
    key('Escape');
    key('End');
    expect(up()).toBe(4);
  });
});

describe('the focus', () => {
  it('that goes to nothing or stays inside changes nothing', () => {
    link(2).focus();
    link(2).blur();
    expect(up()).toBe(2);
    button('inside').focus();
    expect(up()).toBe(2);
    button('before').focus();
    expect(up()).toBeNull();
  });
});

describe('a strip that is read anew', () => {
  it('has its one Tab stop where the focus is, and raises nothing by itself', () => {
    resting = 1;
    link(3).focus();
    strip.destroy();
    strip = start();
    expect([up(), stops()]).toEqual([1, [3]]);
    key('ArrowLeft');
    expect([up(), stops()]).toEqual([2, [2]]);
  });

  it('has it at the stripe at rest when the focus is elsewhere', () => {
    resting = 1;
    link(3).focus();
    button('inside').focus();
    strip.destroy();
    strip = start();
    expect(stops()).toEqual([1]);
  });
});

describe('a finger', () => {
  it('raises nothing at first, then follows, and what it chose stays until a press outside', () => {
    pointer('pointerdown', 150, 'touch');
    pointer('pointermove', 155, 'touch');
    expect(up()).toBeNull();
    pointer('pointermove', 157, 'touch');
    expect(up()).toBe(1);
    pointer('pointermove', 156, 'touch');
    pointer('pointermove', 350, 'touch');
    expect(up()).toBe(3);
    pointer('pointerup', 350, 'touch');
    pointer('pointermove', 50, 'touch');
    pointer('pointerleave', 50, 'touch', list());
    pointer('pointerdown', 0, 'touch', button('inside'));
    pointer('pointerup', 0, 'touch', button('inside'));
    expect(up()).toBe(3);
    pointer('pointerdown', 0, 'touch', button('after'));
    expect(up()).toBe(3);
    pointer('pointerup', 0, 'touch', button('after'));
    expect(up()).toBeNull();
  });

  it('that begins outside and scrolls the page leaves what was raised, and a press there puts it down', () => {
    const raise = () => {
      pointer('pointerdown', 150, 'touch');
      pointer('pointerup', 150, 'touch');
    };
    raise();
    pointer('pointerdown', 0, 'touch', button('after'));
    pointer('pointercancel', 0, 'touch', button('after'));
    expect(up()).toBe(1);
    pointer('pointerdown', 0, 'mouse', button('after'));
    expect(up()).toBeNull();
    raise();
    // The page's own, as where another sample is chosen.
    document.dispatchEvent(new Event('pointerdown'));
    expect(up()).toBeNull();
  });

  it('raises after 130 ms where it is, and at once when it lifts', () => {
    pointer('pointerdown', 150, 'pen');
    vi.advanceTimersByTime(129);
    expect(up()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(up()).toBe(1);
    pointer('pointerup', 150, 'pen');
    pointer('pointerdown', 450, 'touch');
    pointer('pointerup', 450, 'touch');
    expect(up()).toBe(4);
  });

  it('that scrolls past raises nothing, not even later', () => {
    pointer('pointerdown', 150, 'touch');
    pointer('pointercancel', 150, 'touch');
    vi.advanceTimersByTime(1000);
    expect(up()).toBeNull();
    expect(show).not.toHaveBeenCalled();
  });
});

describe('a mouse', () => {
  const over = () => links().flatMap((one, at) => (one.hasAttribute('data-over') ? [at] : []));

  it('raises what is under it, and that link alone lies over the picture', () => {
    pointer('pointermove', 150, 'mouse');
    expect([up(), over()]).toEqual([1, [1]]);
    pointer('pointermove', 350, 'mouse');
    expect([up(), over()]).toEqual([3, [3]]);
    pointer('pointerdown', 350, 'touch');
    expect([up(), over()]).toEqual([3, []]);
  });

  it('keeps that link while it stands still, whatever the keys do', () => {
    pointer('pointermove', 150, 'mouse');
    link(4).focus();
    expect([up(), over()]).toEqual([4, [1]]);
    key('ArrowLeft');
    expect([up(), over()]).toEqual([3, [1]]);
    key('Escape');
    expect([up(), over()]).toEqual([null, [1]]);
    pointer('pointerdown', 150, 'mouse');
    expect([up(), over()]).toEqual([1, [1]]);
  });

  it('has the link of what a redraw brings under it', () => {
    pointer('pointermove', 250, 'mouse');
    stripes = [shape('new', 5), ...stripes];
    list().insertAdjacentHTML('afterbegin', '<li><a href="#new">new</a></li>');
    strip.refresh();
    expect([link(2).id, up(), over()]).toEqual(['b', 2, [2]]);
  });

  it('that the page scrolls onto the strip has its link before it moves, and raises nothing', () => {
    pointer('pointerenter', 150, 'touch', list());
    expect(over()).toEqual([]);
    pointer('pointerenter', 150, 'mouse', list());
    expect([up(), over()]).toEqual([null, [1]]);
    // WebKit's move at the same place, which is none.
    pointer('pointermove', 150, 'mouse');
    expect([up(), over()]).toEqual([null, [1]]);
    pointer('pointermove', 151, 'mouse');
    expect(up()).toBe(1);
  });

  it('that lies still leaves the stripe of the keys where the page scrolls, and a press raises its own', () => {
    pointer('pointermove', 150, 'mouse');
    link(4).focus();
    pointer('pointermove', 150, 'mouse');
    expect(up()).toBe(4);
    pointer('pointerdown', 150, 'mouse');
    expect(up()).toBe(1);
  });

  it('that lies still leaves what a finger raised, where the page scrolls the strip away from under it', () => {
    // Where it has read nothing, and where it read before the finger did.
    for (const first of ['pointerenter', 'pointermove']) {
      pointer(first, 250, 'mouse');
      pointer('pointerdown', 150, 'touch');
      pointer('pointerup', 150, 'touch');
      pointer('pointerleave', 250, 'mouse', list());
      expect([up(), over()], first).toEqual([1, []]);
    }
  });

  it('is answered by Escape wherever the focus is, and its next move raises again', () => {
    for (const id of [null, 'before', 'inside']) {
      pointer('pointermove', 150, 'mouse');
      if (id === null) (document.activeElement as HTMLElement | null)?.blur();
      else button(id).focus();
      key('ArrowLeft');
      key('Escape', { ctrlKey: true });
      expect(up(), `${id}`).toBe(1);
      outside.mockClear();
      const { defaultPrevented } = key('Escape');
      expect([up(), over(), defaultPrevented], `${id}`).toEqual([null, [1], false]);
      // The key is not the strip's there, so what lies around both hears it too.
      expect(outside, `${id}`).toHaveBeenCalledTimes(id === 'inside' ? 1 : 0);
      pointer('pointermove', 151, 'mouse');
      expect(up(), `${id}`).toBe(1);
    }
  });

  it('is answered by an Escape that another part of the page keeps for itself', () => {
    button('after').addEventListener('keydown', (event) => event.stopPropagation());
    pointer('pointermove', 150, 'mouse');
    button('after').focus();
    key('Escape');
    expect(up()).toBeNull();
  });

  it('rests when it leaves', () => {
    pointer('pointermove', 150, 'mouse');
    pointer('pointerleave', 150, 'mouse', list());
    expect([up(), over()]).toEqual([null, []]);
  });
});

// The style sheet gives the focused link its presses until then: a screen reader's cursor on a phone focuses and touches.
describe('the list is marked as used', () => {
  const used = () => list().hasAttribute('data-used');

  it('by a mouse and by any key, the end of the Tab that leads into it too', () => {
    for (const use of [
      () => pointer('pointermove', 150, 'mouse'),
      () => pointer('pointerdown', 150, 'mouse'),
      () => pointer('pointerenter', 150, 'mouse', list()),
      () => key('ArrowLeft'),
      () => link(4).dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true })),
    ]) {
      list().removeAttribute('data-used');
      link(4).focus();
      expect(used()).toBe(false);
      use();
      expect(used(), String(use)).toBe(true);
    }
  });

  it('by no focus and by no finger', () => {
    link(2).focus();
    for (const type of ['pointerenter', 'pointerdown', 'pointermove', 'pointerup']) pointer(type, 250, 'touch');
    expect([up(), used()]).toEqual([2, false]);
  });
});

describe('a drawing', () => {
  it('lays each link over its stripe, at least 24 px wide and with its middle on it', () => {
    const places = () => links().map(({ style }) => [style.left, style.width]);
    expect(places()[1]).toEqual(['100px', '100px']);
    stripes = stripes.map((stripe, at) => ({ ...stripe, share: at === 2 ? 1 : 0.01 }));
    strip.refresh();
    expect(places().map(([, width]) => width)).toEqual(['24px', '24px', '480px', '24px', '24px']);
    expect([places()[0], places()[4]]).toEqual([
      ['-9.5px', '24px'],
      ['485.5px', '24px'],
    ]);
  });

  it('keeps the purchase that was raised and its Tab stop when another comes before it', () => {
    link(2).focus();
    stripes = [shape('new', 5), ...stripes.map((stripe) => ({ ...stripe, years: 6 }))];
    list().insertAdjacentHTML('afterbegin', '<li><a href="#new" tabindex="0">new</a></li>');
    show.mockClear();
    strip.refresh();
    expect([up(), stops()]).toEqual([6, [3]]);
    expect(group().lastElementChild?.getAttribute('x')).toBe('300');
    expect(show).not.toHaveBeenCalled();
  });

  it('rests when that purchase is gone, with the newest as the Tab stop', () => {
    link(2).focus();
    stripes = stripes.filter(({ id }) => id !== 'c');
    list().innerHTML = written(stripes.map(({ id }) => id));
    strip.refresh();
    expect([up(), stops()]).toEqual([null, [3]]);
    expect(show).toHaveBeenLastCalledWith(null);
  });
});

describe('what stands up', () => {
  it('at rest is the stripe the strip names, and it comes back', () => {
    resting = 1;
    strip.refresh();
    expect(up()).toBe(1);
    link(3).focus();
    expect(up()).toBe(3);
    strip.rest();
    expect(up()).toBe(1);
    key('Escape');
    expect(outside).toHaveBeenCalledTimes(1);
  });

  it('takes the words of that stripe along, where it has any', () => {
    link(3).focus();
    expect(words()).toEqual(['3']);
    key('ArrowLeft');
    expect(words()).toEqual([]);
    key('ArrowLeft');
    expect(words()).toEqual(['1']);
    strip.rest();
    expect(words()).toEqual([]);
  });
});

it('raises the stripe of a sample’s button that is pressed', () => {
  link(1).outerHTML = '<button type="button" id="b"></button>';
  strip.refresh();
  button('b').click();
  expect(up()).toBe(1);
  strip.rest();
  link(1).click();
  expect(up()).toBeNull();
});

describe('the end', () => {
  it('puts the stripe down and says so, once', () => {
    resting = 1;
    pointer('pointermove', 350, 'mouse');
    expect([up(), words()]).toEqual([3, ['3']]);
    show.mockClear();
    strip.destroy();
    expect([up(), words()]).toEqual([1, ['1']]);
    strip.destroy();
    expect(show.mock.calls).toEqual([[null]]);
  });

  it('says nothing at rest', () => {
    strip.destroy();
    expect(show).not.toHaveBeenCalled();
  });

  it('is the last the page hears, when the page itself brings it as a key raises a stripe', () => {
    link(4).focus();
    show.mockImplementationOnce(() => strip.destroy());
    key('ArrowLeft');
    expect(show.mock.calls).toEqual([[4], [3], [null]]);
    expect(up()).toBeNull();
  });
});

it('hears nothing once it has ended', () => {
  pointer('pointerdown', 150, 'touch');
  strip.destroy();
  vi.advanceTimersByTime(1000);
  link(2).focus();
  pointer('pointermove', 150, 'mouse');
  expect(up()).toBeNull();
});

describe('what a page without React loads with it', () => {
  it('is the strip’s own files, and no package', () => {
    const files = [
      'age-shade',
      'chart-geometry',
      'draw-svg',
      'read-finger',
      'read-mouse',
      'read-outside',
      'shape',
      'strip-layout',
      'strip-shapes',
      'strip-words',
      'strip-years',
    ];
    expect(reached('read-strip')).toEqual(files);
  });

  it('would name React, however deep it is imported', () => {
    const withReact = (file: string) => (file === 'age-shade' ? "import { use } from 'react';" : ownText(file));
    expect(reached('read-strip', withReact)).toContain('package react');
  });
});
