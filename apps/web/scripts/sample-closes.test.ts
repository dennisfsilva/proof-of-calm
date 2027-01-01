import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CalendarDate } from '@proofofcalm/core';
import { expect, it } from 'vitest';
import { loadSiteData } from '../src/site/site-data';
import { sampleCloses } from './sample-closes';

const DAY = '2026-10-20' as CalendarDate;

it('reads the closes of both coins from their folder, and throws where one of the two files is missing', () => {
  const root = mkdtempSync(join(tmpdir(), 'closes-'));
  try {
    const folder = join(root, 'packages/data/prices');
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'BTC-EUR.json'), '{"coin":"BTC"}');
    expect(() => sampleCloses(root)).toThrow(/ETH-EUR\.json/);
    writeFileSync(join(folder, 'ETH-EUR.json'), '{"coin":"ETH"}');
    expect(sampleCloses(root)).toEqual({ BTC: { coin: 'BTC' }, ETH: { coin: 'ETH' } });
  } finally {
    rmSync(root, { recursive: true });
  }
});

it('hands the pages the days of each coin, and refuses a file that is not a dataset or is the other coin’s', async () => {
  const files = sampleCloses();
  const { closes } = await loadSiteData(DAY, undefined, undefined, {}, files);
  for (const coin of ['BTC', 'ETH'] as const) {
    expect(closes?.[coin].length).toBeGreaterThan(1000);
    expect(closes?.[coin]).toEqual((files[coin] as { days: unknown }).days);
  }
  expect((await loadSiteData(DAY)).closes).toBeUndefined();
  await expect(loadSiteData(DAY, undefined, undefined, {}, { ...files, ETH: {} })).rejects.toThrow();
  await expect(loadSiteData(DAY, undefined, undefined, {}, { BTC: files.ETH, ETH: files.BTC })).rejects.toThrow(
    'closes of ETH where those of BTC belong',
  );
});
