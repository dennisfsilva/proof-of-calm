// apps/web/vercel.json as a function of the code (ADR-0045 §1, §3 and §4): the eight security headers,
// the hashed CSP, the UK routes, the route for a wrong address under /pt and the rewrites to the planner's document, the
// API function and the closes. The file is static JSON that Vercel reads before the build, so
// `scripts/vercel-config.ts --write` regenerates it and `vercel-config.test.ts` fails when the committed copy drifts.
// Plain `node` loads this module.
import { DOCUMENTS } from './documents.ts';
import { BLOCKED_COUNTRIES, BLOCKED_STATUS, COUNTRY_HEADER } from './geo/rules.ts';
import { buildCsp, reportingEndpoints } from './security/csp.ts';
import { NOINDEX_HEADER, securityHeaders } from './security/headers.ts';

export type VercelInputs = {
  /** `sha256-…` of THEME_BEFORE_PAINT. */
  themeHash: string;
  /** `sha256-…` of BOOT_SCRIPT. */
  bootHash: string;
  /** `sha256-…` of NOT_AVAILABLE_STYLE. */
  notAvailableStyleHash: string;
  /** The app's routes, rewritten to the planner's document: APP_ROUTES. */
  appRoutes: readonly string[];
  /** The legal pages' paths, reachable from the UK: LEGAL_PATHS. */
  legalPaths: readonly string[];
  /** security.txt, reachable from the UK: SECURITY_TXT_PATH. */
  securityTxtPath: string;
  /** The addresses search engines may see: `openPaths` of the table of pages (site/pages.ts). */
  openPaths: readonly string[];
  /** Every address under /pt that answers: the built pages' (site/pages.ts) and OLD_PATHS_PT (site/old-pages.ts). */
  pathsPt: readonly string[];
};

type Header = { key: string; value: string };
type HeaderCondition = { type: 'header'; key: string; value: string };

export type VercelJson = {
  $schema: string;
  framework: 'vite';
  buildCommand: string;
  outputDirectory: string;
  regions: string[];
  cleanUrls: true;
  trailingSlash: false;
  routes: {
    src: string;
    has?: HeaderCondition[];
    dest: string;
    status: number;
    caseSensitive: true;
    headers: Record<string, string>;
  }[];
  headers: { source: string; headers: Header[] }[];
  rewrites: { source: string; destination: string }[];
};

/**
 * The requests that are not documents: the API, the build's assets, the workers, the icons, the OG
 * image, which is the mark alone, the image of the legal pages' cards that a UK crawler may read, and the
 * files for search engines, since a refused robots.txt is read as no rules at all (ADR-0029, Readings).
 */
