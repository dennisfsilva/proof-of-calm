// The published-days check (README.md, The published-days check, owns the rule and its exception). The
// comparison on file maps, the script on a scratch repository, and ci.yml's step that runs it, run with bash
// as the runner runs it. The git and bash cases take under 1 s each here; 15 s leaves room for a slower runner.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGitDecoy } from '../git-decoy.ts';
import { GIT_FREE_ENV } from '../git-env.ts';
import { comparePublished, publishedLines, readHistory } from './published.ts';

useGitDecoy();
const SCRIPT = fileURLToPath(new URL('./published.ts', import.meta.url));

type Day = { date: string; close: string; sources: 1 | 2 | 3; only?: string; from?: string };
const day = (date: string, close: string, only?: string): Day =>
  only === undefined ? { date, close, sources: 2 } : { date, close, sources: 1, only };
const coin = (name: string, days: Day[]) =>
  `{\n  "coin": "${name}",\n  "currency": "EUR",\n  "days": [\n${days.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n')}\n  ]\n}\n`;
const index = (entries: Record<string, Day[]>) =>
  `${JSON.stringify({
    currency: 'EUR',
    coins: Object.entries(entries).map(([name, days]) => ({
      coin: name,
      first: days[0]?.date,
      last: days.at(-1)?.date,
    })),
  })}\n`;
/** A folder's files: one coin file per coin, the index of them, and an ECB rates file. */
const folder = (entries: Record<string, Day[]>) =>
  new Map([
    ...Object.entries(entries).map(([name, days]) => [`${name}-EUR.json`, coin(name, days)] as const),
    ['index.json', index(entries)],
    ['EUR-USD.json', '{"base":"EUR","currency":"USD","days":[{"date":"2024-01-01","rate":"1.1"}]}\n'],
  ]);

const BTC: [Day, Day, Day] = [
  day('2024-01-01', '40000', 'kraken'),
  day('2024-01-02', '41000'),
  day('2024-01-03', '42000'),
];
const ETH: [Day, Day] = [day('2024-01-02', '2000'), day('2024-01-03', '2100', 'kraken')];
const BASE = folder({ BTC, ETH });
const verdict = (head: Map<string, string>, base = BASE, history = new Map<string, string[]>()) =>
  publishedLines(comparePublished(base, head, history));

