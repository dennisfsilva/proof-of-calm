# @proofofcalm/data

The "Proof of Calm reference close": a daily price history per coin derived from exchange public data
(Kraken and Bitstamp; Coinbase only with its written consent, ADR-0036), with ECB reference rates
for currency conversion. Decisions: ADR-0006, ADR-0036 (the Reading of 2026-11-27 governs what may be published), ADR-0037.

## What it holds today

The schemas, the publish switch and the dataset's terms (`DATA-LICENSE.md`, which grants no
licence yet); no data (`src/index.ts` exports the first two):

- `src/schema.ts`: the private store's rows (`StoreRowSchema`, `StoreRowsSchema`, `STORE_HEADER`),
  the exchanges and quotes (`ExchangeSchema`, `QuoteSchema`), a reference day (`ReferenceDaySchema`),
  the dataset file (`DatasetSchema`), the dataset's index of coins with their first and last day
  (`DatasetIndexSchema`) and the ECB rates file (`FxFileSchema`, the shape only). Dates
  and decimals are the core's `CalendarDateSchema`, `PriceSchema` and `RatioSchema`, so the dataset's
  types are never written twice: this package imports `packages/core` and zod, nothing else
  (`data-imports-nothing` in `packages/config/dependency-cruiser.cjs`).
- `src/publish.ts`: the publish switch `PUBLISH`.

No value lives here yet. Kraken allowed collecting, storing and computing derived figures, and kept
publication for its own review (ADR-0036, Reading of 2026-11-27), so the reference closes stay in a
private store until the answers below; ADR-0006's interim rule of publishing derived medians ended
with that answer (ADR-0006, Readings). Tests use synthetic values only: no Kraken figure and no
exchange's close enters this repository, in code, fixtures, documents or logs.

## The publish switch

`PUBLISH` has four flags, one per question of the owner's reply to Kraken (ADR-0036, Reading of
2026-11-27, questions 1 to 4), and all are `false`:

| Flag | The use that waits for its yes |
|---|---|
| `display` | the reference closes shown to anyone: charts, the simulator, a holding's value over time, the history pages |
| `csv` | a person's CSV of their own holdings valued at the reference closes on a few dates |
| `repository` | the reference closes as a downloadable file in this repository, with `DATA-LICENSE.md` granting reuse (planned: M2) |
| `krakenOnly` | days or coins where Kraken's is the only close, so the reference close is Kraken's own |

A flag changes only by a pull request that cites the answer it rests on, and `src/publish.test.ts`
changes with it. While `repository` is `false`, nothing writes into this package. While `display` is
`false`, nothing in the app links to the simulator at `/learn/simulator`
(`packages/app/src/features/learn/simulator-links.test.ts`); before it flips, the simulator screen and its
Learn module are translated and their visual baselines reviewed.

## Collected and computed

- Each exchange's daily closes are collected in EUR and in USD where it lists the pair; the reference
  close is computed in EUR only, and USD is converted from it at the ECB rate.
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

Once the switch allows it: `prices/<COIN>-EUR.json` per coin (planned: M2), `{ coin, currency: 'EUR',
days }` with each day `{ date, close, sources }` and `only` on a one-source day, and `prices/index.json`
(planned: M2) with each coin's first and last day; `fx/` with the ECB reference rates (planned: M2).
Never raw exchange files. `tools/data/dataset.ts` writes them from the private store
(`tools/data/README.md`, Dataset), and `src/prices.test.ts` checks the folder as committed: empty while
`repository` is `false`, then every file against the schemas and the index, and no one-source day but
Kraken's.

Decided on 2026-12-01 (#579):

- D7: until the scheduled refresh exists, a session refreshes the dataset by hand: it runs
  `dataset.ts` against the private store and opens a pull request with the changed files.
- D8: the hosts do not serve `/data/prices/` until `PUBLISH.display` flips, whatever the folder holds.
- D12: `index.json` holds each coin's first and last day, so a reader learns each coin's period
  without loading its file.
- D13: Biome leaves the folder out (`biome.json`), as it does the golden fixtures: the writer owns the
  files' format, one day per line.

The app's side of that file is built: the simulator asks the site for `/data/prices/<COIN>-EUR.json`, a
path relative to the site's origin, and parses it with `DatasetSchema`
(`packages/app/src/features/learn/lib/reference-closes.ts`). A 404 reads as not published yet, a network
failure, a request with no answer after 10 s or an error status as offline, and a body that is not JSON,
fails the schema, names another coin or holds no day as invalid. Whatever publishes the files serves them at
that path. Both hosts serve the files from their own origin, the web host and the mobile wrapper alike, so the
mobile static export must carry them when the dataset is published.
