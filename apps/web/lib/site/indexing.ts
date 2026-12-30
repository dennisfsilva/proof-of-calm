// What the build writes for search engines (docs/GROWTH.md §4.1; ADR-0045, Deviations of 2026-12-30): one sitemap for
// each language and a robots.txt that names them, once the table of pages (pages.ts) marks a page `open`. Everything
// else stays out of search by the X-Robots-Tag header and the robots meta, which a crawler reads only where robots.txt
// lets it in: robots.txt refuses nothing today. The two answers about shares and ETFs bring its only Disallow lines
// when they are built, because every opening of theirs is counted (docs/RELEASE.md). Plain node loads this module.
import { openAddresses, type PageRow } from './pages.ts';

export type IndexFile = { file: string; text: string };

const SITEMAPS = [
  { file: 'sitemap-en.xml', language: 'en' },
  { file: 'sitemap-pt.xml', language: 'pt-PT' },
] as const;

/** The sitemaps with the open pages of their language by proper address, and robots.txt; nothing while none is open. */
export function indexFiles(pages: readonly PageRow[], origin: string): IndexFile[] {
  const sitemaps = SITEMAPS.flatMap(({ file, language }) => {
    const urls = openAddresses(pages, language).map((path) => `  <url><loc>${origin}${path}</loc></url>`);
    if (urls.length === 0) return [];
    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
      '',
    ];
    return [{ file, text: lines.join('\n') }];
  });
  if (sitemaps.length === 0) return [];
  const named = sitemaps.map(({ file }) => `Sitemap: ${origin}/${file}\n`).join('');
  return [...sitemaps, { file: 'robots.txt', text: `User-agent: *\nAllow: /\n\n${named}` }];
}
