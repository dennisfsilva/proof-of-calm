// Whether the public pages may be indexed, and what the build writes once they may (ADR-0045, Deviations of
// 2026-11-15; docs/GROWTH.md §2.6 and §4.1). The switch is this flag, then `node scripts/vercel-config.ts --write`:
// the public pages lose the X-Robots-Tag header and the robots meta, and the build writes sitemap.xml and
// robots.txt. `/`, the legal pages and the app stay noindex either way. Plain node loads this module.

import { DOOR_SLUGS } from '../counts/fields.ts';

/** False until the owner's launch (docs/RELEASE.md): every page keeps the noindex header and meta. */
export const PUBLIC_INDEXABLE = false as const;

/**
 * Where the public pages live, one prefix per language: English under `/en/`, and the record and keep pages in pt-PT
 * under `/pt/` (ADR-0045 Deviations of 2026-12-09). The app's screens keep their own paths, such as `/learn`.
 */
export const PUBLIC_PREFIXES = ['/en/', '/pt/'] as const;

/**
 * The public pages that stay out of search whatever PUBLIC_INDEXABLE says, since they show only what one tab holds:
 * the build gives them the robots meta and no sitemap line, and vercel.json keeps their noindex header.
 */
export const NOINDEX_PAGES = ['/en/keep', '/pt/keep'] as const;

/**
 * The paths middleware.ts counts (ADR-0063), kept from crawlers so that a crawl adds nothing to the record; robots.txt
 * matches by prefix, so the price page's line covers its three offers.
 */
const COUNTED_PREFIXES = [
  ...['/en', '/pt'].flatMap((lang) => [
    ...DOOR_SLUGS.map((slug) => `${lang}/door/${slug}`),
    `${lang}/price`,
    `${lang}/keep`,
  ]),
  '/data/p/',
];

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
