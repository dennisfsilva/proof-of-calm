import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PAGES, type PageLanguage, type PageName } from '../../lib/site/pages';
import { GuidePage, guideDescription } from './guide';
import { type Guides, readGuides } from './guides';
import type { SitePage } from './render';

// The guide's page and its text (docs/UX.md §12), on an invented one: a village that lends rowing boats. Its rules, its
// addresses and its passages mean nothing. `~` stands for a no-break space.

/** Whether the landing page is the front page of its language (lib/site/pages.ts): off today, and turned on by a case. */
const front = vi.hoisted(() => ({ isLanding: false }));
vi.mock('../../lib/site/pages', async (original) => ({
  ...(await original<typeof import('../../lib/site/pages')>()),
  get FRONT_IS_LANDING() {
    return front.isLanding;
  },
}));

const FILES = {
  en: 'packages/content/guides/portugal.en.md',
  'pt-PT': 'packages/content/guides/portugal.pt-PT.md',
} as const;
const FRONT = `---
country: PT
lastReviewed: 2026-03-02
nextReviewDue: 2026-09-01
reviewedBy: agent-draft
---
`;
const SOURCES = { en: '/en/what-to-keep', 'pt-PT': '/pt/o-que-guardar-para-o-irs' } as const;
const NBSP = String.fromCharCode(0xa0);
const joined = (text: string) => text.replaceAll('~', NBSP);

const TEXT = {
  en: joined(`${FRONT}
# Borrowing a rowing boat

A boat goes back by dusk. The [boat rules](https://example.test/rules) say so.
<!-- T1.q1 -->

We read the rules on {date:lastReviewed}.
<!-- our own words -->

Go to [the days](#g-days), or to [the oars](#g-oars).
<!-- our own words -->

This tells of a made-up village.
<!-- our own words -->

## How the days count <!-- #g-days -->

> «O barco volta ao cais 2~horas antes da noite.»
<!-- T1.q1 -->

**Open** in the rules: whether noon is a morning.
<!-- K.q1 -->

### The oars <!-- #g-oars, index -->

**Open**: who dries the oars.
<!-- K.q2 -->

### The rope <!-- #g-rope -->

The [front page](/en#h-rope) shows a rope.
<!-- our own words -->

The rope stays on the boat.
<!-- T1.q2 -->

## Two boats <!-- #g-two -->

| Boat | Lent | Late? |
| --- | --- | --- |
| Red | in May, by [rule~2](https://example.test/2) | no |
| Blue | | yes |
<!-- our own example -->

## What is open <!-- #g-open -->

Two things are open.
<!-- K.q1 -->

## Sources <!-- #g-sources -->

[The boat rules](https://example.test/rules)

[The notice at the pier](https://example.test/notice)

Read on {date:lastReviewed} with [the list](${SOURCES.en}) at hand.

---

Mind [the list](${SOURCES.en}) and the tide.
<!-- our own words -->
`),
  'pt-PT': joined(`${FRONT}
# Pedir um barco a remos

O barco volta antes da noite.
<!-- T1.q1 -->

Lemos as regras a {date:lastReviewed}.
<!-- our own words -->

Segue para [os dias](#g-days).
<!-- our own words -->

Isto fala de uma aldeia inventada.
<!-- our own words -->

## Como se contam os dias <!-- #g-days -->

> «O barco volta ao cais 2~horas antes da noite.»
<!-- T1.q1 -->

**Em aberto**: quem seca os remos.
<!-- K.q2 -->

## O que está em aberto <!-- #g-open -->

Uma coisa está em aberto.
<!-- K.q1 -->

## Fontes <!-- #g-sources -->

[As regras dos barcos](https://example.test/rules)

---

Atenção à maré.
<!-- our own words -->
`),
} as const;

