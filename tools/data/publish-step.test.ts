// The publish job's steps (closes-store.yml, daily.md, The data pull request; ADR-0059) run as the runner runs
// them, with Git's bash and git in a scratch folder: a bare repository stands for this repository on GitHub, the
// job's checkout is made the way actions/checkout makes it (depth 1, detached at the commit the refresh read),
// `prices` stands for the downloaded artefact, and a stub `gh` on PATH logs its argv and answers per case.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkSubject } from '../commits/check.ts';
import { GIT_FREE_ENV } from '../git-env.ts';

const template = readFileSync(new URL('./closes-store.yml', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
/** The `run: |` script of the step named `name`, without the YAML indent. */
const runOf = (name: string) => {
  const body = new RegExp(String.raw`- name: ${name}\n(?: {8}.*\n)*? {8}run: \|\n((?: {10}.*\n?)+)`).exec(
    template,
  )?.[1];
  if (body === undefined) throw new Error(`closes-store.yml has no step "${name}"`);
  return body.replaceAll(/^ {10}/gm, '');
};
const PROPOSE = runOf('Propose the data pull request');
const STRAYS = runOf('Refuse an entry outside the published names');

// GitHub's bash for a run step; Git for Windows carries the bash of a Windows machine.
const bash =
  process.platform === 'win32'
    ? join(
        dirname(dirname(dirname(execFileSync('git', ['--exec-path'], { env: GIT_FREE_ENV, encoding: 'utf8' }).trim()))),
        'bin',
        'bash.exe',
      )
    : 'bash';

const TOKEN = 'github_pat_TESTONLY0123456789';
const AUTHOR = 'dennisfsilva <72114542+dennisfsilva@users.noreply.github.com>';
const DATASET = 'dataset: 2 coins, 3 days, 1 two-source, 1 kraken only, 0 revised, 0 sources kept';
const ECB = 'ecb: 3 currencies, 20 days, 2026-11-01..2026-12-02';
const SENTENCE = "The files' terms are in packages/data/DATA-LICENSE.md.";
// The commit's subject and the pull request's title for newDay's artefact; its dates are always 10 characters.
const SUBJECT = "chore(data): update the reference closes through 2026-12-03 and the ECB's rates through 2026-12-02";
const FENCE = '```';
// The stub: every call's argv into argv.log, and into calls.log after the remote's data/closes at that moment.
const GH = [
  '#!/bin/bash',
  'printf \'%s\\n\' "$*" >> "$STUB/argv.log"',
  'here=$(git --git-dir="$STUB/app.git" rev-parse -q --verify refs/heads/data/closes || echo none)',
  'printf \'%s %s\\n\' "$here" "$*" >> "$STUB/calls.log"',
  'for last; do :; done',
  'case "$1 $2" in',
  '  "pr list") cat "$STUB/prs.tsv" ;;',
  '  "pr view") cat "$STUB/armed" ;;',
  '  "pr create") cp "$last" "$STUB/body.md"; echo "https://github.com/dennisfsilva/proof-of-calm/pull/41" ;;',
  '  "pr edit") ;;',
  '  "pr merge")',
  '    case " $* " in',
  '      *" --disable-auto "*)',
  '        if [ -f "$STUB/race" ]; then git --git-dir="$STUB/app.git" update-ref refs/heads/data/closes "$(cat "$STUB/race")"; fi',
  '        if [ -f "$STUB/stays-armed" ]; then echo "GraphQL: could not disable" >&2; exit 1; fi',
  '        echo false > "$STUB/armed" ;;',
  '      *" --auto "*) if [ -f "$STUB/auto-refused" ]; then echo "GraphQL: Auto merge is not allowed" >&2; exit 1; fi ;;',
  '      *) exit 3 ;;',
  '    esac ;;',
  '  *) exit 3 ;;',
  'esac\n',
].join('\n');

let scratch: string;
let stub: string;
let env: NodeJS.ProcessEnv;
beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), 'closes-publish-'));
  stub = scratch.replaceAll('\\', '/');
  writeFileSync(join(scratch, 'gitconfig'), '');
  env = { ...GIT_FREE_ENV, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(scratch, 'gitconfig') };
  mkdirSync(join(scratch, 'bin'));
  writeFileSync(join(scratch, 'bin', 'gh'), GH, { mode: 0o755 });
  writeFileSync(join(scratch, 'prs.tsv'), '');
  writeFileSync(join(scratch, 'armed'), 'false\n');
});
afterEach(() => rmSync(scratch, { recursive: true, force: true }));

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
const put = (dir: string, path: string, text: string) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};
const index = (last: string) =>
  `{"currency":"EUR","coins":[\n  {"coin":"BTC","first":"2026-11-01","last":"${last}"}\n]}\n`;
