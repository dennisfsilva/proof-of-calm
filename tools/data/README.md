# tools/data

The reference-close pipeline (ADR-0036, Reading of 2026-11-27): it reads each exchange's daily
closes, keeps them in a private store and computes the reference closes from them. The store lives
in the private repository dennisfsilva/proof-of-calm-closes, never in this one; ADR-0058 owns how
the pipeline reaches it. The reference closes it computes are published in `packages/data/prices`
since #673 (`PUBLISH.repository` and `PUBLISH.krakenOnly` on, ADR-0036's Reading of 2026-12-01;
`packages/data/README.md`). No exchange's close of a day with more than one source, and no Kraken
file, candle, volume or trade, enters this repository; a Kraken-only day holds Kraken's own close,
published and credited to Kraken on its yes of 2026-11-27 (ADR-0036's Reading of 2026-11-30). The
tests use synthetic values.

## Running

A `tools/data` entry runs under plain Node with the resolve hook loaded first, from the repository
root: `node --import ./tools/data/hooks.ts tools/data/<entry>.ts`. `packages/core` and
`packages/data` import their own files without an extension (`./constants`), which Node's type
stripping does not resolve; `hooks.ts` maps such a specifier, from an importer under `packages/` or
`tools/data/`, to its `.ts` file or a folder's `index.ts` when that file exists there, and leaves
every other specifier to Node. It uses Node's `module.registerHooks` (synchronous, in-thread,
release candidate since Node 24.13.1), so no dependency is added. `hooks.test.ts` runs
`hooks.fixture.ts` through it. Outside `tools/data`, apps/mobile's `check:export` loads it too, for
`packages/data`'s imports (`apps/mobile/package.json`, #680).

## The store

`store.ts` reads and writes one CSV per exchange and pair under the store's folder,
`closes/<exchange>/<COIN>-<QUOTE>.csv`: the header `date,close`, then one row per UTC day, dates
ascending and each once, closes plain decimal strings above zero. A file is checked by
`StoreRowsSchema` (`packages/data/src/schema.ts`) when it is read and before it is written; a pair
with no file starts empty, and a write goes through a temporary file renamed over the old one.
Lines end in LF: a line ending in CR LF is refused as malformed, so the private repository holds a
`.gitattributes` with `*.csv text eol=lf` (2026-11-27, after Git for Windows' default
`core.autocrlf=true` had written CR LF into a local clone).

On 2026-12-01 the store's quiet rows went (ADR-0036's Readings of 2026-12-01, D4): Bitstamp's 57 rows
of 2026-11-26 to 2026-11-29 that could not be shown to be trading days were dropped (50 first days and
7 repeats of the day before), and Kraken's files were rebuilt from its API window (`daily.ts`) and its
archive (`kraken-bulk.ts`), with 0 closes changed and 0 dates removed. Private commits c426e06 and
6546f66.

The merge rule (`mergeAppend`): a new date is added; a new row for a stored date with another close
is a revision, so the stored close stays and the revision is only counted; the same close written
another way (`1.5` and `1.50`) is neither. The counts of added and revised rows are what a run
reports.

## The pairs

`pairs.json` names, per coin of `packages/content/coins.json`, each exchange's symbol of its EUR and
USD spot pairs, one line per coin (Biome wraps the one that passes 120 characters); `pairs.ts` loads
it through a zod schema. Read on 2026-11-30 (the first review, `packages/content/README.md`) from the exchanges' public listings, which hold no
prices; on 2026-12-01 the Bitstamp pairs of CC, QNT, WLD and XTZ, and one pair each of MNT, MON,
MORPHO, VVV, WLFI, ZEC and ZRO, were added by hand as `tools/catalogue/overrides.json` confirms
them (ADR-0052, Reading of 2026-12-01):

| Exchange | Listing | Symbol | Pairs |
|---|---|---|---|
| Kraken | `https://api.kraken.com/0/public/AssetPairs` | `altname` (`XBTEUR`) | 194 pairs for all 101 coins: EUR and USD, USD only for DCR, FF, LIT, NEXO, OKB, PEARL, PIEVERSE and STABLE; status online |
| Bitstamp | `https://www.bitstamp.net/api/v2/trading-pairs-info/` | `url_symbol` (`btceur`) | 121 pairs for 64 coins: EUR and USD, USD only for MNT, MON, VVV, WLFI, ZEC and ZRO, EUR only for MORPHO; trading enabled |
| Coinbase | none | none | none |

