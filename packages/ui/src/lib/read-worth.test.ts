// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readWorth } from './read-worth';
import { layWorth } from './worth-layout';

// A point every 10 px unless a test says otherwise, in a picture that begins 7 px from the window's side. Real fingers and rings are in the stories.

const LEFT = 7;
const layoutOf = (count: number, apart: number) =>
  layWorth(
    {
      from: 0,
      to: count - 1,
      top: 100,
      points: Array.from({ length: count }, (_, day) => ({ day, value: 50 })),
      bands: [],
      steps: [],
    },
    { end: (count - 1) * apart, height: 120, above: 10, below: 10 },
  );

let count = 30;
/** The day of the first point, and the place from which every point is a day later: the one before it is gone. */
let first = 0;
let gone = Number.POSITIVE_INFINITY;
let currency = 'euros';
let chart: ReturnType<typeof readWorth>;
const show = vi.fn();
const day = vi.fn((index: number) => `Day ${first + index + (index >= gone ? 1 : 0)}`);
const say = vi.fn((index: number) => `Day ${index} in ${currency}`);
const hand = vi.fn((index: number) => ({
  shapes: [
    { tag: 'rect', attrs: { x: index * 10, width: 5 } },
    { tag: 'circle', attrs: { cx: index * 10 } },
  ] as const,
  away: index === 3 ? ['note', 'name'] : ['note'],
}));
const outside = vi.fn();

const part = (id: string) => document.getElementById(id) as HTMLElement;
const input = () => part('input') as HTMLInputElement;
const group = () => part('hand');
/** The point that the hand stands on; null at rest. */
const up = () => (group().hasAttribute('data-up') ? Number(group().firstElementChild?.getAttribute('x')) / 10 : null);
const away = () => [...document.querySelectorAll('[data-away]')].map((words) => words.getAttribute('data-word'));
/** What a screen reader is told: the input's place, its end and the words. */
const told = () => [input().value, input().max, input().getAttribute('aria-valuetext')];

const key = (name: string, held: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...held });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};
/** On the middle of a point, unless `aside` says how many px beside it. */
const pointer = (type: string, index: number, pointerType: string, { to = 'picture', aside = 0 } = {}) =>
  part(to).dispatchEvent(
    new PointerEvent(type, {
      bubbles: type !== 'pointerleave',
      clientX: LEFT + index * 10 + aside,
      pointerType,
    }),
  );
const mouse = (index: number) => pointer('pointermove', index, 'mouse');
const mouseLeaves = () => pointer('pointerleave', 0, 'mouse');
const tap = (index: number) => {
  pointer('pointerdown', index, 'touch');
  pointer('pointerup', index, 'touch');
};
const pressElsewhere = () => pointer('pointerdown', 0, 'mouse', { to: 'after' });
/** A screen reader sets the value itself, and the browser says so. */
const setByReader = (index: number) => {
  input().value = String(index);
  input().dispatchEvent(new Event('input', { bubbles: true }));
};

function start(points: number, apart = 10) {
  count = points;
  currency = 'euros';
  first = 0;
  gone = Number.POSITIVE_INFINITY;
  document.body.innerHTML = `
    <button id="before"></button>
    <div id="around" tabindex="-1"><div id="chart">
      <div id="picture" data-slot="worth-picture">
        <svg><text data-word="name"></text><text data-word="note"></text>
          <g id="hand" data-slot="worth-hand"><rect /><circle /></g></svg>
        <input id="input" type="range" hidden />
      </div>
      <button id="inside"></button>
    </div></div>
    <button id="after"></button>`;
  part('picture').getBoundingClientRect = () => new DOMRect(LEFT, 0, Math.max(0, count - 1) * apart, 120);
  part('around').addEventListener('keydown', outside);
  const layout = () => layoutOf(count, apart);
  chart = readWorth(part('chart'), { layout, day, hand, say, show });
}