const invented = readGuides({ [FILES.en]: TEXT.en, [FILES['pt-PT']]: TEXT['pt-PT'] }) as Required<Guides>;
const render = (language: PageLanguage, guide = invented[language]) => {
  const html = renderToStaticMarkup(createElement(GuidePage, { guide, language }));
  return html.slice(html.indexOf('<main'), html.indexOf('</main>'));
};
/** The English guide with one of its lines written otherwise. */
const changed = (from: string, to: string) =>
  (
    readGuides({
      [FILES.en]: TEXT.en.replaceAll(from, joined(to)),
      [FILES['pt-PT']]: TEXT['pt-PT'],
    }) as Required<Guides>
  ).en;
const text = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, '')
    .replaceAll(NBSP, ' ')
    .replaceAll('&quot;', '"');
const section = (html: string, id: string) =>
  new RegExp(`<section aria-labelledby="${id}".*?</section>`).exec(html)?.[0] ?? '';

const WAS = new Map(PAGES.map((page) => [page.name, page.built]));
const build = (name: PageName, built: readonly PageLanguage[]) => {
  (PAGES.find((page) => page.name === name) as { built: readonly PageLanguage[] }).built = built;
};
afterEach(() => {
  front.isLanding = false;
  for (const [name, built] of WAS) build(name, built);
});

