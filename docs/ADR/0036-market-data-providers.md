# ADR-0036: Market data providers and licensing

Status: Accepted; Next's Data Cache superseded by Vercel's Runtime Cache (ADR-0045); the credit's link superseded by ADR-0050; the four coins of the reference closes and the hand-picked allow-list superseded by ADR-0052; superseded in part by ADR-0067 (live prices and recent charts) · Date: 2026-10-16 · Deciders: planning session (research: `docs/research/market-data-competitors.md` §1–2, `docs/research/stack-backend-security.md` §14)

## Context

ADR-0006 fixed the shape (server-side cache, bundled history) and this record fixes the providers, plans, licences and fallbacks. The decisive facts, all accessed 2026-10-16, are quoted in the research file: CoinGecko's terms allow a cache refreshed at least every 24 hours and charging for an integrating product, forbid storing, deriving from or redistributing data beyond that, limit Demo history to 365 days (verified live) and Basic to 2 years, reserve redistribution to Enterprise, and require attribution next to the data; the Demo plan is described as for testing and exploration. Exchange public data: Kraken publishes full bulk OHLCVT files and public endpoints without a written market-data licence (its terms restrict scraping and commercial exploitation in general words); Bitstamp states that it "allows the incorporation and redistribution of our exchange data for commercial purposes" through a signed Data License Agreement; Coinbase's market-data terms could not be read (403) and reportedly route redistribution through partners; Binance's datasets are CC BY-NC-SA with commercial use "strictly excluded" and its EU service is impaired; CoinCap says its services are "not suitable for commercial use"; CryptoCompare/CoinDesk Data retired its free tier on 2026-05-21; Coin Metrics Community is CC BY-NC; Blockchain.com and Yahoo are non-commercial. The ECB's euro reference rates are free to use with attribution and a note when modified.

## Decision

| Need | Provider | Plan and terms | Fallback |
|---|---|---|---|
| Live prices (EUR, USD, GBP, CHF; 24 h change) | CoinGecko `/simple/price`, one call per 10 minutes for the whole matrix, server-side | Demo (free, 10k credits/month, attribution) until there is a paid tier; **Basic ($35/month) before Proof of Calm Plus launches** | Kraken public Ticker (EUR/USD pairs; GBP for BTC and ETH), then Coinbase Exchange public ticker; missing GBP/CHF derived from EUR with the ECB rate and labelled |
| Recent charts (≤ 365 days) | CoinGecko `market_chart` daily, cached server-side one day, never persisted | same | the bundled reference closes |
| Long history and the simulator | `packages/data`: the **Proof of Calm reference close**, the median of the daily closes available from Kraken (bulk OHLCVT), Bitstamp and Coinbase for each day, in EUR; USD, GBP, CHF by ECB reference rate (weekday rates carried over weekends, stated) | our own derived dataset with `DATA-LICENSE.md` naming sources and dates; Kraken asked for written confirmation; Bitstamp DLA requested | none needed; the dataset is in the repository |
| Nightly append | Kraken public OHLC (720 most recent daily entries, no key) validated against Bitstamp and Coinbase public candles | free | skip the day and flag a gap |
| FX for history | ECB `eurofxref-hist` static files | free with attribution and modification note | Frankfurter (ECB provider filter) only as a reader of the same data |

Rules:

- Attribute each series to its real source, never CoinGecko for exchange data or the reverse: "Price data by CoinGecko" (≥ 10 pt, linked) under live prices; "Reference closes derived from Kraken, Bitstamp and Coinbase public data; FX: ECB reference rates" under history and the simulator.
- Never commit raw exchange files; store daily closes only (not full OHLCV); keep the dataset in its own package so the app's licence is unaffected.
- State start dates in the UI: BTC 2013-09 in EUR (2011-08 in USD once the Bitstamp licence is signed), ETH 2015-08, LINK 2019-09, SOL 2021-06.
- Say which prices are traded (exchange closes) and which are conversions (CoinGecko non-USD quotes), and that closes are reference values, not tradable prices.
- The user agreement and privacy notice name CoinGecko and carry its data disclaimers, including on no-account pages (their terms §7).
- Handle CoinGecko error 10012 (HTTP 401) as a range error, not a key failure.

## Consequences

- Monthly data cost: $0 pre-revenue, $35 from the paid tier, $129 only if 10-second freshness is ever wanted.
- Two emails before M2 (Kraken confirmation, Bitstamp DLA); their answers are recorded here. If Kraken refuses, the base becomes Bitstamp (DLA) plus Coinbase, and the EUR start date for BTC moves to 2016-04 (Bitstamp BTC/EUR) unless converted from USD with ECB rates, which is then stated.
- The simulator benchmark to clear is costavg.com (Kraken data, ECB FX, fee presets, lump-sum comparison); our method is in `docs/EDUCATION.md` §8.
- The reference-close pipeline is tooling in the repository (`tools/data/`), tested, and run by GitHub Actions (ADR-0037).

## Readings recorded by the build session

The decision stands; these are the choices its text left open, made while implementing it on
2026-10-17.

- **One route, one currency parameter.** `GET /api/prices?currency=EUR` returns the core's
  `PriceSnapshot`: every allow-listed coin in EUR, USD, GBP and CHF and the 24-hour change in the
  asked currency. The upstream call always asks for the whole matrix (`precision=full`), so its
  cache key never depends on the caller.
- **Three caches.** The CDN (`s-maxage=600, stale-while-revalidate=1800`), Next's Data Cache for
  the upstream `fetch` across instances (`revalidate: 600`), and a copy per instance with the
  requests that arrive together sharing one call. The last good copy is the instance's, else the
  one in the optional Upstash store; it is served with `x-proof-of-calm-stale: true` and
  `s-maxage=60`, and the upstream is not tried again for a minute.
- **2026-10-29, the cache across instances.** Next's Data Cache in the bullet above left with
  ADR-0045. The layer across instances is the handler's `shared` dependency
  (`apps/web/lib/prices/handler.ts`): `runtimeCacheStore()` in `apps/web/lib/server/shared-cache.ts`,
  which returns `memoryStore()` until `@vercel/functions` is pinned (ADR-0045, deviations of
  2026-10-19 and 2026-10-26). One upstream call per ten minutes therefore holds per instance, not
  across instances.
- **The stale marker stays a header, exposed by CORS.** The Capacitor wrapper calls the hosted API
  cross-origin, where script sees only the safelisted response headers, so an allowed origin's
  answer carries `Access-Control-Expose-Headers: x-proof-of-calm-stale`, and the preflight allows
  `authorization` for the bearer token of M3 (`apps/web/lib/http/cors.ts`). The header was kept over
  a field in the body because the body is the core's `PriceSnapshot` and the marker is about the
  transport, not the prices.
- **The allow-list** is the prototype's catalogue of 26 coins, now the coin catalogue in
  `packages/content/coins.json` (ticker, name, CoinGecko id, decimals; listed by ticker), which the
  route and the coin picker both read; the move kept every ticker, every CoinGecko id and their order,
  so the upstream URL is the same (a test pins it). LINK shows 4 decimals per `docs/DESIGN.md` §5 rule
  7 where the prototype had 3; the route does not use decimals.

