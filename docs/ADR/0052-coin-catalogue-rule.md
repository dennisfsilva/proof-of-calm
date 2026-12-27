# ADR-0052: The coin catalogue follows a published rule

Status: Accepted; superseded in part by ADR-0067 (the price route's allow-list, the paid price plan before launch) · Date: 2026-11-09 · Deciders: the owner, from session 14's analysis (#8)

## Context

The coin catalogue `packages/content/coins.json` holds 26 coins: AAVE, ADA, ARB, ATOM, AVAX, BNB,
BTC, DOGE, DOT, ETH, HYPE, LINK, LTC, NEAR, OP, PEPE, POL, RENDER, SOL, SUI, TAO, TON, TRX, UNI, XLM
and XRP. It is the prototype's own pick (ADR-0036's Reading of 2026-10-20, "The allow-list").

- It sets which coins a person can plan and log: onboarding's coins step, the plan's coin editor and
  Settings' coins tab. It is also the price route's allow-list (`apps/web/server/api.ts`).
- Stored entries accept any ticker (`CoinIdSchema`, `packages/core/src/schema/ids.ts`).
- No document sets a rule for the list. PEPE is in, while BCH and SHIB, usually in the top 30 by
  market value, are not. A hand pick reads as an endorsement, which ADR-0009 rules out.
- The reference closes (ADR-0036, `packages/data`) are to be the source of the tax-year files'
  values: no downloaded file holds values derived from CoinGecko data (ADR-0036's Reading of
  2026-11-08). ADR-0036 scoped the reference closes to BTC, ETH, LINK and SOL.
- France's file needs every coin held: form 2086 line 212 counts all digital assets, in any wallet.
  The Dutch value on 1 January counts all crypto. A coin without reference closes leaves those files
  incomplete.

## Options considered

1. **(a) Keep the hand-picked list.** Low coverage; calm; prices correct. It reads most as a
   recommendation. Tax-file values for 4 coins. The lowest cost.
2. **(b) A published rule of about 100 coins.** Covers almost every realistic monthly plan; calm;
   prices correct. It reads least as a recommendation, since the rule is neutral. Tax-file values for
   every coin, given the listing requirement. Costs CoinGecko's Basic plan and a quarterly review.
3. **(c) Any coin CoinGecko lists, found by search.** Covers everyone, but brings thousands of tokens
   and scams into the picker. Price correctness is weak: the same tickers on thin markets, and scam
   tokens shown beside the app's prices. Tax-file values mostly empty. Price calls are unbounded and
   the route becomes an open proxy.
4. **(d) The rule, plus unpriced "other coins"** (units and cost only). Covers everyone's records;
   calm; unknown coins show units only. Reads least as a recommendation. Tax-file values for the
   priced coins. Costs (b) plus a storage change.

## Decision

Option (b) now, (d) later if requests show the need, (c) never.

- **In:** about the 100 largest crypto-assets by market value (CoinGecko's ranking) that at least one
  of Kraken, Bitstamp or Coinbase lists against EUR or USD.
  - The listing requirement is the safety line: it keeps prices reliable, and it lets every
    catalogue coin get reference closes.
  - The size is a tidiness parameter and may be raised.
- **Out:** stablecoins and other fiat-pegged tokens, and wrapped, bridged and staked tokens. These are
  not separate assets, and staking is on the never list of `CLAUDE.md`.
- **Retired, not removed:** a coin that leaves the rule stays in the catalogue, marked retired. Its
  prices continue, so no one's entries are orphaned; the picker no longer offers it for new plans.
- **Review:** every quarter. A script proposes the diff from CoinGecko's ranking and the three
  exchanges' listings, with decimals per asset (`docs/DESIGN.md` §5 rule 7). A content PR applies it,
  with its sources dated.
- **The picker:** sorted by name, with a search field. It never shows rank, price or change.
- **"Missing a coin?":** a line in the picker opens an email to the owner's contact address. It
  tracks nothing (ADR-0028); its requests are the evidence for the size and for option (d).
- **The build:** it runs the unanchored design check first (blind designers, plus a walk along the
  app's defaults). That check may tune the size and the exchange set, not the shape of the rule.

This supersedes two parts of ADR-0036: the four coins its reference closes were scoped to, and the
hand-picked allow-list its Reading of 2026-10-20 records. The reference closes cover every catalogue
coin that Kraken, Bitstamp or Coinbase lists, and each coin's start date in the UI comes from the
dataset rather than from ADR-0036's list of four.

## Consequences

- The letters to Kraken and Bitstamp (`docs/research/letters/kraken.md`,
  `docs/research/letters/bitstamp.md`) ask for the rule's scope, and Bitstamp's asks that the
  agreement cover coins added under the same rule.
- The reference closes (#13) cover every catalogue coin that the three exchanges list, served per
  coin rather than bundled.
- CoinGecko's Basic plan (about $35 a month, ADR-0036) becomes necessary before launch: at full use,
  about 100 coins can pass the Demo plan's 10,000 calls a month. #21 takes that yes or no.
- Today's 26 coins stay. The first review applies the rule and lists any coin it retires.
- Option (d) returns only through a new ADR, with the requests from "Missing a coin?" as its
  evidence.

## Disagreement

None.

## Readings

### Reading of 2026-11-30: the design check tunes the exchange set and the size

The build's design check (planner, two blind designers, a judge; #578) settled what the Decision left
to it. The evidence, the measurements and the rejected designs: `docs/research/coin-catalogue.md`.

- **Exchanges: Kraken and Bitstamp only.** Wherever the Decision names "Kraken, Bitstamp or
  Coinbase", read "Kraken or Bitstamp". Coinbase is off (ADR-0036's Coinbase Reading of 2026-11-27):
  no agent session reads its market data, its product listing included, so a review cannot check
  its half of the rule, and a Coinbase-only coin gets no reference closes. Coinbase's listing counts
  again only through a later Reading, after a written consent that names §3.E. All 26 coins stay.
- **Size:** the 100 largest eligible coins that Kraken (status `online`) or Bitstamp (`trading:
  Enabled`) lists against EUR or USD; the listing comes before the count. A coin is retired when it
  falls beyond the 125th such coin, at once when it loses every Kraken and Bitstamp listing or enters
  an exclusion category, and restored when it is back within the 100th. The margin needs no stored
  state. The catalogue grows now; CoinGecko's paid plan stays a launch item (#519), and the size does
  not shrink to fit the Demo plan.
- **Matching:** out are CoinGecko's 15 categories of stablecoins, synthetic dollars, wrapped,
  bridged, liquid-staking and restaking tokens and tokenized assets (never its real-world-assets
  category), plus a hand list with a reason per entry, `tools/catalogue/overrides.json`.
  An exchange market maps to a coin by CoinGecko's coin id, confirmed against the exchange's own
  listing. Invisible characters, a ticker the id schema refuses, a duplicate symbol and an exchange
  code that differs from the ticker go to a person, never into the file. A key never changes: TON
  stays TON and Toncoin; Lighter enters as LIT through Kraken's LIGHTER, whose LIT is another coin.
- **Retired:** an entry carries `"retired": "YYYY-MM-DD"`, which the loader strips. `COINS` keeps
  every coin for prices, histories and red days; the pickers offer only the coins not retired; a
  template coin is never retired.
- **USD-only coins** (Kraken lists only a USD pair) stay in. Their closes are collected in USD; their
  EUR series, an ECB conversion or none, is the data session's choice (#579). Until then the
  simulator shows its line for a coin without reference closes.
- **Sources:** Kraken's AssetPairs and Ticker, Bitstamp's trading-pairs-info, and CoinGecko's
  markets, categories and exchange tickers; no Coinbase URL. The review stores pair names, CoinGecko
  ids and names without CoinGecko's notes; no price, market value or volume is stored or printed. A
  new coin's decimals are the fewest d, 0 to 8, at which 10^-d of its EUR price (USD for a USD-only
  coin) is at most 0.01, the price read once from Kraken's Ticker (Bitstamp's for a coin Kraken does
  not list) and held in memory. Existing coins keep their decimals.
- **The simulator:** its line "No reference closes for {coin} yet" keeps "yet": every catalogue coin
  has a pair the daily job reads. ADR-0036's Reading of 2026-11-30 (Kraken's yes) starts each series
  at Kraken's first close, which replaces "a coin Bitstamp does not list in a currency has no
  published series".

### Reading of 2026-11-30: the first review

The first review of 2026-11-30 grew the catalogue from 26 to 101 coins, none retired (#628; the run:
`packages/content/README.md`, The catalogue). Wherever the text above says "26 coins", read the
catalogue before that review.

### Reading of 2026-11-30: Bitstamp pairs matched by their description

The Matching rule above gains one exception (#631). When CoinGecko's tickers map no Bitstamp market
to a coin of the catalogue or an entering coin, the review matches Bitstamp's active EUR and USD
pairs by Bitstamp's own description of the base and prints each match as needing a human. A pair is
recorded only once a person confirms it in `tools/catalogue/overrides.json`'s `bitstamp` list
(`packages/content/README.md`, The catalogue). The first dry run found 14 catalogue coins and one
entering coin with such pairs, 30 in all. They stay unconfirmed until a pairs-only write or the next
review (#635), because a `--write` on 2026-11-30 would also have entered SENT outside the quarterly
cadence.

### Reading of 2026-12-01: confirmed Bitstamp pairs written between reviews

On 2026-12-01 the 14 catalogue coins of the Reading above were confirmed (#635): ZEC, CC, QNT, MNT,
VVV, MORPHO, WLD, ZRO, WLFI, RAY, APT, XTZ, MON and STRK, 28 pairs. For each, Bitstamp's description
equals CoinGecko's name without its note, the ticker is not in `KRAKEN_HELD_CODES`, and the asset is
the same: Bitstamp's currency listing (`https://www.bitstamp.net/api/v2/currencies/`) gives the same
name on the coin's chain, and its books were compared with Kraken's pairs of the coin in memory, no
price stored. By that day CoinGecko's Bitstamp tickers mapped STRK's pairs to `starknet`, so the
dry run no longer asked about them.

The same asset is not enough. `tools/data/sources/bitstamp.ts` reads a candle's close and not its
volume, and a day without trades repeats the previous close, so a quiet pair would store a stale
close as the day's and ADR-0036's two-close mean would carry it into the reference close. The 28
pairs' daily candles for the 14 days to 2026-11-30 were read in memory, their volumes only counted:
15 pairs traded on every day and were written into `tools/data/pairs.json`, CC's, QNT's, WLD's and
XTZ's EUR and USD, ZEC's, MNT's, VVV's, ZRO's, WLFI's and MON's USD, and MORPHO's EUR. The other 13
had zero-volume days and are left out: APT's (EUR 13 days, USD 14), RAY's (EUR 9, USD 6) and STRK's
(EUR 6, USD 12) both pairs, so their entries left `tools/catalogue/overrides.json`; and the other
quote of the seven coins with one pair (MNT's EUR 11 days, ZRO's EUR 8, WLFI's EUR 7, MON's EUR 4,
ZEC's EUR 3, VVV's EUR 2, MORPHO's USD 1), so those entries confirm the written pair only and their
reason names the pair that waits. The 13 wait for a rule on zero-volume candles in the reference
closes' work (#579), then the next review. Until that rule exists, a Bitstamp pair enters by hand
only after it traded on every day of the last 14. STRK's pairs are mapped by CoinGecko, so the next
review proposes them without a person: whoever runs it checks their volume first.

The 15 pairs were written by hand, without a review: `coins.json` and `coins-review.json` did not
change. Each confirmed entry and its reason is in `overrides.json`'s `bitstamp` list. Their closes
start with the next daily run; Bitstamp has no catch-up, so no earlier day is read (ADR-0036,
Reading of 2026-11-23). SENT, the entering coin, and the five names CoinGecko now gives differently
wait for the quarterly review. Between reviews, whenever only pairs change, this is the way: confirm
each pair in `overrides.json` after 14 days of trades, write the same symbols into `pairs.json`, and
record a Reading here.

### Reading of 2026-11-30: the live prices name their coin

The ticker check of the history route now covers the live prices too (#627). `/api/prices?v=2` adds
`geckoIds`, the catalogue's CoinGecko id for each priced ticker, and the app asks with `v=2`; an answer
without `v=2` is unchanged, so a cached client keeps working. The core's `priceOf` gives a plan coin the
price only while that id is the one the plan stored, so a coin imported under a ticker that now names
another coin (LIT held as Litentry, LIT listed as Lighter) has no live price on Today, the Log and
Portfolio, and the one-tap asks for its units. The check runs on the server's copy of the catalogue,
which keeps it out of Today's chunks (`docs/DOMAIN.md` §3.11).

### Reading of 2026-12-01: the readers store no close for a day without trades

The Reading of 2026-12-01 on confirmed Bitstamp pairs kept 13 quiet pairs out until a rule on
zero-volume candles existed. ADR-0036's Reading of 2026-12-01 ("a day without trades has no close")
is that rule: both readers now leave such a day out. So the 14-day condition for a pair written by
hand lapses, and the 13 pairs enter at the next review on the description and identity checks alone.

### Reading of 2026-12-01: a coin's identity lives in the plan

A coin's identity lives only in the plan's stored `geckoId`; out of the plan, a ticker reads as the
coin list's coin under it, and no stored shape changes (#644). Until now Add missing took a file's
entries for a coin this plan lacked as the bare ticker, so Litentry's units imported into a plan
without LIT read as the list's LIT, Lighter, and took Lighter's price. Add missing now reads each of
the file's coins by the file plan's coin, else the list's: a coin the list does not hold under the
file's id (Litentry, or any coin off the list) joins this plan at 0 %, also on a re-import, which
repairs earlier imports whose entries kept the file's ids, unless this device holds a live entry of its own under that ticker, which
reads as the list's coin and would change with it; a coin this plan holds under another id, or that
such an entry holds under the list's, is left out and counted as `other`;
a join past 20 coins refuses the import. Replace and the import with no plan are unchanged; the DCA
plan page reader reads a coin its file gives no id by the page's own catalogue first (`docs/DOMAIN.md`
§7). This also keeps a coin off the list safe from a later list entry under the
same ticker, which is how LIT happened. The rule and the counts: `docs/DOMAIN.md` §3.11 and §3.13.

### Reading of 2026-12-04: the USD-only coins take an ECB conversion

- The choice the Reading of 2026-11-30 left to the data session is made: a USD-only coin's EUR series
  is Kraken's US dollar close converted at the ECB's EUR-USD reference rate, published as Kraken's
  close alone, converted from US dollars, with `"from": "USD"` (ADR-0036's Reading of 2026-12-04, `packages/data/DATA-LICENSE.md`).
  The eight coins are DCR, FF, LIT, NEXO, OKB, PEARL, PIEVERSE and STABLE; LIT takes none of
  Bitstamp's closes.
- The simulator's line "No reference closes for {coin} yet" still keeps "yet": a USD-only coin shows
  it until the first refresh after this Reading writes its days, and every catalogue coin still has a
  pair the daily job reads.

## Corrections recorded on 2026-12-27

- 2026-12-27: the price route's allow-list and CoinGecko's Basic plan "before launch" are superseded by ADR-0067: every
  value uses the daily reference close, and every coin of the catalogue has one. The catalogue's rule, its review and
  its start dates stand.
- 2026-12-27, the re-plan of the same day (`docs/UX.md` §12): "Missing a coin?" is kept, as the last line of the search
  for a coin.
