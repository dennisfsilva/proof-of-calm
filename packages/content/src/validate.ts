// The content gate (docs/CONTENT-OPS.md §1, docs/JURISDICTIONS.md §2): every file against its schema, the 60-word
// card, owner review, review dates, https and allow-listed sources, unique source keys that every rule's source names,
// no holding-rule override the core would not apply, split sums, template coins that match the coin catalogue,
// template drawdowns from dated, allow-listed sources, one per coin in its order, the English explanation's figures in
// closed shapes against them and the split (template-figures.ts), the cycles file's completed falls in catalogue
// order, unique fact keys, the Learn modules (modules-validate.ts), a profile's locale tags and percent joiner
// (percent-validate.ts), the banned-words lint and the no-break hyphen between a number and its unit
// (hyphen-validate.ts) on what users read, and a template text's dates as `{date:<field>}` with no month name
// (template-dates.ts), and no `;` in a text the tax-year header copies (header-validate.ts). Pure: the CLI in
// scripts/validate.ts reads the files. Relative imports name their .ts files, so that Node runs the CLI without a
// build step, as tools/ does.
import { headerTextProblems, headerTexts, semicolonProblems } from './header-validate.ts';
import { hyphenProblems } from './hyphen-validate.ts';
import { changedTexts, isOverlayFile, overlayFileProblems, type TextChecks } from './i18n/overlay-validate.ts';
import type { FigureContext } from './module-figures.ts';
import { moduleProblems } from './modules-validate.ts';
import { monthsBefore } from './months.ts';
import { paragraphsOf } from './paragraphs.ts';
import { percentTokenProblems } from './percent-token.ts';
import { languagePercentProblems, localeProblems } from './percent-validate.ts';
import { bannedProblems, type Problem, schemaProblems } from './problem.ts';
import { profileTextProblems, profileTexts, summaryProblems } from './profile-texts.ts';
import { publisherProblems } from './publisher-validate.ts';
import { CatalogueReviewSchema, CoinCatalogueSchema, type ContentCoin } from './schema/coin.ts';
import { CycleDrawdownsSchema } from './schema/cycles.ts';
import type { ContentDrawdown } from './schema/drawdown.ts';
import { FactSchema } from './schema/fact.ts';
import { type CountryProfile, CountryProfileSchema } from './schema/jurisdiction.ts';
import { type ContentTemplate, TemplateSchema } from './schema/template.ts';
import { templateDateProblems } from './template-dates.ts';
import { sentencesOf, templateFigureProblems } from './template-figures.ts';

export { percentJoiner } from './percent-validate.ts';
export type { Problem } from './problem.ts';
export type ContentFile = { readonly path: string; readonly json: unknown };
export type ValidationOptions = {
  /** YYYY-MM-DD, the build's day. */
  readonly today: string;
  /** sources.allow.json: domains by country, plus `EU` for every country and `facts` for facts. */
  readonly allow: Readonly<Record<string, readonly string[]>>;
  /** The Learn modules as text: MDX, not JSON, so a ContentFile cannot carry one. */
  readonly modules?: readonly { readonly path: string; readonly source: string }[];
};

type Source = { readonly url: string; readonly kind?: string };
type Catalogue = ReadonlyMap<string, ContentCoin>;

const PARAGRAPH_SENTENCES = 5;
const STALE_MONTHS = 12;
const COIN_CATALOGUE = /(^|\/)packages\/content\/coins\.json$/;
const CATALOGUE_REVIEW = /(^|\/)packages\/content\/coins-review\.json$/;
const CYCLES_FILE = /(^|\/)packages\/content\/cycles\/[^/]+\.json$/;
const FACTS_FILE = /(^|\/)packages\/content\/facts\/[^/]+\.json$/;
const MESSAGES_FILE = /(^|\/)messages\/[^/]+\.json$/;
// The tax-year file's lines, which only a downloaded file carries, keep U+002D (docs/CONTENT-STYLE.md §4).
const SETTINGS_MESSAGES = /(^|\/)features\/settings\/messages\/[^/]+\.json$/;
const TAX_YEAR_FILE = 'data.taxYear.file.';
const UNAPPLIED = 'holdingRuleOverrides: the early-window check does not apply them yet (docs/JURISDICTIONS.md §2)';

function hostAllowed(url: string, domains: readonly string[]): boolean {
  const host = new URL(url).hostname;
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function sourceProblems(path: string, sources: readonly Source[], domains: readonly string[]): Problem[] {
  const problems: Problem[] = [];
  for (const source of sources) {
    if (!source.url.startsWith('https://')) problems.push({ path, code: 'insecure-source', detail: source.url });
    else if (source.kind !== 'secondary' && !hostAllowed(source.url, domains)) {
      problems.push({ path, code: 'source-not-allowed', detail: source.url });
    }
  }
  return problems;
}

const fileName = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/\.json$/, '');

