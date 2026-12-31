import { BRAND } from '@proofofcalm/app/lib/brand';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { isExemptPath } from '../../lib/geo/uk-block';
import { indexFiles } from '../../lib/site/indexing';
import { LEGAL_PATHS, legalPath, PAGES, type PageRow } from '../../lib/site/pages';
import en from '../../messages/en.json';
import pt from '../../messages/pt-PT.json';
import { guideFiles } from '../../scripts/guide-files';
import { loadSiteData, renderSitePage, type SitePage, sitePages } from './render';

// The legal pages in pt-PT, each at an address in Portuguese (#858; ADR-0045 Deviations of 2026-12-11 and
// 2026-12-30). Each says in Portuguese what its English page says, section for
// section, with the owner's shared values (name, address, e-mails, NIF) as the English file holds them and the three
// worded ones from the pt-PT file. A page under /pt/ links these five in its foot; every other page links the English
// paths.

const ASSETS = { planner: [], site: [] };
const data = await loadSiteData('2026-12-11' as CalendarDate, undefined, undefined, guideFiles());
const TRANSLATED = ['terms', 'privacy', 'risk', 'cookies', 'contact'] as const;
const PT = {
  terms: 'pt/termos',
  privacy: 'pt/privacidade',
  risk: 'pt/risco',
  cookies: 'pt/cookies',
  contact: 'pt/contacto',
} as const;

const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&lt;', '<');
const page = (name: SitePage) => unescaped(renderSitePage(name, ASSETS, data));
/**
 * Whether a page has the planner's look, which it asks for (head.test.ts). Those in the public site's look are titled by
 * the page's own name and have another foot; the others carry the document's title.
 */
const oldLook = (name: SitePage) => page(name).includes('data-look="planner"');
const main = (html: string) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const foot = (html: string) => html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const sectionIds = (html: string) =>
  [...main(html).matchAll(/<section[^>]*aria-labelledby="([^"]+)"/g)].map((m) => m[1] ?? '');
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1] ?? '');
const filled = (value: string) => value.replaceAll('{product}', BRAND.name);

