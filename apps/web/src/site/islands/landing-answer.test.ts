// @vitest-environment jsdom
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { AgeWords } from '../landing/age-words';
import { Answer } from '../landing/answer';
import { showAnswer, startAnswer } from './landing-answer';
import { readAgeWords } from './landing-today';

// The answer to one date in the browser (docs/UX.md §3). What the server renders for a day is what the script has to
// make of the page of any other day; the shade of the field and its ruler are drawn by the build alone.

const day = (date: string) => date as CalendarDate;
const markup = (language: PageLanguage, date: string, today: string) =>
  renderToStaticMarkup(createElement(Answer, { language, date: day(date), today: day(today) }));

/** The page of a day, and the function that says an age in its words. */
function open(language: PageLanguage, date: string, today: string) {
  document.body.innerHTML = markup(language, date, today) + renderToStaticMarkup(createElement(AgeWords, { language }));
  return readAgeWords(document);
}
/** The lines of the answer with all their markup, without the ruler under them. */
const lines = (root: ParentNode) => root.querySelector('[data-bought] > :first-child');
const rendered = (...page: Parameters<typeof markup>) => {
  const other = document.createElement('div');
  other.innerHTML = markup(...page);
  return lines(other);
};
const seen = () =>
  [...(lines(document)?.querySelectorAll('p') ?? [])].map((line) => {
    const copy = line.cloneNode(true) as HTMLElement;
    for (const hidden of copy.querySelectorAll('[hidden]')) hidden.remove();
    return copy.textContent?.trim();
  });

/** The field of the page. jsdom lays nothing out: here two lines are 6 px taller than one. */
function laidOut(): HTMLElement {
  const field = document.querySelector<HTMLElement>('[data-bought]');
  if (field === null) throw new Error('no answer');
  field.getBoundingClientRect = () => {
    const words = field.querySelector('[data-answer="second"][hidden]') ? 300 : 306;
    return { width: 390, height: Math.max(words, Number(field.style.minHeight.replace('px', ''))) } as DOMRect;
  };
  return field;
}

beforeEach(() => {
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve() },
  });
});

describe('the answer, counted to the reader’s day', () => {
  for (const [what, built, read, en, pt] of [
    ['from two lines to one', '2027-01-02', '2027-01-03', '3 years', '3 anos'],
    ['from one line to two', '2027-01-03', '2027-02-03', '3 years, 1 month', '3 anos e 1 mês'],
    ['with the same two lines', '2026-10-20', '2026-12-31', '2 years, 11 months', '2 anos e 11 meses'],
  ] as const)
    for (const [language, age] of [
      ['en', en],
      ['pt-PT', pt],
    ] as const)
      it(`is what the server renders for that day, ${what}, in ${language}`, () => {
        const say = open(language, '2024-01-03', built);
        startAnswer(day(read), say);
        expect(seen()[1]).toBe(age);
        expect(lines(document)?.outerHTML).toBe(rendered(language, '2024-01-03', read)?.outerHTML);
      });

  it('leaves the shade and the ruler as the build drew them, so the two are of one day', () => {
    const say = open('en', '2024-01-03', '2027-01-02');
    const field = () => document.querySelector('[data-bought]')?.className;
    const ruler = () => document.querySelector('[data-slot="age-ruler"]')?.outerHTML;
    const before = [field(), ruler()];
    startAnswer(day('2027-01-03'), say);
    expect([field(), ruler()]).toEqual(before);
  });

  it('writes nothing where it is right already, and holds no room then', () => {
    const say = open('en', '2024-01-03', '2027-01-03');
    const before = lines(document)?.querySelector('[data-answer="first"]')?.firstChild;
    startAnswer(day('2027-01-04'), say);
    expect(lines(document)?.querySelector('[data-answer="first"]')?.firstChild).toBe(before);
    expect(document.querySelector('[data-bought]')?.getAttribute('style')).toBeNull();
  });

  it('holds the room of the field from its first change on, as tall as the taller shape', async () => {
    for (const [built, read, tallest] of [
      ['2027-01-02', '2027-01-03', '306px'],
      ['2027-01-03', '2027-02-03', '306px'],
      ['2027-01-03', '2028-01-03', '300px'],
    ] as const) {
      const say = open('en', '2024-01-03', built);
      const field = laidOut();
      startAnswer(day(read), say);
      expect(field.style.minHeight, `built on ${built}`).toBe(tallest);
      await document.fonts.ready;
      await Promise.resolve();
      expect(field.style.minHeight, `built on ${built}, a moment later`).toBe(tallest);
    }
  });

  it('is right at once while the fonts load, if they ever do, and keeps the taller shape’s room after them', async () => {
    let arrive = () => {};
    const ready = new Promise<void>((resolve) => {
      arrive = resolve;
    });
    Object.defineProperty(document, 'fonts', { value: { ready } });
    const say = open('en', '2024-01-03', '2027-01-02');
    const field = laidOut();
    startAnswer(day('2027-01-03'), say);
    expect(seen()[1]).toBe('3 years');
    expect(field.style.minHeight).toBe('306px');
    arrive();
    await new Promise((later) => setTimeout(later));
    expect(field.style.minHeight, 'the fonts are there').toBe('306px');
  });

  it('answers for another day and goes back', () => {
    for (const [language, first, longAgo] of [
      [
        'en',
        ['Held for', '3 years', 'Bought 3 January 2024'],
        ['Held for', '11 years, 1 month', 'Bought 30 November 2015'],
      ],
      [
        'pt-PT',
        ['Contigo há', '3 anos', 'Compra de 3 de janeiro de 2024'],
        ['Contigo há', '11 anos e 1 mês', 'Compra de 30 de novembro de 2015'],
      ],
    ] as const) {
      const say = open(language, '2024-01-03', '2027-01-03');
      const now = day('2027-01-03');
      for (const [date, said] of [
        ['2015-11-30', longAgo],
        ['2024-01-03', first],
      ] as const) {
        showAnswer(day(date), now, say);
        expect(seen()).toEqual(said);
        expect(lines(document)?.outerHTML).toBe(rendered(language, date, now)?.outerHTML);
      }
    }
  });

  it('stays whole on a page that lacks one of its places', () => {
    const say = open('en', '2024-01-03', '2027-01-02');
    document.querySelector('[data-answer="foot"]')?.removeAttribute('data-answer');
    const before = document.body.innerHTML;
    expect(() => startAnswer(day('2027-01-03'), say)).toThrow(/foot/);
    expect(document.body.innerHTML).toBe(before);
  });
});
