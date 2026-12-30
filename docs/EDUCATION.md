# Education: the Learn modules, the simulator and the Red day page

> 2026-12-27: this document describes Learn as built. It leaves with the planner (ADR-0071), and so does this
> document but for §9, the sources, which the public pages cite. The limit of 7 does not bind the public site's guides.
> Voice: `docs/BRAND.md`. Where each text goes:
>
> | Text | Its place in the new product |
> |---|---|
> | Start here | Help and About say what the product is and what it is not. The text on averaging and on holding goes: the plan is a reminder now, not a strategy |
> | Risk honestly | The Risk page, in both languages |
> | Cycles | Goes. It explained the sell window |
> | Taxes where you live | The guide to Portugal's rule, and "Conditions and source" on a purchase's page, from the country's profile |
> | Noise | Goes. The landing page says in one line what the product leaves out |
> | When the market drops | Goes with the Red day page. The falls it dates stand on the Risk page |
> | Simulator | Goes (`docs/UX.md` §12) |
> | The country cards | Go. The profiles stay (ADR-0031) |

7 modules at launch and no more. Each is one idea, under 400 words, one chart only where it earns
its place, one caveat, a reading time in whole minutes (the formula: `docs/CONTENT-STYLE.md` §5) and a
"last reviewed" date. Modules are MDX files in `packages/content/learn/` with front
matter validated by a schema; every statistic in them has a source and a date in §9 and is flagged by
the owner's review run when older than a year (`docs/CONTENT-OPS.md`). A module carries no warning line at the top: the caveat box and the dated
figures do that work, and the disclosures sit at decision points (`docs/LEGAL.md` §4). The Learn
index is an app screen and carries no site line (`docs/LEGAL.md` §5); its public copy under `/en/learn`, the
index and every module, is a prerendered site page with the site line, Taxes ending with every country's
row and each country's card a page under `/en/countries` (ADR-0045, Deviations of 2026-11-15). The index ends with the country
library: `/learn/countries` lists every shipped profile but the generic one, sorted by name, each with its
last-reviewed date, and `/learn/countries/<code>` (the code in lower case) shows that country's card; any
other code, the generic profile's included, lands on the list. Voice and the banned words:
`docs/CONTENT-STYLE.md`. Decision records: ADR-0011, ADR-0013, ADR-0047.

Education is contextual first, indexed second. A link ships with its module, so no link waits for its
text. Small "Why?" links beside the things people wonder about open the module in a sheet without
leaving the screen:

