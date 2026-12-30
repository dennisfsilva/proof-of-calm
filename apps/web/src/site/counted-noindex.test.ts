import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it, vi } from 'vitest';
import { COUNTED, PRICE_PAGE } from '../../lib/counts/fields';
import { indexFiles } from '../../lib/site/indexing';
import { openPaths, PAGES, type PageRow } from '../../lib/site/pages';
import { loadSiteData, renderSitePage, sitePages } from './render';

// The counted pages stay out of search once pages open (#772's fix round; ADR-0063): a door, the price page and its
// offers, and the keep pages keep the robots meta and stay out of the sitemaps, as every page from before the table
// does, because no row names them. Which pages count comes from lib/counts/fields.ts. Here every built page is open.

vi.mock('../../lib/site/pages', async (original) => {
  const pages = await original<typeof import('../../lib/site/pages')>();
  return { ...pages, PAGES: pages.PAGES.map((page): PageRow => ({ ...page, search: 'open' })) };
});

const ASSETS = { planner: [], site: [] };
const data = await loadSiteData('2026-10-20' as CalendarDate);
const NOINDEX_META = '<meta name="robots" content="noindex, nofollow">';
/** A path middleware.ts counts: a door or the keep page, the price page, or one of the offers it answers with. */
const counted = (path: string) =>
  COUNTED.some(({ pattern }) => pattern.test(path)) ||
  PRICE_PAGE.test(path) ||
  PRICE_PAGE.test(path.slice(0, path.lastIndexOf('/')));
const pages = sitePages(data).map((name) => ({ name, path: `/${name}` }));
const countedPages = pages.filter(({ path }) => counted(path));

describe('the counted pages, with every built page of the table open', () => {
  it('are the six doors, the three offers and the keep page in each language', () => {
    expect(countedPages).toHaveLength(2 * (6 + 3 + 1));
  });

  it('stay out of the sitemaps, which list the open pages', () => {
    const sitemaps = indexFiles(PAGES, 'https://proofofcalm.com').map(({ text }) => text);
    expect(sitemaps.join('')).toContain('/risk</loc>');
    for (const { path } of countedPages) expect(sitemaps.join(''), path).not.toContain(`${path}</loc>`);
    expect(sitemaps.join(''), 'the UK page').not.toContain('not-available');
  });

  it('carry the robots meta, which exactly the open pages drop', () => {
    for (const { name, path } of countedPages) expect(renderSitePage(name, ASSETS, data), path).toContain(NOINDEX_META);
    const without = pages.filter(({ name }) => !renderSitePage(name, ASSETS, data).includes(NOINDEX_META));
    expect(without.map(({ path }) => path)).toEqual(openPaths(PAGES));
  });

  it('are in no row of the table, the price page included, so vercel.json keeps their noindex header', () => {
    const rows = PAGES.flatMap((page) => Object.values(page.path));
    for (const { path } of countedPages) expect(rows, path).not.toContain(path);
    for (const path of ['/en/price', '/pt/price']) expect(rows).not.toContain(path);
  });
});
