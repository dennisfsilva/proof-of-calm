import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bundleIslands, type IslandsResult } from './bundle-islands';

const root = resolve(import.meta.dirname, '..');
const out = mkdtempSync(join(tmpdir(), 'poc-islands-'));
let result: IslandsResult;

beforeAll(async () => {
  result = await bundleIslands(root, out);
});

afterAll(() => rmSync(out, { recursive: true, force: true }));

type Island = keyof IslandsResult['entries'];

/** One island's output: every input it lists, and those it carries bytes of. */
function outputOf(island: Island) {
  const source = `src/site/islands/${island}.ts`;
  const output = Object.values(result.metafile.outputs).find((each) => each.entryPoint === source);
  const entries = Object.entries(output?.inputs ?? {}).map(
    ([path, input]) => [path.replaceAll('\\', '/'), input] as const,
  );
  return {
    inputs: entries.map(([path]) => path),
    carried: entries.filter(([, input]) => input.bytesInOutput > 0).map(([path]) => path),
    code: readFileSync(join(out, ...result.entries[island].split('/')), 'utf8'),
    source: readFileSync(join(root, source), 'utf8'),
  };
}

const occurrences = (text: string, part: string) => text.split(part).length - 1;

/**
 * The record island's outputs, as metafile keys: those the page loads with the entry (its static imports, followed
 * through), and those only "Read a file" loads (reachable only through a dynamic import).
 */
function islandOutputs(island: 'record' | 'keep' | 'print' | 'landing') {
  const { outputs } = result.metafile;
  const source = `src/site/islands/${island}.ts`;
  const entry = Object.keys(outputs).find((key) => outputs[key]?.entryPoint === source) ?? '';
  const reach = (kinds: readonly string[]) => {
    const seen = new Set([entry]);
    for (const key of seen)
      for (const each of outputs[key]?.imports ?? []) if (kinds.includes(each.kind)) seen.add(each.path);
    return seen;
  };
  const onLoad = reach(['import-statement']);
  const lazy = [...reach(['import-statement', 'dynamic-import'])].filter((key) => !onLoad.has(key));
  const carried = (keys: Iterable<string>) =>
    [...keys].flatMap((key) =>
      Object.entries(outputs[key]?.inputs ?? {})
        .filter(([, input]) => input.bytesInOutput > 0)
        .map(([path]) => path.replaceAll('\\', '/')),
    );
  /** Every input each output lists, carried or shaken out, as `output: input`, so a failure names the chunk. */
  const listed = (keys: Iterable<string>) =>
    [...keys].flatMap((key) =>
      Object.keys(outputs[key]?.inputs ?? {}).map(
        (path) => `${key.replaceAll('\\', '/')}: ${path.replaceAll('\\', '/')}`,
      ),
    );
  return { onLoad: [...onLoad], lazy, carried, listed };
}

/** The files' bytes under brotli at `quality`, each file on its own, as the host serves them. */
const brotli = (keys: readonly string[], quality: number) =>
  keys
    .map(
      (key) =>
        brotliCompressSync(readFileSync(resolve(root, key)), {
          params: { [constants.BROTLI_PARAM_QUALITY]: quality },
        }).length,
    )
    .reduce((sum, bytes) => sum + bytes, 0);

/** The script "Read a file" loads, at brotli q3, what Vercel serves (docs/ENGINEERING.md §4). */
const READ_A_FILE_BUDGET = 13_312;

const recordOutputs = () => islandOutputs('record');

type Assertions = Record<string, [string, { maxNumericValue?: number }]>;
const { assertMatrix } = (
  JSON.parse(readFileSync(join(root, 'lighthouserc.json'), 'utf8')) as {
    ci: { assert: { assertMatrix: { matchingUrlPattern: string; assertions: Assertions }[] } };
  }
).ci.assert;
/** A page's script budget in lighthouserc.json, which Lighthouse compares with the bytes Vercel serves. */
const scriptBudget = (pattern: string) =>
  assertMatrix.find((each) => each.matchingUrlPattern === pattern)?.assertions['resource-summary:script:size']?.[1]
    .maxNumericValue ?? 0;