beforeEach(() => {
  vi.useFakeTimers();
  start(30);
});

afterEach(() => {
  chart.destroy();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('at rest', () => {
  it('the input stands on the last point and says it, and nothing lies over the picture', () => {
    expect(told()).toEqual(['29', '29', 'Day 29 in euros']);
    expect([up(), away()]).toEqual([null, []]);
    expect(show).not.toHaveBeenCalled();
    expect(hand).not.toHaveBeenCalled();
  });

  it('the focus alone reads nothing', () => {
    input().focus();
    expect(up()).toBeNull();
  });
});

describe('a point that is read', () => {
  it('has the hand on it, its words in the input, and the words that give way to it', () => {
    mouse(3);
    expect([up(), away(), told()]).toEqual([3, ['name', 'note'], ['3', '29', 'Day 3 in euros']]);
    expect(group().innerHTML).toBe('<rect x="30" width="5"></rect><circle cx="30"></circle>');
    mouse(4);
    expect([up(), away(), told()]).toEqual([4, ['note'], ['4', '29', 'Day 4 in euros']]);
    mouseLeaves();
    expect([up(), away(), told()]).toEqual([null, [], ['29', '29', 'Day 29 in euros']]);
    expect(show.mock.calls).toEqual([[3], [4], [null]]);
  });

  it('is shown once, however often it is read', () => {
    mouse(3);
    pointer('pointermove', 3, 'mouse', { aside: 4 });
    pointer('pointerdown', 3, 'mouse');
    expect(show.mock.calls).toEqual([[3]]);
    expect(hand).toHaveBeenCalledTimes(1);
  });
});

describe('the keys', () => {
  it('start from the last point, and the browser takes no step of its own', () => {
    for (const [name, index] of [
      ['PageDown', 17],
      ['ArrowLeft', 28],
      ['Home', 0],
      ['End', 29],
    ] as const) {
      input().focus();
      expect(key(name).defaultPrevented, name).toBe(true);
      expect(up(), name).toBe(index);
      pressElsewhere();
    }
  });

  it('go on from the point that is read, and stop at the ends', () => {
    input().focus();
    const seen = ['Home', 'ArrowLeft', 'ArrowRight', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'ArrowRight'];
    expect(seen.map((name) => [key(name).defaultPrevented, up()])).toEqual(
      [0, 0, 1, 13, 12, 13, 29, 29].map((index) => [true, index]),
    );
  });

  it('are the browser’s with a modifier, and so are the others', () => {
    input().focus();
    key('Home');
    for (const held of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])
      for (const name of ['ArrowRight', 'End', 'Escape'])
        expect(key(name, { [held]: true }).defaultPrevented, `${held} ${name}`).toBe(false);
    for (const name of ['Enter', 'Tab', 'a']) expect(key(name).defaultPrevented, name).toBe(false);
    expect(up()).toBe(0);
  });

  it('rest with Escape, which goes on to what lies around only when nothing was read', () => {
    input().focus();
    key('Home');
    outside.mockClear();
    key('Escape');
    expect([up(), document.activeElement]).toEqual([null, input()]);
    expect(outside).not.toHaveBeenCalled();
    key('Escape');
    expect(outside).toHaveBeenCalledTimes(1);
    key('ArrowLeft');
    expect(up()).toBe(28);
  });
});

describe('a screen reader', () => {
  it('sets a value, and the next key goes on from there', () => {
    input().focus();
    setByReader(28);
    expect([up(), told()]).toEqual([28, ['28', '29', 'Day 28 in euros']]);
    setByReader(27);
    expect(up()).toBe(27);
    key('ArrowLeft');
    expect(up()).toBe(26);
    expect(show.mock.calls).toEqual([[28], [27], [26]]);
  });
});

describe('the focus', () => {
  it('that goes elsewhere puts the point to rest', () => {
    input().focus();
    key('Home');
    part('inside').focus();
    expect(up()).toBe(0);
    part('after').focus();
    expect(up()).toBeNull();
  });

  // Where a press leads the focus: to nothing, or to a panel around the chart that can hold it.
  it('that a press on the picture takes away changes nothing', () => {
    input().focus();
    tap(10);
    input().blur();
    expect(up()).toBe(10);
    input().focus();
    tap(11);
    part('around').focus();
    expect(up()).toBe(11);
  });
});

describe('a mouse', () => {
  it('reads the nearest point at once, and rests when it leaves', () => {
    pointer('pointermove', 5, 'mouse', { aside: 4 });
    expect(up()).toBe(5);
    pointer('pointermove', 5, 'mouse', { aside: 6 });
    expect(up()).toBe(6);
    pointer('pointerdown', 8, 'mouse');
    expect(up()).toBe(8);
    mouseLeaves();
    expect(up()).toBeNull();
  });

  it.each([
    ['300 px', 300, 1, 299],
    // Nobody can point at less, and its px is the first and the last.
    ['1 px', 2, 1, 0],
  ])('reads the last point on the last px of %s, and the first on the first', (_, points, apart, last) => {
    chart.destroy();
    start(points, apart);
    pointer('pointermove', 0, 'mouse');
    expect(up()).toBe(0);
    pointer('pointermove', 0, 'mouse', { aside: Math.max(0, (points - 1) * apart - 1) });
    expect(up()).toBe(last);
  });

  it('that lies still while the page scrolls the chart under it reads nothing, until it moves or is pressed', () => {
    for (const next of ['pointermove', 'pointerdown']) {
      pointer('pointerenter', 5, 'mouse');
      pointer('pointermove', 5, 'mouse');
      expect(up()).toBeNull();
      pointer(next, 5, 'mouse', { aside: next === 'pointermove' ? 1 : 0 });
      expect(up(), next).toBe(5);
      mouseLeaves();
    }
  });

  it('that lies still leaves the point of the keys', () => {
    mouse(5);
    input().focus();
    key('Home');
    mouse(5);
    expect(up()).toBe(0);
  });

  it('that lies still leaves the point of a finger, where the page scrolls the chart away from under it', () => {
    // Where it has read nothing, and where it read before the finger did.
    for (const first of ['pointerenter', 'pointermove']) {
      pointer(first, 5, 'mouse');
      tap(3);
      mouseLeaves();
      expect(up(), first).toBe(3);
    }
  });

  it('gives back the point of the keys when it leaves, while they are there', () => {
    input().focus();
    key('PageDown');
    mouse(5);
    expect(up()).toBe(5);
    mouseLeaves();
    expect([up(), told()]).toEqual([17, ['17', '29', 'Day 17 in euros']]);
    mouse(5);
    input().blur();
    mouseLeaves();
    expect(up()).toBeNull();
  });

  it('gives back nothing that Escape has put to rest', () => {
    input().focus();
    key('PageDown');
    mouse(5);
    key('Escape');
    expect(up()).toBeNull();
    mouse(6);
    mouseLeaves();
    expect(up()).toBeNull();
  });

  it('is answered by Escape wherever the focus is, and its next move reads again', () => {
    for (const id of [null, 'before', 'inside']) {
      if (id === null) (document.activeElement as HTMLElement | null)?.blur();
      else part(id).focus();
      mouse(5);
      show.mockClear();
      for (const held of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) key('Escape', { [held]: true });
      key('ArrowLeft');
      expect([up(), show.mock.calls], `${id}`).toEqual([5, []]);
      outside.mockClear();
      const { defaultPrevented } = key('Escape');
      expect([up(), show.mock.calls, defaultPrevented], `${id}`).toEqual([null, [[null]], false]);
      // At rest there is nothing to tell.
      key('Escape');
      expect(show.mock.calls, `${id}`).toEqual([[null]]);
      // The key is not the chart's there, so what lies around both hears it each time.
      expect(outside, `${id}`).toHaveBeenCalledTimes(id === 'inside' ? 2 : 0);
      mouse(6);
      expect(up(), `${id}`).toBe(6);
    }
  });

  it('is answered by an Escape that another part of the page keeps for itself', () => {
    const kept = vi.fn((event: Event) => event.stopPropagation());
    part('after').addEventListener('keydown', kept);
    mouse(5);
    part('after').focus();
    key('Escape');
    expect([up(), kept.mock.calls.length]).toEqual([null, 1]);
  });

  it('is followed by a key from where it reads, and that is the point of the keys then', () => {
    input().focus();
    key('Home');
    mouse(5);
    key('ArrowRight');
    expect(up()).toBe(6);
    mouse(7);
    mouseLeaves();
    expect(up()).toBe(6);
  });
});

describe('a finger', () => {
  it('reads after the wait, follows, and what it chose stays until a press elsewhere', () => {
    pointer('pointerdown', 5, 'touch');
    vi.advanceTimersByTime(129);
    expect(up()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(up()).toBe(5);
    pointer('pointermove', 6, 'touch');
    pointer('pointerup', 6, 'touch');
    pointer('pointerleave', 6, 'touch');
    expect(up()).toBe(6);
    pointer('pointerdown', 0, 'touch', { to: 'inside' });
    pointer('pointerup', 0, 'touch', { to: 'inside' });
    expect(up()).toBe(6);
    pointer('pointerdown', 0, 'touch', { to: 'after' });
    expect(up()).toBe(6);
    pointer('pointerup', 0, 'touch', { to: 'after' });
    expect(up()).toBeNull();
  });

  it('that begins outside and scrolls the page leaves what is read, and a press there puts it to rest', () => {
    tap(5);
    pointer('pointerdown', 0, 'touch', { to: 'after' });
    pointer('pointercancel', 0, 'touch', { to: 'after' });
    expect(up()).toBe(5);
    pressElsewhere();
    expect(up()).toBeNull();
    tap(5);
    // The page's own, as where another sample is chosen.
    document.dispatchEvent(new Event('pointerdown'));
    expect(up()).toBeNull();
  });

  it('that scrolls past reads nothing', () => {
    pointer('pointerdown', 5, 'touch');
    pointer('pointercancel', 5, 'touch');
    vi.advanceTimersByTime(1000);
    expect(show).not.toHaveBeenCalled();
  });

  it('gives back what was read before it when the page scrolls after all: a tap, or a key', () => {
    const scroll = () => {
      pointer('pointerdown', 20, 'touch');
      vi.advanceTimersByTime(130);
      expect(up()).toBe(20);
      pointer('pointercancel', 20, 'touch');
    };
    scroll();
    expect(up()).toBeNull();
    tap(5);
    scroll();
    expect(up()).toBe(5);
    input().focus();
    key('ArrowRight');
    scroll();
    expect(up()).toBe(6);
  });
});

it('answers to each way in after each other, on two neighbours', () => {
  const ways = {
    mouse,
    tap,
    key: (index: number) => {
      input().focus();
      key(index === 5 ? 'ArrowLeft' : 'ArrowRight');
    },
    reader: setByReader,
  };
  for (const [first, readFirst] of Object.entries(ways))
    for (const [second, readSecond] of Object.entries(ways)) {
      input().focus();
      setByReader(6);
      readFirst(5);
      expect(up(), first).toBe(5);
      readSecond(6);
      expect([up(), told()], `${first}, then ${second}`).toEqual([6, ['6', '29', 'Day 6 in euros']]);
      // So that the next round's mouse comes from elsewhere.
      mouseLeaves();
      pressElsewhere();
    }
});

describe('a redraw', () => {
  it('keeps the point, and draws the hand and says the words anew', () => {
    mouse(5);
    show.mockClear();
    group().innerHTML = '<rect /><circle />';
    currency = 'words only';
    count = 8;
    chart.refresh();
    expect([up(), told()]).toEqual([5, ['5', '7', 'Day 5 in words only']]);
    expect(show).not.toHaveBeenCalled();
  });

  it('rests on the new last point when the point is gone', () => {
    mouse(5);
    count = 5;
    chart.refresh();
    expect([up(), away(), told()]).toEqual([null, [], ['4', '4', 'Day 4 in euros']]);
    expect(show).toHaveBeenLastCalledWith(null);
  });

  it('keeps the day and not its place, and tells the caller where it stands now', () => {
    chart.destroy();
    // By week, until today is worth more than the old highest day, which then is no point any more.
    start(214);
    mouse(154);
    [count, gone] = [213, 120];
    show.mockClear();
    chart.refresh();
    expect([up(), told()[0]]).toEqual([153, '153']);
    expect(show.mock.calls).toEqual([[153]]);
  });

  it('rests when the day that is read is gone', () => {
    input().focus();
    key('End');
    mouse(5);
    [count, gone] = [29, 5];
    chart.refresh();
    expect([up(), away(), told()[0]]).toEqual([null, [], '28']);
    expect(show).toHaveBeenLastCalledWith(null);
    mouse(8);
    mouseLeaves();
    expect(up()).toBeNull();
  });

  it('keeps the day of the keys as well', () => {
    input().focus();
    key('PageDown');
    mouse(20);
    [count, gone] = [29, 10];
    chart.refresh();
    expect(up()).toBe(19);
    mouseLeaves();
    expect(up()).toBe(16);
  });

  it('rests for good when it begins on another day: that is another range', () => {
    input().focus();
    key('PageDown');
    first = 3;
    show.mockClear();
    chart.refresh();
    expect([up(), told()]).toEqual([null, ['29', '29', 'Day 29 in euros']]);
    expect(show.mock.calls).toEqual([[null]]);
    mouse(5);
    mouseLeaves();
    expect(up()).toBeNull();
  });

  it('rests on the new last point when there are more', () => {
    count = 400;
    chart.refresh();
    expect(told()).toEqual(['399', '399', 'Day 399 in euros']);
  });

  it('forgets the point of the keys when that one is gone', () => {
    input().focus();
    key('PageDown');
    mouse(5);
    count = 10;
    chart.refresh();
    expect(up()).toBe(5);
    mouseLeaves();
    expect(up()).toBeNull();
  });
});

describe('the input', () => {
  it('is on the page only while a script reads the picture', () => {
    expect(input().hidden).toBe(false);
    chart.destroy();
    expect(input().hidden).toBe(true);
  });

  it('is no stop for Tab in a chart without a point, and is one again with the first', () => {
    chart.destroy();
    start(0);
    expect(input().hidden).toBe(true);
    count = 2;
    chart.refresh();
    expect(input().hidden).toBe(false);
    count = 0;
    chart.refresh();
    expect(input().hidden).toBe(true);
  });
});

describe('a chart', () => {
  it('without a point reads nothing and says nothing', () => {
    chart.destroy();
    vi.clearAllMocks();
    start(0);
    input().focus();
    for (const name of ['ArrowLeft', 'End', 'Escape']) key(name);
    mouse(0);
    tap(0);
    setByReader(0);
    chart.refresh();
    expect([up(), told()]).toEqual([null, ['0', '0', null]]);
    for (const heard of [show, say, hand]) expect(heard).not.toHaveBeenCalled();
  });

  it('that has lost its points no longer says the last one', () => {
    count = 0;
    chart.refresh();
    expect(told()).toEqual(['0', '0', null]);
  });

  it('with a single point reads that one', () => {
    chart.destroy();
    start(1);
    expect(told()).toEqual(['0', '0', 'Day 0 in euros']);
    mouse(4);
    expect(up()).toBe(0);
    mouseLeaves();
    input().focus();
    key('ArrowLeft');
    expect(up()).toBe(0);
    key('Escape');
    expect(up()).toBeNull();
  });
});

describe('a page that puts the point to rest', () => {
  it('is told so once, and nothing at rest or after the end', () => {
    chart.rest();
    expect(show).not.toHaveBeenCalled();
    input().focus();
    key('PageDown');
    mouse(5);
    show.mockClear();
    chart.rest();
    chart.rest();
    expect([up(), told(), show.mock.calls]).toEqual([null, ['29', '29', 'Day 29 in euros'], [[null]]]);
    // The point of the keys is over as well.
    mouseLeaves();
    expect(up()).toBeNull();
    mouse(5);
    chart.destroy();
    show.mockClear();
    chart.rest();
    expect(show).not.toHaveBeenCalled();
  });
});

describe('the end', () => {
  it('puts the point to rest and says so, once', () => {
    mouse(3);
    show.mockClear();
    chart.destroy();
    expect([up(), away(), told()]).toEqual([null, [], ['29', '29', 'Day 29 in euros']]);
    expect(input().hidden).toBe(true);
    chart.destroy();
    expect(show.mock.calls).toEqual([[null]]);
  });

  it('says nothing at rest', () => {
    chart.destroy();
    expect(show).not.toHaveBeenCalled();
  });

  describe('that comes while the page is asked for something', () => {
    const ends = () => {
      chart.destroy();
      return '';
    };

    it('leaves the day that was being read unsaid', () => {
      say.mockImplementationOnce(ends);
      mouse(3);
      expect(show).not.toHaveBeenCalled();
      expect([up(), input().hidden]).toEqual([null, true]);
    });

    it('puts the day before it to rest, and that is the last the page hears', () => {
      mouse(3);
      // The second is asked for by the end itself.
      say.mockImplementationOnce(ends).mockImplementationOnce(ends);
      mouse(4);
      expect(show.mock.calls).toEqual([[3], [null]]);
      expect([up(), input().hidden]).toEqual([null, true]);
    });

    it.each([
      ['a day', day],
      ['its words', say],
    ])('does so in a redraw without the day that is read, asked for %s', (_, asked) => {
      mouse(5);
      gone = 5;
      count = 29;
      asked.mockImplementationOnce(ends);
      chart.refresh();
      expect(show.mock.calls).toEqual([[5], [null]]);
      expect([up(), input().hidden]).toEqual([null, true]);
    });
  });
});

it('leaves no listener and no timer behind', () => {
  input().focus();
  key('Home');
  // jsdom sets one of its own for a focus.
  vi.runAllTimers();
  pointer('pointerdown', 5, 'touch');
  expect(vi.getTimerCount()).toBe(1);
  chart.destroy();
  expect(vi.getTimerCount()).toBe(0);
  show.mockClear();
  mouse(5);
  mouseLeaves();
  tap(5);
  pointer('pointercancel', 5, 'touch');
  expect(key('End').defaultPrevented).toBe(false);
  setByReader(9);
  pointer('pointerdown', 0, 'touch', { to: 'after' });
  pointer('pointerup', 0, 'touch', { to: 'after' });
  pressElsewhere();
  part('after').focus();
  key('Escape');
  expect(show).not.toHaveBeenCalled();
  expect(up()).toBeNull();
});

it('loads no package with it, and nothing of the strip', () => {
  const files = ['read-worth'];
  for (const file of files) {
    const text = readFileSync(join(import.meta.dirname, `${file}.ts`), 'utf8');
    // A type is gone before a page loads anything.
    for (const [, path = ''] of text.matchAll(/^(?:import|export) (?!type )[^;]*?'([^']+)';/gm)) {
      expect(path).toMatch(/^\.\//);
      if (!files.includes(path.slice(2))) files.push(path.slice(2));
    }
  }
  expect(files.sort()).toEqual([
    'chart-geometry',
    'draw-svg',
    'read-finger',
    'read-mouse',
    'read-outside',
    'read-worth',
    'worth-layout',
  ]);
});
