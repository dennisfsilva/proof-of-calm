import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { LegalSlug, PageLanguage } from '../../lib/site/pages';
import { SiteLanguageContext } from '../../lib/site-messages';
import { LegalFrame } from './legal-page';
import { LongText } from './long-text';

// The skeleton of the five legal pages (docs/LEGAL.md §5): the way between them, the version's line and the sections.

const SECTIONS = [
  { id: 'first', title: 'First heading', body: createElement('p', null, 'First text') },
  { id: 'second', title: 'Second heading', body: createElement('p', null, 'Second text') },
];
const main = (page: LegalSlug, language: PageLanguage, versionAt: 'top' | 'end' = 'top', index?: boolean) => {
  const frame = createElement(LegalFrame, { page, lead: 'The lead', sections: SECTIONS, versionAt, index });
  const html = renderToStaticMarkup(createElement(SiteLanguageContext, { value: language }, frame));
  return html.slice(html.indexOf('<main'), html.indexOf('</main>'));
};
const NAMES = {
  en: ['Terms', 'Privacy', 'Risk', 'Cookies', 'Contact'],
  'pt-PT': ['Termos', 'Privacidade', 'Risco', 'Cookies', 'Contacto'],
} as const;
const PATHS = {
  en: ['/terms', '/privacy', '/risk', '/cookies', '/contact'],
  'pt-PT': ['/pt/termos', '/pt/privacidade', '/risk', '/pt/cookies', '/pt/contacto'],
} as const;
const SLUGS = ['terms', 'privacy', 'risk', 'cookies', 'contact'] as const;
const LANGUAGES = ['en', 'pt-PT'] as const;

describe('a legal page', () => {
  it.each(LANGUAGES)('names the five legal pages, the one being read without a link (%s)', (language) => {
    for (const [index, page] of SLUGS.entries()) {
      const html = main(page, language);
      const [, label, nav = ''] = /<nav aria-label="([^"]*)"[^>]*>(.*?)<\/nav>/.exec(html) ?? [];
      expect(label).toBe(language === 'en' ? 'Legal pages' : 'Páginas legais');
      const items = [...nav.matchAll(/<li><(a|span)\b([^>]*)>(.*?)<\/\1><\/li>/g)];
      expect(items.map(([, , , name]) => name)).toEqual(NAMES[language]);
      for (const [at, [, tag, attributes = '']] of items.entries()) {
        expect(tag, `${page}: ${NAMES[language][at]}`).toBe(at === index ? 'span' : 'a');
        if (at === index) expect(attributes).toContain('aria-current="page"');
        else expect(attributes).toContain(`href="${PATHS[language][at]}"`);
        // Risk has no Portuguese page yet, so its link says that it leads to English.
        const english = language === 'pt-PT' && at !== index && NAMES[language][at] === 'Risco';
        expect(/hreflang="en"/i.test(attributes), `${page}: ${NAMES[language][at]}`).toBe(english);
      }
      // A person who tabs or listens meets the way to the other pages before the text.
      expect(html.indexOf('<nav')).toBeLessThan(html.indexOf('id="first"'));
      expect(html).toContain(`>${NAMES[language][index]}</h1>`);
    }
  });

  it.each(LANGUAGES)(
    'lists its sections, each a link to its heading, for a phone and for a computer (%s)',
    (language) => {
      const html = main('risk', language, 'top', true);
      const label = language === 'en' ? 'On this page' : 'Nesta página';
      const lists = [...html.matchAll(/<nav\b([^>]*)>(.*?)<\/nav>/g)].slice(1);
      expect(lists).toHaveLength(2);
      for (const [, , list = ''] of lists) {
        const links = [...list.matchAll(/<li><a href="#([^"]*)" class="([^"]*)"><span[^>]*>(.*?)<\/span><\/a><\/li>/g)];
        expect(links.map(([, id, , title]) => [id, title])).toEqual(SECTIONS.map(({ id, title }) => [id, title]));
        for (const [, , classes = ''] of links) expect(classes.split(' ')).toContain('min-h-target');
      }
      const [phone, computer] = lists.map(([, attributes = '']) => attributes);
      // A phone has it in a fold that is closed, and a computer beside the text; each is gone at the other width.
      expect(phone).toContain(`aria-label="${label}"`);
      const [, fold = '', inFold = ''] = /<details\b([^>]*)>(.*?)<\/details>/.exec(html) ?? [];
      expect(inFold).toContain(lists[0]?.[0]);
      expect(inFold).toContain(`>${label}</span>`);
      expect(fold).not.toMatch(/\bopen\b/);
      expect(fold).toContain('min-[56.25rem]:hidden');
      const heading = /aria-labelledby="([^"]*)"/.exec(computer ?? '')?.[1];
      expect(html).toMatch(new RegExp(`<p id="${heading}"[^>]*>${label}</p>`));
      expect(computer).toMatch(/class="[^"]* hidden [^"]*min-\[56\.25rem\]:block/);
      expect(html.lastIndexOf('</nav>')).toBeLessThan(html.indexOf('id="first"'));
    },
  );

  it.each(LANGUAGES)('has no list of its sections unless the page asks for one (%s)', (language) => {
    const html = main('terms', language);
    expect(html.match(/<nav\b/g)).toHaveLength(1);
    expect(html).not.toContain('<details');
    expect(html).not.toContain('href="#');
  });

  it.each(LANGUAGES)('stands the version where the page asks for it (%s)', (language) => {
    const line = language === 'en' ? '>Version of ' : '>Versão de ';
    for (const at of ['top', undefined] as const) {
      const top = main('terms', language, at);
      expect(top.indexOf(line)).toBeGreaterThan(top.indexOf('The lead'));
      expect(top.indexOf(line)).toBeLessThan(top.indexOf('<nav'));
      expect(top.split(line)).toHaveLength(2);
    }
    const end = main('terms', language, 'end');
    expect(end.indexOf(line)).toBeGreaterThan(end.indexOf('Second text'));
    expect(end.split(line)).toHaveLength(2);
  });

  it('keeps a name joined by no-break spaces on one line, and lets it break between its words', () => {
    const sections = [{ id: 'a', title: 'Is it from Proof\u00a0of\u00a0Calm?', body: null }];
    const html = renderToStaticMarkup(createElement(LongText, { sections }));
    expect(html).toMatch(/<h2[^>]*>Is it from <span class="inline-block">Proof of Calm[?]<\/span><\/h2>/);
  });

  it.each(LANGUAGES)('gives each section a heading with its id (%s)', (language) => {
    const html = main('terms', language);
    for (const [id, title, text] of [
      ['first', 'First heading', 'First text'],
      ['second', 'Second heading', 'Second text'],
    ] as const) {
      expect(html).toMatch(
        new RegExp(`<section aria-labelledby="${id}"><h2 id="${id}"[^>]*>${title}</h2><div[^>]*><p>${text}</p></div>`),
      );
    }
  });
});
