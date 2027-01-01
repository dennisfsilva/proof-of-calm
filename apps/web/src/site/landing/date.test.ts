import type { CountryProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { loadSiteData } from '../site-data';
import { DateSection } from './date';

// "Try it with one date" while the field for the reader's own date has no script: the example that is drawn, and the line
// that says what it is. The answer's ages: answer.test.ts; the rule's three states: rule.test.ts.

const TODAY = '2026-12-31' as CalendarDate;
const site = await loadSiteData(TODAY);
const ruled = (due: string): typeof site => {
  const words = (profile: CountryProfile): CountryProfile => ({
    ...profile,
    holdingRuleWords: { sentence: 'The rule.', conditions: ['A condition.'], checked: '2026-12-24' },
    status: { ...profile.status, nextReviewDue: due },
  });
  return { ...site, portugal: { en: words(site.portugal.en), 'pt-PT': words(site.portugal['pt-PT']) } };
};

const section = (language: PageLanguage, data = site) =>
  renderToStaticMarkup(createElement(DateSection, { language, data }));
/** The markup without the places of the answer that have nothing to say at this age. */
const shown = (html: string) => html.replace(/<span\b[^>]* hidden="">[^<]*<\/span>/g, '');
const said = (html: string) =>
  [...shown(html).matchAll(/<(h2|p)\b[^>]*>(.*?)<\/\1>/gs)].map(([, , inner = '']) =>
    inner
      .replace(/<[^>]*>/g, '')
      .replace(/[\s\u{a0}]+/gu, ' ')
      .trim(),
  );

describe('the landing page, with one date', () => {
  it('answers for the example, and says that it is one and why there is no field', () => {
    expect(said(section('en'))).toEqual([
      'Try it with one date',
      'The day you bought is all it takes. This is how old that purchase is now.',
      'This is an example: a purchase of 3 January 2024. The field for your own date needs a script that is not running here.',
      'Held for',
      '2 years, 11 months',
      'Bought 3 January 2024',
    ]);
    expect(said(section('pt-PT'))).toEqual([
      'Experimenta com uma data',
      'Basta o dia em que compraste para saberes a idade dessa compra.',
      'Isto é um exemplo: uma compra de 3 de janeiro de 2024. O campo para a tua data precisa de um script que aqui não está a correr.',
      'Contigo há',
      '2 anos e 11 meses',
      'Compra de 3 de janeiro de 2024',
    ]);
  });

  it('counts to the day of the build', () => {
    expect(said(section('en', { ...site, today: '2027-01-03' as CalendarDate }))[4]).toBe('3 years');
  });

  it('says that the tax rule counts the days while it shows that rule, and at no other time', () => {
    const shown = ruled('2027-12-24');
    expect(said(section('en', shown))[1]).toBe(
      'The day you bought is all it takes. This is how old that purchase is now. In Portugal, the tax rule counts the days too.',
    );
    expect(said(section('pt-PT', shown))[1]).toBe(
      'Basta o dia em que compraste para saberes a idade dessa compra. Em Portugal, o IRS também conta os dias.',
    );
    expect(said(section('en', shown))).toContain('The rule.');
    const overdue = said(section('en', ruled('2026-12-30')));
    expect(overdue.join(' ')).not.toContain('the tax rule counts the days too');
    expect(overdue).toContain('Turned 365 days old on 2 January 2025.');
  });

  it('holds nothing for a script that does not run, but the places of the answer that another age fills', () => {
    for (const language of ['en', 'pt-PT'] as const) {
      const html = section(language, ruled('2027-12-24'));
      expect(html).not.toMatch(
        /<(?:form|input|label|button|template|script|noscript)\b|\s(?:style|data-entry|aria-live)=/,
      );
      for (const [tag] of html.matchAll(/<[^>]*\shidden=[^>]*>/g)) expect(tag).toContain(' data-answer="');
    }
  });
});
