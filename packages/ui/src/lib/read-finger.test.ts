// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readFinger } from './read-finger';

const read = vi.fn();
const back = vi.fn();
let end: AbortController;

const pointer = (type: string, x: number, pointerType = 'touch') =>
  document.body.dispatchEvent(new PointerEvent(type, { clientX: x, pointerType }));
/** What was read since the last look: a place, and whether the finger had lifted there. */
const heard = () => read.mock.calls.splice(0);

beforeEach(() => {
  vi.useFakeTimers();
  end = new AbortController();
  readFinger(document.body, { read, back }, end.signal);
});

afterEach(() => {
  end.abort();
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('reads nothing for 130 ms, then where the finger is by now, then wherever it goes', () => {
  pointer('pointerdown', 50);
  pointer('pointermove', 53);
  vi.advanceTimersByTime(129);
  expect(heard()).toEqual([]);
  vi.advanceTimersByTime(1);
  expect(heard()).toEqual([[53, false]]);
  pointer('pointermove', 54);
  expect(heard()).toEqual([[54, false]]);
});

it('reads before that once the finger is more than 6 px to a side, and then on its way back too', () => {
  for (const [near, far] of [
    [56, 57],
    [44, 43],
  ] as const) {
    pointer('pointerdown', 50);
    pointer('pointermove', near);
    expect(heard()).toEqual([]);
    pointer('pointermove', far);
    pointer('pointermove', 50);
    expect(heard()).toEqual([
      [far, false],
      [50, false],
    ]);
  }
});

it('reads a tap where it lifts, and nothing after it', () => {
  pointer('pointerdown', 50);
  pointer('pointerup', 51);
  expect(heard()).toEqual([[51, true]]);
  pointer('pointermove', 90);
  pointer('pointerup', 90);
  vi.advanceTimersByTime(1000);
  expect(heard()).toEqual([]);
  expect(back).not.toHaveBeenCalled();
});

it('reads nothing of a finger that scrolls the page, not even later', () => {
  pointer('pointerdown', 50);
  pointer('pointercancel', 50);
  expect(back).toHaveBeenCalledTimes(1);
  pointer('pointermove', 90);
  vi.advanceTimersByTime(1000);
  expect(heard()).toEqual([]);
});

it('begins anew with a second finger, and ends with the first that lifts', () => {
  pointer('pointerdown', 50);
  vi.advanceTimersByTime(100);
  pointer('pointerdown', 200);
  vi.advanceTimersByTime(129);
  expect(heard()).toEqual([]);
  vi.advanceTimersByTime(1);
  expect(heard()).toEqual([[200, false]]);
  pointer('pointerup', 200);
  pointer('pointermove', 90);
  expect(heard()).toEqual([[200, true]]);
});

it('takes a pen for a finger, and leaves a mouse to its caller', () => {
  pointer('pointerdown', 50, 'mouse');
  pointer('pointermove', 90, 'mouse');
  pointer('pointerup', 90, 'mouse');
  vi.advanceTimersByTime(1000);
  expect(heard()).toEqual([]);
  pointer('pointerdown', 50, 'pen');
  vi.advanceTimersByTime(130);
  expect(heard()).toEqual([[50, false]]);
});

it('hears nothing once it has ended, in the middle of a wait too', () => {
  pointer('pointerdown', 50);
  end.abort();
  expect(vi.getTimerCount()).toBe(0);
  pointer('pointermove', 90);
  pointer('pointerup', 90);
  pointer('pointercancel', 90);
  expect(heard()).toEqual([]);
  expect(back).not.toHaveBeenCalled();
});
