// @vitest-environment jsdom
import { ageText } from '@proofofcalm/app/lib/worth';
import { type Age, addDays, ageOn, type CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { AgeWords } from '../landing/age-words';
import { pageToday, readAgeWords, startAges } from './landing-today';

// The landing page's ages in the browser: the page's day, the app's words read from the page, and each marked age
// counted again (docs/UX.md §3).

const LANGUAGES = ['en', 'pt-PT'] as const;
const day = (date: string) => date as CalendarDate;

const words = (language: PageLanguage) => renderToStaticMarkup(createElement(AgeWords, { language }));
const since = (date: string, text: string) => `<b>This one is <span data-since="${date}">${text}</span> old.</b>`;
const buildDate = (content: string) => {
  document.head.innerHTML = `<meta name="build-date" content="${content}">`;
};
const marked = () => [...document.querySelectorAll('[data-since]')].map((each) => each.textContent);

beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});
afterEach(() => vi.useRealTimers());

describe('the words of an age, read from the page', () => {
  for (const language of LANGUAGES)
    it(`says every age of up to 18 years as the app does, in ${language}`, () => {
      document.body.innerHTML = words(language);
      const say = readAgeWords(document);
      const worth = appTranslator('worth', language);
      const wrong: string[] = [];
      for (let years = 0; years <= 18; years += 1)
        for (let months = 0; months <= 11; months += 1)
          for (let days = 0; days <= 30; days += 1) {
            const age: Age = { years, months, days, sinceYear: 0, total: 0 };
            if (say(age) !== ageText(worth, age)) wrong.push(`${say(age)}, for ${ageText(worth, age)}`);
          }
      expect(wrong).toEqual([]);
    });

  it('are on the page for the script alone: a template shows nothing', () => {
    for (const language of LANGUAGES)
      expect(words(language)).toMatch(
        /^<template data-age-words="">(<span data-form="\w+">[^<]+<\/span>)+<\/template>$/,
      );
  });
});

describe('the page’s day', () => {
  const visit = (instant: string) => vi.useFakeTimers({ now: new Date(instant), toFake: ['Date'] });

  it('is the visitor’s when the page was built before it', () => {
    buildDate('2026-10-20');
    visit('2027-03-05T12:00:00Z');
    expect(pageToday()).toBe('2027-03-05');
  });

  it('is the build’s when the visitor’s clock stands before it', () => {
    buildDate('2026-10-20');
    visit('2019-03-05T12:00:00Z');
    expect(pageToday()).toBe('2026-10-20');
  });

  it('is the visitor’s on a page that names no day, or none that can be read', () => {
    visit('2027-03-05T12:00:00Z');
    expect(pageToday()).toBe('2027-03-05');
    buildDate('9999-99-99');
    expect(pageToday()).toBe('2027-03-05');
  });
});

describe('the ages on the page', () => {
  it('are counted again to the day given, each from its own purchase, and nothing around them changes', () => {
    document.body.innerHTML = since('2020-03-13', '6 years, 7 months') + since('2025-12-15', '10 months') + words('en');
    startAges(day('2027-10-20'), readAgeWords(document));
    expect(marked()).toEqual(['7 years, 7 months', '1 year, 10 months']);
    expect(document.querySelector('b')?.textContent).toBe('This one is 7 years, 7 months old.');
  });

  it('say today, and then days, for a purchase of the page’s day', () => {
    document.body.innerHTML = since('2027-10-20', '') + words('pt-PT');
    startAges(day('2027-10-20'), readAgeWords(document));
    expect(marked()).toEqual(['hoje']);
    startAges(addDays(day('2027-10-20'), 1), readAgeWords(document));
    expect(marked()).toEqual(['1 dia']);
  });

  it('are not written again when they are right already', () => {
    const today = day('2026-10-20');
    const right = ageText(appTranslator('worth', 'en'), ageOn(day('2020-03-13'), today));
    document.body.innerHTML = since('2020-03-13', right) + since('2025-12-15', 'old') + words('en');
    const [first, second] = [...document.querySelectorAll('[data-since]')].map((each) => each.firstChild);
    startAges(today, readAgeWords(document));
    const after = [...document.querySelectorAll('[data-since]')].map((each) => each.firstChild);
    expect(after[0]).toBe(first);
    expect(after[1]).not.toBe(second);
  });

  it('stay as the build wrote them on a page without the words, or with one of them missing', () => {
    const age = since('2020-03-13', '6 years, 7 months');
    for (const markup of [age, age + words('en').replace('data-form="m2"', '')]) {
      document.body.innerHTML = markup;
      expect(() => startAges(day('2030-01-01'), readAgeWords(document)), markup).toThrow(/age/);
      expect(marked()).toEqual(['6 years, 7 months']);
    }
  });

  it('leave alone a mark that holds no date', () => {
    document.body.innerHTML = since('2020-13-13', 'as it was') + since('2025-12-15', '') + words('en');
    startAges(day('2026-12-15'), readAgeWords(document));
    expect(marked()).toEqual(['as it was', '1 year']);
  });
});
