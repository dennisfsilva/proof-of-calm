import { readFileSync } from 'node:fs';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { THEME_BEFORE_PAINT, THEME_BEFORE_PAINT_SHA256 } from '@proofofcalm/app/lib/theme';
import { BOOT_SCRIPT, BOOT_SCRIPT_HASH, sha256 } from '@proofofcalm/config/vite';
import { describe, expect, it } from 'vitest';
import { COUNTED, DOOR_SLUGS, OFFERS } from './counts/fields';
import { isExemptPath, NOT_AVAILABLE_STYLE } from './geo/uk-block';
import { buildCsp, reportingEndpoints } from './security/csp';
import { securityHeaders } from './security/headers';
import { PUBLIC_INDEXABLE } from './site/indexing';
import { LEGAL_PATHS, SECURITY_TXT_PATH } from './site/pages';
import { type VercelJson, vercelConfig } from './vercel-config';

// The hashes recomputed from the texts, not read from the constants the writer uses.
const inputs = {
  themeHash: sha256(THEME_BEFORE_PAINT),
  bootHash: sha256(BOOT_SCRIPT),
  notAvailableStyleHash: sha256(NOT_AVAILABLE_STYLE),
  appRoutes: APP_ROUTES,
  legalPaths: LEGAL_PATHS,
  securityTxtPath: SECURITY_TXT_PATH,
  indexable: PUBLIC_INDEXABLE,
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
const ukRoute = config.routes[0];
if (ukRoute === undefined) throw new Error('no UK route');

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
    ]) {
      expect(source.test(path), path).toBe(false);
    }
  });

  it('holds the two script hashes and the style hash and no nonce', () => {
    expect(csp).toContain(`'${inputs.themeHash}' '${inputs.bootHash}' 'strict-dynamic'`);
    expect(csp).toContain(`style-src 'self' '${inputs.notAvailableStyleHash}'`);
    expect(csp).not.toContain('nonce');
  });

  it('caches the hashed assets for a year and lets both worker paths control the whole origin', () => {
    expect(config.headers.slice(2)).toEqual([
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/serwist/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/data/prices/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      { source: '/data/p/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
    ]);
  });

  it('revalidates the counted closes at /data/p/ as at /data/prices/ and keeps them noindex, indexable or not', () => {
    for (const open of [config, vercelConfig({ ...inputs, indexable: true })]) {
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
    expect(config.routes).toHaveLength(1);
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
    const blocked = new RegExp(ukRoute.src);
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
      '/pt/terms',
      '/pt/privacy/',
      '/pt/cookies',
      '/pt/contact',
      '/pt/risk',
      '/pt/terms/extra',
      '/terms/extra',
      '/Terms',
      '/.well-known/security.txt',
      '/.well-known/security.txt/',
      '/.well-known/other',
      '/data/prices/index.json',
      '/data/prices/BTC-EUR.json',
    ]) {
      expect(blocked.test(path), path).toBe(!isExemptPath(path));
    }
  });

  it('leaves the API, the assets, the workers and the icons alone', () => {
    const blocked = new RegExp(ukRoute.src);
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
      expect(blocked.test(path), path).toBe(false);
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

describe('indexing the public pages (ADR-0045 Deviations of 2026-11-15)', () => {
  const robots = (headers: readonly { key: string }[]) => headers.some((header) => header.key === 'X-Robots-Tag');

  it('is off: the committed file is what the code writes with indexable false, byte for byte', () => {
    expect(PUBLIC_INDEXABLE).toBe(false);
    expect(`${JSON.stringify(vercelConfig({ ...inputs, indexable: false }), null, 2)}
`).toBe(committedText);
  });

  it('once on, drops X-Robots-Tag on /en/* and /pt/* but the never-indexed pages and changes nothing else', () => {
    const open = vercelConfig({ ...inputs, indexable: true });
    expect(open.headers[0]).toEqual({
      source: '/(.*)',
      headers: securityHeaders.filter((header) => header.key !== 'X-Robots-Tag'),
    });
    const noindex = open.headers.filter((rule) => robots(rule.headers));
    expect(noindex).toHaveLength(2);
    expect(noindex[0]).toEqual({
      source: '/((?!en/|pt/).*)',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    });
    expect(noindex[1]?.source.endsWith(')(?:\\.html)?)')).toBe(true);
    const source = new RegExp(`^${noindex[0]?.source}$`);
    for (const path of ['/en/learn', '/en/learn/risk-honestly', '/pt/record'])
      expect(source.test(path), path).toBe(false);
    for (const path of [
      '/',
      '/en',
      '/learn',
      '/learn/risk-honestly',
      '/today',
      '/terms',
      '/planner',
      '/app/holdings',
      '/not-available',
    ]) {
      expect(source.test(path), path).toBe(true);
    }
    expect(open.headers.slice(1, -2)).toEqual(config.headers.slice(1));
    expect(open.routes).toEqual(config.routes);
    expect(open.rewrites).toEqual(config.rewrites);
  });

  // `/` is the English record page in place, without a canonical link (ADR-0045 Deviations of 2026-12-11): it stays
  // out of search whatever the switch says, and /en/record is the address search may index.
  it('keeps / noindex, nofollow with the switch off and on', () => {
    for (const indexable of [false, true]) {
      const rules = vercelConfig({ ...inputs, indexable }).headers;
      for (const path of ['/', '/index.html']) {
        const tags = rules
          .filter((rule) => new RegExp(`^${rule.source}$`).test(path))
          .flatMap((rule) => rule.headers.filter((header) => header.key === 'X-Robots-Tag'))
          .map((header) => header.value);
        expect(tags, `${path} with indexable ${indexable}`).toEqual(['noindex, nofollow']);
      }
    }
  });

  it('once on, keeps X-Robots-Tag on the keep pages, which show only what one tab holds, on every counted page and on the pt-PT legal pages', () => {
    const open = vercelConfig({ ...inputs, indexable: true });
    // Each rule's source as Vercel matches it: anchored at both ends, the groups as regular expressions.
    const tags = (path: string) =>
      open.headers
        .filter((rule) => new RegExp(`^${rule.source}$`).test(path))
        .flatMap((rule) => rule.headers.filter((header) => header.key === 'X-Robots-Tag'))
        .map((header) => header.value);
    // The clean URL and the file the build writes for it.
    for (const path of ['/en/keep', '/en/keep.html', '/pt/keep', '/pt/keep.html'])
      expect(tags(path), path).toEqual(['noindex, nofollow']);
    // The legal pages in pt-PT stay noindex as the English ones do (indexing.ts).
    for (const path of ['/pt/terms', '/pt/privacy.html', '/pt/cookies', '/pt/contact.html'])
      expect(tags(path), path).toEqual(['noindex, nofollow']);
    // The doors, the price page and its offers, which middleware.ts counts (ADR-0063).
    for (const path of [
      ...DOOR_SLUGS.flatMap((slug) => [`/en/door/${slug}`, `/pt/door/${slug}.html`]),
      '/en/price',
      '/pt/price',
      ...OFFERS.flatMap((offer) => [`/en/price/${offer}`, `/pt/price/${offer}.html`]),
    ])
      expect(tags(path), path).toEqual(['noindex, nofollow']);
    for (const path of [
      '/en/door',
      '/en/prices',
      '/en/record',
      '/pt/record',
      '/en/learn',
      '/en/countries/pt',
      '/en/holding-date',
      '/en/keeper',
    ]) {
      expect(tags(path), path).toEqual([]);
    }
  });
});