describe('comparePublished', () => {
  it('passes unchanged and added days, a new coin among them, and leaves the ECB rates out', () => {
    const head = folder({ BTC: [...BTC, day('2024-01-04', '43000')], ETH, SOL: [day('2024-01-04', '90')] });
    head.delete('EUR-USD.json');
    expect(comparePublished(BASE, head)).toMatchObject({ coins: 3, kept: 5, revised: 0, added: 2, losses: [] });
    expect(verdict(head)).toEqual({ lines: ['published: 3 coins, 5 days kept, 0 revised, 2 added'], refused: false });
  });

  it('passes a revised close with the same sources and counts it', () => {
    const head = folder({ BTC: [BTC[0], day('2024-01-02', '41001'), BTC[2]], ETH });
    expect(verdict(head)).toEqual({ lines: ['published: 2 coins, 4 days kept, 1 revised, 0 added'], refused: false });
  });

  it('refuses a removed day, sources from two to one and a changed only, one line per file and kind', () => {
    const head = folder({
      BTC: [BTC[0], day('2024-01-02', '41000', 'kraken')],
      ETH: [ETH[0], day('2024-01-03', '2100', 'bitstamp')],
    });
    expect(comparePublished(BASE, head).losses).toEqual([
      { file: 'BTC-EUR.json', lost: 1, changed: 1 },
      { file: 'ETH-EUR.json', lost: 0, changed: 1 },
    ]);
    expect(verdict(head)).toEqual({
      lines: [
        'published refused: BTC-EUR.json loses 1 published days',
        'published refused: BTC-EUR.json changes the sources of 1 published days',
        'published refused: ETH-EUR.json changes the sources of 1 published days',
      ],
      refused: true,
    });
  });

  it('refuses a coin file cut to its later days with index.json moved to match', () => {
    const head = folder({ BTC: BTC.slice(2), ETH });
    expect(verdict(head).lines).toEqual(['published refused: BTC-EUR.json loses 2 published days']);
  });

  it('refuses a coin dropped from index.json with its file deleted, and index.json deleted with a coin file', () => {
    expect(verdict(folder({ BTC })).lines).toEqual(['published refused: ETH-EUR.json loses 2 published days']);
    const head = folder({ ETH });
    head.delete('index.json');
    expect(verdict(head).lines).toEqual(['published refused: BTC-EUR.json loses 3 published days']);
  });

  it('refuses every day of a coin file the head cannot parse', () => {
    const head = folder({ BTC, ETH });
    head.set('ETH-EUR.json', '{"days": [');
    expect(verdict(head).lines).toEqual(['published refused: ETH-EUR.json loses 2 published days']);
  });

  it('passes a folder emptied at the head and a base without the folder', () => {
    expect(verdict(new Map())).toEqual({ lines: ['published: the folder is empty at the head'], refused: false });
    expect(verdict(folder({ BTC }), new Map())).toEqual({
      lines: ['published: no published day at the base'],
      refused: false,
    });
  });

  it('refuses a head that keeps only the index and the rates: empty means no file at all', () => {
    const head = folder({});
    expect(verdict(head).lines).toEqual([
      'published refused: BTC-EUR.json loses 3 published days',
      'published refused: ETH-EUR.json loses 2 published days',
    ]);
  });

  it('throws on a base coin file it cannot parse', () => {
    expect(() => comparePublished(new Map([['BTC-EUR.json', 'not json']]), BASE)).toThrow();
  });
});

/** A re-entered coin's history: its versions, newest first. */
const history = (entries: Record<string, Day[][]>) =>
  new Map(
    Object.entries(entries).map(([name, versions]) => [`${name}-EUR.json`, versions.map((days) => coin(name, days))]),
  );
const NONE = new Map<string, string>();
const REFUSED_BTC = "published refused: BTC-EUR.json re-enters 1 dates with other sources than the folder's history";
const ONE_COMMIT = (count: number) =>
  `published refused: ${count} commits change the prices folder; a pull request changes it in one commit`;
const ONE_CHANGES = 'published: 1 commit changes the prices folder';
const NO_CHANGES = 'published: 0 commits change the prices folder';