function jurisdiction(file: ContentFile, options: ValidationOptions): Problem[] {
  const parsed = CountryProfileSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const profile = parsed.data;
  const { path } = file;
  const problems: Problem[] = [];
  if (fileName(path) !== profile.code.toLowerCase()) {
    problems.push({ path, code: 'file-name', detail: `expected ${profile.code.toLowerCase()}.json` });
  }
  if (profile.status.reviewedBy !== 'owner') {
    problems.push({ path, code: 'agent-draft', detail: 'the owner sets reviewedBy to owner after the review' });
  }
  if (profile.status.nextReviewDue < monthsBefore(options.today, STALE_MONTHS)) {
    problems.push({ path, code: 'review-overdue', detail: `nextReviewDue ${profile.status.nextReviewDue}` });
  }
  problems.push(...summaryProblems(path, profile.card.summary60));
  const domains = [...(options.allow[profile.code] ?? []), ...(options.allow.EU ?? [])];
  const sources = [...profile.sources, ...profile.pendingChanges.map((change) => change.source)];
  problems.push(...sourceProblems(path, sources, domains));
  if (!profile.sources.some((source) => source.kind !== 'secondary')) {
    problems.push({ path, code: 'no-primary-source', detail: 'a secondary source is never the only evidence' });
  }
  problems.push(...sourceKeyProblems(path, profile));
  if (profile.holdingRuleOverrides.length > 0) {
    // A tripwire until the early-window check applies overrides (docs/JURISDICTIONS.md §2, docs/ROADMAP.md M2).
    problems.push({ path, code: 'overrides-unapplied', detail: UNAPPLIED });
  }
  problems.push(...profileTextProblems(path, profileTexts(profile)));
  problems.push(...localeProblems(path, profile, profileTexts(profile)));
  problems.push(...headerTextProblems(path, profile));
  return problems;
}

/** Each source's key once, and each rule's source key among them. */
function sourceKeyProblems(path: string, profile: CountryProfile): Problem[] {
  const keys = profile.sources.map((source) => source.key);
  const repeated = keys.filter((key, index) => keys.indexOf(key) !== index);
  return [
    ...[...new Set(repeated)].map((key) => ({ path, code: 'source-key-duplicate', detail: key })),
    ...Object.entries(profile.ruleSources)
      .filter(([, key]) => !keys.includes(key))
      .map(([rule, key]) => ({ path, code: 'source-key-unknown', detail: `ruleSources.${rule}: ${key}` })),
  ];
}

/** The paragraphs the app renders (`paragraphsOf`), each counted in the sentences the figures check reads. */
function paragraphProblems(path: string, field: string, text: string): Problem[] {
  return paragraphsOf(text).flatMap((paragraph, index): Problem[] => {
    const sentences = sentencesOf(paragraph).length;
    return sentences > PARAGRAPH_SENTENCES
      ? [{ path, code: 'paragraph-too-long', detail: `${field}, paragraph ${index + 1}: ${sentences} sentences` }]
      : [];
  });
}

/** Shares are plain decimals with up to four places; summed as integers of 0.0001. */
const tenThousandths = (share: string) => {
  const [whole = '0', fraction = ''] = share.split('.');
  return BigInt(whole) * 10_000n + BigInt(fraction.padEnd(4, '0').slice(0, 4) || '0');
};

/** A template's coins as the catalogue lists them, so a plan started from it is priced and shown alike. */
function catalogueProblems(path: string, coins: readonly ContentCoin[], catalogue: Catalogue): Problem[] {
  return coins.flatMap((coin): Problem[] => {
    const listed = catalogue.get(coin.id);
    if (listed === undefined) return [{ path, code: 'coin-not-in-catalogue', detail: coin.id }];
    if (listed.retired !== undefined) return [{ path, code: 'coin-retired', detail: coin.id }];
    const same = listed.name === coin.name && listed.geckoId === coin.geckoId && listed.decimals === coin.decimals;
    return same ? [] : [{ path, code: 'coin-differs-from-catalogue', detail: coin.id }];
  });
}

/** More than 0 and at most 100, compared as the decimal string it is. */
const fallInRange = (fall: string) => {
  const [whole = '0', fraction = ''] = fall.split('.');
  const hundred = BigInt(whole) === 100n && !/[1-9]/.test(fraction);
  return /[1-9]/.test(fall) && (BigInt(whole) < 100n || hundred);
};

