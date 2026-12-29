// The worker build (ADR-0045 §5), run by build.ts after the pages exist so the precache lists finished
// files: esbuild bundles src/sw.ts (IIFE, minified, the routes defined in), then injectManifest from
// @serwist/build writes the precache manifest into dist/sw.js. Revisions come from the files' content.
import { join } from 'node:path';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { injectManifest, type ManifestTransform } from '@serwist/build';
import { build } from 'esbuild';
import { DOCUMENTS } from '../lib/documents.ts';

/** The documents and the offline page are precached under the URLs the pages answer at, not their file names. */
const PAGE_URLS: Record<string, string> = {
  ...Object.fromEntries(Object.values(DOCUMENTS).map(({ file, path }) => [file, path])),
  '~offline.html': '/~offline',
};

/** What the precache lists, from `dist/`; `bundle-worker.test.ts` reads it. */
export const PRECACHE = {
  globPatterns: [...Object.keys(PAGE_URLS), 'assets/**/*.{js,css,woff2}', 'icons/*.png', 'manifest.webmanifest'],
  // The site pages' islands load on their own page alone, and another language's messages only for a person whose
  // choice or device gives the language (ADR-0045 §8, the entries of 2026-11-15 and 2026-11-18); the assets route
  // keeps the files a visitor loaded. The reference closes change with every refresh and are fetched when a screen
  // needs them, revalidated each time (ADR-0045, Deviations of 2026-12-01).
  globIgnores: ['assets/islands/**', 'assets/messages/**', 'data/**'],
  dontCacheBustURLsMatching: /^assets\//,
  manifestTransforms: [
    ((entries) => ({
      manifest: entries.map((entry) => ({ ...entry, url: PAGE_URLS[entry.url] ?? entry.url })),
    })) satisfies ManifestTransform,
  ],
};

export type WorkerResult = { count: number; size: number; warnings: string[] };

export async function bundleWorker(root: string): Promise<WorkerResult> {
  // The bundle without its manifest; injectManifest refuses one file as source and destination.
  const bundled = join(root, 'server-dist', 'sw.js');
  await build({
    absWorkingDir: root,
    entryPoints: ['src/sw.ts'],
    outfile: bundled,
    bundle: true,
    format: 'iife',
    minify: true,
    target: 'es2022',
    define: { __APP_ROUTES__: JSON.stringify(APP_ROUTES), 'process.env.NODE_ENV': '"production"' },
    legalComments: 'none',
    logLevel: 'warning',
  });
  const { count, size, warnings } = await injectManifest({
    swSrc: bundled,
    swDest: join(root, 'dist', 'sw.js'),
    globDirectory: join(root, 'dist'),
    ...PRECACHE,
  });
  return { count, size, warnings };
}
