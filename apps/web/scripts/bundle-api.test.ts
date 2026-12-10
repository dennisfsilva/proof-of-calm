import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { bundleApi } from './bundle-api';

const out = mkdtempSync(join(tmpdir(), 'poc-bundle-api-'));
afterAll(() => rmSync(out, { recursive: true, force: true }));

// Plain node, outside vitest's module graph and its `server-only` mock: what Vercel loads.
const PROBE = `
const { default: middleware } = await import(process.argv[1]);
const pending = [];
const answer = (path, method = 'GET') =>
  middleware(new Request('https://proofofcalm.example' + path, { method }), { waitUntil: (p) => pending.push(p) });
const keep = answer('/en/keep');
const price = answer('/pt/price');
const head = answer('/en/keep', 'HEAD');
await Promise.all(pending);
console.log(JSON.stringify({
  keep: keep.headers.get('x-middleware-next'),
  price: price.headers.get('x-middleware-rewrite'),
  head: head.headers.get('x-middleware-next'),
  pending: pending.length,
}));
`;

describe('the server bundles (ADR-0045 §2)', () => {
  it('build the counting middleware into a module plain node imports and runs', { timeout: 30_000 }, async () => {
    await bundleApi(resolve(import.meta.dirname, '..'), out);
    const probe = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', PROBE, pathToFileURL(join(out, 'middleware.mjs')).href],
      { encoding: 'utf8', env: { PATH: process.env.PATH ?? '' } },
    );
    expect(probe.stderr).toBe('');
    expect(probe.status).toBe(0);
    expect(JSON.parse(probe.stdout)).toEqual({
      keep: '1',
      price: expect.stringMatching(/^https:\/\/proofofcalm\.example\/pt\/price\/(yearly-pass|after-60-days|once)$/),
      head: '1',
      pending: 2,
    });
  });
});
