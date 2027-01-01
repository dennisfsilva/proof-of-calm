import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { getManifest } from '@serwist/build';
import type { Serwist, SerwistOptions } from 'serwist';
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

/** A built dist/ with each app's document, the landing page, an asset, a hidden language's chunk and the published reference closes. */
function dist(): string {
  const dir = mkdtempSync(join(tmpdir(), 'poc-precache-'));
  dirs.push(dir);
  for (const file of [
    ...documents.map((document) => document.file),
    '~offline.html',
    'en.html',
    'pt.html',
    'en/pricing.html',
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

type Started = { options: SerwistOptions; serwist: Serwist };

/** Starts src/sw.ts on a precache list, as a browser does before it installs: its Serwist, and what it asked of it. */
async function startWorker(entries: Awaited<ReturnType<typeof manifest>>): Promise<Started> {
  const started: Started[] = [];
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
        started.push({ options, serwist: this });
      }
    }
    return { ...serwist, Serwist: Recorded };
  });
  // A path in a variable: tsconfig.sw.json checks the worker with the webworker library, this file's configuration not.
  const worker: string = '../src/sw.ts';
  await import(/* @vite-ignore */ worker);
  const [worked] = started;
  if (worked === undefined) throw new Error('src/sw.ts made no Serwist');
  return worked;
}

/**
 * The precached address the worker answers a navigation from, by the first of its runtime routes that takes it, or
 * null when that route is none of the precache's. Serwist's own check runs, so an address outside the precache throws.
 */
async function boundTo({ options, serwist }: Started, path: string, mode = 'navigate'): Promise<string | null> {
  const url = new URL(path, 'https://example.test');
  const request = { url: url.href, mode, destination: 'document' };
  const route = options.runtimeCaching?.find(
    ({ matcher }) => typeof matcher === 'function' && matcher({ sameOrigin: true, url, request } as never),
  );
  if (typeof route?.handler !== 'function') return null;
  const bind = serwist.createHandlerBoundToUrl.bind(serwist);
  const bound: string[] = [];
  const spy = vi.spyOn(serwist, 'createHandlerBoundToUrl').mockImplementation((address) => {
    bind(address);
    bound.push(address);
    return async () => new Response();
  });
  await route.handler({ url, request } as never);
  spy.mockRestore();
  return bound.join();
}

describe('the worker’s precache (ADR-0045 §5)', () => {
  it('lists each document, the offline page and the assets under the URLs they answer at', async () => {
    expect(await urls(PRECACHE.globPatterns)).toEqual(
      [...documents.map((document) => document.path), '/~offline', 'assets/planner-1.js'].sort(),
    );
  });

  // It is counted by the middleware (lib/counts), which a kept copy would never reach.
  it('holds no file that answers the landing page, nor any other page of the site', async () => {
    const listed = await urls(PRECACHE.globPatterns);
    for (const url of ['/en', '/pt', '/en/pricing', 'en.html', 'pt.html', '/en.html', '/pt.html'])
      expect(listed, url).not.toContain(url);
  });

  // An address outside the precache throws while the worker starts, so it never installs and an installed app stays on
  // its old build.
  it('every address the worker falls back to is in the precache', async () => {
    const entries = await manifest(PRECACHE.globPatterns);
    const worker = await startWorker(entries);
    const { precacheOptions, fallbacks } = worker.options;
    const fallsBackTo = [
      precacheOptions?.navigateFallback,
      await boundTo(worker, '/app/holdings'),
      ...(fallbacks?.entries ?? []).map((entry) => entry.url),
    ];
    expect(fallsBackTo).toEqual([DOCUMENTS.planner.path, DOCUMENTS.app.path, '/~offline']);
    const precached = entries.map((entry) => entry.url);
    for (const address of fallsBackTo) expect(precached).toContain(address);
  });

  it('answers a navigation to the new app from its document, and no other request and no other page', async () => {
    const worker = await startWorker(await manifest(PRECACHE.globPatterns));
    for (const path of ['/app', '/app/', '/app/holdings', '/app/holdings?x=1'])
      expect(await boundTo(worker, path), path).toBe(DOCUMENTS.app.path);
    for (const path of ['/apple', '/terms', '/en/record']) expect(await boundTo(worker, path), path).toBeNull();
    expect(await boundTo(worker, '/app/holdings', 'cors')).toBeNull();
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
