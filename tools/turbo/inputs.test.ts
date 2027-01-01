// Turbo hashes a task over its own package's files and, through `transit`, its dependencies'. A check that
// reads files of a package it does not depend on names them as inputs with `$TURBO_ROOT$`
// (tools/turbo.json, packages/content/turbo.json); otherwise a change to them replays the cached pass in
// `pnpm test`, `pnpm validate:content` and `pnpm gate`. The dry run lists the files each task hashes. A
// package's turbo.json goes into its own tasks' hashes, not the global hash, so this test, whose dry run
// reads packages/content/turbo.json, counts it among the files the tools tests read.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { useGitDecoy } from '../git-decoy.ts';
import { GIT_FREE_ENV } from '../git-env.ts';
import { copyPathScan, isScanned, trackedFiles } from '../lint/copy-paths-scan.ts';

useGitDecoy();

const root = fileURLToPath(new URL('../../', import.meta.url));
const turbo = fileURLToPath(new URL('../../node_modules/turbo/bin/turbo', import.meta.url));
const toRoot = (path: string) => relative(root, path).replaceAll('\\', '/');

type PlannedTask = {
  taskId: string;
  hash: string;
  directory: string;
  inputs: object;
  outputs: string[];
  environmentVariables: { specified: { env: string[] } };
};

/** Turbo's dry-run plan of a package's task, with `env` added to this process's environment. */
function plan(packageName: string, task: string, env: Record<string, string> = {}): PlannedTask {
  const output = execFileSync(process.execPath, [turbo, 'run', task, `--filter=${packageName}`, '--dry=json'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...GIT_FREE_ENV, ...env },
    maxBuffer: 64 * 1024 * 1024,
  });
  const { tasks } = JSON.parse(output) as { tasks: PlannedTask[] };
  const planned = tasks.find(({ taskId }) => taskId === `${packageName}#${task}`);
  if (!planned) throw new Error(`turbo planned no ${packageName}#${task}`);
  return planned;
}

/** The files turbo hashes for a package's task, relative to the repository root. */
function hashedFiles(packageName: string, task: string): string[] {
  const planned = plan(packageName, task);
  const directory = planned.directory.replaceAll('\\', '/');
  return Object.keys(planned.inputs).map((input) => posix.join(directory, input));
}

/** Every file under a folder of the repository, dot-files included. */
function filesUnder(folder: string): string[] {
  return readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => toRoot(join(entry.parentPath, entry.name)));
}

/**
 * The product modules lint/test-data-rule.test.ts reads: the source files of every folder under apps/* and
 * packages/* that the dependency rules' PRODUCT pattern matches, as that test's walk finds them.
 */
