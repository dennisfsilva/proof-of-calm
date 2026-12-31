import { describe, expect, it } from 'vitest';
import { changed, EN, english, PT, portuguese } from './guide-fixture.ts';
import { guideProblems } from './guide-validate.ts';

const NO_BREAK = String.fromCodePoint(0xa0);
const options = { today: '2026-03-02', allow: { PT: ['diariodarepublica.pt'], EU: ['europa.eu'] } };
// One changed language also differs from the other: guide-languages.test.ts holds that check.
const check = (en: string, pt: string, given = options) =>
  guideProblems(
    [
      { path: EN, source: en },
      { path: PT, source: pt },
    ],
    given,
  ).filter(({ code }) => code !== 'guide-languages-differ');
const inEnglish = (from: string, to: string) => check(changed(english, from, to), portuguese);
const inPortuguese = (from: string, to: string) => check(english, changed(portuguese, from, to));

describe('the check of the guides', () => {
  it('passes the invented guide in both languages, and a folder without a guide', () => {
    expect(check(english, portuguese)).toEqual([]);
    expect(guideProblems([], options)).toEqual([]);
  });

  it('names a banned word with its line, in each language', () => {
    const banned = { code: 'banned-advice', detail: expect.stringMatching(/^line 25: /) };
    expect(inEnglish('The rule is one', 'A guaranteed rule is one')).toEqual([{ ...banned, path: EN }]);
    expect(inPortuguese('A regra é uma', 'A regra garantida é uma')).toEqual([{ ...banned, path: PT }]);
  });

  it('reads titles, table cells and link texts as a person sees them', () => {
    const fields = (problems: ReturnType<typeof check>) => problems.map(({ detail }) => detail.split(':')[0]);
    expect(fields(inEnglish('# Borrowing an', '# A guaranteed'))).toEqual(['the title']);
    expect(fields(inEnglish('### The handle', '### The guaranteed handle'))).toEqual(['the title of #g-only']);
    expect(fields(inEnglish('| Lent |', '| Guaranteed |'))).toEqual(['line 43, column 2']);
    expect(fields(inEnglish('| never |', '| guaranteed |'))).toEqual(['line 46, column 3']);
    expect(fields(inEnglish('[the days]', '[the guaranteed days]'))).toEqual(['line 33']);
  });

  it('wants the joins of CONTENT-STYLE §4, in each language', () => {
    const loose = { code: 'figure-join' };
    expect(inEnglish(`365${NO_BREAK}days is`, '365 days is')).toMatchObject([{ ...loose, path: EN }]);
    expect(inPortuguese(`365${NO_BREAK}dias é`, '365 dias é')).toMatchObject([{ ...loose, path: PT }]);
    expect(inEnglish('The rule is one', 'The 365-day rule is one')).toMatchObject([
      { path: EN, code: 'number-unit-hyphen', detail: expect.stringMatching(/^line 25: /) },
    ]);
  });

  it('writes a decimal as the language does, and a quotation as Portuguese in both', () => {
    const separator = { code: 'decimal-separator' };
    expect(inEnglish('costs 2.5%', 'costs 2,5%')).toMatchObject([{ ...separator, path: EN }]);
    expect(inPortuguese('custa 2,5%', 'custa 2.5%')).toMatchObject([{ ...separator, path: PT }]);
    expect(inEnglish('fica com ele', 'paga 2,5%')).toEqual([]);
    expect(inEnglish('fica com ele', 'paga 2.5%')).toMatchObject([
      { ...separator, path: EN, detail: expect.stringMatching(/^line 28/) },
    ]);
  });

  it('takes outside addresses from the allow-list only, each named once with its line', () => {
    const elsewhere = english.replaceAll('https://diariodarepublica.pt/', 'https://example.com/');
    expect(check(elsewhere, portuguese)).toEqual([
      { path: EN, code: 'source-not-allowed', detail: 'line 10: https://example.com/umbrellas/3' },
    ]);
    const european = english.replaceAll('https://diariodarepublica.pt/', 'https://europa.eu/');
    expect(check(european, portuguese)).toEqual([]);
  });

  it('lists under Sources every address above it', () => {
    const address = (page: string) => `https://diariodarepublica.pt/umbrellas/${page}`;
    expect(
      inEnglish(`in June, by [article~3](${address('3')})`.replace('~', NO_BREAK), `[here](${address('4')})`),
    ).toEqual([
      {
        path: EN,
        code: 'guide-source-unlisted',
        detail: `line 45: ${address('4')} is not under the last heading, Sources`,
      },
    ]);
    expect(inPortuguese('Devolve-o seco.', `Devolve-o [seco](${address('5')}).`)).toMatchObject([
      { path: PT, code: 'guide-source-unlisted' },
    ]);
  });

  it('links to the pages of this site in the language of the file', () => {
    const wrong = (path: string, line: number, href: string, start: string) => ({
      path,
      code: 'guide-page-language',
      detail: `line ${line}: ${href} does not begin with ${start}; write the address of the page in this file’s language`,
    });
    expect(inPortuguese('(/pt/taloes)', '(/en/slips)')).toEqual([wrong(PT, 17, '/en/slips', '/pt')]);
    expect(inEnglish('(/en/slips)', '(/pt#top)')).toEqual([wrong(EN, 17, '/pt#top', '/en')]);
    expect(inEnglish('(/en/slips)', '(/english)')).toEqual([wrong(EN, 17, '/english', '/en')]);
    expect(inEnglish('| never |', '| [never](/slips) |')).toEqual([wrong(EN, 46, '/slips', '/en')]);
    for (const right of ['(/en)', '(/en#top)', '(/en/slips#top)']) expect(inEnglish('(/en/slips)', right)).toEqual([]);
  });

  it('wants what each block rests on, from the lead to the end, and nothing under Sources', () => {
    const bare = (line: number) => ({
      path: EN,
      code: 'guide-basis',
      detail: `line ${line}: name on the next line what it rests on, as <!-- T1.q1 --> or <!-- our own … -->`,
    });
    expect(inEnglish('\n<!-- our own words -->', '')).toEqual([bare(20)]);
    expect(inEnglish('\n<!-- K.q1, VE -->', '')).toEqual([bare(33)]);
    expect(inEnglish('\n<!-- our own example -->', '')).toEqual([bare(43)]);
    expect(inEnglish('dry.\n<!-- our own words on umbrellas -->', 'dry.')).toEqual([bare(57)]);
  });

  it('wants the day of the check in the second paragraph, written as its token', () => {
    expect(inEnglish('every line on {date:lastReviewed}.', 'every line in March.')).toEqual([
      { path: EN, code: 'guide-checked-day', detail: 'line 14: say the day of the check as {date:lastReviewed}' },
    ]);
  });

  it('publishes only what the owner has read, and no more than a year past its next review', () => {
    const drafts = [english, portuguese].map((source) =>
      changed(source, 'reviewedBy: owner', 'reviewedBy: agent-draft'),
    );
    expect(check(drafts[0] ?? '', portuguese).map(({ code }) => code)).toEqual(['agent-draft']);
    expect(check(english, drafts[1] ?? '').map(({ path, code }) => [path, code])).toEqual([[PT, 'agent-draft']]);
    const late = check(english, portuguese, { ...options, today: '2027-09-02' });
    expect(late.map(({ code }) => code)).toEqual(['review-overdue', 'review-overdue']);
  });

  it('wants both languages, and does not call one missing because its text has a fault', () => {
    expect(guideProblems([{ path: EN, source: english }], options)).toEqual([
      { path: PT, code: 'guide-language-missing', detail: 'a guide stands in English and in Portuguese' },
    ]);
    expect(guideProblems([{ path: PT, source: portuguese }], options)).toMatchObject([{ path: EN }]);
    expect(inPortuguese('A regra é uma frase.', '- A regra')).toMatchObject([{ path: PT, code: 'guide-form' }]);
  });
});
