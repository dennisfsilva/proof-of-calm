// The published-days check. The rule, its source and its one exception are described in README.md, The
// published-days check; this file only counts the commits the head adds that change packages/data/prices
// (`folderCommits`; more than one is refused), compares each coin file of that folder at the base commit
// with the head, the working tree, and each date a head coin file adds with every version of that file in the
// folder's git history that `readHistory` reads and that holds the date (a re-entry after an exit). The coin
// files are the list of coins: index.json is not read, since a hand edit can move it to match a cut file, and
// EUR-*.json (the ECB's rates) is out of scope.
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
  /** The dates the head's coin files add that at least one version in the folder's history holds. */
  checked: number;
  /** Per coin file with an added date whose sources or only differ in a version that holds it, by file name. */
  reentries: { file: string; changed: number }[];
};

type Day = { close: unknown; sources: unknown; only: unknown; from: unknown };
const sourcesDiffer = (now: Day, old: Day) =>
  now.sources !== old.sources || now.only !== old.only || now.from !== old.from;

/** A coin file's days by date; throws on a file that is not an object with a list of dated days. */
function daysOf(text: string): Map<string, Day> {
  const parsed: unknown = JSON.parse(text);
  const list = (parsed as { days?: unknown } | null)?.days;
  if (!Array.isArray(list)) throw new Error('no list of days');
  const days = new Map<string, Day>();
  for (const entry of list as unknown[]) {
    const { date, close, sources, only, from } = (entry ?? {}) as Record<string, unknown>;
    if (typeof date !== 'string') throw new Error('a day without a date');
    if (!days.has(date)) days.set(date, { close, sources, only: only ?? null, from: from ?? null });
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

/** Per coin file, the versions of it the folder's history holds (`readHistory`). */
type History = ReadonlyMap<string, readonly string[]>;

/**
 * Compares the prices folder's files at the base with the head, each a map from file name to its text. Each
 * date a head coin file adds (absent from the base's version of that file, or any date of a file the base
 * lacks) is compared with every version of the file in the history that holds it: a re-entry after an exit.
 * The history is a map, or a function called once with the files that add a date, only when one does.
 * Throws when a base coin file or a version cannot be read as days.
 */
export function comparePublished(
  base: ReadonlyMap<string, string>,
  head: ReadonlyMap<string, string>,
  history: History | ((files: readonly string[]) => History) = new Map(),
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
  const adding = new Map<string, [string, Day][]>();
  for (const name of [...head.keys()].filter((file) => COIN_FILE.test(file)).sort()) {
    result.coins += 1;
    const before = baseDays.get(name);
    const added = [...headDaysOf(head.get(name))].filter(([date]) => !before?.has(date));
    result.added += added.length;
    if (added.length > 0) adding.set(name, added);
  }
  const read: History =
    typeof history !== 'function' ? history : adding.size > 0 ? history([...adding.keys()]) : new Map();
  for (const [name, added] of adding) {
    const versions = (read.get(name) ?? []).map(daysOf);
    const reentry = { file: name, changed: 0 };
    for (const [date, now] of added) {
      const olds = versions.flatMap((version) => version.get(date) ?? []);
      if (olds.length === 0) continue;
      result.checked += 1;
      if (olds.some((old) => sourcesDiffer(now, old))) reentry.changed += 1;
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

/** Where git runs: this process's folder and environment unless given (a test's scratch repository). */
type At = { cwd?: string; env?: NodeJS.ProcessEnv };

const git = (args: string[], at: At = {}, input?: string) => {
  const run = spawnSync('git', args, { ...at, input, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'ignore'] });
  if (run.status !== 0) throw new Error(`git ${args[0]} failed`);
  return run.stdout;
};

/**
 * One `git cat-file --batch` for every object name (`<commit>:<path>` or a blob's id): `<oid> blob
 * <size>\n<content>\n` each, or `<name> missing\n` where there is no such object (undefined here). Throws on
 * any other answer.
 */
function readBlobs(specs: readonly string[], at: At = {}): (string | undefined)[] {
  if (specs.length === 0) return [];
  const out = git(['cat-file', '--batch'], at, specs.map((spec) => `${spec}\n`).join(''));
  let offset = 0;
  return specs.map((spec) => {
    const end = out.indexOf(10, offset);
    const header = end < 0 ? '' : out.toString('utf8', offset, end);
    offset = end + 1;
    if (header === `${spec} missing`) return undefined;
    const size = Number(/^[0-9a-f]+ blob (\d+)$/.exec(header)?.[1] ?? Number.NaN);
    if (!Number.isInteger(size)) throw new Error('git cat-file answered no blob');
    const text = out.toString('utf8', offset, offset + size);
    offset += size + 1;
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

/** The script whose oldest adding commit is the check's start (README.md, The published-days check). */
const CHECK = 'tools/data/published.ts';
/** A `git log --raw --no-abbrev` line: the blob before and after a change, its status and its path. */
const RAW = /^:\d+ \d+ ([0-9a-f]+) ([0-9a-f]+) [A-Z]\d*\t(.+)$/;

/**
 * The versions of each `<dir>/<file>` a date the head adds is compared with (README.md, The published-days
 * check): every version at the check's start, the oldest commit reachable from the base that adds
 * tools/data/published.ts, or before it (every version reachable from the base when no commit adds it), and
 * since that start only the version just before each commit that deletes the file. Each distinct blob is read
 * once, in one `git cat-file --batch`. Throws in a shallow repository, whose history ends early, on a version
 * the object store lacks, and on one it cannot read as days.
 */
export function readHistory(commit: string, dir: string, files: readonly string[], at: At = {}): Map<string, string[]> {
  if (git(['rev-parse', '--is-shallow-repository'], at).toString().trim() !== 'false') throw new Error('shallow');
  const start = git(['log', '--diff-filter=A', '--format=%H', commit, '--', CHECK], at).toString().trim();
  const since = start.split('\n').at(-1) ?? '';
  const changes = (...range: string[]) =>
    git(
      [
        'log',
        '-m',
        '--root',
        '--raw',
        '--no-abbrev',
        '--no-renames',
        '--full-history',
        '--format=',
        ...range,
        '--',
      ].concat(files.map((file) => `${dir}/${file}`)),
      at,
    )
      .toString()
      .split('\n')
      .flatMap((line) => {
        const [, before = '', after = '', path = ''] = RAW.exec(line) ?? [];
        return path === '' ? [] : [{ before, after, file: path.slice(dir.length + 1) }];
      });
  const blobs = new Map(files.map((file) => [file, new Set<string>()]));
  const keep = (file: string, oid: string) => {
    if (!/^0+$/.test(oid)) blobs.get(file)?.add(oid);
  };
  for (const { after, file } of changes(since || commit)) keep(file, after);
  if (since) for (const { before, file } of changes('--diff-filter=D', commit, `^${since}`)) keep(file, before);
  const oids = [...new Set([...blobs.values()].flatMap((set) => [...set]))];
  const texts = new Map(readBlobs(oids, at).map((text, i) => [oids[i], text] as const));
  return new Map(
    [...blobs].map(([file, set]) => {
      const versions = [...set].map((oid) => {
        const text = texts.get(oid);
        if (text === undefined) throw new Error('a listed version is missing');
        return text;
      });
      for (const text of versions) daysOf(text);
      return [file, versions] as const;
    }),
  );
}

/**
 * The commits the head adds that change the folder (README.md, The published-days check): those of `<merge
 * base of the base and the head>..<head>` whose tree under `<dir>/` differs from their first parent's, merges
 * included. The head is HEAD, or HEAD's second parent when HEAD is a merge commit whose first parent is the
 * base or descends from it (a pull request's merge ref, or a merge pushed to main). Throws in a shallow
 * repository, whose history ends early.
 */
function folderCommits(commit: string, dir: string, at: At = {}): number {
  if (git(['rev-parse', '--is-shallow-repository'], at).toString().trim() !== 'false') throw new Error('shallow');
  const parentsOf = (range: string[]) =>
    git(['rev-list', '--parents', ...range], at)
      .toString()
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split(' '));
  const [top = '', first, second] = parentsOf(['-n', '1', 'HEAD'])[0] ?? [];
  const onBase =
    first !== undefined &&
    (first === commit ||
      spawnSync('git', ['merge-base', '--is-ancestor', commit, first], { ...at, stdio: 'ignore' }).status === 0);
  const head = second !== undefined && onBase ? second : top;
  const fork = git(['merge-base', commit, head], at).toString().trim();
  const commits = parentsOf([`${fork}..${head}`]);
  // One `git cat-file --batch-check` for each commit's and first parent's `<id>:<dir>`: the folder's tree id,
  // or none (`<spec> missing`) where the commit has no such folder.
  const specs = [...new Set(commits.flatMap((ids) => ids.slice(0, 2)))].map((id) => `${id}:${dir}`);
  const answers = specs.length === 0 ? [] : git(['cat-file', '--batch-check'], at, `${specs.join('\n')}\n`);
  const lines = answers.toString().split('\n');
  const trees = new Map(
    specs.map((spec, i) => {
      const line = lines[i] ?? '';
      const tree = line === `${spec} missing` ? '' : /^([0-9a-f]+) [a-z]+ \d+$/.exec(line)?.[1];
      if (tree === undefined) throw new Error('git cat-file answered no object');
      return [spec, tree] as const;
    }),
  );
  const treeOf = (id: string | undefined) => (id === undefined ? '' : trees.get(`${id}:${dir}`));
  return commits.filter(([id, parent]) => treeOf(id) !== treeOf(parent)).length;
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
  let count = 0;
  try {
    count = folderCommits(commit, args.dir);
  } catch {
    refuse('the history cannot be read');
  }
  if (count > 1) refuse(`${count} commits change the prices folder; a pull request changes it in one commit`);
  // Only a head that adds a date to a coin file reads the history, once, for the files that add one.
  const history = (files: readonly string[]) => {
    try {
      return readHistory(commit, args.dir, files);
    } catch {
      return refuse('the history cannot be read');
    }
  };
  let comparison: Comparison;
  try {
    comparison = comparePublished(base, head, history);
  } catch {
    refuse('the base cannot be read');
  }
  const { lines, refused } = publishedLines(comparison);
  const counted = count === 1 ? '1 commit changes' : `${count} commits change`;
  if (!refused) console.log(`published: ${counted} the prices folder`);
  for (const line of lines) (refused ? console.error : console.log)(line);
  process.exit(refused ? 1 : 0);
}
