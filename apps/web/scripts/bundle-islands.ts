// The site pages' islands (ADR-0045 Deviations of 2026-11-15 and of 2026-12-09; docs/research/holding-date-tool.md, decision 5), run by
// build.ts between the client build and the prerender: esbuild bundles each module of src/site/islands/ on its own,
// as bundle-worker.ts bundles the worker, so it never joins the client build's chunks (a second Vite input would
// import Today's). ESM, minified, the client build's target, a hashed name under dist/assets/islands/ (the record
// island's chunks under its chunks/), which the worker does not precache. The metafile lists every input, so a test
// can hold what an island carries.
import { basename, join } from 'node:path';
import { type BuildOptions, build, type Metafile } from 'esbuild';

/** Each island by its name, the source it is built from. */
const ISLANDS = {
  'holding-date': 'src/site/islands/holding-date.ts',
  record: 'src/site/islands/record.ts',
  keep: 'src/site/islands/keep.ts',
  print: 'src/site/islands/print.ts',
  landing: 'src/site/islands/landing.ts',
} as const;

type Island = keyof typeof ISLANDS;

/** What the prerender reads: each island's URL, and the inputs and outputs esbuild reports. */
export type IslandsResult = { entries: Readonly<Record<Island, string>>; metafile: Metafile };

/** Vite 8's default build target ('baseline-widely-available'), which the client build keeps. */
const TARGET = ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'];

/** What every island's esbuild call shares. */
const COMMON = {
  bundle: true,
  format: 'esm',
  minify: true,
  target: TARGET,
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none',
  logLevel: 'warning',
} satisfies BuildOptions;

export async function bundleIslands(root: string, outDir = join(root, 'dist')): Promise<IslandsResult> {
  const outdir = join(outDir, 'assets', 'islands');
  const entryNames = '[name]-[hash]';
  const entry = (island: Island) => ({ in: ISLANDS[island], out: island });
  const alone = (island: Island) =>
    build({ ...COMMON, absWorkingDir: root, entryPoints: [entry(island)], outdir, entryNames, metafile: true });
  const [holdingBuild, keepBuild, printBuild, landingBuild, recordBuild] = await Promise.all([
    alone('holding-date'),
    alone('keep'),
    alone('print'),
    alone('landing'),
    // The record island loads the exchange readers on "Read a file" (ADR-0045 Deviations of 2026-12-09, the split
    // build): its dynamic import becomes a chunk only with splitting, which shares the island's modules in chunks too.
    build({
      ...COMMON,
      absWorkingDir: root,
      entryPoints: [entry('record')],
      outdir,
      entryNames,
      metafile: true,
      splitting: true,
      chunkNames: 'chunks/record-[name]-[hash]',
    }),
  ]);
  const metafiles = [holdingBuild, keepBuild, printBuild, landingBuild, recordBuild].map((each) => each.metafile);
  const metafile: Metafile = {
    inputs: Object.assign({}, ...metafiles.map((each) => each.inputs)),
    outputs: Object.assign({}, ...metafiles.map((each) => each.outputs)),
  };
  const entries: Partial<Record<Island, string>> = {};
  for (const [file, output] of Object.entries(metafile.outputs)) {
    const name = (Object.keys(ISLANDS) as Island[]).find((island) => ISLANDS[island] === output.entryPoint);
    if (name !== undefined) entries[name] = `/assets/islands/${basename(file)}`;
  }
  const { 'holding-date': holding, record, keep, print, landing } = entries;
  if (holding === undefined) throw new Error('esbuild wrote no holding-date island');
  if (record === undefined) throw new Error('esbuild wrote no record island');
  if (keep === undefined) throw new Error('esbuild wrote no keep island');
  if (print === undefined) throw new Error('esbuild wrote no print island');
  if (landing === undefined) throw new Error('esbuild wrote no landing island');
  return { entries: { 'holding-date': holding, record, keep, print, landing }, metafile };
}