| Where the link sits | Opens |
|---|---|
| "Tax-free from <date>" on an opened Log row (#162), and on a lot once a screen lists lots | Taxes where you live (the country section) |
| The sell window on Plan and the strip | Cycles → "the window is a discipline device" |
| The hold phase on Today | Start here → "why some people hold" |
| The 3 sell parts | Cycles → "selling in 3 parts" |
| The figure on the fall page (`/learn/fall-under-way`) | When the market drops |
| The P/L line on Portfolio, shown whenever the P/L line shows (every state but a held coin with no price) | Risk honestly |
| The simulator's result | Simulator → "what this does not show" |

## 1. Start here

**Idea**: averaging takes away the timing decision, not the risk.
**Says**: what dollar-cost averaging is (the same amount on the same day, whatever the price), what
it does (removes timing decisions: the amount and the day are set in advance, so news and price
moves change neither) and what it does not do (it does not make crypto less risky; it does not
guarantee a profit; it can still lose money for years, and it can lose all of it). Why some people
hold (what the hold phase is, why some people follow the rule, and that it is a rule, not a
forecast). What Proof of Calm is: a planner, a log. What it is not: an exchange, a wallet, a signal,
a tax tool, advice; no news, no feed. Where the data lives (the browser or installed app it was
recorded in; the account joins this line when accounts ship), how to keep it (a JSON backup in
Settings, since the CSV log restores nothing) and what we never hold (keys, funds, exchange logins).
**Chart**: none.
**Caveat**: "Skipping a month because of the price, or moving a buy to wait for a lower one, brings the
timing decision back".
**Facts needed**: none beyond the product description.

## 2. Risk honestly

**Idea**: you can lose everything, and the order of operations matters.
**Says**: crypto assets have fallen by 75 % or more several times, and smaller coins by
more than 90 % (dated figures from §9); an exchange can fail and take deposits with it
(Mt. Gox and FTX, each one dated, sourced event, §9 rows `d.mt-gox` and `d.ftx`); leverage turns a drawdown
into a liquidation (one dated figure: CoinGlass's liquidations of 10 Oct 2025, §9 row `f.leverage`); scams follow the
same patterns every cycle (6 signs of a scam in plain words, each quoted from the ESAs' factsheet in its own §9 row
`e.unknown-platforms` to `e.address-poisoning`). The order, as the FCA's InvestSmart page gives it and in its words
(§9 row `m.emergency-fund`): short-term debt paid off first, then an emergency cash fund (3 to 6 months of
outgoings, attributed to the many experts the page cites), both before investing, and never a credit card to buy
an investment; no step the page does not hold.
Self-custody basics in 5 sentences: what a seed phrase is, never typed into a website, hardware
wallets, a test transaction first, a request for it is a warning sign of a scam, whoever it seems to come from (§9 rows
`e.seed-phrase-requests` and `e.impersonation`).
**Chart**: one bar chart of maximum drawdowns per asset and cycle (categorical by asset, with values
labelled, from `packages/content/cycles`). Directly under the chart sits the first-view sentence for
historic data of `docs/LEGAL.md` §4, in its intraday form for the rows that are falls from intraday highs to
intraday lows: "[Source] intraday highs and lows in US dollars, [first date] to [last date]; the falls are
Proof of Calm's own computation. Past performance is not a reliable indicator of future results.", as §6
says for the Red day page; a row with `basis: 'close'` in the cycles file, a fall from the highest to the lowest
daily close, names its source under "daily closes" instead (§4's forms), and once the rows mix the two the
chart's table adds a last column, `Source`, with each row's publisher. The Risk page's table has words for falls
within the day alone, and its build stops at any other (`docs/DESIGN.md` §8). The publisher shows as
attribution text, never as a link to the exchange's domain (`docs/LEGAL.md` §3.4).
**Caveat**: "The deepest falls so far are not a limit: a coin can fall further, to zero."
**Facts needed**: §9 a, b, d, f, m and the e rows of the signs (c stays out: the module quotes no
current-cycle figure).

## 3. Cycles

**Idea**: 4 cycles are 4 data points, not a law (an idea holds no
historic figure or pattern, §6's Idea).
**Says**: halving dates and what a halving is (one sentence of mechanics); each cycle's high, trough
and the months from halving to high; why some people build plans around it (the Cycle plan template
does); why it may not repeat (ETFs, miner economics, macro, the sample size). What the sell window is
for: it is a discipline device that decides *when* in advance so that nobody has to decide *now*; it
is not a forecast, though the Cycle plan's dates rest on one. Why selling in 3 parts: over 3 months or more,
one bad week cannot decide every sale.
**Chart**: none. The cycles' figures are a Markdown list: a table needs `remark-gfm` and new elements,
and the line chart needs licensed data.
**Caveat**: "If the next cycle looks like the last 4, that will be luck as much as structure."
**Facts needed**: §9 a, g, h, i. Fact j stays out: a next-halving date beside the months from halving
to high would give the reader the sum for a date.

## 4. Taxes where you live

**Idea**: where you live decides what holding means for tax, and the rules keep changing.
**Says**: the user's country card first, then the library of the other countries. The lead is the card
of the rules the plan's country runs on, at level 2 with the id `your-country`, above the module's text,
on the route and in the sheet; a plan on `XX`, or in a country with no profile, gets the generic card, and
with no plan there is no card. On the route, below the text, `Other countries` lists the library without
the plan's country; with no plan, on `XX` or in a country with no profile, `Countries` lists every row.
The sheet shows the card and no list. A profile that fails to load fails the route to its screen boundary
and the sheet to the "Why?" link's toast: the text never shows without its card. The card opens with
the summary, the classification, the taxable events, the rates, and the allowances. Then the holding rule,
with every one of the profile's conditions under it: the card never states an exemption without its
condition. Then the lot rule, losses, reporting, and the questions for an accountant. Each rule carries its
Sources link; the date line and the profile's sources close the card. The text, under 6 headings
in this order, words #24's D2 sentences P1 to P11 (`packages/content/src/taxes.test.ts` pins them):
what Proof of Calm shows (an opened purchase or entry of coins added in the Log shows the day it passes
the plan's holding rule, "Tax-free from" or "Long-term rate from"; the app cannot check the rule's other
conditions); the tax-year file (exported in Settings for one tax year, data from the log, not a tax
computation); what it does not compute (no taxable gain or loss, no rate, no allowance or threshold
test, no tax due; Portfolio's P/L is no taxable gain, with no difference between the two named, since
a list of them reads as a recipe); when no date appears (a country rule with no
holding period, the general profile's rule, the rules not loaded on the device; a holding period of
the person's own dates the Log while the cards and the file keep the country's rule); when a rule
changes (Today's dated notice with a button to review the plan; the plan keeps its holding rule until
the person changes it); how fast rules change: 5 dated examples, one per §9 row k fact but
`k.ie-2026`, each at most 20 words by the loader's count (`%` is no word), opening with its country and
when and closing with its source, and worded only from its fact, with no sentence that counts or sums them. Portugal's example names no rate, since Lei
24-D/2022 does not print it; Portugal's card keeps its own.
**Chart**: none. The card is the content.
**Caveat**: "This is general information with a date on it, not advice; a local accountant knows your
situation."
**Review**: Reviewed at each quarterly full review (`docs/CONTENT-OPS.md` §2); `nextReviewDue` is the
next one's date.
**Facts needed**: `docs/JURISDICTIONS.md` §7; §9 k but `k.ie-2026`.

## 5. Noise

**Idea**: the news does not know your plan.
**Says**: why Proof of Calm shows no news feed, no sentiment index and no price notifications
(engagement machinery produces the behaviour DCA exists to remove); what sentiment indexes are (the
Fear & Greed index: when it started, what goes into it), why traders watch them, and why a monthly
buyer does not need one; what a plan needs from a headline (nothing: the next purchase falls on the
buy day); what the app shows instead: one line on Today, once per fall, from prices alone, linking to
the fall page.
**Chart**: none.
**Caveat**: "Leaving out noise is not leaving out risk; a fall can go deeper than any before it." (Risk
honestly shipped in M2, `packages/content/learn/risk-honestly.mdx`; the caveat points to no module until
M4's rework of Learn decides, #755.)
**Facts needed**: §9 l.

## 6. When the market drops

**Idea**: a fall of 10 % or more in 7 days leaves the plan as it was. Learn's
index rows and a sheet's title show the idea with no past-performance line and no source, so an idea
holds no historic figure (`docs/LEGAL.md` §3 item 6); 10 % and 7 days are the trigger's thresholds.
**2 surfaces.** The module, `/learn/when-the-market-drops`, is the resting text, in Learn's index
like any other; while the red-day port finds a fall under way, its route (never its sheet) holds one
line above the body linking to the fall page. The fall page, `/learn/fall-under-way`, is the other:
Learn's index opens with its row (`The fall under way and your plan`) only while the red-day port
(`docs/DOMAIN.md` §3.11) finds a fall of the held coins under way on the device, and the page's path
gives the module in its place when nothing is held, no held coin has a price history to read, or no
fall is under way, so a bookmark or the back button never shows old figures. The page holds, in order: the back link to Today and its heading; the figure with the
market as its subject, truncated to whole
percents and dated by the last complete close (the coins with no price history named under it); the
data line (currency, the closes' first and last dates, CoinGecko as the source; ADR-0050); the
past-performance sentence with its `Risk disclosure` link, once (`docs/LEGAL.md` §4); each held coin's
earlier falls from the cycles file (§9 a–c), oldest first, each with its publisher as unlinked text,
and a line for a coin that has none; the next buy day, left out when no buy is ahead; and the person's note with its date. The held
coins are the portfolio's with units above 0 (`docs/DOMAIN.md` §3.6): a plan coin at 0 units is not
one, and a coin that left the plan while its entries stay is, under its name. While the figures are
asked their place keeps its height and no coin is named; a history that cannot be loaded leaves one
failure line there, and the past-performance sentence moves under the earlier falls, shown only when
at least one earlier fall is: the sentence sits under historic data or not at all. The figure names
each held coin once, by its name, and ends with a Why? that opens this module in the sheet. No chart,
and no control but the figure's Why?; no red, no P/L or portfolio value; the words are in
`docs/CONTENT-STYLE.md` §3.
**Says** (the module, moved here from the page): how the trigger works (a 7-day fall of 10 % or
more, or a close 30 % or more below the 90-day high, computed from prices only, never from headlines),
with each sentence about the app's screens (Today's line, Learn's first row, the fall page) naming the
app, since the module is also a public page;
how often it fired on bitcoin, with fact q's series and window (Bitstamp BTC/USD daily closes, 16 Oct
2021 to 16 Oct 2026: either condition on 15.1 % of days); the 118-plan figure with its start months
and Bitstamp named, and the BIS counterweight beside it (§9 r, `docs/CONTENT-STYLE.md` §5); and
counsel's sentence on the 3 things: "A monthly buyer can do nothing, log the buy on the buy day,
or re-read the plan." Nothing about buying the dip; nothing about selling. One past-performance
sentence directly under the first historic figure (`docs/LEGAL.md` §4); no other disclosure.
**Chart**: none. The drawdown-scale chart with a live marker is cut: ROADMAP M2 allows a module at
most one chart, the fall page already shows the live figure beside the earlier falls, and the red-day
model's fall from the 90-day high is not the cycle high-to-low fall a scale of past drawdowns holds.
The `drawdown-scale` value stays in §10's schema.
**Caveat**: "A drawdown can get deeper. This page is here to stop a decision, not to make one."
**Facts needed**: §9 q, o, r.

## 7. Simulator

**Idea**: a plan replayed on past prices shows its falls, not a forecast.
**Says**: pick a split, a monthly amount, a start and an end date; the simulator buys on the chosen
day of each month at that day's close from bundled daily closes and shows the full path of cost basis
and value, the maximum drawdown, the longest time under water, and the final multiple; a start-date
sensitivity view (the same plan started each month of a year) so the role of luck is visible. Fees
optional as a flat percentage. Nothing about the future.
**Chart**: one: value and cost basis over time with drawdown shading; a second small multiple only for
the sensitivity view.
**Caveat**: "Past prices are facts; a simulation of them is not a forecast. Taxes, fees, slippage, and
your own behaviour are not in this chart." With a fee above 0 the chart holds that fee, so its second sentence
reads "Taxes, slippage, and your own behaviour are not in this chart; fees are in it only as the flat 0.5% you
set.", the fee as typed (one `learn.simulator.result.caveat` message with a select on the fee).
**Facts needed**: data sources and licensing from ADR-0036; the method in §8.
**Module**: `packages/content/learn/simulator.mdx`, translated into pt-PT and de, which stay hidden until their
native reads (ADR-0057; the overlays' READMEs under `packages/content/i18n/`): what the simulator does, the prices
it uses, what the Result shows and, under "What this does not show", what it leaves out. It states no figure and no
date: each coin's first day comes from the screen's own start field (#680). Learn's index row for the slug
`simulator` opens the screen, not the module; the module's text shows at the site's `/en/learn/simulator` and in
the sheet of the Why? under the Result's caveat (`learn.simulator.result.why`), which opens on the section
`what-this-does-not-show`.
**Screen**: `/learn/simulator` (`packages/app/src/features/learn/components/simulator-screen.tsx`), its own
chunk under Learn's, linked from Learn's index while `PUBLISH.display` is true (`packages/data/README.md`).
It runs in the plan's pay currency, EUR without a plan, with no currency picker; a plan that arrives or changes its
currency starts the screen over in that currency. In USD, GBP or CHF it also asks once for the ECB's rates of that
currency, `/data/prices/EUR-<currency>.json` (`loadRates`), and the result area stays busy until they answer: their
404 reads as the closes' 404 (not published yet, no form) and their network failure, error status or invalid file
as the closes' failed state with Reload, with no copy of their own. Every coin's closes then go through the core's
`convertCloses` (§8) before the window, the ranges the form offers, the data's first day and the run, so a close
before the first rate, or past the rates' carry, is a day without a close. It reads the dataset files through `packages/app/src/lib/closes/reference-closes.ts`, BTC's first, and
shows one state, worded in `learn.simulator`: the result area busy while BTC's file loads; a 404, or a dataset with
no day yet, says the price history is not published yet and shows no form; a network failure, an error status, or
a file that is not that coin's dataset says it could not be loaded, names the fix (open the page again to
retry) and offers Reload, the line and the button at the gap of the app's other failure states; otherwise the
form. Each coin the person adds is asked for once: while its file loads its closes are unknown, a 404 or an empty
dataset marks its row as a coin with no closes yet (the run refuses it and focuses its share), and its network
failure, error status or invalid file shows the failed state with Reload in place of the form. The window is the
default one over the closes of the funded coins, those with a share above 0, whose closes alone bound the dates
(Default dates below), so a coin at 0 % never moves them. The data's first day, with the reason §8 names
(the first day with Kraken's close), is the start field's description: BTC's while no coin is chosen,
then the window's first day, and none while the funded coins have no window (no share above 0 yet, a coin without
closes alone, closes that do not overlap, or a file still loading).
A run calls the core's `simulate` and `startDateSensitivity` and shows the Result below
the form under an h2 "Result", which takes the focus after each run; the credit line stands once, in the Result,
chosen by the reader's `creditOf` from the funded coins' days the Result shows, the chart's and every
start-date table row's, so from the earliest row's start to the run's end: the
mean of Kraken and Bitstamp when no such day is Kraken's close alone, Kraken alone when every one is, and the mean
with the clause on Kraken's own close where it is the only one when some are (`packages/data/DATA-LICENSE.md`, Credit; the wording in
`docs/CONTENT-STYLE.md`, Prices attribution). On converted values only, in USD, GBP or CHF, the credit ends in
`; FX: ECB reference rates` and one line at text-14 under it (`learn.simulator.fxLine`) says the values were
converted from euros at the ECB's rate of each day, a weekend or holiday at the last rate before it; a EUR run
carries neither. In every currency, a run over a day the dataset marks `from: "USD"` (Kraken's US dollar close converted
at the ECB's rate, `docs/DOMAIN.md` §3.11; `usdCoinsOf` over the credit's days) also ends the credit in the FX part.
One line at text-14 after the credit and before `learn.simulator.fxLine` names those coins as their rows in Coins &
split do (`closes.usdLine`, each day's rate). Its weekend sentence is left out when `learn.simulator.fxLine` follows. Decided in #668 (K1; ADR-0036, the Reading of 2026-12-01 on the simulator's credit). After a fill from the plan, "Your own purchases and their value are on
Portfolio." stands under the result. Decided in #608: BTC is loaded first, its 404 or empty dataset shows not
published yet with no form and its offline or invalid file the failed state; the split opens empty; an explicit
Run button; and any change after a run removes the result and the Portfolio line.
**Default dates** (`packages/app/src/features/learn/lib/simulator-dates.ts`): the window is the days every funded
coin has closes for, from the latest first close to the earliest last one. The start is the first day 11 months
after the window's first day whose start-date table keeps every row inside the closes, when a 12-month plan from
it still ends by the window's last day; otherwise the window's first day. The end is the window's last day, and the
buy day is the start's day of the month, at most the 28th.
**Result** (`packages/app/src/features/learn/components/simulation-view.tsx`), worded in
`learn.simulator.result`, in this order: the chart of value and money invested with the falls below an earlier
high shaded, and its table by month; under it the simulated span's first and last day with the past-performance sentence
and the Risk link of a Learn module, then the credit line at text-14, the screen's only one, with the conversion's
line under it on converted values; the maximum drawdown
with its dates, the longest time under water, the months in loss and the buy days with no close; the multiple of
value against money invested, never an annualised return; the caveat above; and behind one disclosure the
start-date table, 12 rows oldest first. A row that starts before the closes reads as having none, and one line
above the table says once how many of the 12 rows have none and the day the closes begin.
**Form** (`packages/app/src/features/learn/components/simulator-form.tsx`), worded in
`learn.simulator.form`, in this order: "Fill in from your plan" when there is a plan, described by the plan's own
line (`plan.reference.monthly`); the coin editor over the whole catalogue by name, opening with no coin chosen;
the monthly amount in the run's currency, its label and decimals following it; the buy day, 1 to 28; the start and the end, bounded by the window; the fee, at 0.
The dates follow the default window, and the buy day the start, until the person sets them. The fill copies the
plan's split in its order, its buy day and its monthly amount, which is in the run's currency since the run takes
the plan's, saying for a plan with no monthly amount why the amount stays as typed; it never changes the dates and writes nothing. A fill whose plan holds coins without
closes names them under the plan's line (`fillMissing`, each by the plan's own name for it, as its row names it, in
the locale's list format), read politely and visually hidden in every state, since each coin's row carries its own
line (#690). The line keeps the coins of the last fill and follows their closes until
the next fill: a coin whose file answers with closes leaves it, one whose file answers none joins it. The line names
only coins with a row in the split: a coin removed after the fill leaves it whatever told the screen it has no
closes (the index leaving it out, its file answering none, or a failed read), and returns to it if its row is added
again before the next fill, which computes the line again (decided in #680). A plan coin
the list holds under its ticker as another coin (another CoinGecko id, ADR-0052's Reading of 2026-12-01: Litentry
kept under LIT, listed as Lighter) has no closes here, since the ticker's file holds the listed coin's: its file is
never asked, its row carries the `history-missing` line and the fill names it. Each coin the picker offers carries
a line under its add button, which describes the button: "Reference closes from" its first day (`coinFrom`) or "No
reference closes yet" (`coinNone`), from the dataset's
index, `/data/prices/index.json` (ADR-0052), which the screen asks for once beside BTC's file
(`loadDatasetIndex` in `packages/app/src/lib/closes/reference-closes.ts`). The index is advisory: one that
answers 404, fails or stalls past the loader's timeout leaves the picker without lines and the screen as it is,
and a coin's own file, once loaded, decides its closes over the index; the fill names a coin by its file when that
has answered and by its absence from the index before then. A chosen coin with no closes carries the
`history-missing` line on its row. Nothing runs until "Run the simulation": a refused run shows each error by its
field and moves the focus to the first one (a coin's row for its share or its missing closes), and the errors then
follow what is typed; when every funded coin lacks closes (Litentry alone at 100 %, say), the dates have no window to
follow, and the run shows each coin's own line with no date error, since there is no date the person could choose.
A change after a run ends the result shown, a date or buy day the window moves included, so a result never stands
beside inputs it was not run on.

## 8. Simulator method (implemented in `packages/core/src/simulate`)

- Inputs: `split`, `monthlyAmount`, `startDate`, `endDate`, `buyDay`, `feePercent` (default 0),
  `history` per coin from `packages/data` (the Proof of Calm reference close in EUR, converted to USD,
  GBP and CHF with ECB reference rates by `convertCloses`, conversion stated in the UI: the credit's FX part
  and the line under it, on converted values only; a day marked `from: "USD"` adds the FX part and its own line in
  any currency; ADR-0036). The run's currency is the plan's pay currency,
  EUR without a plan, and there is no picker (§7, Screen). Available from each
  coin's first day in the dataset, said so on the page with its date (ADR-0052): its first day with
  Kraken's close, since Kraken allows the days where its close is the only one (ADR-0036's Reading of
  2026-11-30 holds the dates). No day-of-month optimisation is offered: buy-day sensitivity is
  negligible in the data (§9 `p`).
- For each slot (same generator as the plan, `docs/DOMAIN.md` §3.1): buy `plannedParts` at the close
  of `due` (or the next available close if the market data has a gap; count and show gaps).
- Series: `invested(t)`, `value(t) = Σ units × close(t)`, `drawdown(t) = value(t) / max(value ≤ t) − 1`.
- Outputs: final multiple, max drawdown with its dates, longest underwater period (days from a peak
  to its recovery), months in loss, and the sensitivity table.
- Properties tested: constant price → multiple exactly `1 − feePercent / 100`; monotone invested;
  drawdown in `[−100 %, 0]`; splitting into N coins with identical histories equals one coin.
- Readings of the implementation (`simulate(input)` and `startDateSensitivity(input)` return results,
  never throw for a user's choice):
  - the closes come as `histories`, every coin in one currency (`PriceHistories`, `docs/DOMAIN.md`
    §3.11), and the monthly amount is in that currency;
  - the first buy is on `startDate` and later ones on `buyDay` (the plan's generator with
    `firstBuy = startDate` and `lastBuy = endDate`); the monthly amount is split by largest remainder
    at the currency's minor unit in the split's order, and a coin whose part rounds to zero does not buy;
  - the fee, `amount × feePercent / 100` exactly, comes out of each buy and `invested` counts the full
    amount; units keep 18 decimals (rounded down) and the value series ten, so the multiple
    (`value / invested` at six decimals) is exactly `1 − feePercent / 100` at a constant price;
  - a buy fills at the first close on or after its due date; a due date without a close is a gap,
    `{ coin, due, filled }`, with `filled: null` when no close comes before `endDate`;
  - the days simulated are the dates with a close of any coin from `startDate` to `endDate`; a coin
    without a close that day counts at its latest close;
  - drawdown is in percent at four decimals; the maximum drawdown is the deepest fall from a peak,
    compared exactly, with its peak, trough and recovery dates (`null` without a recovery before the
    end); the longest time under water runs from a peak to its recovery, or to the last day for a fall
    not recovered by then (`recovered: false`);
  - months in loss are calendar months whose last simulated day ended with the value, at the minor
    unit, below the amount invested;
  - the sensitivity table starts the same plan (amount, split, buy day, fee and length in months) in
    each of the twelve months up to and including the chosen start, oldest first, so every row ends
    within the data the chosen plan uses; a row the data cannot cover carries its error;
  - errors: `invalid-split`, `invalid-amount`, `invalid-fee` (negative, 100 % or more, or more than four
    decimals), `invalid-buy-day`, `invalid-dates`, `history-missing`, `history-starts-later` (with the
    coin's first date, for "data from …") and `history-ends-earlier`; a history out of date order or
    with a close that is not positive is a programmer error, because the data is ours.
- Honest presentation: the path first, the end value last; drawdown shaded; "start-date sensitivity"
  one tap away; no annualised return in the headline (a multiple and the dates instead).

## 9. Facts and sources

Every number a module cites, verified against primary data on 2026-10-16 (two independent pulls of
exchange and explorer data agreed to the dollar; full tables with every source URL in
`docs/research/brand-content-education.md` §6) and read again on 2026-11-02, every source opened and
every computed figure recomputed from the raw responses (`docs/content-review-log.md`).
`packages/content/facts/education.json` holds this table with `lastReviewed: 2026-11-02` (a: 2026-11-09, when it became our computation; the d, e and f rows and m: 2026-11-09, read again for Risk honestly; r: 2026-11-15, when its value was rewritten from its source; the k rows but `k.it-2026` and `k.ie-2026`: 2026-11-12; b, `k.it-2026`, `o.dca-windows-eth` and `p.simulator-examples-eth`: 2026-11-23, the review made on the owner's delegation): one fact per key, the Fact text as its value, row k one fact
per law (its closing sentence rests on the 6 k facts and has none of its own). Each fact carries one
source among those its row names, on the facts allow-list (`docs/CONTENT-OPS.md` §5), with its URL
from the research report, where the others stay beside those `docs/content-review-log.md` lists
(`k.pt-2023` cites Lei 24-D/2022 itself in the
Diário da República, `k.ie-2026` the Finance (No. 2) Bill 2026 in the Oireachtas); its `date` is that document's date; for a page updated over time, the date of the update that
published what the value quotes (`k.gb-2024`: HMRC's update of 6 Apr 2024 for the 2024 to 2025 tax
year, on a page last updated later), but when the update names only its month, as a revised working
paper's cover does, `date` stays the document's own and the value names the revision (`r.app-user-losses`:
BIS's page of 14 Nov 2022, "revised Jul 2023" in the value); or 2026-10-16 for live data and undated pages. Rows a and b (the falls), h, i and o to q are Proof of Calm's own computation: the value opens with "Proof of Calm's
own computation" and its series, so a module quoting it says who computed it, and the publisher is
the exchange whose daily candles it used, so the first-view line opens with the publisher
("Bitstamp closes, …"; for the falls, Cycles' own line and Risk honestly's chart line "{intraday} intraday highs and lows in US dollars, {first} to {last}; the falls are Proof of Calm's own computation.", with "{closes} daily closes" for rows on daily closes) (`docs/LEGAL.md` §4). An ETH figure is a fact of its own, sourced to the ETH candles it came from.
The cycles file's rows read the series rows a and b name, bitcoin's from row a and the other coins' from row b, except LINK 2021: it stays on Bitstamp,
because only Bitstamp's 3-day candles give a low window that runs to today in one request, while row
b quotes LINK from Coinbase; both give 91 %.
Prices are USD daily candles on UTC days; "intraday" means the candle extreme, "close" the UTC close.
Each fact's `confidence` field holds its rating, and a value never states one.

| Key | Fact | Source |
|---|---|---|
| `a.btc-drawdowns` | Proof of Calm's own computation (Mt. Gox, CoinMarketCap, and Bitstamp BTC/USD intraday prices and daily closes) of Bitcoin drawdowns from cycle highs: 2011, from $31.91 (Mt. Gox, 8 Jun 2011) to about $2 (CoinMarketCap composite, $1.92 on 22 Nov 2011), −94.0 %; 2013 to 2015, from $1,163 (Bitstamp intraday 30 Nov 2013; Mt. Gox traded at $1,242 a day earlier) to $152.40 (14 Jan 2015), −86.9 % (−85.2 % on the CoinMarketCap series); 2017 to 2018, from $19,666 (Bitstamp 17 Dec 2017; CMC $20,089) to $3,122 (15 Dec 2018), −84.1 %; 2021 to 2022, from $69,000 (Bitstamp 10 Nov 2021) to $15,479 (Bitstamp 21 Nov 2022), −77.6 %; current cycle, from $126,272 (Bitstamp 6 Oct 2025; CMC $126,198.07) to $57,735 (1 Jul 2026), −54.3 % so far. On closes the figures from 2013 on are 0.7 to 1.2 percentage points smaller, except Bitstamp's −86.9 %, which becomes −84.9 %. | Bitstamp OHLC API; Coinbase Exchange candles; CoinMarketCap historical; for the Mt. Gox series, Bitcoinity's daily export, the `source` of the BTC 2011 row in `packages/content/cycles/drawdowns.json` |
| `b.alt-drawdowns` | Proof of Calm's own computation (Coinbase Exchange and CoinMarketCap intraday prices and daily closes) of ETH, SOL, and LINK drawdowns from cycle highs. ETH 2018 (Coinbase): $1,420 (13 Jan 2018) to $80.60 (14 Dec 2018), −94.3 %. ETH 2022 (Coinbase): $4,868 (10 Nov 2021) to $880 (18 Jun 2022), −81.9 %. SOL (Coinbase): $260 (6 Nov 2021) to $8.00 (29 Dec 2022), −96.9 %. LINK 2018 (CoinMarketCap series only): $1.435 (8 Jan 2018) to $0.1621 (29 Jun 2018), −88.7 %. LINK 2021 to 2023 (Coinbase): $52.99 (10 May 2021) to $4.93 (10 Jun 2023), −90.7 %. At the close on 16 Oct 2026 (Coinbase), LINK was 77 % and SOL 60 % below their 2021 highs. | as above (the cycles file's LINK 2021 row: Bitstamp LINK/USD candles, see above) |
| `c.current-cycle` | High 6 Oct 2025 (Bitstamp $126,272; highest close $124,728). Lowest since: 1 Jul 2026 intraday $57,735, lowest close 30 Jun 2026 $58,526. Month-end closes 31 Oct 2025 to 30 Sept 2026: $109,554; $90,382; $87,496; $78,635; $66,985; $68,215; $76,310; $73,568; $58,526; $62,818; $78,571; $83,563. Close of $81,501 on 16 Oct 2026: 35.5 % below the high, 41 % above the low, 375 days after the high. Whether 6 Oct 2025 was the cycle's peak is unknown. | Bitstamp; CoinGecko; CMC |
| `d.mt-gox` | MtGox Co., Ltd., 28 Feb 2014: it applied that day for civil rehabilitation at the Tokyo District Court; it had closed its site at noon on 25 Feb 2014 (Japan time); about 750,000 bitcoins deposited by users had disappeared. | MtGox Co., Ltd. announcement of 2014-02-28 (English translation, mtgox.com). One source per failure, and a provider named only as the subject of a dated event its customers suffered, unlinked (`docs/LEGAL.md` §6 Q4) |
| `d.ftx` | CFTC complaint of 13 Dec 2022: on 10 Nov 2022 FTX and FTX US halted all trading and withdrawals; over $8 billion in customer deposits were missing. | CFTC complaint, case 1:22-cv-10503 (S.D.N.Y.), filed 2022-12-13 (cftc.gov). The other failures the research names (QuadrigaCX, Celsius, Voyager, Bybit) and the SEC's figures are left out, so each named failure keeps one source |
| `e.unknown-platforms` | ESAs factsheet "Crypto frauds & scams: stay alert and protect yourself" (15 Dec 2025), warning signs: "Unknown exchange platform." | ESAs (EBA, EIOPA, ESMA) factsheet, esma.europa.eu; the PDF prints "© … 2025", and the ESAs' release linking it is dated 15 Dec 2025 |
| `e.romance-investment` | ESAs factsheet "Crypto frauds & scams: stay alert and protect yourself" (15 Dec 2025), romance investment scam: "You have been contacted on social media, dating apps, or phone/text by someone you have not met in real life. This person may engage in frequent, personal and romantic conversations, building trust using fake profiles. Gradually, they steer the conversation toward financial opportunities, claiming huge profits from crypto-investments and encouraging you to invest with promises of high returns and low risk." | ESAs (EBA, EIOPA, ESMA) factsheet, esma.europa.eu; the PDF prints "© … 2025", and the ESAs' release linking it is dated 15 Dec 2025 |
| `e.impersonation` | ESAs factsheet "Crypto frauds & scams: stay alert and protect yourself" (15 Dec 2025), impersonation scam: "you receive an unexpected direct message (DM) or an email from someone pretending to be a trusted contact (e.g., a crypto-exchange, wallet provider, IT support, or even a friend)." | ESAs (EBA, EIOPA, ESMA) factsheet, esma.europa.eu; the PDF prints "© … 2025", and the ESAs' release linking it is dated 15 Dec 2025 |
| `e.seed-phrase-requests` | ESAs factsheet "Crypto frauds & scams: stay alert and protect yourself" (15 Dec 2025), warning signs: "A request to send or share private keys and seed phrases (list of words to access and recover your crypto wallet)." | ESAs (EBA, EIOPA, ESMA) factsheet, esma.europa.eu; the PDF prints "© … 2025", and the ESAs' release linking it is dated 15 Dec 2025 |
| `e.profit-promises` | ESAs factsheet "Crypto frauds & scams: stay alert and protect yourself" (15 Dec 2025), warning signs: "A guaranteed fast and high return."; romance investment scam: "promises of high returns and low risk". | ESAs (EBA, EIOPA, ESMA) factsheet, esma.europa.eu; the PDF prints "© … 2025", and the ESAs' release linking it is dated 15 Dec 2025 |
| `e.address-poisoning` | ESAs factsheet "Crypto frauds & scams: stay alert and protect yourself" (15 Dec 2025), look-alike address: "Scammers can make fake wallet addresses appear in your transaction history by sending a tiny amount of crypto from a look-alike address to your wallet." "When you try to send crypto and copy the wrong address from your wallet history, you unknowingly send funds to the scammer's wallet." | ESAs (EBA, EIOPA, ESMA) factsheet, esma.europa.eu; the PDF prints "© … 2025", and the ESAs' release linking it is dated 15 Dec 2025 |
| `f.leverage` | CoinGlass 2025 annual report (data from 1 Jan to 20 Nov 2025): on 10 Oct 2025, combined long and short liquidations exceeded $19 billion, far surpassing the single-day highs of all previous liquidation rounds. | CoinGlass 2025 Crypto Derivatives Market Annual Report (undated page, data to 2025-11-20). One dated figure, decided 2026-11-09: the report holds no trader count and no $19.13bn, so the figure is the one it holds; ESMA's figure is about CFDs and the FCA ban reads close to a status statement, so both are left out |
| `g.halvings` | Block 210,000 on 28 Nov 2012 15:24 UTC (50 → 25 BTC); 420,000 on 9 Jul 2016 16:46 UTC (25 → 12.5 BTC); 630,000 on 11 May 2020 19:23 UTC (12.5 → 6.25 BTC); 840,000 on 20 Apr 2024 00:09 UTC (6.25 → 3.125 BTC; that block carried 37.6 BTC of fees). | mempool.space and blockchain.com block data |
| `h.halving-to-high` | Proof of Calm's own computation (mempool.space block times; Bitstamp BTC/USD daily candles): months from halving to the cycle high, 12.1 (2013), 17.3 (2017), 18.0 (2021), 17.5 (2025, the high so far). | derived from g and a |
| `i.diminishing` | Proof of Calm's own computation (Bitstamp BTC/USD daily candles; the 2011 high is Mt. Gox's $31.91 on 8 Jun 2011; the 2011 low is CoinMarketCap's): drawdown sequence −94 % (2011), −87 % (2013 to 2015), −84 % (2017 to 2018), −78 % (2021 to 2022), −54 % so far (from the 2025 high). 4 completed cycles are 4 data points; the current one is not final; the series is measured on the asset that survived. | derived from a and research §6b (the high-to-high and trough-to-high multiples stay there: return figures that invite extrapolation, `docs/LEGAL.md` §3.6, so no module quotes them) |
| `j.next-halving` | Block 1,050,000; 78,267 blocks remained at height 971,733 on 16 Oct 2026; at 10-minute blocks 12 Apr 2028, at the average since the last halving 9 Apr 2028, at the last 2,016 blocks' average 13 Mar 2028. | mempool.space tip height |
| `k.pt-2023`, `k.de-2024`, `k.it-2026`, `k.be-2026`, `k.gb-2024`, `k.ie-2026` | Portugal taxed crypto gains from 1 Jan 2023, with a 365-day exclusion under conditions (Lei 24-D/2022). Germany raised the private-sales Freigrenze from €600 to €1,000 with effect from 1 Jan 2024 (BGBl. 2024 I Nr. 108). Italy raised the substitute tax on crypto gains realised from 1 Jan 2026 from 26 % to 33 %; income from holding, selling, or using euro-denominated e-money tokens stays at 26 % (L. 207/2024, art. 1 c. 24, as amended by L. 199/2025). Belgium introduced a 10 % tax on gains on financial assets, crypto included, from 1 Jan 2026 (law of 6 Apr 2026). The UK cut the CGT annual exempt amount from £12,300 to £6,000 for 2023 to 2024 and to £3,000 for 2024 to 2025. Ireland's Budget 2027 cut CGT from 33 % to 31 % for most gains, on disposals from 7 Oct 2026, by Financial Resolution No. 3 of 6 Oct 2026, a Dáil resolution with temporary statutory effect. Section 36 of the Finance (No. 2) Bill 2026 would enact the cut (not enacted on 2 Nov 2026). From 1 Jan 2023 to 7 Oct 2026, 5 of these jurisdictions changed rules that tax crypto gains (Portugal and Italy in crypto-specific provisions). Ireland cut its CGT rate by a Dáil resolution; the Finance (No. 2) Bill 2026 was not enacted on 2 Nov 2026. | `docs/JURISDICTIONS.md` §7 and its sources |
| `l.fear-greed` | alternative.me Crypto Fear & Greed Index: Bitcoin only, 0 to 100, daily data from 1 Feb 2018; 6 inputs as published: volatility 25 %, momentum and volume 25 %, social media 15 %, surveys 15 % (marked "currently paused", redistribution undisclosed), dominance 10 %, Google Trends 10 %. CoinMarketCap's index: launched 3 Aug 2023, 5 components, weights undisclosed ("a complex weighting system"). On 16 Oct 2026 they read 63 "Greed" and 50 "Neutral", 13 points apart on the same day. | alternative.me page and API; CMC chart page and API docs |
| `m.emergency-fund` | FCA InvestSmart "Should you invest?" (updated 16 May 2025): "Prioritise paying off any short-term debt, build an emergency cash fund"; "Before you begin to invest it's sensible to pay off any debts."; "Build up an emergency cash fund before you begin to invest"; "Many experts recommend having an emergency fund that can cover your outgoings for between 3 and 6 months."; "You should never use a credit card to buy an investment." | FCA InvestSmart "Should you invest?" (fca.org.uk), last updated 2025-05-16. One source since 2026-11-09: no module quotes BaFin's or the CFPB's wording |
| `n.risk-phrasings` | ESAs joint warning 17 Mar 2022: "Consumers face the very real possibility of losing all their invested money"; revised warning 6 Oct 2025: "You may lose a lot, or even all, of the money invested", MiCA protections "not as extensive as those applicable to more traditional financial products (e.g. you will not benefit from compensation schemes)". MiCA Art. 6(5): the asset "may lose its value in part or in full", "may not be liquid", not covered by investor-compensation or deposit-guarantee schemes. FCA COBS 4.12A.11R: "Don't invest unless you're prepared to lose all the money you invest. This is a high-risk investment and you should not expect to be protected if something goes wrong." Central Bank of Ireland: "Consumers could face the possibility of losing all their money if they buy crypto". | ESMA; EUR-Lex; FCA Handbook; CBI |
| `o.dca-windows` | Proof of Calm's own computation (Bitstamp BTC/USD daily closes): $100 on the 1st of each month, no fee, valued 1 month after the last buy, start months Jan 2013 to the last feasible. 48-month windows: 118 of 118 above cost, minimum 1.37× (buys Jan 2019 to Dec 2022), median 4.04×, maximum 27.8×; 26 % of windows spent 12 or more consecutive month-ends below cost; with a 1 % fee per buy still 118 of 118. 36-month: 126 of 130 (minimum 0.90×). 24-month: 114 of 142. 12-month: 110 of 154 (minimum 0.45×). Lump sums (Bitstamp daily closes, no fee): no 4-year window negative (minimum +31.2 %, 8 Apr 2021 to 8 Apr 2025), but 5-year windows were negative on 7 days (15 Dec 2022 to 6 Jan 2023, worst −13.3 %) and 3-year windows on 33 days (worst −35.4 %). | `packages/data` once built; method in §8 |
| `o.dca-windows-eth` | Proof of Calm's own computation (Coinbase Exchange ETH-USD daily closes): $100 on the 1st of each month, no fee, valued 1 month after the last buy, start months from Jan 2017: 48-month windows 63 of 70 above cost. | Coinbase Exchange ETH-USD daily candles; method in §8 |
| `p.simulator-examples` | Proof of Calm's own computation (Bitstamp BTC/USD daily closes): BTC, $100 on the 1st, no fee, valued at the 16 Oct 2026 close of $81,501. Start Nov 2021 (the 2021 high): 60 buys, $6,000 cost, $11,348 value, 1.89×, worst fall of value −49 %, worst value-to-cost 0.44×, longest time below cost 486 days; start Nov 2022: 1.72×, longest time below cost 64 days; start Apr 2024: 1.04×, longest time below cost 101 days so far; start Oct 2025 (the 2025 high): 1.05×, longest time below cost 315 days so far. Buy-day sensitivity is negligible on 48-month BTC windows from Jan 2013 (median 3.82× to 4.04× for days 1, 8, 15, 22, and 28). | same |
| `p.simulator-examples-eth` | Proof of Calm's own computation (Coinbase Exchange ETH-USD daily closes): ETH, $100 on the 1st, no fee, from Nov 2021, valued at the 16 Oct 2026 close of $2,420: 1.09×, worst value-to-cost 0.32×, longest time below cost 488 days. | same as `o.dca-windows-eth` |
| `q.red-day-frequency` | Proof of Calm's own computation (Bitstamp BTC/USD daily closes, 16 Oct 2021 to 16 Oct 2026): a 7-day fall of 10 % or more on 5.7 % of days, about 6 episodes a year (9.3 % of days since 2013); 30 % or more below the trailing 90-day high on 11.8 % of days (19.2 % since 2013); either on 15.1 % of days. Being 20 % below a 90-day high was true on 32 % of days, a regime rather than an event. | same |
| `q.red-day-frequency-eth` | Proof of Calm's own computation (Bitstamp ETH/USD daily closes, 16 Oct 2021 to 16 Oct 2026): the same thresholds fire about 1.9 to 2.4 times as often as on BTC (a 7-day fall of 10 % or more on 10.7 % of days; 30 % or more below the trailing 90-day high on 28.0 %). | Bitstamp ETH/USD daily candles |
| `r.app-user-losses` | BIS Working Paper 1049 (Nov 2022, revised Jul 2023): crypto app downloads in 95 countries from Aug 2015 to Jun 2022. In its Jul 2023 revision, assuming each new user bought $100 of bitcoin in the month of the first app download and in each subsequent month, 81 % of users would have lost money, and the median investor would have lost 48 % of $900 invested. | BIS Working Paper 1049 |

Rules for use: every figure appears with its date and series; "the 2025 high", not "the peak";
"so far" after every current-cycle number; windows are quoted with their start months, length, price
source and fee assumption; the BIS counterweight sits beside any favourable statistic; nothing is
extrapolated. A fact's value holds only what a module quotes, and the instructions sit here: a
drawdown names its series and runs to the lowest low before the coin regains its high (a, b); a time
below cost is value under the money put in, while `under water` stays the simulator's measure, from a
peak to its recovery (§8), and neither stands for the other (o, p); the trailing 90-day high is the
date and the 89 before it, as `docs/DOMAIN.md` §3.11 reads it (q); the next-halving estimate is recomputed from the current height, with
the method shown (j); the emergency-fund figures are attributed, never stated as ours (m); the window
statistics cite only their own series, since no publisher offers a documented equivalent (o).

## 10. Front matter schema (`packages/content/src/schema/module.ts`)

```ts
{
  slug: 'start-here' | 'risk-honestly' | 'cycles' | 'taxes-where-you-live' | 'noise' | 'when-the-market-drops' | 'simulator',
  title: string, idea: string (≤ 120 chars), caveat: string (≤ 240 chars),
  chart: 'none' | 'drawdowns-bar' | 'halvings-line' | 'drawdown-scale' | 'simulator',
  facts: string[] (keys into §9 so the owner's review run can flag staleness),
  lastReviewed: CalendarDate, nextReviewDue: CalendarDate, reviewedBy: 'owner' | 'agent-draft',
  words: number (computed at build), readingMinutes: number (computed at build)
}
```

An author types `facts` as one comma-separated line, empty when a module cites none (ADR-0048), and
never types `words` or `readingMinutes`: the parser computes them and refuses them in front matter. A
module over 400 words fails the content test. The banned-words lint runs on a module's title, idea,
caveat, and body. A body holds two elements. `<PastPerformance />` sets the past-performance sentence
and the link `Risk disclosure` as one, after the line's source and dates (`docs/LEGAL.md` §4). The content
test refuses those words anywhere in a module's own text. `<Chart />`, on a line of its own, draws the
chart the front matter names where it stands, followed by its source's publishers as unlinked text, the
span of its data and the past-performance line, all inside the element (for `drawdowns-bar`, the falls' form
of `docs/LEGAL.md` §4's line, intraday or on daily closes as the rows say, which also says the falls are Proof of Calm's own computation); a module holds it exactly once when
`chart` is not `none`, and never otherwise (`pnpm validate:content`). A module writes its `N %` with a
no-break space, or an ordinary one, and the page sets it with its joiner where the module shows figures
the app formats: a chart, or the tax module's country card (`docs/CONTENT-STYLE.md` §4); any other module
renders as written. Only `drawdowns-bar` has a
renderer; another chart draws nothing until its own branch lands.
