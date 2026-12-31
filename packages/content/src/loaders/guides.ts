// A guide's reader. The form is closed (README.md, A guide, lists it): blocks between blank lines, each one line of
// text or one table, with its comments on the lines under it. A line that is none of these is a problem with its
// number, never a guess, and so is every sign that GitHub would draw otherwise: the owner reads there the words the
// page shows. It needs zod at run time, so it is the subpath `./guides` and stays out of src/index.ts.
import type { Result } from '@proofofcalm/core';
import { readFields } from '../front-matter.ts';
import { type Problem, schemaProblems } from '../problem.ts';
import { type GuideFrontMatter, GuideFrontMatterSchema } from '../schema/guide.ts';

export type GuideLanguage = 'en' | 'pt-PT';
export type GuideInline = string | { readonly text: string; readonly href: string };
export type GuideText = readonly GuideInline[];
/** `basis`: the passages of docs/research that the block rests on, then `own` where a comment says "our own". */
export type GuideBlock = { readonly line: number; readonly basis: readonly string[] } & (
  | { readonly kind: 'text'; readonly open?: string; readonly text: GuideText }
  | { readonly kind: 'quote'; readonly text: string }
  | { readonly kind: 'table'; readonly head: readonly [string, string, string]; readonly rows: readonly GuideRow[] }
);
export type GuideRow = readonly [GuideText, GuideText, GuideText];
export type GuidePart = { readonly id: string; readonly title: string; readonly blocks: readonly GuideBlock[] };
export type GuideSection = GuidePart & { readonly under: readonly (GuidePart & { readonly inIndex: boolean })[] };
/** The last section is Sources. */
export type Guide = GuideFrontMatter & { readonly title: string; readonly sections: readonly GuideSection[] } & {
  readonly [paragraph in 'lead' | 'checked' | 'ways' | 'general' | 'end']: GuideBlock;
};

/** Where a text says the day of the check; it stays in the text, and the page writes the day in its place. */
export const CHECKED_DAY = '{date:lastReviewed}';

type Line = { readonly at: number; readonly text: string };
type Heading = { kind: 'heading'; line: number; level: string; id: string; title: string; inIndex: boolean };
type Item = GuideBlock | Heading | { kind: 'title'; line: number; title: string } | { kind: 'rule'; line: number };
type Report = (at: number, detail: string) => void;
type Reader = { readonly openWord: string; readonly links: { at: number; href: string }[]; readonly report: Report };