const FOLDER = 'packages/data/prices';

/** This repository on GitHub with main's folder, the job's checkout of main and the artefact, unchanged. */
function repositories() {
  const bare = join(scratch, 'app.git');
  git(scratch, 'init', '--quiet', '--bare', '--initial-branch=main', bare);
  const url = pathToFileURL(bare).href;
  const seed = join(scratch, 'seed');
  git(scratch, 'init', '--quiet', '--initial-branch=main', seed);
  put(seed, `${FOLDER}/BTC-EUR.json`, '{"closes":1}\n');
  put(seed, `${FOLDER}/EUR-USD.json`, '{"rates":1}\n');
  put(seed, `${FOLDER}/index.json`, index('2026-12-02'));
  git(seed, 'add', '--all');
  git(seed, 'commit', '--quiet', '--message', 'seed');
  git(seed, 'push', '--quiet', url, 'main');
  const ws = join(scratch, 'ws');
  const app = join(ws, 'app');
  git(scratch, 'init', '--quiet', app);
  git(app, 'remote', 'add', 'origin', url);
  git(app, 'fetch', '--quiet', '--no-tags', '--depth=1', 'origin', '+refs/heads/main:refs/remotes/origin/main');
  git(app, 'checkout', '--quiet', '--detach', 'refs/remotes/origin/main');
  cpSync(join(seed, FOLDER), join(ws, 'prices'), { recursive: true });
  return { bare, url, seed, ws, sha: git(app, 'rev-parse', 'HEAD') };
}

/** The artefact with a new day: BTC's file and the index changed, and a new coin's file. */
function newDay(ws: string) {
  put(ws, 'prices/BTC-EUR.json', '{"closes":2}\n');
  put(ws, 'prices/ETH-EUR.json', '{"closes":3}\n');
  put(ws, 'prices/index.json', index('2026-12-03'));
}

/** Pushes main plus `files` to data/closes from the seed clone; returns that commit. */
function branch(seed: string, url: string, files: Record<string, string>) {
  git(seed, 'checkout', '--quiet', '-B', 'side', 'main');
  for (const [path, text] of Object.entries(files)) put(seed, path, text);
  git(seed, 'add', '--all');
  git(seed, 'commit', '--quiet', '--message', 'side');
  git(seed, 'push', '--quiet', '--force', url, 'side:refs/heads/data/closes');
  return git(seed, 'rev-parse', 'HEAD');
}

/** Runs the propose step; the token never appears in what it prints or in gh's argv. */
function publish(ws: string, vars: Record<string, string>) {
  const result = spawnSync(
    bash,
    ['--noprofile', '--norc', '-eo', 'pipefail', '-c', `PATH="$PWD/../bin:$PATH"\n${PROPOSE}`],
    {
      cwd: ws,
      env: {
        ...env,
        STUB: stub,
        RUNNER_TEMP: stub,
        GH_TOKEN: TOKEN,
        REPO: 'dennisfsilva/proof-of-calm',
        REVISED: '0',
        DATASET_LINE: DATASET,
        ECB_LINE: ECB,
        RUN_ID: '47200000001',
        ...vars,
      },
      encoding: 'utf8',
    },
  );
  const argv = existsSync(join(scratch, 'argv.log')) ? readFileSync(join(scratch, 'argv.log'), 'utf8') : '';
  const calls = existsSync(join(scratch, 'calls.log')) ? readFileSync(join(scratch, 'calls.log'), 'utf8') : '';
  for (const text of [result.stdout, result.stderr, argv]) expect(text).not.toContain(TOKEN);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, argv, calls: calls.split('\n') };
}
const head = (bare: string) => {
  try {
    return git(bare, 'rev-parse', '--verify', '--quiet', 'refs/heads/data/closes');
  } catch {
    return '';
  }
};

