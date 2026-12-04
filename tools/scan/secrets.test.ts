import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { scanDirectory, scanText, serverVariableNames } from './secrets.ts';

describe('serverVariableNames', () => {
  it('reads the server-side names of .env.example, the commented ones included', () => {
    const names = serverVariableNames(readFileSync(new URL('../../.env.example', import.meta.url), 'utf8'));
    expect(names).toEqual(
      expect.arrayContaining(['COINGECKO_API_KEY', 'UPSTASH_REDIS_REST_TOKEN', 'SUPABASE_SECRET_KEY']),
    );
    expect(names.some((name) => name.startsWith('VITE_'))).toBe(false);
  });
});

describe('scanText', () => {
  const secrets = [
    { name: 'COINGECKO_API_KEY', value: 'demo-key-1234567890' },
    { name: 'SHORT', value: 'abc' },
  ];

  it('finds a server-side value and names the variable, never the value', () => {
    const findings = scanText('chunks/a.js', 'const k="demo-key-1234567890";', secrets);
    expect(findings).toEqual([{ file: 'chunks/a.js', what: 'the value of COINGECKO_API_KEY' }]);
    expect(JSON.stringify(findings)).not.toContain('demo-key');
  });

  it('ignores values too short to mean anything', () => {
    expect(scanText('a.js', 'abc abc abc', secrets)).toEqual([]);
  });

  it.each([
    ['a Supabase secret key', 'x="sb_secret_AbCdEf123456_xyz"'],
    ['a CoinGecko API key', 'headers:{"x-cg-demo-api-key":"CG-abcdefghijklmnopqrstuvwx"}'],
    ['a Resend API key', 'key:"re_AbCd1234_EfGh5678IjKl9012"'],
    ['a private key', '"-----BEGIN PRIVATE KEY-----\\nMII"'],
    ['a GitHub token', `t="ghp_${'a'.repeat(36)}"`],
    ['an AWS access key', 'id="AKIAABCDEFGHIJKLMNOP"'],
  ])('finds %s by its shape', (what, text) => {
    expect(scanText('a.js', text, [])).toEqual([{ file: 'a.js', what }]);
  });

  it('finds an Upstash REST URL by its host', () => {
    expect(scanText('a.js', 'const u="https://eu1-calm-fox-12345.upstash.io"', [])).toEqual([
      { file: 'a.js', what: 'an Upstash REST URL' },
    ]);
  });

  it('leaves ordinary minified code alone', () => {
    const code = 'function re_render(e){return e.CG?e:null}const sb_session=1;var AKIA=2;';
    expect(scanText('a.js', code, [])).toEqual([]);
  });
});

describe('scanDirectory', () => {
  let directory = '';
  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it('reads every file below the directory', () => {
    directory = mkdtempSync(join(tmpdir(), 'bundle-scan-'));
    mkdirSync(join(directory, 'chunks', 'app'), { recursive: true });
    writeFileSync(join(directory, 'chunks', 'app', 'page.js'), 'fetch("/api/prices")');
    writeFileSync(join(directory, 'chunks', 'leak.js'), 'const t="token-value-123456";');
    const result = scanDirectory(directory, ['UPSTASH_REDIS_REST_TOKEN', 'UNSET'], {
      UPSTASH_REDIS_REST_TOKEN: 'token-value-123456',
    });
    expect(result.files).toBe(2);
    expect(result.findings).toEqual([
      { file: join('chunks', 'leak.js'), what: 'the value of UPSTASH_REDIS_REST_TOKEN' },
    ]);
  });
});

describe('the command line', () => {
  const script = fileURLToPath(new URL('./secrets.ts', import.meta.url));
  // No server-side variable set, as in CI; Windows needs SystemRoot to start a process.
  const bareEnv = { PATH: process.env.PATH ?? '', SystemRoot: process.env.SystemRoot ?? '' };
  let root = '';
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  function repoWith(localEnv: string | undefined): string {
    root = mkdtempSync(join(tmpdir(), 'bundle-scan-cli-'));
    writeFileSync(join(root, '.env.example'), 'VITE_SITE_URL=\nUPSTASH_REDIS_REST_TOKEN=\n');
    mkdirSync(join(root, 'apps', 'web'), { recursive: true });
    if (localEnv !== undefined) writeFileSync(join(root, 'apps', 'web', '.env.local'), localEnv);
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'leak.js'), 'const t="opaque-token-value-98765";');
    return root;
  }

  it('compares the values of apps/web/.env.local and names the variable, never the value', () => {
    const cwd = repoWith('UPSTASH_REDIS_REST_TOKEN=opaque-token-value-98765\n');
    const result = spawnSync(process.execPath, [script, 'dist'], { cwd, encoding: 'utf8', env: bareEnv });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('dist/leak.js: the value of UPSTASH_REDIS_REST_TOKEN');
    expect(result.stderr + result.stdout).not.toContain('opaque-token');
  });

  it('passes without .env.local, and says how many values it compared', () => {
    const cwd = repoWith(undefined);
    const result = spawnSync(process.execPath, [script, 'dist'], { cwd, encoding: 'utf8', env: bareEnv });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('0 of 1 server-side values set');
  });
});
