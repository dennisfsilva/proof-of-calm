import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { loadSiteData, SITE_PAGES, sitePages } from '../../src/site/render';
import {
  builtPaths,
  FRONT_IS_LANDING,
  frontPage,
  openPaths,
  PAGES,
  type PageLanguage,
  type PageRow,
  pageLink,
  pagePath,
} from './pages';

// The one table of public pages (docs/GROWTH.md §2.6; ADR-0045 Deviations of 2026-12-30): each page's address in each
// language, where it is built, and whether search engines may see it.

const LANGUAGES: readonly PageLanguage[] = ['en', 'pt-PT'];
const addresses = PAGES.flatMap((page) => Object.values(page.path));
const row = (name: PageRow['name']): PageRow => {
  const found = PAGES.find((page) => page.name === name);
  if (found === undefined) throw new Error(`no row for ${name}`);
  return found;
};

describe('the table of pages', () => {
  it('every address is unique, lower case and without a slash at its end', () => {
    expect(new Set(addresses).size).toBe(addresses.length);
    for (const address of addresses) expect(address).toMatch(/^(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)+$/);
  });

  it('every page has one row', () => {
    expect(new Set(PAGES.map((page) => page.name)).size).toBe(PAGES.length);
  });

  it('a page is built only in a language it has an address in', () => {
    for (const page of PAGES) for (const language of page.built) expect(page.path[language], page.name).toBeDefined();
  });

  it('a page is linked only in a language it is built in', () => {
    for (const page of PAGES) {
      for (const language of LANGUAGES) {
        const address = page.path[language] ?? null;
        expect(pagePath(page.name, language), `${page.name} ${language}`).toBe(address);
        expect(pageLink(page.name, language), `${page.name} ${language}`).toBe(
          page.built.includes(language) ? address : null,
        );
      }
    }
    expect(pagePath('risk', 'pt-PT')).toBe('/pt/risco');
    expect(pageLink('risk', 'pt-PT')).toBe('/pt/risco');
    expect(pageLink('landing', 'pt-PT')).toBe('/pt');
    expect(pagePath('answer-yes', 'en')).toBeNull();
  });

  // A language with neither, German, has the English one.
  it('the front page of a language is its record page, beside a landing page that is built, until the owner says so', () => {
    const fronts = (isLanding?: boolean) => ['en', 'pt-PT', 'de'].map((language) => frontPage(language, isLanding));
    expect(FRONT_IS_LANDING).toBe(false);
    expect(fronts()).toEqual(['/', '/pt/record', '/']);
    expect(fronts(true)).toEqual(['/en', '/pt', '/en']);
    const landing = row('landing') as { built: readonly PageLanguage[] };
    const was = landing.built;
    try {
      landing.built = ['pt-PT'];
      expect(fronts(true)).toEqual(['/', '/pt', '/']);
    } finally {
      landing.built = was;
    }
  });

  it('every built address is a page the build writes', async () => {
    const data = await loadSiteData('2026-12-30' as CalendarDate);
    const written = new Set<string>([...SITE_PAGES, ...sitePages(data)].map((name) => `/${name}`));
    const built = PAGES.flatMap((page) => page.built.map((language) => pageLink(page.name, language)));
    // The next test names every one of them.
    expect(built).toHaveLength(builtPaths('en').length + builtPaths('pt-PT').length);
    for (const address of built) expect(written).toContain(address);
  });

  it('the built addresses of a language are the ones its pages are linked at, and no reserved one', () => {
    expect(builtPaths('en')).toEqual([
      '/en',
      '/en/pricing',
      '/en/what-to-keep',
      '/en/crypto-tax-portugal',
      '/en/help',
      '/en/about',
      '/terms',
      '/privacy',
      '/risk',
      '/cookies',
      '/contact',
    ]);
    expect(builtPaths('pt-PT')).toEqual([
      '/pt',
      '/pt/preco',
      '/pt/o-que-guardar-para-o-irs',
      '/pt/irs-cripto',
      '/pt/acoes-e-etfs/sim',
      '/pt/acoes-e-etfs/nao',
      '/pt/ajuda',
      '/pt/sobre',
      '/pt/termos',
      '/pt/privacidade',
      '/pt/risco',
      '/pt/cookies',
      '/pt/contacto',
    ]);
  });
});

describe('the pages search engines may see', () => {
  it('no page is open that is not built', () => {
    for (const page of PAGES.filter(({ search }) => search === 'open')) expect(page.built, page.name).not.toEqual([]);
    const reserved: PageRow = { ...row('pricing'), search: 'open', built: ['en'] };
    expect(openPaths([reserved])).toEqual(['/en/pricing']);
    expect(openPaths([{ ...reserved, built: [] }])).toEqual([]);
  });

  it('the two answers about shares and ETFs are never open, whatever their row says', () => {
    const open = PAGES.map((page): PageRow => ({ ...page, search: 'open' }));
    expect(openPaths(open)).toContain('/pt/o-que-guardar-para-o-irs');
    for (const address of ['/pt/acoes-e-etfs/sim', '/pt/acoes-e-etfs/nao']) {
      expect(builtPaths('pt-PT')).toContain(address);
      expect(openPaths(open)).not.toContain(address);
    }
  });

  it('the list of open pages is empty until the owner merges it', () => {
    expect(openPaths(PAGES)).toEqual([]);
  });

  it('the pages that name the owner, and the two answers, are never open', () => {
    const never = PAGES.filter(({ search }) => search === 'never').map(({ name }) => name);
    expect(never).toEqual(['answer-yes', 'answer-no', 'terms', 'privacy', 'contact']);
  });

  it('`/` opens with the English landing page', () => {
    const landing: PageRow = { ...row('landing'), search: 'open', built: ['pt-PT'] };
    expect(openPaths([landing])).toEqual(['/pt']);
    expect(openPaths([{ ...landing, built: ['en', 'pt-PT'] }])).toEqual(['/', '/en', '/pt']);
    expect(openPaths([{ ...landing, built: ['en', 'pt-PT'], search: 'waits' }])).toEqual([]);
  });
});
