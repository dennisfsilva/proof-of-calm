import { readFileSync } from 'node:fs';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { THEME_BEFORE_PAINT, THEME_BEFORE_PAINT_SHA256 } from '@proofofcalm/app/lib/theme';
import { BOOT_SCRIPT, BOOT_SCRIPT_HASH, sha256 } from '@proofofcalm/config/vite';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { loadSiteData, sitePages } from '../src/site/render';
import { COUNTED, DOOR_SLUGS, OFFERS } from './counts/fields';
import { isExemptPath, NOT_AVAILABLE_STYLE } from './geo/uk-block';
import { buildCsp, reportingEndpoints } from './security/csp';
import { securityHeaders } from './security/headers';
import { OLD_PATHS_PT } from './site/old-pages';
import { builtPaths, LEGAL_PATHS, openPaths, PAGES, SECURITY_TXT_PATH } from './site/pages';
import { type VercelJson, vercelConfig } from './vercel-config';

// The hashes recomputed from the texts, not read from the constants the writer uses.
const inputs = {
  themeHash: sha256(THEME_BEFORE_PAINT),
  bootHash: sha256(BOOT_SCRIPT),
  notAvailableStyleHash: sha256(NOT_AVAILABLE_STYLE),
  appRoutes: APP_ROUTES,
  legalPaths: LEGAL_PATHS,
  securityTxtPath: SECURITY_TXT_PATH,
  openPaths: openPaths(PAGES),
  pathsPt: [...builtPaths('pt-PT'), ...OLD_PATHS_PT],
};
const config = vercelConfig(inputs);
const committedText = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
const committed: VercelJson = JSON.parse(committedText);
const csp = buildCsp({
  development: false,
  https: true,
  scriptHashes: [inputs.themeHash, inputs.bootHash],
  styleHashes: [inputs.notAvailableStyleHash],
});
const asRecord = (headers: readonly { key: string; value: string }[]) =>
  Object.fromEntries(headers.map(({ key, value }) => [key, value]));
const [ukRoutePt, ukRoute, wrongPt] = config.routes;
if (ukRoutePt === undefined || ukRoute === undefined) throw new Error('no UK route per language');
if (wrongPt === undefined) throw new Error('no route for a wrong address under /pt');
/** Where a path of a visitor from the United Kingdom leads: the first route whose pattern holds it, as Vercel reads them. */
const ukPage = (path: string) => config.routes.find((route) => new RegExp(route.src).test(path))?.dest;

describe('the committed vercel.json (ADR-0045 §1)', () => {
  it('equals what the code writes; `node scripts/vercel-config.ts --write` regenerates it', () => {
    expect(committed).toEqual(config);
  });

  it('is built from hashes that equal the constants the writer uses', () => {
    expect(`sha256-${THEME_BEFORE_PAINT_SHA256}`).toBe(inputs.themeHash);
    expect(BOOT_SCRIPT_HASH).toBe(inputs.bootHash);
  });

  it('keeps the Vite preset, the output directory, the region and clean URLs in the repository', () => {
    expect(config).toMatchObject({
      framework: 'vite',
      buildCommand: 'pnpm run build',
      outputDirectory: 'dist',
      regions: ['fra1'],
      cleanUrls: true,
      trailingSlash: false,
    });
  });
});

