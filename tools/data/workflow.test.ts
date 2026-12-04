// The daily job's two workflows (daily.md; ADR-0058): closes-store.yml, the template the private
// repository runs a byte-for-byte copy of, and data-dry.yml, the public dry run that is a branch's evidence.
// Their pins, permissions and triggers, and what neither may hold: an artifact, a ref input, and in the dry
// run a cache or a request to an exchange.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GIT_FREE_ENV } from '../git-env.ts';
import { MIDNIGHT_ALLOWANCE_MINUTES } from './sources/bitstamp.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const store = read('./closes-store.yml');
const dry = read('../../.github/workflows/data-dry.yml');

// The upload of the prices folder, which only closes-store.yml makes: the pin of the vendor's release page
// for v7.0.2, the one ci.yml uses.
const UPLOAD = 'actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2';
// Its download in the publish job: the pin of the vendor's release page for v8.0.2, the one ci.yml uses. With no
// github-token input it reads the artefacts of its own run only (its action.yml), so the job needs no permission.
const DOWNLOAD = 'actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2';
const CHECKOUT = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1';
// The SHAs the repository's other workflows pin (ci.yml, daily-rebuild.yml), and the cache's halves, which
// only closes-store.yml uses for the day's marks (actions/cache v6.1.0, its restore and save READMEs).
const PINS = [
  CHECKOUT,
  'actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0',
  'pnpm/action-setup@ea17c68df8912ef543352723c149a84f56e3d413 # v6.1.0',
  'actions/cache/restore@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0',
  'actions/cache/save@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0',
  UPLOAD,
  DOWNLOAD,
];
// The step that pins the UTC day, the same in both files, and the daily steps' flag that reads it. It pins no day
// between 23:58:00 and 00:10:30 UTC (ADR-0036, Reading of 2026-12-03 on the pin's margin): with 120 s or less
// left in the UTC day, or less than 630 s past midnight, it waits until 00:10:30 UTC, CoinGecko's documented
// bound for a final close (ADR-0036, Reading of 2026-11-08), since neither exchange's API reference, nor
// Kraken's support search for "OHLC" on 2026-12-03, gives one (Bitstamp's support pages could not be read that
// day). Otherwise the cache restores between the pin and Bitstamp's step (under 1 s each in the private run
// 47132176408, 2026-12-03) have more than 2 minutes, so that step does not start after midnight on the day
// before.
const PIN = [
  '      - name: Pin the UTC day both daily steps read',
  '        run: |',
  '          now=$(date -u +%s)',
  '          past=$(( now % 86400 ))',
  '          left=$(( 86400 - past ))',
  '          if [ "$left" -le 120 ]; then sleep "$(( left + 630 ))"; elif [ "$past" -lt 630 ]; then sleep "$(( 630 - past ))"; fi',
  '          echo "DAY=$(date -u +%F)" >> "$GITHUB_ENV"\n',
].join('\n');
// The longest the pin step waits, read from the PIN's own numbers: the seconds left in the day at which it starts
// to wait, plus the margin after midnight it waits until, so a change to either moves the jobs' budgets.
const [PIN_LEFT, PIN_MARGIN] = (/-le (\d+) \]; then sleep "\$\(\( left \+ (\d+) \)\)"/.exec(PIN) ?? [])
  .slice(1)
  .map(Number);
