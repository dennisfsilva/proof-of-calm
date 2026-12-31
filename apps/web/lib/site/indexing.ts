// What the build writes for search engines (docs/GROWTH.md §4.1; ADR-0045, Deviations of 2026-12-30 and 2026-12-31):
// one sitemap for each language, once the table of pages (pages.ts) marks a page `open`, and a robots.txt that names
// them. It has a Disallow line for each of the two answers about shares and ETFs once they are built, because an
// opening of theirs is counted as an answer, whoever opens it. It refuses nothing else: every other page that stays out
// of search does so by the X-Robots-Tag header and the robots meta, which a crawler reads only where robots.txt lets it
// in. Plain node loads this module.
import { isAnswer, openAddresses, type PageRow } from './pages.ts';

export type IndexFile = { file: string; text: string };

const SITEMAPS = [
  { file: 'sitemap-en.xml', language: 'en' },
  { file: 'sitemap-pt.xml', language: 'pt-PT' },
] as const;

/**
 * The sitemaps with the open pages of their language by proper address, and robots.txt, which is written as soon as it
 * has a sitemap to name or an answer to refuse. A Disallow line matches every address that begins with it, so it covers
 * an answer asked for with a query too; no other address of the table begins with one (indexing.test.ts).
 */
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
  const refused = pages
    .filter(isAnswer)
    .flatMap(({ built, path }) => built.flatMap((language) => path[language] ?? []));
  if (sitemaps.length === 0 && refused.length === 0) return [];
  const rules = ['User-agent: *', 'Allow: /', ...refused.map((path) => `Disallow: ${path}`)];
  const named = sitemaps.map(({ file }) => `Sitemap: ${origin}/${file}`);
  const lines = [...rules, ...(named.length > 0 ? ['', ...named] : []), ''];
  return [...sitemaps, { file: 'robots.txt', text: lines.join('\n') }];
}
