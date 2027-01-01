// The head every prerendered site page shares (ADR-0045 §6): the title, the metadata, and the stylesheet and font
// preload copied from the built document of the app whose look the page has, so the pages share its hashed CSS and
// font files. A page in the planner’s look also carries the planner’s manifest and theme colours; one in the look of
// the public site installs nothing (ADR-0071). No script element, except the theme script on the offline page, which
// the worker serves in place of the app (ADR-0045, the deviation of 2026-10-19; docs/DESIGN.md §3).
import { BRAND } from '@proofofcalm/app/lib/brand';
import { THEME_BEFORE_PAINT } from '@proofofcalm/app/lib/theme';
import type { CalendarDate } from '@proofofcalm/core';
import { escapeHtml } from '../../lib/geo/uk-block';
import planner from '../../lib/pwa/brand-colors.json';
import site from '../../lib/site/colours.json';
import { type SiteLanguage, siteTranslator } from '../../lib/site-messages';

/** Which app's stylesheet a page loads: the planner's, or the new app's, which the public site shares. */
export type Look = 'planner' | 'site';

/** The two theme colours of each look, by day and by night. */
const GROUND: Record<Look, readonly [day: string, night: string]> = {
  planner: [planner.light.background, planner.dark.background],
  site: [site.light.ground, site.dark.ground],
};

const FONT_PRELOAD = /<link\b[^>]*\brel="preload"[^>]*\bas="font"[^>]*>/;
const STYLESHEET = /<link\b[^>]*\brel="stylesheet"[^>]*>/;

/**
 * The font preload and the stylesheet link of an app’s built document, in that order; the build fails
 * when either is missing, because the site pages would otherwise render unstyled.
 */
export function headAssets(html: string, file: string): string[] {
  const preload = FONT_PRELOAD.exec(html)?.[0];
  const stylesheet = STYLESHEET.exec(html)?.[0];
  if (preload === undefined) throw new Error(`the built ${file} has no font preload link`);
  if (stylesheet === undefined) throw new Error(`the built ${file} has no stylesheet link`);
  return [preload, stylesheet];
}

/**
 * The page title: `<title> · <product>`, the title alone when the product's name begins it, as the landing page's, or
 * the name alone for a page without a title of its own;
 * `/`, the English record page in place, carries the record page's title.
 */
export function pageTitle(title: string | null): string {
  if (title === null) return BRAND.name;
  return title.startsWith(BRAND.name) ? title : `${title} · ${BRAND.name}`;
}

type PageHead = {
  title: string | null;
  /** The planner’s by default. */
  look?: Look;
  assets: readonly string[];
  /** The offline page alone: the same inline theme script as planner.html, whose hash is in `script-src`. */
  themeScript?: boolean;
  /** The page's own description; without one, the link preview reads the manifest's. */
  description?: string;
  /** The page's path, whose absolute URL the canonical link names. */
  canonical?: string;
  /** The page's path in each language, when it is built in both: each names the other, and English is the default. */
  alternates?: { en: string; pt: string };
  /** False keeps the page out of search with the robots meta, as the X-Robots-Tag header does. */
  indexable: boolean;
  /** The language of the page's words; the link preview's fallback description follows it. */
  language?: SiteLanguage;
  /** The day the build rendered the page at (`SiteData.today`), which the daily rebuild's check reads. */
  buildDate?: CalendarDate;
};

/** The link preview's image, written by `node tools/icons/generate.ts` (docs/DESIGN.md §9). */
const OG_IMAGE = { url: `${BRAND.origin}/og.png`, width: 1200, height: 630 } as const;

/**
 * The link preview: the page's title, its description or the manifest's (no coin named: the note under
 * docs/GROWTH.md §2.1) and the image at its absolute URL, which crawlers require.
 */
function openGraph(title: string | null, description: string): string[] {
  const property = (name: string, content: string | number) =>
    `<meta property="og:${name}" content="${escapeHtml(String(content))}">`;
  return [
    property('title', pageTitle(title)),
    property('description', description),
    property('type', 'website'),
    property('image', OG_IMAGE.url),
    property('image:width', OG_IMAGE.width),
    property('image:height', OG_IMAGE.height),
    '<meta name="twitter:card" content="summary_large_image">',
  ];
}

/** The inner HTML of a site page's head (docs/DESIGN.md §9 for the icons, the OG image and the theme colours). */
export function pageHead(head: PageHead): string {
  const { title, look = 'planner', assets, themeScript = false, description } = head;
  const { canonical, alternates, indexable, language = 'en', buildDate } = head;
  const [day, night] = GROUND[look];
  const address = (path: string) => escapeHtml(`${BRAND.origin}${path}`);
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    ...(themeScript ? [`<script>${THEME_BEFORE_PAINT}</script>`] : []),
    ...(indexable ? [] : ['<meta name="robots" content="noindex, nofollow">']),
    `<title>${escapeHtml(pageTitle(title))}</title>`,
    ...(description === undefined ? [] : [`<meta name="description" content="${escapeHtml(description)}">`]),
    ...(canonical === undefined ? [] : [`<link rel="canonical" href="${address(canonical)}">`]),
    ...(alternates === undefined
      ? []
      : Object.entries({ ...alternates, 'x-default': alternates.en }).map(
          ([hreflang, path]) => `<link rel="alternate" hreflang="${hreflang}" href="${address(path)}">`,
        )),
    ...(buildDate === undefined ? [] : [`<meta name="build-date" content="${escapeHtml(buildDate)}">`]),
    ...openGraph(title, description ?? siteTranslator('manifest', language)('description')),
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">',
    ...(look === 'planner' ? ['<link rel="manifest" href="/manifest.webmanifest">'] : []),
    `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${day}">`,
    `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${night}">`,
    ...assets,
  ].join('\n');
}
