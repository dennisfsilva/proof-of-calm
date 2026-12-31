import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { readGuides } from '../src/site/guides';
import { guideFiles } from './guide-files';

it('reads the texts of the guide from their folder, whatever else lies in it, and none when it is not there', () => {
  const root = mkdtempSync(join(tmpdir(), 'guides-'));
  try {
    expect(guideFiles(root)).toEqual({});
    const folder = join(root, 'packages/content/guides');
    mkdirSync(folder, { recursive: true });
    for (const name of ['README.md', 'portugal.en.md', 'portugal.pt-PT.md']) writeFileSync(join(folder, name), name);
    expect(guideFiles(root)).toEqual({
      'packages/content/guides/portugal.en.md': 'portugal.en.md',
      'packages/content/guides/portugal.pt-PT.md': 'portugal.pt-PT.md',
    });
  } finally {
    rmSync(root, { recursive: true });
  }
});

it('finds the texts of this repository whole, in both languages or in none', () => {
  expect([0, 2]).toContain(Object.keys(readGuides(guideFiles())).length);
});
