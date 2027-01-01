// @vitest-environment jsdom
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { AgeWords } from '../landing/age-words';
import { Answer } from '../landing/answer';

// The landing page's entry (docs/UX.md §3): what it starts, and when.

afterEach(() => vi.useRealTimers());

it('starts each part in a task of its own, all of them on the page’s one day', async () => {
  vi.useFakeTimers({ now: new Date('2027-10-20T12:00:00Z') });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { status: 'loaded', ready: Promise.resolve() },
  });
  const [date, built] = ['2025-10-20' as CalendarDate, '2026-10-20' as CalendarDate];
  document.body.innerHTML = `<span data-since="${date}">1 year</span>${renderToStaticMarkup([
    createElement(Answer, { key: 'answer', language: 'en', date, today: built }),
    createElement(AgeWords, { key: 'words', language: 'en' }),
  ])}`;
  const ages = () =>
    ['[data-since]', '[data-answer="first"]'].map((place) => document.querySelector(place)?.textContent);
  await import('./landing');
  expect(ages(), 'nothing runs with the entry itself').toEqual(['1 year', '1 year']);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  vi.runAllTimers();
  expect(ages()).toEqual(['2 years', '2 years']);
});
