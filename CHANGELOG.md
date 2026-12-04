# Changelog

What changed for the people who use Proof of Calm, in plain words. Each session's docs sync adds
the user-visible changes merged to `main` under `Unreleased`; the release PR gives that section its
version and its date (`docs/RELEASE.md`).

## Unreleased

There has been no release yet. This section lists what the app and its published data are on 4 Dec
2026, before its first release.

### The plan and the monthly loop

- Set up a plan once, with no account: your country first, then one of 4 templates or your own
  coins and split, the monthly amount, and the first and last buy days. The plan and the entries are
  stored on this device. Dates in the starting points' descriptions follow the app's date format.
- Choose a plan's coins from a list of 101, with a search field. `Missing a coin?` shows the one rule
  the list follows, reviewed every quarter; `Hide the rule` closes it again.
- Today shows this month's buy. `Bought as planned` records it in one tap and estimates its units
  from the day's price. You can edit it, delete it with an undo, or skip the month. You can pause the
  plan or end buying.
- When the buy day has passed and the month is still open, Today's one tap reads
  `Bought today as planned`. It records the buy with today's date. `Bought on` with the buy day's
  date opens the Log form dated that day with the planned amounts.
- A coin whose ticker now names another coin in the list, such as LIT imported as Litentry, has no
  day's price on Today, in the Log and on Portfolio, and you type its units yourself.
- Record an extra buy or a sale on any day, coins you held before the plan or received as a gift,
  and moves between an exchange and a wallet.
- The Log form fills an earlier purchase's price with that day's credited reference close, marked
  as not your purchase price. On a plan in US dollars, pounds, or Swiss francs, it converts the
  close from euros at the ECB's reference rate of that day. A weekend or holiday uses the last
  rate before it.
  A close converted from Kraken's US dollar close says so in a line of its own, in any currency.
- Coins you move between an exchange and a wallet keep each purchase's date and cost.
- Add the monthly buy day to your calendar with a calendar file.

### Where you are

- Portfolio: the value over time, the split, and each coin's units and average cost. A coin's price
  shows 4 significant figures, so a coin worth less than a cent never reads as 0.00.
- A coin priced under 0.1 keeps 10 significant figures of its price, so a coin under a millionth is
  no longer valued at a rounded price or at 0, and each buy on its chart stands at the price you paid.
- Plan: the milestones from the first buy to the last, the sell window's 3 parts where the plan has
  one, and your note if you wrote one. In the sell phase, where a holding rule applies, it shows the
  units past their holding date and the date for the rest.
- Log: every entry by month, with each purchase's holding date where your plan has a holding rule.
- Once a year, a review lists the units the Log holds at each exchange or wallet, so you can check
  them against what each exchange or wallet shows.

### Your country's rules

- Holding rules and tax years for 9 countries, each with its sources and the date it was last
  checked, and a profile for every other country that shows no tax-free date.
- A dated notice on Today when the rules for your plan's country change in the app, with a link to
  review the plan.
- The app reads and shows the amounts you type in your country's number format, even when it cannot
  load that country's rules.
- A tax-year export: a CSV of the lots in your country's tax year, with the day each lot passes the
  country's holding rule where there is one. The file says it is not a tax computation.
- The French and Dutch tax-year files fill their value cells from the published daily reference
  closes. For a plan in USD, GBP, or CHF, they convert the closes from euros at the ECB's rates.
  The file's header credits the closes, says the values are estimates and names the coins whose
  closes were converted from US dollars. Under the export, Settings names any coin in your log
  with no reference closes, and says that every other coin has them to at least the date it shows.
- Portugal's rules show their counts as numerals, such as 5 years and 6 brackets.
- In the rules' text, a law's number such as 24‑D/2022 never breaks at its hyphen. A source's
  title writes the number as the source does.
- On a country's card and page, a line never ends between a law's name and its number (§ 23),
  between a date's parts (31 July 2027), or after the dash of a range (2023–2025).
- On a country's card and page, a line never ends between a figure and its unit (365 days),
  between the brackets of a citation (55(1)(d)), or inside the number or date of a source title
  written in English or Portuguese.

### Learn

- 7 short modules: Start here, Cycles, Noise, Risk honestly, Taxes where you live, When the market
  drops, and Simulator. A `Why?` link opens a module in a sheet without leaving the screen.
- When the coins you hold fall 10 % or more in 7 days, or end a day 30 % or more below their 90-day
  high, Today shows one line, once per fall, that opens a page about it. The page shows that fall
  beside each coin's earlier dated falls, where the app has any, and your note, if you wrote one.
- The simulator replays a plan on the published daily reference closes in euros: its coins and
  split, the monthly amount, the buy day, the start and end dates and an optional fee; the split,
  the buy day and the monthly amount can come from your plan. It runs in your plan's currency, or
  in euros without a plan. In USD, GBP, or CHF the closes are converted from euros at the European
  Central Bank (ECB) reference rate of each day, or the last one published before that day. Its
  credit then ends in `FX: ECB reference rates`, with one line under it on the conversion. In any
  currency, a run over a coin's converted US dollar closes ends its credit the same way, with one
  line naming those coins. It
  shows the value against the money invested, the maximum drawdown, the longest time below an
  earlier high, the months in loss and the same plan from 12 start dates. Its `Why?` opens the
  Simulator module, which says what the result leaves out.