// Load (2026-12-03): each case runs about 25 git processes; 3 × 30 s as the commit step's test allows.
describe('the propose step', { timeout: 90_000 }, () => {
  it('ends quietly when the artefact equals the checkout', () => {
    const { url, ws, sha } = repositories();
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect([run.status, run.stdout, run.argv]).toEqual([0, 'publish: unchanged\n', '']);
  });

  it('ends with a notice and a count before any gh call while there is no token', () => {
    const { bare, url, ws, sha } = repositories();
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha, GH_TOKEN: '' });
    expect([run.status, run.stdout, run.argv]).toEqual([0, '::notice::publish: no token, 3 files changed\n', '']);
    expect(head(bare)).toBe('');
  });

  it('refuses a SHA that is not the checkout’s HEAD, or not a full SHA', () => {
    const { url, ws, sha } = repositories();
    newDay(ws);
    for (const SHA of ['0'.repeat(40), sha.slice(0, 12), `${sha} `]) {
      const run = publish(ws, { REMOTE: url, SHA });
      expect([run.status, run.stdout, run.argv]).toEqual([
        1,
        'publish refused: the checkout is not the commit read\n',
        '',
      ]);
    }
  });

  it('commits as the owner’s noreply address, pushes under a lease and opens one pull request labelled bot', () => {
    const { bare, url, ws, sha } = repositories();
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect(run.stdout).toBe('publish: #41 opened\npublish: auto-merge armed on #41\n');
    expect(run.status).toBe(0);
    const pushed = head(bare);
    expect(git(bare, 'log', '-1', '--format=%an <%ae>|%cn <%ce>|%s|%P', pushed)).toBe(
      `${AUTHOR}|${AUTHOR}|${SUBJECT}|${sha}`,
    );
    // The commit lint's header rule, and its 100 characters with the longest dates.
    expect(checkSubject(SUBJECT)).toBeNull();
    expect(SUBJECT.length).toBeLessThanOrEqual(100);
    expect(git(bare, 'show', `${pushed}:${FOLDER}/ETH-EUR.json`)).toBe('{"closes":3}');
    expect(run.argv.split('\n').filter(Boolean)).toEqual([
      'pr list --repo dennisfsilva/proof-of-calm --head data/closes --state open --json number,isCrossRepository,labels --jq .[] | [.number, .isCrossRepository, ([.labels[].name] | join(","))] | @tsv',
      `pr create --repo dennisfsilva/proof-of-calm --head data/closes --base main --label bot --title ${SUBJECT} --body-file ${stub}/publish-body.md`,
      `pr merge 41 --repo dennisfsilva/proof-of-calm --auto --rebase --match-head-commit ${pushed}`,
    ]);
    // The two tool lines in one fenced block, so they read as the tool's output.
    expect(readFileSync(join(scratch, 'body.md'), 'utf8')).toBe(
      `${FENCE}\n${DATASET}\n${ECB}\n${FENCE}\n\nPrivate run: 47200000001\n\n${SENTENCE}\n`,
    );
  });

  it('leaves out a body line outside its pattern', () => {
    const { url, ws, sha } = repositories();
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha, DATASET_LINE: 'dataset: BTC 91000.5' });
    expect(run.status).toBe(0);
    expect(readFileSync(join(scratch, 'body.md'), 'utf8')).toBe(
      `${FENCE}\n${ECB}\n${FENCE}\n\nPrivate run: 47200000001\n\n${SENTENCE}\n`,
    );
  });

  it('updates the open pull request, disarming its auto-merge before the push, and opens no second one', () => {
    const { bare, url, seed, ws, sha } = repositories();
    const old = branch(seed, url, { [`${FOLDER}/BTC-EUR.json`]: '{"closes":9}\n' });
    writeFileSync(join(scratch, 'prs.tsv'), '12\tfalse\tbot\n');
    writeFileSync(join(scratch, 'armed'), 'true\n');
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect([run.status, run.stdout]).toEqual([0, 'publish: #12 updated\npublish: auto-merge armed on #12\n']);
    const pushed = head(bare);
    expect(git(bare, 'rev-parse', `${pushed}^`)).toBe(sha);
    expect(run.argv).not.toContain('pr create');
    // The remote's data/closes at each call: disarmed and checked on the old head; retitled after the push, so the
    // title names the new dates, and armed on the pushed head.
    expect(run.calls.slice(1, 5)).toEqual([
      `${old} pr merge 12 --repo dennisfsilva/proof-of-calm --disable-auto`,
      `${old} pr view 12 --repo dennisfsilva/proof-of-calm --json autoMergeRequest --jq .autoMergeRequest != null`,
      `${pushed} pr edit 12 --repo dennisfsilva/proof-of-calm --title ${SUBJECT}`,
      `${pushed} pr merge 12 --repo dennisfsilva/proof-of-calm --auto --rebase --match-head-commit ${pushed}`,
    ]);
  });

  it('refuses to push while the open pull request’s auto-merge stays armed', () => {
    const { bare, url, seed, ws, sha } = repositories();
    const old = branch(seed, url, { [`${FOLDER}/BTC-EUR.json`]: '{"closes":9}\n' });
    writeFileSync(join(scratch, 'prs.tsv'), '12\tfalse\tbot\n');
    writeFileSync(join(scratch, 'armed'), 'true\n');
    writeFileSync(join(scratch, 'stays-armed'), '');
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect([run.status, run.stdout]).toEqual([1, 'publish refused: auto-merge stays armed on #12\n']);
    expect(head(bare)).toBe(old);
  });

  it('ignores a fork’s pull request with that head name', () => {
    const { url, ws, sha } = repositories();
    writeFileSync(join(scratch, 'prs.tsv'), '7\ttrue\tbot\n');
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect(run.stdout).toBe('publish: #41 opened\npublish: auto-merge armed on #41\n');
    expect(run.argv).not.toMatch(/pr (merge|view|edit) 7 /);
  });

  it('pushes nothing when the open pull request already holds the same folder', () => {
    const { bare, url, seed, ws, sha } = repositories();
    newDay(ws);
    const files = Object.fromEntries(
      ['BTC-EUR.json', 'ETH-EUR.json', 'index.json'].map((name) => [
        `${FOLDER}/${name}`,
        readFileSync(join(ws, 'prices', name), 'utf8'),
      ]),
    );
    const old = branch(seed, url, files);
    writeFileSync(join(scratch, 'prs.tsv'), '12\tfalse\tbot\n');
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect([run.status, run.stdout]).toEqual([0, 'publish: no change since #12\n']);
    expect(head(bare)).toBe(old);
    expect(run.argv).not.toContain('pr merge');
  });

  it('labels needs-owner and arms nothing on a revised close', () => {
    const { url, ws, sha } = repositories();
    newDay(ws);
    const revised = publish(ws, { REMOTE: url, SHA: sha, REVISED: '2' });
    expect(revised.stdout).toBe('publish: #41 opened\npublish: #41 waits for the owner, 2 revised\n');
    expect(revised.argv).toContain('pr edit 41 --repo dennisfsilva/proof-of-calm --add-label needs-owner\n');
    expect(revised.argv).not.toContain('--auto ');
  });

  it('keeps an open needs-owner pull request unarmed with no revised close', () => {
    const { url, seed, ws, sha } = repositories();
    newDay(ws);
    branch(seed, url, { [`${FOLDER}/BTC-EUR.json`]: '{"closes":9}\n' });
    writeFileSync(join(scratch, 'prs.tsv'), '12\tfalse\tbot,needs-owner\n');
    const labelled = publish(ws, { REMOTE: url, SHA: sha });
    expect(labelled.stdout).toBe('publish: #12 updated\npublish: #12 waits for the owner, 0 revised\n');
    expect(labelled.argv).toContain(`pr edit 12 --repo dennisfsilva/proof-of-calm --title ${SUBJECT}\n`);
    expect(labelled.argv).toContain('pr edit 12 --repo dennisfsilva/proof-of-calm --add-label needs-owner\n');
    expect(labelled.argv).not.toContain('--auto ');
  });

  it('ends with a notice when the repository refuses auto-merge', () => {
    const { url, ws, sha } = repositories();
    writeFileSync(join(scratch, 'auto-refused'), '');
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect([run.status, run.stdout]).toEqual([
      0,
      'publish: #41 opened\n::notice::publish: auto-merge refused on #41; #41 waits for the owner\n',
    ]);
  });

  it('refuses when data/closes moved after it was read, and arms nothing', () => {
    const { bare, url, seed, ws, sha } = repositories();
    branch(seed, url, { [`${FOLDER}/BTC-EUR.json`]: '{"closes":9}\n' });
    const moved = branch(seed, url, { [`${FOLDER}/BTC-EUR.json`]: '{"closes":8}\n' });
    branch(seed, url, { [`${FOLDER}/BTC-EUR.json`]: '{"closes":9}\n' });
    writeFileSync(join(scratch, 'prs.tsv'), '12\tfalse\tbot\n');
    writeFileSync(join(scratch, 'race'), moved);
    newDay(ws);
    const run = publish(ws, { REMOTE: url, SHA: sha });
    expect([run.status, run.stdout]).toEqual([1, 'publish refused: the push was rejected\n']);
    expect(head(bare)).toBe(moved);
    expect(run.argv).not.toContain('--auto ');
  });
});

describe('the stray-name refusal', { timeout: 30_000 }, () => {
  const strays = (ws: string) =>
    spawnSync(bash, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', STRAYS], { cwd: ws, env, encoding: 'utf8' });

  it('passes the published names and refuses a stray file', () => {
    const { ws } = repositories();
    expect(strays(ws).status).toBe(0);
    put(ws, 'prices/notes.txt', 'x');
    expect([strays(ws).status, strays(ws).stdout]).toEqual([
      1,
      'publish refused: 1 entries outside the published names\n',
    ]);
  });

  it('refuses a link under a published name', () => {
    const { ws } = repositories();
    mkdirSync(join(scratch, 'elsewhere'));
    // A junction on Windows, which needs no privilege; a symbolic link elsewhere.
    symlinkSync(join(scratch, 'elsewhere'), join(ws, 'prices', 'SOL-EUR.json'), 'junction');
    expect([strays(ws).status, strays(ws).stdout]).toEqual([
      1,
      'publish refused: 1 entries outside the published names\n',
    ]);
  });
});
