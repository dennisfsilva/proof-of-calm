// The prerender entry (ADR-0045 §6): `scripts/build.ts` builds this file with `vite build --ssr`,
// imports the result and writes one HTML file per site page, each with the head of `head.ts` and
// no script but the theme script on the offline page and the boot script of the holding-date, record, keep and
// print islands. The manifest comes from the same build (ADR-0033). The public Learn, country, holding-date and record pages live under /en/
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
import { type LearnModuleMeta, loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import type { ReactNode } from 'react';
import { createTranslator } from 'use-intl/core';
import { DOOR_SLUGS, OFFERS } from '../../lib/counts/fields';
import { notAvailableHtml } from '../../lib/geo/uk-block';
import { manifest } from '../../lib/pwa/manifest';
import type { IndexFile } from '../../lib/site/indexing';
import { SITE_LINKS } from '../../lib/site/old-pages';
import { openingDayFiles } from '../../lib/site/opening';
import {
  type BuiltPage,
  type BuiltPath,
  type LegalSlug,
  openPaths,
  PAGES,
  type PageLanguage,
  pageLink,
} from '../../lib/site/pages';
import { type SiteLanguage, siteTranslator } from '../../lib/site-messages';
import { AnswerPage } from './answer';
import { ContactPage } from './contact';
import { CookiesPage } from './cookies';
import { type Rendered, type SiteAssets, siteDocument } from './document';
import { doorPage, offerPage } from './doors';
import { GuidePage, guideDescription } from './guide';
import { type Guides, readGuides } from './guides';
import { headAssets } from './head';
import { KeepPage } from './keep';
import { SiteLayout } from './layout';
import { legalValues } from './legal';
import { notFound, offline } from './plain-pages';
import { PrivacyPage } from './privacy';
import { keepCoins, recordCoins, recordPage } from './record';
import { keepCountries, recordKeepPage } from './record-keep';
import { RiskPage } from './risk';
import { TermsPage } from './terms';

export { headAssets };

type FileName<Path> = Path extends `/${infer Name}` ? Name : never;
/** The page of the table each file holds, the English files and then the pt-PT ones, named by their addresses. */
const BUILT = new Map<string, BuiltPage>(
  (['en', 'pt-PT'] as const).flatMap((language) =>
    PAGES.flatMap(({ name }) => {
      const path = pageLink(name, language);
      return path === null ? [] : [[path.slice(1), name as BuiltPage] as const];
    }),
  ),
);

/**
 * The pages the build writes, each as `dist/<name>.html`; the UK page is the static 451 (§4). Vercel answers a wrong
 * address with `404.html`, and one under /pt with `pt/404.html` through a route of its own (lib/vercel-config.ts).
 */
export const SITE_PAGES = [
  'index',
  ...([...BUILT.keys()] as FileName<BuiltPath>[]),
  '~offline',
  '404',
  'pt/404',
  'not-available',
  'pt/not-available',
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
 * island's URL, which the boot script loads from its `data-entry`. Without them their pages are static. `print` is
 * What to keep's; `keep` belongs to "Keep this record".
 */
export type SiteIslands = {
  boot: string;
  entries: { 'holding-date': string; record: string; keep?: string; print?: string };
};

/** What the public pages read: every Learn module, every listed country at the build's day, the record page's coins, and that day. */
export type SiteData = {
  learn: LearnSite;
  countries: CountrySite;
  coins: readonly PageCoin[];
  /** The coins the keep page writes the record file with: the page's coins and those it no longer lists (`keepCoins`). */
  recordable: readonly PageCoin[];
  /** The countries the keep page writes the record file under. */
  keep: KeepCountries;
  /** The day the Portuguese country profile was last reviewed, which the page What to keep says. */
  reviewed: CalendarDate;
  /** The guide to tax in each language it is written in: both, or none while its text is not in the repository. */
  guides: Guides;
  today: CalendarDate;
  islands?: SiteIslands;
};

const TAXES = 'taxes-where-you-live';
const COUNTRY = 'en/countries/';

/**
 * `index` is the dataset's `packages/data/prices/index.json` as the build reads it; without one the page offers no coin.
 * `files` are the guide's texts by path (scripts/guide-files.ts); without them a guide that is built stops the build.
 */
export async function loadSiteData(
  today: CalendarDate,
  islands?: SiteIslands,
  index?: unknown,
  files: Record<string, string> = {},
): Promise<SiteData> {
  const [learn, countries, keep, portugal] = await Promise.all([
    loadLearnSite(),
    loadCountrySite(today),
    keepCountries(),
    loadProfile('PT'),
  ]);
  if (portugal === null) throw new Error('no country profile for Portugal');
  const reviewed = portugal.status.lastReviewed as CalendarDate;
  const coins = index === undefined ? [] : recordCoins(index);
  const recordable = index === undefined ? [] : keepCoins(index);
  const island = islands !== undefined && { islands };
  return { learn, countries, coins, recordable, keep, reviewed, guides: readGuides(files), today, ...island };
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

/** A page under /en/ or /pt/, whose prefix gives its language. */
const prefixed = (name: SitePage) => name.startsWith('en/') || name.startsWith('pt/');
const prefixLanguage = (name: SitePage): 'en' | 'pt-PT' => (name.startsWith('pt/') ? 'pt-PT' : 'en');
/** Not a page of the table, nor the UK page or the one for a wrong address, which have a prefix and no address of their own. */
export const isPublic = (name: SitePage): name is PublicPage =>
  prefixed(name) && !BUILT.has(name) && name !== 'pt/404' && name !== 'pt/not-available';

/** The addresses search engines may see, the list vercel.json's header rule reads (lib/site/pages.ts). */
const OPEN = openPaths(PAGES);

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
  const common = { canonical: `/${name}` };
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

/** A legal page in the public site's look, titled by its short name (docs/UX.md §3). */
const inSiteLook = (page: LegalSlug, language: PageLanguage, description: string, body: ReactNode): Rendered => ({
  title: siteTranslator('legal', language)(`names.${page}`),
  description,
  look: 'site',
  page,
  body,
});

/** An answer to the question about shares and ETFs, which is in Portuguese alone. */
const answered = (answer: 'yes' | 'no'): Rendered => {
  const t = siteTranslator('question', 'pt-PT');
  const body = <AnswerPage answer={answer} />;
  return {
    title: t('answer.title'),
    description: t('answer.description'),
    look: 'site',
    page: `answer-${answer}`,
    body,
  };
};

type Look = (language: PageLanguage, data?: SiteData) => Rendered;
/**
 * The pages of the table that are built, in the public site's look: in Portuguese and in English, with no German. The
 * guide and the two answers may have a row here without being built, so that they come and leave by the table alone.
 */
const SITE_LOOK: Record<BuiltPage, Look> & Partial<Record<'guide' | 'answer-yes' | 'answer-no', Look>> = {
  keep: (language, data) => {
    if (data === undefined) throw new Error('keep renders from the loaded site data');
    const t = siteTranslator('keep', language);
    const body = <KeepPage language={language} reviewed={data.reviewed} />;
    const { boot, entries } = data.islands ?? {};
    const island = boot !== undefined && entries?.print !== undefined && { island: { boot, entry: entries.print } };
    return { title: t('title'), description: t('description'), look: 'site', page: 'keep', body, ...island };
  },
  guide: (language, data) => {
    const guide = data?.guides[language];
    if (guide === undefined)
      throw new Error(`the guide is built and has no text in ${language} (packages/content/guides)`);
    const body = <GuidePage guide={guide} language={language} />;
    return { title: guide.title, description: guideDescription(guide), look: 'site', page: 'guide', body };
  },
  'answer-yes': () => answered('yes'),
  'answer-no': () => answered('no'),
  terms: (language) =>
    inSiteLook('terms', language, siteTranslator('legal', language)('terms.lead', legalValues()), <TermsPage />),
  privacy: (language) =>
    inSiteLook('privacy', language, siteTranslator('legal', language)('privacy.lead', legalValues()), <PrivacyPage />),
  // Its falls are the cycles file's rows the Learn pages read, and its first section speaks of each row, so it is never
  // built without rows.
  risk: (language, data) => {
    if (data === undefined) throw new Error('risk renders from the loaded site data');
    const { falls } = data.learn;
    if (falls.length === 0) throw new Error('risk needs the falls of the cycles file');
    const description = siteTranslator('legal', language)('risk.description');
    return inSiteLook('risk', language, description, <RiskPage falls={falls} />);
  },
  cookies: (language) =>
    inSiteLook('cookies', language, siteTranslator('legal', language)('cookies.lead'), <CookiesPage />),
  contact: (language) =>
    inSiteLook('contact', language, siteTranslator('legal', language)('contact.description'), <ContactPage />),
};

/**
 * `/`: the English record page in place, the document of /en/record but for the canonical link, which names
 * /en/record alone.
 */
function home({ countries, coins, recordable, today, islands }: SiteData): Rendered {
  return recordPage({ countries, coins, recordable, today, islands, language: 'en' });
}

/**
 * The whole document of one site page; `assets` are the tags `headAssets` read from the built document of each app,
 * and `data` what the public pages read (`loadSiteData`).
 */
export function renderSitePage(name: SitePage, assets: SiteAssets, data?: SiteData, asked?: SiteLanguage): string {
  // A public page's prefix gives its language, and it has no other (ADR-0045, the Deviations of 2026-11-18 and
  // 2026-12-09), as a pt-PT legal page's and the UK page's do, and `/` is English alone; every other site page is
  // English unless asked for in another language.
  const english = name === 'index' || name === 'not-available';
  const language = prefixed(name) ? prefixLanguage(name) : english ? 'en' : (asked ?? 'en');
  if (asked !== undefined && asked !== language) throw new Error(`${name} has no ${asked} page`);
  if (name === 'not-available' || name === 'pt/not-available') return notAvailableHtml(prefixLanguage(name));
  // The public pages, the home page and the Risk disclosure read the site data; the other pages read nothing.
  const fromData = (render: (loaded: SiteData) => Rendered) => {
    if (data === undefined) throw new Error(`${name} renders from the loaded site data`);
    return render(data);
  };
  const built = BUILT.get(name);
  let rendered: Rendered;
  if (isPublic(name)) rendered = fromData((loaded) => publicPage(name, loaded));
  else if (name === 'index') rendered = fromData(home);
  else if (built !== undefined && language !== 'de') rendered = SITE_LOOK[built](language, data);
  else if (name === '~offline') rendered = offline(language);
  // The page for a wrong address has the languages of the public site, so no German.
  else if ((name === '404' || name === 'pt/404') && language !== 'de') rendered = notFound(language);
  else throw new Error(`${name} has no ${language} page`);
  return siteDocument(name, rendered, {
    assets,
    language,
    indexable: OPEN.includes(name === 'index' ? '/' : `/${name}`),
    ...(data !== undefined && !PRECACHED.has(name) && { buildDate: data.today }),
  });
}

/** The calendar files of the day the app opens, which the build writes at the root of `dist/`. */
export function calendarFiles(): readonly IndexFile[] {
  const product = BRAND.name;
  const words = (language: PageLanguage) => {
    const t = siteTranslator('opening', language);
    return { title: t('event.title', { product }), text: t('event.text', { product }) };
  };
  return openingDayFiles({ en: words('en'), 'pt-PT': words('pt-PT') });
}

/** `dist/manifest.webmanifest`. */
export function manifestJson(): string {
  return `${JSON.stringify(manifest(), null, 2)}\n`;
}