function productModules(): string[] {
  const config = createRequire(import.meta.url)(join(root, 'packages/config/dependency-cruiser.cjs')) as {
    forbidden: { name: string; from: { path: string } }[];
  };
  const product = new RegExp(
    config.forbidden.find(({ name }) => name === 'no-test-data-in-product')?.from.path ?? '$^',
  );
  const children = (dir: string) =>
    readdirSync(join(root, dir), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${dir}/${entry.name}`);
  return [...children('apps').flatMap(children), ...children('packages').flatMap(children)]
    .filter((dir) => product.test(`${dir}/`))
    .flatMap(filesUnder)
    .filter(
      (file) =>
        /\.(tsx?|mts|cts|jsx?|mjs|cjs)$/.test(file) &&
        !/(^|\/)(node_modules|dist|server-dist|out|coverage|storybook-static)(\/|$)/.test(file),
    );
}

/** The message files of the features and lib modules, which the merge and content validation read. */
const messageSources = () =>
  [...filesUnder('packages/app/src/features'), ...filesUnder('packages/app/src/lib')].filter((path) =>
    /^packages\/app\/src\/(features|lib)\/[^/]+\/messages\/[^/]+\.json$/.test(path),
  );

// A TypeScript file and the files it imports by a relative path, theirs included.
const withLocalImports = (path: string): string[] => [
  path,
  ...[...readFileSync(join(root, path), 'utf8').matchAll(/(?:from|import) '(\.[^']+)'/g)].flatMap((match) =>
    withLocalImports(`${posix.join(posix.dirname(path), match[1] ?? '').replace(/\.ts$/, '')}.ts`),
  ),
];

describe('turbo inputs', () => {
  it('hash every file outside tools that the tools tests read', () => {
    const read = [
      ...messageSources(), // messages/merge.test.ts: the merged files are not stale
      ...filesUnder('packages/app/src/messages'),
      'apps/web/lighthouserc.json', // lighthouse/vercel.test.ts
      ...withLocalImports('apps/web/playwright.config.ts'), // lighthouse/workflows.test.ts loads the config
      'apps/web/vercel.json', // serve/vercel-local.test.ts: the committed routes
      '.github/workflows/lighthouse-vercel.yml', // lighthouse/vercel.test.ts: the resolve step's allow-list
      '.github/workflows/ci.yml', // lighthouse/workflows.test.ts: the two lighthouse jobs' steps
      '.github/workflows/lighthouse-branch.yml',
      '.github/workflows/content-review.yml', // content-review/workflow-paths.test.ts: the paths filter
      '.github/workflows/daily-rebuild.yml', // rebuild/workflow.test.ts: the schedule, permissions and hook step
      '.github/workflows/data-dry.yml', // data/workflow.test.ts: the dry run's triggers, permissions and steps
      '.github/PULL_REQUEST_TEMPLATE/content-review.md', // content-review/finish-dry.test.ts, propose.test.ts
      '.gitignore', // content-review/workflow-paths.test.ts: each watched file exists
      ...filesUnder('apps/web/public'), // icons/icons.test.ts, security-txt/check.test.ts
      'packages/ui/src/styles/tokens.css', // icons/generate.ts, icons/icons.test.ts
      ...filesUnder('packages/app/src/lib/brand'),
      '.env.example', // scan/secrets.test.ts
      'packages/content/turbo.json', // turbo/inputs.test.ts: the content validation case's dry run reads it
      ...filesUnder('apps/web/messages'), // turbo/inputs.test.ts: the content validation case lists them
      ...productModules(), // lint/test-data-rule.test.ts: no product module imports test tooling unnamed
      '.claude/skills/review-content/SKILL.md', // content-review/propose.test.ts: its allowed-tools
      '.claude/skills/review-content/draft-example.json', // content-review/example.test.ts
      'packages/content/jurisdictions/ie.json', // content-review/example.test.ts: the example's leaves
      'packages/content/sources.allow.json', // content-review/example.test.ts: the example's links
      '.claude/crew.json', // lint/copy-paths.test.ts: the copy paths, and the tax-year files it lists
      ...filesUnder('.claude/rules').filter((path) => /^\.claude\/rules\/[^/]+\.md$/.test(path)), // lint/rules.test.ts
      ...filesUnder('packages/content/i18n').filter((path) => /\.(json|mdx)$/.test(path)), // messages/country-prose.test.ts
      ...trackedFiles().filter(isScanned),
    ];
    expect(read).toContain('packages/app/src/features/today/messages/en.json');
    expect(read).toContain('apps/web/src/main.tsx');
    expect(read).toContain('apps/web/e2e/support.ts');
    expect(read).toContain('packages/core/src/index.ts');
    expect(read).toContain('apps/web/public/.well-known/security.txt');
    expect(hashedFiles('@proofofcalm/tools', 'test')).toEqual(expect.arrayContaining(read));
  });

  // lint/copy-paths.test.ts reads every tracked file that lint/copy-paths-scan.ts names, so a file added
  // there later, in a folder that does not exist today, must change the hash too: the dry run above lists
  // only the files that exist now. The probes come from the scan's own constant and are matched against
  // the declared globs rather than created on disk, where another package's tests could read them mid-run.
  // A scan widened without the inputs reads a probe that no glob hashes. The outside probes lie in folders
  // no input hashes by name, `apps/` among them (docs/BUILD-PROMPT.md, 2026-11-13); tools/ is left out,
  // since `$TURBO_DEFAULT$` hashes the tools package's own files whatever their name.
  const declaredGlobs = () => {
    const config = JSON.parse(readFileSync(join(root, 'tools/turbo.json'), 'utf8')) as {
      tasks: { test: { inputs: string[] } };
    };
    return config.tasks.test.inputs
      .filter((input) => input.startsWith('$TURBO_ROOT$/'))
      .map((input) => input.slice('$TURBO_ROOT$/'.length));
  };
  const insideProbes = [
    ...copyPathScan.roots.flatMap((scanRoot) =>
      copyPathScan.names.flatMap((name) => [
        `${scanRoot}${name}.md`,
        `${scanRoot}probe-new/${name}`,
        `${scanRoot}probe-new/deep/er/${name}.spec.ts`,
        `${scanRoot}probe-new/es-${name}-2027.csv`,
        `${scanRoot}probe-new/x-${name}-y/data.json`,
      ]),
    ),
    ...copyPathScan.folders.flatMap((folder) => [`${folder}columns.json`, `${folder}probe-new/es-2027.bin`]),
  ];
  const outsideProbes = [
    'apps/mobile/e2e/tax-year.spec.ts',
    'apps/web/e2e/tax-year.spec.ts',
    'apps/probe-new/tax-year.ts',
    'docs/tax-year.md',
    '.github/workflows/tax-year.yml',
    'tax-year.md',
  ];

  it.each(insideProbes)('hash %s, a path lint/copy-paths.test.ts reads', (probe) => {
    expect(isScanned(probe), `${probe} is not a path the scan reads`).toBe(true);
    expect(declaredGlobs().some((glob) => posix.matchesGlob(probe, glob))).toBe(true);
  });

  it.each(outsideProbes)('leave %s, outside every hashed folder, out of lint/copy-paths.test.ts', (probe) => {
    expect(declaredGlobs().some((glob) => posix.matchesGlob(probe, glob))).toBe(false);
    expect(isScanned(probe)).toBe(false);
  });

  it('hash every UI message file that content validation reads', () => {
    const read = [...messageSources(), ...filesUnder('apps/web/messages')];
    expect(read).toContain('packages/app/src/lib/errors/messages/en.json');
    expect(read).toContain('apps/web/messages/en.json');
    expect(hashedFiles('@proofofcalm/content', 'validate')).toEqual(expect.arrayContaining(read));
    // packages/content/scripts/validate.test.ts runs the script on a copy of the same files.
    expect(hashedFiles('@proofofcalm/content', 'test')).toEqual(expect.arrayContaining(read));
  });

  it('hash the research whose passages a guide names, and the legal lines', () => {
    const read = [
      'docs/LEGAL.md',
      'docs/research/legal-guide-pt-irs-2026-12.md',
      'docs/research/legal-before-you-sell-2026-12.md',
    ];
    expect(hashedFiles('@proofofcalm/content', 'test')).toEqual(expect.arrayContaining(read));
    expect(hashedFiles('@proofofcalm/content', 'test:coverage')).toEqual(expect.arrayContaining(read));
  });

  // A cache hit restores the outputs only: without the reports among them, tools/size/today.ts and documents.ts
  // would measure the last real build's chunks against a dist from the cache.
  it("cache the web build's chunk reports, one per document, with its dist", () => {
    const { outputs } = plan('@proofofcalm/web', 'build');
    expect(outputs).toContain('dist/**');
    expect(outputs).toContain('node_modules/.cache/chunk-report.json');
    expect(outputs).toContain('node_modules/.cache/chunk-report-app.json');
  });

  // The web build renders the public pages at SITE_TODAY (apps/web/scripts/site-today.ts). Under strict
  // envMode turbo hands a task only the variables its `env` lists, so without it `SITE_TODAY=… pnpm build`
  // rendered at the real day, and a cache hit replayed a dist rendered with another value.
  it('pass SITE_TODAY to the web build and key its cache on it', () => {
    const first = plan('@proofofcalm/web', 'build', { SITE_TODAY: '2026-10-20' });
    const second = plan('@proofofcalm/web', 'build', { SITE_TODAY: '2026-10-21' });
    expect(first.environmentVariables.specified.env).toContain('SITE_TODAY');
    expect(first.hash).not.toBe(second.hash);
  });

  // The hosts' factory lists the preview languages from VERCEL_ENV (ADR-0023, Deviations of 2026-11-18): it must
  // reach the build, and a production and a preview build must not share a cache entry.
  it('pass VERCEL_ENV to the web build and key its cache on it', () => {
    const production = plan('@proofofcalm/web', 'build', { VERCEL_ENV: 'production' });
    const preview = plan('@proofofcalm/web', 'build', { VERCEL_ENV: 'preview' });
    expect(production.environmentVariables.specified.env).toContain('VERCEL_ENV');
    expect(production.hash).not.toBe(preview.hash);
  });
});
