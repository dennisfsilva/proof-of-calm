// The guide's closed form (README.md, A guide), on an invented guide: what each construct becomes, and one problem
// with its line for each form that is not in it.
import { describe, expect, it } from 'vitest';
import { changed, EN, english, PT, portuguese } from '../guide-fixture.ts';
import { type Guide, parseGuide } from './guides.ts';

const NBSP = String.fromCodePoint(0xa0);
const RULES = 'https://diariodarepublica.pt/umbrellas/3';

function read(path: string, source: string): Guide {
  const result = parseGuide(path, source);
  if (!result.ok) throw new Error(result.error.map(({ detail }) => detail).join('\n'));
  return result.value;
}

const refused = (source: string, path = EN) => {
  const result = parseGuide(path, source);
  return result.ok ? [] : result.error.map(({ code, detail }) => `${code}: ${detail}`);
};

describe('parseGuide', () => {
  it('reads the front matter, the title and the four paragraphs that open a guide', () => {
    const guide = read(EN, english);
    expect(guide).toMatchObject({
      country: 'PT',
      lastReviewed: '2026-03-02',
      nextReviewDue: '2026-09-01',
      reviewedBy: 'owner',
      title: 'Borrowing an umbrella in Exemplo',
    });
    expect(guide.lead).toEqual({
      kind: 'text',
      line: 10,
      basis: ['T1.q1', 'G1.q9'],
      text: [
        `An umbrella kept for 365${NBSP}days is yours, by `,
        { text: `the umbrella rules, article${NBSP}3`, href: RULES },
        '.',
      ],
    });
    expect(guide.checked).toMatchObject({ text: ['We read every line on {date:lastReviewed}.'], basis: ['own'] });
    expect(guide.ways).toMatchObject({
      text: [{ text: 'The list of slips', href: '/en/slips' }, ' says which papers a borrower keeps.'],
      basis: ['G1.q32', 'own'],
    });
    expect(guide.general).toMatchObject({ text: ['This page describes a made-up town.'], basis: ['own'] });
    expect(guide.end).toMatchObject({ kind: 'text', text: ['Bring it back dry.'], basis: ['own'] });
  });

  it('reads the sections, the subheadings under them and which of those the index names', () => {
    const { sections } = read(EN, english);
    expect(sections.map(({ id, title }) => [id, title])).toEqual([
      ['g-days', 'How the days are counted'],
      ['g-example', 'An example'],
      ['g-sources', 'Sources'],
    ]);
    expect(sections[0]?.under.map(({ id, title, inIndex }) => [id, title, inIndex])).toEqual([
      ['g-only', 'The handle', true],
      ['g-cover', 'The cover', false],
    ]);
    expect(sections[2]?.blocks.map(({ basis }) => basis)).toEqual([[], []]);
  });

  it('reads the quotation, the open word in each language and the table', () => {
    const { sections } = read(EN, english);
    expect(sections[0]?.blocks[1]).toEqual({
      kind: 'quote',
      line: 28,
      basis: ['T1.q1'],
      text: `«Quem guarda o chapéu 365${NBSP}dias […] fica com ele.»`,
    });
    expect(sections[0]?.under[0]?.blocks).toEqual([
      {
        kind: 'text',
        line: 33,
        basis: ['K.q1', 'VE'],
        open: 'Open',
        text: [' in the rules we read: whether the handle counts. See ', { text: 'the days', href: '#g-days' }, '.'],
      },
    ]);
    expect(read(PT, portuguese).sections[0]?.under[0]?.blocks[0]).toMatchObject({ open: 'Em aberto' });
    expect(sections[1]?.blocks).toEqual([
      {
        kind: 'table',
        line: 43,
        basis: ['own'],
        head: ['Umbrella', 'Lent', 'Brought back'],
        rows: [
          [['Red'], ['in May'], ['in June, by ', { text: `article${NBSP}3`, href: RULES }]],
          [['Blue'], [], ['never']],
        ],
      },
    ]);
  });

  it('reads a file with CRLF line ends the same', () => {
    expect(read(EN, english.replaceAll('\n', '\r\n'))).toEqual(read(EN, english));
  });

  const RULE = 'The rule is one sentence.';
  const SIGNS =
    'is not read here; a text holds words, links as [text](address) and {date:lastReviewed}, and may open with **Open**';
  const SPACES = 'line 25: guide-form: no space at the start or the end of a text, and one between two words';
  it.each<[string, string, string, string]>([
    [
      'a paragraph over two lines',
      RULE,
      'The rule is\none sentence.',
      'line 26: a paragraph stands on one line, with a blank line before the next block',
    ],
    [
      'a list',
      RULE,
      '- The rule is one sentence.',
      'line 25: a guide has no list; write sentences, each paragraph on one line',
    ],
    [
      'a numbered list',
      RULE,
      '1. The rule is one sentence.',
      'line 25: a guide has no list; write sentences, each paragraph on one line',
    ],
    ['code', RULE, 'The `rule` is one sentence.', `line 25: "\`" ${SIGNS}`],
    ['a fence', RULE, '```', `line 25: "\`" ${SIGNS}`],
    ['HTML', RULE, 'The <b>rule</b> is one sentence.', `line 25: "<" ${SIGNS}`],
    ['an entity', RULE, 'The rule&nbsp;is one sentence.', `line 25: "&" ${SIGNS}`],
    ['an image', RULE, '![The rule](/rule.png)', `line 25: "![" ${SIGNS}`],
    ['bold inside a paragraph', RULE, 'The **rule** is one sentence.', `line 25: "*" ${SIGNS}`],
    ['another bold word at the start', RULE, '**Rule** in one sentence.', `line 25: "*" ${SIGNS}`],
    ['another placeholder', RULE, 'The rule of {date:nextReviewDue}.', `line 25: "{" ${SIGNS}`],
    ['a bare address', RULE, `The rule is at ${RULES}.`, `line 25: "://" ${SIGNS}`],
    ['a link with no target', RULE, 'The [rule]() is one sentence.', `line 25: "[" ${SIGNS}`],
    ['a space at the end', RULE, `${RULE} `, SPACES.replace(' guide-form:', '')],
    ['an indent', RULE, `    ${RULE}`, SPACES.replace(' guide-form:', '')],
    ['two spaces between words', RULE, 'The rule  is one sentence.', SPACES.replace(' guide-form:', '')],
    [
      'a target that is not https',
      `(${RULES})`,
      '(http://example.org)',
      'line 10: "http://example.org" is no target; a link goes to https://…, to /… on this site or to the #id of a heading',
    ],
    [
      'a target on another host by //',
      '(/en/slips)',
      '(//example.org)',
      'line 17: "//example.org" is no target; a link goes to https://…, to /… on this site or to the #id of a heading',
    ],
    ['a link to no heading', '(#g-days)', '(#g-day)', 'line 33: no heading has the id #g-day'],
    ['an id twice', '#g-example', '#g-days', 'line 41: a heading above has the id #g-days already'],
    [
      'a heading with no id',
      '## An example <!-- #g-example -->',
      '## An example',
      'line 41: write a heading as ## Title <!-- #id -->, or ### Title <!-- #id, index --> where the index names it',
    ],
    [
      'a fourth heading level',
      '### The cover',
      '#### The cover',
      'line 36: write a heading as ## Title <!-- #id -->, or ### Title <!-- #id, index --> where the index names it',
    ],
    [
      'a section marked for the index',
      '#g-example',
      '#g-example, index',
      'line 41: the index names every section; only a ### heading takes the mark',
    ],
    [
      'a subheading before any section',
      '## How the days',
      '### How the days',
      'line 23: a ### heading stands under a ## heading',
    ],
    [
      'a heading with nothing under it',
      `${RULE}\n<!-- T1.q1 -->\n\n> «`,
      '## Next <!-- #g-next -->\n\n> «',
      'line 23: a heading has text under it',
    ],
    ['a second title', RULE, '# Another title\n\nMore.', 'line 25: a guide has one # title, on its first line'],
    [
      'a fifth opening paragraph',
      '## How',
      'One more.\n\n## How',
      'line 23: a guide opens with its # title and four paragraphs: the lead, the check, the ways on and what is general',
    ],
    [
      'a missing opening paragraph',
      'This page describes a made-up town.\n<!-- our own words -->\n\n',
      '',
      'line 20: a guide opens with its # title and four paragraphs: the lead, the check, the ways on and what is general',
    ],
    ['a quotation without its marks', '> «Quem', '> Quem', 'line 28: write a quotation as > «…» on one line'],
    ['a mark in the head of a table', '| Umbrella |', '| *Umbrella* |', `line 43: "*" ${SIGNS}`],
    [
      'a table of two columns',
      '| Blue |  | never |',
      '| Blue | never |',
      'line 46: a table row has three cells between | signs, and one may be empty',
    ],
    [
      'a table with no row',
      RULE,
      '| One | Two | Three |\n| --- | --- | --- |',
      'line 25: a table has a head, a line of | --- | --- | --- | and at least one row',
    ],
    [
      'a table with another second line',
      '| --- | --- | --- |',
      '| :-- | --- | --- |',
      'line 43: a table has a head, a line of | --- | --- | --- | and at least one row',
    ],
    [
      'a comment after a blank line',
      '<!-- T1.q1 -->',
      '\n<!-- T1.q1 -->',
      'line 27: a comment stands on the line under its paragraph, quotation or table',
    ],
    [
      'a comment under a heading',
      '<!-- #g-days -->',
      '<!-- #g-days -->\n<!-- T1.q1 -->',
      'line 24: a comment stands on the line under its paragraph, quotation or table',
    ],
    [
      'a comment over two lines',
      '<!-- T1.q1 -->',
      '<!-- T1.q1,\nT1.q2 -->',
      'line 26: write a comment on one line, as <!-- text -->',
    ],
    [
      'a text straight after a comment',
      '<!-- T1.q1 -->',
      '<!-- T1.q1 -->\nMore.',
      'line 27: leave a blank line before the next block',
    ],
    [
      'a comment that says nothing on its block',
      '<!-- T1.q1 -->',
      '<!-- to do -->',
      'line 26: a comment names its passages (T1.q1), says "our own", or begins "look again:"',
    ],
    [
      'no line before the end',
      '\n---\n\nBring',
      '\nBring',
      'line 55: a guide ends with a line of --- and one paragraph',
    ],
    [
      'two paragraphs at the end',
      'Bring it back dry.',
      'Bring it back.\n\nBring it dry.',
      'line 59: a guide ends with a line of --- and one paragraph',
    ],
  ])('refuses %s, by its line', (_, from, to, detail) => {
    expect(refused(changed(english, from, to))[0]).toBe(`guide-form: ${detail}`);
    expect(refused(changed(english, from, to))).toHaveLength(1);
  });

  it('refuses the open word of the other language', () => {
    expect(refused(changed(portuguese, '**Em aberto**', '**Open**'), PT)).toEqual([
      `guide-form: line 33: "*" ${SIGNS.replace('**Open**', '**Em aberto**')}`,
    ]);
  });

  it('refuses a front matter that is not the four keys, in the form of a module’s', () => {
    expect(refused(changed(english, 'country: PT\n', ''))).toEqual(['schema: country: Use PT']);
    expect(refused(changed(english, 'reviewedBy: owner', 'reviewedBy: owner\nslug: x'))).toEqual([
      'schema: Remove slug: a guide has country, lastReviewed, nextReviewDue and reviewedBy',
    ]);
    expect(refused(changed(english, 'country: PT', 'country: "PT"'))).toEqual([
      'guide-front-matter: line 2: write country as plain text, with no quotes, brackets, or braces',
    ]);
    expect(refused(`\n${english}`)).toEqual([
      'guide-front-matter: open the file with front matter between 2 --- lines',
    ]);
    expect(refused('# A title')).toEqual(['guide-front-matter: open the file with front matter between 2 --- lines']);
  });

  it('refuses a file whose name says neither language', () => {
    expect(refused(english, 'packages/content/guides/portugal.de.md')).toEqual([
      'file-name: name a guide portugal.en.md or portugal.pt-PT.md',
    ]);
  });

  it('gives every problem of a file at once', () => {
    const two = changed(changed(english, RULE, `${RULE} `), 'Bring it back dry.', '- Bring it back.');
    expect(refused(two)).toHaveLength(2);
  });
});
