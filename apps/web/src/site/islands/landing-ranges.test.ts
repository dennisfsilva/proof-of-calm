// @vitest-environment jsdom
import { Choice } from '@proofofcalm/ui/components/choice';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { startRanges } from './landing-ranges';

// The row under a sample's chart (docs/UX.md §3), which behaves as `Choice` does with React (choice.stories.tsx). What a
// press does to the chart: e2e/landing-charts.spec.ts.

const LABELS = ['All', '5Y', '3Y', '1Y'];
const chosen = vi.fn<(place: number) => void>();
const row = () => document.querySelector<HTMLElement>('#row') ?? document.body;
const buttons = () => [...document.querySelectorAll('button')];
const button = (label: string) =>
  buttons().find((one) => one.textContent === label) ?? document.createElement('button');
const named = (found: (one: HTMLButtonElement) => boolean) =>
  buttons()
    .filter(found)
    .map((one) => one.textContent);
/** What tells everybody which is chosen, and what draws it. */
const pressed = () => [
  named((one) => one.getAttribute('aria-pressed') === 'true'),
  named((one) => one.hasAttribute('data-pressed')),
];
const stops = () => named((one) => one.tabIndex === 0);
/** Whether the page keeps what the key would have done. */
const key = (name: string, held: KeyboardEventInit = {}) =>
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...held }),
  );

beforeEach(() => {
  chosen.mockClear();
  const choice = createElement(Choice, {
    'aria-label': 'How far back',
    options: LABELS.map((label) => ({ value: label, label })),
  });
  document.body.innerHTML = `<div id="row">${renderToStaticMarkup(choice)}</div>`;
  startRanges(row(), chosen);
});

describe('the ranges of a chart', () => {
  it('are ready with the whole record chosen, and one Tab stop', () => {
    expect(row().dataset.ready).toBe('');
    expect(pressed()).toEqual([['All'], ['All']]);
    expect(stops()).toEqual(['All']);
    expect(chosen).not.toHaveBeenCalled();
  });

  it('are chosen by a press, one at a time, which is the next Tab stop too', () => {
    // No focus comes with it, as in Safari.
    button('3Y').click();
    expect(pressed()).toEqual([['3Y'], ['3Y']]);
    expect(stops()).toEqual(['3Y']);
    button('All').click();
    expect(pressed()).toEqual([['All'], ['All']]);
    expect(chosen.mock.calls).toEqual([[2], [0]]);
  });

  it('keep the pressed one when it is pressed again, and the chart hears nothing', () => {
    button('1Y').click();
    button('1Y').click();
    expect(pressed()).toEqual([['1Y'], ['1Y']]);
    expect(chosen.mock.calls).toEqual([[3]]);
  });

  it('let the arrows move the focus round the row, and choose nothing', () => {
    button('All').focus();
    const walked = ['ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'End', 'Home'].map((name) => {
      const kept = key(name);
      return [name, kept, document.activeElement?.textContent, stops()];
    });
    expect(walked).toEqual([
      ['ArrowRight', false, '5Y', ['5Y']],
      ['ArrowLeft', false, 'All', ['All']],
      ['ArrowLeft', false, '1Y', ['1Y']],
      ['ArrowRight', false, 'All', ['All']],
      ['End', false, '1Y', ['1Y']],
      ['Home', false, 'All', ['All']],
    ]);
    expect(pressed()).toEqual([['All'], ['All']]);
    expect(chosen).not.toHaveBeenCalled();
  });

  it('leave every other key to the browser, and those held with another', () => {
    button('5Y').focus();
    for (const name of ['ArrowUp', 'ArrowDown', 'Tab', 'a', 'Enter', ' ']) expect(key(name), name).toBe(true);
    for (const held of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])
      expect(key('ArrowLeft', { [held]: true })).toBe(true);
    expect(document.activeElement?.textContent).toBe('5Y');
  });
});
