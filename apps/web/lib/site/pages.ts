// The public pages (docs/GROWTH.md §2.6; ADR-0045, Deviations of 2026-12-30): one row for each, with its address in
// each language, the languages it is built in, whether search engines may see it and whether its openings are counted.
// The prerender, the foot, the sitemaps, the header rules, the UK routes and the counts read it, so a page is added by
// adding its row. Plain node loads this module, so it imports nothing.

export type PageLanguage = 'en' | 'pt-PT';

export type PageName =
  | 'landing'
  | 'pricing'
  | 'keep'
  | 'guide'
  | 'answer-yes'
  | 'answer-no'
  | 'help'
  | 'about'
  | 'terms'
  | 'privacy'
  | 'risk'
  | 'cookies'
  | 'contact';

export type PageRow = {
  readonly name: PageName;
  /** Its address in each language. It never changes once the page is open. */
  readonly path: Readonly<Partial<Record<PageLanguage, string>>>;
  /** The languages it is built in; with none its address is reserved: no file, link, sitemap line or UK exemption. */
  readonly built: readonly PageLanguage[];
  /** `never`: the page names the owner, or is one of the two answers about shares and ETFs. */
  readonly search: 'open' | 'waits' | 'never';
  /** A legal page, which visitors from the United Kingdom reach once it is built (ADR-0029). */
  readonly legal: boolean;
  /** Its openings are counted from the day it is built (ADR-0070 item 7; lib/counts/fields.ts). */
  readonly counted: boolean;
};

const BOTH = ['en', 'pt-PT'] as const;
/**
 * Where the two answers about shares and ETFs are built. Emptied, the question, both pages, their counts and what the
 * privacy notice says of them leave together (docs/LEGAL.md §9, L1).
 */
const ANSWERS_BUILT = ['pt-PT'] as const;

const ROWS = [
  {
    name: 'landing',
    path: { en: '/en', 'pt-PT': '/pt' },
    built: BOTH,
    search: 'waits',
    legal: false,
    counted: true,
  },
  {
    name: 'pricing',
    path: { en: '/en/pricing', 'pt-PT': '/pt/preco' },
    built: BOTH,
    search: 'waits',
    legal: false,
    counted: true,
  },
  {
    name: 'keep',
    path: { en: '/en/what-to-keep', 'pt-PT': '/pt/o-que-guardar-para-o-irs' },
    built: BOTH,
    search: 'waits',
    legal: false,
    counted: true,
  },
  {
    name: 'guide',
    path: { en: '/en/crypto-tax-portugal', 'pt-PT': '/pt/irs-cripto' },
    built: BOTH,
    search: 'waits',
    legal: false,
    counted: true,
  },
  {
    name: 'answer-yes',
    path: { 'pt-PT': '/pt/acoes-e-etfs/sim' },
    built: ANSWERS_BUILT,
    search: 'never',
    legal: false,
    counted: true,
  },
  {
    name: 'answer-no',
    path: { 'pt-PT': '/pt/acoes-e-etfs/nao' },
    built: ANSWERS_BUILT,
    search: 'never',
    legal: false,
    counted: true,
  },
  {
    name: 'help',
    path: { en: '/en/help', 'pt-PT': '/pt/ajuda' },
    built: BOTH,
    search: 'waits',
    legal: false,
    counted: false,
  },
  {
    name: 'about',
    path: { en: '/en/about', 'pt-PT': '/pt/sobre' },
    built: BOTH,
    search: 'waits',
    legal: false,
    counted: false,
  },
  {
    name: 'terms',
    path: { en: '/terms', 'pt-PT': '/pt/termos' },
    built: BOTH,
    search: 'never',
    legal: true,
    counted: false,
  },
  {
    name: 'privacy',
    path: { en: '/privacy', 'pt-PT': '/pt/privacidade' },
    built: BOTH,
    search: 'never',
    legal: true,
    counted: false,
  },
  {
    name: 'risk',
    path: { en: '/risk', 'pt-PT': '/pt/risco' },
    built: BOTH,
    search: 'waits',
    legal: true,
    counted: false,
  },
  {
    name: 'cookies',
    path: { en: '/cookies', 'pt-PT': '/pt/cookies' },
    built: BOTH,
    search: 'waits',
    legal: true,
    counted: false,
  },
  {
    name: 'contact',
    path: { en: '/contact', 'pt-PT': '/pt/contacto' },
    built: BOTH,
    search: 'never',
    legal: true,
    counted: false,
  },
] as const satisfies readonly PageRow[];

