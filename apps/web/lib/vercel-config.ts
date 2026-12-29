// apps/web/vercel.json as a function of the code (ADR-0045 §1, §3 and §4): the eight security headers,
// the hashed CSP, the UK route and the rewrites to the planner's document, the API function and the closes. The file is
// static JSON that Vercel reads before the build, so `scripts/vercel-config.ts --write` regenerates it
// and `vercel-config.test.ts` fails when the committed copy drifts. Plain `node` loads this module.
import { DOCUMENTS } from './documents.ts';
import { BLOCKED_COUNTRIES, BLOCKED_STATUS, COUNTRY_HEADER } from './geo/rules.ts';
import { buildCsp, reportingEndpoints } from './security/csp.ts';
import { NOINDEX_HEADER, securityHeaders } from './security/headers.ts';
import { NOINDEX_PAGES, PUBLIC_PREFIXES } from './site/indexing.ts';

export type VercelInputs = {
  /** `sha256-…` of THEME_BEFORE_PAINT. */
  themeHash: string;
  /** `sha256-…` of BOOT_SCRIPT. */
  bootHash: string;
  /** `sha256-…` of NOT_AVAILABLE_STYLE. */
  notAvailableStyleHash: string;
  /** The app's routes, rewritten to the planner's document: APP_ROUTES. */
  appRoutes: readonly string[];
  /** The legal pages' paths, reachable from the UK: LEGAL_PAGES. */
  legalPaths: readonly string[];
  /** security.txt, reachable from the UK: SECURITY_TXT_PATH. */
  securityTxtPath: string;
  /** Whether the public pages under PUBLIC_PREFIXES may be indexed: PUBLIC_INDEXABLE. */
  indexable: boolean;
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
    has: HeaderCondition[];
    dest: string;
    status: number;
    caseSensitive: true;
    headers: Record<string, string>;
  }[];
  headers: { source: string; headers: Header[] }[];
  rewrites: { source: string; destination: string }[];
};

/**
 * The requests that are not documents: the API, the build's assets, the workers, the icons and the OG
 * image, which is the mark alone, the image of the legal pages' cards that a UK crawler may read.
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
];
/** With `cleanUrls`, Vercel serves dist/not-available.html here (the ADR's Deviations). */
const NOT_AVAILABLE = '/not-available';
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
  // Exempt from the block: the legal pages and security.txt, with or without a trailing slash, as
  // isExemptPath reads them, and what is not a document. Case matters, as it does for isExemptPath.
  const exempt = [...inputs.legalPaths, inputs.securityTxtPath].map((path) => escapeRegExp(slug(path)));
  const blocked = `^/(?!(?:${exempt.join('|')})/?$|${NOT_DOCUMENTS.join('|')}).*$`;
  const appRoutes = inputs.appRoutes.join('|');
  // Once the public pages may be indexed, every response but theirs keeps the noindex header, `/` included.
  const everyResponse = inputs.indexable
    ? securityHeaders.filter((header) => header.key !== NOINDEX_HEADER.key)
    : securityHeaders;
  // The pages that are never indexed keep the header at their clean URL and at the file the build writes for it.
  const neverIndexed = NOINDEX_PAGES.map((path) => escapeRegExp(slug(path))).join('|');
  const publicPages = PUBLIC_PREFIXES.map((prefix) => escapeRegExp(slug(prefix))).join('|');
  const notPublic = inputs.indexable
    ? [
        { source: `/((?!${publicPages}).*)`, headers: [{ ...NOINDEX_HEADER }] },
        { source: `/((?:${neverIndexed})(?:\\.html)?)`, headers: [{ ...NOINDEX_HEADER }] },
      ]
    : [];

  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: 'vite',
    buildCommand: 'pnpm run build',
    outputDirectory: 'dist',
    regions: ['fra1'],
    cleanUrls: true,
    trailingSlash: false,
    routes: [
      {
        src: blocked,
        has: [{ type: 'header', key: COUNTRY_HEADER, value: BLOCKED_COUNTRIES.join('|') }],
        dest: NOT_AVAILABLE,
        status: BLOCKED_STATUS,
        caseSensitive: true,
        headers: Object.fromEntries(
          [...securityHeaders, ...policyHeaders, { key: 'Cache-Control', value: 'no-store' }].map(({ key, value }) => [
            key,
            value,
          ]),
        ),
      },
    ],
    headers: [
      { source: '/(.*)', headers: everyResponse.map(({ key, value }) => ({ key, value })) },
      {
        source: `/((?!${['\\.well-known/', 'manifest\\.webmanifest$', ...NOT_DOCUMENTS].join('|')}).*)`,
        headers: policyHeaders,
      },
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/serwist/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }] },
      // The reference closes keep their names from one refresh to the next, so the CDN revalidates them by
      // ETag on every request (ADR-0045, Deviations of 2026-12-01); the build writes them only once published.
      { source: '/data/prices/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      // The same files at the path the counting middleware counts (lib/counts/fields.ts).
      { source: '/data/p/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      ...notPublic,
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