describe('comparePublished on a re-entry', () => {
  it('refuses a re-entered date whose sources or only differ from the history', () => {
    const was = history({ BTC: [BTC] });
    expect(comparePublished(NONE, folder({ BTC: [day('2024-01-01', '40000'), ...BTC.slice(1)] }), was)).toMatchObject({
      checked: 3,
      reentries: [{ file: 'BTC-EUR.json', changed: 1 }],
    });
    expect(verdict(folder({ BTC: [day('2024-01-01', '40000'), ...BTC.slice(1)] }), NONE, was)).toEqual({
      lines: [REFUSED_BTC],
      refused: true,
    });
    expect(verdict(folder({ BTC: [day('2024-01-01', '40000', 'bitstamp'), ...BTC.slice(1)] }), NONE, was)).toEqual({
      lines: [REFUSED_BTC],
      refused: true,
    });
  });

  it('refuses a re-entered date whose from differs', () => {
    const converted = { ...BTC[0], from: 'USD' };
    for (const [was, now] of [
      [converted, BTC[0]],
      [BTC[0], converted],
    ] as const) {
      const head = folder({ BTC: [now, ...BTC.slice(1)] });
      expect(verdict(head, NONE, history({ BTC: [[was, ...BTC.slice(1)]] }))).toEqual({
        lines: [REFUSED_BTC],
        refused: true,
      });
      // A published day whose from changes changes its sources.
      expect(comparePublished(folder({ BTC: [was, ...BTC.slice(1)] }), head).losses).toEqual([
        { file: 'BTC-EUR.json', lost: 0, changed: 1 },
      ]);
    }
    const same = folder({ BTC: [converted, ...BTC.slice(1)] });
    expect(verdict(same, NONE, history({ BTC: [[converted, ...BTC.slice(1)]] })).refused).toBe(false);
  });

  it('passes a re-entry with the old values, counted as checked, and a date the history lacks as added', () => {
    const head = folder({ BTC: [...BTC, day('2024-01-04', '43000')], SOL: [day('2024-01-04', '90')] });
    const was = history({ BTC: [BTC], SOL: [] });
    expect(comparePublished(NONE, head, was)).toMatchObject({ checked: 3, added: 5, reentries: [] });
    expect(verdict(head, NONE, was)).toEqual({
      lines: ['published: no published day at the base, 3 dates checked against the history'],
      refused: false,
    });
    expect(verdict(folder({ SOL: [day('2024-01-04', '90')] }), NONE, was).lines).toEqual([
      'published: no published day at the base',
    ]);
  });

  it('skips a newer version without the date and compares the older one that holds it', () => {
    const was = history({ BTC: [BTC.slice(1), BTC] });
    expect(verdict(folder({ BTC: [day('2024-01-01', '40000')] }), NONE, was).lines).toEqual([REFUSED_BTC]);
    expect(verdict(folder({ BTC: [BTC[0]] }), NONE, was).lines).toEqual([
      'published: no published day at the base, 1 dates checked against the history',
    ]);
  });

  // Two versions that disagree already let Bitstamp's close be derived (2M - K): either re-entry is refused.
  it('compares with every version that holds the date, counting each date once', () => {
    const was = history({ BTC: [[day('2024-01-01', '40000')], [BTC[0]]] });
    expect(verdict(folder({ BTC: [day('2024-01-01', '40000')] }), NONE, was).lines).toEqual([REFUSED_BTC]);
    expect(verdict(folder({ BTC: [BTC[0]] }), NONE, was).lines).toEqual([REFUSED_BTC]);
    const twice = history({ BTC: [[day('2024-01-01', '40000', 'kraken')], [day('2024-01-01', '40000', 'bitstamp')]] });
    expect(comparePublished(NONE, folder({ BTC: [day('2024-01-01', '40000')] }), twice).reentries).toEqual([
      { file: 'BTC-EUR.json', changed: 1 },
    ]);
    expect(comparePublished(NONE, folder({ BTC }), history({ BTC: [BTC, BTC] })).checked).toBe(3);
  });

  it('refuses a coin re-entered beside published days, and counts it when it matches', () => {
    const base = folder({ ETH });
    const was = history({ BTC: [BTC] });
    expect(verdict(folder({ BTC: [day('2024-01-01', '40000'), ...BTC.slice(1)], ETH }), base, was).lines).toEqual([
      REFUSED_BTC,
    ]);
    expect(verdict(folder({ BTC, ETH }), base, was).lines).toEqual([
      'published: 2 coins, 2 days kept, 0 revised, 3 added, 3 checked against the history',
    ]);
  });

  it('still passes a folder emptied at the head', () => {
    const was = history({ BTC: [BTC] });
    expect(verdict(new Map(), BASE, was)).toEqual({
      lines: ['published: the folder is empty at the head'],
      refused: false,
    });
  });
});

