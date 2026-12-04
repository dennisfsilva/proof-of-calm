# @proofofcalm/data

The "Proof of Calm reference close": a daily price history per coin derived from exchange public data
(Kraken and Bitstamp; Coinbase only with its written consent, ADR-0036), with ECB reference rates
for currency conversion. Decisions: ADR-0006, ADR-0036 (the Readings of 2026-11-27 and 2026-11-30 govern what may be published), ADR-0037.

## What it holds today

The schemas, the publish switch, the reference closes in EUR (`prices/`, The dataset) and the
dataset's terms (`DATA-LICENSE.md`, which grants no licence for reuse yet); `src/index.ts` exports the
first two:

- `src/schema.ts`: the private store's rows (`StoreRowSchema`, `StoreRowsSchema`, `STORE_HEADER`),
  the exchanges and quotes (`ExchangeSchema`, `QuoteSchema`), a reference day (`ReferenceDaySchema`),
  the dataset file (`DatasetSchema`), the dataset's index of coins with their first and last day
  (`DatasetIndexSchema`) and the ECB rates file (`FxFileSchema`, its currencies `FxCurrencySchema`:
  USD, GBP and CHF, the core's currencies but EUR). Dates
  and decimals are the core's `CalendarDateSchema`, `PriceSchema` and `RatioSchema`, so the dataset's
  types are never written twice: this package imports `packages/core` and zod, nothing else
  (`data-imports-nothing` in `packages/config/dependency-cruiser.cjs`).
- `src/publish.ts`: the publish switch `PUBLISH`.

The reference closes are the only values here, and only in `prices/`. Kraken allowed collecting,
storing and computing derived figures and kept publication for its own review (ADR-0036, Reading of
2026-11-27), then answered the owner's four questions yes (its Reading of 2026-11-30); ADR-0006's
interim rule of publishing derived medians ended with the first answer (ADR-0006, Readings). Each
exchange's own closes stay in the private store, save the Kraken-only days, which hold Kraken's own
closes, credited to Kraken (`only`; the Readings of 2026-11-30 and 2026-12-01). Tests use synthetic
values only: no Kraken figure and no exchange's close enters this repository in code, fixtures,
documents or logs.

## The publish switch

`PUBLISH` has four flags, one per question of the owner's reply to Kraken (ADR-0036, Reading of
2026-11-27, questions 1 to 4). Kraken answered each yes (its Reading of 2026-11-30); a flag turns on by
the pull request that cites that answer once the work behind it is ready:

| Flag | The use | State |
|---|---|---|
| `display` | the reference closes shown to anyone: charts, the simulator, a holding's value over time, the history pages | `true` since 2026-12-01 (ADR-0036, Reading of 2026-11-30, question 1; #680) |
| `csv` | a person's CSV of their own holdings valued at the reference closes on a few dates | `true` since 2026-12-02 (ADR-0036, Reading of 2026-11-30, question 2; #702) |
| `repository` | the reference closes as files in this repository, under `DATA-LICENSE.md` | `true` since 2026-12-01 (ADR-0036, Reading of 2026-12-01) |
| `krakenOnly` | days or coins where Kraken's is the only close, so the reference close is Kraken's own | `true` since 2026-12-01 |

