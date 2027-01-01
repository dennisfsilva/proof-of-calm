// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { AgeWords } from '../landing/age-words';

// The landing page's entry (docs/UX.md §3): what it starts, and when.

afterEach(() => vi.useRealTimers());

it('starts each part in a task of its own, all of them on the page’s one day', async () => {
  vi.useFakeTimers({ now: new Date('2027-10-20T12:00:00Z') });
  document.body.innerHTML = `<span data-since="2025-10-20">1 year</span>${renderToStaticMarkup(createElement(AgeWords, { language: 'en' }))}`;
  const age = () => document.querySelector('[data-since]')?.textContent;
  await import('./landing');
  expect(age(), 'nothing runs with the entry itself').toBe('1 year');
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  vi.runAllTimers();
  expect(age()).toBe('2 years');
});
