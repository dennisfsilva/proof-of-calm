// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readMouse } from './read-mouse';

const [enter, read, leave] = [vi.fn(), vi.fn(), vi.fn()];
let end: AbortController;

const pointer = (type: string, clientX: number, clientY = 0, pointerType = 'mouse') =>
  document.body.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerType }));

beforeEach(() => {
  vi.clearAllMocks();
  end = new AbortController();
  readMouse(document.body, { enter, read, leave }, end.signal);
});
afterEach(() => end.abort());

it('reads nothing where the mouse came in or was heard last, and reads the next place to either side', () => {
  pointer('pointerenter', 50, 20);
  // WebKit sends one at the same place each time the page scrolls under a mouse that lies still.
  pointer('pointermove', 50, 20);
  pointer('pointermove', 50, 20);
  expect([enter.mock.calls, read.mock.calls]).toEqual([[[50]], []]);
  pointer('pointermove', 51, 20);
  pointer('pointermove', 51, 20);
  pointer('pointermove', 51, 21);
  expect(read.mock.calls).toEqual([[51], [51]]);
});

it('reads nothing after it lay still while the page moved a picture away from under it and back', () => {
  pointer('pointermove', 50);
  read.mockClear();
  for (const type of ['pointerleave', 'pointerenter', 'pointermove']) pointer(type, 50);
  expect([leave.mock.calls.length, enter.mock.calls, read.mock.calls]).toEqual([1, [[50]], []]);
});

it('says as it leaves whether what stands there is its own', () => {
  const leaves = (...before: (readonly [type: string, kind?: string])[]) => {
    leave.mockClear();
    before.forEach(([type, kind], index) => {
      pointer(type, 60 + index, 0, kind);
    });
    pointer('pointerleave', 70);
    return leave.mock.calls;
  };
  expect(leaves(['pointerenter'])).toEqual([[false]]);
  expect(leaves(['pointerenter'], ['pointermove'])).toEqual([[true]]);
  expect(leaves(['pointerenter'], ['pointerdown'])).toEqual([[true]]);
  expect(leaves(['pointerenter']), 'after one that read').toEqual([[false]]);
  expect(leaves(['pointermove'], ['pointerdown', 'touch'])).toEqual([[false]]);
  expect(leaves(['pointermove'], ['pointerdown', 'pen'], ['pointermove'])).toEqual([[true]]);
});

it('reads at every press, where it lies still too', () => {
  pointer('pointerenter', 50);
  pointer('pointerdown', 50);
  pointer('pointermove', 50);
  pointer('pointerdown', 50);
  expect(read.mock.calls).toEqual([[50], [50]]);
});

it('hears no finger, no pen, and nothing once it has ended', () => {
  for (const type of ['pointerenter', 'pointerdown', 'pointermove', 'pointerleave'])
    for (const kind of ['touch', 'pen']) pointer(type, 50, 0, kind);
  end.abort();
  pointer('pointermove', 60);
  for (const heard of [enter, read, leave]) expect(heard).not.toHaveBeenCalled();
});
