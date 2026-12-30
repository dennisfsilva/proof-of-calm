// The addresses of the public pages from before the table (pages.ts), which their Learn views link with plain anchors:
// the Learn index and its modules, the country list and one page per country, and the holding-date page. No row names
// them, so they stay out of search. This file leaves with the old pages.
import type { SiteLinks } from '@proofofcalm/app/features/learn/site';

export const SITE_LINKS: SiteLinks = {
  learn: '/en/learn',
  module: (slug) => `/en/learn/${slug}`,
  countries: '/en/countries',
  country: (code) => `/en/countries/${code.toLowerCase()}`,
  holding: '/en/holding-date',
};