### Your data

- Export everything as a JSON backup and import it again, export the Log as a CSV file, or delete
  everything. After an import the prices show at once, in the imported plan's currency, rather than
  up to a minute later.
- Import the buys and sales from an exchange's export file into the Log, after a preview; the import
  lists the formats it reads.
- In a Kraken ledger, LIGHTER, LUNA and APENFT read as the list's Lighter (LIT), Terra Luna Classic
  (LUNC) and AINFT (NFT); Kraken's own LIT stays a coin outside the list. A plan whose LUNA is
  Terra takes none of Kraken's LUNA rows, which are Terra Luna Classic.
- With `Add missing entries only`, a backup or a file from the DCA plan page adds a coin your plan
  lacks at 0 % when the list gives its ticker to another coin, such as Litentry, whose ticker LIT
  the list gives to Lighter, so its entries keep their own coin and price. Coins & split keeps such
  a coin while the Log has its entries, and says why.
- With `Add missing entries only`, a backup now adds each coin's monthly buy for a month whose buys
  here came from the same file.
- Your browser keeps no identifier for your device and no copy of your changes for syncing, which
  the app does not offer.

### Risks

- A Risk page on the web, linked from the footer of every site page. It says that with a plan, no
  single day's price decides what you pay on average, and that a plan does not limit how far a
  price can fall. It shows the coins' earlier falls from a high in a table, with their dates and
  source.
- It covers custody with a provider or in your own wallet, and tax. It lists the signs of a scam and
  what the app never asks for.
- Its one statement on status says the app "is not registered with or supervised by any financial
  supervisor, and no investor-compensation or deposit-protection scheme covers crypto-assets".
- It shows where to check a provider in ESMA's public register and how to find an adviser. It links
  to official warnings, each with the date its link was checked.

### In Portuguese

- Every screen in Portuguese (Portugal): Today, the set-up, Portfolio, the Log, Plan, Learn,
  Settings, the menus, the error messages, the exchange import and the tax-year file's header. The
  language stays hidden until a native reader has read every screen.
- With the app's language set to Portuguese, the risk text you accept when you start a plan is
  shown in Portuguese, and the plan records that you accepted the Portuguese text.
- Every country's rules and the 4 templates in Portuguese.
- In Portuguese, a `Porquê?` link opens its Learn module at the section it names.
- All 7 Learn modules in Portuguese, the Simulator module included, and Learn's list of modules
  shows each one's title and summary in Portuguese.
- The sources heading names the country the way each language does: «Fontes dos Países
  Baixos», "Sources for the Netherlands".

### In German

- Every screen in German: Today, the set-up, Portfolio, the Log, Plan, Learn, Settings, the menus,
  the error messages, the exchange import and the tax-year file's header. The language stays hidden
  until a native reader has read every screen.
- With the app's language set to German, the risk text you accept when you start a plan stays in
  English, and the plan records that you accepted the English text.
- Every country's rules and the 4 templates in German.
- In German, a `Warum?` link opens its Learn module at the section it names.
- All 7 Learn modules in German, the Simulator module included, and Learn's list of modules shows
  each one's title and summary in German.
- The sources heading names the country the way German does: „Quellen für die Niederlande“,
  "Sources for the Netherlands".

### On the web and offline

- Install the app on a phone's home screen. It opens offline and shows the last prices with the
  time they were fetched.
- The Learn modules, one page per country, and a holding-date page open on the web without the app.
  Search engines do not list them yet.

### Data

- The daily reference closes in euros, from Kraken and Bitstamp public data, are published
  in this repository: one file for each of 101 coins, up to 3 Dec 2026. 285 days are the mean of
  Kraken's and Bitstamp's closes; every other day is Kraken's own close and is marked as Kraken's.
  For the eight coins Kraken lists only in US dollars (DCR, FF, LIT, NEXO, OKB, PEARL, PIEVERSE and
  STABLE), each day is Kraken's US dollar close converted to euros at the ECB's reference rate, and
  is marked as converted: 1,588 days. The files may be read but not reused yet.
- Beside them, the European Central Bank's euro reference rates for USD, GBP and CHF, as the ECB
  publishes them, from 10 Sep 2013 to 3 Dec 2026: the rates the simulator converts with. The
  ECB's own terms apply to them.
- From 3 Dec 2026, a scheduled private job writes the coin files and the rates again after the
  day's closes. They still reach this repository by hand. That job can also propose the changed
  files as a pull request to this repository under the owner's token, but only when the refresh
  changed them and the ECB's rates were read. Its title is `chore(data): update the reference
  closes through <L> and the ECB's rates through <R>`. Until the owner adds that token, it
  proposes nothing and prints `publish: no token, <n> files changed`.
- The repository's checks refuse a change that removes a published day or changes its sources,
  unless the whole dataset is withdrawn. From 4 Dec 2026, they also refuse a day that returns after
  a withdrawal with sources other than the ones published for it before the withdrawal. They also
  refuse a change to the files that is spread over more than one commit.
