import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ChunkReport } from '@proofofcalm/config/vite';
import { afterAll, describe, expect, it } from 'vitest';
import { foreignModules, PLANNER_FEATURES, startBytes } from './documents.ts';
import { LIMIT } from './today.ts';

type Chunk = ChunkReport['chunks'][number];
const chunk = (fields: Partial<Chunk> & Pick<Chunk, 'fileName'>): Chunk => ({
  isEntry: false,
  facade: null,
  imports: [],
  dynamicImports: [],
  brotli: 0,
  appShare: 1,
  modules: [],
  ...fields,
});

const FEATURES = '/repo/packages/app/src/features';
const TODAY_SCREEN = `${FEATURES}/today/index.ts`;
const HOLDINGS = 'C:\\repo\\packages\\app\\src\\features\\holdings\\index.ts';
const SHARED = '/repo/packages/app/src/lib/format/money.ts';

const planner = (...lazy: string[]): ChunkReport => ({
  chunks: [
    chunk({
      fileName: 'assets/planner.js',
      isEntry: true,
      facade: '/repo/apps/web/planner.html',
      dynamicImports: ['assets/lazy.js'],
      modules: ['/repo/apps/web/planner.html', '/repo/apps/web/src/main.tsx', TODAY_SCREEN, SHARED],
    }),
    chunk({ fileName: 'assets/lazy.js', modules: [`${FEATURES}/log/index.ts`, ...lazy] }),
  ],
});

const app = (modules: string[] = [], lazy: string[] = [], brotli = 1000): ChunkReport => ({
  chunks: [
    chunk({
      fileName: 'assets/app.js',
      isEntry: true,
      facade: 'C:\\repo\\apps\\web\\app.html',
      imports: ['assets/react.js'],
      dynamicImports: ['assets/lazy.js'],
      brotli,
      modules: ['C:\\repo\\apps\\web\\src\\next.ts', '/repo/apps/web/src/next.css', HOLDINGS, SHARED, ...modules],
    }),
    chunk({ fileName: 'assets/react.js', brotli: 400, appShare: 0.5 }),
    chunk({ fileName: 'assets/lazy.js', brotli: 9000, modules: lazy }),
  ],
});

describe('foreignModules', () => {
  it('finds none while each document loads its own modules and the shared ones', () => {
    expect(foreignModules(planner(), 'planner')).toEqual([]);
    expect(foreignModules(app(), 'app')).toEqual([]);
  });

  it("finds a planner module in the new app's scripts", () => {
    expect(foreignModules(app([TODAY_SCREEN]), 'app')).toEqual([TODAY_SCREEN]);
    expect(foreignModules(app(['/repo/apps/web/src/main.tsx']), 'app')).toEqual(['/repo/apps/web/src/main.tsx']);
  });

  it("finds a module of the new app in the planner's", () => {
    const report = planner();
    report.chunks[0]?.modules.push(HOLDINGS, '/repo/apps/web/src/next.ts');
    expect(foreignModules(report, 'planner')).toEqual([HOLDINGS, '/repo/apps/web/src/next.ts']);
  });

  it('reads lazy chunks too', () => {
    expect(foreignModules(planner(HOLDINGS), 'planner')).toEqual([HOLDINGS]);
    expect(foreignModules(app([], [TODAY_SCREEN]), 'app')).toEqual([TODAY_SCREEN]);
  });

  it('refuses the report of the other document, which would pass as its own', () => {
    expect(() => foreignModules(planner(), 'app')).toThrow('the chunk report has no app.html entry');
    expect(() => foreignModules(app(), 'planner')).toThrow('the chunk report has no planner.html entry');
  });

  it("knows the planner's feature folders by the names they have", () => {
    const folders = readdirSync(fileURLToPath(new URL('../../packages/app/src/features/', import.meta.url)));
    expect(folders).toEqual(expect.arrayContaining([...PLANNER_FEATURES]));
  });
});

describe('startBytes', () => {
  it("counts the application code of the entry and its static imports, no lazy chunk's", () => {
    expect(startBytes(app(), 'app')).toBe(1000 + 200);
  });
});

describe('the command line', () => {
  const dir = mkdtempSync(join(tmpdir(), 'poc-documents-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('./documents.ts', import.meta.url));
  const write = (name: string, report: ChunkReport) => {
    const file = join(dir, name);
    writeFileSync(file, JSON.stringify(report));
    return file;
  };
  const run = (...reports: string[]) => spawnSync(process.execPath, [script, ...reports], { encoding: 'utf8' });

  it('exits 0 with one line per document', () => {
    const { status, stdout } = run(write('planner.json', planner()), write('app.json', app()));
    expect(stdout.trim().split('\n')).toEqual([
      'planner.html: 2 chunks, 0 modules of the other app',
      'app.html: 3 chunks, 0 modules of the other app; its start: 1,200 bytes brotli of 46,080',
    ]);
    expect(status).toBe(0);
  });

  it('exits 1 and names the module of the other app', () => {
    const { status, stderr } = run(write('planner.json', planner()), write('app.json', app([], [TODAY_SCREEN])));
    expect(stderr).toContain(`app.html loads ${TODAY_SCREEN}`);
    expect(status).toBe(1);
  });

  it("exits 1 when the new app's start is over its limit", () => {
    const { status, stderr } = run(write('planner.json', planner()), write('app.json', app([], [], LIMIT)));
    expect(stderr).toContain('over its limit');
    expect(status).toBe(1);
  });

  it('exits 2 without a report', () => {
    const missing = join(dir, 'missing.json');
    const { status, stderr } = run(write('planner.json', planner()), missing);
    expect(stderr).toContain(`${missing} does not exist`);
    expect(status).toBe(2);
    expect(run(write('planner.json', planner()), write('broken.json', { chunks: [] })).status).toBe(2);
  });
});
