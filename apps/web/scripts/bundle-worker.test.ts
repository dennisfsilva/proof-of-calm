import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getManifest } from '@serwist/build';
import { afterEach, describe, expect, it } from 'vitest';
import { PRECACHE } from './bundle-worker';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A built dist/ with the shell, an asset, a hidden language's chunk and the published reference closes. */
function dist(): string {
  const dir = mkdtempSync(join(tmpdir(), 'poc-precache-'));
  dirs.push(dir);
  for (const file of [
    'app.html',
    '~offline.html',
    'assets/app-1.js',
    'assets/messages/de/today-1.js',
    'data/prices/index.json',
    'data/prices/BTC-EUR.json',
  ]) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), file);
  }
  return dir;
}

const urls = async (globPatterns: string[]) => {
  const { manifestEntries } = await getManifest({ ...PRECACHE, globPatterns, globDirectory: dist() });
  return (manifestEntries ?? []).map((entry) => entry.url).sort();
};

describe('the worker’s precache (ADR-0045 §5)', () => {
  it('lists the shell and the assets under the URLs the pages answer at', async () => {
    expect(await urls(PRECACHE.globPatterns)).toEqual(['/app', '/~offline', 'assets/app-1.js']);
  });

  it('leaves out the reference closes even under a pattern that matches them (Deviations of 2026-12-01)', async () => {
    const listed = await urls([...PRECACHE.globPatterns, '**/*.json']);
    expect(listed.filter((url) => url.startsWith('data/'))).toEqual([]);
  });
});