// A re-entry spread over two pull requests: the base already holds the coin file again, with fewer dates.
describe("comparePublished on a date the base's file lacks", () => {
  it('refuses a date re-added before or after the base file’s days with other sources than the history', () => {
    const was = history({ BTC: [BTC] });
    const later = folder({ BTC: BTC.slice(1) });
    expect(verdict(folder({ BTC: [day('2024-01-01', '40000'), ...BTC.slice(1)] }), later, was)).toEqual({
      lines: [REFUSED_BTC],
      refused: true,
    });
    const earlier = folder({ BTC: BTC.slice(0, 2) });
    expect(
      verdict(folder({ BTC: [...BTC.slice(0, 2), day('2024-01-03', '42000', 'kraken')] }), earlier, was).lines,
    ).toEqual([REFUSED_BTC]);
    expect(verdict(folder({ BTC }), later, was).lines).toEqual([
      'published: 1 coins, 2 days kept, 0 revised, 1 added, 1 checked against the history',
    ]);
  });

  it('reads the history once, for the files with added dates, and passes a date no version holds', () => {
    const read = vi.fn((_files: readonly string[]) => history({ BTC: [BTC] }));
    const head = folder({ BTC: [...BTC, day('2024-01-04', '43000')], ETH });
    expect(comparePublished(BASE, head, read)).toMatchObject({ added: 1, checked: 0, reentries: [] });
    expect(publishedLines(comparePublished(BASE, BASE, read)).refused).toBe(false);
    expect(read.mock.calls).toEqual([[['BTC-EUR.json']]]);
  });
});

// A scratch repository with no system or user configuration, as the runner has none of this machine's.
let scratch: string;
let env: NodeJS.ProcessEnv;
const gitEnv = (dir: string) => {
  writeFileSync(join(dir, 'gitconfig'), '');
  return { ...GIT_FREE_ENV, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'gitconfig') };
};
beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), 'published-'));
  env = gitEnv(scratch);
});
afterEach(() => rmSync(scratch, { recursive: true, force: true }));

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
const put = (repo: string, path: string, text: string) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const PRICES = 'packages/data/prices';
/** A repository whose one commit holds BASE in the prices folder; returns its folder and the commit. */
const repository = () => {
  const repo = join(scratch, 'repo');
  git(scratch, 'init', '--quiet', '--initial-branch=main', repo);
  for (const [name, text] of BASE) put(repo, `${PRICES}/${name}`, text);
  git(repo, 'add', '--all');
  git(repo, 'commit', '--quiet', '--message', 'base');
  return { repo, base: git(repo, 'rev-parse', 'HEAD') };
};
const run = (repo: string, ...args: string[]) => {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { status: result.status, out: `${result.stdout}${result.stderr}`.trim().split('\n') };
};

describe('published.ts', { timeout: 15_000 }, () => {
  it('compares a base commit with the working tree: refused, then passing', () => {
    const { repo, base } = repository();
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', BTC.slice(1)));
    expect(run(repo, '--base', base)).toEqual({
      status: 1,
      out: ['published refused: BTC-EUR.json loses 1 published days'],
    });
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', [...BTC, day('2024-01-04', '43000')]));
    expect(run(repo, '--base', base, '--dir', PRICES)).toEqual({
      status: 0,
      out: [NO_CHANGES, 'published: 2 coins, 5 days kept, 0 revised, 1 added'],
    });
  });

  it('refuses a coin file that is a folder at the head, reading none of it', () => {
    const { repo, base } = repository();
    rmSync(join(repo, PRICES, 'ETH-EUR.json'));
    mkdirSync(join(repo, PRICES, 'ETH-EUR.json'));
    expect(run(repo, '--base', base)).toEqual({
      status: 1,
      out: ['published refused: ETH-EUR.json loses 2 published days'],
    });
  });

  it('refuses a base it cannot read and arguments it does not take', () => {
    const { repo } = repository();
    expect(run(repo, '--base', 'no-such-commit')).toEqual({
      status: 1,
      out: ['published refused: the base cannot be read'],
    });
    for (const args of [[], ['--base'], ['--base', '--dir'], ['--base', 'HEAD', '--other']]) {
      expect(run(repo, ...args)).toEqual({ status: 1, out: ['published refused: usage'] });
    }
  });
});