describe('the header rules (ADR-0045 §3)', () => {
  it('sets the eight security headers on every response', () => {
    expect(config.headers[0]).toEqual({ source: '/(.*)', headers: [...securityHeaders] });
  });

  it('sets the hashed policy and Reporting-Endpoints on the documents, not on assets or the API', () => {
    const rule = config.headers[1];
    expect(rule?.headers).toEqual([
      { key: 'Content-Security-Policy', value: csp },
      { key: 'Reporting-Endpoints', value: reportingEndpoints() },
    ]);
    const source = new RegExp(`^${rule?.source}$`);
    for (const path of ['/', '/today', '/terms', '/planner', '/app', '/app/holdings', '/not-available', '/~offline']) {
      expect(source.test(path), path).toBe(true);
    }
    for (const path of [
      '/api/prices',
      '/assets/planner-1.js',
      '/icons/icon-192.png',
      '/.well-known/security.txt',
      '/sw.js',
      '/serwist/sw.js',
      '/manifest.webmanifest',
      '/favicon.svg',
      '/apple-touch-icon.png',
      '/og.png',
      '/robots.txt',
      '/sitemap-en.xml',
      '/sitemap-pt.xml',
    ]) {
      expect(source.test(path), path).toBe(false);
    }
  });

  it('holds the two script hashes and the style hash and no nonce', () => {
    expect(csp).toContain(`'${inputs.themeHash}' '${inputs.bootHash}' 'strict-dynamic'`);
    expect(csp).toContain(`style-src 'self' '${inputs.notAvailableStyleHash}'`);
    expect(csp).not.toContain('nonce');
  });

  it('/og.png may be loaded from another site, and nothing else', () => {
    // The last rule that holds a path gives a header its value.
    const policy = (path: string) =>
      config.headers
        .filter((rule) => new RegExp(`^${rule.source}$`).test(path))
        .flatMap((rule) => rule.headers.filter((header) => header.key === 'Cross-Origin-Resource-Policy'))
        .at(-1)?.value;
    expect(policy('/og.png')).toBe('cross-origin');
    for (const path of ['/', '/pt', '/og.png/x', '/x/og.png', '/favicon.svg', '/icons/icon-192.png', '/api/prices'])
      expect(policy(path), path).toBe('same-origin');
  });

  it('caches the hashed assets for a year and lets both worker paths control the whole origin', () => {
    expect(config.headers.slice(2)).toEqual([
      { source: '/og.png', headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }] },
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/serwist/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/data/prices/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      { source: '/data/p/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
    ]);
  });

  it('revalidates the counted closes at /data/p/ as at /data/prices/ and keeps them noindex, a page open or not', () => {
    for (const open of [config, vercelConfig({ ...inputs, openPaths: ['/', '/en'] })]) {
      const matching = open.headers.filter((rule) => new RegExp(`^${rule.source}$`).test('/data/p/BTC-EUR.json'));
      const values = (key: string) =>
        matching.flatMap((rule) => rule.headers.filter((header) => header.key === key)).map((header) => header.value);
      expect(values('Cache-Control')).toEqual(['public, max-age=0, must-revalidate']);
      expect(values('X-Robots-Tag')).toEqual(['noindex, nofollow']);
    }
  });

  it('revalidates the reference closes on every request: their names carry no hash (ADR-0045, 2026-12-01)', () => {
    const rule = config.headers.find((header) => header.source === '/data/prices/(.*)');
    expect(rule?.headers).toEqual([{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }]);
    expect(committed.headers).toContainEqual(rule);
  });
});

describe('the UK route (ADR-0045 §4)', () => {
  it('answers GB document requests with the static page and 451, case-sensitively', () => {
    expect(ukRoute).toMatchObject({
      has: [{ type: 'header', key: 'x-vercel-ip-country', value: 'GB' }],
      dest: '/not-available',
      status: 451,
      caseSensitive: true,
    });
    expect(config.routes).toHaveLength(3);
    // The two differ in the paths they hold and in the page they answer with, and in nothing else.
    expect({ ...ukRoutePt, src: ukRoute.src, dest: ukRoute.dest }).toEqual(ukRoute);
  });

  it('a path under /pt gets the Portuguese page, and /ptx the English one', () => {
    for (const path of ['/pt', '/pt/', '/pt/record', '/pt/a/b', '/pt/not-available'])
      expect(ukPage(path), path).toBe('/pt/not-available');
    for (const path of ['/', '/ptx', '/ptx/record', '/PT', '/en/pt', '/en/record', '/not-available'])
      expect(ukPage(path), path).toBe('/not-available');
    for (const path of [...LEGAL_PATHS, SECURITY_TXT_PATH, '/og.png', '/favicon.svg'])
      expect(ukPage(path), path).toBeUndefined();
  });

  it('carries the security headers, the policy and no-store', () => {
    expect(ukRoute.headers).toEqual({
      ...asRecord(securityHeaders),
      'Content-Security-Policy': csp,
      'Reporting-Endpoints': reportingEndpoints(),
      'Cache-Control': 'no-store',
    });
  });

  it('exempts exactly what isExemptPath exempts, trailing slashes and case included', () => {
    for (const path of [
      '/',
      '/today',
      '/today/anything',
      '/learn',
      '/en/learn',
      '/en/learn/risk-honestly',
      '/pt/record',
      '/pt/keep',
      '/planner',
      '/app',
      '/app/holdings',
      '/404',
      '/not-available',
      '/manifest.webmanifest',
      '/terms',
      '/terms/',
      '/privacy',
      '/risk',
      '/cookies',
      '/contact',
      '/contact/',
      '/pt/termos',
      '/pt/privacidade/',
      '/pt/cookies',
      '/pt/contacto',
      '/pt/terms',
      '/pt/risk',
      '/pt/risco',
      '/pt/risco/',
      '/pt/termos/extra',
      '/terms/extra',
      '/Terms',
      '/.well-known/security.txt',
      '/.well-known/security.txt/',
      '/.well-known/other',
      '/data/prices/index.json',
      '/data/prices/BTC-EUR.json',
    ]) {
      expect(ukPage(path) !== undefined, path).toBe(!isExemptPath(path));
    }
  });

  it('leaves the API, the assets, the workers and the icons alone', () => {
    for (const path of [
      '/api/prices',
      '/assets/planner-1.js',
      '/icons/icon-192.png',
      '/sw.js',
      '/serwist/sw.js',
      '/favicon.ico',
      '/apple-touch-icon.png',
      '/og.png',
    ]) {
      expect(ukPage(path), path).toBeUndefined();
    }
  });
});

