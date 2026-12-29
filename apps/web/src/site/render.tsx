// The prerender entry (ADR-0045 §6): `scripts/build.ts` builds this file with `vite build --ssr`,
// imports the result and writes one HTML file per site page, each with the head of `head.ts` and
// no script but the theme script on the offline page and the boot script of the holding-date, record and keep islands. The
// manifest comes from the same build (ADR-0033). The public Learn, country, holding-date and record pages live under /en/
// and render at the build's day (ADR-0045 Deviations of 2026-11-15); the record and keep pages also live under /pt/ in
// pt-PT, each page's prefix giving its language (ADR-0045 Deviations of 2026-12-09). `/` is the English record page in
// place, without a canonical link and out of search (ADR-0045 Deviations of 2026-12-11).

import {
  type CountrySite,
  type LearnSite,
  loadCountrySite,
  loadLearnSite,
  SiteCountryList,
  SiteCountryPage,
  SiteCountryRows,
  SiteHoldingDates,
  SiteHoldingTool,
  SiteLearnIndex,
  SiteModulePage,
  StaticLearn,
} from '@proofofcalm/app/features/learn/site';
import type { KeepCountries, PageCoin } from '@proofofcalm/app/features/record/site';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { countryArgs } from '@proofofcalm/app/lib/countries';
import countryMessages from '@proofofcalm/app/messages/en/countries.json';
import learnMessages from '@proofofcalm/app/messages/en/learn.json';
import type { LearnModuleMeta } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTranslator } from 'use-intl/core';
import { DOOR_SLUGS, OFFERS } from '../../lib/counts/fields';
import { notAvailableHtml } from '../../lib/geo/uk-block';
import { manifest } from '../../lib/pwa/manifest';
import { indexFiles, NOINDEX_PAGES, PUBLIC_INDEXABLE } from '../../lib/site/indexing';
import { LEGAL_PAGES, type LegalSlug, SITE_LINKS, TRANSLATED_LEGAL } from '../../lib/site/pages';
import { type SiteLanguage, SiteLanguageContext, siteTranslator } from '../../lib/site-messages';
import { ContactPage } from './contact';
import { CookiesPage } from './cookies';
import { doorPage, offerPage } from './doors';
import { headAssets, pageHead } from './head';
import { SiteLayout } from './layout';
import { legalTitle } from './legal';
import { NotFoundPage } from './not-found';
import { OfflinePage } from './offline';
import { PrivacyPage } from './privacy';
import { keepCoins, recordCoins, recordPage } from './record';
import { keepCountries, recordKeepPage } from './record-keep';
import { RiskPage } from './risk';
import { TermsPage } from './terms';

export { headAssets };

/**
 * The legal pages in pt-PT, written as `dist/pt/<slug>.html` (ADR-0045 Deviations of 2026-12-11): site pages, not
 * public ones, so they stay out of sitemap.xml and noindex as the English legal pages do; the prefix gives their language.
 */
const PT_LEGAL = TRANSLATED_LEGAL.map((slug) => `pt/${slug}` as const);
type PtLegal = (typeof PT_LEGAL)[number];

/** The pages the build writes, each as `dist/<name>.html`; the UK page is the static 451 (§4). */
export const SITE_PAGES = [
  'index',
  ...LEGAL_PAGES.map((page) => page.slug),
  ...PT_LEGAL,
  '~offline',
  '404',
  'not-available',
] as const;
/**
 * A public page under /en/ or /pt/, written as `dist/<prefix>/<name>.html`: the Learn index and modules, the country
 * list, one page per country by its lower-case code, the holding-date page, the record page and its keep page, and
 * under /pt/ the record page and its keep page alone; in both, one page per counted door and per price offer.
 */
type PublicPage =
  | 'en/learn'
  | `en/learn/${LearnModuleMeta['slug']}`
  | 'en/countries'
  | `en/countries/${string}`
  | 'en/holding-date'
  | 'en/record'
  | 'en/keep'
  | 'pt/record'
  | 'pt/keep'
  | `${'en' | 'pt'}/door/${(typeof DOOR_SLUGS)[number]}`
  | `${'en' | 'pt'}/price/${(typeof OFFERS)[number]}`;
export type SitePage = (typeof SITE_PAGES)[number] | PublicPage;

