// The UK block of ADR-0029, a static route since ADR-0045 §4: Vercel's geolocation header decides in
// `vercel.json`, and every page except the legal pages and security.txt answers with one plain page,
// `dist/not-available.html` or, under /pt, `dist/pt/not-available.html`, that says why the product is not
// offered there: no app shell, no script, no sign-up and no persuasion. The status is 451, because the reason is legal (RFC 7725).
import { BRAND } from '@proofofcalm/app/lib/brand';
import { LEGAL_PAGES, LEGAL_PATHS, legalPath, SECURITY_TXT_PATH } from '../site/pages';
import { type SiteLanguage, siteTranslator } from '../site-messages';
import { BLOCKED_COUNTRIES, NOT_AVAILABLE_STYLE } from './rules';

// The header, the country, the status and the style live in rules.ts, which vercel.json is written from;
// the tests of this page and of vercel.json read the style from here.
export { NOT_AVAILABLE_STYLE } from './rules';

const BLOCKED = new Set<string>(BLOCKED_COUNTRIES);
const EXEMPT_PATHS = new Set<string>([...LEGAL_PATHS, SECURITY_TXT_PATH]);

export function isBlockedCountry(country: string | null): boolean {
  return country !== null && BLOCKED.has(country.trim().toUpperCase());
}

/** The legal pages and security.txt stay reachable from the UK (ADR-0029); a trailing slash is ignored. */
export function isExemptPath(pathname: string): boolean {
  return EXEMPT_PATHS.has(pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname);
}

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character] ?? character);
}

/** The languages the page stands in: English, and Portuguese for a path under /pt (lib/vercel-config.ts). */
export type NotAvailableLanguage = Extract<SiteLanguage, 'en' | 'pt-PT'>;

/** The page in the other language, named in it. */
const OTHER = {
  en: '<a href="/pt" lang="pt-PT" hreflang="pt-PT">Português</a>',
  'pt-PT': '<a href="/" lang="en" hreflang="en">English</a>',
} as const;

/**
 * The whole page, as the build writes it: why the product is not offered there, the legal pages with a line on each,
 * and one hashed style element. The name is no link, and nothing leads to a tool, a price or the app (ADR-0029).
 */
export function notAvailableHtml(language: NotAvailableLanguage = 'en'): string {
  const t = siteTranslator('unavailable', language);
  const legal = siteTranslator('legal', language);
  const frame = siteTranslator('site', language);
  const product = { product: BRAND.name };
  const links = LEGAL_PAGES.map(({ slug }) => {
    const href = legalPath(slug, language);
    // A legal page this language does not have yet is the English one, and the link says so.
    const english = language !== 'en' && href === legalPath(slug, 'en') ? ' hreflang="en"' : '';
    const name = escapeHtml(legal(`names.${slug}`));
    return `<li><a href="${href}"${english}><b>${name}</b> <span>${escapeHtml(t(`ways.${slug}`, product))}</span></a></li>`;
  });
  return [
    '<!doctype html>',
    `<html lang="${language}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    '<meta name="robots" content="noindex, nofollow">',
    `<title>${escapeHtml(t('title'))}</title>`,
    `<style>${NOT_AVAILABLE_STYLE}</style>`,
    '</head>',
    '<body>',
    `<header><p><img src="/favicon.svg" alt="" width="30" height="30">${escapeHtml(BRAND.name)}</p>`,
    `<nav aria-label="${escapeHtml(frame('frame.language'))}">${OTHER[language]}</nav></header>`,
    '<main id="main">',
    `<h1>${escapeHtml(t('title'))}</h1>`,
    `<p>${escapeHtml(t('lead', product))}</p>`,
    `<nav aria-label="${escapeHtml(legal('siblings'))}"><ul>`,
    ...links,
    '</ul></nav>',
    '</main>',
    `<footer><p>${escapeHtml(frame('frame.foot'))}</p></footer>`,
    '</body>',
    '</html>',
  ].join('\n');
}
