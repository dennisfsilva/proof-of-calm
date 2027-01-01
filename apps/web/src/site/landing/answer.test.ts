import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { Answer } from './answer';

// How old one purchase is, on a field in the shade of its age (docs/UX.md §3).

const TODAY = '2026-10-20' as CalendarDate;
/** The markup without the places of the answer that have nothing to say at this age. */
const shown = (html: string) => html.replace(/<span\b[^>]* hidden="">[^<]*<\/span>/g, '');
const answer = (date: string, language: PageLanguage = 'en') =>
  shown(renderToStaticMarkup(createElement(Answer, { language, date: date as CalendarDate, today: TODAY })));

const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/[\s\u{a0}]+/gu, ' ')
    .trim();
const said = (html: string) => [...html.matchAll(/<p\b[^>]*>(.*?)<\/p>/gs)].map(([, inner = '']) => words(inner));
/** The age as the eye has it, without what only a screen reader hears. */
const seen = (html: string) => {
  const [, line = ''] = [...html.matchAll(/<p\b[^>]*>(.*?)<\/p>/gs)].map(([, inner = '']) => inner);
  return [...line.matchAll(/<span class="(?!sr-only)[^"]*"[^>]*>([^<]*)</g)].map(([, inner = '']) => words(inner));
};

describe('the answer to a date', () => {
  it.each([
    ['a day', '2026-10-19', '1 day', '1 dia', 'age-0', 0],
    ['thirty days', '2026-09-21', '29 days', '29 dias', 'age-0', 0],
    ['a month', '2026-09-20', '1 month', '1 mês', 'age-0', 0],
    ['the day before a year', '2025-10-21', '11 months', '11 meses', 'age-0', 0],
    ['a year', '2025-10-20', '1 year', '1 ano', 'age-1', 1],
    ['a year and a month', '2025-09-20', '1 year, 1 month', '1 ano e 1 mês', 'age-1', 1],
    ['the example', '2024-01-03', '2 years, 9 months', '2 anos e 9 meses', 'age-2', 2],
    ['eleven years', '2015-10-20', '11 years', '11 anos', 'age-11', 11],
    ['past the last shade', '2012-12-20', '13 years, 10 months', '13 anos e 10 meses', 'age-11', 13],
  ])('after %s', (_, date, en, pt, shade, notches) => {
    for (const [language, age] of [
      ['en', en],
      ['pt-PT', pt],
    ] as const) {
      const html = answer(date, language);
      expect(said(html)[1]).toBe(age);
      // Large and small, a line each, and between them nothing that is seen.
      expect(seen(html)).toEqual(age.split(/, | e /));
      expect(html).toContain(`bg-${shade} text-on-${shade} `);
      expect(html.match(/<rect[^>]*width="3"/g) ?? []).toHaveLength(notches);
    }
  });

  it('says how long it has been held, in words of one form with every other purchase', () => {
    expect(said(answer('2024-01-03'))).toEqual(['Held for', '2 years, 9 months', 'Bought 3 January 2024']);
    expect(said(answer('2024-01-03', 'pt-PT'))).toEqual([
      'Contigo há',
      '2 anos e 9 meses',
      'Compra de 3 de janeiro de 2024',
    ]);
  });

  it('says of a purchase of today that it was bought today, and then the day', () => {
    expect(said(answer('2026-10-20'))).toEqual(['Bought', 'today', '20 October 2026']);
    expect(said(answer('2026-10-20', 'pt-PT'))).toEqual(['Compra de', 'hoje', '20 de outubro de 2026']);
  });

  it('sizes the large line by its letters, so that the longest takes no more of the field than the others', () => {
    const size = (date: string) => /text-\[length:min\(var\(--type-age\),([\d.]+)cqi\)\]/.exec(answer(date))?.[1];
    const sizes = ['2026-10-19', '2025-10-20', '2024-01-03', '2015-10-20', '2025-10-21'].map(size).map(Number);
    expect(sizes).toEqual([31.2, 26, 22.2, 19.5, 17.3]);
  });

  it('has nothing that the policy of the page drops', () => {
    expect(answer('2012-12-20')).not.toMatch(/\sstyle=|<script/);
  });
});
