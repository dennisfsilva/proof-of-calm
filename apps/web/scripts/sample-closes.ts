// The closes behind the samples of the landing page, for the prerender (scripts/build.ts): product code reads no file.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** What the two price files hold, unchecked: `loadSiteData` parses them. */
export function sampleCloses(root = resolve(import.meta.dirname, '../../..')): Record<'BTC' | 'ETH', unknown> {
  const read = (coin: string): unknown =>
    JSON.parse(readFileSync(resolve(root, `packages/data/prices/${coin}-EUR.json`), 'utf8'));
  return { BTC: read('BTC'), ETH: read('ETH') };
}
