// Each passage a guide names is a row of the research on the law, read there twice. A test and no part of
// `pnpm validate:content`: the documents are no content. A later read of the law is a new file, so the files are found
// by name, here and in packages/content/turbo.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EN, english, PT, portuguese } from './guide-fixture.ts';
import { type Guide, PASSAGE, parseGuide } from './loaders/guides.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const research = readdirSync(`${root}docs/research`).filter((name) => /^legal-.*\.md$/.test(name));
const ROW = /^\| *([^ |]+) *\|/gm;
const known = new Set(
  research
    .flatMap((name) => [...readFileSync(`${root}docs/research/${name}`, 'utf8').matchAll(ROW)])
    .map(([, cell = '']) => cell)
    .filter((cell) => PASSAGE.test(cell)),
);

/** The passages of a guide that no research file has, each with the line of its block. */
function unknown({ lead, checked, ways, general, sections, end }: Guide): string[] {
  const parts = sections.flatMap((section) => [section, ...section.under]);
  const blocks = [lead, checked, ways, general, ...parts.flatMap(({ blocks }) => blocks), end];
  return blocks.flatMap(({ basis, line }) =>
    basis.filter((id) => id !== 'own' && !known.has(id)).map((id) => `line ${line}: ${id}`),
  );
}
const read = (path: string, source: string) => {
  const parsed = parseGuide(path, source);
  if (!parsed.ok) throw new Error(parsed.error.map(({ detail }) => detail).join('\n'));
  return unknown(parsed.value);
};

describe('the passages a guide names', () => {
  it('are read from the first column of the research tables', () => {
    expect([...known]).toEqual(expect.arrayContaining(['T1.q1', 'G1.q9', 'P1.q1', 'K.q1', 'VE', 'VD2', 'R1', 'BS1']));
    expect(known).not.toContain('VAT'); // a first cell of legal-regime.md, and no passage
    // The reader takes the form of every one of them.
    const all = english.replace('<!-- K.q1, VE -->', `<!-- ${[...known].join(', ')} -->`);
    expect(read(EN, all)).toEqual([]);
  });

  it('are found missing with their line', () => {
    expect(read(EN, english)).toEqual([]);
    expect(read(PT, portuguese.replace('T1.q1, G1.q9', 'T1.q1, G9.q99'))).toEqual(['line 10: G9.q99']);
    for (const slip of ['VZ', 'VD9', 'T1.q999']) {
      expect(read(EN, english.replace('K.q1, VE', `K.q1, ${slip}`))).toEqual([`line 33: ${slip}`]);
    }
  });

  it('are rows of the research in every guide of the repository', () => {
    const folder = `${root}packages/content/guides`;
    const guides = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.md')) : [];
    for (const name of guides)
      expect([name, read(name, readFileSync(`${folder}/${name}`, 'utf8'))]).toEqual([name, []]);
  });
});