describe('the route for a wrong address under /pt (ADR-0045 Deviations of 2026-12-30)', () => {
  const caught = (path: string) => new RegExp(wrongPt.src).test(path);
  const WRONG = [
    ...['/pt/x', '/pt/a/b', '/pt/404', '/pt/terms', '/pt/learn', '/pt/countries', '/pt/pricing'],
    ...['/pt/Termos', '/pt/termos/x', '/pt/termos-x', '/pt/recordx', '/pt/door', '/pt/door/x', '/pt/price/x'],
  ];

  it('answers with the Portuguese page and 404, whatever the country, case-sensitively', () => {
    expect(wrongPt).toMatchObject({ dest: '/pt/404', status: 404, caseSensitive: true });
    expect(wrongPt).not.toHaveProperty('has');
    for (const path of WRONG) expect(caught(path), path).toBe(true);
  });

  it('leaves every address outside /pt alone', () => {
    for (const path of ['/', '/ptx', '/ptx/record', '/PT', '/PT/x', '/en', '/en/x', '/en/pt', '/no-such-page', '/404'])
      expect(caught(path), path).toBe(false);
  });

  it('leaves alone /pt and every page the build writes under it but the one it answers with', async () => {
    const written = sitePages(await loadSiteData('2026-12-30' as CalendarDate))
      .filter((name) => /^pt(?:\/|$)/.test(name) && name !== 'pt/404')
      .map((name) => `/${name}`);
    expect(written).toEqual(expect.arrayContaining(['/pt', '/pt/termos', '/pt/record', '/pt/not-available']));
    for (const path of written.flatMap((each) => [each, `${each}/`])) expect(caught(path), path).toBe(false);
    // And no address is on the list that nothing answers: each has its file, and the price page its middleware.
    expect([...inputs.pathsPt].sort()).toEqual([...written, '/pt/price'].sort());
  });

  // No document of Vercel's says whether the middleware or a route comes first, so the route holds none of its paths.
  it('leaves alone every Portuguese address the middleware counts', () => {
    const source = readFileSync(new URL('../middleware.ts', import.meta.url), 'utf8');
    const counted = [...source.matchAll(/'(\/pt(?:\/[^']*)?)'/g)].map(([, path]) => path ?? '');
    expect(counted).toHaveLength(DOOR_SLUGS.length + 8);
    expect(counted).toEqual(expect.arrayContaining(['/pt', '/pt/price', '/pt/keep', '/pt/preco']));
    expect(counted).toContain('/pt/o-que-guardar-para-o-irs');
    expect(counted).toContain('/pt/irs-cripto');
    expect(counted).toEqual(expect.arrayContaining(['/pt/acoes-e-etfs/sim', '/pt/acoes-e-etfs/nao']));
    for (const path of counted) expect(caught(path), path).toBe(false);
  });

  it('stands after both routes for the United Kingdom, so a visitor from there still gets 451', () => {
    expect(config.routes.map(({ status }) => status)).toEqual([451, 451, 404]);
    for (const path of WRONG) expect(ukPage(path), path).toBe('/pt/not-available');
  });

  it('carries the security headers, noindex among them, the policy, and is asked for again on every visit', () => {
    expect(wrongPt.headers).toEqual({
      ...asRecord(securityHeaders),
      'Content-Security-Policy': csp,
      'Reporting-Endpoints': reportingEndpoints(),
      'Cache-Control': 'public, max-age=0, must-revalidate',
    });
    expect(wrongPt.headers['X-Robots-Tag']).toBe('noindex, nofollow');
  });

  it('opens an address with its page alone: without the landing page /pt is a wrong address, and nothing else changes', () => {
    const [, , route] = vercelConfig({ ...inputs, pathsPt: inputs.pathsPt.filter((path) => path !== '/pt') }).routes;
    const holds = (path: string) => new RegExp(route?.src ?? '').test(path);
    for (const path of ['/pt', '/pt/', '/pt/x', '/pt/404']) expect(holds(path), path).toBe(true);
    expect(holds('/pt/termos')).toBe(false);
  });
});

