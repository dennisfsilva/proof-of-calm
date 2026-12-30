import { BRAND } from '@proofofcalm/app/lib/brand';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { isExemptPath } from '../../lib/geo/uk-block';
import { indexFiles } from '../../lib/site/indexing';
import { LEGAL_PATHS, legalPath, PAGES, type PageRow } from '../../lib/site/pages';
import en from '../../messages/en.json';
import pt from '../../messages/pt-PT.json';
import { loadSiteData, renderSitePage, type SitePage, sitePages } from './render';

// The legal pages in pt-PT, each at an address in Portuguese (#858; ADR-0045 Deviations of 2026-12-11 and
// 2026-12-30): four of the five, Risk staying at /risk. Each says in Portuguese what its English page says, section for
// section, with the owner's shared values (name, address, e-mails, NIF) as the English file holds them and the three
// worded ones from the pt-PT file. A page under /pt/ links these four in its foot; every other page links the English
// paths.

const ASSETS = { planner: [], site: [] };
const data = await loadSiteData('2026-12-11' as CalendarDate);
const TRANSLATED = ['terms', 'privacy', 'cookies', 'contact'] as const;
const PT = { terms: 'pt/termos', privacy: 'pt/privacidade', cookies: 'pt/cookies', contact: 'pt/contacto' } as const;

const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&lt;', '<');
const page = (name: SitePage) => unescaped(renderSitePage(name, ASSETS, data));
const main = (html: string) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const foot = (html: string) => html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const sectionIds = (html: string) =>
  [...main(html).matchAll(/<section[^>]*aria-labelledby="([^"]+)"/g)].map((m) => m[1] ?? '');
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1] ?? '');
const filled = (value: string) => value.replaceAll('{product}', BRAND.name);

describe('the legal pages in pt-PT', () => {
  it.each(TRANSLATED)('%s is written in pt-PT, with no element marked English', (slug) => {
    const html = page(PT[slug]);
    expect(html).toContain('<html lang="pt-PT"');
    // Contact has the public site's frame, whose way to the English page is marked English.
    expect(slug === 'contact' ? main(html) : html).not.toMatch(/\slang="en"/);
    expect(text(main(html))).toContain(pt.legal[slug].title);
  });

  it.each(TRANSLATED)('%s has the English page’s sections in the same order', (slug) => {
    expect(sectionIds(page(PT[slug]))).toEqual(sectionIds(page(slug)));
  });

  it.each(TRANSLATED)('%s in pt-PT links the legal pages under /pt/ and the Risk page at /risk', (slug) => {
    const links = hrefs(main(page(PT[slug]))).filter((href) => href.startsWith('/'));
    for (const href of links) {
      if (['/terms', '/privacy', '/cookies', '/contact'].includes(href.replace(/\/$/, ''))) {
        throw new Error(`${PT[slug]} links the English ${href}`);
      }
    }
    expect(links.every((href) => href === '/risk' || href.startsWith('/pt/') || href.startsWith('/.well-known/'))).toBe(
      true,
    );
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
    // Every page that waits is open here: the Cookies page may be listed then, the three that name the owner never.
    const opened = PAGES.map((row): PageRow => (row.search === 'waits' ? { ...row, search: 'open' } : row));
    const sitemaps = indexFiles(opened, BRAND.origin)
      .map((file) => file.text)
      .join('');
    for (const slug of TRANSLATED) {
      expect(sitemaps.includes(`/${PT[slug]}</loc>`), slug).toBe(slug === 'cookies');
      expect(isExemptPath(`/${PT[slug]}`)).toBe(true);
      expect(LEGAL_PATHS).toContain(`/${PT[slug]}`);
    }
    expect(isExemptPath('/pt/risco')).toBe(false);
  });

  it('names each legal page’s path by language: pt-PT under /pt/ but Risk, every other language in English', () => {
    expect(TRANSLATED.map((slug) => legalPath(slug, 'pt-PT'))).toEqual([
      '/pt/termos',
      '/pt/privacidade',
      '/pt/cookies',
      '/pt/contacto',
    ]);
    expect(legalPath('risk', 'pt-PT')).toBe('/risk');
    expect(legalPath('terms', 'de')).toBe('/terms');
    expect(legalPath('terms', 'en')).toBe('/terms');
  });
});

describe('the foot of the site pages', () => {
  const names = sitePages(data);
  const ENGLISH = ['/terms', '/privacy', '/risk', '/cookies', '/contact'];
  const PORTUGUESE = ['/pt/termos', '/pt/privacidade', '/risk', '/pt/cookies', '/pt/contacto'];
  // Home leads to `/`, or to `/pt/record` under /pt/ (ADR-0045, Deviations recorded on 2026-12-14).
  const HOME = new Set(['/', '/pt/record']);
  const legalLinks = (html: string) => {
    const nav = foot(html);
    return hrefs(nav.slice(nav.indexOf('<nav'))).filter((href) => !HOME.has(href));
  };

  it('links the pt-PT legal pages on every page under /pt/', () => {
    // The UK page's foot is one sentence: its legal links are the page itself (lib/geo/uk-block.test.ts).
    // Contact has the new foot (frame.test.ts), and names the five itself (legal-page.test.ts).
    const portuguese = names.filter(
      (name) => name.startsWith('pt/') && name !== 'pt/not-available' && name !== 'pt/contacto',
    );
    expect(portuguese).toEqual(expect.arrayContaining(['pt/record', 'pt/keep', 'pt/termos', 'pt/cookies']));
    for (const name of portuguese) expect(legalLinks(page(name)), name).toEqual(PORTUGUESE);
  });

  it('links the English legal pages on every other page', () => {
    // The UK page's foot holds no links, as above, the offline page has no foot, and Contact and the page for a wrong
    // address have the new one (frame.test.ts).
    const apart: readonly SitePage[] = ['not-available', '404', 'contact'];
    const others = names.filter((name) => !name.startsWith('pt/') && !apart.includes(name));
    for (const name of others.filter((name) => page(name).includes('<footer')))
      expect(legalLinks(page(name)), name).toEqual(ENGLISH);
  });
});
