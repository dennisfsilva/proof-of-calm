# The daily job

The daily job appends each exchange's daily closes of every pair in `pairs.json`, EUR and USD, to
the private store, `closes/<exchange>/<COIN>-<QUOTE>.csv` (`README.md`, The store). ADR-0036's
Reading of 2026-11-27 covers what it reads and keeps; ADR-0058 covers where it runs and how it
reaches the store; ADR-0037 covers the schedule and the gaps a missed day leaves.

```
node --import ./tools/data/hooks.ts tools/data/daily.ts --store <dir> [--dry] [--today YYYY-MM-DD] [--marks <dir>] [--exchange <name>]...
```

`--marks` names the folder of the day's marks (The day guard, below); without it the job keeps none.

`--exchange` names one exchange, `bitstamp`, `kraken` or `coinbase`, and repeats; the job then runs
only those, each once and in `ORDER` (Windows, below) whatever their order on the command line.
Without it the job runs every exchange.

`--store` is a folder outside this repository: `guard.ts` refuses one inside it however the path
is written (as it is, through a junction or symlink, or through a loopback share such as
`\\localhost\P$\`) and whichever checkout the job runs from, by comparing the device and inode of the
store's nearest existing folder and its ancestors with those of every working tree of the repository:
the checkout, the main working tree and each linked worktree, read from git's records under `.git`
(a listed worktree whose folder is gone is skipped; a checkout without readable records refuses). `--today` names the UTC day the windows count from; without
it the job reads the clock once, at its start, for the windows. The readers read the real clock only
to bound a window: Kraken's drops the running candle, and Bitstamp's refuses a window whose day is not
yesterday, or the day before yesterday in the first 8 minutes after 00:00 UTC (Windows). So a
`--today` in the past fails every Bitstamp pair, except a `--today` of yesterday in those 8 minutes.

## Where it runs

Every day on a schedule at 01:17 UTC, which GitHub can start hours late (ADR-0036, the Reading of
2026-12-03 on the pin's margin), and by a dispatch that takes no inputs, in the private repository
dennisfsilva/proof-of-calm-closes. Its workflow is a byte-for-byte copy of
`tools/data/closes-store.yml`. The job checks out its own repository into `store/` and this
repository's `main` into `app/` with no credential kept, fails at its first step while the two
copies differ (`cmp`), installs the tools package, pins the UTC day into `DAY` (`Pin the UTC day both
daily steps read`), looks up each exchange's mark of that day in the private repository's Actions
cache (The day guard, below), runs the daily job with `--store ../store --today "$DAY" --marks
../marks` in two steps, `Append Bitstamp's closes` with `--exchange bitstamp`, then `Append Kraken's
closes` with `--exchange kraken --exchange coinbase` (so `coinbase: off` still prints), each followed
by the step that saves that exchange's new mark, and then commits the store's files, `closes/<exchange>/*.csv` and never the `.tmp` file a killed write
leaves (`store.ts`), as `github-actions[bot]`, in one commit per exchange that changed, Bitstamp's
first with the message `data: bitstamp closes of <UTC date>`, then Kraken's (`data: kraken closes of
<UTC date>`). An exchange with no such file, tracked or new (a fresh store, or a first run in which
every one of its pairs failed), gets no commit and does not stop the other exchange's.

After a commit step that passed (and the install with it), the step `Write the dataset and the rates`
runs, with no secret and a 3-minute timeout, in `app/`: `dataset.ts --store ../store --out
packages/data/prices`, then `ecb.ts --out packages/data/prices`, then, once the rates are written,
`dataset.ts` again, so a coin Kraken lists in US dollars only takes the day's new rate (`README.md`,
Dataset and ECB; ADR-0036, Reading of 2026-12-04), on the `main` commit the job checked out. It
prints only each writer's line after matching it against its closed pattern, both dataset lines
included, and fails without printing a line outside it. It then refuses, by a count, any entry
in the folder other than a regular file named `<COIN>-EUR.json`, `EUR-USD.json`, `EUR-GBP.json`,
`EUR-CHF.json` or `index.json`. It sets the job's outputs: `refreshed` (`true` when a file there
changed), `revised` (the sum of both dataset lines' counts), `ecb` (`true` when the rates were written),
`dataset-line` (the second dataset line, or the first when the rates were not written), `ecb-line` and `sha`, the `main` commit it read. When the folder changed, the next step,
with a 2-minute timeout (97 files, 11 MB on 2026-12-03), uploads it as the run's one artifact,
`prices`, kept 1 day: the published files only, nothing else
from the store. A failed ECB read fails the step after its outputs are set, and the dataset still goes
up, but nothing is published that day: `ecb` is `false`, so the publish job does not run (The data
pull request); a refused dataset stops the step before anything is uploaded.

Decision D6 (#579): the daily step is split per exchange, so a slow Bitstamp no longer cuts Kraken
short. Bitstamp's step has its own 8-minute timeout, the length its midnight allowance is pinned to
(Windows), Kraken's step 10 minutes, the refresh step 3, the upload 2 and the job 41, which leaves 5 minutes
for the checkouts, the install and the commit and 13 for the pin step's wait of up to 750 seconds (The day guard). A step timeout fails
that step without cancelling the job (GitHub's runner marks the step failed), so Kraken's step and the
commit step still run after Bitstamp's step timed out or failed, and the commit step keeps what a slow
or failed step wrote. Kraken's step and the commit step both need the install step to have passed, and
with it the `cmp`, so a copy that differs reads and commits nothing. The commit step runs after a
failed pair too, so the other pairs' closes are kept.

A cancel, by hand or by the job's 41-minute timeout (GitHub cancels a job that reaches its
`timeout-minutes`), stops the running step: GitHub's runner sends it SIGINT, then SIGTERM 7.5 seconds
later, and kills it 2.5 seconds after that. The steps whose condition holds on a cancel then run: the
two mark saves and the commit step, whose condition is `always()` with the install passed, so the
commit step commits and pushes the closes the daily steps wrote. Kraken's step, the refresh step and
the upload do not run after a cancel (`!cancelled()`).
A store write is a temporary file renamed (`store.ts`) and the commit stages only `.csv` files, so a
step stopped mid-write leaves only finished files to commit. GitHub ends everything still running
5 minutes after the cancel; the commit step's own timeout is 3 minutes, and each mark save took about
a second in the private run 47132176408 of 2026-12-03, so both saves and the commit fit in that run's
timings (`workflow.test.ts`). A force-cancel (GitHub's REST endpoint, which ignores `always()`) or a lost
runner runs none of them: the closes read that run are lost, and with them Bitstamp's day, which a
rerun meets as read once Bitstamp's mark was saved before Kraken's step. So no session cancels a
running private job, and none force-cancels it. No session reruns a run of the private job, whatever
its result: a red run is reported, and what it left unread waits for the next scheduled run (01:17
UTC), whose Kraken window holds Kraken's missed days; Bitstamp's window holds only yesterday, so a
Bitstamp day a run missed is not read again (Windows). After a lost runner or a force-cancel, no session dispatches the job that UTC day either: a
run whose Bitstamp mark was not saved would read Bitstamp's delivered pairs again. A session dispatches the job only before 23:30 UTC, while no run
of it is in progress or queued, and only once both of that UTC day's marks,
`closes-read-bitstamp-<day>` and `closes-read-kraken-<day>`, are in the private repository's Actions
cache: a run that pins that day reads no exchange. A dispatch closer to midnight can pin the next
day, and so can a run queued behind another (concurrency group `closes-store`) or a scheduled run
that GitHub starts late (ADR-0036, the Reading of 2026-12-03 on the pin's margin): the pin step runs
after the checkouts, the setup and the install, and with 120 seconds or less left in the UTC day, or
less than 630 seconds past midnight, it sleeps until 00:10:30 UTC and then pins the day (The day
guard). That day's marks do not exist yet, so the run can read both exchanges.

A push to the private repository
after the job's checkout (a backfill, `backfill.md`, or the copy of a changed workflow) makes the job's
push rejected; the commit step then pulls with rebase and pushes again, up to 3 times 10 seconds
apart, and fails after the last try, so the run is red for the owner and the day's closes, committed
only on the runner, are not lost unseen. A rebase that conflicts only on files under `closes/kraken/`
(a backfill that wrote the same Kraken day) skips Kraken's commit, whose day the next run's 720-day
window reads again, and goes on pushing, so Bitstamp's day, which cannot be read again (ADR-0036's
Reading of 2026-11-23), reaches the store; the step still fails at the end, so the owner sees that a
Kraken day was dropped. A conflict on any other file aborts the rebase and fails the step at once;
nothing with a conflict marker is ever committed. Its only cache is the day's marks, and its only
artifact the prices folder (above).

The copy rule: when a merged pull request changes `tools/data/closes-store.yml`, the session copies
it into the private repository the same day, with git from a clone under `P:\dev\sandbox` (ADR-0058,
Decision 2), since the job fails while the two differ and that day's closes become a gap. It writes the
merged blob from `git show`, never a working-tree file whose line endings `core.autocrlf` may have
changed, and checks before the push that the private commit's blob id for the file equals main's.

## The day guard

The job reads each exchange at most once a UTC day (ADR-0036, Reading of 2026-12-03). Before an
exchange's first request it turns the exchange away, printing `<exchange>: <yesterday> already read`
and sending nothing, when either holds:

- the store holds a close dated yesterday (the `--today` day's yesterday) in any pair's file of that
  exchange or of an exchange that runs after it in `ORDER`, so a rerun after Kraken's step never reads
  Bitstamp again and makes the day two-source; a file it cannot read holds no close for this check;
- its mark is in the `--marks` folder: an empty file `<exchange>-<yesterday>`, which holds a date and
  no value.

The job writes the mark at the exchange's first delivered answer, before any store file, and once per
run. A delivered answer marks the day: a read pair, or a 200 answer the reader refuses as
`malformed`, whose body may hold the closes. An HTTP error status, a rate limit, an error body
(Kraken's `error` array, Bitstamp's error object), a timeout or a network failure carries no candle
and leaves the day open, so a later run that day may read the exchange again, but only while no pair
of that exchange has delivered: the day is the exchange's, and once one pair has delivered, no pair of
that exchange is read again that day, whether it failed before or after the first delivered answer
(ADR-0036, Reading of 2026-12-03). A mark it cannot
write prints `<exchange>: mark not written`, makes the exit code 1 and leaves the run
reading. In the private workflow the step pinned before Bitstamp's gives both daily steps the same
`--today`, so a run that crosses midnight keeps one day. With 120 seconds or less left in the UTC day,
or less than 630 seconds past midnight, that step first sleeps until 00:10:30 UTC, at most 750
seconds, and then pins the day, so it pins no day between 23:58:00 and 00:10:30 UTC. A run that pins
the new day reads the day that closed at midnight only from 00:10:30 UTC on: neither exchange's API
reference, nor Kraken's support search for "OHLC" on 2026-12-03, states when a daily candle is final
(Bitstamp's support pages could not be read that day), and an answer of Bitstamp's that holds no
candle of that day marks the day all the same, so Bitstamp's close of it would never be read
(ADR-0036, the Reading of
2026-12-03 on the pin's margin). A run that pins the running day has more than 2 minutes for the two
cache restores between that step and Bitstamp's (under a second each in the private run 47132176408
of 2026-12-03), so while they take less than that, Bitstamp's step does not start after midnight on
the day before, when its pairs read after 00:08 UTC would be refused `out of window` (Windows) while
the earlier ones had marked the day. The marks live in the private repository's
Actions cache, one key per exchange and day, `closes-read-<exchange>-<DAY>`: `actions/cache/restore`
puts a mark saved earlier that day into `marks/` before the daily steps, and `actions/cache/save`
keeps a new one right after the exchange's own step, whatever that step's result, so a commit or
push that fails afterwards leaves the day read, and a rerun or a second dispatch that pins the same
UTC day reads nothing; one that pins the next day reads that day's exchanges (Where it runs). The
cache, not a commit, holds the mark because the cache entry is written whether or not the store's
push succeeds. Besides an open day, a later run that day can read a delivered day again whenever no
mark of it reached the cache and the store holds no close that turns the exchange away (above), for
example when its answer was lost before its mark was written (a step killed between the answer and
the write), when its mark could not be written (`<exchange>: mark not written`) or was not saved to
the cache, or when its mark was lost with a lost runner or a force-cancel. A session starts no such
run: it dispatches only once both of the day's marks are cached (Where it runs, above).

## Windows

| Exchange | From | To | Why |
|---|---|---|---|
| Kraken | today minus 720 days | yesterday | every complete day of the endpoint's latest 720 candles, so the first run fills Kraken's last two years and a missed day heals on the next run |
| Bitstamp | yesterday | yesterday | yesterday's close only, with no catch-up (ADR-0036, Reading of 2026-11-23), so its store starts from the day before the job's first run, and nothing older is read (ADR-0036, Reading of 2026-11-27 on Bitstamp's first run); the reader reads the window's day only when the real clock puts it at yesterday, or at the day before yesterday while that clock is less than Bitstamp's daily step's 8-minute timeout past 00:00 UTC (`MIDNIGHT_ALLOWANCE_MINUTES` in `sources/bitstamp.ts`, pinned to the step by `workflow.test.ts`), the longest a step started before midnight can still be reading, and refuses any other window as a failure |
| Coinbase | none | none | off until it consents in writing (ADR-0036); no request |

The exchanges run in a fixed order, `ORDER` in `daily.ts`: Bitstamp first, since its day cannot be
read again, then Kraken, whose window heals a missed day, then Coinbase (off); `--exchange` leaves
out the ones it does not name and keeps this order. For each exchange and
each quote, EUR then USD, the job reads each pair's stored rows, asks the reader for the window,
merges with `mergeAppend` and writes the file only when it gained rows, never under `--dry`. A store
file the job cannot use (malformed, say with a merge-conflict marker, or one that cannot be read or
written) fails that pair only: its refusal is printed, the pair counts as failed, unread when the read
failed, and the run goes on with the next pair and the next exchange, so one bad file never costs a
later pair's day, Bitstamp's above all. Any other error stops the run. Each
exchange's requests go through one pacer for the whole run (`pace.ts`): one request a second, each
with its own 30-second timeout; a try that times out is not retried (the pacer retries only a
rate-limited answer). Whether 3 pairs in a row refused as `unreachable` stop an exchange is `HEALS`
in `daily.ts`, beside the windows. Kraken heals: after its third, across both quotes, the job stops
it, its remaining pairs count as failed, unread, so an outage costs about 90 seconds instead of one
timeout per pair, and the missed day returns with the next run's window. Bitstamp does not: its day
cannot be read again, so each unreachable pair fails on its own and its remaining pairs are still
read, and a short network blip costs only the pairs it hit.

A daily candle without trades is no close (ADR-0036, Reading of 2026-12-01). On such a day an
exchange repeats the previous close: Bitstamp's candle has volume zero (`"0"` or `"0.00000000"`,
compared as a decimal), Kraken's a trade count of 0, the last entry of its candle. The readers leave
that candle out and return the day as quiet, so the store keeps no row for it, and the job counts it
as `quiet`: an answer, never a failure. A quiet pair is not refused, so it never counts as failed or
as one of the 3 unreachable pairs that stop Kraken, and it does not change the exit code; the commit
step commits the exchange's other pairs as on any day (Where it runs). For
Bitstamp a quiet pair is one quiet day, yesterday; for Kraken each quiet day of its 720-day window
counts, so the same days are counted again on every run. Rows stored before the rule for such days
stay in the private store until the reference closes' work (#579) drops them.

The worst case is a whole-day Bitstamp outage. A timed-out try takes its 30 seconds and the next
slot has already passed, so each pair costs about 30 seconds, and Bitstamp's 121 pairs (64 coins,
most with EUR and USD) take about 121 × 30 s ≈ 61 minutes, more than its step's 8. Bitstamp's step
then times out about 16 pairs in; Kraken's step runs with its own 10 minutes, and the commit step
commits the files both steps finished. A healthy run reads a pair in about a second: the dry run of
2026-12-01 with 134 Bitstamp pairs (`.github/workflows/data-dry.yml`, run 46558928572) read 328
pairs, those and Kraken's 194, in 5 min 26 s; the pairs now number 315, Bitstamp's 121 and Kraken's
194. Before the split (Decision D6, Where it runs) a partial outage of only about 5 Bitstamp pairs,
30 seconds each instead of about one, cut Kraken short in the shared 8 minutes (5 × 30 s + 310 × 1 s);
now a Bitstamp outage of any length costs Bitstamp's step only, and Kraken's 194 pairs, about
3.5 minutes, fit its 10 with room for the 3 unreachable pairs that stop it (about 90 seconds). A Kraken
day cut short still heals with the next day's run. Bitstamp's step stays at 8 minutes: a longer step
would widen its midnight allowance, which is that step's timeout.

## Output

Every line, on stdout and stderr and on every error path, is one of these; nothing it prints is a
close, a price or an exchange's response:

| Line | Stream | When |
|---|---|---|
| `<exchange> <QUOTE>: <n> pairs, <a> added, <r> revised, <f> failed, <q> quiet` | stdout | after each exchange and quote; `quiet` counts the days left out for no trades (Windows, above); ` (dry: nothing written)` follows under `--dry` |
| `coinbase: off` | stdout | the exchange with no reader, when the run includes it |
| `<exchange>: <YYYY-MM-DD> already read` | stdout | the day guard turned the exchange away, before any request (The day guard, above) |
| `<exchange>: mark not written` | stderr | the exchange delivered an answer (The day guard, above) but its mark could not be written; the run goes on and exits 1 |
| `refused: <exchange> <symbol> <status>` | stderr | a reader's refusal (`README.md`, Output), and the pair counts as failed |
| `refused: <exchange> <symbol> unexpected error` | stderr | any other error of a reader, and the pair counts as failed |
| `kraken: stopped after 3 unreachable` | stderr | after Kraken's third pair in a row refused as `unreachable`: its remaining pairs count as failed, unread; Bitstamp never stops |
| `refused: closes/<exchange>/<COIN>-<QUOTE>.csv <reason>` | stderr | a store file that is malformed or cannot be read or written: the pair counts as failed and the run goes on |
| `daily refused: usage` | stderr | a missing `--store`, an unknown flag or argument, a `--today` that is not a date, an `--exchange` that names no exchange |
| `daily refused: --store is inside this repository` | stderr | the guard's refusal, before any request |
| `daily refused: --store is not a folder` | stderr | before any request |
| `daily refused: unexpected error` | stderr | anything else, a module that fails to load and an uncaught error among them |

The exit code is 0 when every pair of the exchanges run was read and nothing was refused, and 1
otherwise; each of the two daily steps has its own.

The refresh step prints the dataset's and the ECB's lines (`README.md`, Dataset and ECB), each only
after it matched its closed pattern, the writers' own refusals on stderr, and its own refusals:
`refresh refused: the dataset's line is outside its closed set`, `refresh refused: the ECB's line is
outside its closed set` and `refresh refused: <n> entries outside the published names`.

## The data pull request

The private workflow's second job, `publish` (ADR-0059, Decisions 4 to 8), runs after the first one
unless the run was cancelled, and only when the refresh set `refreshed` and `ecb` to `true`. The ECB
condition is the only guard against a half-written folder: `tools/data/ecb.ts` writes its three rate
files one after another, and the published-days check compares no rate or `index.json` content.
The job runs on a fresh runner with `permissions: {}` and a 5-minute timeout. It downloads the
`prices` artifact, refuses by the refresh step's count any entry other than a regular file with a
published name, and checks out this repository at the `main` commit the refresh read, keeping no
credential. One step, the only one given the secret `DATA_PR_TOKEN` (`docs/SECURITY.md` §8), uses
git with hooks off and gh from the runner image, and no pnpm, node or script of this repository. It:

1. refuses unless `sha` is a full commit id equal to the checkout's;
2. replaces the checkout's `packages/data/prices` with the artifact, and ends with
   `publish: unchanged` when nothing differs;
3. without the token, ends with `::notice::publish: no token, <n> files changed` before any request;
4. commits as the owner's noreply address, with the subject
   `chore(data): update the reference closes through <L> and the ECB's rates through <R>`, L the last
   close day in `index.json` and R the ECB line's last day, refusing either when it is not a date;
5. finds the open pull request from this repository whose head is data/closes, ignoring a fork's,
   and ends with `publish: no change since #<n>` when that branch already holds the same folder;
   otherwise it disables that pull request's auto-merge and refuses while it stays armed;
6. pushes to data/closes with a lease on the commit it read there (none when the branch is absent),
   the token reaching git only through gh's credential helper, and ends with
   `publish refused: the push was rejected` when the branch moved meanwhile;
7. with no open pull request, opens one labelled `bot` and titled with the commit's subject, its body
   the dataset's and the ECB's lines in one fenced block, each only when it matches its closed
   pattern, the private run's id and one sentence pointing to `packages/data/DATA-LICENSE.md`, and
   prints `publish: #<n> opened`; with one open, sets its title to the new subject and prints
   `publish: #<n> updated`;
8. with a revised close, or a pull request already labelled `needs-owner`, labels it `needs-owner`
   and prints `publish: #<n> waits for the owner, <r> revised`; otherwise it arms auto-merge by
   rebase on the pushed commit and prints `publish: auto-merge armed on #<n>`, or
   `::notice::publish: auto-merge refused on #<n>; #<n> waits for the owner` and exits 0 when the
   repository refuses it.

Its other refusals print `publish refused: <reason>` and fail the job. Without the owner's token, a
run that changes the folder ends at step 3 (ADR-0059, The owner's item); the token exists since
2026-12-10 (`docs/SECURITY.md` §8).
`publish-step.test.ts` runs the step's script against a bare repository and a stub gh, and
`workflow.test.ts` holds the job to its pins, its permissions and its one secret.

## The dry run

`.github/workflows/data-dry.yml` is a branch's evidence for a change to `tools/data` (ADR-0058,
Decision 4): on a push to a branch other than `main` that changes `tools/data/**` or the workflow
itself, and by dispatch, it runs the job with `--dry`, with `contents: read`, no secret, no cache and
no artifact, and sends no request to an exchange (ADR-0036, Reading of 2026-12-03). Its first step
points every host the readers name (`sources/*.ts`) at `0.0.0.0` and `::` in `/etc/hosts` and checks
that they resolve to nothing else, so a guard bug fails the run instead of reading. It pins the UTC
day as the private workflow does, seeds a store under the runner's temporary folder with a synthetic
close of 1 dated that day's yesterday for Bitstamp and Kraken, never a real price or a recorded
answer, and runs the private workflow's two daily steps on it with `--today "$DAY" --dry`, their
`--exchange` flags, timeouts and conditions; its job gets 41 minutes: the daily steps' 8 and 10, 2
for its dry read of the ECB's rates (`tools/data/README.md`, ECB), 3 for the refresh step, and the
private job's 5 for the setup and 13 for the pin step's wait. It passes no `--marks` and has no mark
steps, since it writes no cache. The guard turns both exchanges away, so its log holds
`bitstamp: <yesterday> already read`, `kraken: <yesterday> already read` and `coinbase: off` from the
job. After the ECB's dry read it runs the refresh step's script unchanged on the seeded store, its
output folder under the runner's temporary folder: it writes the synthetic dataset, reads the ECB
and writes the dataset again, prints the three closed lines (two dataset lines and the ECB's), checks the published names, uploads nothing and sets no job output
(`workflow.test.ts` holds the two files to the same calls and the same refresh script, and the dry run
to its seed and its blocked hosts). A workflow that is not on `main` cannot be dispatched, so a branch proves itself by
its push run, named by its run id in the pull request. A branch cut before ADR-0036's Reading of
2026-12-03 merged runs its own older copy, which reads every pair, so it is rebased on `main` before
any push, and the dry run is never dispatched on it.