/**
 * The site pages the service worker precaches (`scripts/bundle-worker.ts`), whose revision is their content: they
 * carry no build date, or every daily rebuild would ship a new worker and an update offer to every installed app.
 */
const PRECACHED: ReadonlySet<SitePage> = new Set(['~offline']);

/**
 * What `scripts/bundle-islands.ts` built: the boot script's fixed text (`BOOT_SCRIPT`, hashed in the CSP) and each
 * island's URL, which the boot script loads from its `data-entry`. Without them the holding-date, record and keep pages are static.
 */
export type SiteIslands = { boot: string; entries: { 'holding-date': string; record: string; keep?: string } };

/** What the public pages read: every Learn module, every listed country at the build's day, the record page's coins, and that day. */
export type SiteData = {
  learn: LearnSite;
  countries: CountrySite;
  coins: readonly PageCoin[];
  /** The coins the keep page writes the record file with: the page's coins and those it no longer lists (`keepCoins`). */
  recordable: readonly PageCoin[];
  /** The countries the keep page writes the record file under. */
  keep: KeepCountries;
  today: CalendarDate;
  islands?: SiteIslands;
};

const TAXES = 'taxes-where-you-live';
const COUNTRY = 'en/countries/';

/** `index` is the dataset's `packages/data/prices/index.json` as the build reads it; without one the page offers no coin. */
export async function loadSiteData(today: CalendarDate, islands?: SiteIslands, index?: unknown): Promise<SiteData> {
  const [learn, countries, keep] = await Promise.all([loadLearnSite(), loadCountrySite(today), keepCountries()]);
  const coins = index === undefined ? [] : recordCoins(index);
  const recordable = index === undefined ? [] : keepCoins(index);
  return { learn, countries, coins, recordable, keep, today, ...(islands !== undefined && { islands }) };
}

/**
 * Every page the build writes: the site pages, the Learn index and one page per module, the country list and one
 * page per listed country, then the holding-date page, the record page and its keep page, in English and then in pt-PT,
 * then the doors and the offers in both.
 */
export function sitePages(data: SiteData): SitePage[] {
  return [
    ...SITE_PAGES,
    'en/learn',
    ...data.learn.modules.map((module) => `en/learn/${module.slug}` as const),
    'en/countries',
    ...data.countries.entries.map((entry) => `${COUNTRY}${entry.code.toLowerCase()}` as const),
    'en/holding-date',
    'en/record',
    'en/keep',
    'pt/record',
    'pt/keep',
    ...(['en', 'pt'] as const).flatMap((prefix) => [
      ...DOOR_SLUGS.map((slug) => `${prefix}/door/${slug}` as const),
      ...OFFERS.map((offer) => `${prefix}/price/${offer}` as const),
    ]),
  ];
}

/** The public pages out of search whatever the switch says, the same list vercel.json's header rules read. */
const neverIndexed = (path: string) => NOINDEX_PAGES.some((page) => page === path);

/** sitemap.xml and robots.txt, only once the public pages may be indexed (lib/site/indexing.ts), without NOINDEX_PAGES. */
export function siteIndexFiles(data: SiteData) {
  const paths = sitePages(data)
    .filter(isPublic)
    .map((name) => `/${name}`)
    .filter((path) => !neverIndexed(path));
  return indexFiles(PUBLIC_INDEXABLE, BRAND.origin, paths);
}

const isPtLegal = (name: SitePage): name is PtLegal => (PT_LEGAL as readonly string[]).includes(name);

function isPublic(name: SitePage): name is PublicPage {
  return (name.startsWith('en/') || name.startsWith('pt/')) && !isPtLegal(name);
}

/** A public page's language, which its prefix gives: pt/ is pt-PT, en/ English. */
const prefixLanguage = (name: PublicPage | PtLegal): 'en' | 'pt-PT' => (name.startsWith('pt/') ? 'pt-PT' : 'en');

type Rendered = {
  title: string | null;
  /** The page's own description; without one, the head's link preview reads the manifest's. */
  description?: string;
  body: ReactNode;
  themeScript?: boolean;
  /** The island the boot script loads at the end of the body. */
  island?: { boot: string; entry: string };
  canonical?: string;
  indexable?: boolean;
};

/**
 * A public page: the site layout, so the footer's disclaimer and Risk link are on it (docs/LEGAL.md §4), around the
 * page's main column. Static: no plan, so no fall line and no live figure; Taxes ends with every country's row, as
 * the app's module does with no plan, and the holding-date page carries the tool, its island loaded by the boot
 * script, whenever the build gives one.
 */
