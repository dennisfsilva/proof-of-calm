// Whether the public pages may be indexed, and what the build writes once they may (ADR-0045, Deviations of
// 2026-11-15; docs/GROWTH.md §2.6 and §4.1). The switch is this flag, then `node scripts/vercel-config.ts --write`:
// the public pages lose the X-Robots-Tag header and the robots meta, and the build writes sitemap.xml and
// robots.txt. `/`, the legal pages and the app stay noindex either way. Plain node loads this module.

import { DOOR_SLUGS, OFFERS } from '../counts/fields.ts';

/** False until the owner's launch (docs/RELEASE.md): every page keeps the noindex header and meta. */
export const PUBLIC_INDEXABLE = false as const;

/**
 * Where the public pages live, one prefix per language: English under `/en/`, and the record and keep pages in pt-PT
 * under `/pt/` (ADR-0045 Deviations of 2026-12-09). The app's screens keep their own paths, such as `/learn`.
 */
export const PUBLIC_PREFIXES = ['/en/', '/pt/'] as const;

/** The counted pages of one language (ADR-0063): each door, the price page, and the keep page. */
const countedPages = (lang: '/en' | '/pt') => [
  ...DOOR_SLUGS.map((slug) => `${lang}/door/${slug}`),
  `${lang}/price`,
  `${lang}/keep`,
];

/**
 * The public pages that stay out of search whatever PUBLIC_INDEXABLE says: the keep pages, which show only what one
 * tab holds, and every page middleware.ts counts, the price page's three offers included, so that a crawl adds nothing
 * to the record. The legal pages in pt-PT under `/pt/` stay noindex as the English ones do. The build gives them the
 * robots meta and no sitemap line, and vercel.json keeps their noindex header. They are written out here, not read from
 * pages.ts, because the service worker loads this module and pages.ts would pull in the app's site types;
 * counted-noindex.test.ts holds them equal to TRANSLATED_LEGAL.
 */
export const NOINDEX_PAGES: readonly string[] = (['/en', '/pt'] as const)
  .flatMap((lang) => [...countedPages(lang), ...OFFERS.map((offer) => `${lang}/price/${offer}`)])
  .concat(['/pt/terms', '/pt/privacy', '/pt/cookies', '/pt/contact']);

/**
 * The paths middleware.ts counts, kept from crawlers in robots.txt, which matches by prefix, so the price page's line
 * covers its three offers.
 */
const COUNTED_PREFIXES = [...countedPages('/en'), ...countedPages('/pt'), '/data/p/'];

export type IndexFile = { file: string; text: string };

/** sitemap.xml with every public page and robots.txt naming it; nothing while the pages are not indexable. */
export function indexFiles(indexable: boolean, origin: string, paths: readonly string[]): IndexFile[] {
  if (!indexable) return [];
  const urls = paths.map((path) => `  <url><loc>${origin}${path}</loc></url>`);
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ];
  const disallowed = COUNTED_PREFIXES.map((path) => `Disallow: ${path}\n`).join('');
  return [
    { file: 'sitemap.xml', text: sitemap.join('\n') },
    { file: 'robots.txt', text: `User-agent: *\nAllow: /\n${disallowed}\nSitemap: ${origin}/sitemap.xml\n` },
  ];
}
