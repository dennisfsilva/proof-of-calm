// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readOutside } from './read-outside';

const rest = vi.fn();
let end: AbortController;

const pointer = (type: string, to: string, pointerType: string, pointerId = 1) =>
  document
    .getElementById(to)
    ?.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType, pointerId }));

beforeEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '<div id="picture"><b id="inside"></b></div><p id="outside"></p>';
  end = new AbortController();
  readOutside(document.getElementById('picture') as HTMLElement, rest, end.signal);
});
afterEach(() => end.abort());

it('rests at once at a press of a mouse outside, and at the page’s own event, which has no pointer', () => {
  pointer('pointerdown', 'outside', 'mouse');
  expect(rest).toHaveBeenCalledTimes(1);
  pointer('pointerup', 'outside', 'mouse');
  expect(rest).toHaveBeenCalledTimes(1);
  document.dispatchEvent(new Event('pointerdown'));
  expect(rest).toHaveBeenCalledTimes(2);
});

for (const kind of ['touch', 'pen']) {
  it(`rests once a ${kind} that came down outside lifts, and not where the page scrolled with it`, () => {
    pointer('pointerdown', 'outside', kind);
    pointer('pointercancel', 'outside', kind);
    pointer('pointerdown', 'outside', kind);
    expect(rest).not.toHaveBeenCalled();
    pointer('pointerup', 'outside', kind);
    expect(rest).toHaveBeenCalledTimes(1);
  });

  it(`hears no ${kind} that came down inside, whatever scrolled before it and wherever it lifts`, () => {
    pointer('pointerdown', 'outside', kind);
    pointer('pointercancel', 'outside', kind);
    // A pen may keep its number.
    pointer('pointerdown', 'inside', kind);
    pointer('pointerup', 'outside', kind);
    expect(rest).not.toHaveBeenCalled();
  });
}

it('hears no other finger than the one that came down outside last', () => {
  pointer('pointerdown', 'outside', 'touch', 1);
  pointer('pointerup', 'inside', 'touch', 2);
  expect(rest).not.toHaveBeenCalled();
  // One that reads meanwhile is not put to rest by it.
  pointer('pointerdown', 'inside', 'touch', 3);
  pointer('pointerup', 'outside', 'touch', 1);
  expect(rest).not.toHaveBeenCalled();
});

it('hears nothing once it has ended', () => {
  pointer('pointerdown', 'outside', 'touch');
  end.abort();
  pointer('pointerup', 'outside', 'touch');
  pointer('pointerdown', 'outside', 'mouse');
  expect(rest).not.toHaveBeenCalled();
});