describe('the legal pages in pt-PT', () => {
  it.each(TRANSLATED)('%s is written in pt-PT, with no element marked English but a quoted name', (slug) => {
    const html = page(PT[slug]);
    expect(html).toContain('<html lang="pt-PT"');
    // The public site's frame has a way to the English page, which is marked English.
    const words = oldLook(PT[slug]) ? html : main(html);
    expect(words.replace(/«<span lang="en">[^<]+<\/span>»/g, '')).not.toMatch(/\slang="en"/);
    const title = oldLook(PT[slug]) ? pt.legal[slug].title : pt.legal.names[slug];
    expect(text(/<h1[^>]*>(.*?)<\/h1>/.exec(html)?.[1] ?? '')).toBe(title);
  });

  it.each(TRANSLATED)('%s has the English page’s sections in the same order', (slug) => {
    expect(sectionIds(page(PT[slug]))).toEqual(sectionIds(page(slug)));
  });

  it.each(TRANSLATED)('%s in pt-PT links the legal pages under /pt/ alone', (slug) => {
    const links = hrefs(main(page(PT[slug]))).filter((href) => href.startsWith('/'));
    for (const href of links) {
      if (['/terms', '/privacy', '/risk', '/cookies', '/contact'].includes(href.replace(/\/$/, ''))) {
        throw new Error(`${PT[slug]} links the English ${href}`);
      }
    }
    expect(links.every((href) => href.startsWith('/pt/') || href.startsWith('/.well-known/'))).toBe(true);
  });

  it('shows the shared owner values as the English file holds them and the worded ones from the pt-PT file', () => {
    const contact = text(main(page('pt/contacto')));
    for (const field of ['address', 'email', 'nif'] as const) expect(contact).toContain(en.legal.owner[field]);
    expect(text(main(page('pt/termos')))).toContain(pt.legal.owner.legalForm);
    expect(text(main(page('pt/privacidade')))).toContain(text(pt.legal.owner.mailHost));
    expect(text(main(page('pt/termos')))).toContain(text(pt.legal.owner.date));
    expect(text(main(page('pt/termos')))).not.toContain(en.legal.owner.legalForm);
  });

  it('quotes the Risk page word for word: Terms its status statement and scams promise, Privacy the promise', () => {
    const status = filled(pt.legal.risk.status.p1);
    const promise = filled(pt.legal.risk.scams.p1);
    expect(promise).toMatch(
      /^O Proof of Calm nunca oferece um investimento e nunca pede a frase de recuperação, [^.]+\.$/,
    );
    const terms = text(main(page('pt/termos')));
    expect(terms).toContain(status);
    expect(terms).toContain(promise);
    expect(text(main(page('pt/privacidade')))).toContain(promise);
  });

  it('has no English page under its path: asking for one fails', () => {
    expect(() => renderSitePage('pt/termos', ASSETS, data, 'en')).toThrow('has no en page');
  });

  it('stays out of the sitemaps where it names the owner, and is open to visitors from the United Kingdom', () => {
    // Every page that waits is open here: Risk and Cookies may be listed then, the three that name the owner never.
    const opened = PAGES.map((row): PageRow => (row.search === 'waits' ? { ...row, search: 'open' } : row));
    const sitemaps = indexFiles(opened, BRAND.origin)
      .map((file) => file.text)
      .join('');
    for (const slug of TRANSLATED) {
      expect(sitemaps.includes(`/${PT[slug]}</loc>`), slug).toBe(slug === 'risk' || slug === 'cookies');
      expect(isExemptPath(`/${PT[slug]}`)).toBe(true);
      expect(LEGAL_PATHS).toContain(`/${PT[slug]}`);
    }
    expect(isExemptPath('/pt/risk')).toBe(false);
  });

  it('names each legal page’s path by language: pt-PT under /pt/, every other language in English', () => {
    expect(TRANSLATED.map((slug) => legalPath(slug, 'pt-PT'))).toEqual([
      '/pt/termos',
      '/pt/privacidade',
      '/pt/risco',
      '/pt/cookies',
      '/pt/contacto',
    ]);
    expect(legalPath('risk', 'de')).toBe('/risk');
    expect(legalPath('terms', 'de')).toBe('/terms');
    expect(legalPath('terms', 'en')).toBe('/terms');
  });
});

describe('the foot of the site pages', () => {
  const names = sitePages(data);
  const ENGLISH = ['/terms', '/privacy', '/risk', '/cookies', '/contact'];
  const PORTUGUESE = ['/pt/termos', '/pt/privacidade', '/pt/risco', '/pt/cookies', '/pt/contacto'];
  // Home leads to `/`, or to `/pt/record` under /pt/ (ADR-0045, Deviations recorded on 2026-12-14).
  const HOME = new Set(['/', '/pt/record']);
  const legalLinks = (html: string) => {
    const nav = foot(html);
    return hrefs(nav.slice(nav.indexOf('<nav'))).filter((href) => !HOME.has(href));
  };

  it('links the pt-PT legal pages on every page under /pt/', () => {
    // The UK page's foot is one sentence: its legal links are the page itself (lib/geo/uk-block.test.ts).
    // The pages in the new look have the new foot (frame.test.ts), and the legal ones among them name the five
    // themselves (legal-page.test.ts).
    const portuguese = names.filter((name) => name.startsWith('pt/') && oldLook(name));
    expect(portuguese).toEqual(
      expect.arrayContaining(['pt/record', 'pt/keep', ...names.filter((name) => /^pt\/(?:door|price)\//.test(name))]),
    );
    for (const name of portuguese) expect(legalLinks(page(name)), name).toEqual(PORTUGUESE);
  });

  it('links the English legal pages on every other page', () => {
    // The UK page's foot holds no links, as above, the offline page has no foot, and the pages in the new look have the
    // new one (frame.test.ts).
    const others = names.filter((name) => !name.startsWith('pt/') && oldLook(name));
    expect(others).toEqual(expect.arrayContaining(['index', 'en/learn', 'en/countries', 'en/record', 'en/keep']));
    for (const name of others.filter((name) => page(name).includes('<footer')))
      expect(legalLinks(page(name)), name).toEqual(ENGLISH);
  });
});
