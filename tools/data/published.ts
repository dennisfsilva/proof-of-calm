// The published-days check. The rule, its source and its one exception are described in README.md, The
// published-days check; this file only compares each coin file of packages/data/prices at the base commit
// with the head, the working tree, and each date of a head coin file the base lacks with the newest version of
// that file in the folder's git history that holds the date (a re-entry after a full exit). The coin files are the list of coins: index.json is not read, since a
// hand edit can move it to match a cut file, and EUR-*.json (the ECB's rates) is out of scope.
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
  /** The dates of coin files the base lacks that a version in the folder's history holds, each compared. */
  checked: number;
  /** Per coin file the base lacks with a date whose sources or only differ from the history, in file-name order. */
  reentries: { file: string; changed: number }[];
};

type Day = { close: unknown; sources: unknown; only: unknown };
const sourcesDiffer = (now: Day, old: Day) => now.sources !== old.sources || now.only !== old.only;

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
 * Compares the prices folder's files at the base with the head, each a map from file name to its text. The
 * history holds, per head coin file the base lacks, its versions reachable from the base, newest first: each
 * of the file's dates is compared with the newest version that holds it (a re-entry after a full exit).
 * Throws when a base coin file or a version cannot be read as days.
 */
export function comparePublished(
  base: ReadonlyMap<string, string>,
  head: ReadonlyMap<string, string>,
  history: ReadonlyMap<string, readonly string[]> = new Map(),
): Comparison {
  const result: Comparison = {
    published: 0,
    files: head.size,
    coins: 0,
    kept: 0,
    revised: 0,
    added: 0,
    losses: [],
    checked: 0,
    reentries: [],
  };
  const baseFiles = [...base.keys()].filter((name) => COIN_FILE.test(name)).sort();
  const baseDays = new Map(baseFiles.map((name) => [name, daysOf(base.get(name) ?? '')] as const));
  for (const name of [...head.keys()].filter((file) => COIN_FILE.test(file)).sort()) {
    result.coins += 1;
    const days = headDaysOf(head.get(name));
    const before = baseDays.get(name);
    for (const date of days.keys()) if (!before?.has(date)) result.added += 1;
    if (before !== undefined) continue;
    const versions = (history.get(name) ?? []).map(daysOf);
    const reentry = { file: name, changed: 0 };
    for (const [date, now] of days) {
      const old = versions.find((version) => version.has(date))?.get(date);
      if (old === undefined) continue;
      result.checked += 1;
      if (sourcesDiffer(now, old)) reentry.changed += 1;
    }
    if (reentry.changed > 0) result.reentries.push(reentry);
  }
  for (const [name, before] of baseDays) {
    result.published += before.size;
    const after = headDaysOf(head.get(name));
    const loss: Loss = { file: name, lost: 0, changed: 0 };
    for (const [date, old] of before) {
      const now = after.get(date);
      if (now === undefined) loss.lost += 1;
      else if (sourcesDiffer(now, old)) loss.changed += 1;
      else if (now.close !== old.close) result.revised += 1;
      else result.kept += 1;
    }
    if (loss.lost + loss.changed > 0) result.losses.push(loss);
  }
  return result;
}

/** The check's lines and verdict: counts only. */
export function publishedLines(comparison: Comparison): { lines: string[]; refused: boolean } {
  const { published, files, losses, checked, reentries } = comparison;
  const reentered = reentries.map(
    ({ file, changed }) =>
      `published refused: ${file} re-enters ${changed} dates with other sources than the folder's history`,
  );
  if (published === 0) {
    if (reentered.length > 0) return { lines: reentered, refused: true };
    const against = checked > 0 ? `, ${checked} dates checked against the history` : '';
    return { lines: [`published: no published day at the base${against}`], refused: false };
  }
  if (files === 0) return { lines: ['published: the folder is empty at the head'], refused: false };
  const refusals = [
    ...losses.flatMap(({ file, lost, changed }) => [
      ...(lost > 0 ? [`published refused: ${file} loses ${lost} published days`] : []),
      ...(changed > 0 ? [`published refused: ${file} changes the sources of ${changed} published days`] : []),
    ]),
    ...reentered,
  ];
  if (refusals.length > 0) return { lines: refusals, refused: true };
  const { coins, kept, revised, added } = comparison;
  const against = checked > 0 ? `, ${checked} checked against the history` : '';
  return {
    lines: [`published: ${coins} coins, ${kept} days kept, ${revised} revised, ${added} added${against}`],
    refused: false,
  };
}

