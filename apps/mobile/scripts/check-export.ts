// The export check of CI's export-build job (ADR-0045 §10) on apps/mobile/dist: the document exists and
// loads one /assets/ entry; nothing registers a service worker and no sw.js is emitted; the API is never
// called by a relative path and the absolute origin is in the bundle (the host's main.tsx composes the
// services with VITE_API_BASE, so a bundle without it would call the wrapper's own origin); data/ holds
// the reference closes' index, exactly the files it lists and the ECB rates files while PUBLISH.display is on, and is absent
// while it is off (packages/data/README.md, D8). The smoke test (e2e/smoke.spec.ts) then renders the
// export. Usage, from apps/mobile (`pnpm check:export`): node --import ../../tools/data/hooks.ts
// scripts/check-export.ts [dist]; the hooks resolve packages/data's and packages/core's extensionless
// imports, which plain Node does not.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatasetIndexSchema, FxCurrencySchema, PUBLISH } from '@proofofcalm/data';

/** The origin the wrapper calls (packages/config/vite's host table; the CORS allow-list admits it). */
export const API_ORIGIN = 'https://proofofcalm.com';

// The entry: the boot script loads it from `data-entry` (packages/config/vite/boot.ts); a plain `src` counts too.
const ENTRY = /<script\b[^>]*\b(?:src|data-entry)="(\/assets\/[^"]+)"/g;
const REGISTERS_WORKER = /serviceWorker\.register|navigator\.serviceWorker/;
/** A call with the path alone: `fetch("/api/…")`; the api-client joins the origin and the path at run time. */
const RELATIVE_API_CALL = /fetch\(\s*["'`]\/api\//;

/** Every file under `dir` by its forward-slash path relative to it. */
function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((name) => statSync(join(dir, name)).isFile())
    .map((name) => name.split(sep).join('/'));
}

/** A file's JSON, or undefined when it is not JSON, so the schema refuses it like any other shape. */
function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

/**
 * The reference closes: while they are published, data/ holds an index DatasetIndexSchema accepts (one
 * currency, each coin once), exactly the files it lists and the ECB rates file `EUR-<CUR>.json` of each
 * FxCurrencySchema currency (each one present, any other file under data/ named); a malformed index
 * fails alone, since it cannot say what data/ may hold; no data/ otherwise.
 */
function checkPrices(dist: string, files: readonly string[], publish: boolean): string[] {
  const data = files.filter((file) => file.startsWith('data/'));
  if (!publish) return data.length > 0 ? ['the export holds data/ while PUBLISH.display is off'] : [];
  const index = join(dist, 'data', 'prices', 'index.json');
  if (!existsSync(index)) return ['data/prices/index.json is missing'];
  const parsed = DatasetIndexSchema.safeParse(readJson(index));
  if (!parsed.success) return ['data/prices/index.json is not a dataset index (DatasetIndexSchema)'];
  const { currency, coins } = parsed.data;
  if (coins.length === 0) return ['data/prices/index.json lists no coins'];
  const listed = [
    ...coins.map(({ coin }) => `data/prices/${coin}-${currency}.json`),
    ...FxCurrencySchema.options.map((fx) => `data/prices/EUR-${fx}.json`),
  ];
  const allowed = new Set(['data/prices/index.json', ...listed]);
  return [
    ...listed.filter((file) => !files.includes(file)).map((file) => `${file} is missing`),
    ...data
      .filter((file) => !allowed.has(file))
      .sort()
      .map((file) => `${file} is not listed by data/prices/index.json`),
  ];
}

/** The failures of the five assertions, in order; an empty list is a passing export. */
export function checkExport(dist: string, { publish }: { publish: boolean }): string[] {
  const index = join(dist, 'index.html');
  if (!existsSync(index)) return ['dist/index.html is missing'];
  const failures: string[] = [];
  const entries = [...readFileSync(index, 'utf8').matchAll(ENTRY)].map((match) => match[1]);
  if (entries.length !== 1) failures.push(`index.html loads ${entries.length} /assets/ entries, not one`);

  const files = filesIn(dist);
  if (files.some((file) => /(^|\/)sw\.js$/.test(file))) failures.push('the export holds a sw.js');
  const code = files
    .filter((file) => file.endsWith('.js') || file.endsWith('.html'))
    .map((file) => readFileSync(join(dist, file), 'utf8'))
    .join('\n');
  if (REGISTERS_WORKER.test(code)) failures.push('the export registers a service worker');
  if (RELATIVE_API_CALL.test(code)) failures.push('the bundle calls /api/ by a relative path');
  if (!code.includes(API_ORIGIN)) failures.push(`the bundle calls the API without ${API_ORIGIN}`);
  return [...failures, ...checkPrices(dist, files, publish)];
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const dist = resolve(process.argv[2] ?? join(import.meta.dirname, '..', 'dist'));
  const failures = checkExport(dist, { publish: PUBLISH.display });
  for (const failure of failures) process.stderr.write(`export: ${failure}\n`);
  if (failures.length > 0) process.exit(1);
  process.stdout.write(`export: ${dist} passes\n`);
}