type Review = { lastReviewed: string; reviewedBy: string };
/**
 * A source read after the owner's review. An agent's draft may be read later: a content review reads each source
 * again before the owner sets `lastReviewed` and `reviewedBy` (docs/CONTENT-OPS.md §8), and `agent-draft` refuses it.
 */
export const readAfterReview = (accessed: string, { lastReviewed, reviewedBy }: Review) =>
  reviewedBy === 'owner' && accessed > lastReviewed;

/**
 * Each fall from allow-listed fact sources (the low's own when it has one), read no later than the review, of a
 * coin among `coins` (a template's own, or the catalogue's tickers; null skips the check), with its low on or after
 * its high and a fall of more than 0 and at most 100 percent. Shared by the templates and the cycles file.
 */
function drawdownProblems(
  path: string,
  rows: readonly ContentDrawdown[],
  coins: ReadonlySet<string> | null,
  facts: readonly string[],
  review: Review,
): Problem[] {
  const urls = rows.flatMap(({ source, lowSource }) => [source, ...(lowSource === undefined ? [] : [lowSource])]);
  const problems = sourceProblems(
    path,
    urls.map((url) => ({ url })),
    facts,
  );
  rows.forEach(({ accessed, coin, high, low, fall }, index) => {
    const at = `drawdowns.${index}`;
    if (readAfterReview(accessed, review)) {
      const detail = `${at} accessed ${accessed}, last reviewed ${review.lastReviewed}`;
      problems.push({ path, code: 'accessed-after-review', detail });
    }
    if (low < high) problems.push({ path, code: 'drawdown-low-before-high', detail: `${at} high ${high}, low ${low}` });
    if (coins !== null && !coins.has(coin)) {
      problems.push({ path, code: 'drawdown-unknown-coin', detail: `${at} ${coin}` });
    }
    if (!fallInRange(fall)) problems.push({ path, code: 'drawdown-fall-out-of-range', detail: `${at} fall ${fall}` });
  });
  problems.push(...publisherProblems(path, rows));
  return problems;
}

/** A whole percent, as the bars label it; the range is the shared check's. */
const wholePercent = (fall: string) => /^\d+$/.test(fall);

/**
 * The completed cycles' falls (docs/EDUCATION.md §2 and §6): the shared drawdown checks against the catalogue's
 * tickers, whole percents, rows in catalogue order (the catalogue is in ticker order) then by high, each coin's
 * high once, the owner's sign-off and the one file name. The reviewer still recomputes every fall from its source.
 */
function cycles(file: ContentFile, catalogue: Catalogue | null, options: ValidationOptions): Problem[] {
  const parsed = CycleDrawdownsSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const { drawdowns, lastReviewed, reviewedBy } = parsed.data;
  const { path } = file;
  const problems: Problem[] = [];
  if (fileName(path) !== 'drawdowns') problems.push({ path, code: 'file-name', detail: 'expected drawdowns.json' });
  if (reviewedBy !== 'owner') {
    problems.push({ path, code: 'agent-draft', detail: 'the owner sets reviewedBy to owner after the review' });
  }
  const tickers = catalogue === null ? null : new Set(catalogue.keys());
  problems.push(...drawdownProblems(path, drawdowns, tickers, options.allow.facts ?? [], { lastReviewed, reviewedBy }));
  drawdowns.forEach(({ coin, high, fall }, index) => {
    const at = `drawdowns.${index}`;
    if (!wholePercent(fall)) problems.push({ path, code: 'drawdown-fall-not-whole', detail: `${at} fall ${fall}` });
    const previous = drawdowns[index - 1];
    if (previous !== undefined && (previous.coin > coin || (previous.coin === coin && previous.high > high))) {
      const detail = `${at} ${coin} ${high} after ${previous.coin} ${previous.high}`;
      problems.push({ path, code: 'cycles-out-of-order', detail });
    }
    if (drawdowns.slice(0, index).some((row) => row.coin === coin && row.high === high)) {
      problems.push({ path, code: 'cycles-duplicate', detail: `${at} ${coin} ${high}` });
    }
  });
  return problems;
}

