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
const main = (page: LegalSlug, language: PageLanguage, versionAt: 'top' | 'end' = 'top') => {
  const frame = createElement(LegalFrame, { page, lead: 'The lead', sections: SECTIONS, versionAt });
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