export const PAGES: readonly PageRow[] = ROWS;

/** A page's address in a language, built or not; null where it has none. */
export function pagePath(name: PageName, language: PageLanguage): string | null {
  return PAGES.find((page) => page.name === name)?.path[language] ?? null;
}

/** The address to link a page at; null while it is not built in that language. */
export function pageLink(name: PageName, language: PageLanguage): string | null {
  const built = PAGES.some((page) => page.name === name && page.built.includes(language));
  return built ? pagePath(name, language) : null;
}

/** The addresses of the pages built in a language, in the order of the table. */
export function builtPaths(language: PageLanguage): readonly string[] {
  return PAGES.flatMap(({ name }) => pageLink(name, language) ?? []);
}

/**
 * Whether the landing page is the site's front page. It turns true in the pull request that puts that page at `/`, which
 * the owner merges, and from then on every link to the front page leads to it.
 */
export const FRONT_IS_LANDING: boolean = false;

/**
 * The page a language's name and Home lead to: its record page, which in English is `/` (ADR-0045, Deviations of
 * 2026-12-09), and its landing page once that is the front page. German, set aside (ADR-0061), has the English one.
 */
export function frontPage(language: string, isLanding = FRONT_IS_LANDING): string {
  const portuguese = language === 'pt-PT';
  const landing = isLanding ? pageLink('landing', portuguese ? 'pt-PT' : 'en') : null;
  return landing ?? (portuguese ? '/pt/record' : '/');
}

/** One of the two answers about shares and ETFs: an opening is counted as an answer, so search never leads there. */
export const isAnswer = (page: PageRow): boolean => page.name === 'answer-yes' || page.name === 'answer-no';

/** The proper addresses of the open pages of one language, which its sitemap lists. */
export function openAddresses(pages: readonly PageRow[], language: PageLanguage): readonly string[] {
  return pages
    .filter((page) => page.search === 'open' && !isAnswer(page) && page.built.includes(language))
    .flatMap((page) => page.path[language] ?? []);
}

/**
 * Every address search engines may see, which the X-Robots-Tag header and the robots meta both follow. `/` is one
 * once the English landing page is: it shows that page, whose proper address stays `/en` (docs/UX.md §12).
 */
export function openPaths(pages: readonly PageRow[]): readonly string[] {
  const landing = pages.filter((page) => page.name === 'landing');
  return [
    ...(openAddresses(landing, 'en').length > 0 ? ['/'] : []),
    ...openAddresses(pages, 'en'),
    ...openAddresses(pages, 'pt-PT'),
  ];
}

type BuiltRow = Exclude<(typeof ROWS)[number], { built: readonly [] }>;
type PathOf<Row> = Row extends { path: infer Paths } ? Paths[keyof Paths] : never;
/** The pages built today, and their addresses. */
export type BuiltPage = BuiltRow['name'];
export type BuiltPath = PathOf<BuiltRow>;

type LegalRow = Extract<(typeof ROWS)[number], { legal: true }>;
export type LegalSlug = LegalRow['name'];

/** The legal pages (docs/LEGAL.md §5) at their English addresses, which every one of them has. */
export const LEGAL_PAGES = ROWS.filter((page): page is LegalRow => page.legal).map((page) => ({
  slug: page.name,
  path: page.path.en,
}));

/** A legal page's address in a language: the page built in pt-PT for pt-PT, otherwise the English one. */
export function legalPath(slug: LegalSlug, language: string): string {
  const path = (language === 'pt-PT' ? pageLink(slug, 'pt-PT') : null) ?? pagePath(slug, 'en');
  if (path === null) throw new Error(`${slug} has no address in English`);
  return path;
}

/** Every built legal page's address, the English ones and then the pt-PT ones, which the UK block leaves open (ADR-0029). */
export const LEGAL_PATHS: readonly string[] = (['en', 'pt-PT'] as const).flatMap((language) =>
  LEGAL_PAGES.flatMap(({ slug }) => pageLink(slug, language) ?? []),
);

/** The public repository, which the record page's trust block links as its source code. */
export const SOURCE_URL = 'https://github.com/dennisfsilva/proof-of-calm';

/** RFC 9116; served from public/ and outside the UK route. */
export const SECURITY_TXT_PATH = '/.well-known/security.txt';