function publicPage(
  name: PublicPage,
  { learn, countries, coins, recordable, keep, today, islands }: SiteData,
): Rendered {
  const page = (content: ReactNode) => (
    <SiteLayout>
      <main id="main">
        <StaticLearn today={today}>{content}</StaticLearn>
      </main>
    </SiteLayout>
  );
  const common = { canonical: `/${name}`, indexable: PUBLIC_INDEXABLE && !neverIndexed(`/${name}`) };
  const language = prefixLanguage(name);
  if (name === 'en/record' || name === 'pt/record') {
    return { ...common, ...recordPage({ countries, coins, recordable, today, islands, language }) };
  }
  if (name === 'en/keep' || name === 'pt/keep')
    return { ...common, ...recordKeepPage({ coins: recordable, keep, islands, language }) };
  const door = DOOR_SLUGS.find((each) => name.endsWith(`/door/${each}`));
  if (door !== undefined) return { ...common, ...doorPage({ slug: door, language }) };
  const offer = OFFERS.find((each) => name.endsWith(`/price/${each}`));
  if (offer !== undefined) return { ...common, ...offerPage({ offer, language }) };
  const t = createTranslator({ locale: 'en', messages: { learn: learnMessages }, namespace: 'learn' });
  const forms = createTranslator({ locale: 'en', messages: { countries: countryMessages }, namespace: 'countries' });
  const { entries, cards, rules } = countries;
  if (name === 'en/learn') {
    return { ...common, title: t('title'), body: page(<SiteLearnIndex modules={learn.modules} links={SITE_LINKS} />) };
  }
  if (name === 'en/countries') {
    return {
      ...common,
      title: t('countries.headTitle'),
      body: page(<SiteCountryList entries={entries} links={SITE_LINKS} />),
    };
  }
  if (name === 'en/holding-date') {
    const tool = islands && (
      <SiteHoldingTool entries={entries} cards={cards} rules={rules} links={SITE_LINKS} today={today} />
    );
    return {
      ...common,
      title: t('holding.title'),
      body: page(
        <SiteHoldingDates entries={entries} cards={cards} links={SITE_LINKS}>
          {tool}
        </SiteHoldingDates>,
      ),
      ...(islands !== undefined && { island: { boot: islands.boot, entry: islands.entries['holding-date'] } }),
    };
  }
  if (name.startsWith(COUNTRY)) {
    const code = name.slice(COUNTRY.length).toUpperCase();
    const card = cards.get(code);
    if (card === undefined) throw new Error(`no listed country ${code}`);
    const holding = rules.get(code);
    return {
      ...common,
      title: t('countries.countryHeadTitle', countryArgs(forms, code)),
      body: page(<SiteCountryPage card={card} holding={holding && { code, rules: holding }} links={SITE_LINKS} />),
    };
  }
  const slug = name.slice('en/learn/'.length);
  const module = learn.modules.find((candidate) => candidate.slug === slug);
  const Body = learn.bodies.get(slug);
  if (module === undefined || Body === undefined) throw new Error(`no public Learn module ${slug}`);
  // Taxes describes the app with a plan (docs/CONTENT-STYLE.md §1 rule 10): the page says so before its first section,
  // in the site's own words, so the module's text stays as reviewed.
  const taxes =
    slug === TAXES
      ? {
          lead: <p className="text-16">{t('module.taxSiteLead')}</p>,
          after: <SiteCountryRows entries={entries} links={SITE_LINKS} />,
        }
      : {};
  return {
    ...common,
    title: module.title,
    body: page(
      <SiteModulePage module={module} Body={Body} falls={learn.falls} today={today} links={SITE_LINKS} {...taxes} />,
    ),
  };
}

/** The legal pages other than Risk, which reads the site data (docs/LEGAL.md §5). */
const LEGAL_BODIES: Record<Exclude<LegalSlug, 'risk'>, () => ReactNode> = {
  terms: TermsPage,
  privacy: PrivacyPage,
  cookies: CookiesPage,
  contact: ContactPage,
};

const legal = (slug: Exclude<LegalSlug, 'risk'>, language: SiteLanguage): Rendered => {
  const Body = LEGAL_BODIES[slug];
  return {
    title: legalTitle(slug, language),
    body: (
      <SiteLayout>
        <Body />
      </SiteLayout>
    ),
  };
};

