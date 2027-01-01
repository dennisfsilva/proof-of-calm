import type { CountryProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { loadSiteData } from '../site-data';
import { RulePart, ruleOn } from './rule';

// What stands under the answer: nothing while Portugal's profile has no words for its rule, the day and the rule once it
// has them, and the day alone while their review is overdue. The words are those docs/LEGAL.md §4 approves. They stand
// here and in no message, since the page takes them from the profile.

const day = (date: string) => date as CalendarDate;
const TODAY = day('2026-12-31');
const CHECKED = day('2026-12-24');
const BOUGHT = day('2024-01-03');

const WORDS = {
  en: {
    sentence:
      'In Portugal, under some conditions, a gain on crypto held for 365 days or more is not taxed, and a loss on it cannot be deducted.',
    conditions: [
      'Under article 10(22) of the Portuguese IRS Code (formerly 10(19)), gains and losses on crypto held for 365 days or more are excluded from tax, provided both sides of the sale are tax residents of the EU, the EEA or a country with which Portugal has a tax treaty or an agreement to exchange tax information (no. 24).',
      'A sale that this rule leaves untaxed is still declared, in Anexo G1. Its instructions say “more than 365 days”; the Code says “365 or more”.',
    ],
  },
  'pt-PT': {
    sentence:
      'Em Portugal, com algumas condições, os ganhos com cripto guardada há 365 dias ou mais não pagam IRS, e as perdas também não se podem abater.',
    conditions: [
      'Nos termos do artigo 10.º, n.º 22, do Código do IRS (anterior n.º 19), os ganhos e as perdas com criptoativos detidos por 365 dias ou mais ficam excluídos de tributação, desde que as duas partes da venda sejam residentes fiscais na UE, no EEE ou num país com o qual Portugal tenha convenção fiscal ou acordo de troca de informações fiscais (n.º 24).',
      'Uma venda que esta regra deixa sem IRS também se declara, no Anexo G1. As instruções do anexo dizem «superior a 365 dias»; o Código diz «igual ou superior».',
    ],
  },
} satisfies Record<PageLanguage, { sentence: string; conditions: string[] }>;

const { portugal } = await loadSiteData(TODAY);
const profile = (language: PageLanguage, due = '2027-12-24'): CountryProfile => ({
  ...portugal[language],
  holdingRuleWords: { ...WORDS[language], checked: CHECKED },
  status: { ...portugal[language].status, nextReviewDue: due },
});

const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/[\s\u{a0}]+/gu, ' ')
    .replaceAll('\u{2011}', '-')
    .trim();
const part = (language: PageLanguage, from: CountryProfile, { date = BOUGHT, today = TODAY } = {}) =>
  renderToStaticMarkup(createElement(RulePart, { language, rule: ruleOn(from, today), date, today, profile: from }));
/** What is said, without the lines that wait `hidden` for another day. */
const said = (html: string) =>
  [...html.matchAll(/<p\b([^>]*)>(.*?)<\/p>/gs)].flatMap(([, its = '', inner = '']) =>
    its.includes(' hidden=""') ? [] : [words(inner)],
  );

describe('which rule stands under the date', () => {
  it('none while the profile has no words for it, as it has none now', () => {
    for (const language of ['en', 'pt-PT'] as const) {
      expect(ruleOn(portugal[language], TODAY)).toEqual({ kind: 'absent' });
      expect(part(language, portugal[language])).toBe('');
    }
  });

  it('the profile’s, with its conditions and the day they were checked, up to the day its review is due', () => {
    const shown = { kind: 'shown', ...WORDS.en, checked: CHECKED };
    expect(ruleOn(profile('en'), TODAY)).toEqual(shown);
    expect(ruleOn(profile('en', TODAY), TODAY)).toEqual(shown);
  });

  it('from the day after that none, and the day it was checked', () => {
    expect(ruleOn(profile('en', '2026-12-30'), TODAY)).toEqual({ kind: 'overdue', checked: CHECKED });
  });

  it('counts the days that the words name', () => {
    expect(portugal.en.holdingRule).toMatchObject({ kind: 'days', days: 365 });
  });
});

describe('the rule under the date', () => {
  it('says the day, the rule and, one tap away, why it is a day early, the conditions and when they were checked', () => {
    const en = part('en', profile('en'));
    expect(said(en)).toEqual([
      'Turned 365 days old on 2 January 2025.',
      WORDS.en.sentence,
      'A day before a full year: 2024 is a leap year.',
      ...WORDS.en.conditions,
      'Checked 24 December 2026.',
    ]);
    expect(words(/<summary\b.*<\/summary>/s.exec(en)?.[0] ?? '')).toBe('Conditions and source');
    const pt = part('pt-PT', profile('pt-PT'));
    expect(said(pt)).toEqual([
      'Fez 365 dias a 2 de janeiro de 2025.',
      WORDS['pt-PT'].sentence,
      'Um dia antes de fazer um ano: 2024 é bissexto.',
      ...WORDS['pt-PT'].conditions,
      'Verificado a 24 de dezembro de 2026.',
    ]);
    expect(words(/<summary\b.*<\/summary>/s.exec(pt)?.[0] ?? '')).toBe('Condições e fonte');
  });

  it('says the day has been from that day on, and is ahead before it; and no leap year where none is in between', () => {
    const on = (today: string) => said(part('en', profile('en'), { date: day('2025-12-31'), today: day(today) }));
    expect(on('2026-12-31')[0]).toBe('Turned 365 days old on 31 December 2026.');
    expect(on('2026-12-30')[0]).toBe('Turns 365 days old on 31 December 2026.');
    expect(on('2026-12-31').join(' ')).not.toContain('leap year');
    const pt = said(part('pt-PT', profile('pt-PT'), { date: day('2026-02-01') }));
    expect(pt[0]).toBe('Faz 365 dias a 1 de fevereiro de 2027.');
  });

  it('says the day and that the rule waits for its review, and nothing of the rule, while that is overdue', () => {
    expect(said(part('en', profile('en', '2026-12-30')))).toEqual([
      'Turned 365 days old on 2 January 2025.',
      'Portugal’s 365-day rule has not been checked since 24 December 2026, so it is not shown here.',
    ]);
    const pt = part('pt-PT', profile('pt-PT', '2026-12-30'));
    expect(said(pt)).toEqual([
      'Fez 365 dias a 2 de janeiro de 2025.',
      'A regra portuguesa dos 365 dias não é verificada desde 24 de dezembro de 2026, por isso não aparece aqui.',
    ]);
    expect(pt).not.toContain('<details');
  });

  it('takes the day from an override that holds for the purchase', () => {
    const changed: CountryProfile = {
      ...profile('en'),
      holdingRuleOverrides: [
        { acquiredFrom: '2023-01-01', rule: { kind: 'none' }, note: 'None.' },
      ] as unknown as CountryProfile['holdingRuleOverrides'],
    };
    expect(said(part('en', changed))[0]).toBe(WORDS.en.sentence);
  });
});
