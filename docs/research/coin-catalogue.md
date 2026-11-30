# The coin catalogue rule: the design check

Research date: **2026-11-30**. Scope: how the coin catalogue rule of ADR-0052 is built, and the two
things its Decision leaves to the build's design check, the exchange set and the size. ADR-0052's
Reading of 2026-11-30 owns the decisions; this file holds their evidence. The source is issue #578:
the four reports posted as its comments on 2026-11-30, all at main e4cee2d8b.

## 1. Why a decision was needed

- ADR-0052's Decision, "The build": "it runs the unanchored design check first (blind designers,
  plus a walk along the app's defaults). That check may tune the size and the exchange set, not the
  shape of the rule."
- #578's carry-over from session 19's docs pass: ADR-0052 has the catalogue and the simulator
  cover every coin that Kraken, Bitstamp or Coinbase lists, while ADR-0036's Coinbase Reading of
  2026-11-27 keeps Coinbase off (the pipeline reads no Coinbase candle, and no agent session reads
  Coinbase market data unless a written consent names §3.E). Under that Reading a coin listed only
  by Coinbase gets no closes, and a coin Bitstamp did not list in a currency had no published
  series. The carry-over asked whether Coinbase's listing still counts and what the simulator shows
  for a coin with no series.
- The catalogue, `packages/content/coins.json`, holds 26 coins, the prototype's pick. About 100
  coins reach the three pickers (today a list of one Add button per coin), the price and history
  routes, the daily job's pairs (`tools/data/pairs.json`), Today's script budget and the CSV
  import's left-out lines.

## 2. Method

1. **The planner** wrote the first design (comment 7277079940): ten open decisions, D1 to D10, each
   marked with what it ran and what stayed unverified.
2. **Two blind designers**, who saw no plan, no comment and no other report:
   - designer A, from the code, the data and the hosting (comment 7277270485), read the live
     listings of Kraken, Bitstamp and CoinGecko between 11:20 and 11:35 UTC and built the web host at
     26 and at 101 coins;
   - designer B, from the people's journeys along the app's defaults (comment 7277196511), enlarged
     the catalogue to 100 plausible entries in its worktree, served the build with
     `tools/serve/vercel-local.ts` and walked onboarding, Settings, the simulator and the import in
     Playwright's Chromium, with the clock at 2026-11-30 and the time zone Europe/Lisbon.
3. **The judge** (comment 7278027176) read the three, re-ran the live listings, a web build at 26 and
   at 101 coins, the walk in Chromium and the `retired` field through the schemas, and checked every
   cited line. It audited 101 claims (planner P1 to P36, designer A A1 to A49, designer B B1 to B16):
   80 true, 18 partly true, 2 false (P24: "bit" finds only Bitcoin and Bittensor under substring
   matching; A14: the history route must move before the catalogue grows), and one unverified claim
   it verified itself (P18, the category ids).

Each worktree was restored after its run: the enlarged catalogues reverted, the servers stopped and
the scratch files deleted, CoinGecko data included. No one called a Coinbase endpoint.

## 3. The candidate designs and the verdicts

| # | Question | Candidates | Verdict | What it rejected, and why |
|---|---|---|---|---|
| S1 | The exchange set | Planner and A: Kraken and Bitstamp. B: all three, so a Coinbase-only coin can still be logged and counted in France's file | Kraken and Bitstamp | B's three: a quarterly agent review cannot check the Coinbase half (ADR-0036 counts the product listing as market data), and a Coinbase-only coin gets no closes, so France's file could not value it anyway. Coinbase returns only through a Reading after a consent that names §3.E |
| S2 | The size and the cut | Planner: the 100 largest eligible coins, no margin. A: the same, retired beyond 125 or when delisted. B: in at 100, retired below 150 at two reviews in a row | The 100 largest eligible listed coins; retired beyond the 125th, at once when delisted or newly excluded; restored within the 100th | "The 100 largest eligible, then filtered" (85 coins, a count that floats); B's two-review rule (stored history, a collapsed coin offered for six months); no margin (OP, the 104th listed coin, would retire at once) |
| S3 | Coins Kraken lists against USD only | A: the data session decides, or the rule requires a EUR market | Keep them; their EUR series is #579's choice | Requiring a EUR market: "against EUR or USD" is part of the rule's shape, which the check may not change |
| S4 | CoinGecko calls at about 100 coins | Planner: N = 47 keeps the worst case under Demo's 10,000 calls a month. A: the history route moves to the reference closes first | The catalogue grows now | Shrinking to fit Demo (launch needs a paid plan for its commercial rights, #519); moving the history route first (it waits for the dataset and the publish switch) |
| S5 | What the review stores | Planner: decimals from CoinGecko's price, its terms unsettled | Pair names, CoinGecko ids, cleaned names; decimals from Kraken's Ticker in memory | CoinGecko's price as the decimals' source: its API Terms 6.2 forbid deriving from its data |
| S6 | The exclusions | Planner: categories plus a hand list. A: categories plus `tools/catalogue/overrides.json` (planned: M2) with reasons | 15 categories plus the overrides with reasons; human-only cases listed | The real-world-assets category (it holds LINK, XLM and seven other listed coins); SPX6900 kept by hand, since CoinGecko files it as bridged |
| S7 | The retired mark | Planner and A: an optional date, stripped by the loader. B: a retired coin stays addable while the saved plan holds it | `"retired": "YYYY-MM-DD"`, stripped; `COINS` for every consumer, `OFFERED` for the pickers | An unstripped field: both schemas refuse it, and `addCoin` would carry it into stored plans |
| S8 | The picker | Planner: a field filtering the list, substring match. B: prefix match of ticker or name word, aliases, the list folded behind "Show all" | B's design with the planner's platform parts | Substring matching ("a" gives 49 matches against 10; "ton" finds Canton); aliases, deferred until a stored field with a source; a field without the fold |
| S9 | "Missing a coin?" | Planner: hidden while no address is set. B: the rule always, the email part once an address is read | B's | The hidden line, which leaves "no match" with nothing before launch |
| S10 | The import's left-out lines | B: the line promises Coins & split for any coin | A branch of its own | The promise for a coin outside the list, already false on main |
| S11 | The simulator and the tax-year files | A and B: drop "yet" | Keep "yet"; the dataset index, wordings and tax notes go to #579 | Dropping "yet": with Kraken and Bitstamp only, every catalogue coin has a pair the daily job reads |
| S12 | Today's budget | A: a guard in `tools/size/today.ts`. Planner: red-day takes names from the plan | A's guard, built with the first review; red-day keeps its import | Moving red-day off `COINS` now: the catalogue chunk stays outside Today's counted chunks |
| S13 | The daily job's pairs | Planner and A: the script writes `tools/data/pairs.json` in the same PR | Adopted, both quotes kept | EUR-only collection: Bitstamp's day cannot be read again and the USD-only coins need USD |