const KEEP_BUDGET = scriptBudget('/en/keep$');
const PRINT_BUDGET = scriptBudget('/en/what-to-keep$');
const LANDING_BUDGET = scriptBudget('/en$');

// The holding-date tool's island (ADR-0045 Deviations of 2026-11-15; docs/research/holding-date-tool.md): its own
// esbuild bundle, so it never joins Today's chunk, and it carries the tool's pure half alone.
describe('bundleIslands', () => {
  it('writes each island under /assets/islands/ with a hashed name', () => {
    for (const island of ['holding-date', 'record', 'keep', 'print', 'landing'] as const) {
      expect(result.entries[island]).toMatch(new RegExp(`^/assets/islands/${island}-[A-Z0-9]{8}\\.js$`));
      expect(outputOf(island).code.length).toBeGreaterThan(0);
    }
  });

  it('bundles no React, no feature but the pure module and no clock adapter into the holding-date island', () => {
    const { inputs, carried, code } = outputOf('holding-date');
    expect(inputs.some((path) => path.endsWith('src/site/islands/holding-date.ts'))).toBe(true);
    expect(inputs.filter((path) => /\/(react|react-dom|use-intl)\//.test(path))).toEqual([]);
    expect(inputs.filter((path) => path.includes('/features/'))).toEqual([
      expect.stringMatching(/packages\/app\/src\/features\/learn\/site\/holding-tool\.ts$/),
    ]);
    // lib/format's index imports the clock adapter for the time formatters; tree-shaking leaves none of it.
    expect(carried.filter((path) => path.includes('adapters/clock'))).toEqual([]);
    expect(code).not.toContain('Date.now');
  });

  it('reads no clock, no storage and no network in the holding-date island itself', () => {
    const { source } = outputOf('holding-date');
    for (const banned of ['Date.now', 'new Date(', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch(']) {
      expect(source, banned).not.toContain(banned);
    }
  });

  // The record page's island (ADR-0045 Deviations of 2026-12-09; .claude/rules/record-page.md): the page's pure half
  // and nothing else of features/, no React, the tab's sessionStorage only, and the clock read once. With splitting,
  // esbuild lists a module only under the output it lands in, so the rule holds over every output the island makes:
  // the entry, the chunks it imports and the chunks Read a file loads.
  it('bundles no React and no feature outside the record page pure half into any output of the record island', () => {
    const { onLoad, lazy, listed } = recordOutputs();
    const inputs = listed([...onLoad, ...lazy]);
    expect(onLoad.length + lazy.length).toBeGreaterThan(1);
    expect(inputs.some((each) => each.endsWith('src/site/islands/record.ts'))).toBe(true);
    expect(inputs.filter((each) => /\/(react|react-dom|use-intl)\//.test(each))).toEqual([]);
    const features = inputs.filter((each) => each.includes('/features/'));
    expect(features.length).toBeGreaterThan(0);
    expect(features.filter((each) => !each.includes('packages/app/src/features/record/site/'))).toEqual([]);
  });

  it('reads the clock once, no other storage and the network only through the closes loader in the record island', () => {
    const { source } = outputOf('record');
    expect(occurrences(source, 'Date.now'), 'Date.now').toBe(1);
    for (const banned of ['new Date(', 'localStorage', 'indexedDB', 'fetch('])
      expect(source, banned).not.toContain(banned);
  });

  // "Read a file" (ADR-0045 Deviations of 2026-12-09, the split build; .claude/rules/record-page.md): the exchange
  // readers and the ZIP reader load on the first read, as chunks of the island's own esbuild call.
  it('loads no exchange reader and no file read with the record island', () => {
    const { onLoad, carried } = recordOutputs();
    const inputs = carried(onLoad);
    expect(inputs.filter((path) => path.includes('packages/core/src/import/exchange/'))).toEqual([]);
    expect(inputs.filter((path) => path.endsWith('features/record/site/file.ts'))).toEqual([]);
  });

  it('carries the readers, the file read and the ZIP reader in the chunks Read a file loads, and no plan or React', () => {
    const { lazy, carried } = recordOutputs();
    const inputs = carried(lazy);
    for (const part of [
      'packages/core/src/import/exchange/read.ts',
      'packages/core/src/import/exchange/kraken.ts',
      'packages/core/src/import/exchange/trade-republic.ts',
      'packages/app/src/features/record/site/file.ts',
      'packages/app/src/lib/adapters/zip.ts',
    ])
      expect(
        inputs.some((path) => path.endsWith(part)),
        part,
      ).toBe(true);
    expect(inputs.filter((path) => /\/import\/exchange\/plan[^/]*\.ts$/.test(path))).toEqual([]);
    expect(inputs.filter((path) => /\/(react|react-dom|use-intl)\//.test(path))).toEqual([]);
  });

  it('keeps the script Read a file loads within its budget at brotli q3', () => {
    const { onLoad, lazy } = recordOutputs();
    const [q3, q5, q9, q11] = [3, 5, 9, 11].map((quality) => brotli(lazy, quality));
    console.info(
      `record island on load: q3 ${brotli(onLoad, 3)} B, q5 ${brotli(onLoad, 5)} B; Read a file: q3 ${q3} B, q5 ${q5} B, q9 ${q9} B, q11 ${q11} B`,
    );
    expect(lazy.length).toBeGreaterThan(0);
    expect(q3).toBeLessThanOrEqual(READ_A_FILE_BUDGET);
  });

  it('writes the record island’s chunks under /assets/islands/chunks/, named for the record island', () => {
    const { onLoad, lazy } = recordOutputs();
    for (const key of [...onLoad.slice(1), ...lazy])
      expect(key.replaceAll('\\', '/')).toMatch(/\/assets\/islands\/chunks\/record-[\w-]+-[A-Z0-9]{8}\.js$/);
  });

  it('reads no clock, no other storage, no network and writes no markup in the file part of the record island', () => {
    const source = readFileSync(join(root, 'src/site/islands/record-file.ts'), 'utf8');
    for (const banned of [
      'innerHTML',
      'insertAdjacentHTML',
      'outerHTML',
      'fetch(',
      'localStorage',
      'indexedDB',
      'Date.now',
      '.style',
      "'style'",
    ])
      expect(source, banned).not.toContain(banned);
  });

  // The keep page's island (ADR-0045 Deviations of 2026-12-09; .claude/rules/record-page.md): it reads the tab's
  // record and hands the record file to the browser, so the same rules hold over every output it makes.
  it('bundles no React and no feature outside the record page pure half into any output of the keep island', () => {
    const { onLoad, lazy, listed } = islandOutputs('keep');
    const inputs = listed([...onLoad, ...lazy]);
    expect(inputs.some((each) => each.endsWith('src/site/islands/keep.ts'))).toBe(true);
    expect(inputs.filter((each) => /\/(react|react-dom|use-intl)\//.test(each))).toEqual([]);
    const features = inputs.filter((each) => each.includes('/features/'));
    expect(features.some((each) => each.endsWith('features/record/site/keep-file.ts'))).toBe(true);
    expect(features.filter((each) => !each.includes('packages/app/src/features/record/site/'))).toEqual([]);
  });

  // Its one write is the kept stamp under its own key, once the file is handed, and only when it holds every purchase
  // (writeKept takes the file's leftOut); the tab's record is only read, never written back (docs/DOMAIN.md §3.11).
  it('reads the clock once, writes only the kept stamp, sends nothing and writes no markup in the keep island', () => {
    const { source } = outputOf('keep');
    expect(occurrences(source, 'Date.now'), 'Date.now').toBe(1);
    expect(occurrences(source, 'writeKept(sessionStorage, record, now, leftOut)'), 'writeKept').toBe(1);
    expect(occurrences(source, 'writeKept('), 'writeKept').toBe(1);
    expect(occurrences(source, 'writeRecord'), 'writeRecord').toBe(0);
    for (const banned of [
      'new Date(',
      'localStorage',
      'indexedDB',
      'setItem',
      'removeItem',
      'fetch(',
      'sendBeacon',
      'XMLHttpRequest',
      'innerHTML',
      'insertAdjacentHTML',
      'outerHTML',
      '.style',
      "'style'",
    ])
      expect(source, banned).not.toContain(banned);
  });

  it('keeps the keep island within its script budget at brotli q3, what Vercel serves', () => {
    const { onLoad, lazy } = islandOutputs('keep');
    const [q3 = 0, q5, q9, q11] = [3, 5, 9, 11].map((quality) => brotli(onLoad, quality));
    console.info(
      `keep island on load: q3 ${q3} B, q5 ${q5} B, q9 ${q9} B, q11 ${q11} B; on the press: q3 ${brotli(lazy, 3)} B, q5 ${brotli(lazy, 5)} B`,
    );
    expect(KEEP_BUDGET).toBeGreaterThan(0);
    // Lighthouse counts what the press loads too only if it ran the press; the budget holds both, as the page can.
    expect(q3 + brotli(lazy, 3)).toBeLessThanOrEqual(KEEP_BUDGET);
  });

  // The island of What to keep (docs/UX.md §12): it shows the button that prints the list, and prints on its press.
  it('makes the print island one file of its own source and the name it shares with the page, with no React', () => {
    const { onLoad, lazy, listed } = islandOutputs('print');
    expect([onLoad.length, lazy.length]).toEqual([1, 0]);
    expect(
      listed(onLoad)
        .map((each) => each.replace(/^.*: /, ''))
        .sort(),
    ).toEqual(['lib/site/print-button.ts', 'src/site/islands/print.ts']);
  });

  it('asks the network for nothing, stores nothing, reads no clock and writes no markup in the print island', () => {
    const { code } = outputOf('print');
    expect(occurrences(code, 'print()'), 'print').toBe(1);
    expect(code).not.toMatch(/fetch|sendBeacon|XMLHttpRequest|import\b|https?:/);
    expect(code).not.toMatch(/Storage|indexedDB|cookie|caches|Date|HTML|\.style/);
  });

  it('keeps the print island within its script budget at brotli q3, what Vercel serves', () => {
    const { onLoad } = islandOutputs('print');
    const [q3 = 0, q5, q9, q11] = [3, 5, 9, 11].map((quality) => brotli(onLoad, quality));
    console.info(`print island: q3 ${q3} B, q5 ${q5} B, q9 ${q9} B, q11 ${q11} B`);
    expect(PRINT_BUDGET).toBeGreaterThan(0);
    expect(q3).toBeLessThanOrEqual(PRINT_BUDGET);
  });

  // The landing page's island (docs/UX.md §3): an entry and a module for each part of the page it moves.
  it('makes the landing island one file, with no React, no words and no feature of the app', () => {
    const { onLoad, lazy, listed } = islandOutputs('landing');
    const inputs = listed([...onLoad, ...lazy]);
    expect([onLoad.length, lazy.length]).toEqual([1, 0]);
    expect(inputs.some((each) => each.endsWith('src/site/islands/landing-today.ts'))).toBe(true);
    expect(inputs.filter((each) => /\/(react|react-dom|use-intl)\/|\/messages\/|\/features\//.test(each))).toEqual([]);
  });

  it('reads the clock in one place, asks the network for nothing, stores nothing and writes no markup in the landing island', () => {
    const { code } = outputOf('landing');
    expect(occurrences(code, 'Date.now'), 'Date.now').toBe(1);
    expect(code).not.toMatch(/new Date\b(?!\()|new Date\(\)/);
    // The name an SVG element is made with is no address: nothing is asked for there.
    const asks = code.replaceAll('"http://www.w3.org/2000/svg"', '""');
    expect(asks).not.toMatch(/fetch|sendBeacon|XMLHttpRequest|WebSocket|import\b|https?:/);
    expect(code).not.toMatch(/Storage|indexedDB|cookie|caches|(?:inner|outer|Adjacent)HTML|document\.write/);
    // The policy refuses code made from text, and a browser reports the attempt.
    expect(code).not.toMatch(/\beval\(|\bFunction\(/);
  });

  it('keeps the landing island within its script budget at brotli q3, what Vercel serves', () => {
    const { onLoad } = islandOutputs('landing');
    const [q3 = 0, q5, q9, q11] = [3, 5, 9, 11].map((quality) => brotli(onLoad, quality));
    console.info(`landing island: q3 ${q3} B, q5 ${q5} B, q9 ${q9} B, q11 ${q11} B`);
    expect(LANDING_BUDGET).toBe(30_720);
    expect(q3).toBeLessThanOrEqual(LANDING_BUDGET);
  });
});