function template(file: ContentFile, catalogue: Catalogue | null, options: ValidationOptions): Problem[] {
  const parsed = TemplateSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const value = parsed.data;
  const { path } = file;
  const problems: Problem[] = [];
  if (fileName(path) !== value.id) problems.push({ path, code: 'file-name', detail: `expected ${value.id}.json` });
  if (value.reviewedBy !== 'owner') {
    problems.push({ path, code: 'agent-draft', detail: 'template names and copy need the owner’s sign-off' });
  }
  const coins = new Set(value.coins.map((coin) => coin.id));
  const shares = Object.entries(value.split);
  for (const [coin] of shares) {
    if (!coins.has(coin)) problems.push({ path, code: 'split-unknown-coin', detail: coin });
  }
  const total = shares.reduce((sum, [, share]) => sum + tenThousandths(share), 0n);
  if (total !== 1_000_000n) problems.push({ path, code: 'split-sum', detail: 'the shares must sum to exactly 100' });
  if (catalogue !== null) problems.push(...catalogueProblems(path, value.coins, catalogue));
  problems.push(...drawdownProblems(path, value.drawdowns, coins, options.allow.facts ?? [], value));
  // One row per coin, in the order of coins (schema/template.ts); a row of another coin is drawdown-unknown-coin's.
  const [rows, order] = [value.drawdowns.map(({ coin }) => coin).join(', '), [...coins].join(', ')];
  if (rows !== order && value.drawdowns.every(({ coin }) => coins.has(coin))) {
    problems.push({ path, code: 'drawdown-coins', detail: `drawdowns ${rows}; coins ${order}` });
  }
  problems.push(...templateTextProblems(path, value, templateTexts(value)));
  problems.push(...templateFigureProblems(path, value));
  return problems;
}

// Onboarding shows all four, so each takes U+2011 between a number and its unit (docs/CONTENT-STYLE.md §4).
const templateTexts = (value: ContentTemplate) =>
  (['name', 'oneLine', 'riskLabel', 'explanation'] as const).map((field): [string, string] => [field, value[field]]);

/** The explanation's paragraphs and percentages first, then the ban list and the no-break hyphen, then the dates. */
const templateTextProblems = (path: string, value: ContentTemplate, texts: readonly [string, string][]): Problem[] => [
  ...texts.flatMap(([field, text]) => (field === 'explanation' ? paragraphProblems(path, field, text) : [])),
  ...texts.flatMap(([field, text]) => (field === 'explanation' ? percentTokenProblems(path, field, text) : [])),
  ...texts.flatMap(([field, text]) => [...bannedProblems(path, field, text), ...hyphenProblems(path, field, text)]),
  ...templateDateProblems(path, value, texts),
];

/** The last review's date, or null before the first; a review writes it on its own day, never later. */
function catalogueReview(file: ContentFile, today: string): Problem[] {
  const parsed = CatalogueReviewSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const { reviewed } = parsed.data;
  return reviewed !== null && reviewed > today
    ? [{ path: file.path, code: 'coin-review-later', detail: reviewed }]
    : [];
}

/** Unique tickers and CoinGecko ids, in ticker order: a neutral order that ranks no coin, and stable diffs. */
function coinCatalogue(file: ContentFile, today: string): Problem[] {
  const parsed = CoinCatalogueSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const { path } = file;
  const problems: Problem[] = [];
  const ids = new Set<string>();
  const geckoIds = new Set<string>();
  parsed.data.forEach((coin, index) => {
    const previous = parsed.data[index - 1];
    if (previous !== undefined && previous.id > coin.id) {
      problems.push({ path, code: 'coin-order', detail: `${coin.id} after ${previous.id}` });
    }
    if (ids.has(coin.id)) problems.push({ path, code: 'duplicate-coin', detail: coin.id });
    if (geckoIds.has(coin.geckoId)) problems.push({ path, code: 'duplicate-gecko-id', detail: coin.geckoId });
    if (coin.retired !== undefined && coin.retired > today) {
      problems.push({ path, code: 'coin-retired-later', detail: `${coin.id} ${coin.retired}` });
    }
    ids.add(coin.id);
    geckoIds.add(coin.geckoId);
    // The plan's coin list shows the name, and a template's coins must match it (docs/CONTENT-STYLE.md §4).
    problems.push(
      ...bannedProblems(path, `${index}.name`, coin.name),
      ...hyphenProblems(path, `${index}.name`, coin.name),
    );
  });
  return problems;
}

/** The chart's rows and the catalogue a Learn module's figures are read against; a file that does not parse gives null. */
export function figureContext(files: readonly ContentFile[]): FigureContext {
  const chart = CycleDrawdownsSchema.safeParse(files.find((file) => CYCLES_FILE.test(file.path))?.json);
  const catalogue = catalogueIn(files);
  return { rows: chart.success ? chart.data.drawdowns : null, coins: catalogue && [...catalogue.values()] };
}

/** The catalogue among the files, when it parses; templates are checked against it. */
function catalogueIn(files: readonly ContentFile[]): Catalogue | null {
  const file = files.find((candidate) => COIN_CATALOGUE.test(candidate.path));
  const parsed = file === undefined ? null : CoinCatalogueSchema.safeParse(file.json);
  return parsed?.success === true ? new Map(parsed.data.map((coin) => [coin.id, coin])) : null;
}

