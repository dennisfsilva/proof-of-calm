import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { getManifest } from '@serwist/build';
import type { PrecacheEntry, SerwistOptions } from 'serwist';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DOCUMENTS } from '../lib/documents';
import { PRECACHE } from './bundle-worker';

const documents = Object.values(DOCUMENTS);

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.unstubAllGlobals();
  vi.doUnmock('serwist');
  vi.resetModules();
});

/** A built dist/ with each app's document, an asset, a hidden language's chunk and the published reference closes. */
function dist(): string {
  const dir = mkdtempSync(join(tmpdir(), 'poc-precache-'));
  dirs.push(dir);
  for (const file of [
    ...documents.map((document) => document.file),
    '~offline.html',
    'assets/planner-1.js',
    'assets/messages/de/today-1.js',
    'data/prices/index.json',
    'data/prices/BTC-EUR.json',
  ]) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), file);
  }
  return dir;
}

const manifest = async (globPatterns: string[]) => {
  const { manifestEntries } = await getManifest({ ...PRECACHE, globPatterns, globDirectory: dist() });
  return manifestEntries ?? [];
};
const urls = async (globPatterns: string[]) => (await manifest(globPatterns)).map((entry) => entry.url).sort();

/** Starts src/sw.ts on a precache list, as a browser does before it installs, and returns what it asked of Serwist. */
async function startWorker(entries: PrecacheEntry[]): Promise<SerwistOptions> {
  const asked: SerwistOptions[] = [];
  vi.stubGlobal('self', { __SW_MANIFEST: entries, addEventListener: () => {} });
  vi.stubGlobal('location', new URL('https://example.test/sw.js'));
  vi.stubGlobal('__APP_ROUTES__', APP_ROUTES);
  vi.resetModules();
  vi.doMock('serwist', async (original) => {
    const serwist = await original<typeof import('serwist')>();
    // Serwist's own class, so its constructor still refuses a navigation fallback that is not precached.
    class Recorded extends serwist.Serwist {
      constructor(options: SerwistOptions = {}) {
        super(options);
        asked.push(options);
      }
    }
    return { ...serwist, Serwist: Recorded };
  });
  // A path in a variable: tsconfig.sw.json checks the worker with the webworker library, this file's configuration not.
  const worker: string = '../src/sw.ts';
  await import(/* @vite-ignore */ worker);
  const [options] = asked;
  if (options === undefined) throw new Error('src/sw.ts made no Serwist');
  return options;
}

describe('the worker’s precache (ADR-0045 §5)', () => {
  it('lists each document, the offline page and the assets under the URLs they answer at', async () => {
    expect(await urls(PRECACHE.globPatterns)).toEqual(
      [...documents.map((document) => document.path), '/~offline', 'assets/planner-1.js'].sort(),
    );
  });

  // An address outside the precache throws while the worker starts, so it never installs and an installed app stays on
  // its old build.
  it('every address the worker falls back to is in the precache', async () => {
    const entries = await manifest(PRECACHE.globPatterns);
    const { precacheOptions, fallbacks } = await startWorker(entries);
    const fallsBackTo = [
      precacheOptions?.navigateFallback,
      ...(fallbacks?.entries ?? []).map((entry) => (typeof entry.url === 'string' ? entry.url : entry.url.url)),
    ];
    expect(fallsBackTo).toEqual([DOCUMENTS.planner.path, '/~offline']);
    const precached = entries.map((entry) => entry.url);
    for (const address of fallsBackTo) expect(precached).toContain(address);
  });

  it('a worker whose document is not precached does not start', async () => {
    const entries = await manifest(PRECACHE.globPatterns);
    const without = entries.filter((entry) => entry.url !== DOCUMENTS.planner.path);
    await expect(startWorker(without)).rejects.toThrow(/not precached/);
  });

  it('leaves out the reference closes even under a pattern that matches them (Deviations of 2026-12-01)', async () => {
    const listed = await urls([...PRECACHE.globPatterns, '**/*.json']);
    expect(listed.filter((url) => url.startsWith('data/'))).toEqual([]);
  });
});
