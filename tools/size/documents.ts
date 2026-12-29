// Neither app loads a module of the other (ADR-0071 item 2), read from the chunk reports the web build writes, one
// per document (packages/config/vite/chunk-report-plugin.ts). Every chunk of a report counts, the lazy ones too. The
// planner's modules are its nine feature folders and its entry; the new app's are every other feature folder and its
// own entry; anything else is shared. The new app's start, its entry and the entry's static imports, stays within the
// planner's budget until a budget of its own is set (planned: M4).
//   node tools/size/documents.ts [planner report] [app report]   (exits 1 on a module of the other app or a start
//   over the limit; 2 on a report it cannot read or measure)
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ChunkReport } from '@proofofcalm/config/vite';
import { LIMIT, readReport } from './today.ts';

type Name = 'planner' | 'app';

/** The planner's folders under packages/app/src/features. A folder that is not here is the new app's. */
export const PLANNER_FEATURES: readonly string[] = [
  'learn',
  'log',
  'onboarding',
  'plan',
  'portfolio',
  'record',
  'settings',
  'shell',
  'today',
];

const DEFAULT_REPORTS: Record<Name, string> = {
  planner: 'apps/web/node_modules/.cache/chunk-report.json',
  app: 'apps/web/node_modules/.cache/chunk-report-app.json',
};

const FEATURE = /\/packages\/app\/src\/features\/([^/]+)\//;

/** The app a module belongs to, or null when both may load it. */
function owner(module: string): Name | null {
  const path = module.replaceAll('\\', '/');
  const feature = FEATURE.exec(path)?.[1];
  if (feature !== undefined) return PLANNER_FEATURES.includes(feature) ? 'planner' : 'app';
  if (path.includes('/apps/web/src/main.tsx')) return 'planner';
  return path.includes('/apps/web/src/next.') ? 'app' : null;
}

function entryOf(report: ChunkReport, document: Name): ChunkReport['chunks'][number] {
  const file = `${document}.html`;
  const entry = report.chunks.find((chunk) => chunk.isEntry && chunk.facade?.split(/[\\/]/).pop() === file);
  if (entry === undefined) throw new Error(`the chunk report has no ${file} entry`);
  return entry;
}

/** The modules of the other app in any chunk of this document's report, lazy ones included. */
export function foreignModules(report: ChunkReport, document: Name): string[] {
  entryOf(report, document);
  const modules = new Set(report.chunks.flatMap((chunk) => chunk.modules));
  return [...modules].filter((module) => (owner(module) ?? document) !== document);
}

/** The application code of the document's entry and its static imports, brotli, counted as today.ts counts it. */
export function startBytes(report: ChunkReport, document: Name): number {
  const start = new Set([entryOf(report, document).fileName]);
  let bytes = 0;
  // A Set yields what is added while it is walked, so this reaches every static import once.
  for (const fileName of start) {
    const chunk = report.chunks.find((item) => item.fileName === fileName);
    if (chunk === undefined) continue;
    bytes += Math.round(chunk.brotli * chunk.appShare);
    for (const imported of chunk.imports) start.add(imported);
  }
  return bytes;
}

const grouped = (n: number) => n.toLocaleString('en-US');
const counted = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Prints one line for the document and each fault under it; false when there is one. */
function check(file: string, document: Name): boolean {
  const report = readReport(JSON.parse(readFileSync(file, 'utf8')));
  const foreign = foreignModules(report, document);
  const start = document === 'app' ? startBytes(report, document) : 0;
  const measured = document === 'app' ? `; its start: ${grouped(start)} bytes brotli of ${grouped(LIMIT)}` : '';
  const chunks = counted(report.chunks.length, 'chunk');
  console.log(`${document}.html: ${chunks}, ${counted(foreign.length, 'module')} of the other app${measured}`);
  for (const module of foreign) console.error(`  ${document}.html loads ${module}, a module of the other app`);
  if (start > LIMIT) console.error(`  the start of ${document}.html is over its limit`);
  return foreign.length === 0 && start <= LIMIT;
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const [planner = DEFAULT_REPORTS.planner, app = DEFAULT_REPORTS.app] = process.argv.slice(2);
  const passed: boolean[] = [];
  for (const [file, document] of [[planner, 'planner'] as const, [app, 'app'] as const]) {
    if (!existsSync(file)) {
      console.error(`${file} does not exist; build the web host first.`);
      process.exit(2);
    }
    try {
      passed.push(check(file, document));
    } catch (error) {
      console.error(`${file}: ${(error as Error).message}`);
      process.exit(2);
    }
  }
  if (passed.includes(false)) process.exit(1);
}
