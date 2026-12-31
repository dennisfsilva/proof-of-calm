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

describe('the comparison of the two languages of a guide', () => {
  it('passes the invented pair, whose page of this site has an address in each language', () => {
    expect(differs(portuguese)).toEqual([]);
  });

  it('finds a passage, a link, a row, an open question and a quotation in one language only', () => {
    expect(inPortuguese('<!-- V1, T1.q1 -->', '<!-- V1 -->')).toEqual([
      'line 38, block 1 of #g-cover: rests on V1, and English (line 38) rests on T1.q1, V1',
    ]);
    expect(inPortuguese('[A lista dos talões](/pt/taloes)', 'A lista dos talões')).toEqual([
      'line 17, paragraph 3 of the opening: links to nothing, and English (line 17) links to a page of this site',
    ]);
    expect(inPortuguese('| em junho, segundo', '| em julho, segundo')).toEqual([]);
    expect(inPortuguese('| Azul |  | nunca |\n', '')).toEqual([
      'line 43, block 1 of #g-example: has rows 1, and English (line 43) has rows 2',
    ]);
    expect(inPortuguese('**Em aberto**', 'Em aberto')).toEqual([
      'line 33, block 1 of #g-only: is a paragraph, and English (line 33) is an open question',
    ]);
    expect(inPortuguese('fica com ele', 'fica com ela')).toEqual([
      expect.stringMatching(
        /^line 28, block 2 of #g-days: quotes «.+ela\.», and English \(line 28\) quotes «.+ele\.»$/,
      ),
    ]);
  });

  it('names every row that differs, since each stands alone', () => {
    const two = changed(changed(portuguese, '<!-- V1, T1.q1 -->', '<!-- V1 -->'), 'fica com ele', 'fica com ela');
    expect(differs(two)).toHaveLength(2);
  });

  it('ends at the first difference in the order, and names both lines', () => {
    expect(inPortuguese('#g-cover', '#g-cape')).toEqual([
      'line 38, the heading above: has the id #g-cape, and English (line 38) has the id #g-cover',
    ]);
    expect(inPortuguese('#g-only, index', '#g-only')).toEqual([
      'line 33, the heading above: is under it, and English (line 33) is under it, in the index',
    ]);
    const section = `## Mais <!-- #g-more -->\n\nMais uma frase.\n<!-- T1.q1 -->\n\n## Fontes`;
    expect(inPortuguese('## Fontes', section)).toEqual([
      'line 51, the heading above: has the id #g-more, and English (line 51) has the id #g-sources',
    ]);
    expect(
      inPortuguese('A regra é uma frase.\n<!-- T1.q1 -->\n', 'A regra.\n<!-- T1.q1 -->\n\nOutra.\n<!-- T1.q1 -->\n'),
    ).toEqual(['line 28, block 2 of #g-days: is a paragraph, and English (line 28) is a quotation']);
    const longer = changed(
      portuguese,
      '[As regras dos chapéus, artigo',
      `[Mais](${address})\n\n[As regras dos chapéus, artigo`,
    );
    expect(differs(longer)).toEqual([
      'line 55, block 3 of #g-sources: English has the end there (line 57); both languages keep one order',
    ]);
  });

  it('wants one day of the check and one day of the next in both files', () => {
    expect(inPortuguese('lastReviewed: 2026-03-02', 'lastReviewed: 2026-03-01')).toEqual([
      'line 1, the front matter: has lastReviewed 2026-03-01, and English (line 1) has lastReviewed 2026-03-02',
    ]);
    expect(inPortuguese('nextReviewDue: 2026-09-01', 'nextReviewDue: 2026-09-02')).toEqual([
      'line 1, the front matter: has nextReviewDue 2026-09-02, and English (line 1) has nextReviewDue 2026-09-01',
    ]);
  });
});