const NOT_DOCUMENTS = [
  'api/',
  'assets/',
  'icons/',
  'sw\\.js$',
  'serwist/',
  'favicon\\.',
  'apple-touch-icon\\.png$',
  'og\\.png$',
  'robots\\.txt$',
  'sitemap-[a-z]+\\.xml$',
];
/** With `cleanUrls`, Vercel serves dist/not-available.html here (the ADR's Deviations). */
const NOT_AVAILABLE = '/not-available';
/** dist/pt/404.html. Vercel answers a path that matches nothing with the root's 404.html alone. */
const NOT_FOUND_PT = '/pt/404';
/** `/pt` and everything under it, and not `/ptx`. */
const UNDER_PT = 'pt(?:/.*)?';
const API_FUNCTION = '/api';
/** A coin's history is one path segment deeper; the handler checks the segment against the allow-list. */
const API_PATHS = ['prices', 'csp-report', 'history/[^/]+'];

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slug = (path: string) => path.replace(/^\//, '');

export function vercelConfig(inputs: VercelInputs): VercelJson {
  const csp = buildCsp({
    development: false,
    https: true,
    scriptHashes: [inputs.themeHash, inputs.bootHash],
    styleHashes: [inputs.notAvailableStyleHash],
  });
  const policyHeaders: Header[] = [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'Reporting-Endpoints', value: reportingEndpoints() },
  ];
  const routeHeaders = (cacheControl: string) =>
    Object.fromEntries(
      [...securityHeaders, ...policyHeaders, { key: 'Cache-Control', value: cacheControl }].map(({ key, value }) => [
        key,
        value,
      ]),
    );
  // Exempt from the block: the legal pages and security.txt, with or without a trailing slash, as
  // isExemptPath reads them, and what is not a document. Case matters, as it does for isExemptPath.
  const exempt = [...inputs.legalPaths, inputs.securityTxtPath].map((path) => escapeRegExp(slug(path)));
  const exemption = `(?!(?:${exempt.join('|')})/?$|${NOT_DOCUMENTS.join('|')})`;
  const notAvailable = (paths: string, dest: string): VercelJson['routes'][number] => ({
    src: `^/${exemption}${paths}$`,
    has: [{ type: 'header', key: COUNTRY_HEADER, value: BLOCKED_COUNTRIES.join('|') }],
    dest,
    status: BLOCKED_STATUS,
    caseSensitive: true,
    headers: routeHeaders('no-store'),
  });
  // A route answers before the build's files, so this one names every address under /pt that exists and leaves it alone.
  const existing = inputs.pathsPt.map((path) => escapeRegExp(slug(path))).join('|');
  const wrongPt: VercelJson['routes'][number] = {
    src: `^/(?!(?:${existing})/?$)${UNDER_PT}$`,
    dest: NOT_FOUND_PT,
    status: 404,
    caseSensitive: true,
    headers: routeHeaders('public, max-age=0, must-revalidate'),
  };
  const appRoutes = inputs.appRoutes.join('|');
  // Once a page is open, the noindex header leaves the rule for every path and goes to every path but the open ones,
  // each matched whole, at its clean address and at the file the build writes for it.
  const open = inputs.openPaths.map((path) => escapeRegExp(slug(path))).join('|');
  const everyResponse =
    inputs.openPaths.length > 0
      ? securityHeaders.filter((header) => header.key !== NOINDEX_HEADER.key)
      : securityHeaders;
  const notOpen =
    inputs.openPaths.length > 0
      ? [{ source: `/((?!(?:${open})(?:\\.html)?$).*)`, headers: [{ ...NOINDEX_HEADER }] }]
      : [];

  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: 'vite',
    buildCommand: 'pnpm run build',
    outputDirectory: 'dist',
    regions: ['fra1'],
    cleanUrls: true,
    trailingSlash: false,
    // The first route that holds a request answers it, so Portuguese stands before the page of every other path, and
    // both pages for the United Kingdom before the one for a wrong address.
    routes: [notAvailable(UNDER_PT, `/pt${NOT_AVAILABLE}`), notAvailable('.*', NOT_AVAILABLE), wrongPt],
    headers: [
      { source: '/(.*)', headers: everyResponse.map(({ key, value }) => ({ key, value })) },
      {
        source: `/((?!${['\\.well-known/', 'manifest\\.webmanifest$', ...NOT_DOCUMENTS].join('|')}).*)`,
        headers: policyHeaders,
      },
      // Another site's link preview may load the picture; a later rule's value for a header takes an earlier one's place.
      { source: '/og.png', headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }] },
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/serwist/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      // The reference closes keep their names from one refresh to the next, so the CDN revalidates them by
      // ETag on every request (ADR-0045, Deviations of 2026-12-01); the build writes them only once published.
      { source: '/data/prices/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      // The same files at the path the counting middleware counts (lib/counts/fields.ts).
      { source: '/data/p/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      ...notOpen,
    ],
    rewrites: [
      { source: `/api/(${API_PATHS.join('|')})`, destination: API_FUNCTION },
      // The record page fetches a coin's closes here, where the counting middleware sees it (ADR-0063); no file
      // lives under /data/p/, so the rewrite answers with the same file under /data/prices/.
      { source: '/data/p/:file([A-Z0-9]+-EUR\\.json)', destination: '/data/prices/:file' },
      { source: `/(${appRoutes})`, destination: DOCUMENTS.planner.path },
      { source: `/(${appRoutes})/(.*)`, destination: DOCUMENTS.planner.path },
      // The new app beside the planner: its own path answers with its file, and everything below it is rewritten.
      { source: `${DOCUMENTS.app.path}/(.*)`, destination: DOCUMENTS.app.path },
    ],
  };
}
