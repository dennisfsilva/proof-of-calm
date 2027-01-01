// @vitest-environment jsdom
import { type CountryProfile, loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { Answer } from '../landing/answer';
import { RulePart, ruleOn } from '../landing/rule';
import { showRule } from './landing-rule';

// Portugal's rule in the browser (docs/UX.md §3): of the page of one day the script makes what the server renders for
// another. The words here are not the law's: those, and the rule's three states, are rule.test.ts's.

const day = (date: string) => date as CalendarDate;
const TODAY = day('2026-12-31');

async function profile(language: PageLanguage, change: Partial<CountryProfile> = {}): Promise<CountryProfile> {
  const own = await loadProfile('PT', language);
  if (own === null) throw new Error('no profile');
  const words = { sentence: 'The rule.', conditions: ['A condition.'], checked: '2026-12-24' };
  return { ...own, holdingRuleWords: words, status: { ...own.status, nextReviewDue: '2027-12-24' }, ...change };
}
const page = (language: PageLanguage, from: CountryProfile, date: string, today = TODAY) =>
  renderToStaticMarkup([
    createElement(Answer, { key: 'answer', language, date: day(date), today }),
    createElement(RulePart, {
      key: 'rule',
      language,
      rule: ruleOn(from, today),
      date: day(date),
      today,
      profile: from,
    }),
  ]);
/** The rule without the days of its hidden lines, which nobody reads, and without the room the script holds. */
function rule(html?: string) {
  const root = document.createElement('div');
  root.innerHTML = html ?? document.body.innerHTML;
  const part = root.querySelector('[data-rule]');
  for (const hidden of part?.querySelectorAll('[hidden]') ?? []) hidden.textContent = '';
  part?.querySelector('[data-rule-day]')?.removeAttribute('style');
  return part?.outerHTML;
}

beforeEach(() => {
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } });
});

describe('the rule, counted to another day', () => {
  for (const language of ['en', 'pt-PT'] as const) {
    it(`is what the server renders, past or ahead, with a leap year and without one, in ${language}`, async () => {
      const from = await profile(language);
      document.body.innerHTML = page(language, from, '2024-01-03');
      for (const date of ['2025-12-31', '2026-01-01', '2019-05-20', '2026-12-31', '2024-01-03', '2009-01-03']) {
        showRule(day(date), TODAY);
        expect(rule(), date).toBe(rule(page(language, from, date)));
      }
      expect(rule()).toContain(language === 'en' ? '3 January 2010.' : '3 de janeiro de 2010.');
    });
  }

  it('counts the day while the review of the words is overdue', async () => {
    const own = await profile('en');
    const overdue = { ...own, status: { ...own.status, nextReviewDue: '2026-12-30' } };
    document.body.innerHTML = page('en', overdue, '2024-01-03');
    showRule(day('2026-06-01'), TODAY);
    expect(rule()).toBe(rule(page('en', overdue, '2026-06-01')));
    expect(rule()).toContain('1 June 2027.');
  });

  it('follows a law that changes for later purchases, and goes back', async () => {
    const changed = await profile('en', {
      holdingRuleOverrides: [
        { acquiredFrom: '2025-01-01', rule: { kind: 'none' }, note: 'None.' },
      ] as unknown as CountryProfile['holdingRuleOverrides'],
    });
    document.body.innerHTML = page('en', changed, '2024-01-03');
    const seen = () => [...document.querySelectorAll<HTMLElement>('[data-rule-line]')].map(({ hidden }) => !hidden);
    showRule(day('2025-06-01'), TODAY);
    expect(seen()).toEqual([false, false]);
    showRule(day('2020-02-01'), TODAY);
    expect(rule()).toBe(rule(page('en', changed, '2020-02-01')));
    expect(seen()).toEqual([true, false]);
  });

  it('has nothing to do on a page without the rule', async () => {
    const without = await profile('en', { holdingRuleWords: undefined } as unknown as Partial<CountryProfile>);
    document.body.innerHTML = page('en', without, '2024-01-03');
    const before = document.body.innerHTML;
    showRule(day('2026-06-01'), TODAY);
    expect(document.body.innerHTML).toBe(before);
  });
});