On 2026-10-20 (#83) the history route, `GET /api/history/:coin`, settled the choices the Decision
left open for recent charts:

- **Daily closes on UTC days.** `market_chart` with `days=365`, `interval=daily` and
  `precision=full`; a point at 00:00 UTC of day D is the close of D−1, and the last point (the price
  at call time) stands for today; at most 365 closes, rounded half-even to 10 decimals; null,
  non-finite or non-positive points are dropped, and an empty answer counts as an upstream failure.
- **One day from the fetch.** The shared cache keeps a copy one day (`history:<coin>:<currency>`),
  the CDN for what is left of it (`s-maxage` is 86,400 less the copy's age), and the device until 24
  hours after the server's `fetchedAt` by its own clock; ADR-0019's Readings own the device rule and
  its five-minute allowance for a clock behind the server, which can keep a copy that much longer in
  real time.
- **A failure is a 502 with no last good copy**, and each key waits 60 s after a failure before the
  next upstream try, as the price route does.
- **Canonical URLs only.** No query (EUR), or exactly `?currency=` and an upper-case code from the
  allow-list; anything else is a 400 with `no-store` before any upstream call. The key travels in
  the `x-cg-demo-api-key` header, never in a URL.

### Reading of 2026-11-08: no downloaded file holds values derived from CoinGecko data

The build session read the API Terms, the pricing page and the Crypto Data License page live on
2026-11-08, with archived copies of 2026-09-27 to 2026-10-25 where the site refuses automated reads
(confidence medium).

- The app uses the Demo plan (`x-cg-demo-api-key`). The pricing page shows Demo with an empty licence
  cell, "Attribution required", and "good for testing and exploration".
- API Terms 6.2 forbids to "duplicate, reproduce, copy, store, derive from or translate any Data …
  except as expressly permitted". The only storage 6.1 allows is a cache refreshed every 24 hours and
  deleted on termination; §7(b) binds users to terms "no less protective of CoinGecko".
- The Crypto Data License page (published 2026-11-05) puts "data access beyond on-screen display"
  under Data Redistribution, "Enterprise only". A downloaded file is a lasting copy beyond on-screen
  display, and a value next to its units gives the close back (value ÷ units).
- The attribution guide says "Do not remove or obscure the attribution". The quotes above this
  Reading still match the live terms word for word.

Decided: the tax-year files carry no value derived from CoinGecko closes, neither France's estimated
portfolio value before each sale nor the Netherlands' values on 1 January and 31 December. The core
keeps the value columns and computes them from the closes it is given; the shell gives none, so the
cells stay empty and each file's header says so in plain words (`docs/DOMAIN.md` §3.13). They fill
from the reference closes of `packages/data`, which carry their own credit, since 2026-12-02 (the
Reading of 2026-12-02 on the tax-year files' value cells). On-screen
values stay as the value chart shows them, credited and unlinked (ADR-0050). The plan the app uses at
launch is decided in #21: Demo is for testing, and Basic's licence covers commercial display but asks
for a linked credit.

### Reading of 2026-11-08: a close dated D is final from 00:10:30 UTC on D+1

On 2026-11-08 CoinGecko's `market_chart` reference (docs.coingecko.com/v3.0.1/reference/coins-id-market-chart)
settled when a close is final:

- **The close of day D is final from 00:10:30 UTC on D+1.** The 00:00 point of the last completed
  UTC day appears at 00:10 UTC, and the last point is cached 30 s; before then a copy holds either the
  price at the call dated D or no point dated D. A close dated D therefore counts as final only in a
  copy fetched at or after 00:10:30 UTC on D+1 (the Dutch 1 January line, `docs/JURISDICTIONS.md` §7.8).

### Reading of 2026-11-09: CoinGecko's answer leaves downloaded files open

The owner asked CoinGecko whether a user may download a CSV of their own holdings valued at its
closes, and whether a plain-text credit with a linked data-sources page meets the paid plans' rule.
Its support answered on 2026-11-09:

- Demo has no commercial rights ("treat Demo as suitable for development only"). Every paid plan,
  Basic included, covers "displaying data in customer-facing websites and apps with attribution".
- The licensing article "does not address a downloadable file of a user's own holdings valued at
  specific dates, so it doesn't settle this case either way". Such a file is "a downloadable, portable
  copy of CoinGecko-derived figures", and "If users can obtain reusable data from your product, you
  should contact CoinGecko to confirm the appropriate rights." Enterprise "is not clearly required".
- An export keeps to the valuations, never full price series. Display caches refresh at least every
  24 hours, and stored data is deleted when API access ends. The answer says nothing on the credit's link.

Decided: the Reading of 2026-11-08 stands. No downloaded file holds a value derived from CoinGecko
data, and the value cells wait for the reference closes of `packages/data`, which fill them since
2026-12-02 (the Reading of 2026-12-02 on the tax-year files' value cells). The three
caches above already keep a copy one day from the fetch. The paid plan (Basic at least) and the
credit's link stay the owner's decision in #21.

### Reading of 2026-11-23: Bitstamp allows non-commercial use, without its history yet

The owner's letter (`docs/research/letters/bitstamp.md`, sent on 2026-11-09) asked for the Data
License Agreement and its price, for derived daily closes in an app that is free and may add a paid
tier, and whether publishing them needs the agreement at all. Bitstamp's answer, relayed by the
owner on 2026-11-23:

- "We will follow up with an attestation letter that allows you to use our data for non commercial
  purposes."
- "For now feel free to use our public APIs to get the data."
- "However, please note that historical data is not possible at this moment, we will try to get
  this sorted by end of year."

The answer names no agreement and no price. The public API already returns past daily candles (the
Learn facts cite such requests in `packages/content/facts/education.json`), so "historical data" is
read as the history the letter asked for, which the answer leaves for later, not as what the
endpoint can return.

Decided:

- Bitstamp's half of session 19's gate (#13) is answered. The session still waits for Kraken's
  answer, which carries the long history (Kraken's bulk files).
- The free app is read as the non-commercial use the answer allows, since the letter described it
  as free, with a paid tier that may follow. The attestation's words settle it once it arrives; the
  owner keeps the attestation outside the repository, and its date and scope are recorded here.
- Until Bitstamp says its history is possible, or that the public API's past candles may be read,
  the pipeline reads no Bitstamp candle dated before its first run. From that run on it reads the
  previous day's candle once a day per pair, as the letter described. The USD start of 2011-08 waits
  for that history.
- `DATA-LICENSE.md` states the condition for every close that includes Bitstamp's, in the
  attestation's words: non-commercial use, for the app and for anyone who reuses the dataset.
- Before a paid tier launches, the Data License Agreement is signed, or the reference closes are
  recomputed without Bitstamp's.
- The Learn facts that quote Bitstamp closes stay as they are: a few dated figures read from the
  public API, each with Bitstamp named as its source, in the free app's lessons.
- If Kraken refuses before Bitstamp's history is possible, the Consequences' fallback (Bitstamp plus
  Coinbase) has Bitstamp's closes only from the pipeline's first run.

### Reading of 2026-11-27: Kraken allows collection, storage and derived metrics, and reserves publication

The owner resent the letter, updated, on 2026-11-26 to the address Kraken's API documentation names
for market data licensing (`docs/research/letters/kraken-market-data.md`). It asked whether the
derived reference close may be shown in the app's charts and simulator, published in the public
repository's data package and used in a person's own CSV, and it said that the app is free and not
launched, with a paid tier that may follow. Kraken's support answered for its Market Data Team the
same day:

- "You may programmatically collect Kraken market data, store it, and perform analytics as long as
  you are not selling, redistributing, or providing downloads of the underlying data."
- "Displaying market data and using it internally would be permitted thus this would not require a
  license or written approval. Additionally, there are no data retention or deletion policies and
  derived metrics are yours to do with as you please"
- "Please ensure that the data and any access to it remain for your own benefit and are not sold,
  redistributed, sub-licensed, published as a data service, or otherwise made available to third
  parties." The use must also comply with Kraken's Terms of Service, its API documentation, its rate
  limits and the law.
- "If your plans change to include a customer-facing product, third-party access, publication or
  distribution of the data, or any commercial use outside the above mentioned, please contact us
  before proceeding so we can review the specific use case."

The answer names no licence and no price. Its sentence on changed plans treats as a future change what
the letter already described (an app anyone can open, a public data package, a paid tier), so it
neither approves nor refuses those uses. The EEA Terms of Service apply, since the owner lives in
Portugal (the EEA and Global Terms were both last updated on 2026-11-18). Their §11.1 counts "our
pricing data" as Kraken's content, permits it "only for approved purposes as permitted by us and for
your own benefit", sends any other purpose to the market data address, and adds "We can take away
this permission at any time for any reason". The answer is that approval for the uses it names, not
the signed agreement §16.7 keeps apart. Three independent readings of the answer and the Terms agreed
on most of what follows; where they differed (the CSV, the Ticker fallback), the Reading takes the
more careful choice (`docs/research/kraken-answer-reading.md`).

Decided:

- Kraken's half of session 19's gate (#13) is answered: the session builds now.
- Covered now: reading Kraken's bulk OHLCVT files and its public OHLC endpoint (spot pairs only, at
  most one request a second per address, backing off when limited, never spread over several
  addresses); keeping per-exchange daily closes in a private store; computing the reference closes
  and their ECB conversions; and figures computed from them on any day (per cent changes, drawdowns,
  time under water, with their dates). Until the fourth yes below, a figure over days where Kraken's
  is the only close is published without the closes behind it and never as a daily series or chart,
  which would give those closes back up to a factor.
- The private store is private in fact: never the public repository, its Actions logs, artifacts or
  caches, nor the deployed site. It keeps per-exchange daily closes only, as the Decision's "store
  daily closes only" says; the bulk files are downloaded again when needed. It lets the reference
  closes be recomputed without a source, if Kraken withdraws its approval or Bitstamp's agreement is
  not signed before a paid tier. A new private repository or bucket is a third-party resource, so it
  waits for the owner's yes.
- No Kraken figure enters the public repository: no Kraken candle, close, volume or trade in code,
  fixtures, stories, golden files, documents, logs or artifacts, and tests use synthetic values. The
  pipeline's per-exchange closes of Bitstamp and Coinbase stay in the private store too. The dated
  Bitstamp and Coinbase figures already in the Learn facts stay (Bitstamp's as the Reading of
  2026-11-23 decided), and session 19's reading of Coinbase's terms covers Coinbase's.
- A day with two closes takes their mean, the median's usual definition, never one of the two; the
  dataset records how many sources each day used.
- The owner's reply in the same thread asks four questions, each answerable yes or no, and each use
  waits for its own yes:
  1. the reference closes shown to anyone under the credit line, in the free app's charts, its
     simulator and the value of a person's holdings over time, and on the public history pages
     (`docs/GROWTH.md`), each coin's series loaded from the site as a file anyone can save: before the
     production domain serves real values, since anyone can reach it before launch;
  2. a person's CSV of their own holdings valued at them on a few dates, each row giving that day's
     close (the French file's `price` column shows it, and value ÷ units gives it in the others), with
     no price series: before the tax-year files fill their value cells from them;
  3. the reference closes as a downloadable file in the public repository, for non-commercial reuse
     that grants no right in any exchange's data: before `packages/data` holds a real value and before
     `DATA-LICENSE.md` grants reuse;
  4. days or coins where Kraken's is the only close the pipeline has, so that the reference close is
     Kraken's own close: before any such day is shown or published.
- The reply also says that on a day with two closes anyone holding the other exchange's public close
  can compute Kraken's close from the mean, and that the dataset records each day's source count.
- Until those answers, the pipeline and ADR-0037's daily append write to the private store behind a
  publish switch that is off, and real values appear only on protected Vercel previews, which is
  internal use; no workflow of the public repository runs against a preview that serves them, since
  its reports and screenshots become public artifacts. ADR-0006's "Until an answer, the dataset is
  published as derived medians" ended with this answer.
- Until the fourth yes, each coin's published series starts on its first day with two sources (EUR:
  BTC 2015-04-23, ETH 2017-05-23, LINK 2020-07-21, SOL 2021-06-17, from the research of 2026-10-16),
  or later where Coinbase's closes cannot be used; a coin whose EUR pair only Kraken lists has no
  published series. The start dates already come from the dataset (ADR-0052), and the simulator gives
  that first day and its reason, not "the first liquid EUR market" of ADR-0006.
- Coinbase's market-data terms are still unread (Context), and every two-source day before the
  pipeline's first run rests on Coinbase's closes, so session 19 reads them before relying on them; a
  letter they call for joins the owner's list.
- The credit line stands, since Kraken asked for no wording. `DATA-LICENSE.md` names each source's
  period (Bitstamp's from the pipeline's first run only) and says that the values are reference
  closes, neither any exchange's data nor tradable prices. If Kraken allows the days where its close
  is the only one, `DATA-LICENSE.md` lists them as Kraken's own closes and a chart that shows them
  credits Kraken for them, as the owner's reply offers.
- The Decision's Kraken Ticker fallback is not built: the answer does not cover live Kraken prices
  served to users, and the letter did not describe them. Until a separate yes, the last good copy
  stays the fallback.
- Before a paid tier launches, Kraken is written to again, beside Bitstamp's agreement (the Reading of
  2026-11-23), and the reference closes are not used in a paid tier until Kraken has reviewed that
  use, as the owner's reply promises.
- The owner keeps the whole thread, with its headers, outside the repository, although its footer
  asks for it to be deleted: it is the record of the approval.

### Reading of 2026-11-27: Coinbase's market-data terms forbid the reference close without its written consent

Coinbase's Exchange API documentation (https://docs.cdp.coinbase.com/exchange/introduction/welcome,
read on 2026-11-27) says "Market Data APIs provide market data and are public." and "By accessing
the Exchange Market Data API, you agree to be bound by the Market Data Terms of Use.", linking
https://www.coinbase.com/legal/market_data. The fetch tool got 403 there, as the Context's reading
of 2026-10-16 did, so the terms were read on 2026-11-27 through a desktop browser's request: "Market
Data Terms of Use", "Last updated: August 7, 2026". Their preamble binds on access: "By accessing or
using Coinbase Market Data, you agree to be bound by these Market Data Terms of Use". They define
"Market Data" as "all data made available to you by Coinbase". The Advanced Trade API's overview
links no terms; its keys come from the Coinbase Developer Platform, whose Terms of Service (read on
2026-11-27) add "you are strictly prohibited from recording data or content accessed via the CDP
Tools through the use of any automated programs, software, or any other method of screen scraping".
The pipeline uses neither API. The session keeps dated plain-text copies of both pages as read,
coinbase-market-data-terms-2026-11-27.txt and coinbase-cdp-terms-2026-11-27.txt, in its sandbox
folder data-letters outside the repository, as the Kraken thread is kept outside it; the section
numbers below follow the page's ordered lists. A Wayback Machine capture of the same page,
https://web.archive.org/web/20251205060112/https://www.coinbase.com/legal/market_data (2025-12-05,
06:01:12 UTC, "Last updated: February 6, 2023"), has the same §2, §3.B and §3.C, word for word, and
no §3.E. The governing sentences:

- §2, the licence: "a nonexclusive, nontransferable, non-sublicensable, revocable, limited license,
  solely for you and/or the officers and employees of your entity". "Your use of Market Data is
  exclusively for you or your entity’s personal or research purposes and may not be used to build an
  application intended for use by end users other than for you or your officers/employees."
- §3 opens "Absent prior express written consent from Coinbase, you may not:", then:
  - §3.B: "Redistribute, display, or disseminate the Market Data—or any data, charts, analytics,
    research, or other works based on, referring to, or derived from the Market Data (“Derived
    Works”) — to any third party outside of your organization by electronic means or otherwise;"
  - §3.C: "Use Market Data or authorized Derived Works, directly or indirectly, to create any of the
    following Derived Works, whether for internal use or otherwise: (i) indexes, fixings, or other
    benchmarks; (ii) generic or fair value prices; or (iii) valuations of any investment product,
    digital currency, digital tokens or blockchain-based asset or other similar instrument of any
    kind or character, securities, or financial derivatives (whether for purposes of settlement or
    otherwise) including, without limitation, swaps or options (each a “Financial Product”); or"
  - §3.D: "Use any Market Data or Derived Work (understanding, for clarity, that “Derived Works”
    includes combinations of Market Data or Derived Works with one or more other benchmarks or
    indexes) as a benchmark. Use “as a benchmark” includes, without limitation:" "Issuance of a
    Financial Product which references Market Data or a Derived Work; or" "Determination of the
    amount payable under a Financial Product or other financial contract by referencing Market Data
    or a Derived Work; or" "Being a party to a Financial Product or other financial contract which
    references Market Data or a Derived Work; or" "Providing a borrowing rate calculated as a spread
    or mark-up over Market Data or a Derived Work and that is used as a reference in a Financial
    Product or other financial contract to which the creditor is a party; or" "Measuring the
    performance of an investment fund or Financial Product through Market Data or a Derived Work for
    the purpose of tracking the same, of defining the asset allocation of a portfolio, or of
    computing performance fees."
  - §3.E, new in the version of 2026-08-07: "Use any Market Data to, or permit or authorize any
    third party to, in whole or in part, develop, train, fine-tune, teach, validate, benchmark, or
    otherwise improve any artificial intelligence or machine learning model, algorithm, chatbot,
    agent, or other automated system, whether generative or non-generative, or for any other purpose
    related to the research, development, or operation of artificial intelligence technologies."
- §4: "Coinbase reserves all rights in the Market Data not expressly granted in these Terms." "You
  agree that you have no right to any Coinbase trademark or service mark and may not use any such
  mark in any way unless expressly authorized by Coinbase." §6: "Coinbase may modify these Terms from
  time to time at its discretion."
- §7: "You agree to pay all applicable fees associated with the Market Data product to which you
  subscribe in accordance with any applicable Coinbase fee schedule."
- §12: "In the event of a conflict between these Terms and any agreement(s) between you and
  Coinbase, these Terms shall control."
- §13, the only address the terms give, under §13's heading "Information for California Residents":
  "If you have a question, complaint, or otherwise wish to contact us regarding the Market Data or
  these Terms, please contact us at: marketdata@coinbase.com."
- The rate limits (https://docs.cdp.coinbase.com/exchange/introduction/rate-limits-overview.md):
  "Requests per second per IP: 10" for the public endpoints.

The answers to the questions the pipeline asks. Where an answer says what one of the app's figures
is under the terms (a fixing, a generic price, a valuation), that is this Reading's careful reading,
not the terms' words, as the Kraken Reading marks its own:

- Collecting daily candles from the public endpoint and keeping them in the private store: §2 allows
  only "personal or research purposes", and the pipeline's purpose is an app for end users, which
  the licence excludes. Not covered.
- Computing derived closes: this Reading reads the reference close as a fixing or a generic price,
  and a holding valued at it as a valuation of a digital currency. §3.C forbids creating these
  "whether for internal use or otherwise", so a reference close that averages Coinbase's close with
  another exchange's needs consent even if it were never shown. Not covered without written consent.
- Use as a benchmark: §3.D counts combinations with other benchmarks or indexes as Derived Works,
  and each of its five cases ties the use to a financial product, a financial contract, a borrowing
  rate or a fund's performance. The app makes none of them; the consent asked still names §3.D,
  since a published reference close is a combination that anyone could reference.
- Display and redistribution: under §3.B the closes, and any chart, analysis or figure derived from
  them, may not be shown to anyone outside the project. Not covered without written consent.
- Attribution: the terms ask for none, and §4 gives no right to Coinbase's marks.
- Commercial use: §2 grants no licence beyond personal or research use, and §7 expects fees for the
  Market Data product a person subscribes to, so a consent for a paid tier may carry a price the
  terms do not state.
- Agent sessions: this Reading counts an agent session that reads Coinbase market data while it
  builds or checks the app as a use "for any other purpose related to the research, development, or
  operation of artificial intelligence technologies" (§3.E).

Decided:

- Coinbase stays off until it consents in writing: the pipeline reads no Coinbase candle at all, not
  only none shown, since §3.C reaches internal use; the private store holds none; and no agent
  session reads Coinbase market data unless a written consent names §3.E, since §3.E forbids its use
  "for any other purpose related to the research, development, or operation of artificial
  intelligence technologies" and the letter asks for consent under §2 and §3.B to §3.D only, so a
  consent to its uses alone does not lift this (sessions read Coinbase's terms pages only). The reference closes take Kraken's and Bitstamp's closes only, and a
  day with both takes their mean (Kraken's Reading of 2026-11-27 above). ADR-0037's cross-check uses
  Bitstamp alone.
- The Decision's Coinbase Exchange ticker fallback is not built, like Kraken's: the last good copy
  stays the fallback.
- A letter is needed: `docs/research/letters/coinbase.md` asks marketdata@coinbase.com for written
  consent to each use, item by item, under §3.B, §3.C and §3.D, and for a licence beyond §2's
  personal or research purposes, since §12 lets the terms control any agreement that conflicts with
  them. It waits for the owner to send it from the owner's address once the lessons no longer cite
  Coinbase (below; the tracker says when), and joins the owner's list; the answer is recorded here.
- With Coinbase off and Bitstamp's history waiting (the Reading of 2026-11-23), every day before the
  pipeline's first run has Kraken's close alone. Until Kraken's fourth yes, Bitstamp's history or
  Coinbase's consent, each coin's published series starts on the pipeline's first day with both
  Kraken's and Bitstamp's closes, not on the start dates of Kraken's Reading; a coin that Bitstamp
  does not list in the currency has no published series.
- The credit line and `DATA-LICENSE.md` name Coinbase only for closes that use Coinbase's; while it is
  off, the line reads "Reference closes derived from Kraken and Bitstamp public data; FX: ECB
  reference rates".
- The dated figures computed from Coinbase Exchange candles and shown to anyone are Derived Works
  displayed outside the project (§3.B): the drawdowns and monthly-purchase results in
  `packages/content/facts/education.json`, `packages/content/cycles/drawdowns.json`,
  `packages/content/templates/accumulate.json` and `packages/content/templates/cycle-plan.json`. The
  display bar already applied when they were computed, since the capture of 2025-12-05 has the same
  §3.B. This replaces the Coinbase half of the Kraken Reading's line "The dated Bitstamp and Coinbase
  figures already in the Learn facts stay"; its Bitstamp half stands.
- The next content change of the repository takes those figures down or re-sources them from
  Kraken's daily closes, not from Bitstamp's past candles, which the Reading of 2026-11-23 leaves
  unread; the Kraken Reading allows figures computed from Kraken's closes (per cent changes,
  drawdowns, time under water, with their dates) published without the closes behind them. So the
  per cent falls with their high and low dates are recomputed from Kraken's daily closes, with
  Kraken named as their source. The purchase-result ratios, counts and day counts are recomputed
  from them only where they fit those covered figures and the Kraken Reading's limit until its
  fourth yes (a figure over days where Kraken's is the only close is published without the closes
  behind it and never as a daily series or chart); otherwise they are removed with their copy. The
  dollar prices and any close shown (for example the "$2,420" close the ETH result is valued at) are
  removed, since they would give Kraken's closes back; and any figure Kraken's days cannot carry is
  removed with the copy that depends on it. Counsel and brand read the change. The letter asks whether Coinbase-derived figures
  may be shown; a yes may bring them back.
- If Coinbase consents, the pipeline reads its public candles at most once a second per address,
  well inside the stated 10, and the conditions of the consent are recorded here.
- Before a paid tier launches, Coinbase is written to again, whatever it allows for the free app, as
  Kraken is (Kraken's Reading of 2026-11-27 above), and no Coinbase-derived figure is used in a paid
  tier until Coinbase has reviewed that use.

### Reading of 2026-11-27: Bitstamp's first run reads the day before it

The Reading of 2026-11-23 says both that the pipeline reads no Bitstamp candle dated before its first
run and that from that run on it reads the previous day's candle once a day per pair. The two
sentences disagree on the first run only, whose previous day falls before it. The letter described a
daily read of the previous day's candle, and Bitstamp's answer allowed its public APIs for that use
while leaving its history for later.

Decided:

- The first run reads the previous day's candle, like every later run, and nothing older. No Bitstamp
  candle older than the day before the pipeline's first run is read until Bitstamp says its history
  is possible.
- `tools/data/sources/bitstamp.ts`'s header says so from its next change.

### Reading of 2026-11-30: Kraken says yes to the four questions

The owner sent the reply the Kraken Reading of 2026-11-27 describes, in the same thread, on
2026-11-27. Kraken's support answered each question for its Market Data Team the same day (19:48 PST),
and the owner relayed the answer on 2026-11-30:

1. The reference closes shown to anyone in the app's charts, the simulator, the value of a person's
   holdings over time and the public history pages, each coin's series loaded as a file anyone can
   save: "The price would be a derived metric as it would be referenced with other sources, this is
   permitted".
2. A person's CSV of their own holdings valued at them on a few dates, the French file showing the
   close it used: "Same as above".
3. The reference closes as a downloadable file in the public repository, for non-commercial reuse
   that grants no right in Kraken's own data: "Same as above."
4. Days or coins where Kraken's is the only close, credited to Kraken: "That is fine to include those
   dates."

Decided:

- No use of the four waits for Kraken any more. Each flag of the publish switch
  (`packages/data/src/publish.ts`) turns on by a pull request that cites this Reading once the work
  behind it is ready: the dataset and `DATA-LICENSE.md` in session 20b (#579), then the display and
  the tax-year files' value cells.
- The fourth yes ends the limits tied to it. Days where Kraken's is the only close are shown and
  published, credited to Kraken, and `DATA-LICENSE.md` lists them as Kraken's own closes (the Kraken
  Reading of 2026-11-27). Each coin's published series starts on its first day with Kraken's close
  (EUR: BTC 2013-09-05, ETH 2015-08-07, LINK 2019-09-25, SOL 2021-06-17, from the research of
  2026-10-16), which replaces the start rules of the Kraken Reading and of the Coinbase Reading of
  2026-11-27. A figure over such days no longer has to leave out the closes behind it or stay off a
  daily series or chart.
- What stands from the Kraken Reading of 2026-11-27: no Kraken file, candle, volume or trade enters
  the repository, and no per-exchange close of a day with more than one source; the per-exchange
  closes stay in the private store; the rate limits; the Kraken Ticker fallback stays unbuilt; Kraken
  reviews a paid tier first; the approval can be withdrawn (EEA §11.1); the owner keeps the thread.
- Bitstamp's conditions are unchanged (the Reading of 2026-11-23): `DATA-LICENSE.md` grants
  non-commercial reuse only, and its agreement is signed before a paid tier or its closes are taken
  out. Coinbase stays off (the Coinbase Reading of 2026-11-27).

### Reading of 2026-11-30: CoinGecko's prices keep ten significant figures

`/api/prices` and `/api/history` wrote CoinGecko's floats at ten decimal places. A coin under a
millionth lost its own digits: 3.123456789e-7 was stored as 0.0000003123, and 4.2e-11 as 0, which
the price schema then refused to tell from no price. `precision=full` asks CoinGecko for every digit
it has; the rounding was ours.

Decided:

- Both routes write a price or a close half-even once at ten significant figures, never at fewer than
  ten decimals (`QUOTE_FIGURES` and `QUOTE_DP` in `apps/web/lib/prices/precision.ts`, docs/DOMAIN.md
  §9). Every price of 0.1 or more is written as before; one under 0.1 is within 5e-10 of itself,
  relative.
- No record changes shape: the strings are longer, and the previous build's schemas read them (the
  read tests in `packages/app/src/lib/adapters/idb-store.test.ts`), so a rollback needs nothing.
- Copies stored before the change keep their ten decimals until the next fetch replaces them.

### Reading of 2026-12-01: `/api/prices` takes a second parameter

The Decision's "one route, one currency parameter" of 2026-10-17 no longer holds alone: since #641,
`v=2` adds each price's CoinGecko id to the answer, and the app asks with it. The rule and its
reasons: ADR-0052's Reading of 2026-11-30, "the live prices name their coin"; the snapshot's
shape: `docs/DOMAIN.md` §3.11.

### Reading of 2026-12-01: a day without trades has no close

On a day without trades Bitstamp's daily candle repeats the previous close, open, high and low equal
to it, at volume zero, and `tools/data/sources/bitstamp.ts` read only a candle's time and close, so
the daily job stored that frozen close as the day's. It happens to pairs already in
`tools/data/pairs.json`: read in memory, volumes only, etcusd, atomusd and skyusd had volume zero on
each of 2026-11-28 to 2026-11-30, and 14 pairs had such days in the 14 days to 2026-11-30. Kraken's
OHLC endpoint gives such a day a candle too, its eighth entry, the trade count, 0 (docs.kraken.com,
Get OHLC Data), while its bulk files, which filled the store's history (`tools/data/kraken-bulk.ts`),
have no candle for it. The two-close mean (Kraken's Reading of 2026-11-27) would carry a frozen close
into the reference close.

Decided:

- A daily candle without trades is no close, on both exchanges: Bitstamp's whose volume is zero,
  compared as a decimal and never as a float, and Kraken's whose trade count is 0. The readers leave
  it out, the store keeps no row for that day, and the daily job counts it as quiet, never as failed
  (`tools/data/daily.md`, Output).
- The reference close of such a day takes the other exchange's close alone, as a day with one
  source; a day without trades on both has no close of either.
- The rows stored before this rule for such days stay in the private store; the reference closes'
  work (#579) finds and drops them.
- This is the rule ADR-0052's Reading of 2026-12-01 waited for: a quiet pair no longer stores a
  stale close, so its condition that a Bitstamp pair enters by hand only after trading on every one
  of the last 14 days lapses for the next review. No pair is added by this Reading.

### Reading of 2026-12-01: the reference closes published

Kraken's third and fourth yes (the Reading of 2026-11-30, questions 3 and 4) are the answers two flags
of the publish switch rest on, and the work behind them is ready: the reference computation
(`tools/data/reference.ts`), the writer (`tools/data/dataset.ts`) and the dataset's terms
(`packages/data/DATA-LICENSE.md`). The private store was cleaned first (D4 below).

Decided:

- `PUBLISH.repository` (question 3) and `PUBLISH.krakenOnly` (question 4) are on
  (`packages/data/src/publish.ts`, citing the Reading of 2026-11-30); `display` and `csv` stay off
  until their own pull requests.
- The dataset is committed in `packages/data/prices`. Its writer's line of 2026-12-01: `dataset: 93
  coins, 142050 days, 125 two-source, 141925 kraken only`. It holds EUR only. A day with Kraken's and
  Bitstamp's closes holds their exact mean; a day with Kraken's close alone holds Kraken's own close,
  credited to Kraken (`only`); each coin's series starts on its first day with Kraken's close in the
  store. The last day is 2026-11-30.
- A1: no licence for reuse is granted yet. `DATA-LICENSE.md` says the files may be read but not
  reused; the grant is the owner's to choose, with counsel's analysis in #579's comment 7316772448.
- A2: a day with Bitstamp's close alone has no entry until Bitstamp's attestation covers such days:
  Kraken was asked about its own closes, Bitstamp was not (its Reading of 2026-11-23). One coin with
  EUR closes in the store has Bitstamp's alone, so the store's 94 coins with closes give 93 files.
- D4, the store's quiet rows (the Reading of 2026-12-01 on days without trades): Bitstamp's 57 rows
  dated 2026-11-26 to 2026-11-29 that could not be shown to be trading days were dropped (50 first
  days, all 2026-11-26, and 7 repeats of the day before); 143 rows of those days stay. Kraken's files
  were rebuilt from its API window and its archive, with 0 closes changed on a shared date and 0
  dates removed. Private commits c426e06 and 6546f66.
- D15: each coin's stated first day is the dataset's own (ADR-0052): BTC's is 2013-09-10, not the
  2013-09-05 the Reading of 2026-11-30 took from the research of 2026-10-16; ETH's 2015-08-07, LINK's
  2019-09-25 and SOL's 2021-06-17 match it.
- D18: CAKE-EUR's 2025-05-14 stays. Kraken's API candle for that day shows no trades, so the daily
  reader leaves it out, but Kraken's archive, which holds only intervals with trades, has the day, so
  the rebuilt store keeps the archive's close.

### Reading of 2026-12-01: the simulator's credit (K1, #668)

The Coinbase Reading of 2026-11-27 fixes the credit line, while Coinbase is off, as one line ending
in "; FX: ECB reference rates". The published dataset holds Kraken's own closes as well as the
two-close mean (the Reading of 2026-12-01 on the reference closes published), and it holds EUR only.

Decided:

- The credit has three forms, chosen by the days a chart or figure shows: the mean's line when none
  of those days is Kraken's close alone, Kraken's own line when every one is, and the mean's line
  with Kraken's own close where it is the only one when some are. The wording is
  `packages/data/DATA-LICENSE.md`'s, Credit.
- The simulator's Result shows the run's chart and its start-date table, so its days run from the
  table's earliest row's start to the run's end, for the coins with a share above 0.
- "; FX: ECB reference rates" is added only to values converted with the ECB's rates; the
  simulator, in EUR only, leaves it out.

### Reading of 2026-12-02: the ECB rates files

The Decision's FX row names the ECB's `eurofxref-hist` file for history. The dataset holds EUR only,
so a screen that shows a close in USD, GBP or CHF needs the rate of the same day, from the same place
as the closes.

Decided:

- The rates live beside the closes in `packages/data/prices`, as `EUR-USD.json`, `EUR-GBP.json` and
  `EUR-CHF.json` (`FxFileSchema`): the hosts already copy and serve that folder under the publish
  switch (`packages/config/vite/prices-plugin.ts`), and the mobile export check requires them
  (`apps/mobile/scripts/check-export.ts`), so the closes and the rates arrive together or not at all.
- Each rate is the ECB's string, unchanged: no rounding, no fill for weekends or TARGET closing days,
  no derived rate. The values are unchanged; the files reformat the ECB's XML as JSON and keep three
  currencies from 2013-09-10, which `packages/data/DATA-LICENSE.md` states. A committed rate never
  changes; a run that would change one is refused. The files start at the last rate day on or before
  the dataset's earliest first day (BTC's, 2013-09-10).
- A session runs `tools/data/ecb.ts` by hand beside `tools/data/dataset.ts`, in the same pull request
  as the closes it refreshes (`tools/data/README.md`, ECB); `.github/workflows/data-dry.yml` reads the
  file dry on each branch push that touches `tools/data`. The writer's line of 2026-12-02: `ecb: 3
  currencies, 3385 days, 2013-09-10..2026-12-01`.
- The terms, read on 2026-12-02. The ECB's disclaimer
  (https://www.ecb.europa.eu/services/using-our-site/disclaimer/), Copyright: "Subject to the
  exception below, users of this website may make free use of the information obtained directly from
  it subject to the following conditions:", among them "When such information is distributed or
  reproduced, it must appear accurately and the ECB must be cited as the source." and "If the
  information is modified by the user (e.g. by seasonal adjustment of statistical data or calculation
  of growth rates) this must be stated explicitly." The exception covers "documents that bear the name
  of their authors, such as ECB Working Papers and ECB Occasional Papers". On liability: "While the
  euro short-term rate (€STR), the euro foreign exchange reference rates and other price information
  published on this website are based on sources which the ECB considers to be reliable, the ECB
  accepts no responsibility or liability for any loss, damage, expense or claim incurred in connection
  with any decision made or action or inaction on the part of any party in reliance upon such
  publication." The rates page
  (https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html):
  the rates are usually updated at around 16:00 CET every working day, except on TARGET closing days,
  and are published for information purposes only. `packages/data/DATA-LICENSE.md` cites the ECB as
  the source and grants no licence for the files.

### Reading of 2026-12-02: the simulator in the plan's currency (#669)

The Reading of 2026-12-01 on the simulator's credit leaves the FX part out because the simulator ran
in EUR only. It now runs in the plan's pay currency, EUR without a plan, its closes converted with
the ECB's rate of each day; a weekend or holiday uses the last rate before it, at most 4 days
(`docs/DOMAIN.md` §3.11). Its credit adds "; FX: ECB reference rates" on converted values only, and
a line under it states the conversion and the carry, as the ECB's terms ask (the Reading of
2026-12-02 on the ECB rates files quotes them); a EUR run shows neither.

### Reading of 2026-12-02: the tax-year files' value cells

The publish switch's `csv` flag turns on, citing Kraken's yes to question 2 in the Reading of
2026-11-30 ("Same as above"). The French and Dutch tax-year files now fill their value cells from the
reference closes (`docs/DOMAIN.md` §3.13 owns the rules):

- The closes load for the log's coins only, only for a `portfolio-wide` or `wealth-snapshot` country,
  and only while the flag is on. The code keeps checking the flag, so turning it off again, as Kraken's
  approval can be withdrawn (EEA §11.1), brings back the empty cells and the header lines of before.
- A plan paid in USD, GBP or CHF gets its values converted at the ECB's rates with the core's
  `convertCloses`, as the simulator does (the Reading of 2026-12-02 on the simulator); the credit adds
  the FX part, and a conversion line follows it.
- The credit line follows the coin-days the file's values use, in the three forms of
  `packages/data/DATA-LICENSE.md` (the mean, Kraken's alone, or both), and none when no value uses a
  close.
- No header cell holds a semicolon, so the file writes the credit's FX part as " · FX: ECB reference
  rates".
- The files give only the closes of the dates a person's own sales, or the Dutch file's 1 January and
  31 December values, need, never a series. The paid-tier and non-commercial conditions of the Readings of 2026-11-23 and 2026-11-30
  stand.
- Under the export button the screen says the date up to which every coin of the log with a published
  series has reference closes, and which coins have none, once the dataset's index has loaded; it shows
  nothing while the index loads or after it fails, so the button never moves and the file explains
  itself.

### Reading of 2026-12-02: the Log form's price for an earlier date

The Log form fills a new purchase's price on an earlier date with the reference close of that day,
never a neighbouring day's (`docs/DOMAIN.md` §6, Fill a form row, owns the rules). Counsel's
conditions of 2026-11-05 stand as (a), a close reaches an entry only through the visible price field
and the person's Save, and (b), the entry stores no price, source or flag; (c) and (d) concerned
CoinGecko's cache and 365 days, not these closes, which Kraken's answers of 2026-11-27 and 2026-11-30
cover (the Reading of 2026-11-30, Kraken says yes to the four questions); this Reading is (e). The
fill runs while `PUBLISH.display` and `PUBLISH.csv` are on, since a saved entry gives the close back
as amount ÷ units in the backup and the CSV log, and it never fills an amount. Bitstamp's two-source
days rest on its non-commercial grant (`packages/data/DATA-LICENSE.md`), and the fill never runs in a
paid tier before Kraken's review (the Kraken Reading of 2026-11-27).

- The form reads the published files, the same ones the tax-year files read and never
  `/api/history`, once per open form, for the plan's listed coins and on a EUR plan only; USD, GBP and
  CHF plans keep the empty price and its line until their closes are converted.
- A line under the rows says the price is the day's reference close, not the purchase price, and the
  credit follows the coin-days filled in the three forms of `packages/data/DATA-LICENSE.md`, with no
  FX part, since a EUR close is not converted.

### Reading of 2026-12-02: the Log form's converted closes

The Reading above keeps USD, GBP and CHF plans out of the Log form's fill until their closes are
converted. They are now: on such a plan the form fills the euro close of that exact day times the
ECB's reference rate of that day, a weekend or holiday taking the last rate before it, at most 4 days
(`docs/DOMAIN.md` §6, Fill a form row). The form reads the rates file once per open form beside the
closes and converts with the same function the tax-year files use (`loadFileCloses`, the core's
`convertCloses`), so a converted close is the same value in both. A close with no rate in reach fills
nothing, and the form shows the earlier-date line, not "has no reference close", which would be
false; a failed read of the rates is a failed read. Counsel's ruling of 2026-12-02 (#709) words the
lines: a line under the close line states the conversion and the carry, as the ECB's terms ask (the
Reading of 2026-12-02 on the ECB rates files quotes them), and the credit adds "; FX: ECB reference
rates", both only when a converted value fills; a EUR plan shows neither.

### Reading of 2026-12-03: each exchange is read at most once a day, and never from a branch (#672)

The Reading of 2026-11-23 says the pipeline reads Bitstamp's previous-day candle once a day per pair,
as the letter described, and the daily job was meant to read Kraken once a day too. Counsel found
(#672) that the pipeline read both exchanges more often than that. The record, counted on
2026-12-03 from read-only run lists (`gh run list`) and, for the pairs, from each run's own count
lines; no value is recorded here:

- The private job, 2026-11-27: after the dispatch of 04:52 UTC (run 45942441377), three more
  dispatches read the same day again, runs 45946200069, 45951127772 and 45958129249, each 50 Bitstamp
  pairs and 52 Kraken pairs by its count lines.
- The private job, 2026-12-01: the scheduled run 46702750481, which started at 17:24 UTC, read all
  121 Bitstamp pairs and all 194 Kraken pairs again after the dispatch of 14:52 UTC that day (run
  46672478987) had read them, by both runs' count lines.
- The public dry run, `.github/workflows/data-dry.yml`: 76 runs from 2026-11-27 to 2026-12-02 (41 on
  2026-11-27, 9 on 2026-11-30, 22 on 2026-12-01, 4 on 2026-12-02), across 25 branches. 75 of them
  read every pair from the exchanges' public endpoints. The other, run 46571817049 of 2026-12-01
  (03:53 UTC, fix/data-no-trade-days), was cancelled partway: its log holds both Bitstamp count lines,
  58 EUR and 63 USD pairs, and no Kraken count line, so it read an unknown part of Kraken's pairs.
  A sample of the count lines: run 46558928572 of 2026-12-01 read 134 Bitstamp and 194 Kraken pairs,
  and run 46793953470 of 2026-12-02 read 121 and 194.

Decided:

- From the pull request that adds this Reading on, no run of the dry run it ships reads an exchange.
  The dry run makes the exchanges' hosts unreachable in its first step and runs the daily steps on a
  store seeded with a synthetic close of yesterday, which the day guard turns away
  (`tools/data/daily.md`, The dry run). A push that touches `tools/data/**` to a branch cut before
  that pull request merged, or a dispatch of the dry run on such a branch, runs that branch's old
  copy of the workflow, which reads every pair. So a remote branch cut before this pull request
  merged is rebased on main before any push, and the dry run is never dispatched on it; on
  2026-12-03 these were feat/bitstamp-description-match, feat/legal-drafts, feat/legal-drafts-rebased,
  feat/simulator-inputs, fix/kraken-lesson-figures and fix/price-coin-identity, besides this
  session's own branches.
- The private job reads each exchange at most once a UTC day: the day guard reads an exchange only
  while the store holds no close of yesterday for it or for an exchange that runs after it, and while
  its mark of the day, saved in the private repository's Actions cache at its first delivered answer,
  is absent, so a failed commit or push leaves the day read (`tools/data/daily.md`, The day guard).
  A delivered answer marks the day: a read pair, or a 200 answer the reader refuses as `malformed`,
  whose body may hold the closes. An HTTP error status, a rate limit, an error body (Kraken's `error`
  array, Bitstamp's error object), a timeout or a network failure carries no candle. The day is the
  exchange's, not the pair's: while no pair of that exchange has delivered an answer that day, such a
  failure leaves the day open, so a later run that day may read the exchange again; once one pair has
  delivered, the day is read for every pair of that exchange. Once one pair has delivered, a Bitstamp
  pair that failed that day has no Bitstamp close for it, and the day's reference close is Kraken's
  alone where Kraken has one; a Kraken pair that failed is read again by the next day's window (counsel's ruling on C2, #672;
  decided in #723, since marks per pair would help only a same-day dispatch).
  Kraken's job sends one request per pair, paced one a second, from one address per run.
- Whether to tell Bitstamp about the second reads is the owner's decision (counsel's finding 3).

### Reading of 2026-12-03: the pin's margin, no day pinned between 23:58:00 and 00:10:30 UTC (#726)

The daily job pins the UTC day both daily steps read (`tools/data/daily.md`, The day guard). From
#725 on, a run that reached the pin step with 120 s or less left in the UTC day slept until about
00:00:01 UTC and pinned the new day, so Bitstamp's step asked for the day that had closed 1 to 3 s
earlier. Bitstamp's reader excludes the open candle and returns no rows when no candle is dated that
day (`tools/data/sources/bitstamp.ts`), and the daily job marks the day at any answer the reader does
not refuse. A candle not yet rolled over would leave the day marked with no Bitstamp close, never
read again, and the day's reference close would be Kraken's alone; a candle not yet final would be
stored for good. A run whose pin step ran in the first seconds after midnight had the same exposure
before #725.

Read with WebFetch on 2026-12-03:

- Bitstamp's HTTP API reference, https://www.bitstamp.net/api/, the OHLC endpoint
  GET /api/v2/ohlc/{market_symbol}/: its parameter exclude_current_candle, "If set, results won't
  include current (open) candle." The page says nothing on when a candle is final, closed or
  delayed, and nothing on a cache for OHLC; its only cache sentence, "This API call is cached for 10
  seconds.", stands under the two open-orders calls.
- Kraken's REST reference for OHLC, https://docs.kraken.com/api/docs/rest-api/get-ohlc-data: "The
  last entry in the OHLC array is for the current, not-yet-committed timeframe and will always be
  present, regardless of the value of since." It gives no time at which a timeframe is committed.
- The support pages searched the same day: Bitstamp's FAQ, https://www.bitstamp.net/faq/, returned
  no text, and support.bitstamp.net did not resolve; Kraken's support search for "OHLC", on
  support.kraken.com, returned no article on candles.

Decided:

- Neither exchange's API reference, nor Kraken's support search for "OHLC" on 2026-12-03, states
  when a daily candle is final (Bitstamp's support pages could not be read that day), so the job
  takes the one publish time and cache the pipeline cites, the Reading of 2026-11-08, "a close dated
  D is final from 00:10:30 UTC on D+1": CoinGecko's 00:00 point appears at 00:10 UTC and its last
  point is cached 30 s. It is CoinGecko's bound, not the exchanges'; the job uses it as its margin
  because no other bound has a source (`docs/BUILD-PROMPT.md` asks for one before a rule on when
  external data is final).
- The pin step, in both workflows: with 120 s or less left in the UTC day, or less than 630 s past
  midnight, it sleeps until 00:10:30 UTC and then pins the day. It pins no day between 23:58:00 and
  00:10:30 UTC, so a run reads the day that closed at midnight only from 00:10:30 UTC on. The 120 s
  stay: a run that pins the running day has more than 2 minutes for the two cache restores before
  Bitstamp's step, which then starts before midnight while they take less than that, and its 8
  minutes end within the reader's midnight allowance of 8 minutes.
- The budgets: the pin step's wait rises from at most 121 s to at most 750 s, 13 minutes rounded up.
  The private job's timeout goes from 25 to 36 minutes (Bitstamp's step 8, Kraken's 10, the
  checkouts, the install and the commit 5, the pin 13), the dry run's from 27 to 38 (the same and the
  ECB's 2). `tools/data/workflow.test.ts` reads the pin's wait from the step's own numbers. #729
  raised both to 41 minutes the same day: the refresh step's 3 in each job and the upload's 2 in the
  private job (`tools/data/daily.md`, Where it runs and The dry run).
- A run reaches the pin step between 23:58:00 and 00:10:30 UTC as a scheduled run that GitHub
  starts late, a dispatch, a run queued behind another in the concurrency group `closes-store`, or a
  rerun (the rule on reruns: `tools/data/daily.md`, Where it runs). The schedule is 01:17 UTC, but
  from 2026-11-28 to 2026-12-02 GitHub started the job's five scheduled runs 7.5 to 21.5 h late, the
  last at 22:43 UTC on 2026-12-02 (run 46987891680); none of them started in that window.

Rejected:

- A margin of a few seconds after midnight: no source gives one, and it is the case the pin step had.
- Leaving an answer with no candle of the day unmarked: it would change the mark ADR-0059 sets at
  the first delivered answer (Decision 2), and the next run that day would read Bitstamp a second
  time.

### Reading of 2026-12-03: a published day keeps its sources (#672)

- A two-source day publishes the exact mean of Kraken's and Bitstamp's closes, so either exchange's
  close published beside it for the same date reveals the other's (counsel's C4, #672's D5). A
  published day therefore never moves between one and two sources: `tools/data/dataset.ts` keeps its
  committed row on every path and counts it as a source kept, and no flag publishes such a change
  (`--sources-change` is gone; `tools/data/README.md`, Dataset).
- The exits above that recompute the reference closes without a source (Bitstamp's agreement not
  signed before a paid tier, Kraken's yes withdrawn) apply to the days not yet published. If such an
  exit takes a source out, the published days that hold that source's close are to be removed, unless
  that source's agreement is signed. The writer has no path that removes a published day: it refuses a
  refresh in which a committed day vanishes, a committed coin file is missing, a coin file's first or
  last day differs from the committed `index.json` or the index does not list it, or coin files lie
  there without `index.json`. Removing published days, with a committed record of the removed dates
  that every later refresh honours so that a removed date is never written again, is built with its
  own Reading before a paid tier. Until then, an exit that takes a source out turns
  `PUBLISH.repository` off before any published day is removed, and while it is on no pull request
  removes a published day, a coin file or `index.json` by hand.
- Published days that hold a source taken out leave `main` only through the full exit: one pull
  request turns `PUBLISH.repository` off and empties `packages/data/prices`. The published-days check
  in `ci.yml`'s verify job passes a folder emptied at the head and has no other way through
  (`tools/data/README.md`, The published-days check). The published-days check refuses a re-entered
  date that any version of the history it reads holds with other sources, and a pull request in which
  more than one commit changes the folder (`tools/data/README.md`, The published-days check).
- The dataset through 2026-12-02 (#720) holds 229 two-source days in 57 coin files (its `dataset:`
  line), and each day Bitstamp is read adds more. Whether new days keep taking Bitstamp's close into
  the mean, though each published two-source day then keeps it unless removed, or the dataset leaves
  it out of new days now, ahead of the agreement the Reading of 2026-11-23 requires before a paid
  tier, is the owner's decision (#23, Needs the owner). No switch does the second today:
  `PUBLISH.krakenOnly` only lets a day with Kraken's close alone be published.

### Reading of 2026-12-04: the coins Kraken lists in US dollars only (#696)

- Eight coins of the catalogue have a Kraken pair in US dollars and none in euros: DCR, FF, LIT,
  NEXO, OKB, PEARL, PIEVERSE and STABLE (`packages/data/pairs.json`). `tools/data/dataset.ts` reads
  only `closes/kraken/<COIN>-USD.csv` for such a coin and writes each day as Kraken's US dollar close
  divided by the ECB's EUR-USD reference rate of that day, or on a weekend or TARGET closing day the
  last rate before it, at most 4 days, rounded half-even once to 10 significant figures and never
  fewer than 10 decimals (`convertedDays` in `tools/data/reference.ts`). The entry says
  `"sources": 1`, `"only": "kraken"` and `"from": "USD"`.
- The write rule: a day is written only once `EUR-USD.json` in the output folder holds a rate dated on
  or after it, so a day never takes a carried rate that a later ECB publication would replace. A day
  is never written twice with different values: it keeps its first close and sources, as the Reading
  of 2026-12-03 above keeps every published day's, and the published-days check compares `from` as a
  source. When Kraken lists such a coin in euros later, the writer keeps converting its US dollar
  closes for the dates before its first Kraken EUR close while its committed file holds a
  `"from": "USD"` day, and takes its EUR closes from that date on, so no published converted day
  vanishes.
- The order: a refresh writes the dataset, then the ECB's rates, then the dataset again when the rates
  were written, so the day the rates reach is written in the same refresh. The daily job's refresh
  step and its dry run check both dataset lines and sum their revised closes; the hand refresh runs
  the same order (`tools/data/README.md`, Dataset and ECB).
- Coverage: This Reading treats such a day as covered by question 4's yes, because the rounding gives
  Kraken's own close back (below); Kraken was not asked about a converted close. The rounding keeps it so: the converted close times the
  rate it used gives Kraken's own close back at its own decimals, a property of a 10-figure quotient
  for closes of up to 9 figures, tested in `tools/data/reference.test.ts`; on the store of
  2026-12-04, 1,580 of 1,580 real days came back exactly (counts only, no close printed).
- The credit: a `from: "USD"` day is credited as Kraken's alone, with the FX part, "; FX: ECB
  reference rates", added in euros too, since its value is already converted, and a line naming the
  coins whose closes are Kraken's US dollar closes converted at the ECB's rate of that day or each
  day, a weekend or holiday at the last rate before it (`packages/data/DATA-LICENSE.md`, Credit).
- LIT: Bitstamp lists LIT in euros and US dollars, and the store holds Bitstamp's LIT closes from the
  pipeline's first Bitstamp day, 2026-11-26. None of them enters a LIT day: every LIT day, those from
  2026-11-26 on included, is Kraken's converted close alone, so no published mean mixes a converted
  close with an exchange's own.

### Reading of 2026-12-10: the owner's four answers (#776)

This Reading builds on the "Reading of 2026-12-04: the coins Kraken lists in US dollars only" and on
the "Reading of 2026-12-03: a published day keeps its sources". The owner answered four questions on
2026-12-10.

1. No reuse licence is granted: `packages/data/DATA-LICENSE.md` does not change and keeps its "read
   but not reused" (Reuse), and the question is asked again when Bitstamp's attestation arrives
   (#579).
2. New days keep Bitstamp's close in the mean until M5 decides, by Bitstamp's agreement signed or by
   the removal planned before any paid tier. This answers the last point of the Reading of
   2026-12-03 named above.
3. One sentence on the past second reads of Bitstamp goes in the owner's next message to Bitstamp,
   for example when the attestation letter arrives; a session drafts it then.
4. The 8 coins whose closes are Kraken's US dollar closes converted (DCR, FF, LIT, NEXO, OKB, PEARL,
   PIEVERSE and STABLE) leave the record page, so no question about a converted close goes to Kraken:
   `NOT_LISTED` in `packages/app/src/features/record/site/coins.ts` keeps them out of the page's coin
   search and out of the coins its file read takes (`docs/DOMAIN.md` §3.11). A tab's record that still
   holds such a purchase keeps its line, its credit line gives the credit words without an end day,
   and the keep page still writes the purchase into the record file, so the file restores in the app
   with the same purchases. The rule is the page's alone: the app's catalogue and Log form keep the
   coins. The dataset keeps publishing their files, since a published day leaves `main` only through
   the full exit of the Reading of 2026-12-03 named above. The files the dataset keeps publishing, and
   the closes a kept line still draws, rest on the coverage of the Reading of 2026-12-04 named above,
   which Kraken was not asked to confirm.

## Disagreement

None beyond the source change recorded in ADR-0006.

## Corrections recorded on 2026-12-27

- 2026-12-27: the rows for live prices and recent charts are superseded by ADR-0067: every value uses the last daily
  reference close, so CoinGecko leaves with today's screens. The reference closes, their licences, their credits and
  every Reading on Kraken and Bitstamp stand, the conditions before a paid tier included.
