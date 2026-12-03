// The daily job's two workflows (daily.md; ADR-0058): closes-store.yml, the template the private
// repository runs a byte-for-byte copy of, and data-dry.yml, the public dry run that is a branch's evidence.
// Their pins, permissions and triggers, and what neither may hold: an artifact, a ref input, and in the dry
// run a cache or a request to an exchange.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MIDNIGHT_ALLOWANCE_MINUTES } from './sources/bitstamp.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const store = read('./closes-store.yml');
const dry = read('../../.github/workflows/data-dry.yml');

// The SHAs the repository's other workflows pin (ci.yml, daily-rebuild.yml), and the cache's halves, which
// only closes-store.yml uses for the day's marks (actions/cache v6.1.0, its restore and save READMEs).
const PINS = [
  'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
  'actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0',
  'pnpm/action-setup@ea17c68df8912ef543352723c149a84f56e3d413 # v6.1.0',
  'actions/cache/restore@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0',
  'actions/cache/save@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0',
];
// The step that pins the UTC day, the same in both files, and the daily steps' flag that reads it.
const PIN =
  '      - name: Pin the UTC day both daily steps read\n        run: echo "DAY=$(date -u +%F)" >> "$GITHUB_ENV"\n';
// Every host the exchanges' readers name (sources/*.ts), which the dry run makes unreachable.
const HOSTS = readdirSync(new URL('./sources', import.meta.url))
  .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
  .flatMap((name) => [...read(`./sources/${name}`).matchAll(/https:\/\/([a-z0-9.-]+)\//g)].map((match) => match[1]));

/** The lines of a step, from its `- name:` line to the next step. */
const step = (text: string, name: string) =>
  new RegExp(String.raw`- name: ${name}\n((?: {8}.*\n?)+)`).exec(text)?.[1] ?? '';
const minutes = (lines: string, indent: number) =>
  Number(new RegExp(String.raw`^ {${indent}}timeout-minutes: (\d+)$`, 'm').exec(lines)?.[1]);
/** The `--exchange` names of each call of the daily job, in the file's order (daily.md, Decision D6). */
const calls = (text: string) =>
  (text.match(/tools\/data\/daily\.ts .*/g) ?? []).map((call) =>
    [...call.matchAll(/--exchange (\S+)/g)].map((match) => match[1]),
  );
// The daily job's two steps in each workflow, Bitstamp's first: its day cannot be read again.
const STEPS = {
  'closes-store.yml': ["Append Bitstamp's closes", "Append Kraken's closes"],
  'data-dry.yml': [
    "Run Bitstamp's step on the seeded store, which turns its read away",
    "Run Kraken's step on the seeded store, which turns its read away",
  ],
} as const;
// What the job needs beyond the daily steps: the checkouts and install before them, the commit and push after.
const SETUP_MINUTES = 5;

describe.each([
  ['closes-store.yml', store],
  ['data-dry.yml', dry],
] as const)('%s', (name, text) => {
  it('pins every action by a full SHA the other workflows use, with its version beside it', () => {
    const uses = (text.match(/uses: .*/g) ?? []).map((line) => line.slice('uses: '.length));
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(PINS).toContain(action);
  });

  it('grants nothing at the top, keeps no cache but the day’s marks and uploads no artifact, within a timeout', () => {
    expect(text).toMatch(/^permissions: \{\}$/m);
    expect(text.match(/permissions:/g)).toHaveLength(2);
    expect(text).not.toMatch(/upload-artifact|^ +cache:/m);
    // The marks are the only cache: empty files named by exchange and date, under keys named by the pinned day.
    for (const path of text.match(/^ {10}path: (?!store$|app$).*$/gm) ?? []) expect(path).toBe('          path: marks');
    for (const key of text.match(/^ {10}key: .*$/gm) ?? [])
      expect(key).toMatch(/^ {10}key: closes-read-(bitstamp|kraken)-\$\{\{ env\.DAY \}\}$/);
    expect(text).toMatch(/^ {10}package-manager-cache: false$/m);
  });

  it('pins the UTC day before Bitstamp’s step, and both daily steps read that day', () => {
    expect(text).toContain(PIN);
    expect(text.indexOf(PIN)).toBeLessThan(text.indexOf(STEPS[name][0]));
    expect(text.match(/tools\/data\/daily\.ts .*/g)?.map((call) => call.includes(' --today "$DAY" '))).toEqual([
      true,
      true,
    ]);
  });

  it('splits the daily job per exchange: Bitstamp alone, then Kraken with Coinbase’s off line', () => {
    expect(calls(text)).toEqual([['bitstamp'], ['kraken', 'coinbase']]);
    const [bitstamp, kraken] = STEPS[name].map((title) => step(text, title));
    expect(bitstamp).toMatch(/--exchange bitstamp$/m);
    expect(kraken).toMatch(/--exchange kraken --exchange coinbase$/m);
    expect(text.indexOf(STEPS[name][0])).toBeLessThan(text.indexOf(STEPS[name][1]));
  });

  it('gives Bitstamp 8 minutes and Kraken 10, within a job that has room for both and its setup', () => {
    const [bitstamp, kraken] = STEPS[name].map((title) => minutes(step(text, title), 8));
    expect([bitstamp, kraken]).toEqual([8, 10]);
    expect(minutes(text, 4)).toBeGreaterThanOrEqual((bitstamp ?? 0) + (kraken ?? 0) + SETUP_MINUTES);
  });

  it('runs Kraken’s step after Bitstamp’s failed or timed out, unless cancelled or the install failed', () => {
    const kraken = step(text, STEPS[name][1]);
    expect(kraken).toContain(`        if: $\{{ !cancelled() && steps.install.outcome == 'success' }}\n`);
    // The install comes after the checkout (and closes-store.yml's cmp), so its success means both passed.
    expect(text).toMatch(/^ {8}id: install\n {8}(working-directory: app\n {8})?run: pnpm install /m);
    expect(step(text, STEPS[name][0])).not.toContain('if:');
  });
});

it('calls the same exchanges in the template and the dry run, so a branch’s dry run proves the split', () => {
  expect(calls(dry)).toEqual(calls(store));
});

describe('closes-store.yml', () => {
  it('runs at 01:17 UTC and by a dispatch that takes no inputs, one run at a time', () => {
    expect(store).toMatch(/^on:\n {2}schedule:\n {4}- cron: "17 1 \* \* \*"\n {2}workflow_dispatch:\n\n/m);
    expect(store).not.toMatch(/inputs:|pull_request|push:/);
    expect(store).toMatch(/^concurrency:\n {2}group: closes-store\n {2}cancel-in-progress: false$/m);
  });

  it('writes the store with its own token only', () => {
    expect(store).toMatch(/^ {4}permissions:\n {6}contents: write\n {4}steps:$/m);
    expect(store).not.toContain('secrets.');
  });

  it('checks out this repository’s main only, keeping no credential, and fails while the copy differs', () => {
    expect(store).toContain(
      '        with:\n          repository: dennisfsilva/proof-of-calm\n          ref: main\n          path: app\n          persist-credentials: false\n',
    );
    expect(store.match(/ref:/g)).toHaveLength(1);
    expect(store).toMatch(
      /^ {8}run: cmp store\/\.github\/workflows\/closes-store\.yml app\/tools\/data\/closes-store\.yml$/m,
    );
    // The comparison comes before anything from the app's checkout runs.
    expect(store.indexOf('run: cmp')).toBeLessThan(store.indexOf('pnpm/action-setup'));
  });

  it('runs the daily job into the store and commits what changed unless the run was cancelled', () => {
    for (const exchanges of ['--exchange bitstamp', '--exchange kraken --exchange coinbase'])
      expect(store).toContain(
        `        run: node --import ./tools/data/hooks.ts tools/data/daily.ts --store ../store --today "$DAY" --marks ../marks ${exchanges}\n`,
      );
    expect(store).not.toContain('--dry');
    // The commit comes after both daily steps.
    expect(store.indexOf("- name: Append Kraken's closes")).toBeLessThan(store.indexOf('- name: Commit the closes'));
    const commit = /- name: Commit the closes\n((?: {8}.*\n)+)/.exec(store)?.[1] ?? '';
    expect(commit).toContain(`        if: $\{{ !cancelled() }}\n`);
    expect(commit).toContain('git config user.email "41898282+github-actions[bot]@users.noreply.github.com"');
    expect(commit).toContain('git commit --quiet --message "data: $exchange closes of $day"');
    expect(commit).toContain('day=$(date -u +%F)\n');
    expect(commit).toContain('if git diff --cached --quiet; then continue; fi');
  });

  it.each([
    ['bitstamp', 'Bitstamp'],
    ['kraken', 'Kraken'],
  ])('looks up %s’s mark of the day before the daily steps and keeps a new one even after a failure', (id, title) => {
    const key = `          path: marks\n          key: closes-read-${id}-$\{{ env.DAY }}\n`;
    const restore = step(store, `Look up ${title}'s mark of the day`);
    expect(restore).toBe(
      `        id: ${id}-mark\n        uses: actions/cache/restore@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0\n        with:\n${key}`,
    );
    expect(store.indexOf(PIN)).toBeLessThan(store.indexOf(restore));
    expect(store.indexOf(restore)).toBeLessThan(store.indexOf("- name: Append Bitstamp's closes"));
    const save = step(store, `Keep ${title}'s mark of the day`);
    expect(save).toBe(
      `        if: $\{{ always() && steps.${id}-mark.outputs.cache-hit != 'true' && hashFiles('marks/${id}-*') != '' }}\n        uses: actions/cache/save@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0\n        with:\n${key}`,
    );
    // Saved right after the exchange's own step, before anything that could stop the job.
    const next = store.indexOf('- name: ', store.indexOf(`- name: Append ${title}'s closes`) + 1);
    expect(store.indexOf(`- name: Keep ${title}'s mark of the day`)).toBe(next);
  });

  it('gives Bitstamp’s midnight allowance Bitstamp’s step timeout, the longest that step can still read', () => {
    expect(MIDNIGHT_ALLOWANCE_MINUTES).toBe(minutes(step(store, "Append Bitstamp's closes"), 8));
  });

  it('stages only finished store files, never the temporary file a killed write leaves', () => {
    const commit = /- name: Commit the closes\n((?: {8}.*\n)+)/.exec(store)?.[1] ?? '';
    const adds = commit.match(/git add .*/g) ?? [];
    expect(adds).toEqual([`git add --all -- ":(glob)closes/$exchange/*.csv"`]);
    // One commit per exchange, Kraken's last, so a rebase that skips Kraken's commit has nothing left to apply.
    expect(commit).toContain('\n          for exchange in bitstamp kraken; do\n');
    // An exchange with no csv file, tracked or new, is skipped before its add, whose pathspec would match nothing.
    expect(commit).toContain(
      [
        '            files=$(git ls-files --cached --others --exclude-standard -- ":(glob)closes/$exchange/*.csv")',
        '            if [ -z "$files" ]; then continue; fi',
        '            git add --all -- ":(glob)closes/$exchange/*.csv"\n',
      ].join('\n'),
    );
    // Nothing is staged otherwise, and the step ends quietly when there is no store file yet.
    expect(commit).not.toMatch(/git (commit|stage) .*(-a\b|--all)/);
    expect(commit).toContain(`if ! ls closes/*/*.csv > /dev/null 2>&1; then exit 0; fi`);
  });

  it('retries a rejected push 3 times on top of a pull with rebase, skipping only a Kraken conflict', () => {
    const commit = /- name: Commit the closes\n((?: {8}.*\n)+)/.exec(store)?.[1] ?? '';
    // commit-step.test.ts runs these lines against a racing push on a depth-1 checkout.
    expect(commit).toMatch(
      new RegExp(
        [
          String.raw`\n {10}if \[ -z "\$made" \]; then exit 0; fi`,
          String.raw` {10}for try in 1 2 3 4; do`,
          String.raw` {12}if git push --quiet; then exit "\$\{dropped:-0\}"; fi`,
          String.raw` {12}if \[ "\$try" = 4 \]; then exit 1; fi`,
          String.raw` {12}sleep 10`,
          String.raw` {12}if git pull --rebase --quiet; then continue; fi`,
          String.raw` {12}unmerged=\$\(git diff --name-only --diff-filter=U\)`,
          String.raw` {12}others=\$\(git diff --name-only --diff-filter=U -- ':\(exclude\)closes/kraken/'\)`,
          String.raw` {12}if \[ -z "\$unmerged" \] \|\| \[ -n "\$others" \]; then git rebase --abort \|\| true; exit 1; fi`,
          String.raw` {12}if ! git rebase --skip; then git rebase --abort \|\| true; exit 1; fi`,
          String.raw` {12}dropped=1`,
          String.raw` {10}done\n$`,
        ].join('\n'),
      ),
    );
    expect(commit.match(/git push/g)).toHaveLength(1);
    // Nothing else continues a rebase, so no file with a conflict marker is ever committed.
    expect(commit).not.toMatch(/git (rebase --continue|add .*-u|commit .*-a\b)/);
    expect(store).toMatch(/^# .*is retried up to 3 times, each 10 s later on$/m);
    expect(store).toMatch(
      /^# top of a pull with rebase\. A rebase that conflicts only on Kraken files skips Kraken's commit/m,
    );
  });
});

describe('data-dry.yml', () => {
  it('runs by dispatch and on a push to any branch but main that changes the pipeline or itself', () => {
    expect(dry).toMatch(
      /^on:\n {2}push:\n {4}branches-ignore:\n {6}- main\n {4}paths:\n {6}- "tools\/data\/\*\*"\n {6}- "\.github\/workflows\/data-dry\.yml"\n {2}workflow_dispatch:\n\n/m,
    );
    expect(dry).not.toMatch(/inputs:|pull_request|schedule:/);
  });

  it('reads only, holds no secret and keeps no credential', () => {
    expect(dry).toMatch(/^ {4}permissions:\n {6}contents: read\n {4}steps:$/m);
    expect(dry).not.toContain('secrets.');
    expect(dry).toContain('        with:\n          persist-credentials: false\n');
  });

  it('runs the daily job dry, with no marks, on a store seeded with a synthetic close of the pinned yesterday', () => {
    const calls = dry.match(/tools\/data\/daily\.ts .*/g) ?? [];
    for (const call of calls)
      expect(call).toMatch(/^tools\/data\/daily\.ts --store "\$RUNNER_TEMP\/store" --today "\$DAY" --dry /);
    expect(dry.replaceAll(/^#.*\n/gm, '')).not.toMatch(/--marks|actions\/cache|mark of the day/);
    // A close of 1, never a real price or a recorded answer, dated the pinned day's yesterday, for both exchanges.
    const seed = step(dry, "Seed a temporary store with a synthetic close of the pinned day's yesterday");
    expect(seed).toBe(
      [
        '        run: |',
        '          before=$(date -u -d "$DAY -1 day" +%F)',
        '          for exchange in bitstamp kraken; do',
        '            mkdir -p "$RUNNER_TEMP/store/closes/$exchange"',
        `            printf 'date,close\\n%s,1\\n' "$before" > "$RUNNER_TEMP/store/closes/$exchange/BTC-EUR.csv"`,
        '          done\n',
      ].join('\n'),
    );
    expect(dry.indexOf(PIN)).toBeLessThan(dry.indexOf(seed));
    expect(dry.indexOf(seed)).toBeLessThan(dry.indexOf(STEPS['data-dry.yml'][0]));
  });

  it('makes every host the exchanges’ readers name unreachable before anything else runs', () => {
    expect(HOSTS.sort()).toEqual(['api.kraken.com', 'www.bitstamp.net']);
    const block = step(dry, 'Make the exchanges unreachable from this run');
    const names = HOSTS.join(' ');
    expect(block).toBe(
      [
        '        run: |',
        `          printf '%s\\n' '0.0.0.0 ${names}' ':: ${names}' | sudo tee -a /etc/hosts > /dev/null`,
        `          for host in ${names}; do getent ahosts "$host" | awk '$1 != "0.0.0.0" && $1 != "::" { bad = 1 } END { exit bad }'; done\n`,
      ].join('\n'),
    );
    expect(dry).toMatch(/^ {4}steps:\n {6}- name: Make the exchanges unreachable from this run$/m);
  });

  it('reads the ECB’s rates dry against the committed folder after the daily steps, within 2 minutes', () => {
    const ecb = step(dry, "Read the ECB's reference rates, writing nothing");
    expect(ecb).toMatch(/^ {8}run: node --import \.\/tools\/data\/hooks\.ts tools\/data\/ecb\.ts --dry$/m);
    expect(ecb).toContain(`        if: $\{{ !cancelled() && steps.install.outcome == 'success' }}\n`);
    expect(minutes(ecb, 8)).toBe(2);
    expect(dry.indexOf(STEPS['data-dry.yml'][1])).toBeLessThan(dry.indexOf("Read the ECB's reference rates"));
    const daily = STEPS['data-dry.yml'].map((title) => minutes(step(dry, title), 8) ?? 0);
    expect(minutes(dry, 4)).toBeGreaterThanOrEqual(daily.reduce((sum, value) => sum + value, 2 + SETUP_MINUTES));
  });
});
