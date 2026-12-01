// Synthetic closes only, in a store under the system's temporary folder, outside this repository
// (ADR-0036, Reading of 2026-11-27). Every close carries the digits 73519 or 86420, which no count
// in these tests reaches, so a close in the output would show.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CalendarDate, Price } from '@proofofcalm/core';
import type { StoreRow } from '@proofofcalm/data';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PairsSchema } from './pairs.ts';
import { coinLine, runReport } from './report.ts';
import { writeStore } from './store.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));

const rows = (...days: [string, string][]): StoreRow[] =>
  days.map(([date, close]) => ({ date: date as CalendarDate, close: close as Price }));

// The lines the report may print: its closed set, nothing else.
const CLOSED = [
  /^[A-Z0-9]{1,12}: none$/,
  /^[A-Z0-9]{1,12}: \d{4}-\d{2}-\d{2}\.\.\d{4}-\d{2}-\d{2}, \d+ days, \d+ two-source from (\d{4}-\d{2}-\d{2}|none), \d+ kraken only, \d+ bitstamp only, \d+ gaps, \d+\/\d+ repeats$/,
  /^report: \d+ coins with closes, \d+ without$/,
  /^report refused: (usage|--store is inside this repository|--store is not a folder|unexpected error)$/,
  /^refused: closes\/(kraken|bitstamp)\/[A-Z0-9]{1,12}-EUR\.csv (is malformed|cannot be read \([A-Z][A-Z0-9_]{0,31}\))$/,
];
const closed = (output: string) =>
  output
    .split('\n')
    .filter((text) => text !== '')
    .every((text) => CLOSED.some((pattern) => pattern.test(text)));

describe('coinLine', () => {
  it('counts the days by source, the gaps and each exchange’s repeats', async () => {
    const line = await coinLine('BTC', {
      kraken: rows(
        ['2020-01-01', '73519.1'],
        ['2020-01-02', '73519.1'],
        ['2020-01-03', '73519.2'],
        ['2020-01-07', '73519.2'],
      ),
      bitstamp: rows(
        ['2020-01-03', '86420.1'],
        ['2020-01-04', '86420.1'],
        ['2020-01-05', '86420.10'],
        ['2020-01-07', '86420.3'],
      ),
    });
    // The Kraken close of 01-07 equals 01-03's, but 01-03 is not the day before: no repeat.
    expect(line).toBe(
      'BTC: 2020-01-01..2020-01-07, 6 days, 2 two-source from 2020-01-03, 2 kraken only, 2 bitstamp only, 1 gaps, 1/2 repeats',
    );
  });

  it('says none for a coin without a row, and from none without a two-source day', async () => {
    expect(await coinLine('ETH', {})).toBe('ETH: none');
    expect(await coinLine('ETH', { kraken: [], bitstamp: [] })).toBe('ETH: none');
    expect(await coinLine('ETH', { bitstamp: rows(['2020-02-28', '86420'], ['2020-03-01', '73519']) })).toBe(
      'ETH: 2020-02-28..2020-03-01, 2 days, 0 two-source from none, 0 kraken only, 2 bitstamp only, 1 gaps, 0/0 repeats',
    );
  });
});

describe('runReport', () => {
  let store: string;
  beforeAll(async () => {
    store = mkdtempSync(join(tmpdir(), 'report-store-'));
    await writeStore(store, 'kraken', 'BTC-EUR', rows(['2020-01-01', '73519.86420'], ['2020-01-02', '86420.73519']));
    await writeStore(store, 'bitstamp', 'BTC-EUR', rows(['2020-01-02', '86420.73519']));
    // A USD file is never read.
    writeFileSync(join(store, 'closes', 'kraken', 'ETH-USD.csv'), 'not a store file\n');
  });
  afterAll(() => rmSync(store, { recursive: true, force: true }));

  const pairs = PairsSchema.parse({
    BTC: { kraken: { EUR: 'XBTEUR' }, bitstamp: { EUR: 'btceur' } },
    ETH: { kraken: { EUR: 'ETHEUR', USD: 'ETHUSD' } },
    SOL: { bitstamp: { USD: 'solusd' } },
  });

  it('prints one line per coin, then the totals, reading the EUR files of the listed pairs only', async () => {
    const out: string[] = [];
    const err: string[] = [];
    expect(await runReport(store, pairs, { out: (text) => out.push(text), err: (text) => err.push(text) })).toBe(true);
    expect(out).toEqual([
      'BTC: 2020-01-01..2020-01-02, 2 days, 1 two-source from 2020-01-02, 1 kraken only, 0 bitstamp only, 0 gaps, 0/0 repeats',
      'ETH: none',
      'SOL: none',
      'report: 1 coins with closes, 2 without',
    ]);
    expect(err).toEqual([]);
  });

  it('stops on a malformed EUR file with the store’s own refusal, never its content', async () => {
    writeFileSync(join(store, 'closes', 'kraken', 'ETH-EUR.csv'), 'date,close\n2020-01-01,73519.86420,1\n');
    const out: string[] = [];
    const err: string[] = [];
    expect(await runReport(store, pairs, { out: (text) => out.push(text), err: (text) => err.push(text) })).toBe(false);
    expect(err).toEqual(['refused: closes/kraken/ETH-EUR.csv is malformed']);
    expect(closed([...out, ...err].join('\n'))).toBe(true);
    rmSync(join(store, 'closes', 'kraken', 'ETH-EUR.csv'));
  });
});

// The entry as it is run by hand (README.md, Reference).
const report = (...args: string[]) =>
  spawnSync(process.execPath, ['--import', './tools/data/hooks.ts', 'tools/data/report.ts', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 20_000,
  });

describe('the entry', () => {
  it('prints only lines of its closed set and never a close', { timeout: 30_000 }, async () => {
    const store = mkdtempSync(join(tmpdir(), 'report-entry-'));
    try {
      await writeStore(store, 'kraken', 'BTC-EUR', rows(['2020-01-01', '73519.86420'], ['2020-01-02', '73519.86420']));
      await writeStore(store, 'bitstamp', 'BTC-EUR', rows(['2020-01-02', '86420.73519']));
      const result = report('--store', store);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('BTC: 2020-01-01..2020-01-02, 2 days, 1 two-source from 2020-01-02');
      expect(result.stdout).toMatch(/^report: 1 coins with closes, \d+ without\n$/m);
      expect(closed(result.stdout)).toBe(true);
      expect(result.stderr).toBe('');
      for (const digits of ['73519', '86420']) expect(result.stdout + result.stderr).not.toContain(digits);
    } finally {
      rmSync(store, { recursive: true, force: true });
    }
  });

  it.each([
    ['no arguments', [], 'usage'],
    ['a positional', ['--store', '.', 'extra'], 'usage'],
    [
      'a store inside this repository',
      ['--store', join(root, 'node_modules', '.report-store')],
      '--store is inside this repository',
    ],
    [
      'a store that is not a folder',
      ['--store', join(tmpdir(), 'report-no-such-folder-73519')],
      '--store is not a folder',
    ],
  ])('refuses %s', { timeout: 30_000 }, (_, args, reason) => {
    const result = report(...args);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe(`report refused: ${reason}\n`);
    expect(result.status).toBe(1);
  });
});