const PIN_WAIT_SECONDS = (PIN_LEFT ?? Number.NaN) + (PIN_MARGIN ?? Number.NaN);
// In minutes, rounded up: 750 s is 13 minutes.
const PIN_WAIT_MINUTES = Math.ceil(PIN_WAIT_SECONDS / 60);
// The step that writes the dataset and the rates: the same script in both files, their folders in its env.
const REFRESH = 'Write the dataset and the rates';
const REFRESH_MINUTES = 3;
// closes-store.yml's two jobs, and the publish job's one step that reads the owner's token.
const APPEND = store.slice(0, store.indexOf('\n  publish:\n') + 1);
const PUBLISH = store.slice(store.indexOf('\n  publish:\n') + 1);
const PROPOSE = 'Propose the data pull request';
/** The `run: |` block of a step, its script lines only. */
const script = (lines: string) => /^ {8}run: \|\n((?: {10}.*\n?)+)/m.exec(lines)?.[1] ?? '';
// The published file names, the only entries the artefact may hold (C5).
const NAMES = String.raw`'.*/([A-Z0-9]{1,12}-EUR|EUR-(USD|GBP|CHF)|index)\.json'`;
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
// The other steps' own bounds, in minutes: the daily steps', the dry run's ECB read and the upload of the
// prices folder (97 files, 11 MB on 2026-12-03), which only closes-store.yml makes.
const BITSTAMP_MINUTES = 8;
const KRAKEN_MINUTES = 10;
const ECB_MINUTES = 2;
const UPLOAD_MINUTES = 2;
// Each job's timeout: its steps' bounds, its setup and the pin's wait, so a change to one part changes one number.
const BUDGET = {
  'closes-store.yml':
    BITSTAMP_MINUTES + KRAKEN_MINUTES + REFRESH_MINUTES + UPLOAD_MINUTES + SETUP_MINUTES + PIN_WAIT_MINUTES,
  'data-dry.yml': BITSTAMP_MINUTES + KRAKEN_MINUTES + ECB_MINUTES + REFRESH_MINUTES + SETUP_MINUTES + PIN_WAIT_MINUTES,
} as const;

