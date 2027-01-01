import type { CountryProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { loadSiteData } from '../site-data';
import { DateSection } from './date';

// "Try it with one date" before any script: the example that is drawn, the line that says what it is, and what waits for
// the script. The answer's ages: answer.test.ts; the rule's three states: rule.test.ts; the field at work:
// islands/landing-date.test.ts.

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
/** The markup without the places that have nothing to say of this date. */
const shown = (html: string) => html.replace(/<(span|p)\b[^>]* hidden="">.*?<\/\1>/gs, '');
const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/[\s\u{a0}]+/gu, ' ')
    .trim();
/** What is said before any script: an empty place for a later sentence says nothing. */
const said = (html: string) =>
  [...shown(html).matchAll(/<(h2|p)\b[^>]*>(.*?)<\/\1>/gs)].map(([, , inner = '']) => words(inner)).filter(Boolean);

describe('the landing page, with one date', () => {
  it('answers for the example, and says that it is one and why there is no field', () => {
    expect(said(section('en'))).toEqual([
      'Try it with one date',
      'The day you bought is all it takes to see how old that purchase is.',
      'This is an example: a purchase of 5 May 2021. To try a date of your own, this page needs JavaScript.',
      'Held for',
      '5 years, 7 months',
      'Bought 5 May 2021',
    ]);
    expect(said(section('pt-PT'))).toEqual([
      'Experimenta com uma data',
      'Basta o dia em que compraste para saberes a idade dessa compra.',
      'Isto é um exemplo: uma compra de 5 de maio de 2021. Para experimentares com a tua data, esta página precisa de JavaScript.',
      'Contigo há',
      '5 anos e 7 meses',
      'Compra de 5 de maio de 2021',
    ]);
  });

  it('counts to the day of the build', () => {
    expect(said(section('en', { ...site, today: '2027-05-05' as CalendarDate }))[4]).toBe('6 years');
  });

  it('says that the tax rule counts the days while it shows that rule, and at no other time', () => {
    const shown = ruled('2027-12-24');
    expect(said(section('en', shown))[1]).toBe(
      'The day you bought is all it takes to see how old that purchase is. In Portugal, the tax rule counts the days too.',
    );
    expect(said(section('pt-PT', shown))[1]).toBe(
      'Basta o dia em que compraste para saberes a idade dessa compra. Em Portugal, o IRS também conta os dias.',
    );
    expect(said(section('en', shown))).toContain('The rule.');
    const overdue = said(section('en', ruled('2026-12-30')));
    expect(overdue.join(' ')).not.toContain('the tax rule counts the days too');
    expect(overdue).toContain('Turned 365 days old on 5 May 2022.');
  });

  it('holds the field unseen until its script comes, with the example in it and its first and last day', () => {
    for (const [language, label] of [
      ['en', 'The day you bought'],
      ['pt-PT', 'O dia em que compraste'],
    ] as const) {
      const html = section(language, ruled('2027-12-24'));
      const box = html.match(/<div data-tried="" class="([^"]*)">/)?.[1]?.split(' ');
      expect(box).toEqual(
        expect.arrayContaining(['invisible', 'data-ready:visible', 'noscript:hidden', 'print:hidden']),
      );
      expect(words(html.match(/<label for="tried".*?<\/label>/s)?.[0] ?? '')).toBe(label);
      const input = html.match(/<input [^>]*>/)?.[0];
      for (const its of [
        'type="date"',
        'min="2009-01-03"',
        `max="${TODAY}"`,
        'value="2021-05-05"',
        'autoComplete="off"',
        'aria-describedby="tried-error"',
      ])
        expect(input).toContain(its);
      // A script alone writes the day over the browser's own, and why a date has no answer.
      expect(html).toMatch(/<span id="tried-words"[^>]*><\/span>/);
      expect(html).toMatch(/<p id="tried-none" role="alert"[^>]*><\/p>/);
      expect(html).not.toMatch(
        /<(?:form|button|script|noscript)\b|\s(?:style|data-entry|aria-live|data-ready|data-own)=/,
      );
      for (const [tag] of html.matchAll(/<[^>]*\shidden=[^>]*>/g)) expect(tag).toMatch(/ data-(?:answer|rule-\w+)="/);
    }
  });

  it('hides the answer and the rule behind a sentence on the screen alone, and the sentence on paper', () => {
    const html = section('en', ruled('2027-12-24'));
    const classesOf = (tag: RegExp) =>
      html
        .match(tag)?.[0]
        .match(/ class="([^"]*)"/)?.[1]
        ?.split(' ');
    const screen = 'not-print:data-unanswered:*:data-bought:hidden';
    expect(classesOf(/<div data-room=[^>]*>/)).toEqual(expect.arrayContaining(['peer/room', screen]));
    expect(classesOf(/<div data-rule="[^>]*>/)).toContain('not-print:peer-data-unanswered/room:invisible');
    expect(classesOf(/<p id="tried-none"[^>]*>/)).toEqual(expect.arrayContaining(['empty:hidden', 'print:hidden']));
  });

  it('has the sentence for each date that has no answer', () => {
    const sentences = (language: PageLanguage) =>
      [...section(language).matchAll(/<span data-none="(\w+)">(.*?)<\/span>/g)].map(([, kind, its]) => [kind, its]);
    expect(sentences('en')).toEqual([
      ['empty', 'Choose the day you bought.'],
      ['ahead', 'That day has not come yet.'],
      ['before', 'Bitcoin did not exist yet.'],
    ]);
    expect(sentences('pt-PT')).toEqual([
      ['empty', 'Escolhe o dia em que compraste.'],
      ['ahead', 'Esse dia ainda não chegou.'],
      ['before', 'A Bitcoin ainda não existia.'],
    ]);
  });
});
