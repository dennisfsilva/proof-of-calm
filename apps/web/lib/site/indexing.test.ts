import { describe, expect, it } from 'vitest';
import { indexFiles } from './indexing';
import { PAGES, type PageRow } from './pages';

// What search engines are given (ADR-0045 Deviations of 2026-12-30): nothing while no page of the table is open, then
// one sitemap for each language and a robots.txt that names them.

const ORIGIN = 'https://proofofcalm.com';
const page = (row: Pick<PageRow, 'name' | 'path' | 'built' | 'search'>): PageRow => ({
  ...row,
  legal: false,
  counted: false,
});
const LANDING = page({ name: 'landing', path: { en: '/en', 'pt-PT': '/pt' }, built: ['en', 'pt-PT'], search: 'open' });
const PRICING = page({
  name: 'pricing',
  path: { en: '/en/pricing', 'pt-PT': '/pt/preco' },
  built: ['pt-PT'],
  search: 'open',
});
const WAITING = page({ name: 'help', path: { en: '/en/help' }, built: ['en'], search: 'waits' });
const NEVER = page({
  name: 'answer-yes',
  path: { 'pt-PT': '/pt/acoes-e-etfs/sim' },
  built: ['pt-PT'],
  search: 'never',
});

const files = (pages: readonly PageRow[]) => new Map(indexFiles(pages, ORIGIN).map(({ file, text }) => [file, text]));
const addresses = (sitemap: string | undefined) =>
  [...(sitemap ?? '').matchAll(/<url><loc>([^<]*)<\/loc><\/url>/g)].map((match) => match[1]);

describe('the files for search engines', () => {
  it('writes no file while no page is open', () => {
    expect(indexFiles(PAGES, ORIGIN)).toEqual([]);
    expect(indexFiles([WAITING, NEVER], ORIGIN)).toEqual([]);
  });

  it('writes one sitemap for each language, with exactly the open pages', () => {
    const written = files([LANDING, PRICING, WAITING, NEVER]);
    expect([...written.keys()]).toEqual(['sitemap-en.xml', 'sitemap-pt.xml', 'robots.txt']);
    // `/` shows the English landing page, whose proper address is /en: no sitemap names it.
    expect(addresses(written.get('sitemap-en.xml'))).toEqual([`${ORIGIN}/en`]);
    expect(addresses(written.get('sitemap-pt.xml'))).toEqual([`${ORIGIN}/pt`, `${ORIGIN}/pt/preco`]);
    for (const file of ['sitemap-en.xml', 'sitemap-pt.xml']) {
      expect(written.get(file)).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="[^"]+">\n/);
      expect(written.get(file)).not.toContain('lastmod');
    }
  });

  it('writes a sitemap only for a language that has an open page', () => {
    const written = files([PRICING]);
    expect([...written.keys()]).toEqual(['sitemap-pt.xml', 'robots.txt']);
    expect(written.get('robots.txt')).not.toContain('sitemap-en.xml');
  });

  it('robots.txt names the sitemaps written and refuses nothing', () => {
    expect(files([LANDING]).get('robots.txt')).toBe(
      `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap-en.xml\nSitemap: ${ORIGIN}/sitemap-pt.xml\n`,
    );
  });
});
