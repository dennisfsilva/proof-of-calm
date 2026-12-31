// What a guide must hold beyond its form (loaders/guides.ts): the copy rules on every text as a person sees it, its
// sources, what each block rests on, the owner's review, and both languages. scripts/validate.ts runs it.
import { languageProblems } from './guide-languages.ts';
import { hyphenProblems } from './hyphen-validate.ts';
import { joinProblems } from './join-validate.ts';
import {
  CHECKED_DAY,
  type Guide,
  type GuideBlock,
  type GuideLanguage,
  type GuidePart,
  type GuideText,
  guideLanguage,
  parseGuide,
} from './loaders/guides.ts';
import { localeTextProblems } from './percent-validate.ts';
import { bannedProblems, type Problem } from './problem.ts';
import { reviewProblems, sourceProblems, type ValidationOptions } from './validate.ts';

type GuideFile = { readonly path: string; readonly source: string };
type Named = [field: string, text: string];

const LANGUAGES = ['en', 'pt-PT'] as const;
const PAGES = { en: '/en', 'pt-PT': '/pt' };
const NUMBER_LOCALE = { en: 'en-IE', 'pt-PT': 'pt-PT' };

const seen = (text: GuideText) => text.map((piece) => (typeof piece === 'string' ? piece : piece.text)).join('');
const linksIn = (text: GuideText) => text.flatMap((piece) => (typeof piece === 'string' ? [] : [piece.href]));
const partsOf = (guide: Guide): GuidePart[] => guide.sections.flatMap((section) => [section, ...section.under]);

function blockTexts(block: GuideBlock): Named[] {
  if (block.kind === 'text') return [[`line ${block.line}`, seen(block.text)]];
  if (block.kind === 'quote') return [];
  // The rows stand under the head and its line of ---, one line each.
  return [block.head, ...block.rows.map((row) => row.map(seen))].flatMap((cells, row) =>
    cells.map((cell, column): Named => [`line ${block.line + row + (row > 0 ? 1 : 0)}, column ${column + 1}`, cell]),
  );
}

function blockLinks(block: GuideBlock): { line: number; url: string }[] {
  const at = (line: number, text: GuideText) => linksIn(text).map((url) => ({ line, url }));
  if (block.kind === 'quote') return [];
  if (block.kind === 'text') return at(block.line, block.text);
  return block.rows.flatMap((row, index) => row.flatMap((cell) => at(block.line + 2 + index, cell)));
}

function copyProblems(path: string, language: GuideLanguage, texts: readonly Named[]): Problem[] {
  return [
    ...texts.flatMap(([field, text]) => [...bannedProblems(path, field, text), ...hyphenProblems(path, field, text)]),
    ...localeTextProblems(path, NUMBER_LOCALE[language], texts),
    ...joinProblems(path, texts, language),
  ];
}

function oneGuide(path: string, language: GuideLanguage, guide: Guide, options: ValidationOptions): Problem[] {
  const sources = guide.sections.at(-1);
  const under = [sources, ...(sources?.under ?? [])].flatMap((part) => part?.blocks ?? []);
  const parts = partsOf(guide);
  const { title, lead, checked, ways, general, end } = guide;
  const above = [lead, checked, ways, general, ...parts.flatMap(({ blocks }) => blocks), end].filter(
    (block) => !under.includes(block),
  );
  const blocks = [...above, ...under];
  const problems = reviewProblems(path, guide, options.today);

  const titles = parts.map((part): Named => [`the title of #${part.id}`, part.title]);
  problems.push(...copyProblems(path, language, [['the title', title], ...titles, ...blocks.flatMap(blockTexts)]));
  // A quotation is the law's own Portuguese in both languages.
  const quotes = blocks.flatMap((block): Named[] =>
    block.kind === 'quote' ? [[`line ${block.line}`, block.text]] : [],
  );
  problems.push(...copyProblems(path, 'pt-PT', quotes));

  const domains = [...(options.allow.PT ?? []), ...(options.allow.EU ?? [])];
  const listed = new Set(under.flatMap(blockLinks).map(({ url }) => url));
  const all = blocks.flatMap(blockLinks);
  const links = new Map(
    all
      .filter(({ url }) => url.startsWith('https://'))
      .map((link) => [link.url, link.line] as const)
      .reverse(),
  );
  for (const [url, line] of links) {
    const found = sourceProblems(path, [{ url }], domains);
    if (!listed.has(url)) {
      const detail = `${url} is not under the last heading, Sources`;
      found.push({ path, code: 'guide-source-unlisted', detail });
    }
    problems.push(...found.map((problem) => ({ ...problem, detail: `line ${line}: ${problem.detail}` })));
  }

  const start = PAGES[language];
  for (const { url, line } of all) {
    if (!url.startsWith('/') || url.split(/[/#]/)[1] === start.slice(1)) continue;
    const detail = `line ${line}: ${url} does not begin with ${start}; write the address of the page in this file’s language`;
    problems.push({ path, code: 'guide-page-language', detail });
  }

  for (const { basis, line } of above) {
    if (basis.length > 0) continue;
    const detail = `line ${line}: name on the next line what it rests on, as <!-- T1.q1 --> or <!-- our own … -->`;
    problems.push({ path, code: 'guide-basis', detail });
  }
  if (!blockTexts(checked).some(([, text]) => text.includes(CHECKED_DAY))) {
    const detail = `line ${checked.line}: say the day of the check as ${CHECKED_DAY}`;
    problems.push({ path, code: 'guide-checked-day', detail });
  }
  return problems;
}

/** Every problem of the guides given, the files of packages/content/guides; none while the folder holds none. */
export function guideProblems(files: readonly GuideFile[], options: ValidationOptions): Problem[] {
  const guides = new Map<GuideLanguage, Guide>();
  const problems = files.flatMap(({ path, source }) => {
    const parsed = parseGuide(path, source);
    const language = guideLanguage(path);
    if (parsed.ok && language) guides.set(language, parsed.value);
    return parsed.ok && language ? oneGuide(path, language, parsed.value, options) : parsed.ok ? [] : parsed.error;
  });
  const written = files.map(({ path }) => guideLanguage(path));
  for (const [index, language] of LANGUAGES.entries()) {
    const other = files[written.indexOf(LANGUAGES[1 - index] ?? 'en')];
    if (!other || written.includes(language)) continue;
    const path = other.path.replace(/[^/]+$/, `portugal.${language}.md`);
    problems.push({ path, code: 'guide-language-missing', detail: 'a guide stands in English and in Portuguese' });
  }
  const [english, portuguese] = [guides.get('en'), guides.get('pt-PT')];
  const path = files[written.indexOf('pt-PT')]?.path ?? '';
  if (english && portuguese) problems.push(...languageProblems(path, english, portuguese));
  return problems;
}
