// The published-days check (README.md, The published-days check): every day a coin file of
// packages/data/prices holds at the base commit is still there at the head, the working tree, with the
// same `sources` and `only`, whoever wrote the files (#672, D7 and counsel's C4). dataset.ts reads only the
// folder, so a hand cut of a coin file, with index.json moved to match or the coin dropped from it, would
// pass it and packages/data's tests; only a comparison with the base holds it. A changed close with the same
// sources is a revised close and passes. The coin files are the list of coins: index.json is not read, since
// a hand edit can move it to match a cut file, and EUR-*.json (the ECB's rates) is out of scope.
// Dependency-free Node with erasable TypeScript only: ci.yml's verify job runs the base commit's copy as a
// temporary .mts file before pnpm. It prints counts only, never a close or a date.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A coin file's name, as packages/data's tests read it: `<COIN>-EUR.json`. */
const COIN_FILE = /^[A-Z0-9]{1,12}-EUR\.json$/;

export type Loss = { file: string; lost: number; changed: number };
export type Comparison = {
  /** The days of the base's coin files. */
  published: number;
  /** The files of the folder at the head, any name. */
  files: number;
  /** The coin files at the head. */
  coins: number;
  kept: number;
  revised: number;
  added: number;
  /** Per base coin file with a day missing or changed at the head, in file-name order. */
  losses: Loss[];
};

type Day = { close: unknown; sources: unknown; only: unknown };

/** A coin file's days by date; throws on a file that is not an object with a list of dated days. */
function daysOf(text: string): Map<string, Day> {
  const parsed: unknown = JSON.parse(text);
  const list = (parsed as { days?: unknown } | null)?.days;
  if (!Array.isArray(list)) throw new Error('no list of days');
  const days = new Map<string, Day>();
  for (const entry of list as unknown[]) {
    const { date, close, sources, only } = (entry ?? {}) as Record<string, unknown>;
    if (typeof date !== 'string') throw new Error('a day without a date');
    if (!days.has(date)) days.set(date, { close, sources, only: only ?? null });
  }
  return days;
}

/** A head file's days; a file the head cannot parse has none, so each of its base days counts as lost. */
function headDaysOf(text: string | undefined): Map<string, Day> {
  if (text === undefined) return new Map();
  try {
    return daysOf(text);
  } catch {
    return new Map();
  }
}

/**
 * Compares the prices folder's files at the base with the head, each a map from file name to its text.
 * Throws when a base coin file cannot be read as days.
 */
export function comparePublished(base: ReadonlyMap<string, string>, head: ReadonlyMap<string, string>): Comparison {
  const result: Comparison = { published: 0, files: head.size, coins: 0, kept: 0, revised: 0, added: 0, losses: [] };
  const baseFiles = [...base.keys()].filter((name) => COIN_FILE.test(name)).sort();
  const baseDays = new Map(baseFiles.map((name) => [name, daysOf(base.get(name) ?? '')] as const));
  for (const name of [...head.keys()].filter((file) => COIN_FILE.test(file)).sort()) {
    result.coins += 1;
    const before = baseDays.get(name) ?? new Map<string, Day>();
    for (const date of headDaysOf(head.get(name)).keys()) if (!before.has(date)) result.added += 1;
  }
  for (const [name, before] of baseDays) {
    result.published += before.size;
    const after = headDaysOf(head.get(name));
    const loss: Loss = { file: name, lost: 0, changed: 0 };
    for (const [date, old] of before) {
      const now = after.get(date);
      if (now === undefined) loss.lost += 1;
      else if (now.sources !== old.sources || now.only !== old.only) loss.changed += 1;
      else if (now.close !== old.close) result.revised += 1;
      else result.kept += 1;
    }
    if (loss.lost + loss.changed > 0) result.losses.push(loss);
  }
  return result;
}

/** The check's lines and verdict: counts only. */
export function publishedLines(comparison: Comparison): { lines: string[]; refused: boolean } {
  if (comparison.published === 0) return { lines: ['published: no published day at the base'], refused: false };
  if (comparison.files === 0) return { lines: ['published: the folder is empty at the head'], refused: false };
  if (comparison.losses.length > 0) {
    const lines = comparison.losses.flatMap(({ file, lost, changed }) => [
      ...(lost > 0 ? [`published refused: ${file} loses ${lost} published days`] : []),
      ...(changed > 0 ? [`published refused: ${file} changes the sources of ${changed} published days`] : []),
    ]);
    return { lines, refused: true };
  }
  const { coins, kept, revised, added } = comparison;
  return {
    lines: [`published: ${coins} coins, ${kept} days kept, ${revised} revised, ${added} added`],
    refused: false,
  };
}

const git = (args: string[], input?: string) => {
  const run = spawnSync('git', args, { input, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'ignore'] });
  if (run.status !== 0) throw new Error(`git ${args[0]} failed`);
  return run.stdout;
};

/** The folder's coin files at the base commit, read from the repository in the current folder. */
function readBase(base: string, dir: string): Map<string, string> {
  const commit = git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${base}^{commit}`])
    .toString()
    .trim();
  const paths = git(['ls-tree', '-z', '--name-only', commit, '--', `${dir}/`])
    .toString()
    .split('\0')
    .filter((path) => COIN_FILE.test(path.slice(dir.length + 1)));
  const files = new Map<string, string>();
  if (paths.length === 0) return files;
  // One `git cat-file --batch` for every file: `<oid> blob <size>\n<content>\n` each.
  const out = git(['cat-file', '--batch'], paths.map((path) => `${commit}:${path}\n`).join(''));
  let at = 0;
  for (const path of paths) {
    const end = out.indexOf(10, at);
    const size = Number(/^[0-9a-f]+ blob (\d+)$/.exec(out.toString('utf8', at, end))?.[1] ?? Number.NaN);
    if (!Number.isInteger(size)) throw new Error('git cat-file answered no blob');
    files.set(path.slice(dir.length + 1), out.toString('utf8', end + 1, end + 1 + size));
    at = end + 1 + size + 1;
  }
  return files;
}

/**
 * Every entry of the folder in the working tree, so any entry makes it not empty; only a coin file that is a
 * file is read, and any other entry holds no text (a coin name that is a folder then loses its days).
 */
function readHead(dir: string): Map<string, string> {
  if (!existsSync(dir)) return new Map();
  return new Map(
    readdirSync(dir, { withFileTypes: true }).map(
      (entry) =>
        [
          entry.name,
          COIN_FILE.test(entry.name) && entry.isFile() ? readFileSync(join(dir, entry.name), 'utf8') : '',
        ] as const,
    ),
  );
}

/** `--base <commit> [--dir <folder>]`, each once, no value starting with `-`; undefined otherwise. */
function parseArgs(args: readonly string[]): { base: string; dir: string } | undefined {
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = [args[i], args[i + 1]];
    if ((flag !== '--base' && flag !== '--dir') || values.has(flag) || !value || value.startsWith('-')) return;
    values.set(flag, value);
  }
  const base = values.get('--base');
  if (base === undefined) return;
  return { base, dir: (values.get('--dir') ?? 'packages/data/prices').replace(/\/+$/, '') };
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args === undefined) {
    console.error('published refused: usage');
    process.exit(1);
  }
  const head = readHead(args.dir);
  let comparison: Comparison;
  try {
    comparison = comparePublished(readBase(args.base, args.dir), head);
  } catch {
    console.error('published refused: the base cannot be read');
    process.exit(1);
  }
  const { lines, refused } = publishedLines(comparison);
  for (const line of lines) (refused ? console.error : console.log)(line);
  process.exit(refused ? 1 : 0);
}
