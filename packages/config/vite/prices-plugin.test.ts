import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ViteDevServer } from 'vite';
import { afterEach, describe, expect, it } from 'vitest';
import { pricesPlugin } from './prices-plugin.ts';

const FILES: Record<string, string> = {
  'BTC-EUR.json': '{"coin":"BTC"}\n',
  '1INCH-EUR.json': '{"coin":"1INCH"}\n',
  'index.json': '{"currency":"EUR","coins":[]}\n',
  'EUR-USD.json': '{"base":"EUR","currency":"USD"}\n',
};

// A rates file of a currency without an ECB file of ours: in the folder, never copied or served.
const OTHER = { 'EUR-JPY.json': '{"base":"EUR","currency":"JPY"}\n' };

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
function tempDir(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'poc-prices-'));
  dirs.push(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

/** Runs the plugin's writeBundle into a fresh output directory and returns it. */
function build(publish: boolean): { prices: string; out: string } {
  const prices = tempDir(FILES);
  const out = tempDir();
  const hook = pricesPlugin({ dir: prices, publish }).writeBundle as (options: { dir?: string }) => void;
  hook({ dir: out });
  return { prices, out };
}

type Answer = { status: number; type: string | undefined; body: string; next: boolean };
type Middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;

/** Asks the dev server's middleware for `url` and records what it answered, or that it passed the request on. */
function serve(url: string, publish = true): Answer {
  const prices = tempDir({ ...FILES, ...OTHER });
  let middleware: Middleware | undefined;
  const server = { middlewares: { use: (fn: Middleware) => (middleware = fn) } } as unknown as ViteDevServer;
  const hook = pricesPlugin({ dir: prices, publish }).configureServer as (server: ViteDevServer) => void;
  hook(server);
  const headers: Record<string, string> = {};
  const answer: Answer = { status: 200, type: undefined, body: '', next: false };
  const res = {
    set statusCode(code: number) {
      answer.status = code;
    },
    setHeader: (key: string, value: string) => (headers[key.toLowerCase()] = value),
    end: (body?: Buffer | string) => {
      answer.type = headers['content-type'];
      answer.body = body === undefined ? '' : body.toString();
    },
  } as unknown as ServerResponse;
  middleware?.({ url, method: 'GET' } as IncomingMessage, res, () => (answer.next = true));
  return answer;
}

describe('pricesPlugin, the build (ADR-0045, Deviations of 2026-12-01)', () => {
  it('writes no data/ while publish is off', () => {
    const { out } = build(false);
    expect(existsSync(join(out, 'data'))).toBe(false);
  });

  it('copies exactly the folder’s files to data/prices/ once publish is on', () => {
    const { prices, out } = build(true);
    const written = join(out, 'data', 'prices');
    expect(readdirSync(written).sort()).toEqual(Object.keys(FILES).sort());
    for (const name of Object.keys(FILES)) {
      expect(readFileSync(join(written, name), 'utf8')).toBe(readFileSync(join(prices, name), 'utf8'));
    }
  });

  it('leaves out a file that is neither a coin’s, one of our ECB rates files nor the index', () => {
    const prices = tempDir({ ...FILES, ...OTHER, 'notes.txt': 'x', 'btc-eur.json': '{}' });
    mkdirSync(join(prices, 'sub'));
    const out = tempDir();
    const hook = pricesPlugin({ dir: prices, publish: true }).writeBundle as (options: { dir?: string }) => void;
    hook({ dir: out });
    expect(readdirSync(join(out, 'data', 'prices')).sort()).toEqual(Object.keys(FILES).sort());
  });

  it('applies to the client build and the dev server, never to an SSR build', () => {
    const apply = pricesPlugin({ dir: '/prices', publish: true }).apply as (
      config: object,
      env: { command: 'build' | 'serve'; mode: string; isSsrBuild?: boolean },
    ) => boolean;
    expect(apply({}, { command: 'build', mode: 'production' })).toBe(true);
    expect(apply({}, { command: 'serve', mode: 'development' })).toBe(true);
    expect(apply({}, { command: 'build', mode: 'production', isSsrBuild: true })).toBe(false);
  });
});

describe('pricesPlugin, the dev server', () => {
  it('serves a coin’s file, the index and a rates file as JSON', () => {
    expect(serve('/data/prices/BTC-EUR.json')).toEqual({
      status: 200,
      type: 'application/json; charset=utf-8',
      body: FILES['BTC-EUR.json'],
      next: false,
    });
    expect(serve('/data/prices/index.json?v=1').body).toBe(FILES['index.json']);
    expect(serve('/data/prices/EUR-USD.json')).toEqual({
      status: 200,
      type: 'application/json; charset=utf-8',
      body: FILES['EUR-USD.json'],
      next: false,
    });
  });

  it('answers 404 for a missing coin, another name and a traversal', () => {
    for (const url of [
      '/data/prices/ETH-EUR.json',
      '/data/prices/foo.txt',
      '/data/prices/..%2Fpackage.json',
      '/data/prices/../package.json',
      '/data/prices/sub/BTC-EUR.json',
      '/data/prices/btc-eur.json',
      '/data/prices/EUR-JPY.json',
      '/data/prices/',
    ]) {
      const answer = serve(url);
      expect(answer.status, url).toBe(404);
      expect(answer.next, url).toBe(false);
    }
  });

  it('answers 404 for every price file while publish is off, as the build writes none', () => {
    expect(serve('/data/prices/BTC-EUR.json', false).status).toBe(404);
  });

  it('passes every other path on', () => {
    expect(serve('/data/other.json').next).toBe(true);
    expect(serve('/today').next).toBe(true);
  });
});