describe('the files for search engines in the United Kingdom (ADR-0029 Readings of 2026-12-30)', () => {
  it('robots.txt and the sitemaps are outside the UK route, and nothing that only resembles them', () => {
    for (const path of ['/robots.txt', '/sitemap-en.xml', '/sitemap-pt.xml']) {
      expect(ukPage(path), path).toBeUndefined();
    }
    // Both routes leave out the same paths, by the same words in their patterns.
    const exemption = ukRoute.src.slice(0, -'.*$'.length);
    expect(exemption).toContain('robots\\.txt$|sitemap-[a-z]+\\.xml$');
    expect(ukRoutePt.src).toBe(`${exemption}pt(?:/.*)?$`);
    for (const path of [
      '/robots.txt/x',
      '/en/robots.txt',
      '/pt/robots.txt',
      '/robots-txt',
      '/sitemap-en.xml/x',
      '/sitemap',
      '/pt/risk',
    ]) {
      expect(ukPage(path), path).toBe(path.startsWith('/pt/') ? '/pt/not-available' : '/not-available');
    }
  });
});

describe('the rewrites (ADR-0045 §1 and §2)', () => {
  it('send the API paths to the one function, a coin’s history one segment deep, and each app’s paths to its document', () => {
    const routes = APP_ROUTES.join('|');
    expect(config.rewrites).toEqual([
      { source: '/api/(prices|csp-report|history/[^/]+)', destination: '/api' },
      { source: '/data/p/:file([A-Z0-9]+-EUR\\.json)', destination: '/data/prices/:file' },
      { source: `/(${routes})`, destination: '/planner' },
      { source: `/(${routes})/(.*)`, destination: '/planner' },
      { source: '/app/(.*)', destination: '/app' },
    ]);
    expect(APP_ROUTES).toContain('today');
  });

  it('send the record page’s closes path to the same file under /data/prices/, exactly the paths counted there', () => {
    const rewrite = config.rewrites.find(({ source }) => source.startsWith('/data/p/'));
    const counted = COUNTED.find(({ field }) => field === 'prices')?.pattern;
    // The source without its parameter's name is the pattern path-to-regexp makes of it.
    const source = new RegExp(`^${rewrite?.source.replace(':file', '')}$`);
    const paths = ['/data/p/BTC-EUR.json', '/data/p/index.json', '/data/p/EUR-USD.json', '/data/p/btc-EUR.json'];
    for (const path of [...paths, '/data/p/BTC-EUR.json/x', '/data/prices/BTC-EUR.json']) {
      expect(source.test(path), path).toBe(counted?.test(path));
    }
    expect(source.test('/data/p/BTC-EUR.json')).toBe(true);
  });
});

