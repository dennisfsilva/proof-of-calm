// The legal pages that exist at launch (docs/LEGAL.md §5). They stay reachable for visitors the UK
// block turns away (ADR-0029), so the proxy and the not-available page read the list from here.
import type { SiteLinks } from '@proofofcalm/app/features/learn/site';

export const LEGAL_PAGES = [
  { slug: 'terms', path: '/terms' },
  { slug: 'privacy', path: '/privacy' },
  { slug: 'risk', path: '/risk' },
  { slug: 'cookies', path: '/cookies' },
  { slug: 'contact', path: '/contact' },
] as const;

export type LegalSlug = (typeof LEGAL_PAGES)[number]['slug'];

/**
 * The legal pages also written in pt-PT, at `/pt/<slug>` (ADR-0045 Deviations of 2026-12-11); Risk stays at `/risk`,
 * in English, for every language.
 */
export const TRANSLATED_LEGAL = ['terms', 'privacy', 'cookies', 'contact'] as const;

/** A legal page's path in a language: under `/pt/` for pt-PT where the page is translated, otherwise its own. */
export function legalPath(slug: LegalSlug, language: string): string {
  const translated = (TRANSLATED_LEGAL as readonly string[]).includes(slug);
  return language === 'pt-PT' && translated ? `/pt/${slug}` : `/${slug}`;
}

/** Every legal page's path, the English ones and the pt-PT ones, which the UK block leaves open (ADR-0029). */
export const LEGAL_PATHS: readonly string[] = [
  ...LEGAL_PAGES.map((page) => page.path),
  ...TRANSLATED_LEGAL.map((slug) => `/pt/${slug}`),
];

/**
 * The public pages' paths under `/en/` (docs/GROWTH.md §2.6), which the static Learn pages link with plain
 * anchors. Each resolves to a page the build prerenders (`src/site/render.tsx`): the Learn index and its
 * modules, the country list and one page per country, and the holding-date page, which has no tool yet.
 */
export const SITE_LINKS: SiteLinks = {
  learn: '/en/learn',
  module: (slug) => `/en/learn/${slug}`,
  countries: '/en/countries',
  country: (code) => `/en/countries/${code.toLowerCase()}`,
  holding: '/en/holding-date',
};

/** The public repository, which the record page's trust block links as its source code. */
export const SOURCE_URL = 'https://github.com/dennisfsilva/proof-of-calm';

/** RFC 9116; served from public/ and outside the proxy's matcher. */
export const SECURITY_TXT_PATH = '/.well-known/security.txt';