function facts(file: ContentFile, options: ValidationOptions, seen: Set<string>): Problem[] {
  const { path } = file;
  if (!Array.isArray(file.json)) return [{ path, code: 'schema', detail: 'expected a list of facts' }];
  const problems: Problem[] = [];
  file.json.forEach((item, index) => {
    const parsed = FactSchema.safeParse(item);
    if (!parsed.success) {
      problems.push(...schemaProblems(`${path}#${index}`, parsed.error.issues));
      return;
    }
    const fact = parsed.data;
    if (seen.has(fact.key)) problems.push({ path, code: 'duplicate-key', detail: fact.key });
    seen.add(fact.key);
    if (fact.reviewedBy !== 'owner') {
      problems.push({ path, code: 'agent-draft', detail: 'the owner sets reviewedBy to owner after the review' });
    }
    problems.push(...sourceProblems(path, [{ url: fact.source }], options.allow.facts ?? []));
  });
  return problems;
}

function strings(value: unknown, prefix: string): [string, string][] {
  if (typeof value === 'string') return [[prefix, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => strings(child, prefix === '' ? key : `${prefix}.${key}`));
}

function messages(file: ContentFile): Problem[] {
  const fileOnly = (field: string) => SETTINGS_MESSAGES.test(file.path) && field.startsWith(TAX_YEAR_FILE);
  return strings(file.json, '').flatMap(([field, text]) => [
    ...bannedProblems(file.path, field, text),
    ...(fileOnly(field) ? [] : hyphenProblems(file.path, field, text)),
  ]);
}

/** Each fact's `lastReviewed` by key, from all the files first, so that file order does not matter. */
function factDates(files: readonly ContentFile[]): ReadonlyMap<string, string> {
  const items = files.flatMap((file) => (FACTS_FILE.test(file.path) && Array.isArray(file.json) ? file.json : []));
  const parsed = items.flatMap((item) => {
    const fact = FactSchema.safeParse(item);
    return fact.success ? [fact.data] : [];
  });
  return new Map(parsed.map((fact) => [fact.key, fact.lastReviewed]));
}

/** The English checks on a translation's changed text (ADR-0057); its shape and schema are overlay-validate.ts's. */
const TRANSLATED: TextChecks = {
  jurisdiction: (path, language, [english, translated]) => {
    const texts = changedTexts(profileTexts(english), profileTexts(translated));
    const summary = texts.some(([field]) => field === 'card.summary60');
    return [
      ...(summary ? summaryProblems(path, translated.card.summary60) : []),
      ...profileTextProblems(path, texts),
      ...languagePercentProblems(path, language, translated, texts),
      ...semicolonProblems(path, changedTexts(headerTexts(english), headerTexts(translated))),
    ];
  },
  template: (path, [english, translated]) =>
    templateTextProblems(path, translated, changedTexts(templateTexts(english), templateTexts(translated))),
  // Counsel alone reads the English facts; a translation is new prose that a Learn page quotes.
  fact: (path, texts) =>
    texts.flatMap(([field, text]) => [...bannedProblems(path, field, text), ...hyphenProblems(path, field, text)]),
};

/** Every problem in the given files and modules; the empty list is a pass. */
export function validateContent(files: readonly ContentFile[], options: ValidationOptions): Problem[] {
  const seen = new Set<string>();
  const catalogue = catalogueIn(files);
  const context = { facts: factDates(files), today: options.today };
  const problems = files.flatMap((file): Problem[] => {
    if (/(^|\/)packages\/content\/jurisdictions\/[^/]+\.json$/.test(file.path)) return jurisdiction(file, options);
    if (/(^|\/)packages\/content\/templates\/[^/]+\.json$/.test(file.path)) return template(file, catalogue, options);
    if (COIN_CATALOGUE.test(file.path)) return coinCatalogue(file, options.today);
    if (CATALOGUE_REVIEW.test(file.path)) return catalogueReview(file, options.today);
    if (CYCLES_FILE.test(file.path)) return cycles(file, catalogue, options);
    if (FACTS_FILE.test(file.path)) return facts(file, options, seen);
    if (MESSAGES_FILE.test(file.path)) return messages(file);
    if (isOverlayFile(file.path)) return overlayFileProblems(file, files, TRANSLATED);
    return [{ path: file.path, code: 'unknown-file', detail: 'not a content or message file' }];
  });
  return [...problems, ...(options.modules ?? []).flatMap((module) => moduleProblems(module, context))];
}