The judge's six branches: the review script, this Reading, the picker's search, the import's lines,
the first review, and the picker's visual baselines, in four waves.

## 4. Measurements

On 2026-11-30, UTC, as the judge's report gives them. No price, market value or volume is recorded.

- **Sources read:** CoinGecko's category list (858 categories, 11:41:57), its markets ranking by
  market value in EUR (11:42:04), the 15 exclusion categories (11:42:38 to 11:44:44, three re-read at
  11:54 after HTTP 429), its Kraken and Bitstamp exchange tickers (11:46); Kraken's AssetPairs
  (11:42:11: 1,120 online EUR and USD pairs); Bitstamp's trading-pairs-info (11:42:19: 224 enabled
  EUR and USD pairs).
- **The cut:** 198 eligible coins and 135 eligible listed coins in CoinGecko's first 250. Of the
  first 100 listed, 68 are on Kraken and Bitstamp, 25 on Kraken in EUR and USD, 7 on Kraken in USD
  only (OKB, PIEVERSE, PEARL, NEXO, STABLE, FF, DCR), none on Bitstamp alone. 75 coins enter, none
  retires, OP stays as the 104th: 101 coins offered. Filtering after the count gives 85.
- **Matching risks:** Kraken's LIT is another coin, Lighter is Kraken's LIGHTER (USD); Bitstamp's
  GRAM is TON; Kraken's M is `cancel_only`; STABLE's name carries two U+200B; one ranked ticker fails
  `^[A-Z0-9]{1,12}$`.
- **Prices route:** one call for 101 ids in EUR, USD, GBP and CHF answered 200 with 29,179 bytes.
  Keyless CoinGecko refused the 9th to 11th calls at about 7.4 s spacing.
- **The daily job's pairs:** 332 at 100 coins plus OP (Kraken 194, Bitstamp 138), about 5.5 minutes
  of the step's 8 at one request a second; 170 with EUR only; 102 today.
- **Build:** `node tools/size/today.ts --warn` reads 46,040 bytes for Today at 26 coins and 46,038 at
  101, in 3 chunks each. The catalogue chunk grows from 586 to 1,873 bytes brotli and loads on Today
  only through the red-day model, when the person holds coins. `pnpm validate:content` at 101 coins:
  0 problems.
- **Walk:** at 360 px, 101 Add buttons make a page of 3,203 px with 102 Tabs; with a search field and
  no fold 3,267 px and 103 Tabs; with the fold 800 px and 3 Tabs. At 1280 px and 125 %: 1,743 px,
  then 1,807, then 600.
- **Decimals:** the rule matches 13 of the 26 existing coins.

## 5. What is left

**To the owner.** None of these blocks the build.

- CoinGecko's paid plan before launch (#519): the catalogue grows now.
- A mailbox and a contact address that is read (`docs/OWNER-SETUP.md`): the rule line ships, and the
  email part stays hidden until the address is set.
- The Coinbase letter (`docs/research/letters/coinbase.md`): a consent that names §3.E would add a
  Reading to ADR-0052, nothing more.

**To session 20b (#579).**

1. The by-hand Kraken backfill of the 75 new coins (`tools/data/backfill.md`) before closes are
   published; the daily job reads their pairs from the morning after the first review merges.
2. The seven USD-only coins' EUR series: an ECB conversion of their USD closes, or none, with its
   wording.
3. The per-coin dataset index (first and last day), for the simulator's mark and each coin's start
   date, and "Fill in from your plan" naming any coin it cannot simulate.
4. The tax-year files' per-coin notes and the screen line before download, once closes fill them.
5. `docs/EDUCATION.md` §7 and §8 and the simulator's start line: "the first day with closes from two
   exchanges" is stale since ADR-0036's Reading of 2026-11-30.
6. If the first review's dry run passes 6 minutes, the daily step splits per exchange.

**Later.** The retired-coin lines in the picker and the import, built by the first review that
retires a coin; aliases for former tickers (MATIC, RNDR) once requests show the need.