describe('the page of the guide', () => {
  const page = render('en');

  it('gives the answer, the day of the check, the ways on, the list, what is general, the sections and the end', () => {
    const places = [
      '<h1',
      'A boat goes back by dusk.',
      'We read the rules on',
      'Go to <a href="#g-days"',
      'On this page',
      'This tells of a made-up village.',
      '<section aria-labelledby="g-days"',
      '<section aria-labelledby="g-two"',
      '<section aria-labelledby="g-open"',
      '<section aria-labelledby="g-sources"',
      'Mind <a',
    ].map((mark) => page.indexOf(mark));
    expect(places).not.toContain(-1);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    expect(page.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]).toBe('Borrowing a rowing boat');
  });

  it('writes the day its text was last reviewed, wherever the text asks for it', () => {
    expect(text(page)).toContain('We read the rules on 2 March 2026.');
    expect(text(page)).toContain('Read on 2 March 2026 with');
    expect(text(render('pt-PT'))).toContain('Lemos as regras a 2 de março de 2026.');
    const later = readGuides({
      [FILES.en]: TEXT.en.replace('2026-03-02', '2026-04-05'),
      [FILES['pt-PT']]: TEXT['pt-PT'],
    }).en;
    expect(text(render('en', later))).toContain('We read the rules on 5 April 2026.');
  });

  it('lists its sections and the marked headings under them, and no other', () => {
    const lists = [...page.matchAll(/<nav aria-label(?:ledby)?="[^"]*"[^>]*>(.*?)<\/nav>/g)];
    expect(lists).toHaveLength(2);
    for (const [, list = ''] of lists) {
      const targets = [...list.matchAll(/href="([^"]*)"/g)].map(([, href]) => href);
      expect(targets).toEqual(['#g-days', '#g-oars', '#g-two', '#g-open', '#g-sources']);
      for (const target of targets) expect(page).toContain(` id="${target?.slice(1)}"`);
    }
    expect(page).toMatch(/<h3 id="g-rope"/);
  });

  it('marks what is open, the first time as the way to its section and then in bold alone', () => {
    const marks = [...page.matchAll(/<b class="font-semibold">(.*?)<\/b>/g)].map(([, inner]) => inner);
    expect(marks).toEqual(['<a href="#g-open">Open</a>', 'Open']);
    expect(text(page)).toContain('Open in the rules: whether noon is a morning.');
  });

  it.each(['en', 'pt-PT'] as const)('quotes the law in Portuguese, on the page in %s as well', (language) => {
    const quotes = [...render(language).matchAll(/<blockquote([^>]*)>(.*?)<\/blockquote>/g)];
    expect(quotes).toHaveLength(1);
    expect(quotes[0]?.[1]).toContain('lang="pt-PT"');
    expect(text(quotes[0]?.[2] ?? '')).toBe('«O barco volta ao cais 2 horas antes da noite.»');
  });

  it('keeps a link and the sign after it on one line: its words, and those joined to it, are one run of text', () => {
    // A browser may break the line at the edge of a box, so words kept together by one would leave the sign alone.
    expect(joined(page)).toContain(joined('>rule~2</a>'));
    const links = changed('The rope stays on the boat.', 'See box~([2~b](https://example.test/2)/c~3), by~dusk.');
    expect(section(render('en', links), 'g-days')).toMatch(
      new RegExp(joined('>See box~\\(<a [^>]*>2~b</a>/c~3\\), <span class="inline-block[^"]*">by dusk.</span></p>')),
    );
  });

  it('draws a table under the name of its section, with a link in a paragraph and nothing in an empty cell', () => {
    const table = /<table.*?<\/table>/.exec(section(page, 'g-two'))?.[0] ?? '';
    expect(text(/<caption[^>]*>(.*?)<\/caption>/.exec(table)?.[1] ?? '')).toBe('Two boats');
    expect(table).toMatch(/<p[^>]*>in May, by <a href="https:\/\/example.test\/2"/);
    expect(table).toMatch(/<td[^>]*><\/td>/);
  });

  it('makes a list of the sources that are one link each, and keeps the sentences as they are', () => {
    const sources = section(page, 'g-sources');
    expect(sources.match(/<ul/g)).toHaveLength(1);
    expect(sources.match(/<li/g)).toHaveLength(2);
    expect([...sources.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, inner = '']) => text(inner))).toEqual([
      'Read on 2 March 2026 with the list at hand.',
    ]);
    // Small and quiet, with discs, and each still a row to press. What follows the list belongs to it; before it, not.
    expect(sources).toMatch(/<ul class="[^"]*list-disc[^"]*text-ink-2 text-small [^"]*"><li class="[^"]*min-h-target/);
    expect(sources).toMatch(/<p class="[^"]*text-ink-2 text-small [^"]*">Read on/);
    const sentence = changed(
      '[The boat rules](https://example.test/rules)\n',
      'Two papers.\n\n[The rules](https://example.test/r)\n',
    );
    expect(section(render('en', sentence), 'g-sources')).toContain('<p>Two papers.</p><ul');
  });

  it('opens another site beside the page, and its own pages in place', () => {
    const links = [...page.matchAll(/<a\b([^>]*)>/g)].map(([, attributes = '']) => attributes);
    const away = links.filter((link) => link.includes('href="https:'));
    expect(away).toHaveLength(4);
    for (const link of away) expect(link).toContain('target="_blank" rel="noopener noreferrer"');
    for (const link of links.filter((each) => !each.includes('href="https:')))
      expect(link).not.toMatch(/ (target|rel)=/);
  });

  it('does without a paragraph that leads to a page which is not built, and has it from the day it is', () => {
    build('landing', []);
    expect(text(render('en'))).not.toContain('shows a rope');
    expect(text(render('en'))).toContain('The rope stays on the boat.');
    build('landing', ['en']);
    front.isLanding = true;
    expect(render('en')).toContain('<a href="/en#h-rope">front page</a>');
  });

  it('calls the landing page the front page only from the day it is', () => {
    build('landing', ['en']);
    expect(text(render('en'))).not.toContain('shows a rope');
    front.isLanding = true;
    expect(text(render('en'))).toContain('shows a rope');
  });

  it('stops at an address that is no page of the site, and at a table that leads to a page which is not built', () => {
    expect(() => render('en', changed('/en#h-rope', '/en/ropes'))).toThrow('/en/ropes');
    build('pricing', []);
    expect(() => render('en', changed('https://example.test/2', '/en/pricing'))).toThrow(/table on line \d+/);
  });

  it.each([
    ['answer', 'The [boat rules](https://example.test/rules) say so.'],
    ['day of the check', 'We read the rules on {date:lastReviewed}.'],
    ['ways on', 'Go to [the days](#g-days), or to [the oars](#g-oars).'],
    ['general paragraph', 'This tells of a made-up village.'],
    ['end', `Mind [the list](${SOURCES.en}) and the tide.`],
  ])('stops where its %s leads to a page which is not built, since the page has no other', (_, line) => {
    build('pricing', []);
    const guide = changed(line, 'It leads to [the price](/en/pricing).');
    expect(() => render('en', guide)).toThrow(/paragraph on line \d+ links a page that is not built/);
  });

  it('stops at an open question when no heading has the address its first mark leads to', () => {
    expect(() => render('en', changed('#g-open', '#g-other'))).toThrow('no section #g-open');
    const settled = changed('**Open** in the rules', 'Clear in the rules');
    expect(render('en', settled)).toContain('<a href="#g-open">Open</a>');
  });

  it('asks about shares and ETFs last on the Portuguese page, and not on the English one', () => {
    const portuguese = render('pt-PT');
    expect(portuguese.indexOf('aria-labelledby="shares"')).toBeGreaterThan(portuguese.indexOf('Atenção à maré.'));
    expect(portuguese).toMatch(/<\/section><\/div>$/);
    expect(page).not.toMatch(/shares|ETF/);
  });

  it('shows nothing that is for the one who writes it: no comment, no passage and no mark of a date', () => {
    for (const language of ['en', 'pt-PT'] as const) {
      expect(render(language)).not.toMatch(/<!--|\{|T1|K\.q|our own/);
      expect(render(language)).not.toMatch(/<script| style="/);
    }
  });

  it('is described in search by its lead, as plain words', () => {
    expect(guideDescription(invented.en, 'en')).toBe('A boat goes back by dusk. The boat rules say so.');
    const dated = changed('A boat goes back by dusk.', 'By {date:lastReviewed} a boat was back by dusk.');
    expect(text(guideDescription(dated, 'en'))).toBe('By 2 March 2026 a boat was back by dusk. The boat rules say so.');
  });
});

describe('the texts of the guide', () => {
  it('are both there or neither: one language alone stops the build', () => {
    expect(readGuides({})).toEqual({});
    expect(() => readGuides({ [FILES.en]: TEXT.en })).toThrow('written in en alone');
    expect(() => readGuides({ [FILES['pt-PT']]: TEXT['pt-PT'] })).toThrow('written in pt-PT alone');
  });

  it('name the file and the line of a mistake', () => {
    const wrong = TEXT.en.replace('## Two boats <!-- #g-two -->', '## Two boats');
    expect(() => readGuides({ [FILES.en]: wrong, [FILES['pt-PT']]: TEXT['pt-PT'] })).toThrow(
      /portugal\.en\.md: guide-form: line \d+: write a heading/,
    );
  });
});

describe('the guide in the build', () => {
  it('has its title, its lead and its text once the table has it built, and stops the build without a text', async () => {
    vi.resetModules();
    const table = await import('../../lib/site/pages');
    const row = table.PAGES.find(({ name }) => name === 'guide') as { built: readonly PageLanguage[] };
    row.built = ['en', 'pt-PT'];
    const { loadSiteData, renderSitePage, sitePages } = await import('./render');
    const day = '2026-12-31' as CalendarDate;
    expect((await loadSiteData(day)).guides).toEqual({});
    const files = { [FILES.en]: TEXT.en, [FILES['pt-PT']]: TEXT['pt-PT'] };
    const data = await loadSiteData(day, undefined, undefined, files);
    const assets = { planner: [], site: [] };
    expect(sitePages(data)).toEqual(expect.arrayContaining(['en/crypto-tax-portugal', 'pt/irs-cripto']));
    const html = renderSitePage('en/crypto-tax-portugal' as string as SitePage, assets, data);
    expect(html).toContain('<title>Borrowing a rowing boat · Proof of Calm</title>');
    expect(html).toContain('<meta name="description" content="A boat goes back by dusk. The boat rules say so."');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(html).not.toContain('<script');
    for (const [name, language] of [
      ['en/crypto-tax-portugal', 'en'],
      ['pt/irs-cripto', 'pt-PT'],
    ] as const) {
      expect(() => renderSitePage(name as string as SitePage, assets, { ...data, guides: {} })).toThrow(
        `has no text in ${language}`,
      );
    }
  });
});
