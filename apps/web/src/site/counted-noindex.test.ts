import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it, vi } from 'vitest';
import { COUNTED, PRICE_PAGE } from '../../lib/counts/fields';
import { NOINDEX_PAGES } from '../../lib/site/indexing';
import { TRANSLATED_LEGAL } from '../../lib/site/pages';
import { loadSiteData, renderSitePage, siteIndexFiles, sitePages } from './render';

// The counted pages stay out of search once the public pages may be indexed (#772's fix round; ADR-0063): a door, the
// price page and its offers keep the robots meta and stay out of sitemap.xml, as the keep pages do, whatever the
// switch says. Which pages count comes from lib/counts/fields.ts, so the two lists cannot drift.

vi.mock('../../lib/site/indexing', async (original) => ({
  ...(await original<typeof import('../../lib/site/indexing')>()),
  PUBLIC_INDEXABLE: true,
}));

const data = await loadSiteData('2026-10-20' as CalendarDate);
const NOINDEX_META = '<meta name="robots" content="noindex, nofollow">';
/** A path middleware.ts counts: a door or the keep page, the price page, or one of the offers it answers with. */
const counted = (path: string) =>
  COUNTED.some(({ pattern }) => pattern.test(path)) ||
  PRICE_PAGE.test(path) ||
  PRICE_PAGE.test(path.slice(0, path.lastIndexOf('/')));
const pages = sitePages(data).map((name) => ({ name, path: `/${name}` }));
const countedPages = pages.filter(({ path }) => counted(path));

describe('the counted pages, with the switch on', () => {
  it('are the six doors, the three offers and the keep page in each language', () => {
    expect(countedPages).toHaveLength(2 * (6 + 3 + 1));
  });

  it('stay out of sitemap.xml, which lists the other public pages', () => {
    const sitemap = siteIndexFiles(data)[0]?.text ?? '';
    expect(sitemap).toContain('/en/record</loc>');
    for (const { path } of countedPages) expect(sitemap, path).not.toContain(`${path}</loc>`);
  });

  it('carry the robots meta, which the record page drops', () => {
    for (const { name, path } of countedPages) expect(renderSitePage(name, [], data), path).toContain(NOINDEX_META);
    expect(renderSitePage('en/record', [], data)).not.toContain(NOINDEX_META);
  });

  it('are each one of NOINDEX_PAGES, the price page included, so vercel.json keeps their noindex header', () => {
    for (const { path } of countedPages) expect(NOINDEX_PAGES, path).toContain(path);
    for (const path of ['/en/price', '/pt/price']) expect(NOINDEX_PAGES).toContain(path);
    // Besides them only the legal pages in pt-PT, which stay noindex as the English ones do (legal-pt.test.ts).
    const legal = TRANSLATED_LEGAL.map((slug) => `/pt/${slug}`);
    // indexing.ts writes the pt-PT legal paths out (the service worker loads it): the uncounted entries are exactly them.
    expect(NOINDEX_PAGES.filter((page) => !counted(page))).toEqual(legal);
  });
});
