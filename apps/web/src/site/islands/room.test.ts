// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { holdRoom } from './room';

// The room a changing text holds, so nothing under it moves. jsdom lays nothing out: the place here is as tall as its
// text's lines at its width, and never less than the least height it was given, as in a browser.
const LINE = 20;
let letter = 10;
let width = 200;
let fontsReady: () => void;

const textOf = (length: number) => 'x'.repeat(length);

function place(length: number): HTMLElement {
  const element = document.createElement('p');
  element.textContent = textOf(length);
  element.getBoundingClientRect = () => {
    const lines = Math.ceil(((element.textContent?.length ?? 0) * letter) / width);
    const height = Math.max(lines * LINE, Number(element.style.minHeight.replace('px', '')));
    return { width, height } as DOMRect;
  };
  return element;
}

function resizeTo(next: number) {
  width = next;
  window.dispatchEvent(new Event('resize'));
}

beforeEach(() => {
  letter = 10;
  width = 200;
  const ready = new Promise<void>((resolve) => {
    fontsReady = resolve;
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });
});

describe('the room of a text that changes', () => {
  it('is the tallest the text has been at this width, its first height among them', () => {
    const text = place(60);
    const hold = holdRoom(text);
    expect(text.style.minHeight).toBe('60px');
    text.textContent = textOf(20);
    hold();
    expect(text.style.minHeight).toBe('60px');
    text.textContent = textOf(100);
    hold();
    expect(text.style.minHeight).toBe('100px');
    text.textContent = textOf(1);
    hold();
    expect(text.style.minHeight).toBe('100px');
  });

  it('starts over when the width changes, and only then', () => {
    const text = place(60);
    const hold = holdRoom(text);
    text.textContent = textOf(20);
    hold();
    resizeTo(200);
    expect(text.style.minHeight, 'the window grew taller').toBe('60px');
    resizeTo(400);
    expect(text.style.minHeight, 'the window grew wider').toBe('20px');
    width = 100;
    hold();
    expect(text.style.minHeight, 'the place is narrower and the window did not say so').toBe('40px');
  });

  it('starts nothing over for fonts that were there before it', async () => {
    Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
    const text = place(60);
    const hold = holdRoom(text);
    text.textContent = textOf(20);
    hold();
    await document.fonts.ready;
    await Promise.resolve();
    expect(text.style.minHeight).toBe('60px');
  });

  it('keeps the room of a text that is gone when the fonts arrive after the change', async () => {
    const text = place(60);
    const hold = holdRoom(text);
    text.textContent = textOf(20);
    hold();
    fontsReady();
    await document.fonts.ready;
    await Promise.resolve();
    expect(text.style.minHeight).toBe('60px');
  });

  it('starts over once the fonts are ready, where the text has not changed yet', async () => {
    const text = place(60);
    holdRoom(text);
    letter = 6;
    fontsReady();
    await document.fonts.ready;
    await Promise.resolve();
    expect(text.style.minHeight).toBe('40px');
  });
});