/**
 * The Risk disclosure (docs/LEGAL.md §5): its dated falls are the cycles file's rows the Learn pages read. Its falls
 * paragraph points at the table ("Each row below…"), so the page is never built without rows.
 */
function risk({ learn, today }: SiteData, language: SiteLanguage): Rendered {
  if (learn.falls.length === 0) throw new Error('risk needs the falls of the cycles file');
  return {
    title: legalTitle('risk', language),
    body: (
      <SiteLayout>
        <RiskPage falls={learn.falls} today={today} />
      </SiteLayout>
    ),
  };
}

/**
 * `/`: the English record page in place, the document of /en/record but for the canonical link, which names
 * /en/record alone; out of search whatever PUBLIC_INDEXABLE says, as vercel.json's header keeps it.
 */
function home({ countries, coins, recordable, today, islands }: SiteData): Rendered {
  return { ...recordPage({ countries, coins, recordable, today, islands, language: 'en' }), indexable: false };
}

function page(
  name: Exclude<(typeof SITE_PAGES)[number], 'index' | 'not-available' | 'risk' | PtLegal>,
  language: SiteLanguage,
): Rendered {
  switch (name) {
    case '~offline':
      // Served by the worker in place of the app: no footer, as the Next host had it, and the theme
      // script, so a session that chose a theme keeps it offline (docs/DESIGN.md §3).
      return { title: siteTranslator('offline', language)('title'), body: <OfflinePage />, themeScript: true };
    case '404':
      return {
        title: siteTranslator('notFound', language)('title'),
        body: (
          <SiteLayout>
            <NotFoundPage />
          </SiteLayout>
        ),
      };
    default:
      return legal(name, language);
  }
}

/**
 * The whole document of one site page; `assets` are the tags `headAssets` read from the built planner.html, and
 * `data` what the public pages read (`loadSiteData`).
 */
export function renderSitePage(
  name: SitePage,
  assets: readonly string[],
  data?: SiteData,
  asked?: SiteLanguage,
): string {
  // A public page's prefix gives its language, and it has no other (ADR-0045, the Deviations of 2026-11-18 and
  // 2026-12-09), as a pt-PT legal page's does (2026-12-11), and `/` is English alone; every other site page is English
  // unless asked for in another language.
  const language = isPublic(name) || isPtLegal(name) ? prefixLanguage(name) : name === 'index' ? 'en' : (asked ?? 'en');
  if (asked !== undefined && asked !== language) throw new Error(`${name} has no ${asked} page`);
  if (name === 'not-available') return notAvailableHtml(language);
  // The public pages, the home page and the Risk disclosure read the site data; the other pages read nothing.
  const fromData = (render: (loaded: SiteData) => Rendered) => {
    if (data === undefined) throw new Error(`${name} renders from the loaded site data`);
    return render(data);
  };
  let rendered: Rendered;
  if (isPublic(name)) rendered = fromData((loaded) => publicPage(name, loaded));
  else if (name === 'index') rendered = fromData(home);
  else if (name === 'risk') rendered = fromData((loaded) => risk(loaded, language));
  else if (isPtLegal(name)) rendered = legal(name.slice('pt/'.length) as (typeof TRANSLATED_LEGAL)[number], language);
  else rendered = page(name, language);
  const { title, description, body, themeScript = false, canonical, indexable = false, island } = rendered;
  return [
    '<!doctype html>',
    `<html lang="${language}" data-look="planner">`,
    '<head>',
    pageHead({
      title,
      assets,
      themeScript,
      indexable,
      language,
      ...(description !== undefined && { description }),
      ...(canonical !== undefined && { canonical }),
      ...(data !== undefined && !PRECACHED.has(name) && { buildDate: data.today }),
    }),
    '</head>',
    '<body>',
    renderToStaticMarkup(<SiteLanguageContext value={language}>{body}</SiteLanguageContext>),
    // Last in the body, so the page paints before the island loads; the entry is a hashed path the build wrote.
    ...(island === undefined ? [] : [`<script data-entry="${island.entry}">${island.boot}</script>`]),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** `dist/manifest.webmanifest`. */
export function manifestJson(): string {
  return `${JSON.stringify(manifest(), null, 2)}\n`;
}
