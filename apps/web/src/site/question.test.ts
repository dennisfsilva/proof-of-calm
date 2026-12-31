import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { frontPage, PAGES, type PageLanguage, type PageName } from '../../lib/site/pages';
import { PrivacyPage } from './privacy';
import { SharesQuestion } from './question';
import { loadSiteData, renderSitePage } from './render';

// The question about shares and ETFs under the Portuguese What to keep, and its two answers (docs/PRODUCT.md §8). They
// say that an answer is counted and nothing else is known, so their words are held whole.

const KEEP = { en: 'en/what-to-keep', 'pt-PT': 'pt/o-que-guardar-para-o-irs' } as const;
const ANSWERS = [
  {
    name: 'pt/acoes-e-etfs/sim',
    label: 'Sim',
    lead: 'Contámos um sim, sem saber de quem é. Ajuda-nos a decidir.',
  },
  {
    name: 'pt/acoes-e-etfs/nao',
    label: 'Não',
    lead: 'Contámos um não, sem saber de quem é. Um não também conta.',
  },
] as const;

const data = await loadSiteData('2026-12-31' as CalendarDate);
const document = (name: (typeof ANSWERS)[number]['name'] | (typeof KEEP)[PageLanguage]) =>
  renderSitePage(name, { planner: [], site: [] }, data);
const main = (html: string) => /<main.*?<\/main>/s.exec(html)?.[0] ?? '';
const text = (markup: string) => markup.replace(/<[^>]+>/g, '');
const question = () => renderToStaticMarkup(createElement(SharesQuestion));

describe('the question about shares and ETFs', () => {
  it('asks once, says why and what is counted, and gives two links', () => {
    const asked = question();
    expect(/<h2[^>]*>(.*?)<\/h2>/.exec(asked)?.[1]).toBe('Também tens ações ou ETFs?');
    expect([...asked.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, words]) => words)).toEqual([
      'Perguntamos para decidir se o registo há de aceitar também ações e ETFs. Contamos o sim ou o não, sem saber de quem é.',
    ]);
    const links = [...asked.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)];
    expect(links.map(([, attributes = '', label]) => [/href="([^"]*)"/.exec(attributes)?.[1], label])).toEqual(
      ANSWERS.map(({ name, label }) => [`/${name}`, label]),
    );
    for (const [, attributes] of links) expect(attributes).toContain('rel="nofollow"');
    // Two links and nothing that could send or keep anything else.
    expect(asked).not.toMatch(/<(form|input|button|script|img)\b/);
  });

  it('is the last thing on the Portuguese What to keep, and is not on the English one', () => {
    expect(main(document(KEEP['pt-PT']))).toContain(`${question()}</div></main>`);
    expect(document(KEEP.en)).not.toMatch(/acoes-e-etfs|ETF/);
  });
});

describe.each(ANSWERS)('the answer at /$name', ({ name, lead }) => {
  const page = document(name);

  it('thanks, says that one was counted, and leads on to what the record is', () => {
    expect(page).toContain('<html lang="pt-PT"');
    expect(page).toContain('<title>Obrigado · Proof of Calm</title>');
    expect(page).toContain('<meta name="description" content="Contámos a resposta, sem saber de quem é."');
    const body = main(page);
    expect(/<h1[^>]*>(.*?)<\/h1>/.exec(body)?.[1]).toBe('Obrigado');
    expect([...body.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, words = '']) => text(words))).toEqual([lead]);
    const links = [...body.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(([, href, label]) => [
      href,
      label,
    ]);
    expect(links).toEqual([[frontPage('pt-PT'), 'Ver o que é o registo']]);
  });

  it('is out of search, names no page in another language, and runs and stores nothing', () => {
    expect(page).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(page).toContain(`<link rel="canonical" href="https://proofofcalm.com/${name}">`);
    expect(page).not.toMatch(/hreflang|English/i);
    expect(page).not.toMatch(/<(script|form|input|button)\b/);
  });
});

describe('while the answers are not built', () => {
  const WAS = new Map(PAGES.map((page) => [page.name, page.built]));
  const build = (name: PageName, built: readonly PageLanguage[]) => {
    const row = PAGES.find((page) => page.name === name) as { built: readonly PageLanguage[] };
    row.built = built;
  };
  afterEach(() => {
    for (const [name, built] of WAS) build(name, built);
  });

  it('nobody is asked, and the privacy notice speaks of no answer', () => {
    const privacy = () => renderToStaticMarkup(createElement(PrivacyPage));
    expect(question()).not.toBe('');
    expect(privacy()).toMatch(/ETFs/);
    for (const { name } of PAGES.filter((page) => page.name.startsWith('answer-'))) build(name, []);
    expect(question()).toBe('');
    expect(document(KEEP['pt-PT'])).not.toMatch(/acoes-e-etfs|ETF/);
    expect(privacy()).not.toMatch(/ETFs|acoes-e-etfs/);
    expect(privacy()).toContain(
      'The opening of a page on the list below, or a request for prices from the record page',
    );
  });
});