describe.each([
  ['closes-store.yml', store],
  ['data-dry.yml', dry],
] as const)('%s', (name, text) => {
  it('pins every action by a full SHA the other workflows use, with its version beside it', () => {
    const uses = (text.match(/uses: .*/g) ?? []).map((line) => line.slice('uses: '.length));
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(PINS).toContain(action);
  });

  it('grants nothing at the top and keeps no cache but the day’s marks, within a timeout', () => {
    expect(text).toMatch(/^permissions: \{\}$/m);
    // The top's, the job's, and in closes-store.yml the publish job's empty block.
    expect(text.match(/permissions:/g)).toHaveLength(name === 'closes-store.yml' ? 3 : 2);
    expect(text).not.toMatch(/^ +cache:/m);
    // The marks are the only cache: empty files named by exchange and date, under keys named by the pinned day.
    for (const path of text.match(/^ {10}path: (?!store$|app$|app\/packages\/data\/prices$|prices$).*$/gm) ?? [])
      expect(path).toBe('          path: marks');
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

  it('gives Bitstamp 8 minutes, Kraken 10 and the refresh 3, in a job of its steps’ bounds, the pin’s wait and setup', () => {
    const [bitstamp, kraken] = STEPS[name].map((title) => minutes(step(text, title), 8));
    expect([bitstamp, kraken]).toEqual([BITSTAMP_MINUTES, KRAKEN_MINUTES]);
    expect(minutes(step(text, REFRESH), 8)).toBe(REFRESH_MINUTES);
    expect(minutes(text, 4)).toBe(BUDGET[name]);
  });

  it('writes the dataset, then the rates, then the dataset again, checking both lines', () => {
    const refresh = script(step(text, REFRESH));
    const call =
      'dataset=$(node --import ./tools/data/hooks.ts tools/data/dataset.ts --store "$STORE" --out "$PRICES")';
    const check = `if ! [[ $dataset =~ $pattern ]]; then echo "refresh refused: the dataset's line is outside its closed set"; exit 1; fi`;
    const rates = 'if rates=$(node --import ./tools/data/hooks.ts tools/data/ecb.ts --out "$PRICES"); then';
    // The second run is inside the ECB's branch: it runs only when ecb.ts wrote the rates.
    const lines = [
      `          ${call}`,
      `          ${check}`,
      '          echo "$dataset"',
      `          revised=$\{BASH_REMATCH[1]}`,
      '          ecb=false',
      `          ${rates}`,
      "            rates_pattern='",
      '            if ! [[ $rates =~ $rates_pattern ]]; then',
      '            echo "$rates"',
      '            echo "ecb-line=$rates" >> "$GITHUB_OUTPUT"',
      '            ecb=true',
      `            ${call}`,
      `            ${check}`,
      '            echo "$dataset"',
      '            revised=$((revised + BASH_REMATCH[1]))',
      '          fi',
      '          echo "revised=$revised" >> "$GITHUB_OUTPUT"',
      '          echo "dataset-line=$dataset" >> "$GITHUB_OUTPUT"',
      '          echo "ecb=$ecb" >> "$GITHUB_OUTPUT"',
    ];
    const at = lines.map((start) => refresh.split('\n').findIndex((row) => row.startsWith(start)));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at.at(-1)).toBe((at[0] ?? Number.NaN) + lines.length - 1);
    expect(refresh.split(call).length).toBe(3);
    expect(refresh.split('tools/data/ecb.ts').length).toBe(2);
  });

  it('prints only the closed lines of the dataset and the rates, and refuses an unpublished name', () => {
    const refresh = script(step(text, REFRESH));
    expect(refresh).toContain(
      '          dataset=$(node --import ./tools/data/hooks.ts tools/data/dataset.ts --store "$STORE" --out "$PRICES")\n',
    );
    expect(refresh).toContain(
      '          if rates=$(node --import ./tools/data/hooks.ts tools/data/ecb.ts --out "$PRICES"); then\n',
    );
    expect(refresh.indexOf('dataset.ts')).toBeLessThan(refresh.indexOf('ecb.ts'));
    // No --dry: the step writes the files it uploads, and a refused dataset fails the step.
    expect(refresh).not.toMatch(/--dry/);
    // Each line is matched against its closed pattern before it is printed or kept as an output.
    expect(refresh).toContain(
      "          pattern='^dataset: [0-9]+ coins, [0-9]+ days, [0-9]+ two-source, [0-9]+ kraken only, ([0-9]+) revised, [0-9]+ sources kept$'",
    );
    expect(refresh).toContain(
      String.raw`            rates_pattern='^ecb: 3 currencies, [0-9]+ days, [0-9]{4}-[0-9]{2}-[0-9]{2}\.\.[0-9]{4}-[0-9]{2}-[0-9]{2}$'`,
    );
    // What the step prints or keeps: the two closed lines, its own refusals and the outputs, nothing else.
    expect(refresh.match(/echo [^;\n]*/g)).toEqual([
      'echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"',
      `echo "refresh refused: the dataset's line is outside its closed set"`,
      'echo "$dataset"',
      `echo "refresh refused: the ECB's line is outside its closed set"`,
      'echo "$rates"',
      'echo "ecb-line=$rates" >> "$GITHUB_OUTPUT"',
      `echo "refresh refused: the dataset's line is outside its closed set"`,
      'echo "$dataset"',
      'echo "revised=$revised" >> "$GITHUB_OUTPUT"',
      'echo "dataset-line=$dataset" >> "$GITHUB_OUTPUT"',
      'echo "ecb=$ecb" >> "$GITHUB_OUTPUT"',
      'echo "refresh refused: $strays entries outside the published names"',
      'echo "refreshed=true" >> "$GITHUB_OUTPUT"',
    ]);
    expect(refresh.indexOf('[[ $dataset =~ $pattern ]]')).toBeLessThan(refresh.indexOf('echo "$dataset"'));
    expect(refresh.indexOf('[[ $rates =~ $rates_pattern ]]')).toBeLessThan(refresh.indexOf('echo "$rates"'));
    // Only regular files with a published name; anything else stops the step before refreshed is set.
    expect(refresh).toContain(
      `          strays=$(find "$PRICES" -mindepth 1 -regextype posix-extended ! \\( -type f -regex ${NAMES} \\) | wc -l)\n`,
    );
    expect(refresh.indexOf('strays=')).toBeLessThan(refresh.indexOf('refreshed=true'));
    expect(step(text, REFRESH)).not.toContain('secrets.');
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

// The pin step's script run by bash, as the runner runs it (commit-step.test.ts finds the same bash), with `date`
// and `sleep` stubbed on PATH: `date` reads a clock file, `sleep` records its seconds and moves that clock on.
// The runner's bash: Git for Windows' on Windows.
const bash = () =>
  process.platform === 'win32'
    ? join(
        dirname(dirname(dirname(execFileSync('git', ['--exec-path'], { env: GIT_FREE_ENV, encoding: 'utf8' }).trim()))),
        'bin',
        'bash.exe',
      )
    : 'bash';

// The refresh step's script run with bash, node and git replaced: each dataset call counts its own call
// number as revised, so the outputs show which runs were summed and which line was kept.
describe('the refresh step', { timeout: 30_000 }, () => {
  const NODE = [
    '#!/bin/bash',
    'n=$(( $(cat calls 2>/dev/null || echo 0) + 1 )); echo "$n" > calls',
    'case "$*" in',
    '  *dataset.ts*) echo "dataset: 1 coins, 2 days, 0 two-source, 2 kraken only, $n revised, 0 sources kept" ;;',
    '  *ecb.ts*) if [ "$ECB" = ok ]; then echo "ecb: 3 currencies, 9 days, 2020-01-01..2020-01-09"; else exit 1; fi ;;',
    '  *) exit 2 ;;',
    'esac\n',
  ].join('\n');

  function refresh(ecb: 'ok' | 'fails') {
    const dir = mkdtempSync(join(tmpdir(), 'closes-refresh-'));
    try {
      mkdirSync(join(dir, 'bin'));
      writeFileSync(join(dir, 'bin', 'node'), NODE, { mode: 0o755 });
      writeFileSync(join(dir, 'bin', 'git'), '#!/bin/bash\necho 0123456789abcdef\n', { mode: 0o755 });
      const run = script(step(store, REFRESH)).replaceAll(/^ {10}/gm, '');
      const env = { ...process.env, GITHUB_OUTPUT: 'output', STORE: 'store', PRICES: 'prices', ECB: ecb };
      const result = spawnSync(
        bash(),
        ['--noprofile', '--norc', '-eo', 'pipefail', '-c', `PATH="$PWD/bin:$PATH"\n${run}`],
        { cwd: dir, env, encoding: 'utf8' },
      );
      const outputs = readFileSync(join(dir, 'output'), 'utf8').split('\n').filter(Boolean);
      return { status: result.status, stdout: result.stdout, outputs, calls: readFileSync(join(dir, 'calls'), 'utf8') };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it('sums the revised closes of both runs and keeps the second run’s line', () => {
    const second = 'dataset: 1 coins, 2 days, 0 two-source, 2 kraken only, 3 revised, 0 sources kept';
    const { status, stdout, outputs, calls } = refresh('ok');
    expect(status).toBe(0);
    expect(calls.trim()).toBe('3');
    expect(stdout.split('\n')).toEqual([
      'dataset: 1 coins, 2 days, 0 two-source, 2 kraken only, 1 revised, 0 sources kept',
      'ecb: 3 currencies, 9 days, 2020-01-01..2020-01-09',
      second,
      '',
    ]);
    expect(outputs).toEqual([
      'sha=0123456789abcdef',
      'ecb-line=ecb: 3 currencies, 9 days, 2020-01-01..2020-01-09',
      'revised=4',
      `dataset-line=${second}`,
      'ecb=true',
    ]);
  });

  it('runs the writer once when ecb.ts fails, keeps its line and fails the step', () => {
    const first = 'dataset: 1 coins, 2 days, 0 two-source, 2 kraken only, 1 revised, 0 sources kept';
    const { status, outputs, calls } = refresh('fails');
    expect(status).toBe(1);
    expect(calls.trim()).toBe('2');
    expect(outputs).toEqual(['sha=0123456789abcdef', 'revised=1', `dataset-line=${first}`, 'ecb=false']);
  });
});

describe('the pin step', { timeout: 30_000 }, () => {
  const script = (
    / {8}run: \|\n((?: {10}.*\n)+)/.exec(step(store, 'Pin the UTC day both daily steps read'))?.[1] ?? ''
  ).replaceAll(/^ {10}/gm, '');
  const DATE = [
    '#!/bin/bash',
    't=$(cat "$CLOCK")',
    'case "$*" in',
    '  "-u +%s") echo "$t" ;;',
    '  "-u +%F") if [ "$t" -lt "$MIDNIGHT" ]; then echo "$BEFORE"; else echo "$AFTER"; fi ;;',
    '  *) exit 2 ;;',
    'esac\n',
  ].join('\n');
  const SLEEP = ['#!/bin/bash', 'echo "$1" >> "$SLEEPS"', 'echo $(( $(cat "$CLOCK") + $1 )) > "$CLOCK"\n'].join('\n');

  /** Runs the pin step at the instant `at` (UTC): the seconds it slept, if any, and what it wrote to GITHUB_ENV. */
  function pin(at: string) {
    const dir = mkdtempSync(join(tmpdir(), 'closes-pin-'));
    try {
      mkdirSync(join(dir, 'bin'));
      writeFileSync(join(dir, 'bin', 'date'), DATE, { mode: 0o755 });
      writeFileSync(join(dir, 'bin', 'sleep'), SLEEP, { mode: 0o755 });
      writeFileSync(join(dir, 'clock'), String(Date.parse(at) / 1000));
      const midnight = Date.parse(`${at.slice(0, 10)}T00:00:00Z`) + 86_400_000;
      const env = {
        ...process.env,
        GITHUB_ENV: 'github-env',
        CLOCK: 'clock',
        SLEEPS: 'sleeps',
        MIDNIGHT: String(midnight / 1000),
        BEFORE: at.slice(0, 10),
        AFTER: new Date(midnight).toISOString().slice(0, 10),
      };
      const result = spawnSync(
        bash(),
        ['--noprofile', '--norc', '-eo', 'pipefail', '-c', `PATH="$PWD/bin:$PATH"\n${script}`],
        {
          cwd: dir,
          env,
          encoding: 'utf8',
        },
      );
      expect(result.status, result.stderr).toBe(0);
      const slept = existsSync(join(dir, 'sleeps')) ? readFileSync(join(dir, 'sleeps'), 'utf8') : '';
      return { slept, written: readFileSync(join(dir, 'github-env'), 'utf8') };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it('waits until 00:10:30 UTC with 120 s or less left in the UTC day, then pins the new day', () => {
    expect(pin('2026-11-27T23:58:30Z')).toEqual({ slept: '720\n', written: 'DAY=2026-11-28\n' });
    expect(pin('2026-11-27T23:58:00Z')).toEqual({ slept: '750\n', written: 'DAY=2026-11-28\n' });
  });

  it('pins the running day at once with more than 120 s left', () => {
    expect(pin('2026-11-27T23:57:59Z')).toEqual({ slept: '', written: 'DAY=2026-11-27\n' });
  });

  it('waits until 00:10:30 UTC in the first 630 s after midnight, then pins that day', () => {
    expect(pin('2026-11-28T00:00:00Z')).toEqual({ slept: '630\n', written: 'DAY=2026-11-28\n' });
    expect(pin('2026-11-28T00:00:02Z')).toEqual({ slept: '628\n', written: 'DAY=2026-11-28\n' });
    expect(pin('2026-11-28T00:10:29Z')).toEqual({ slept: '1\n', written: 'DAY=2026-11-28\n' });
  });

  it('pins the day at once from 00:10:30 UTC on', () => {
    expect(pin('2026-11-28T00:10:30Z')).toEqual({ slept: '', written: 'DAY=2026-11-28\n' });
  });

  it('waits at most the seconds its budget counts, which the jobs’ timeouts hold', () => {
    expect([PIN_LEFT, PIN_MARGIN, PIN_WAIT_SECONDS, PIN_WAIT_MINUTES]).toEqual([120, 630, 750, 13]);
    expect(PIN).toContain('elif [ "$past" -lt 630 ]; then sleep "$(( 630 - past ))"; fi');
  });
});

describe('closes-store.yml', () => {
  it('runs at 01:17 UTC and by a dispatch that takes no inputs, one run at a time', () => {
    expect(store).toMatch(/^on:\n {2}schedule:\n {4}- cron: "17 1 \* \* \*"\n {2}workflow_dispatch:\n\n/m);
    expect(store).not.toMatch(/inputs:|pull_request|push:/);
    expect(store).toMatch(/^concurrency:\n {2}group: closes-store\n {2}cancel-in-progress: false$/m);
  });

  it('writes the store with its own token only, and gives the owner’s token to one publish step', () => {
    expect(store).toMatch(/^ {4}permissions:\n {6}contents: write\n {4}steps:$/m);
    expect(store.match(/secrets\./g)).toHaveLength(1);
    expect(step(PUBLISH, PROPOSE)).toContain(`          GH_TOKEN: $\{{ secrets.DATA_PR_TOKEN }}\n`);
  });

  it('checks out this repository’s main only, keeping no credential, and fails while the copy differs', () => {
    expect(store).toContain(
      '        with:\n          repository: dennisfsilva/proof-of-calm\n          ref: main\n          path: app\n          persist-credentials: false\n',
    );
    // The second is the publish job's, at the commit the refresh read.
    expect(store.match(/ref:/g)).toHaveLength(2);
    expect(PUBLISH).toContain(`          ref: $\{{ needs.append.outputs.sha }}\n`);
    expect(store).toMatch(
      /^ {8}run: cmp store\/\.github\/workflows\/closes-store\.yml app\/tools\/data\/closes-store\.yml$/m,
    );
    // The comparison comes before anything from the app's checkout runs.
    expect(store.indexOf('run: cmp')).toBeLessThan(store.indexOf('pnpm/action-setup'));
  });

  it('runs the daily job into the store and commits what changed, after a cancel too, within 3 minutes', () => {
    for (const exchanges of ['--exchange bitstamp', '--exchange kraken --exchange coinbase'])
      expect(store).toContain(
        `        run: node --import ./tools/data/hooks.ts tools/data/daily.ts --store ../store --today "$DAY" --marks ../marks ${exchanges}\n`,
      );
    expect(store).not.toContain('--dry');
    // The commit comes after both daily steps.
    expect(store.indexOf("- name: Append Kraken's closes")).toBeLessThan(store.indexOf('- name: Commit the closes'));
    const commit = /- name: Commit the closes\n((?: {8}.*\n)+)/.exec(store)?.[1] ?? '';
    // A cancel, by hand or by the job's timeout, still commits the closes the daily steps wrote: the store's writes
    // are a temporary file renamed (store.ts), and the step stages only finished .csv files.
    expect(commit).toContain(`        if: $\{{ always() && steps.install.outcome == 'success' }}\n`);
    expect(minutes(commit, 8)).toBe(3);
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

  // GitHub's workflow cancellation reference: the running step gets SIGINT, SIGTERM 7,500 ms later and is killed
  // 2,500 ms after that; the steps whose condition holds on a cancel then run, and 5 minutes after the cancel
  // everything still running is terminated. A job's timeout-minutes cancels the job the same way.
  it('saves both marks and commits within GitHub’s 5 minutes after a cancel, Kraken’s step skipped', () => {
    const SIGNALS_SECONDS = 7.5 + 2.5;
    // Each save of the marks folder took about 1 s in the private run 47132176408 (2026-12-03); 30 s is the budget.
    const SAVE_SECONDS = 30;
    const commit = minutes(step(store, 'Commit the closes'), 8) * 60;
    expect(SIGNALS_SECONDS + 2 * SAVE_SECONDS + commit).toBeLessThanOrEqual(5 * 60);
    // What runs on a cancel: the two saves and the commit, nothing that reads an exchange or writes the folder.
    const runs = [...store.matchAll(/- name: (.*)\n(?: {8}id: .*\n)? {8}if: \$\{\{ always\(\) .*\n/g)].map(
      (match) => match[1],
    );
    expect(runs).toEqual(["Keep Bitstamp's mark of the day", "Keep Kraken's mark of the day", 'Commit the closes']);
    expect(step(store, "Append Kraken's closes")).toContain(`if: $\{{ !cancelled() `);
  });

  it('writes the dataset and the rates after the commit, only when the install and the commit passed', () => {
    expect(step(store, 'Commit the closes')).toMatch(
      /^ {8}id: commit\n {8}if: \$\{\{ always\(\) && steps\.install\.outcome == 'success' \}\}\n/,
    );
    expect(step(store, REFRESH)).toMatch(
      new RegExp(
        `^${[
          '        id: refresh',
          `        if: \\$\\{\\{ !cancelled\\(\\) && steps\\.install\\.outcome == 'success' && steps\\.commit\\.outcome == 'success' \\}\\}`,
          '        working-directory: app',
          `        timeout-minutes: ${REFRESH_MINUTES}`,
          '        env:',
          '          STORE: \\.\\./store',
          '          PRICES: packages/data/prices',
          '        run: \\|',
        ].join('\n')}\n`,
      ),
    );
    expect(store.indexOf('- name: Commit the closes')).toBeLessThan(store.indexOf(`- name: ${REFRESH}`));
    // The job's outputs, for the publish job: each is the refresh step's.
    expect(store).toContain(
      [
        '    outputs:',
        ...['refreshed', 'revised', 'ecb', 'dataset-line', 'ecb-line', 'sha'].map(
          (output) => `      ${output}: $\{{ steps.refresh.outputs.${output} }}`,
        ),
        '    permissions:\n',
      ].join('\n'),
    );
  });

  it('uploads one artefact, the prices folder kept one day, only after the refresh found it changed', () => {
    expect(store.match(/upload-artifact/g)).toHaveLength(1);
    const upload = step(store, 'Keep the prices folder for the publish job');
    expect(upload).toBe(
      [
        `        if: $\{{ !cancelled() && steps.refresh.outputs.refreshed == 'true' }}`,
        `        timeout-minutes: ${UPLOAD_MINUTES}`,
        `        uses: ${UPLOAD}`,
        '        with:',
        '          name: prices',
        '          path: app/packages/data/prices',
        '          retention-days: 1',
        '          if-no-files-found: error\n',
      ].join('\n'),
    );
    // The append job's last step: nothing after it can add a file to the folder.
    expect(APPEND.trimEnd().endsWith(upload.trimEnd())).toBe(true);
  });

  it('publishes from a second job with no permissions, after a refresh that wrote the dataset and the rates', () => {
    expect(store.indexOf('\n  append:\n')).toBeLessThan(store.indexOf('\n  publish:\n'));
    // The ECB condition is the only guard: an artefact whose rates were not all rewritten is never published.
    expect(PUBLISH).toMatch(
      new RegExp(
        `^${[
          '  publish:',
          '    needs: append',
          String.raw`    if: \$\{\{ !cancelled\(\) && needs\.append\.outputs\.refreshed == 'true' && needs\.append\.outputs\.ecb == 'true' \}\}`,
          '    runs-on: ubuntu-24.04',
          '    timeout-minutes: 5',
          String.raw`    permissions: \{\}`,
          '    steps:',
          `      - uses: ${DOWNLOAD.replaceAll(/[.#]/g, '\\$&')}`,
          '        with:',
          '          name: prices',
          '          path: prices',
          '      - name: Refuse an entry outside the published names',
        ].join('\n')}\n`,
      ),
    );
    // No repository code, no install and no toolchain on the runner that holds the token.
    expect(PUBLISH).not.toMatch(/\bpnpm\b|\bnode\b|setup-node|tools\//);
  });

  it('refuses a stray entry in the artefact with the refresh step’s own expression', () => {
    const expression = (text: string, folder: string) =>
      /find (\S+) (-mindepth 1 -regextype posix-extended ! \\\( -type f -regex .* \\\)) \| wc -l/
        .exec(text)
        ?.slice(1)
        .map((part) => part.replace(folder, 'FOLDER'));
    const strays = step(PUBLISH, 'Refuse an entry outside the published names');
    expect(expression(strays, 'prices')).toEqual(expression(script(step(store, REFRESH)), '"$PRICES"'));
    expect(strays).toContain('echo "publish refused: $strays entries outside the published names"; exit 1;');
    expect(strays).not.toContain('secrets.');
    expect(PUBLISH.indexOf(strays)).toBeLessThan(PUBLISH.indexOf(`uses: ${CHECKOUT}`));
  });

  it('checks out this repository at the commit the refresh read, keeping no credential', () => {
    expect(PUBLISH).toContain(
      [
        `      - uses: ${CHECKOUT}`,
        '        with:',
        '          repository: dennisfsilva/proof-of-calm',
        `          ref: $\{{ needs.append.outputs.sha }}`,
        '          path: app',
        '          persist-credentials: false',
        `      - name: ${PROPOSE}\n`,
      ].join('\n'),
    );
  });

  it('gives the token to the propose step alone, through its env, with every input passed the same way', () => {
    const propose = step(PUBLISH, PROPOSE);
    expect(propose).toMatch(
      new RegExp(
        `^${[
          '        env:',
          String.raw`          GH_TOKEN: \$\{\{ secrets\.DATA_PR_TOKEN \}\}`,
          '          REPO: dennisfsilva/proof-of-calm',
          String.raw`          REMOTE: https://github\.com/dennisfsilva/proof-of-calm\.git`,
          ...['sha', 'revised', 'dataset-line', 'ecb-line'].map(
            (output) =>
              `          ${output.toUpperCase().replace('-', '_')}: \\$\\{\\{ needs\\.append\\.outputs\\.${output} \\}\\}`,
          ),
          String.raw`          RUN_ID: \$\{\{ github\.run_id \}\}`,
          String.raw`        run: \|`,
        ].join('\n')}\n`,
      ),
    );
    const run = script(propose);
    expect(run).not.toContain('$' + '{{');
    expect(run.split('\n')[0]).toBe('          set -euo pipefail');
    expect(run).not.toMatch(/set -[a-z]*x/);
    // Hooks off for every git call, all of which go through one function; the token only in the emptiness test.
    expect(run.match(/\bgit\b.*/g)).toEqual([
      `git -C app -c core.hooksPath=/dev/null -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"; }`,
    ]);
    expect(run.match(/GH_TOKEN.*/g)).toEqual([
      'GH_TOKEN:-}" ]; then echo "::notice::publish: no token, $changed files changed"; exit 0; fi',
    ]);
    expect(PUBLISH.trimEnd().endsWith(propose.trimEnd())).toBe(true);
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
    expect(minutes(ecb, 8)).toBe(ECB_MINUTES);
    expect(dry.indexOf(STEPS['data-dry.yml'][1])).toBeLessThan(dry.indexOf("Read the ECB's reference rates"));
  });

  it('mirrors the refresh step on the seeded store into a temporary folder, and uploads nothing', () => {
    expect(script(step(dry, REFRESH))).toBe(script(step(store, REFRESH)));
    expect(script(step(dry, REFRESH))).not.toBe('');
    expect(step(dry, REFRESH)).toMatch(
      new RegExp(
        `^${[
          `        if: \\$\\{\\{ !cancelled\\(\\) && steps\\.install\\.outcome == 'success' \\}\\}`,
          `        timeout-minutes: ${REFRESH_MINUTES}`,
          '        env:',
          '          STORE: \\$\\{\\{ runner\\.temp \\}\\}/store',
          '          PRICES: \\$\\{\\{ runner\\.temp \\}\\}/prices',
          '        run: \\|',
        ].join('\n')}\n`,
      ),
    );
    expect(dry.indexOf(STEPS['data-dry.yml'][1])).toBeLessThan(dry.indexOf(`- name: ${REFRESH}`));
    expect(dry).not.toMatch(/upload-artifact|^ {4}outputs:/m);
  });
});
