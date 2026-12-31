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

const GRAMMAR =
  'is not read in a comment; write T1.q1, VE, or words: T1.q1 (words), or words that say "our own", with "; " between two; figures, acronyms and signs go in ( )';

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
    expect(sections.map(({ line, id, title }) => [line, id, title])).toEqual([
      [23, 'g-days', 'How the days are counted'],
      [41, 'g-example', 'An example'],
      [49, 'g-sources', 'Sources'],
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

  it('reads an empty cell in the head of a table', () => {
    const table = read(EN, changed(english, '| Umbrella | Lent |', '|  | Lent |')).sections[1]?.blocks[0];
    expect(table).toMatchObject({ head: ['', 'Lent', 'Brought back'] });
  });

  it('reads a file with CRLF line ends the same', () => {
    expect(read(EN, english.replaceAll('\n', '\r\n'))).toEqual(read(EN, english));
  });

  const RULE = 'The rule is one sentence.';
  const SIGNS =
    'is not read here; a text holds letters, digits, the signs , . : ; ? ! … - – ( ) / € % ’ “ ” « », links as [text](address) and {date:lastReviewed}, and may open with **Open**';
  const ONE_SPACE = 'no space at the start or the end of a text, and one between two words';
  const SPACES = 'line 25: guide-form: no space at the start or the end of a text, and one between two words';
  it.each<[string, string, string, string]>([
    [
      'a paragraph over two lines',
      RULE,
      'The rule is\none sentence.',
      'line 26: a paragraph stands on one line, with an empty line before the next block',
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
    ['an image', RULE, '![The rule](/rule)', `line 25: "![" ${SIGNS}`],
    ['a cell with no word', '| never |', '| – |', 'line 46: a text has at least one letter or digit'],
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
      'line 10: the link address "http://example.org" cannot be used; write https://…, /… for a page of this site, or #id for a heading',
    ],
    [
      'a target on another host by //',
      '(/en/slips)',
      '(//example.org)',
      'line 17: the link address "//example.org" cannot be used; write https://…, /… for a page of this site, or #id for a heading',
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
      'line 23: write a paragraph, a quotation or a table under this heading',
    ],
    ['a second title', RULE, '# Another title\n\nMore.', 'line 25: a guide has one # title, on its first line'],
    [
      'a fifth opening paragraph',
      '## How',
      'One more.\n\n## How',
      'line 23: a guide opens with its # title and four paragraphs: the answer in short, the day of the check, the ways on from there, and that the page speaks in general',
    ],
    [
      'a missing opening paragraph',
      'This page describes a made-up town.\n<!-- our own words -->\n\n',
      '',
      'line 20: a guide opens with its # title and four paragraphs: the answer in short, the day of the check, the ways on from there, and that the page speaks in general',
    ],
    ['a quotation without its marks', '> «Quem', '> Quem', 'line 28: write a quotation as > «…» on one line'],
    ['a mark in the head of a table', '| Umbrella |', '| *Umbrella* |', `line 43: "*" ${SIGNS}`],
    [
      'a table of two columns',
      '| Blue |  | never |',
      '| Blue | never |',
      'line 46: a table row has three cells between | signs, and one may be empty',
    ],
    ['a cell with two spaces before its words', '| Blue |', '|  Blue |', `line 46: ${ONE_SPACE}`],
    ['a cell with two spaces after its words', '| never |', '| never  |', `line 46: ${ONE_SPACE}`],
    ['a cell of three spaces', '| Blue |  |', '| Blue |   |', `line 46: ${ONE_SPACE}`],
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
      'line 26: write a comment as <!-- text -->, on a line of its own and with no -- in the text',
    ],
    [
      'a text straight after a comment',
      '<!-- T1.q1 -->',
      '<!-- T1.q1 -->\nMore.',
      'line 27: leave an empty line before the next block',
    ],
    ['a comment that says nothing on its block', '<!-- T1.q1 -->', '<!-- to do -->', `line 26: "to do" ${GRAMMAR}`],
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

  it.each([
    ['#g-days', '/pt', '/en#h-date', '/en/what-to-keep-1', 'https://example.org/a_b/C.aspx?l=TWpBd%3D&m=2#p-1'],
  ])('takes the targets of this site and https addresses', (...targets) => {
    for (const target of targets) {
      const { ways } = read(EN, changed(english, '(/en/slips)', `(${target})`));
      expect(ways).toMatchObject({ text: [{ text: 'The list of slips', href: target }, {}] });
    }
  });

  it.each([
    ...['/\\example.org', '//example.org', '/en//slips', '/en/', '/', '/En', '/en/../slips', '/en?x=1', '/en#h--date'],
    ...['#', '#G-days', '#g-days-', 'g-days', 'mailto:town@example.org', 'javascript:alert', 'HTTPS://example.org/'],
    ...['https://example.org', 'https://Example.org/', 'https://example.org/a/../b', 'https:/example.org/'],
    ...['https://town@example.org/', 'https://town:key@example.org/', 'https://example.org\\@example.com/'],
    ...[
      'https://example.org/?a=\\b',
      'https://example.org/?a=1&copy;=2',
      'https://example.org/ü',
      'https://example.org:443/',
      'https://%/',
    ],
  ])('refuses the target %s', (target) => {
    expect(refused(changed(english, '(/en/slips)', `(${target})`))).toEqual([
      `guide-form: line 17: the link address "${target}" cannot be used; write https://…, /… for a page of this site, or #id for a heading`,
    ]);
  });

  it.each([
    '<!-- T1.q1 --> words <!-- our own -->',
    '<!-- T1.q1 --> words',
    '<!-- T1.q1 -- our own -->',
    '<!-- look again: in spring --> words <!-- T1.q1 -->',
    '<!-- T1.q1 --!> words -->',
    '<!--T1.q1-->',
  ])('refuses the comment line %s, where GitHub may show words', (line) => {
    expect(refused(changed(english, 'one sentence.\n<!-- T1.q1 -->', `one sentence.\n${line}`))).toEqual([
      'guide-form: line 26: write a comment as <!-- text -->, on a line of its own and with no -- in the text',
    ]);
  });

  const basisOf = (said: string) => changed(english, '<!-- K.q1, VE -->', `<!-- ${said} -->`);
  it.each([
    ['T1.q1, T1.q3', 'T1.q1', 'T1.q3'],
    ['the cost: G8.q6; the first day: V10, VD2', 'G8.q6', 'V10', 'VD2'],
    ['R1, VE (by the law: Code, article 58.º-A n.os 3; our own; T1.q1, look again)', 'R1', 'VE'],
    ['a drawing of our own making; the ribs: B1.q1', 'B1.q1', 'own'],
    ['T1.q1 (two); our own count (of 3)', 'T1.q1', 'own'],
    ['from our own shed: the ribs, all, bent', 'own'],
    ["the rule’s made-up words, and the town's: T1.q1", 'T1.q1'],
    ['look again: in spring, T1.q1; VE & 3'],
  ])('reads the comment %s', (said, ...basis) => {
    expect(read(EN, basisOf(said)).sections[0]?.under[0]?.blocks[0]?.basis).toEqual(basis);
  });

  it.each([
    ...['T1.q1, g9.q99', 'T1.q1, q9', 'T1.q1 to q99', 'T1.q1/q2', 'T1.q1, Kq9', 'V-9', 'T1.q1, T1q1', 'T1.Q1'],
    ...['T1.q1a', 'T1.q01', 'T1.q1, K', 'T1.q1, K.q', 'T1.q1–q3', 'T1.q1 & VE', 'T1.q1 (2', 'T1.q1(x)', 'T1.q1(x)2'],
    ...['K.q1, Ve', 'K.q1, ve', 'K.q1, kq', 'Ve', 'K.q1 VE', 'K.q1,VE', 'K.q1,', 'K.q1 (a), VE'],
    ...['our own 3 days', 'K.q1, our own count', 'our own count, VE', 've and our own count', 'our own ve: K.q1'],
    ...['K.q1, Ve: T1.q1', 'K.q1: T1.q1', ': T1.q1', '(T1.q1)'],
  ])('refuses the comment %s', (said) => {
    expect(refused(basisOf(said))).toEqual([`guide-form: line 34: "${said}" ${GRAMMAR}`]);
  });

  it('refuses the one item of a comment that it cannot read', () => {
    expect(refused(basisOf('K.q1; VE and more; our own'))).toEqual([`guide-form: line 34: "VE and more" ${GRAMMAR}`]);
    expect(refused(basisOf('K.q1 (a) (b)'))).toEqual([`guide-form: line 34: "K.q1 (a)" ${GRAMMAR}`]);
    expect(refused(basisOf('the count (our own)'))).toEqual([`guide-form: line 34: "the count" ${GRAMMAR}`]);
    expect(refused(basisOf('K.q1;VE'))).toEqual([`guide-form: line 34: "K.q1;VE" ${GRAMMAR}`]);
    expect(refused(basisOf('K.q1; '))).toEqual([`guide-form: line 34: "" ${GRAMMAR}`]);
  });

  it.each([
    ...['Look again: T1.q1', 'look again T1.q1', 'LOOK AGAIN: T1.q1', 'look  again: T1.q1', 'look-again: T1.q1'],
    ...['look again:T1.q1', 'look again', 'look again; T1.q1', 'Look again at our own page', 'K.q1; look again: T1.q1'],
  ])('refuses the reminder %s in another writing', (said) => {
    expect(refused(basisOf(said))).toEqual([
      'guide-form: line 34: write a reminder as <!-- look again: … -->, in a comment of its own',
    ]);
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
