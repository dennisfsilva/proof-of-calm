// The two languages of a guide say the same things in the same order: the same headings by id, under each as many
// blocks, and block by block the same kind, what it rests on, addresses, cells and quotation. The words are each
// language's own.
import type { Guide, GuideBlock, GuideText } from './loaders/guides.ts';
import type { Problem } from './problem.ts';

const KINDS = { text: 'a paragraph', quote: 'a quotation', table: 'a table' };

/** A heading, a block, a row or a cell: what the other language must have too, and what stands in it. */
type Unit = {
  readonly line: number;
  readonly name: string;
  readonly facts: readonly (readonly [says: string, value: string])[];
  readonly parts: readonly Unit[];
};

/** Outside addresses and ids are the same in both languages; a page of this site has an address in each. */
function targets(text: GuideText): string {
  const links = text.flatMap((piece) => (typeof piece === 'string' ? [] : [piece.href]));
  return links
    .map((href) => (href.startsWith('/') ? 'a page of this site' : href))
    .sort()
    .join(', ');
}

function blockUnit(block: GuideBlock, name: string): Unit {
  const { kind, line, basis } = block;
  const is = ['is', kind === 'text' && block.open ? 'an open question' : KINDS[kind]] as const;
  const rests = ['rests on', [...basis].sort().join(', ')] as const;
  if (kind === 'quote') return { line, name, facts: [is, rests, ['quotes', block.text]], parts: [] };
  if (kind === 'text') return { line, name, facts: [is, rests, ['links to', targets(block.text)]], parts: [] };
  const columns = block.head.flatMap((cell, column) => (cell === '' ? [] : [column + 1]));
  // The rows stand under the head and its line of ---, one line each.
  const rows = block.rows.map((row, index): Unit => {
    const cells = row.map((cell, column): Unit => {
      const holds = ['holds', cell.length > 0 ? 'words' : ''] as const;
      const facts = [holds, ['links to', targets(cell)]] as const;
      return { line: line + 2 + index, name: `column ${column + 1}`, facts, parts: [] };
    });
    return { line: line + 2 + index, name: `row ${index + 1}`, facts: [], parts: cells };
  });
  return { line, name, facts: [is, rests, ['has a head over columns', columns.join(', ')]], parts: rows };
}

/** The headings, and all that the file holds: its dates, the opening, what stands under each heading, and the end. */
function unitsOf(guide: Guide): { headings: Unit[]; whole: Unit[] } {
  const { lead, checked, ways, general, sections, end, lastReviewed, nextReviewDue } = guide;
  const dates = Object.entries({ lastReviewed, nextReviewDue }).map(
    ([field, day]): Unit => ({ line: 1, name: 'the front matter', facts: [[`has ${field}`, day]], parts: [] }),
  );
  const opening = [lead, checked, ways, general].map((block, at) =>
    blockUnit(block, `paragraph ${at + 1} of the opening`),
  );
  const headings: Unit[] = [];
  const texts: Unit[] = [];
  for (const section of sections) {
    for (const part of [section, ...section.under]) {
      const { line, id, blocks } = part;
      const level = 'under' in part ? 'a ## heading' : `a ### heading${part.inIndex ? ' in the index' : ''}`;
      const facts = [['has the id', `#${id}`] as const, ['is', level] as const];
      headings.push({ line, name: 'the heading', facts, parts: [] });
      const parts = blocks.map((block, index) => blockUnit(block, `block ${index + 1} of #${id}`));
      texts.push({ line, name: `#${id}`, facts: [], parts });
    }
  }
  return { headings, whole: [...dates, ...opening, ...texts, blockUnit(end, 'the end')] };
}

/** What differs from pair to pair, and last the first unit that has no pair. */
function pairs(mine: readonly Unit[], english: readonly Unit[]): string[] {
  const found = mine.flatMap((unit, index) => (english[index] ? differences(unit, english[index]) : []));
  const [file, alone] =
    mine.length > english.length ? ['Portuguese', mine[english.length]] : ['English', english[mine.length]];
  return alone ? [...found, `${alone.name} in line ${alone.line} of the ${file} file has no pair`] : found;
}

/** What differs in one pair. After another kind or another number of parts, the rest would be false pairs. */
function differences(mine: Unit, english: Unit): string[] {
  const place = `line ${mine.line}, ${mine.name}`;
  const facts = mine.facts.flatMap(([says, value], index) => {
    const other = english.facts[index]?.[1];
    if (value === other) return [];
    return [
      `${place}: ${says} ${value || 'nothing'}, and English (line ${english.line}) ${says} ${other || 'nothing'}`,
    ];
  });
  if (mine.facts[0]?.[1] !== english.facts[0]?.[1]) return facts.slice(0, 1);
  const parts = pairs(mine.parts, english.parts);
  if (mine.parts.length === english.parts.length) return [...facts, ...parts];
  const what = mine.name.startsWith('#') ? 'block' : 'row';
  const [here, there] = [mine, english].map(
    ({ parts: { length } }) => `has ${length} ${what}${length === 1 ? '' : 's'}`,
  );
  return [...facts, `${place}: ${here}, and English (line ${english.line}) ${there}; first difference: ${parts[0]}`];
}

/** The first difference between the headings; when they are the same, each difference in what stands under them. */
export function languageProblems(path: string, english: Guide, portuguese: Guide): Problem[] {
  const [one, two] = [unitsOf(english), unitsOf(portuguese)];
  const order = pairs(two.headings, one.headings).slice(0, 1);
  const found = order.length > 0 ? order : pairs(two.whole, one.whole);
  return found.map((detail) => ({ path, code: 'guide-languages-differ', detail: `${detail}; make the two the same` }));
}
