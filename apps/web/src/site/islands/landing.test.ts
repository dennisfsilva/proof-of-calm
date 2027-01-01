// @vitest-environment jsdom
import { loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { AgeWords } from '../landing/age-words';
import { DateSection } from '../landing/date';

// The landing page's entry (docs/UX.md §3): what it starts, and when.

afterEach(() => vi.useRealTimers());

it('starts each part in a task of its own, all of them on the page’s one day', async () => {
  const profile = await loadProfile('PT');
  if (profile === null) throw new Error('no profile');
  vi.useFakeTimers({ now: new Date('2027-10-20T12:00:00Z') });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { status: 'loaded', ready: Promise.resolve() },
  });
  const [date, today] = ['2025-10-20' as CalendarDate, '2026-10-20' as CalendarDate];
  const data = { portugal: { en: profile, 'pt-PT': profile }, today };
  document.body.innerHTML = `<span data-since="${date}">1 year</span>${renderToStaticMarkup([
    createElement(DateSection, { key: 'date', language: 'en', data }),
    createElement(AgeWords, { key: 'words', language: 'en' }),
  ])}`;
  const seen = () => [
    ...['[data-since]', '[data-answer="first"]', '[data-answer="second"]'].map(
      (place) => document.querySelector(place)?.textContent,
    ),
    document.querySelector<HTMLInputElement>('#tried')?.max,
  ];
  await import('./landing');
  expect(seen(), 'nothing runs with the entry itself').toEqual(['1 year', '2 years', '9 months', '2026-10-20']);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  vi.runAllTimers();
  expect(seen()).toEqual(['2 years', '3 years', '9 months', '2027-10-20']);
});