// One repository for the describe: the folder committed, then committed emptied; each case re-adds it in the
// working tree. The emptying commit is in the file's log with the all-zero id, which every case skips as no version.
describe('published.ts on a re-entry', { timeout: 15_000 }, () => {
  let home: string;
  let repo: string;
  let emptied: string;
  beforeAll(() => {
    home = mkdtempSync(join(tmpdir(), 'published-reentry-'));
    env = gitEnv(home);
    repo = join(home, 'repo');
    git(home, 'init', '--quiet', '--initial-branch=main', repo);
    for (const [name, text] of BASE) put(repo, `${PRICES}/${name}`, text);
    git(repo, 'add', '--all');
    git(repo, 'commit', '--quiet', '--message', 'published');
    git(repo, 'rm', '--quiet', '-r', PRICES);
    git(repo, 'commit', '--quiet', '--message', 'emptied');
    emptied = git(repo, 'rev-parse', 'HEAD');
  });
  afterAll(() => rmSync(home, { recursive: true, force: true }));
  beforeEach(() => rmSync(join(repo, PRICES), { recursive: true, force: true }));

  it('refuses a coin re-added with other sources than the history', () => {
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', [day('2024-01-01', '40000'), ...BTC.slice(1)]));
    expect(run(repo, '--base', emptied)).toEqual({ status: 1, out: [REFUSED_BTC] });
  });

  it('passes a coin re-added with its old values', () => {
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', [...BTC, day('2024-01-04', '43000')]));
    expect(run(repo, '--base', emptied)).toEqual({
      status: 0,
      out: [NO_CHANGES, 'published: no published day at the base, 3 dates checked against the history'],
    });
  });

  it('refuses a re-entry in a shallow clone, whose history it cannot read', () => {
    const clone = join(home, 'clone');
    git(home, 'clone', '--quiet', '--depth', '1', pathToFileURL(repo).href, clone);
    put(clone, `${PRICES}/BTC-EUR.json`, coin('BTC', BTC));
    expect(run(clone, '--base', 'HEAD')).toEqual({ status: 1, out: ['published refused: the history cannot be read'] });
  });
});

describe('published.ts on a missing version', { timeout: 15_000 }, () => {
  it('refuses a version that git log lists and the object store lacks', () => {
    const { repo } = repository();
    const blob = git(repo, 'rev-parse', `HEAD:${PRICES}/BTC-EUR.json`);
    git(repo, 'rm', '--quiet', '-r', PRICES);
    git(repo, 'commit', '--quiet', '--message', 'emptied');
    rmSync(join(repo, '.git', 'objects', blob.slice(0, 2), blob.slice(2)));
    expect(spawnSync('git', ['cat-file', '-e', blob], { cwd: repo, env }).status).not.toBe(0);
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', BTC));
    expect(run(repo, '--base', 'HEAD')).toEqual({ status: 1, out: ['published refused: the history cannot be read'] });
  });
});

/** A commit of a linear history: the path it drops first (a folder drops all below it), then the files it puts. */
type Step = { drop?: string; put?: Record<string, string> };
/** A repository on main written by one `git fast-import`, each step a commit; returns its folder. */
const imported = (steps: Step[]) => {
  const repo = join(scratch, 'repo');
  git(scratch, 'init', '--quiet', '--initial-branch=main', repo);
  const data = (text: string) => `data ${Buffer.byteLength(text)}\n${text}\n`;
  const stream = steps.map(({ drop, put: files = {} }, i) =>
    [
      `commit refs/heads/main\nmark :${i + 1}\ncommitter test <test@example.invalid> ${1_700_000_000 + i} +0000\n`,
      data(`step ${i}`),
      i > 0 ? `from :${i}\n` : '',
      drop === undefined ? '' : `D ${drop}\n`,
      ...Object.entries(files).map(([path, text]) => `M 100644 inline ${path}\n${data(text)}`),
    ].join(''),
  );
  execFileSync('git', ['fast-import', '--quiet'], { cwd: repo, env, input: stream.join('') });
  return repo;
};
/** The commit that adds the script: the published-days check's start, before which the history is read whole. */
const GUARD: Step = { put: { 'tools/data/published.ts': 'the check\n' } };
const coinFile = (days: Day[]) => ({ put: { [`${PRICES}/BTC-EUR.json`]: coin('BTC', days) } });
const EXIT: Step = { drop: PRICES };
const PUBLISHED: Step = { put: Object.fromEntries([...BASE].map(([name, text]) => [`${PRICES}/${name}`, text])) };
const dated = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    day(new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10), `${40000 + i}`, i === 0 ? 'kraken' : undefined),
  );
