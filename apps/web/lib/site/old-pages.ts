// The addresses of the public pages from before the table (pages.ts). No row names them, so they stay out of search.
// This file leaves with the old pages. Plain node loads it (scripts/vercel-config.ts).
import type { SiteLinks } from '@proofofcalm/app/features/learn/site';
import { DOOR_SLUGS, OFFERS } from '../counts/fields.ts';

/** What the Learn views link with plain anchors: Learn and its modules, the countries and the holding-date page. */
export const SITE_LINKS: SiteLinks = {
  learn: '/en/learn',
  module: (slug) => `/en/learn/${slug}`,
  countries: '/en/countries',
  country: (code) => `/en/countries/${code.toLowerCase()}`,
  holding: '/en/holding-date',
};

/**
 * Every address under /pt that answers and has no row: the record page and its keep page, the price page, which the
 * middleware answers with the week's offer, the doors, the offers and the page for the United Kingdom.
 */
export const OLD_PATHS_PT: readonly string[] = [
  '/pt/record',
  '/pt/keep',
  '/pt/price',
  ...DOOR_SLUGS.map((slug) => `/pt/door/${slug}`),
  ...OFFERS.map((offer) => `/pt/price/${offer}`),
  '/pt/not-available',
];
