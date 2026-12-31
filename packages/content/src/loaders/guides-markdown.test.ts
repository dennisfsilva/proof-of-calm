// The guide's form against GitHub's Markdown: no construct of the GFM specification or of GitHub's own additions is
// read as words, and what is read gives back every word a person sees.
import { describe, expect, it } from 'vitest';
import { CONSTRUCTS, changed, EN, english } from '../guide-fixture.ts';
import { type GuideText, parseGuide } from './guides.ts';

const RULE = 'The rule is one sentence.\n<!-- T1.q1 -->';
const errors = (source: string) => {
  const result = parseGuide(EN, source);
  return result.ok ? [] : result.error.map(({ detail }) => detail);
};

describe('what GitHub draws otherwise', () => {
  it.each(CONSTRUCTS)('refuses %s', (_, construct) => {
    expect(errors(changed(english, RULE, construct))[0]).toMatch(/^line (?:2[3-9]|3\d): /);
  });

  it.each(CONSTRUCTS.filter(([, construct]) => !/\n|^-+$|^ | $|^(?:[-+*] |\d+[.)])/.test(construct)))(
    'refuses %s in a title, a table and a quotation',
    (_, construct) => {
      expect(errors(changed(english, 'An example', construct))[0]).toMatch(/^line 41: /);
      expect(errors(changed(english, 'in May', construct))[0]).toMatch(/^line 45: /);
      expect(errors(changed(english, '«Quem', `«${construct} Quem`))[0]).toMatch(/^line 28: /);
    },
  );

  it.each([
    ['a link after the mark of words left out', '«Quem […](/en) guarda.»'],
    ['a letter of another script', '«Quem gu\u0430rda.»'],
  ])('refuses %s in a quotation', (_, quotation) => {
    expect(errors(changed(english, RULE, `> ${quotation}\n<!-- T1.q1 -->`))[0]).toMatch(/^line 25: "/);
  });

  it.each([
    ['a link with no word', 'See […](/en).'],
    ['a link with a space at its start', 'See[ the list](/en)'],
    ['a link with a space at its end', '[The list ](/en)says more.'],
    ['a bare address in capitals', 'More WWW.example.org'],
    ['two blocks with a no-break space between them', `${RULE}\n\u00a0\nMore.`],
    ['a line of spaces between two blocks', `${RULE}\n  \nMore.`],
    ['an id with two hyphens', '## More <!-- #g--more -->\n\nMore.'],
  ])('refuses %s', (_, line) => {
    expect(errors(changed(english, RULE, line))[0]).toMatch(/^line 2[5-7]: /);
  });
});

/** The words of a text as the page shows them. */
const shown = (text: GuideText) => text.map((piece) => (typeof piece === 'string' ? piece : piece.text)).join('');

describe('a guide built from allowed pieces', () => {
  it('gives back every word of every block, in its order', () => {
    let state = 7;
    const below = (count: number) => {
      state = (state * 48271) % 2147483647;
      return state % count;
    };
    const pick = <T>(from: readonly T[]) => from[below(from.length)] as T;
    const words = [
      'chapéu',
      '2.5%',
      '365\u00a0days',
      '(red',
      'or blue)',
      '“dry”',
      'n.º\u00a03',
      '1.',
      '-',
      '–',
      'who’s?',
      '€5',
    ];
    const signs = ['.', ',', ';', ':', '!', '…', '/'];
    type Piece = readonly [markdown: string, seen: string];
    const piece = (): Piece => {
      const word = pick(words);
      const target = pick(['/en', '#g-days', 'https://diariodarepublica.pt/umbrellas/3?a=1&b=2']);
      if (below(4) === 0) return [`[a ${word}](${target})`, `a ${word}`];
      return below(3) === 0 ? [`${word}${pick(signs)}`, `${word}${pick(signs)}`] : [word, word];
    };
    const text = (): Piece => {
      const pieces = Array.from({ length: 1 + below(6) }, piece).map(([markdown]) => markdown);
      const markdown = ['Umbrellas', ...pieces].join(' ');
      return [markdown, markdown.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')];
    };
    for (let run = 0; run < 300; run += 1) {
      const [paragraph, open, quote, title, ...cells] = Array.from({ length: 10 }, text) as Piece[];
      if (!paragraph || !open || !quote || !title) throw new Error('ten texts');
      const [one, two, three, four, five, six] = cells.map(([markdown]) => markdown);
      const blocks = [
        paragraph[0],
        `**Open** ${open[0]}`,
        `> «${quote[1]} […] fim»`,
        `| a | b | c |\n| --- | --- | --- |\n| ${one} | ${two} | ${three} |\n| ${four} |  | ${five} |`,
        `### ${title[1]} <!-- #g-more -->`,
        six,
      ];
      const result = parseGuide(
        EN,
        changed(
          english,
          RULE,
          `${blocks.join('\n<!-- our own -->\n\n').replace('-more -->\n<!-- our own -->', '-more -->')}\n<!-- our own -->`,
        ),
      );
      if (!result.ok) throw new Error(`${blocks.join('\n')}\n${result.error.map(({ detail }) => detail).join('\n')}`);
      const [section] = result.value.sections;
      const read = [...(section?.blocks ?? []), ...(section?.under[0]?.blocks.slice(0, 1) ?? [])].map((block) => {
        if (block.kind === 'text') return `${block.open ?? ''}${shown(block.text)}`;
        return block.kind === 'quote' ? block.text : block.rows.flat().map(shown);
      });
      const seen = cells.map(([, words]) => words);
      expect([section?.under[0]?.title, ...read]).toEqual([
        title[1],
        paragraph[1],
        `Open ${open[1]}`,
        `«${quote[1]} […] fim»`,
        [...seen.slice(0, 4), '', seen[4]],
        seen[5],
      ]);
    }
  });
});
