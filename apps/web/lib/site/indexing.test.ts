import { describe, expect, it } from 'vitest';
import { indexFiles } from './indexing';
import { PAGES, type PageRow } from './pages';

// What search engines are given (ADR-0045, Deviations recorded on 2026-12-30 and 2026-12-31): no sitemap while no page
// of the table is open, then one for each language, which robots.txt names. robots.txt also refuses the two answers
// about shares and ETFs, from the day they are built.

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
const NEVER = page({ name: 'terms', path: { en: '/terms' }, built: ['en'], search: 'never' });
const YES = page({ name: 'answer-yes', path: { 'pt-PT': '/pt/acoes-e-etfs/sim' }, built: ['pt-PT'], search: 'never' });
const NO = page({ name: 'answer-no', path: { 'pt-PT': '/pt/acoes-e-etfs/nao' }, built: ['pt-PT'], search: 'never' });

const files = (pages: readonly PageRow[]) => new Map(indexFiles(pages, ORIGIN).map(({ file, text }) => [file, text]));
const addresses = (sitemap: string | undefined) =>
  [...(sitemap ?? '').matchAll(/<url><loc>([^<]*)<\/loc><\/url>/g)].map((match) => match[1]);

describe('the files for search engines', () => {
  it('writes no file while no page is open and no answer is built', () => {
    expect(indexFiles([WAITING, NEVER], ORIGIN)).toEqual([]);
    expect(indexFiles([WAITING, { ...YES, built: [] }, { ...NO, built: [] }], ORIGIN)).toEqual([]);
  });

  it('writes robots.txt alone today, which refuses the two answers and names no sitemap', () => {
    expect(indexFiles(PAGES, ORIGIN)).toEqual([
      {
        file: 'robots.txt',
        text: 'User-agent: *\nAllow: /\nDisallow: /pt/acoes-e-etfs/sim\nDisallow: /pt/acoes-e-etfs/nao\n',
      },
    ]);
  });

  it('refuses each answer from the day it is built, and names the sitemaps after them', () => {
    expect(files([YES, { ...NO, built: [] }]).get('robots.txt')).toBe(
      'User-agent: *\nAllow: /\nDisallow: /pt/acoes-e-etfs/sim\n',
    );
    expect(files([PRICING, YES, NO]).get('robots.txt')).toBe(
      `User-agent: *\nAllow: /\nDisallow: /pt/acoes-e-etfs/sim\nDisallow: /pt/acoes-e-etfs/nao\n\nSitemap: ${ORIGIN}/sitemap-pt.xml\n`,
    );
  });

  // A Disallow line matches every path that begins with it, and the longest line wins over `Allow: /`
  // (https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt, read on 2026-12-31).
  it('refuses no other address of the table, though a line matches by its beginning', () => {
    const lines = (files(PAGES).get('robots.txt') ?? '').split('\n');
    const refused = lines.flatMap((line) => /^Disallow: (.+)$/.exec(line)?.[1] ?? []);
    expect(refused).toEqual(['/pt/acoes-e-etfs/sim', '/pt/acoes-e-etfs/nao']);
    const begins = (address: string) => refused.some((line) => address.startsWith(line));
    expect(PAGES.flatMap(({ path }) => Object.values(path)).filter(begins)).toEqual(refused);
    expect(begins('/pt/acoes-e-etfs/sim?utm_source=x'), 'with a query').toBe(true);
    expect(begins('/pt/acoes-e-etfs')).toBe(false);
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

  it('robots.txt names the sitemaps written and refuses nothing while no answer is built', () => {
    expect(files([LANDING]).get('robots.txt')).toBe(
      `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap-en.xml\nSitemap: ${ORIGIN}/sitemap-pt.xml\n`,
    );
  });
});