const versionsOf = (repo: string) =>
  readHistory('HEAD', PRICES, ['BTC-EUR.json'], { cwd: repo, env }).get('BTC-EUR.json') ?? [];

describe('published.ts across pull requests', { timeout: 15_000 }, () => {
  it('refuses a re-entry whose first part the base already holds, with and without the check’s start', () => {
    for (const start of [[GUARD], []]) {
      const repo = imported([...start, PUBLISHED, EXIT, coinFile(BTC.slice(1))]);
      put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', [day('2024-01-01', '40000'), ...BTC.slice(1)]));
      expect(run(repo, '--base', 'HEAD')).toEqual({ status: 1, out: [REFUSED_BTC] });
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('refuses a date after the base file’s last day that an earlier era held with other sources', () => {
    const repo = imported([GUARD, coinFile(BTC), EXIT, coinFile(BTC.slice(0, 2))]);
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', [...BTC.slice(0, 2), day('2024-01-03', '42000', 'kraken')]));
    expect(run(repo, '--base', 'HEAD')).toEqual({ status: 1, out: [REFUSED_BTC] });
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', BTC));
    expect(run(repo, '--base', 'HEAD')).toEqual({
      status: 0,
      out: [NO_CHANGES, 'published: 1 coins, 2 days kept, 0 revised, 1 added, 1 checked against the history'],
    });
  });

  it('reads the versions up to the check’s start and the one before each exit, however many commits between', () => {
    for (const count of [40, 80]) {
      const days = dated(count + 1);
      const between = Array.from({ length: count }, (_, i) => coinFile(days.slice(0, i + 2)));
      const repo = imported([coinFile(days.slice(0, 1)), GUARD, ...between, EXIT]);
      expect([...versionsOf(repo)].sort()).toEqual([coin('BTC', days), coin('BTC', days.slice(0, 1))].sort());
      rmSync(repo, { recursive: true, force: true });
    }
  });

  // The working tree after git fast-import holds no folder: the exit's head.
  it('refuses an exit in two commits, a source change and then the emptying, and passes it in one', () => {
    const changed = coinFile([day('2024-01-01', '40000'), ...BTC.slice(1)]);
    const twice = imported([GUARD, PUBLISHED, changed, EXIT]);
    expect(run(twice, '--base', 'HEAD~2')).toEqual({ status: 1, out: [ONE_COMMIT(2)] });
    rmSync(twice, { recursive: true, force: true });
    const once = imported([GUARD, PUBLISHED, EXIT]);
    expect(run(once, '--base', 'HEAD~1')).toEqual({
      status: 0,
      out: [ONE_CHANGES, 'published: the folder is empty at the head'],
    });
    put(once, `${PRICES}/BTC-EUR.json`, coin('BTC', [day('2024-01-01', '40000'), ...BTC.slice(1)]));
    expect(run(once, '--base', 'HEAD')).toEqual({ status: 1, out: [REFUSED_BTC] });
  });

  it('passes an ordinary new day as added, which no version holds', () => {
    const repo = imported([GUARD, PUBLISHED]);
    for (const [name, text] of BASE) put(repo, `${PRICES}/${name}`, text);
    put(repo, `${PRICES}/BTC-EUR.json`, coin('BTC', [...BTC, day('2024-01-04', '43000')]));
    expect(versionsOf(repo)).toEqual([]);
    expect(run(repo, '--base', 'HEAD')).toEqual({
      status: 0,
      out: [NO_CHANGES, 'published: 2 coins, 5 days kept, 0 revised, 1 added'],
    });
  });
});

const commitAll = (repo: string, message: string) => {
  git(repo, 'add', '--all');
  git(repo, 'commit', '--quiet', '--message', message);
  return git(repo, 'rev-parse', 'HEAD');
};
const ADD_BTC = { [`${PRICES}/BTC-EUR.json`]: coin('BTC', [...BTC, day('2024-01-04', '43000')]) };
const ADD_SOL = { [`${PRICES}/SOL-EUR.json`]: coin('SOL', [day('2024-01-04', '90')]) };
const NOTE = { 'notes.txt': 'not data\n' };
/** The fork holds BASE; main then adds a day to ETH; branch `pr` starts at the fork, one commit per step. */
const pullRequest = (steps: Record<string, string>[]) => {
  const { repo, base: fork } = repository();
  put(repo, `${PRICES}/ETH-EUR.json`, coin('ETH', [...ETH, day('2024-01-04', '2200')]));
  const main = commitAll(repo, 'main adds a day');
  git(repo, 'switch', '--quiet', '--create', 'pr', fork);
  steps.forEach((files, i) => {
    for (const [path, text] of Object.entries(files)) put(repo, path, text);
    commitAll(repo, `step ${i}`);
  });
  return { repo, fork, main };
};
/** actions/checkout on pull_request: the merge ref, a merge commit of the base and the pull request's head. */
const mergeRef = (repo: string, main: string) => {
  git(repo, 'switch', '--quiet', '--detach', main);
  git(repo, 'merge', '--quiet', '--no-ff', '--message', 'merge ref', 'pr');
};
/** A push to main after a rebase merge: the pull request's commits on top of the push's before. */
const rebased = (repo: string, main: string, fork: string) => {
  git(repo, 'switch', '--quiet', '--detach', main);
  git(repo, 'cherry-pick', `${fork}..pr`);
};
const PASSED = [ONE_CHANGES, 'published: 2 coins, 6 days kept, 0 revised, 1 added'];

describe('published.ts on the commits a pull request adds', { timeout: 15_000 }, () => {
  it('refuses two commits that change the folder on the merge ref and passes one beside a commit outside it', () => {
    const two = pullRequest([ADD_BTC, ADD_SOL]);
    mergeRef(two.repo, two.main);
    expect(run(two.repo, '--base', two.main)).toEqual({ status: 1, out: [ONE_COMMIT(2)] });
    rmSync(two.repo, { recursive: true, force: true });
    const one = pullRequest([ADD_BTC, NOTE]);
    mergeRef(one.repo, one.main);
    expect(run(one.repo, '--base', one.main)).toEqual({ status: 0, out: PASSED });
    // A base older than the merge ref's first parent: main moved after the event.
    expect(run(one.repo, '--base', one.fork)).toEqual({
      status: 0,
      out: [ONE_CHANGES, 'published: 2 coins, 5 days kept, 0 revised, 2 added'],
    });
  });

  it('refuses two commits that change the folder on a push to main and passes one', () => {
    const two = pullRequest([ADD_BTC, ADD_SOL]);
    rebased(two.repo, two.main, two.fork);
    expect(run(two.repo, '--base', two.main)).toEqual({ status: 1, out: [ONE_COMMIT(2)] });
    rmSync(two.repo, { recursive: true, force: true });
    const one = pullRequest([ADD_BTC, NOTE]);
    rebased(one.repo, one.main, one.fork);
    expect(run(one.repo, '--base', one.main)).toEqual({ status: 0, out: PASSED });
  });

  it('counts a merge of main into the pull request that changes the folder', () => {
    const { repo, main } = pullRequest([ADD_BTC]);
    git(repo, 'merge', '--quiet', '--no-ff', '--message', 'update branch', main);
    mergeRef(repo, main);
    expect(run(repo, '--base', main)).toEqual({ status: 1, out: [ONE_COMMIT(2)] });
  });
});

// ci.yml's step, from its `- name:` line to the next step of the verify job.
const ci = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const verifyJob = /^ {2}verify:\n([\s\S]*?)(?=^ {2}\S)/m.exec(ci)?.[1] ?? '';
const STEP = 'Published days keep their sources';
const stepText = new RegExp(String.raw`- name: ${STEP}\n((?: {8}.*\n)+)`).exec(verifyJob)?.[1] ?? '';
const runText = (/ {8}run: \|\n((?: {10}.*\n)+)/.exec(stepText)?.[1] ?? '').replaceAll(/^ {10}/gm, '');

describe("ci.yml's step", { timeout: 15_000 }, () => {
  it('runs in verify on both events, after the content guard and before pnpm', () => {
    expect(stepText).not.toBe('');
    expect(stepText).not.toMatch(/^ {8}if:/m);
    const at = (text: string) => verifyJob.indexOf(text);
    expect(at('- name: Content data only on agent PRs')).toBeLessThan(at(`- name: ${STEP}`));
    expect(at(`- name: ${STEP}`)).toBeLessThan(at('uses: pnpm/action-setup'));
    expect(verifyJob).toMatch(/fetch-depth: 0\n/);
  });

  it('takes the base SHA through env and runs the base’s copy of the script', () => {
    expect(stepText).toContain(
      `        env:\n          BASE_SHA: $\{{ github.event_name == 'pull_request' && github.event.pull_request.base.sha || github.event.before }}\n`,
    );
    expect(runText).not.toContain(`$\{{`);
    expect(runText).toContain('git cat-file blob "$BASE_SHA:$script" > "$check"');
    expect(runText).toContain('check="$RUNNER_TEMP/published.mts"');
  });

  // GitHub's bash for a run step; Git for Windows carries the bash of a Windows machine.
  const bash =
    process.platform === 'win32'
      ? join(
          dirname(
            dirname(dirname(execFileSync('git', ['--exec-path'], { env: GIT_FREE_ENV, encoding: 'utf8' }).trim())),
          ),
          'bin',
          'bash.exe',
        )
      : 'bash';
  const runStep = (repo: string, base: string) => {
    const temp = join(scratch, 'runner-temp');
    mkdirSync(temp, { recursive: true });
    const result = spawnSync(bash, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', runText], {
      cwd: repo,
      encoding: 'utf8',
      env: { ...env, BASE_SHA: base, RUNNER_TEMP: temp.replaceAll('\\', '/') },
    });
    return { status: result.status, out: `${result.stdout}${result.stderr}`.trim().split('\n') };
  };

  it('passes with one line when the push’s before is all zeros', () => {
    const { repo } = repository();
    expect(runStep(repo, '0'.repeat(40))).toEqual({ status: 0, out: [expect.stringContaining('all zeros')] });
  });

  it('runs the branch’s copy on a base without the script, and the base’s copy once the base has one', () => {
    const { repo, base } = repository();
    put(repo, `${PRICES}/ETH-EUR.json`, coin('ETH', ETH.slice(1)));
    put(repo, 'tools/data/published.ts', readFileSync(SCRIPT, 'utf8'));
    expect(runStep(repo, base)).toEqual({
      status: 1,
      out: [
        expect.stringContaining("the branch's own copy runs"),
        'published refused: ETH-EUR.json loses 1 published days',
      ],
    });
    // A base whose copy passes everything: its line proves which copy ran.
    git(repo, 'checkout', '--quiet', '--', PRICES);
    put(repo, 'tools/data/published.ts', 'console.log("the base copy"); process.exit(0);\n');
    git(repo, 'add', '--all');
    git(repo, 'commit', '--quiet', '--message', 'the base copy');
    put(repo, 'tools/data/published.ts', 'process.exit(1);\n');
    expect(runStep(repo, git(repo, 'rev-parse', 'HEAD'))).toEqual({ status: 0, out: ['the base copy'] });
  });
});