const FENCE = '---';
const FILE = /(?:^|\/)portugal\.(en|pt-PT)\.md$/;
const OPEN_WORDS = { en: 'Open', 'pt-PT': 'Em aberto' };
const HEADING = /^(##|###) (.+) <!-- #([a-z][a-z0-9-]*)(, index)? -->$/;
const COMMENT = /^<!-- (.+) -->$/;
// T1.q1, K.q1, VE, VD2, R1, and what looks like one: the test of the passages refuses those the research lacks.
const PASSAGE = /\b(?:[A-Z]+\d\w*(?:\.\w+)?|[A-Z]\.q\w+|V[A-Z])\b/g;
const LINK = /\[([^[\]]+)\]\(([^\s()]+)\)/;
const LIST = /^(?:[-+]|\d+[.)]) /;
const LOOSE_SPACE = /^\s|\s$|\s\s|\t/;
// What GitHub would draw as an image, an address, an entity, a mark or a formula.
const SIGN = /!\[|:\/\/|www\.|&(?=#?\w+;)|[*_`<>\\{}[\]~$]/;

/** The language a guide's file name says; undefined for any other name. */
export const guideLanguage = (path: string) => FILE.exec(path)?.[1] as GuideLanguage | undefined;

const isTarget = (href: string) =>
  href.startsWith('https://') ? URL.canParse(href) : href.startsWith('#') || /^\/(?!\/)/.test(href);

function checkWords(words: string, at: number, { openWord, report }: Reader) {
  if (LOOSE_SPACE.test(words)) report(at, 'no space at the start or the end of a text, and one between two words');
  const sign = SIGN.exec(words)?.[0];
  const allowed = `words, links as [text](address) and ${CHECKED_DAY}, and may open with **${openWord}**`;
  if (sign !== undefined) report(at, `"${sign}" is not read here; a text holds ${allowed}`);
}

function readText(source: string, at: number, reader: Reader): GuideText {
  // The words, then a link's text and target and the words after it, as many times as there are links.
  const [first = '', ...rest] = source.split(LINK);
  const text: GuideInline[] = [first];
  for (let index = 0; index < rest.length; index += 3) {
    const [words = '', href = '', after = ''] = rest.slice(index, index + 3);
    const allowed = 'a link goes to https://…, to /… on this site or to the #id of a heading';
    if (!isTarget(href)) reader.report(at, `"${href}" is no target; ${allowed}`);
    reader.links.push({ at, href });
    text.push({ text: words, href }, after);
  }
  const seen = text.map((piece) => (typeof piece === 'string' ? piece.replaceAll(CHECKED_DAY, '0') : piece.text));
  checkWords(source.includes('![') ? source : seen.join(''), at, reader);
  return text.filter((piece) => piece !== '');
}

function readParagraph({ at, text }: Line, reader: Reader) {
  const { openWord } = reader;
  const isOpen = text.startsWith(`**${openWord}**`);
  if (LIST.test(text)) reader.report(at, 'a guide has no list; write sentences, each paragraph on one line');
  const [first, ...rest] = readText(isOpen ? text.replace(`**${openWord}**`, openWord) : text, at, reader);
  if (!isOpen || typeof first !== 'string') return { kind: 'text' as const, text: first ? [first, ...rest] : [] };
  return { kind: 'text' as const, open: openWord, text: [first.slice(openWord.length), ...rest] };
}

function readQuote({ at, text }: Line, reader: Reader) {
  const quoted = /^> («.+»)$/.exec(text)?.[1] ?? '';
  if (quoted === '') reader.report(at, 'write a quotation as > «…» on one line');
  checkWords(quoted.replaceAll('[…]', '…'), at, reader); // the mark of the words left out
  return { kind: 'quote' as const, text: quoted };
}

function readTable([head, second, ...lines]: readonly Line[], at: number, reader: Reader) {
  const cells = (line: Line | undefined): [string, string, string] => {
    const [before, one = '', two = '', three = '', after, more] = (line?.text ?? '').split('|');
    if (before !== '' || after !== '' || more !== undefined) {
      reader.report(line?.at ?? at, 'a table row has three cells between | signs, and one may be empty');
    }
    return [one.trim(), two.trim(), three.trim()];
  };
  if (second?.text !== '| --- | --- | --- |' || lines.length === 0) {
    reader.report(at, 'a table has a head, a line of | --- | --- | --- | and at least one row');
    return { kind: 'table' as const, head: ['', '', ''] as const, rows: [] };
  }
  const names = cells(head);
  for (const name of names) checkWords(name, at, reader);
  const rows = lines.map((line): GuideRow => {
    const [one, two, three] = cells(line);
    return [readText(one, line.at, reader), readText(two, line.at, reader), readText(three, line.at, reader)];
  });
  return { kind: 'table' as const, head: names, rows };
}

/** What the comments under a block name; the first line that is no comment ends the reading. */
function readBasis(comments: readonly Line[], report: Report): string[] {
  const passages = new Set<string>();
  let own = false;
  for (const { at, text } of comments) {
    const said = COMMENT.exec(text)?.[1];
    if (said === undefined) {
      const opened = text.startsWith('<!--');
      report(at, opened ? 'write a comment on one line, as <!-- text -->' : 'leave a blank line before the next block');
      break;
    }
    if (said.startsWith('look again:')) continue;
    const named = said.match(PASSAGE) ?? [];
    const says = said.includes('our own');
    if (named.length === 0 && !says) {
      report(at, 'a comment names its passages (T1.q1), says "our own", or begins "look again:"');
    }
    for (const passage of named) passages.add(passage);
    own ||= says;
  }
  return [...passages, ...(own ? ['own'] : [])];
}

function readHeading({ at, text }: Line, reader: Reader): Item {
  const [, level = '#', title = text.slice(2), id = '', index] = HEADING.exec(text) ?? [];
  if (id === '' && !text.startsWith('# ')) {
    const forms = '## Title <!-- #id -->, or ### Title <!-- #id, index --> where the index names it';
    reader.report(at, `write a heading as ${forms}`);
  } else checkWords(title, at, reader);
  if (level === '##' && index) {
    reader.report(at, 'the index names every section; only a ### heading takes the mark');
  }
  return level === '#'
    ? { kind: 'title', line: at, title }
    : { kind: 'heading', line: at, level, id, title, inIndex: index !== undefined };
}

/** The lines between two blank lines: a heading, the last line of ---, or a block with its comments. */
function readItem(lines: readonly Line[], reader: Reader): Item | undefined {
  const { report } = reader;
  const count = lines.findIndex(({ text }) => text.startsWith('<!--'));
  const own = count === -1 ? lines : lines.slice(0, count);
  const comments = lines.slice(own.length);
  const [first, second] = own;
  const isTable = first?.text.startsWith('|');
  if (second && !isTable) {
    report(second.at, 'a paragraph stands on one line, with a blank line before the next block');
  }
  const isMark = !first || first.text === FENCE || first.text.startsWith('#');
  if (isMark && comments[0]) {
    report(comments[0].at, 'a comment stands on the line under its paragraph, quotation or table');
  }
  if (!first) return undefined;
  const { at: line, text } = first;
  if (text === FENCE) return { kind: 'rule', line };
  if (isMark) return readHeading(first, reader);
  const basis = readBasis(comments, report);
  if (isTable) return { line, basis, ...readTable(own, line, reader) };
  return { line, basis, ...(text.startsWith('>') ? readQuote(first, reader) : readParagraph(first, reader)) };
}

/** The parts of a guide in their order: the title and four paragraphs, the sections, and the end. */
function assemble(items: readonly Item[], { links, report }: Reader) {
  const last = items.at(-1)?.line ?? 1;
  const isText = (item: Item): item is GuideBlock => item.kind === 'text';
  const start = items.findIndex(({ kind }) => kind === 'heading');
  const [title, ...opening] = items.slice(0, start === -1 ? undefined : start);
  const wrong = title?.kind === 'title' ? opening.find((item, index) => !isText(item) || index > 3) : title;
  if (wrong || opening.length < 4) {
    const parts = 'the lead, the check, the ways on and what is general';
    report((wrong ?? items[start])?.line ?? last, `a guide opens with its # title and four paragraphs: ${parts}`);
  }
  const rule = items.findIndex(({ kind }) => kind === 'rule');
  const [end, extra] = items.slice(rule + 1);
  if (rule === -1 || !end || !isText(end) || extra) {
    report(extra?.line && rule !== -1 ? extra.line : last, 'a guide ends with a line of --- and one paragraph');
  }

  const sections: (GuidePart & { under: (GuidePart & { inIndex: boolean })[] })[] = [];
  const ids = new Set<string>();
  let blocks: GuideBlock[] = [];
  const body = start === -1 ? [] : items.slice(start, rule === -1 ? undefined : rule);
  for (const [index, item] of body.entries()) {
    if (item.kind === 'title') report(item.line, 'a guide has one # title, on its first line');
    else if (item.kind === 'heading') {
      const { id, level, line } = item;
      const next = body[index + 1];
      const isEmpty = !next || (next.kind === 'heading' && (level === '###' || next.level === '##'));
      if (isEmpty) report(line, 'a heading has text under it');
      if (index === 0 && level === '###') report(line, 'a ### heading stands under a ## heading');
      if (ids.has(id)) report(line, `a heading above has the id #${id} already`);
      ids.add(id);
      blocks = [];
      const part = { id, title: item.title, blocks };
      if (level === '##') sections.push({ ...part, under: [] });
      else sections.at(-1)?.under.push({ ...part, inIndex: item.inIndex });
    } else if (item.kind !== 'rule') blocks.push(item);
  }
  for (const { at, href } of links) {
    if (href.startsWith('#') && !ids.has(href.slice(1))) report(at, `no heading has the id ${href}`);
  }
  const [lead, checked, ways, general] = opening.filter(isText);
  if (title?.kind !== 'title' || !lead || !checked || !ways || !general || !end || !isText(end)) return undefined;
  return { title: title.title, lead, checked, ways, general, sections, end };
}

/** A guide's file, or everything that is wrong with it: its lines first, and its order once every line is read. */
export function parseGuide(path: string, source: string): Result<Guide, Problem[]> {
  const language = guideLanguage(path);
  const refuse = (code: string, detail: string) => ({ ok: false as const, error: [{ path, code, detail }] });
  if (!language) return refuse('file-name', 'name a guide portugal.en.md or portugal.pt-PT.md');
  const lines = source.split(/\r?\n/);
  const close = lines.indexOf(FENCE, 1);
  if (lines[0] !== FENCE || close === -1) {
    return refuse('guide-front-matter', 'open the file with front matter between 2 --- lines');
  }
  const { fields, problems } = readFields(path, lines.slice(1, close), 'guide-front-matter');
  const front = GuideFrontMatterSchema.safeParse(Object.fromEntries(fields));
  if (problems.length === 0 && !front.success) problems.push(...schemaProblems(path, front.error.issues));

  const reader: Reader = {
    openWord: OPEN_WORDS[language],
    links: [],
    report: (at, detail) => problems.push({ path, code: 'guide-form', detail: `line ${at}: ${detail}` }),
  };
  const items: Item[] = [];
  let group: Line[] = [];
  for (const [index, text] of [...lines, ''].entries()) {
    if (index <= close) continue;
    if (text.trim() !== '') group.push({ at: index + 1, text });
    else if (group.length > 0) {
      const item = readItem(group, reader);
      if (item) items.push(item);
      group = [];
    }
  }
  const guide = problems.length === 0 ? assemble(items, reader) : undefined;
  if (!guide || !front.success || problems.length > 0) return { ok: false, error: problems };
  return { ok: true, value: { ...front.data, ...guide } };
}
