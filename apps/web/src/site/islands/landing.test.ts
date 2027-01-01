// @vitest-environment jsdom
import { loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { DatasetSchema } from '@proofofcalm/data';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { sampleCloses } from '../../../scripts/sample-closes';
import { AgeWords } from '../landing/age-words';
import { DateSection } from '../landing/date';
import { Sample } from '../landing/sample';
import { inWords } from './landing-answer';

// The landing page's entry (docs/UX.md §3): what it starts and when, and what it does on another day.

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, 'fonts');
  // The entry starts the page as it loads.
  vi.resetModules();
});

it('starts each part in a task of its own on the page’s one day, and moves them all to a new day at once', async () => {
  const profile = await loadProfile('PT');
  if (profile === null) throw new Error('no profile');
  vi.useFakeTimers({ now: new Date('2027-10-20T12:00:00Z') });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { status: 'loaded', ready: Promise.resolve() },
  });
  const [date, today] = ['2025-10-20' as CalendarDate, '2026-10-20' as CalendarDate];
  const data = { portugal: { en: profile, 'pt-PT': profile }, today };
  document.body.innerHTML = `<i data-page-day>20 October 2026</i><span data-since="${date}">1 year</span>${renderToStaticMarkup(
    [
      createElement(DateSection, { key: 'date', language: 'en', data }),
      createElement(AgeWords, { key: 'words', language: 'en' }),
    ],
  )}`;
  const field = document.querySelector<HTMLInputElement>('#tried');
  const none = document.querySelector('#tried-none');
  if (!field || !none) throw new Error('no field');
  const seen = () => [
    ...['[data-since]', '[data-answer="first"]', '[data-answer="second"]'].map(
      (place) => document.querySelector(place)?.textContent,
    ),
    field.max,
  ];
  const onPaper = () => document.querySelector('[data-page-day]')?.textContent;
  await import('./landing');
  expect(seen(), 'nothing runs with the entry itself').toEqual(['1 year', '5 years', '5 months', '2026-10-20']);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  expect(onPaper()).toBe('20 October 2026');
  vi.runAllTimers();
  expect(seen()).toEqual(['2 years', '6 years', '5 months', '2027-10-20']);

  expect(onPaper()).toBe('20 October 2027');
  const comeBackOn = (day: string, target: EventTarget, event: string) => {
    vi.setSystemTime(new Date(`${day}T12:00:00Z`));
    target.dispatchEvent(new Event(event));
  };
  comeBackOn('2027-11-20', document, 'visibilitychange');
  expect(seen(), 'seen again').toEqual(['2 years, 1 month', '6 years', '6 months', '2027-11-20']);
  // The example is whole years old on this day, so the second line has nothing to say.
  comeBackOn('2028-05-05', window, 'pageshow');
  expect(seen(), 'back from the browser’s memory').toEqual(['2 years, 6 months', '7 years', '', '2028-05-05']);
  comeBackOn('2027-12-01', document, 'visibilitychange');
  expect(seen(), 'a clock put back').toEqual(['2 years, 6 months', '7 years', '', '2028-05-05']);

  field.value = '2028-05-06';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  expect(none.textContent).toBe('That day has not come yet.');
  comeBackOn('2028-05-06', document, 'visibilitychange');
  expect([none.textContent, ...seen()], 'the day has come').toEqual([
    '',
    '2 years, 6 months',
    'today',
    '',
    '2028-05-06',
  ]);
  field.value = '2028-05-07';
  comeBackOn('2028-05-07', field, 'input');
  expect([none.textContent, ...seen()], 'given past midnight on a page in view').toEqual([
    '',
    '2 years, 6 months',
    'today',
    '',
    '2028-05-07',
  ]);

  // The day on paper has gone along. A print brings no new one: the strips are being drawn for the sheet then, and the
  // ages on it are still counted to the day before.
  const last = field.max as CalendarDate;
  comeBackOn('2028-10-19', window, 'beforeprint');
  expect([onPaper(), field.max], 'printed past midnight on a page in view').toEqual([inWords(last), last]);

  // A part that fails on the new day is reported and stops no other.
  const failed = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener('error', failed);
  document.querySelector('[data-answer="foot"]')?.remove();
  comeBackOn('2028-10-20', document, 'visibilitychange');
  window.removeEventListener('error', failed);
  expect(failed).toHaveBeenCalled();
  expect([seen()[0], field.max]).toEqual(['3 years', '2028-10-20']);
});

it('starts the charts and their ranges on a page that has lost its words for an age', async () => {
  const files = sampleCloses();
  const closes = { BTC: DatasetSchema.parse(files.BTC).days, ETH: DatasetSchema.parse(files.ETH).days };
  vi.useFakeTimers({ now: new Date('2027-10-20T12:00:00Z') });
  document.body.innerHTML = `<span data-since="2025-10-20">1 year</span>${renderToStaticMarkup(
    createElement(Sample, { name: 'threeYears', language: 'en', closes }),
  )}`;
  await import('./landing');
  const broken: unknown[] = [];
  for (let task = 0; task < 100 && vi.getTimerCount() > 0; task++)
    try {
      vi.advanceTimersToNextTimer();
    } catch (error) {
      broken.push(error);
    }
  expect(document.querySelector<HTMLElement>('[data-ranged]')?.dataset.ready, 'the ranges').toBe('');
  expect(document.querySelector('[data-slot="worth-chart"]')?.closest('[role="img"]'), 'the chart').toBeNull();
  // The ages say one at once, a sample's strip only when a stripe is read.
  expect(broken.map(String).filter((error) => error.includes('no words for an age'))).toHaveLength(1);
});