On 2026-12-02 Bitstamp's LIT is Lighter: `https://www.bitstamp.net/api/v2/currencies/` names LIT
Lighter on the ethereum network, and `https://www.bitstamp.net/api/v2/trading-pairs-info/` describes
`liteur` as Lighter / Euro and `litusd` as Lighter / U.S. dollar. The dataset still leaves out
Bitstamp-only days (#579, A2), and it takes none of Bitstamp's LIT closes: a coin Kraken lists in US
dollars only reads Kraken's USD pair alone (Reference; ADR-0036, Reading of 2026-12-04).

Coinbase stays off until it consents in writing (ADR-0036, the Reading of Coinbase's terms): no
agent reads its endpoints, `pairs.json` has no Coinbase entry, and its reader stays `null`.

`sources/source.ts` holds the `Source` type of a reader that takes `fetch`, `sleep`, `now` and
`timeout` from its caller, and `sources/index.ts` holds `SOURCES`, one reader per exchange. Each reader sends a plain GET with no header of its own:

| Reader | Endpoint | What it returns |
|---|---|---|
| `sources/kraken.ts` | `https://api.kraken.com/0/public/OHLC`, `interval=1440`, `since` the day before `from` | every complete day from `from` to `to` among the endpoint's latest 720 candles, the last (running) candle dropped and nothing dated today (UTC); a candle with no trades is left out as quiet (`daily.md`, Windows) |
| `sources/bitstamp.ts` | `https://www.bitstamp.net/api/v2/ohlc/<url_symbol>/`, `step=86400`, `limit=1`, `start` the window's day, `exclude_current_candle=true` | the close of the window's one day (UTC), which must be yesterday by the real clock, or the day before only while that clock is less than `MIDNIGHT_ALLOWANCE_MINUTES`, Bitstamp's daily step's timeout (`daily.md`, Where it runs), past 00:00 UTC, for a step that passed midnight after it started; any other window is refused unread as `out of window`, so there is no catch-up (ADR-0036, Reading of 2026-11-23) and the first run reads the previous day's candle and nothing older (its Reading of 2026-11-27 on Bitstamp's first run); a candle of volume zero, a day without trades, is left out as quiet (`daily.md`, Windows) |

A close is kept as the exact decimal string the exchange sent; exponent notation is converted by
moving its digits, and a JSON number, which has already become a float, is refused. `pace.ts` wraps
one exchange's io for a whole run: at least `minMs` between two requests (1,000 ms: Kraken asks for
one a second per address), and on HTTP 429 or Kraken's `EAPI:Rate limit exceeded` (or
`EGeneral:Too many requests`) it waits 2, 4 and
8 times `minMs` before the next try, giving up with `RateLimited` after the fourth. Each try carries
its own 30-second timeout (`REQUEST_TIMEOUT_MS`), made from the io's `timeout` when the try is sent,
so waiting for a slot or backing off never counts against it. The readers set no timeout of their
own, so every source's io goes through `pace()`, and the real io's `timeout` is `AbortSignal.timeout`.

## Output

Every line a `tools/data` command prints, on stdout and stderr and on every error path, comes from a
closed set holding names, dates, statuses and whole-number counts only: never a close, a price or an
exchange's response. The store's errors name the store-relative file and, when the file system
fails, its error code, and nothing else: "refused: closes/kraken/BTC-EUR.csv is malformed",
"refused: closes/kraken/BTC-EUR.csv cannot be written (ENOTDIR)". A reader throws an `Error` whose
message is printable as it is, with no cause attached: "refused: kraken XBTEUR <status>", the status
one of `rate limited`, `unreachable`, `http <code>`, `error` (the exchange answered an error),
`malformed` (a body that is not JSON, has another shape or holds a bad candle) or, from Bitstamp's
reader only, `out of window` (a window it may not read, before any request), and "refused: kraken
unknown pair" for a symbol outside the listings' shape, sent before any request. The daily job's day
guard adds "kraken: <date> already read", printed instead of any request; the full list is in
`daily.md`, Output.

## Daily job

`daily.ts` appends each exchange's closes of every pair to the store, reading each exchange at most
once a UTC day (`daily.md`, The day guard); it runs in the
private repository from a byte-for-byte copy of `closes-store.yml`, and `.github/workflows/data-dry.yml`
runs it dry on a branch on a seeded store, with the exchanges' hosts unreachable, so a branch sends no
request to an exchange. `guard.ts` refuses a store inside this repository. Its windows, the day guard,
output lines, exit codes and the copy rule: `daily.md`.

