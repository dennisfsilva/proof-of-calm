import { describe, expect, it } from 'vitest';
import { DOOR_SLUGS, OFFERS } from '../counts/fields';
import { indexFiles, PUBLIC_INDEXABLE, PUBLIC_PREFIXES } from './indexing';

// The switch to indexing the public pages (ADR-0045 Deviations of 2026-11-15): off until the owner's launch.

const ORIGIN = 'https://proofofcalm.com';

describe('indexing', () => {
  it('is off, and the public pages live under /en/ and /pt/ (docs/GROWTH.md §2.6)', () => {
    expect(PUBLIC_INDEXABLE).toBe(false);
    expect(PUBLIC_PREFIXES).toEqual(['/en/', '/pt/']);
  });

  it('writes no sitemap.xml and no robots.txt while off', () => {
    expect(indexFiles(false, ORIGIN, ['/en/learn'])).toEqual([]);
  });

  it('once on, lists every public page in sitemap.xml and names it in robots.txt', () => {
    const [sitemap, robots, ...rest] = indexFiles(true, ORIGIN, ['/en/learn', '/en/learn/noise']);
    expect(rest).toEqual([]);
    expect(sitemap?.file).toBe('sitemap.xml');
    expect(sitemap?.text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap?.text).toContain('<url><loc>https://proofofcalm.com/en/learn</loc></url>');
    expect(sitemap?.text).toContain('<url><loc>https://proofofcalm.com/en/learn/noise</loc></url>');
    expect(robots?.file).toBe('robots.txt');
    expect(robots?.text.startsWith('User-agent: *\nAllow: /\n')).toBe(true);
    expect(robots?.text.endsWith('\n\nSitemap: https://proofofcalm.com/sitemap.xml\n')).toBe(true);
  });

  it('once on, keeps crawlers off every path middleware.ts counts (ADR-0063)', () => {
    const robots = indexFiles(true, ORIGIN, ['/en/learn'])[1]?.text ?? '';
    const disallowed = robots
      .split('\n')
      .filter((line) => line.startsWith('Disallow: '))
      .map((line) => line.slice('Disallow: '.length));
    const covered = (path: string) => disallowed.some((prefix) => path.startsWith(prefix));
    const counted = [
      ...DOOR_SLUGS.flatMap((slug) => [`/en/door/${slug}`, `/pt/door/${slug}`]),
      '/en/price',
      '/pt/price',
      ...OFFERS.map((offer) => `/en/price/${offer}`),
      '/en/keep',
      '/pt/keep',
      '/data/p/BTC-EUR.json',
    ];
    for (const path of counted) expect(covered(path), path).toBe(true);
    for (const path of ['/en/learn', '/en/record', '/data/prices/BTC-EUR.json', '/']) {
      expect(covered(path), path).toBe(false);
    }
    expect(disallowed).toHaveLength(17);
  });
});
