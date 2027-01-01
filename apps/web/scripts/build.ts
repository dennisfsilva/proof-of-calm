// The web host's build, Vercel's `buildCommand` (ADR-0045 §1), in order: the client build, one pass
// for each document of lib/documents.ts (ADR-0071 item 2), the site pages' islands (scripts/bundle-islands.ts), the prerender (a second Vite build of src/site/render.tsx for the server, then one
// HTML file per site page, §6), the manifest, the worker (§5) and the API bundle (§2). Plain node runs
// this file, so it imports only modules node can load as they are.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { THEME_BEFORE_PAINT } from '@proofofcalm/app/lib/theme';
import { BOOT_SCRIPT } from '@proofofcalm/config/vite';
import { build } from 'vite';
import { DOCUMENTS, type DocumentName } from '../lib/documents.ts';
import { indexFiles } from '../lib/site/indexing.ts';
import { PAGES } from '../lib/site/pages.ts';
import { webConfig } from '../vite.config.ts';
import { bundleApi } from './bundle-api.ts';
import { bundleIslands, type IslandsResult } from './bundle-islands.ts';
import { bundleWorker } from './bundle-worker.ts';
import { guideFiles } from './guide-files.ts';
import { sampleCloses } from './sample-closes.ts';
import { loadSiteToday } from './site-today.ts';

type Site = typeof import('../src/site/render.tsx');

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const configFile = join(root, 'vite.config.ts');
const SSR_ENTRY = 'src/site/render.tsx';
const SSR_OUT = 'server-dist/site';

// The day the public pages are rendered at, checked before any build step (scripts/site-today.ts).
const today = await loadSiteToday(root, process.env.SITE_TODAY, new Date());

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const inlineScripts = (html: string) =>
  [...html.matchAll(SCRIPT)].filter((match) => !/\bsrc=/.test(match[1] ?? '')).map((match) => (match[2] ?? '').trim());

async function step<T>(name: string, run: () => Promise<T>): Promise<T> {
  const started = Date.now();
  const result = await run();
  process.stdout.write(`${name}: ${Date.now() - started} ms\n`);
  return result;
}

/** The built document holds the theme script and the boot script and no other inline script (§3). */
function checkDocument(file: string, html: string): void {
  const allowed = new Set([THEME_BEFORE_PAINT, BOOT_SCRIPT]);
  const inline = inlineScripts(html);
  for (const text of inline) {
    if (!allowed.has(text))
      throw new Error(`${file} holds an inline script the CSP does not hash: ${text.slice(0, 80)}`);
  }
  if (inline.length !== 2)
    throw new Error(`${file} holds ${inline.length} inline scripts, not the theme and boot scripts`);
}

/**
 * A site page holds no script element (§6), except the offline page, which carries the theme script
 * alone (the deviation of 2026-10-19), and the holding-date, record and keep pages, What to keep and the landing page,
 * which carry the boot script alone with their island's entry (the deviations of 2026-11-15, 2026-12-09,
 * 2026-12-31 and, for the landing page, 2027-01-01): the CSP hashes nothing else.
 */
function checkSitePage(name: string, html: string, entries: IslandsResult['entries']): void {
  const pages: Record<string, string> = {
    // `/` is the English record page in place (ADR-0045 Deviations of 2026-12-11).
    index: entries.record,
    'en/holding-date': entries['holding-date'],
    'en/record': entries.record,
    'en/keep': entries.keep,
    'pt/record': entries.record,
    'pt/keep': entries.keep,
    'en/what-to-keep': entries.print,
    'pt/o-que-guardar-para-o-irs': entries.print,
    en: entries.landing,
    pt: entries.landing,
  };
  const island = pages[name] ?? null;
  const expected = name === '~offline' ? [THEME_BEFORE_PAINT] : island !== null ? [BOOT_SCRIPT] : [];
  const scripts = [...html.matchAll(SCRIPT)].map((match) =>
    /\bsrc=/.test(match[1] ?? '') ? null : (match[2] ?? '').trim(),
  );
  if (scripts.length !== expected.length || scripts.some((text, index) => text !== expected[index]))
    throw new Error(`${name}.html holds a script element the site pages do not carry`);
  if (island !== null && !html.includes(`<script data-entry="${island}">`))
    throw new Error(`${name}.html boots another module than its island ${island}`);
}

// The planner's pass comes first: it empties dist/ and copies public/ into it, and the next one adds to it.
const passes = Object.keys(DOCUMENTS) as DocumentName[];
for (const document of passes) {
  const first = document === passes[0];
  await step(`client ${document}`, async () => {
    const config = webConfig(document);
    const output = { emptyOutDir: first, copyPublicDir: first };
    await build({ ...config, configFile: false, logLevel: 'warn', build: { ...config.build, ...output } });
    const { file } = DOCUMENTS[document];
    checkDocument(file, readFileSync(join(dist, file), 'utf8'));
  });
}

// Between the client build, which empties dist/, and the prerender, which writes each island's URL into its page.
const islands = await step('islands', () => bundleIslands(root));

const site = await step('prerender', async () => {
  // use-intl is bundled here so the precompiled message files meet the parser-free formatter, as in
  // the client build (§8); the external copy would import the default formatter instead.
  await build({
    root,
    configFile,
    logLevel: 'warn',
    build: {
      ssr: SSR_ENTRY,
      outDir: SSR_OUT,
      emptyOutDir: true,
      copyPublicDir: false,
      rolldownOptions: { input: resolve(root, SSR_ENTRY) },
    },
    ssr: { noExternal: ['use-intl'] },
  });
  const rendered: Site = await import(pathToFileURL(join(root, SSR_OUT, 'render.js')).href);
  const assetsOf = ({ file }: { file: string }) => rendered.headAssets(readFileSync(join(dist, file), 'utf8'), file);
  const assets = { planner: assetsOf(DOCUMENTS.planner), site: assetsOf(DOCUMENTS.app) };
  // The public pages nest under dist/en/ and dist/pt/, which Vercel's clean URLs serve at /en/learn and /pt/record.
  // The record page's coins come from the dataset's index, the guide's words from its Markdown files and the worth of the
  // landing page's samples from two price files, all read here, since product code reads no file.
  const index: unknown = JSON.parse(readFileSync(resolve(root, '../../packages/data/prices/index.json'), 'utf8'));
  const site = { boot: BOOT_SCRIPT, entries: islands.entries };
  const data = await rendered.loadSiteData(today, site, index, guideFiles(), sampleCloses());
  if (data.coins.length === 0) throw new Error('The record page would offer no coin: the dataset index lists none.');
  for (const name of rendered.sitePages(data)) {
    const html = rendered.renderSitePage(name, assets, data);
    checkSitePage(name, html, islands.entries);
    const file = join(dist, `${name}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  for (const { file, text } of [...indexFiles(PAGES, BRAND.origin), ...rendered.calendarFiles()])
    writeFileSync(join(dist, file), text);
  return rendered;
});

await step('manifest', async () => {
  writeFileSync(join(dist, 'manifest.webmanifest'), site.manifestJson());
});

await step('worker', async () => {
  const { count, size, warnings } = await bundleWorker(root);
  for (const warning of warnings) process.stderr.write(`worker: ${warning}\n`);
  process.stdout.write(`worker: ${count} entries, ${size} bytes; `);
});

await step('api', () => bundleApi(root));