A flag changes only by a pull request that cites the answer it rests on, and `src/publish.test.ts`
changes with it. The flip is no owner step: the Reading of 2026-11-30 says each flag turns on by such a
pull request. `display` flipped with the simulator screen in its three languages and its Learn module in
English (#680): Learn's index row for the module `simulator` opens the screen at `/learn/simulator`, and the
result's Why? opens the module (`packages/app/src/features/learn/simulator-links.test.ts`). pt-PT and de
show the module translated; those languages are hidden locales until their native reads (D9, ADR-0057). The visual baselines the flip changes follow one merge later (K5, #680).

## Collected and computed

- Each exchange's daily closes are collected in EUR and in USD where it lists the pair; the reference
  close is computed in EUR only, and USD is converted from it at the ECB rate. A coin Kraken lists in
  US dollars only is the one case that runs the other way: its EUR close is Kraken's US dollar close
  converted at the ECB's rate (ADR-0036, Reading of 2026-12-04; `tools/data/README.md`, Reference).
- A reference day takes the closes the pipeline has for that day: on a day with Kraken's and
  Bitstamp's, the mean of the two, never one of them, and it records how many sources it used
  (`sources`). The schema also allows three sources, for the day Coinbase consents in writing
  (ADR-0036's Reading of Coinbase's terms).
- Decided on 2026-12-01 (#579): the two-source mean is exact, never rounded. The mean of two decimals
  has at most one more decimal place than the longer of them, so it is computed at that many places
  and nothing is lost (ADR-0017). Three sources give the middle close, compared exactly.
- A day with one close takes that close as it is and names its exchange (`only`), so the close is
  credited to it; `only` is there exactly when `sources` is 1. Which one-source days are kept, and
  the computation itself: `tools/data/README.md`, Reference.

## The private store

Private in fact: never this repository, its Actions logs, artifacts or caches, nor the deployed site
(ADR-0036, Reading of 2026-11-27). Its layout:

- one file per exchange and pair, `closes/<exchange>/<COIN>-<QUOTE>.csv`, for example
  `closes/kraken/BTC-EUR.csv`;
- the header `date,close`, then one row per UTC day: dates ascending and each once, closes plain
  decimal strings above zero, never numbers (ADR-0017);
- a stored close is never overwritten: a revised close from a source leaves the stored row as it is.

## The dataset

`DATA-LICENSE.md` holds the dataset's terms: what the values are, how they are made, each source's
period, the credit line, no warranty and no advice, and that no licence for reuse is granted yet.

Published since 2026-12-01 (ADR-0036, Reading of 2026-12-01): `prices/<COIN>-EUR.json` per coin with
at least one day, `{ coin, currency: 'EUR', days }` with each day `{ date, close, sources }`, `only`
on a one-source day and `from: "USD"` on a day that is Kraken's US dollar close converted to euros at
the ECB's rate, allowed only beside `only: "kraken"` (`src/schema.ts`), and `prices/index.json` with
each coin's first and last day. Each coin's series starts on its first day with Kraken's close; a day
with two closes holds their exact mean, a day with Kraken's alone holds Kraken's close credited to Kraken, and a day with Bitstamp's alone has no entry.
Beside them since 2026-12-02 (ADR-0036, Reading of 2026-12-02): the ECB's euro reference rates,
`prices/EUR-USD.json`, `prices/EUR-GBP.json` and `prices/EUR-CHF.json`, `{ base: 'EUR', currency,
days }` with each day `{ date, rate }`, the units of the currency per euro as the ECB wrote them, from
the last rate day on or before the earliest first day in the index; no day on weekends and TARGET
closing days. Never raw exchange files. `tools/data/dataset.ts` writes the closes from the private
store (`tools/data/README.md`, Dataset) and `tools/data/ecb.ts` the rates from the ECB's file (its
ECB section), and `src/prices.test.ts` checks the folder as committed: every file against the schemas
and the index, each rates file present, no one-source day but Kraken's, and no converted day dated
after `prices/EUR-USD.json`'s last day (empty whenever `repository` is `false`). It also fails when a
rates file ends more than `RATE_CARRY_DAYS` (`packages/core/src/market/convert.ts`) before the latest
close in the index, since the converted history drops every close past that reach, so a refresh of
the closes runs `tools/data/ecb.ts` in the same pull request, and then `dataset.ts` again, so the
converted days the new rates reach are written too: dataset, then rates, then dataset (ADR-0036,
Reading of 2026-12-04).

A new field in a published file: after launch, a field the deployed readers' strict schema does not
know is written only 7 days after readers that accept it reach production, so an installed app that
has not updated yet does not read the file as invalid. Before launch it ships with its readers, as
`from` did (decided on 2026-12-04, #696).

Decided on 2026-12-01 (#579):

- D7: until the private job's data pull request runs (it waits for the owner's token: ADR-0059, The
  owner's item; `tools/data/daily.md`, The data pull request), a session refreshes the dataset by hand: it runs `dataset.ts` against the private store, with no `--out`, and
  opens a pull request with the changed files (ADR-0037, Deviations of 2026-12-01). A published date
  keeps its sources: the writer keeps a committed day's row when its `sources` or `only` would change
  and counts it as a source kept, and no flag publishes such a change; it refuses a refresh in which a
  committed day vanishes, a committed coin file is missing or differs from the committed `index.json`,
  or coin files lie without one, so a refresh never changes the sources of a day in the committed
  files. An exit that takes a source out turns `PUBLISH.repository` off before any published day is
  removed, and while it is on no pull request removes a published day, a coin file or `index.json` by
  hand (ADR-0036, Reading of 2026-12-03 on a published day's sources). The published-days check in
  `ci.yml`'s verify job fails any pull request that breaks this. Published days that hold a source
  taken out leave `main` only through the full exit, one pull request that turns the flag off and
  empties the folder, and the check refuses a re-entered date that any version of the history it reads
  holds with other sources (`tools/data/README.md`, The published-days check). A refresh that revises a published close goes
  out only in a pull request labelled `needs-owner` (amended on 2026-12-03: ADR-0036, Reading of
  2026-12-03 on a published day's sources, #672; ADR-0059, Decision, step 7): a session's hand refresh
  that revises a close labels its pull request `needs-owner` itself. The pull request also runs
  `docs/research/scripts/analysis/red_day_templates.py` from the repository root and quotes each
  template's episodes a year: one above 8 reopens the question of a minimum gap between Red day
  banners (`docs/research/red-day-frequency.md`; added on 2026-12-02, #671).
- D8: the hosts serve `/data/prices/` only while `PUBLISH.display` is on, whatever the folder holds.
  Built: `pricesPlugin` in the hosts' Vite factory copies the folder into both builds only while
  `display` is on (`packages/config/README.md`), `apps/mobile/scripts/check-export.ts` fails an export
  that then lacks a listed file, holds a file under `data/` the index does not list, or holds an index
  `DatasetIndexSchema` refuses, and fails any `data/` while the switch is off, and the web host
  revalidates the path on every request and leaves it out of the worker's precache (ADR-0045,
  Deviations of 2026-12-01).
- D12: `index.json` holds each coin's first and last day, so a reader learns each coin's period
  without loading its file.
- D13: Biome leaves the folder out (`biome.json`), as it does the golden fixtures: the writer owns the
  files' format, one day per line.

The app's side of that file is built: the simulator asks the site for `/data/prices/<COIN>-EUR.json`, a
path relative to the site's origin, and parses it with `DatasetSchema`
(`packages/app/src/lib/closes/reference-closes.ts`). A 404 reads as not published yet, a network
failure, a request with no answer after 10 s or an error status as offline, and a body that is not JSON,
fails the schema, names another coin or holds no day as invalid. Whatever publishes the files serves them at
that path. Both hosts serve the files from their own origin, the web host and the mobile wrapper alike, so the
mobile static export carries them while `PUBLISH.display` is on (D8).