## Backfill

`backfill.ts --source kraken-bulk` fills the store's Kraken closes from Kraken's downloadable archive,
read by `kraken-bulk.ts`; it runs by hand outside CI, prints counts only, and `backfill.md` says how
to fetch, verify and extract the archive and run it.

## Reference

`reference.ts` computes the reference closes from the store's EUR rows by the rule
`packages/data/README.md` owns (Collected and computed): `referenceDay(date, closes)` gives one day
from each exchange's close of it, or `null` with none; `coinDays(rows, { krakenOnly })` gives a coin's
days, the union of its exchanges' dates, ascending. A day with one close is kept only when it is
Kraken's and `krakenOnly` is true (ADR-0036, Reading of 2026-11-30); a day where Bitstamp's is the only
close is always dropped, since Bitstamp was never asked about such days (its Reading of 2026-11-23).
A date no exchange has is a gap, never filled.

A coin Kraken lists in US dollars only (`pairs.json`: a Kraken USD pair and no Kraken EUR pair) takes
`convertedDays(rows, rates)` over Kraken's USD rows instead: each close divided by `rateOn(rates,
date)` (`packages/core/src/market/convert.ts`, the ECB's rate of the day or the last before it, at most
`RATE_CARRY_DAYS`), rounded half-even once to 10 significant figures and never fewer than 10
decimals, so the converted close times its rate gives Kraken's close back at its own decimals. Each
day says `sources: 1`, `only: "kraken"` and `from: "USD"`. No day dated after the rates' last day is
written, nor one no rate reaches; with no rates it gives none (ADR-0036, Reading of 2026-12-04).

`report.ts` says what the store holds, by hand and outside CI, from the repository root:
`node --import ./tools/data/hooks.ts tools/data/report.ts --store <dir>`. `guard.ts` refuses a store
inside this repository. It reads the EUR file of each pair in `pairs.json`, coin by coin, and no USD
file. Its lines (Output):

- per coin, `<COIN>: <first>..<last>, <n> days, <t> two-source from <date|none>, <k> kraken only,
  <b> bitstamp only, <g> gaps, <rk>/<rb> repeats`: the days either exchange holds from the first to
  the last, those both hold and the first of them, those only one holds, the days between with no
  close, and per exchange (Kraken, then Bitstamp) the rows whose close equals that exchange's stored
  close of the day before, the days without trades stored before ADR-0036's Reading of 2026-12-01.
  The counts describe the store, so a Bitstamp-only day is counted although `coinDays` drops it;
- `<COIN>: none` for a coin with no EUR row;
- at the end, `report: <c> coins with closes, <z> without`;
- on refusal, on stderr: `report refused: usage`, `report refused: --store is inside this
  repository`, `report refused: --store is not a folder` or `report refused: unexpected error`, or
  the store's own refusal of a file it cannot read (The store), which stops the run.

It exits 0 after the totals line and 1 on a refusal.

## Dataset

`dataset.ts` writes the public dataset from the store, from the repository root:
`node --import ./tools/data/hooks.ts tools/data/dataset.ts --store <dir> [--out <dir>] [--dry]`. The
store's daily job runs it after its commit (`daily.md`, Where it runs); a session runs it by hand as
ECB says. Both run it, then `ecb.ts`, then it again once the rates are written, so the converted days
the day's new rate reaches are written in the same refresh.
It reads the EUR files of `pairs.json` as `report.ts` does, computes each coin's days with
`coinDays(rows, { krakenOnly })`, the flag `PUBLISH.krakenOnly`; for a coin Kraken lists in US
dollars only it reads `closes/kraken/<COIN>-USD.csv` alone and, while that flag is on, computes
`convertedDays` (Reference) with the rates of `EUR-USD.json` in `--out` (none while that file is
missing). A coin Kraken lists in euros later, with a Kraken EUR and a Kraken USD pair, whose committed
`<COIN>-EUR.json` holds a day with `from: "USD"`, keeps converting its USD closes for the dates
before its first Kraken EUR close and takes its EUR closes from that date on, so its published
converted days never vanish; a committed converted day that a EUR close of its date now overlaps keeps
its committed row as a source kept (below). A coin with both pairs and no committed `from` day reads
its EUR files alone, so no coin listed in euros gains a converted day. It writes one `<COIN>-EUR.json` per
coin with at least one day, in the shape `DatasetSchema` checks, one day per line with LF line endings
and a final newline, then `index.json`, each coin with its first and last day (`DatasetIndexSchema`).
It leaves every other file in `--out` as it is and removes none. `--dry` computes
and prints, and writes nothing. The files' terms: `packages/data/DATA-LICENSE.md`.

Before any write, and on a dry run too, it reads each `<COIN>-EUR.json` already in `--out` (a missing
folder holds nothing) and compares every committed day with the new days. A day whose `sources`,
`only` or `from` would change keeps its committed row on every path, dry or not, and is counted as a source
kept: Kraken's close beside a published two-source mean would reveal Bitstamp's, so a published date
never moves between one and two sources, and no flag changes that (a run that passes the former
`--sources-change` is refused as usage). A changed close with the same `sources`, `only` and `from`, compared
as decimals (1.5 equals 1.50), is an exchange's revised close: it is written and counted; an equal one
keeps its committed text. New dates are written. A committed day that is no longer there (a removed
coin file's days included) stops the run with one line counting them, and nothing is written; no flag
lets a published day go (ADR-0036, Reading of 2026-12-03 on a published day's sources). A coin that
the committed `index.json` lists without its `<COIN>-EUR.json` stops the run with one line counting
such files, as an `index.json` that `DatasetIndexSchema` refuses does by name. A committed coin file
that `DatasetSchema` refuses stops the run, so a person restores such a file from its last commit in a
pull request, never deletes it, and the writer never overwrites or removes it. A folder with coin
files and no `index.json` is refused, and so is each coin file whose first or last day differs from
the committed `index.json` or that the index does not list, counted: a coin file cut by hand, or the
index deleted or edited with one, would otherwise let a refresh write the cut dates back with other
sources. These are the writer's own checks on the folder it reads, a working tree edited by hand
included.

An exit that takes a source out (ADR-0036, Reading of 2026-12-03 on a published day's sources) turns
`PUBLISH.repository` off before any published day is removed, and while it is on no pull request
removes a published day, a coin file or `index.json` by hand. The published-days check in `ci.yml`'s
verify job fails any pull request that breaks this rule. Published days that hold a source taken out
leave `main` only through the full exit, and the published-days check refuses a re-entered date that
any version of the history it reads holds with other sources (The published-days check).

`--out` defaults to the package's prices folder, where it writes only while `PUBLISH.repository` is
true; a dry run may name it whatever the flag. Any other folder inside this repository is refused, and
a folder outside it is allowed whatever the flags, so a session can try the writer on the real store.
`guard.ts` compares the folders by identity and refuses a store inside this repository. Its lines
(Output):

- `dataset: <n> coins, <d> days, <t> two-source, <k> kraken only, <r> revised, <s> sources kept`,
  with ` (dry: nothing written)` at the end on a dry run: the coins written, their days, those with
  two sources, Kraken's own, the committed days whose close is revised and those that keep their
  committed sources;
- on refusal, on stderr: `dataset refused: usage`, `dataset refused: --store is inside this
  repository`, `dataset refused: --store is not a folder`, `dataset refused: --out is inside this
  repository`, `dataset refused: publishing is off`, `dataset refused: <n> committed days would
  vanish`, `dataset refused: <n> committed coin files are missing` (coins the committed `index.json`
  lists without their file), `dataset refused: committed coin files without index.json`, `dataset
  refused: <n> committed coin files differ from index.json` (coin files whose first or last day
  differs from the committed index, or that it does not list), `dataset refused: committed
  <COIN>-EUR.json is malformed` (a file in
  `--out` that `DatasetSchema` refuses), `dataset refused: committed index.json is malformed` (one
  that `DatasetIndexSchema` refuses), `dataset refused: EUR-USD.json is malformed` (a rates file in
  `--out` that `FxFileSchema` refuses or that is not in US dollars) or `dataset refused: unexpected
  error`, or the store's own
  refusal of a file it cannot read (The store), which stops the run before any write.

It exits 0 after its line and 1 on a refusal.

## ECB

`ecb.ts` writes the ECB's euro foreign exchange reference rates beside the closes, from the repository
root, after a run of `dataset.ts` and before the next:
`node --import ./tools/data/hooks.ts tools/data/ecb.ts [--out <dir>] [--dry]`. The store's daily job
runs `dataset.ts`, `ecb.ts` and, once the rates are written, `dataset.ts` again after its commit
(`daily.md`, Where it runs), so a coin Kraken lists in US dollars only takes the new rate the same
day (Reference). A session runs them in that order and by hand only for a
revision, or when the daily job's publish step fails (the owner's token `DATA_PR_TOKEN` exists since 2026-12-10), and commits the dataset's files
and the rates in one commit: the published-days check refuses a pull request in which more than one
commit changes the folder (The published-days check). It reads one file,
`https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml`, the whole history (about 8 MB on
2026-12-02), with a 30-second timeout, a 16 MiB cap and no redirect, and accepts only a 200 answer. It
writes `EUR-USD.json`, `EUR-GBP.json` and `EUR-CHF.json` in the shape `FxFileSchema` checks, in
`dataset.ts`'s format: each rate as the string the ECB wrote, from the last rate day on or before the
earliest first day in `--out`'s `index.json`, then every later rate day. The ECB publishes none on
weekends and TARGET closing days, and the files hold none for them. `--dry` reads and compares, and
writes nothing; `.github/workflows/data-dry.yml` runs it so on each branch push that touches
`tools/data`, then runs the daily job's refresh step into a temporary folder (`daily.md`, The dry
run). ADR-0036's Reading of 2026-12-02 decides the files; their terms:
`packages/data/DATA-LICENSE.md`.

Before any write, and on a dry run too, it compares every rate already in `--out` with the new days:
a rate that changes, or a day that is no longer there, stops the run, and nothing is written, so a
published day never changes. `--out` follows `dataset.ts`'s rules (Dataset). Its lines, counts and
dates only, never a rate:

- `ecb: 3 currencies, <n> days, <first>..<last>`, with ` (dry: nothing written)` at the end on a dry
  run;
- on refusal, on stderr: `ecb refused: usage`, `ecb refused: --out is inside this repository`,
  `ecb refused: publishing is off`, `ecb refused: index.json cannot be read`, `ecb refused: the rates
  file cannot be read` (no 200 answer, a timeout, a body over the cap, or one that is not the ECB's
  XML), `ecb refused: <date> lacks <CUR>` (a day without a decimal rate above zero for USD, GBP or
  CHF), `ecb refused: <n> committed rates change`, `ecb refused: committed EUR-<CUR>.json is malformed`
  or `ecb refused: unexpected error`.

It exits 0 after its line and 1 on a refusal.

## The published-days check

`published.ts` holds one rule on every pull request and every push to main: a day published in
`packages/data/prices` stays there with the same `sources` and `only`, whoever wrote the files, unless
the folder is emptied, the exit with the publish switch off. The rule's source is #672's D5 and
counsel's condition C4 (2026-12-03), recorded in ADR-0036's Reading of 2026-12-03 on a published
day's sources, and the check is part of D7's proof; a folder emptied at the head
is the one exception (below). `dataset.ts` keeps it for its own writes (Dataset), but it reads only
the folder and cannot see a hand edit's history, and
`packages/data`'s tests check only that the index matches the coin files. Two hand edits pass both:
a coin file cut to its later days with `index.json` edited to match, and a coin dropped from
`index.json` with its file deleted. Only a comparison with the base commit holds them.

`node tools/data/published.ts --base <commit> [--dir packages/data/prices]`, from the repository
root, compares each `<COIN>-EUR.json` at the base commit with the working tree. A base day that is
missing, or whose `sources` or `only` differ, is refused; a changed close with the same `sources`
and `only` is a revised close and passes; new days and new coins pass. `from` counts with them: a
day whose `from` differs, at the base or in any version of the history below, is refused and counted
as changed sources, since it would turn a converted close into an exchange's own or back (ADR-0036,
Reading of 2026-12-04). The coin files are the list of
coins: `index.json` is not read, since a hand edit can move it to match a cut file. The ECB's rates
(`EUR-*.json`) are out of its scope; `ecb.ts` compares them (ECB). A folder that holds no file at the
head passes: the full exit, one pull request that turns `PUBLISH.repository` off and empties the
folder in one commit (the flag may change in a commit of its own), which `packages/data`'s tests allow
only with that flag off, and the only way published days
that hold a source taken out leave `main` (ADR-0036, Reading of 2026-12-03 on a published day's
sources). A partial
exit, `PUBLISH.krakenOnly` turned off or the closes recomputed without Kraken's as ADR-0036's Reading
of 2026-11-27 on Kraken's collection, storage and derived metrics plans if Kraken withdraws its yes,
is refused as lost days, so it too goes through the full exit. The check refuses a re-entered date
that any version of the history it reads holds with other sources: each date a coin file at the head
adds, one the base's version of that file lacks or any date of a file the base lacks (a re-entry after
a full exit, one spread over several pull requests, or a new coin), is compared with every version of
that file the check reads that holds the date, and a date that any of them holds with other `sources`
or `only` is refused, since two versions that differ already let one source's close be derived from
the other's and the mean. A date that no version holds is added. The check reads two kinds of
version. Before its start, the oldest commit reachable from the base that adds `tools/data/published.ts`, a published day
could change its sources or leave the folder unchecked, so every version of the file at that commit
or before it is read (every version reachable from the base when no commit adds the script). Since
that start it reads only the version just before each commit that deletes the file: the check
refuses, on every pull request and push, a published day that is lost or changes its `sources` or
`only` while its file exists, and lets a file go only with the whole folder, so that last version
holds every date the file's era published, with the sources each version of that era gave it. This
holds when every commit since the start that changes the folder was itself compared with its parent,
which the one-commit rule below makes true: no commit after the start, 30663446a (2026-12-03, 16:45
UTC), changed the folder before that rule, the last one before it being 164bf2498 (15:07 UTC the same
day). The check reads the file versions only when a coin file at the head adds a date, once for all such
files, with one `git log` for its start, one for the versions before it, one for the deletions since
and one `git cat-file` that reads each distinct version once, so the read grows with the exits, not
with the commits. It refuses a shallow repository, whose history ends early, a version that `git log`
lists and the clone's object store lacks, and a version it cannot read as days; `ci.yml`'s verify job
checks out the whole history.

The check compares a pull request's base with its head, and merges here are rebases, so each commit
of a pull request reaches `main` on its own: a pull request whose commits change a published day and
then restore it, or change it and then empty the folder, would land its middle commit unchecked. So
before it compares the files the check counts the commits the head adds that change the folder, and
refuses more than one. The commits are those from the merge base of the base and the head to the
head; one counts when its tree under the folder (the coin files, the rates and `index.json`) differs
from its first parent's, a merge commit included, so an update merge of `main` that brings the
folder's changes counts, and a rebase is the remedy. The head is `HEAD`, or `HEAD`'s second parent
when `HEAD` is a merge commit whose first parent is the base or descends from it: on a pull request
`actions/checkout` checks out such a merge of the base and the pull request's head, and on a push to
`main` the base is the push's previous head. The daily job's data pull request is one commit, and a
hand refresh writes the dataset and the ECB's rates in one commit (ECB); the full exit may change the
flag in a commit of its own, as long as one commit empties the folder. A shallow repository is
refused here too, since its history ends early.

The check's lines, counts only, never a close or a date:

- `published: <n> commits change the prices folder` (`1 commit changes` for one), then
  `published: <c> coins, <k> days kept, <r> revised, <a> added`, followed by `, <h> checked against
  the history` when a version the check reads holds an added date, `published: no published day at the base`,
  followed by `, <h> dates checked against the history` in the same case, or `published: the folder
  is empty at the head`, on stdout;
- on refusal, on stderr: `published refused: <COIN>-EUR.json loses <n> published days`, `published
  refused: <COIN>-EUR.json changes the sources of <n> published days` (one line per file and kind),
  `published refused: <COIN>-EUR.json re-enters <n> dates with other sources than the folder's
  history` (one line per file), `published refused: <n> commits change the prices folder; a pull
  request changes it in one commit`, `published refused: usage`, `published refused: the base cannot
  be read` or `published refused: the history cannot be read`.

It exits 0 after its lines on stdout and 1 on a refusal. It imports nothing outside Node, so it runs
without `hooks.ts` and before `pnpm install`. ci.yml's `verify` job runs it in the step "Published
days keep their sources", right after the content review guard: the base is the pull request's base,
or on a push to main the push's previous head; the step copies the base commit's own script into the
runner's temporary folder as published.mts and runs that, so a branch that edits the script never
judges itself, and runs the branch's copy only when the base has none. `published.test.ts` drives the
comparison, the script on a scratch repository, and the step under bash.
