import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bundleIslands, type IslandsResult } from './bundle-islands';

const root = resolve(import.meta.dirname, '..');
const out = mkdtempSync(join(tmpdir(), 'poc-islands-'));
let result: IslandsResult;

beforeAll(async () => {
  result = await bundleIslands(root, out);
}, 20_000);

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

// The holding-date tool's island (ADR-0045 Deviations of 2026-11-15; docs/research/holding-date-tool.md): its own
// esbuild bundle, so it never joins Today's chunk, and it carries the tool's pure half alone.
describe('bundleIslands', () => {
  it('writes each island under /assets/islands/ with a hashed name', () => {
    for (const island of ['holding-date', 'record'] as const) {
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
  // and nothing else of features/, no React, the tab's sessionStorage only, and the clock read once.
  it('bundles no React and no feature outside the record page pure half into the record island', () => {
    const { inputs } = outputOf('record');
    expect(inputs.some((path) => path.endsWith('src/site/islands/record.ts'))).toBe(true);
    expect(inputs.filter((path) => /\/(react|react-dom|use-intl)\//.test(path))).toEqual([]);
    const features = inputs.filter((path) => path.includes('/features/'));
    expect(features.length).toBeGreaterThan(0);
    expect(features.filter((path) => !path.includes('packages/app/src/features/record/site/'))).toEqual([]);
  });

  it('reads the clock once, no other storage and the network only through the closes loader in the record island', () => {
    const { source } = outputOf('record');
    expect(occurrences(source, 'Date.now'), 'Date.now').toBe(1);
    for (const banned of ['new Date(', 'localStorage', 'indexedDB', 'fetch('])
      expect(source, banned).not.toContain(banned);
  });
});
