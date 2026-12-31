import { describe, expect, it } from 'vitest';
import { changed, EN, english, PT, portuguese } from './guide-fixture.ts';
import { guideProblems } from './guide-validate.ts';

const options = { today: '2026-03-02', allow: { PT: ['diariodarepublica.pt'] } };
/** What the comparison says once the Portuguese file, the English one, or both have one change. */
const differs = (pt: string, en = english) =>
  guideProblems(
    [
      { path: EN, source: en },
      { path: PT, source: pt },
    ],
    options,
  ).map(({ path, code, detail }) => {
    expect([path, code]).toEqual([PT, 'guide-languages-differ']);
    return detail;
  });
const inPortuguese = (from: string, to: string) => differs(changed(portuguese, from, to));
const address = 'https://diariodarepublica.pt/umbrellas/3';
const RULE = `[o artigo${String.fromCodePoint(0xa0)}3](${address})`;

describe('the comparison of the two languages of a guide', () => {
  it('passes the invented pair, whose page of this site has an address in each language', () => {
    expect(differs(portuguese)).toEqual([]);
  });

  it('finds a passage, a link, an open question and a quotation in one language only', () => {
    expect(inPortuguese('<!-- V1, T1.q1 -->', '<!-- V1 -->')).toEqual([
      'line 38, block 1 of #g-cover: rests on V1, and English (line 38) rests on T1.q1, V1; make the two the same',
    ]);
    expect(inPortuguese('[A lista dos talões](/pt/taloes)', 'A lista dos talões')).toEqual([
      'line 17, paragraph 3 of the opening: links to nothing, and English (line 17) links to a page of this site; make the two the same',
    ]);
    expect(inPortuguese('**Em aberto**', 'Em aberto')).toEqual([
      'line 33, block 1 of #g-only: is a paragraph, and English (line 33) is an open question; make the two the same',
    ]);
    expect(inPortuguese('fica com ele', 'fica com ela')).toEqual([
      expect.stringMatching(
        /^line 28, block 2 of #g-days: quotes «.+ela\.», and English \(line 28\) quotes «.+ele\.»; make the two the same$/,
      ),
    ]);
    expect(inPortuguese('seco.\n<!-- our', 'seco.\n<!-- T1.q1; our')).toEqual([
      'line 57, the end: rests on T1.q1, own, and English (line 57) rests on own; make the two the same',
    ]);
  });

  it('reads a table row by row and cell by cell: which cells are empty, and the addresses in each', () => {
    expect(inPortuguese('| em junho, segundo', '| em julho, segundo')).toEqual([]);
    expect(inPortuguese('| Azul |  | nunca |', '| Azul |  |  |')).toEqual([
      'line 46, column 3: holds nothing, and English (line 46) holds words; make the two the same',
    ]);
    const moved = changed(portuguese, `em junho, segundo ${RULE}`, 'em junho');
    expect(differs(changed(moved, '| nunca |', `| nunca, segundo ${RULE} |`))).toEqual([
      `line 45, column 3: links to nothing, and English (line 45) links to ${address}; make the two the same`,
      `line 46, column 3: links to ${address}, and English (line 46) links to nothing; make the two the same`,
    ]);
    expect(differs(portuguese, changed(english, '| Umbrella |', '|  |'))).toEqual([
      'line 43, block 1 of #g-example: has a head over columns 1, 2, 3, and English (line 43) has a head over columns 2, 3; make the two the same',
    ]);
  });

  it('counts the rows of a table, and names the first that differs', () => {
    const count = 'line 43, block 1 of #g-example: has 1 row, and English (line 43) has 2 rows; first difference';
    expect(inPortuguese('| Azul |  | nunca |\n', '')).toEqual([
      `${count}: row 2 in line 46 of the English file has no pair; make the two the same`,
    ]);
    const [row = ''] = /\| Vermelho .+\n/.exec(portuguese) ?? [];
    expect(inPortuguese(row, '')).toEqual([
      `${count}: line 45, column 2: holds nothing, and English (line 45) holds words; make the two the same`,
    ]);
  });

  it('names every pair that differs, since each stands alone', () => {
    const two = changed(changed(portuguese, '<!-- V1, T1.q1 -->', '<!-- V1 -->'), 'fica com ele', 'fica com ela');
    expect(differs(two)).toHaveLength(2);
    const [quote = ''] = /> «.+»/.exec(two) ?? [];
    const kind = changed(two, quote, 'Uma frase nossa.');
    expect(differs(kind)).toEqual([
      'line 28, block 2 of #g-days: is a paragraph, and English (line 28) is a quotation; make the two the same',
      expect.stringMatching(/^line 38, /),
    ]);
  });

  it('counts the blocks under a heading, says so once, and goes on with the next heading', () => {
    const text = 'A regra é uma frase.\n<!-- T1.q1 -->\n\n';
    const less = changed(portuguese, text, '');
    const count = 'line 23, #g-days: has 1 block, and English (line 23) has 2 blocks; first difference';
    const first = `${count}: line 25, block 1 of #g-days: is a quotation, and English (line 25) is a paragraph; make the two the same`;
    expect(differs(less)).toEqual([first]);
    expect(differs(changed(less, '<!-- V1, T1.q1 -->', '<!-- V1 -->'))).toEqual([
      first,
      'line 35, block 1 of #g-cover: rests on V1, and English (line 38) rests on T1.q1, V1; make the two the same',
    ]);
    const longer = `[As regras dos chapéus, artigo`;
    expect(inPortuguese(longer, `[As regras](${address})\n\n${longer}`)).toEqual([
      'line 49, #g-sources: has 3 blocks, and English (line 49) has 2 blocks; first difference: block 3 of #g-sources in line 55 of the Portuguese file has no pair; make the two the same',
    ]);
  });

  it('compares the headings before the blocks, and ends at the first that differs', () => {
    const other = changed(portuguese, '<!-- V1, T1.q1 -->', '<!-- V1 -->');
    expect(differs(changed(changed(other, '#g-cover', '#g-cape'), '#g-example', '#g-sample'))).toEqual([
      'line 36, the heading: has the id #g-cape, and English (line 36) has the id #g-cover; make the two the same',
    ]);
    expect(inPortuguese('#g-only, index', '#g-only')).toEqual([
      'line 31, the heading: is a ### heading, and English (line 31) is a ### heading in the index; make the two the same',
    ]);
    expect(inPortuguese('### A capa', '## A capa')).toEqual([
      'line 36, the heading: is a ## heading, and English (line 36) is a ### heading; make the two the same',
    ]);
    const more = '\n### Mais <!-- #g-more -->\n\nMais uma frase.\n\n---\n\nDevolve-o';
    expect(inPortuguese('\n---\n\nDevolve-o', more)).toEqual([
      'the heading in line 55 of the Portuguese file has no pair; make the two the same',
    ]);
  });

  it('names the line of a heading that has no text of its own', () => {
    const under = (id: string, title: string) =>
      `## Extra <!-- #${id} -->\n\n### Extra <!-- #g-extra -->\n\nExtra.\n<!-- T1.q1 -->\n\n## ${title}`;
    const pt = (id: string) => changed(portuguese, '## Fontes', under(id, 'Fontes'));
    const en = changed(english, '## Sources', under('g-more', 'Sources'));
    expect(differs(pt('g-more'), en)).toEqual([]);
    expect(differs(pt('g-mais'), en)).toEqual([
      'line 49, the heading: has the id #g-mais, and English (line 49) has the id #g-more; make the two the same',
    ]);
  });

  it('wants one day of the check and one day of the next in both files', () => {
    expect(inPortuguese('lastReviewed: 2026-03-02', 'lastReviewed: 2026-03-01')).toEqual([
      'line 1, the front matter: has lastReviewed 2026-03-01, and English (line 1) has lastReviewed 2026-03-02; make the two the same',
    ]);
    expect(inPortuguese('nextReviewDue: 2026-09-01', 'nextReviewDue: 2026-09-02')).toEqual([
      'line 1, the front matter: has nextReviewDue 2026-09-02, and English (line 1) has nextReviewDue 2026-09-01; make the two the same',
    ]);
  });
});