const git = (args: string[], input?: string) => {
  const run = spawnSync('git', args, { input, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'ignore'] });
  if (run.status !== 0) throw new Error(`git ${args[0]} failed`);
  return run.stdout;
};

/**
 * One `git cat-file --batch` for every `<commit>:<path>`: `<oid> blob <size>\n<content>\n` each, or
 * `<commit>:<path> missing\n` where the commit has no such path (undefined here). Throws on any other answer.
 */
function readBlobs(specs: readonly string[]): (string | undefined)[] {
  if (specs.length === 0) return [];
  const out = git(['cat-file', '--batch'], specs.map((spec) => `${spec}\n`).join(''));
  let at = 0;
  return specs.map((spec) => {
    const end = out.indexOf(10, at);
    const header = end < 0 ? '' : out.toString('utf8', at, end);
    at = end + 1;
    if (header === `${spec} missing`) return undefined;
    const size = Number(/^[0-9a-f]+ blob (\d+)$/.exec(header)?.[1] ?? Number.NaN);
    if (!Number.isInteger(size)) throw new Error('git cat-file answered no blob');
    const text = out.toString('utf8', at, at + size);
    at += size + 1;
    return text;
  });
}

const commitOf = (base: string) =>
  git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${base}^{commit}`])
    .toString()
    .trim();

/** The folder's coin files at the base commit, read from the repository in the current folder. */
function readBase(commit: string, dir: string): Map<string, string> {
  const paths = git(['ls-tree', '-z', '--name-only', commit, '--', `${dir}/`])
    .toString()
    .split('\0')
    .filter((path) => COIN_FILE.test(path.slice(dir.length + 1)));
  const texts = readBlobs(paths.map((path) => `${commit}:${path}`));
  return new Map(
    paths.map((path, i) => {
      const text = texts[i];
      if (text === undefined) throw new Error('a listed file is missing');
      return [path.slice(dir.length + 1), text] as const;
    }),
  );
}

/**
 * Every version of each `<dir>/<file>` reachable from the base commit, newest first, skipping the commits that
 * delete it: one `git log` and one `git cat-file --batch`. Throws in a shallow repository, whose history ends
 * early, and on a version it cannot read as days.
 */
function readHistory(commit: string, dir: string, files: readonly string[]): Map<string, string[]> {
  if (git(['rev-parse', '--is-shallow-repository']).toString().trim() !== 'false') throw new Error('shallow');
  const paths = files.map((file) => `${dir}/${file}`);
  const log = git([
    'log',
    '--full-history',
    '--no-renames',
    '--format=commit %H',
    '--name-only',
    commit,
    '--',
    ...paths,
  ]);
  const versions: { file: string; spec: string }[] = [];
  let at = '';
  for (const line of log.toString().split('\n')) {
    if (line.startsWith('commit ')) at = line.slice('commit '.length);
    else if (paths.includes(line)) versions.push({ file: line.slice(dir.length + 1), spec: `${at}:${line}` });
  }
  const texts = readBlobs(versions.map(({ spec }) => spec));
  const history = new Map(files.map((file) => [file, [] as string[]]));
  versions.forEach(({ file }, i) => {
    const text = texts[i];
    if (text === undefined) return;
    daysOf(text);
    history.get(file)?.push(text);
  });
  return history;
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

function refuse(line: string): never {
  console.error(`published refused: ${line}`);
  process.exit(1);
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args === undefined) refuse('usage');
  const head = readHead(args.dir);
  let commit = '';
  let base = new Map<string, string>();
  try {
    commit = commitOf(args.base);
    base = readBase(commit, args.dir);
  } catch {
    refuse('the base cannot be read');
  }
  // Only a head that adds a coin file the base lacks reads the history: a re-entry, or a new coin.
  const added = [...head.keys()].filter((name) => COIN_FILE.test(name) && !base.has(name));
  let history = new Map<string, string[]>();
  try {
    if (added.length > 0) history = readHistory(commit, args.dir, added);
  } catch {
    refuse('the history cannot be read');
  }
  let comparison: Comparison;
  try {
    comparison = comparePublished(base, head, history);
  } catch {
    refuse('the base cannot be read');
  }
  const { lines, refused } = publishedLines(comparison);
  for (const line of lines) (refused ? console.error : console.log)(line);
  process.exit(refused ? 1 : 0);
}