describe('the pages search engines may see (ADR-0045 Deviations of 2026-12-30)', () => {
  /** The X-Robots-Tag values a path answers with, each rule's source as Vercel matches it: anchored at both ends. */
  const tags = (json: VercelJson, path: string) =>
    json.headers
      .filter((rule) => new RegExp(`^${rule.source}$`).test(path))
      .flatMap((rule) => rule.headers.filter((header) => header.key === 'X-Robots-Tag'))
      .map((header) => header.value);
  const NOINDEX = ['noindex, nofollow'];
  const OPEN = ['/en', '/en/pricing'];
  const open = vercelConfig({ ...inputs, openPaths: OPEN });
  /** The doors, the price page and its offers, and the keep pages, which middleware.ts counts (ADR-0063). */
  const COUNTED_PATHS = [
    ...DOOR_SLUGS.flatMap((slug) => [`/en/door/${slug}`, `/pt/door/${slug}.html`]),
    ...['/en/price', '/pt/price', '/en/keep', '/en/keep.html', '/pt/keep', '/pt/keep.html'],
    ...OFFERS.flatMap((offer) => [`/en/price/${offer}`, `/pt/price/${offer}.html`]),
  ];

  it('are none: the committed file is what the code writes with no open page, byte for byte', () => {
    expect(`${JSON.stringify(vercelConfig({ ...inputs, openPaths: [] }), null, 2)}\n`).toBe(committedText);
  });

  it('with no open page every response carries noindex', () => {
    expect(config.headers[0]).toEqual({ source: '/(.*)', headers: securityHeaders });
    for (const path of ['/', '/en', '/pt', '/en/record', '/risk', '/today', '/app', '/robots.txt', ...COUNTED_PATHS]) {
      expect(tags(config, path), path).toEqual(NOINDEX);
    }
  });

  it('both pages for the United Kingdom and the Portuguese page for a wrong address keep it with every built page open, at their files and through the route', () => {
    const everyPage = openPaths(PAGES.map((page) => ({ ...page, search: 'open' })));
    expect(everyPage).toEqual(expect.arrayContaining(['/risk', '/pt/termos']));
    const opened = vercelConfig({ ...inputs, openPaths: everyPage });
    expect(tags(opened, '/risk')).toEqual([]);
    for (const { dest, headers } of opened.routes) {
      for (const path of [dest, `${dest}.html`]) expect(tags(opened, path), path).toEqual(NOINDEX);
      expect(headers['X-Robots-Tag'], dest).toBe(NOINDEX[0]);
    }
  });

  it('with /en and /en/pricing open only those two lose it, at the file too, and /en/price, /en/prices and / keep it', () => {
    for (const path of OPEN.flatMap((each) => [each, `${each}.html`])) expect(tags(open, path), path).toEqual([]);
    for (const path of [
      '/',
      '/index.html',
      '/pt',
      '/en/',
      '/en/prices',
      '/en/pricing/x',
      '/en/pricing-x',
      '/x/en',
      '/en/record',
      '/en/learn',
      '/pt/record',
      '/terms',
      '/pt/termos',
      '/pt/contacto.html',
      '/learn',
      '/today',
      '/planner',
      '/app/holdings',
      '/not-available',
      ...COUNTED_PATHS,
    ]) {
      expect(tags(open, path), path).toEqual(NOINDEX);
    }
  });

  it('with a page open changes nothing but that header', () => {
    expect(open.headers[0]).toEqual({
      source: '/(.*)',
      headers: securityHeaders.filter((header) => header.key !== 'X-Robots-Tag'),
    });
    expect(open.headers.at(-1)).toEqual({
      source: '/((?!(?:en|en/pricing)(?:\\.html)?$).*)',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    });
    expect(open.headers.slice(1, -1)).toEqual(config.headers.slice(1));
    expect(open.routes).toEqual(config.routes);
    expect(open.rewrites).toEqual(config.rewrites);
  });

  // `/` shows the English landing page, and is in the list of open pages with it (site/pages.ts).
  it('with / and /pt open those two lose it, and no other address does', () => {
    const both = vercelConfig({ ...inputs, openPaths: ['/', '/pt'] });
    for (const path of ['/', '/pt', '/pt.html']) expect(tags(both, path), path).toEqual([]);
    for (const path of ['/en', '/pt/record', '/pt/', '/risk', '/today'])
      expect(tags(both, path), path).toEqual(NOINDEX);
  });
});
