// The two languages of a guide say the same things in the same order: the same headings by id, and block by block the
// same kind, what it rests on, addresses, table size and quotation. The words are each language's own.
import type { Guide, GuideBlock, GuideText } from './loaders/guides.ts';
import type { Problem } from './problem.ts';

const KINDS = { text: 'a paragraph', quote: 'a quotation', table: 'a table' };

type Row = { readonly line: number; readonly name: string; readonly facts: readonly (readonly [string, string])[] };

/** Outside addresses and ids are the same in both languages; a page of this site has an address in each. */
function targets(texts: readonly GuideText[]): string {
  const links = texts.flat().flatMap((piece) => (typeof piece === 'string' ? [] : [piece.href]));
  return links
    .map((href) => (href.startsWith('/') ? 'a page of this site' : href))
    .sort()
    .join(', ');
}

function blockRow(block: GuideBlock, name: string): Row {
  const { kind, line, basis } = block;
  const facts: [string, string][] = [['is', kind === 'text' && block.open ? 'an open question' : KINDS[kind]]];
  facts.push(['rests on', [...basis].sort().join(', ')]);
  if (kind === 'text') facts.push(['links to', targets([block.text])]);
  if (kind === 'quote') facts.push(['quotes', block.text]);
  if (kind === 'table') facts.push(['has rows', String(block.rows.length)], ['links to', targets(block.rows.flat())]);
  return { line, name, facts };
}

function rowsOf(guide: Guide): Row[] {
  const { lead, checked, ways, general, sections, end, lastReviewed, nextReviewDue } = guide;
  const dates: Row = { line: 1, name: 'the front matter', facts: [] };
  const rows: Row[] = [
    {
      ...dates,
      facts: [
        ['has lastReviewed', lastReviewed],
        ['has nextReviewDue', nextReviewDue],
      ],
    },
    ...[lead, checked, ways, general].map((block, index) => blockRow(block, `paragraph ${index + 1} of the opening`)),
  ];
  for (const section of sections) {
    for (const part of [section, ...section.under]) {
      const level =
        part === section ? 'a section' : 'inIndex' in part && part.inIndex ? 'under it, in the index' : 'under it';
      const line = part.blocks[0]?.line ?? 1;
      rows.push({
        line,
        name: 'the heading above',
        facts: [
          ['has the id', `#${part.id}`],
          ['is', level],
        ],
      });
      for (const [index, block] of part.blocks.entries())
        rows.push(blockRow(block, `block ${index + 1} of #${part.id}`));
    }
  }
  return [...rows, blockRow(end, 'the end')];
}

/** The first difference of each row; after one in the order itself the rest cannot be told apart, so it ends there. */
export function languageProblems(path: string, english: Guide, portuguese: Guide): Problem[] {
  const [one, two] = [rowsOf(english), rowsOf(portuguese)];
  const problems: Problem[] = [];
  const report = (detail: string) => problems.push({ path, code: 'guide-languages-differ', detail });
  for (const [index, row] of one.entries()) {
    const other = two[index];
    if (!other) break;
    const place = `line ${other.line}, ${other.name}`;
    if (other.name !== row.name) {
      report(`${place}: English has ${row.name} there (line ${row.line}); both languages keep one order`);
      return problems;
    }
    const at = row.facts.findIndex(([, value], fact) => value !== other.facts[fact]?.[1]);
    const [says = '', value = ''] = row.facts[at] ?? [];
    if (at === -1) continue;
    const mine = other.facts[at]?.[1] || 'nothing';
    report(`${place}: ${says} ${mine}, and English (line ${row.line}) ${says} ${value || 'nothing'}`);
    if (says === 'is' || says === 'has the id') return problems;
  }
  return problems;
}
