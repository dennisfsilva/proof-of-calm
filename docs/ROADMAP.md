# Proof of Calm roadmap

Milestones, each with what "done" means and the tests that prove it. Launch is after M2. Nothing
ships with a known defect (`docs/RELEASE.md`). The rule for adding anything: it removes a tap from the
monthly loop, prevents a costly mistake (tax, data loss, a missed month), or answers "where am I"
faster. When in doubt, cut.

The build session works milestone by milestone, in order, keeping every gate green and the documents
current. Dates are not promised here; order is.

---

## M0 — Scaffold, tokens, core port with tests

**Done when**

- The monorepo exists as described in `docs/ARCHITECTURE.md`: `apps/web`, `apps/mobile` (static-export
  skeleton), `packages/app`, `packages/core`, `packages/ui`, `packages/content`, `packages/config`,
  `tools`; pnpm workspaces with the single-version catalog already pinned in `pnpm-workspace.yaml`;
  Turborepo tasks `build`, `typecheck`, `lint`, `validate`, `test`, `test:e2e`, `storybook:test`;
  the static-export build of `apps/mobile` is a required CI check from the first PR.
- Housekeeping found by the research: the domain served the unmodified "Create Next App" scaffold
  with no mail records; M0 replaced it with a `noindex` holding page and added SPF and DMARC records
  so the domain ages before M3's emails (`docs/OWNER-SETUP.md` §4, ADR-0026).
- `packages/core` implements `docs/DOMAIN.md` end to end: schemas (zod), slots, statuses, actions,
  one-tap fill, phase, portfolio, eligibility and lots, tranches, transactions, totals, value series,
  drawdown and Red day, reminders and review, export and import, the prototype importer, templates
  loading, country-profile consumption. 100 % statement and branch coverage, enforced in CI.
- `packages/ui` holds the design tokens as the single source (OKLCH CSS variables for light and dark
  per `docs/DESIGN.md`), the Tailwind preset that exposes them, the restyled shadcn primitives needed
  by M1 (button, input, select, dialog/sheet, tabs, toast, segmented control, table, chip, progress
  strip), and Storybook with the a11y addon and phone and desktop viewports for every component.
- `apps/web` boots: the Today route renders the empty state with tokens applied, light and dark,
  installable manifest present, security headers and CSP set, i18n wired with English messages.
- CI on every PR runs the gate (the jobs and what each proves: the header of
  `.github/workflows/ci.yml`), including the visual snapshot of the empty Today page in light and
  dark and Lighthouse against the Vercel preview with budgets.
- `CLAUDE.md` documents the commands; `docs/ENGINEERING.md` is enforced by the lint and CI config it
  describes.

**Proven by**

- Core: unit tests for every exported function; property tests for slot generation, planned-parts
  splitting (parts sum to the whole), eligibility (monotonic in `today`), portfolio (invariants under
  reordering of entries, P/L identity `value + proceeds − invested`), lots (FIFO conservation);
  golden tests against the prototype fixtures (§7 of `docs/DOMAIN.md`); date tests from §8.
- A failing coverage threshold fails CI (prove it once by lowering coverage on a branch).
- Storybook: every component has stories at 360 px and 1280 px, light and dark; axe passes.
- Playwright: Today empty state on all seven projects; no horizontal scroll assertion; a11y scan.

**Not in M0**: any real screen beyond the empty Today, prices, storage.

---

## M1 — The app, local-only

**Scope**: onboarding (country first), Today with one-tap logging, the log form (edit, delete with
undo), skip a month, pause, end buying, Log, Portfolio, Plan, Settings (four tabs), JSON export and
import, CSV export, migration from the prototype, country profiles for Portugal, Germany and the
generic no-exemption profile with their jurisdiction cards, prices through the server-side cache,
installable PWA working offline with "prices from <time>", calendar reminder (`.ics`) as the
account-free reminder, legal pages, no account yet.

**Done when**

- Onboarding: country suggested from locale and timezone, confirmed with one tap when the suggestion
  is high or medium and chosen from the list otherwise (`docs/JURISDICTIONS.md` §3); template or
  custom; monthly amount, first buy, optional starting amount with the currency set by the country;
  custom path: coins and split, then dates; the user's one sentence; reminder step offers "Add to
  calendar" (an `.ics` with the monthly recurrence on the buy day) and "Later" (the email option
  arrives in M3); summary; start. Every screen can be abandoned without losing typed values (draft kept
  in session storage). Fewest screens that keep each decision explicit.
- Today: the one primary action with coin chips and a single "Bought as planned" button that creates
  the entries with the day's prices and opens them for editing; late months in a quiet list; the
  portfolio number; the Buy/Hold/Sell strip with a today marker; at most one banner (Red day is M2;
  in M1 only "backup needed"). Paused and ended plans render their states.
- Log form: slot preselected to the nearest due slot; fee defaults to the last fee; numeric keypads;
  per-coin amount, units and implied price with the prototype's three-way fill; an optional venue
  label (collapsed under "more", remembered from the last entry) because Portugal matches lots per
  platform; sale validation and the holding warning; edit; delete with an undo toast; skip with a note.
- Log: one row per transaction, expandable, last 12 then "show all", month headers, skipped rows.
- Portfolio: value chart with one global range selector, allocation bar, holdings table of held coins
  only with expandable rows (per-coin chart with buy markers and average line), "not bought yet" line.
- Plan: the reference text, the milestone timeline (SVG on desktop, list on phones), sellable-now lines
  in the sell phase, the edit button.
- Settings: Plan, Coins & split, Hold & sell, Currency & data; country change with the explicit
  re-derivation summary; data tab with export, import, CSV, "delete everything".
- Storage: IndexedDB with versioned schema and migrations; export is the backup format; import offers
  replace or merge; `navigator.storage.persist()` requested after the first entry; the quiet persistent
  line about durability appears once entries exist (the durability line of
  `docs/CONTENT-STYLE.md` §3, in its M1 wording).
- Prototype migration: paste or upload the `dcaplan.v1` JSON (and auto-detect it in `localStorage` when
  the app is opened on the same origin as the prototype, which it will not be; so upload/paste);
  the import report lists adjustments; golden numbers match.
- Prices: the `/api/prices` endpoint with server-side caching and the key server-side; client cache
  with timestamps; offline shows the last prices with "prices from <time>"; manual prices remain
  possible as a fallback.
- Country: profiles PT, DE, XX in `packages/content` validated by the schema; jurisdiction card with
  last-reviewed date and sources; holding rule applied per profile; XX hides "tax-free from".
- PWA: installable on Android and iOS (home screen), app shell precached, update prompt, works offline
  for everything except fresh prices.
- Legal: the Terms, Privacy, Risk disclosure, Cookie-free statement and Contact/Impressum pages in
  place (their full text is M2's launch readiness), `security.txt`, the "not advice" line where
  `docs/LEGAL.md` says.
- i18n: all strings externalised; number and date formatting driven by the country profile; English only.
- Performance: Today total script transfer ≤ 160 kB brotli with application code ≤ 45 kB (ADR-0005,
  `docs/ENGINEERING.md` §4); Lighthouse mobile ≥ 95 on Today, Portfolio, Log, Plan.

**Proven by**

- Playwright flows on all seven projects: onboarding (template path, custom path, abandon and resume),
  one-tap log, manual log, edit, delete with undo, skip, pause and resume, end buying, export and
  import (replace, merge), prototype migration, country change, sell-phase screens (with a fixed
  clock), offline (service worker, prices from cache; on the desktop project only, since the worker
  does not depend on the viewport), settings tabs, keyboard-open form usability
  (`docs/ENGINEERING.md` §3), 125 % text zoom project, reduced-motion project.
- Visual snapshots per screen per viewport in light and dark; axe on every page; no horizontal scroll
  assertion everywhere; touch targets ≥ 44 px assertion on interactive elements.
- Component tests for every stateful component (form, coin editor, range selector, toast with undo).
- Core golden tests pass with the owner's migrated data; the migrated Today page shows the same primary
  action the prototype shows on the same date. On 2026-11-23, on the owner's delegation of
  2026-11-18, the check on the owner's export became the owner's own-device comparison of
  `docs/RELEASE.md`; no file is handed to a session.
- Lighthouse CI budgets enforced on the preview deployment.

**Not in M1**: accounts, sync, email, Learn modules beyond a placeholder screen, Red day, simulator,
tax-year export, jurisdictions beyond PT/DE/XX, CSV import, payments. Cut from M1 by its gate
session (2026-10-26): the legal pages' full text and the Risk page's dated drawdowns, Learn's "Why?"
sheet and its links, the `nextReviewDue` cards and the per-rule source key (M2); the Capacitor host's
external links and the Risk link in the mobile export (M3).

---

## M2 — Education, templates, the full jurisdiction set, tax-year export, Red day, simulator

**Done when**

- Learn: the seven modules as MDX in `packages/content` with reading time, "last reviewed", one caveat
  each, at most one chart; the index page; contextual "Why?" links open the module in a sheet without
  leaving the screen (tax-free date, sell window, hold phase, three parts, drawdown): the sheet and
  the hold phase's link built on 2026-11-02 (#310), the others with their modules (`docs/EDUCATION.md`);
  Noise and When the market drops built on 2026-11-09 (#61), with the drawdown's link as the fall
  page's Why?, and a module's one chart drawn through `<Chart />` the same day (#62); Risk honestly
  with Portfolio's P/L link built on 2026-11-09 (#69), the chart's falls named as Proof of Calm's own
  computation the same day (#68); a reading pass's fixes on 2026-11-11 (#124): Cycles' source line in
  `docs/LEGAL.md` §4's intraday form, the fall page's "90-day" kept whole, a module sheet's text kept
  clear of its `Close` (`docs/DESIGN.md` §8); Taxes where you live's frame built on 2026-11-13 (#156):
  the plan's country card leading it, the `Other countries` rows, the review line with its next
  review and overdue forms, its text with its own branch; Taxes where you live's text built on
  2026-11-13 (#161), its five sources read under the owner's delegation; the tax-free date's link
  built on 2026-11-13 (#162), a standalone `Why?` right after the holding date of every opened Log
  row that has one, opening the module on the plan's country's card.
- Templates: the four starting points with risk labels and explanations; the template picker copy
  passes the copy-review checklist (`docs/CONTENT-STYLE.md`).
- Jurisdictions: PT, DE, NL, ES, FR, IT, BE, IE, GB, US, XX as validated data with sources and dates;
  the country library in Learn, built on 2026-11-05 (#329), its country card on 2026-11-03 (#324); the tax-year export aligned to the country's tax year and shaped by
  its computation model (per lot, with a raw listing for the lot rules the app does not match, built on
  2026-11-07 in Settings' Your data, #33; France's portfolio-wide cessions with the estimated portfolio value
  at each sale and the Dutch 1 January snapshot, their core built on 2026-11-08 in
  dennisfsilva/proof-of-calm-archive#388, dennisfsilva/proof-of-calm-archive#389, #38 and #39 and offered in
  Your data the same day, their value cells filled from the reference closes of `packages/data` (#13) since
  2026-12-02, when its `csv` switch turned on (#702), a line under the button saying how far the closes reach (ADR-0036
  Readings, 2026-11-08 and 2026-12-02); the "Value on 1 January" line on Portfolio for Dutch
  users, built on 2026-11-08 (#40); holding-rule conditions shown beside the first date on the Log and the Plan (Portugal's
  counterparty rule), built on 2026-11-02 (#312); the dated
  rule-change notice, built on 2026-11-03 (#320); the "under review" state when `nextReviewDue` is more
  than 12 months past, on every jurisdiction card (the earliest trigger is on 2028-01-02, shared by DE, FR, IT, NL and US), built
  on 2026-11-03 (#318); a per-rule source key in
  the jurisdiction schema, so each rule's "Sources" link no longer takes the profile's first source;
  UK handling per ADR-0029.
- The review pipeline: the owner's manual run of `/review-content`, which compares stored rules and
  facts with official sources and opens a PR with diff, sources and confidence (`docs/CONTENT-OPS.md`
  §3, ADR-0037 Deviations), one manual run proven once; the facts' `reviewedBy`, so CI blocks a fact
  at `agent-draft` as it does a profile, built on 2026-11-11 (#122), and the skill, with the review
  queue of `docs/JURISDICTIONS.md` §7.12, the same day (#123); also on 2026-11-11, the reminder issue
  and its start-of-session line (#130), CI's diff guard (#131), the pull request template with the
  body rendered from the agent's draft (#132), the finish script that opens the PR (#133) and the
  skill's manual mode; the one manual run is the owner's and not yet made.
- Red day: thresholds in core with tests; the page with the plan's current drawdown next to past cycle
  drawdowns and the user's sentence, built on 2026-11-09 as the fall page (#51, `docs/EDUCATION.md`
  §6); the banner, once per episode, highest priority, built on 2026-11-09 (#52, `docs/DOMAIN.md`
  §3.11).
- Simulator: monthly buying into a split from date A to B with the path, drawdowns and time under
  water shown, from the reference-close dataset in `packages/data` (built by the pipeline in `tools/`
  from Kraken bulk data and Bitstamp with ECB rates, ADR-0036; Coinbase only once it consents in
  writing, ADR-0036's Reading of 2026-11-27 on Coinbase's terms) refreshed by the scheduled job; every catalogue coin, each listed by Kraken or Bitstamp (ADR-0052 and its Reading of 2026-11-30), its start date
  stated from the dataset; the caveat text. Before this work starts: the letters to Kraken (written
  confirmation) and Bitstamp (Data License Agreement) are sent and their answers recorded in ADR-0036.
  The pipeline's daily job and its Kraken backfill built on 2026-11-27 (#580, #581,
  `tools/data/README.md`); the job's first run in the private repository and the backfill into the
  private store (Kraken EUR and USD, 26 pairs each) on 2026-11-27, with a second run of the job after it.
  Reworked the same day so a bad store file fails only its pair and the job commits each exchange's
  closes on its own, Bitstamp's first, retrying a rejected push (#585, `tools/data/daily.md`).
  The screen at `/learn/simulator`, with its
  data states built on 2026-11-27 (#603, `docs/EDUCATION.md` §7), with the chart (#601), the default
  dates and the chart's geometry (#606), the result view (#607) and the coin editor moved to Learn
  for its inputs (#604); the form's reader and the fill from the plan (#610), the fee in the result's
  caveat (#612) and the form (#613) built on 2026-11-27; the form on the screen, running the
  simulation over each chosen coin's closes with the window over funded coins only, built on
  2026-11-30 (#619, `docs/EDUCATION.md` §7).
  The coin catalogue's rule (ADR-0052 and its Reading of 2026-11-30) built on 2026-11-30: the review
  script and the retired mark (#623), the pickers' search and the rule's line (#622), the import's
  Kraken codes (#624), the hosts' catalogue and Today's guard (#625) and a plan coin read under the
  catalogue's CoinGecko id (#626); the first review the same day grew the catalogue from 26 to 101
  coins, each with its Kraken or Bitstamp pairs (#628, `packages/content/README.md`). A coin's
  identity kept in the plan on 2026-12-01 (ADR-0052's Reading of that day): the DCA plan page
  reader completes a coin from the page's own catalogue (#655), Kraken's own code lands only in the
  coin it names (#656), and Add missing joins a file's coin off the list at 0 % while Coins & split
  keeps such a coin with entries (#657). Add missing now leaves out the file's monthly buys for a
  month only when this device's own monthly buy or its plan's skip holds that month, so a shorter
  export, then the whole file, stores each coin's monthly buy (#663, `docs/DOMAIN.md` §3.13).
  The reference computation (#665), the daily job's step per exchange (#666) and the writer (#667)
  built on 2026-12-01, and the dataset (#673) published that day (ADR-0036's Reading of that day,
  `packages/data/README.md`). It held 93 coins in EUR, 142,050 days up to 30 Nov 2026, 125 of them
  two-source; the Kraken-only days are credited to Kraken, and the Bitstamp-only days are left out
  until Bitstamp's written attestation. `packages/data/DATA-LICENSE.md` grants no reuse yet
  (`docs/research/data-licence.md`). `PUBLISH.display` on 2026-12-01 (#680, ADR-0036's Reading of
  2026-11-30): Learn's index links the screen, and the Simulator module opens from the result's Why?;
  pt-PT and de show it translated, and stay hidden until their native reads (ADR-0057).
  The ECB's euro reference rates for USD, GBP and CHF built on 2026-12-02: the core's conversion
  (#692, #695, `docs/DOMAIN.md` §3.11) and the rates' files with their script (#693,
  `tools/data/README.md`, ECB); the simulator runs in the plan's pay currency, USD, GBP or CHF
  converted from euros at those rates, the same day (#694, `docs/EDUCATION.md` §7).
  On 2026-12-03 the private job reads each exchange at most once a UTC day, by its day guard and
  same-day marks, and the public dry run reads no exchange (#719, ADR-0036's Reading of that day).
  The refresh by a data pull request under the owner's token is decided (#718, ADR-0059), so
  "refreshed by the scheduled job" waits for that token; until then the dataset is refreshed by
  hand, through 2 Dec 2026 so far (#720). Also on 2026-12-03, a required step of CI's `verify` job
  keeps every published day of `packages/data/prices` with its sources (#724,
  `tools/data/README.md`, The published-days check). The day guard's gaps closed: the commit step
  runs after a cancel, the pinned day waits past midnight when 2 minutes or less are left, the read
  day is the exchange's, not the pair's, and a session dispatches the private job only under
  `tools/data/daily.md`'s rule (#725, ADR-0036's Reading of 2026-12-03). From the same day the
  private job pins no day between 23:58:00 and 00:10:30 UTC (#728). Its refresh step writes the
  dataset and the rates after the day's commit and keeps a changed folder as the run's `prices`
  artifact for 1 day. Its writer refuses coin files that differ from the committed index, counts
  revised closes and kept sources, and no flag lets a published day go (#729,
  `tools/data/daily.md`, Where it runs; ADR-0059's corrections). The first dispatch after #729
  matched `main`, so the run kept no artifact. The pull request job that publishes the folder and the re-entry
  check are carried (#730). On 2026-12-03 the private job gained its publish job (#732,
  `tools/data/daily.md`, The data pull request; ADR-0059's corrections), merged and copied into the
  private repository the same day. It proposes the `packages/data/prices` pull request under the
  owner's token, only when the refresh changed the folder and the ECB's rates were read. It arms
  auto-merge only with no revised close and no `needs-owner` label, which merges nothing while the
  repository keeps auto-merge off until the owner's yes. Until that token exists it prints
  `publish: no token, <n> files changed` and sends nothing. The proof dispatch after the copy
  matched `main`, so the publish job was skipped; its first real run waits for a refresh that
  changes the folder. The re-entry check is carried (#733, with the one-commit rule for the prices
  folder) after two review rounds: a two-commit exit, a source change and then the emptying,
  lets a later re-entry with the changed sources pass, because the published-days check compares a
  pull request's base with its head and merges here are rebases; and a history object missing from
  the clone is skipped, so the check fails open. Until the owner's token exists, the hand refresh
  stays. On 2026-12-04 session 20y built the re-entry check (#735, `tools/data/README.md`, The
  published-days check; ADR-0036's Reading of 2026-12-03 on a published day's sources). It compares
  each date a coin file adds with every version of the folder's history before its start (30663446a)
  and with each file's last version before a deletion since. It refuses a pull request or push in
  which more than one commit changes the folder, merges included, so a hand refresh commits the
  dataset and the ECB's rates in one commit. It also refuses a shallow clone and a history object
  the clone lacks. On 2026-12-04 session 20r gave the eight coins Kraken lists in US dollars only
  (DCR, FF, LIT, NEXO, OKB, PEARL, PIEVERSE and STABLE) a series: Kraken's US dollar close converted
  at the ECB's rate, marked `from: "USD"` (ADR-0036's and ADR-0052's Readings of 2026-12-04). The
  readers, the `closes.usdLine` and the credit's FX part on converted days in every currency (#737),
  the conversion in the writer and the refresh order dataset, rates, dataset (#738,
  `tools/data/README.md`, Dataset), and the data (#739): 101 coins through 3 Dec 2026, 1,588 of
  their days converted, so every catalogue coin now has reference closes.
  Next: M2's stage audit, session 28 (#22).
- Attribution text under every price and chart per ADR-0036, shipped with the simulator. The CoinGecko
  credit beside the price the Log form filled in (#602) and the reference closes' credit line on the
  simulator screen (#603) built on 2026-11-27 (`docs/CONTENT-STYLE.md` §3). The simulator's credit
  chosen by the days its Result shows, Kraken's own where those days are Kraken's close alone, built
  on 2026-12-01 (#676, ADR-0036's Reading of that day on the simulator's credit). Its FX part,
  `FX: ECB reference rates`, and the conversion's line on converted values built on 2026-12-02 (#694).
- Annual review prompt in-app. The review page at `/plan/review` built on 2026-11-11 (#114) with its
  units per venue (#117, 2026-11-11), and Today's prompt at the foot with `Later`'s 30-day snooze on
  2026-11-11 (#118, `docs/DOMAIN.md` §3.11 and §3.12).
- The "moved to my wallet" step (ADR-0039): units move between venues without changing acquisition
  dates or costs, so per-venue lot matching stays right; the annual review asks the user to compare
  the units per venue with what the exchange and the wallet show. Specified in `docs/DOMAIN.md` first.
  The reader built on 2026-11-09 (the entry kind `move`, ADR-0054; #82), the core's writer (`saveMove`,
  `sourceShort`, `sameMove`) on 2026-11-10 (#89); the Log step that records and edits a move ("Log
  coins you moved", #102) built on 2026-11-10, one release after the reader (#87, `docs/RELEASE.md`,
  Versioning); the annual review's units per venue on 2026-11-11 (#117), read from `venueUnits`,
  matched first in, first out per venue (#113).
- Purchases off the schedule (decided 2026-11-05 and revised the same day after an independent
  check, #350; session 12a; the behaviour specified in `docs/DOMAIN.md` §3.10 and §6), built on
  2026-11-06. The sheet of `Record a purchase` offers the open action's kind (`Monthly buy`, or
  `Starting amount` while the starting amount is open), then `Extra buy`, then `Sale` while a coin
  is held, the open action preselected, so the monthly loop keeps its taps and an extra buy is
  reachable on any day (#355). Units typed beside a price fill the amount, as the form's hint says
  (#356). The price the form fills belongs to the day the form opened: an earlier date empties it
  and the figure derived from it, and a line asks for the units and the cost before fees, from the
  exchange's confirmation (#356; the amounts labelled before fees on 2026-11-13, #177). The Plan's totals count extra buys dated on or after the first
  buy day (#354), and a line under them says so while an earlier one exists (#359), since the
  Portfolio and Today count every purchase as `Invested`. Where lots match per venue (Portugal,
  Germany, the United States), the sale warning counts only the lots of the sale's venue (#358).
- Coins the plan did not buy, held before it or received as a gift (decided 2026-11-05 after the
  owner asked about coins whose price nobody remembers; a session after 12a and before the CSV
  import, specified in `docs/DOMAIN.md` §2.2 and §3.6 first). They go in as their own kind (`held`,
  stored since 2026-11-06 at entries v3, `docs/DOMAIN.md` §2.2) with their units, the day they were
  bought or received or, if unsure, the latest day it might have been, where they are now, and their
  cost when it is known. The latest day is cautious for the holding rules that count days or years,
  which then start no earlier than they should, but not for the Dutch 1 January value, which counts
  the coins only from that day, and for a gift in Germany and the United States the giver's holding
  period carries over, so the day received is not the day the rule counts from. Value, lots, holding dates and sales count them; the Plan's totals never do,
  whatever their date; the invested total, the average cost and the P/L count only recorded costs
  and name the units they leave out; the tax-year export leaves such a lot's cost empty. The way
  in is a lasting entry on the Log, named by the Portfolio's "not bought yet" line and by the
  starting amount's hint at setup; it does not close the default path, since Record still
  preselects Monthly buy or Starting amount, dated today at today's price, so the new kind's own
  button and the onboarding sentence are the way out of it. Built on 2026-11-06: the Log's button
  (#369); on 2026-11-07 the Portfolio's line for the units with no recorded cost, the not-bought
  line's link to the Log and the onboarding sentence on both paths (#374). It shares one rise of the entries' version with the CSV
  import's receipt at no cost, and decides whether that receipt is this kind at cost 0. Since
  2026-12-02 a new purchase dated earlier takes that day's reference close as its price (#708; on a
  USD, GBP or CHF plan converted at the ECB's rate, #711; `docs/DOMAIN.md` §6, Fill a form row;
  ADR-0036's Readings of 2026-12-02 on the Log form); coins
  added take none, and no close ever fills the cost of these coins, whose date is a bound.
- Launch scope (ADR-0041, `docs/GROWTH.md` §3.3): pt-PT and de locales complete, reviewed by native
  readers (`docs/CONTENT-STYLE.md` §8); pt-PT's machinery shipped on 2026-11-15 (#258: per-locale
  message files and the boot in a stored language; #259: the translated content overlays' checks),
  with its translations, the language picker and the native read to follow; the planner measured
  about 23,000 words per language and planned German at about four build sessions and pt-PT at
  about five before their native reads (a revision of #19's D12, decided 2026-11-15 in #261). Both
  were built, pt-PT by 2026-11-18 and German by 2026-11-25, and each waits for its native read
  (below). On 2026-11-16 the Portuguese ban rows, the imperative rule and the pt-PT voice
  and nouns (#265, `docs/CONTENT-STYLE.md` §2 and §9) and the checked `{date:<field>}` template
  placeholders (#264) followed. Then the ban lint read placeholders as one word and as asset names
  (#274), plans v4 recorded the acknowledgement's language (#275, `docs/DOMAIN.md` §2.1), tables
  stacked while wider than their box (#277, `docs/DESIGN.md` §8), and the first pt-PT messages
  landed: the shell, Today and the errors (#276). Then onboarding and Portfolio with counsel's
  approval of the pt-PT disclosure (#278, its English zoom-125 baselines in #282), the profile and
  rules loaders in a language with English as the offline fallback (#281) and Plan (#283) followed.
  #269 moved to #270 the content review guard with the review-content skill's overlay step, the
  templates and PT profile overlays (D8, the ICU-branch lint), the settings messages with D10, the
  learn and log messages, the facts loader and WhyLink. #270 landed the overlay step with its guard
  (#289) and the first settings messages with D10 (#288). D8 waits with one review finding, and with
  it the PT, XX and template overlays and the tax-year header's semicolons move to #290; the other
  settings, learn and log messages, the language of English text, the dynamic imports' failure
  paths, the facts, DE and ES go to #286, and the other profiles and the six Learn modules to #287.
  #290 landed D8 with the ICU-branch lint (#292), the pt-PT Settings tab names (#293) and the four
  templates' overlays with their loader, the template step and summary in the UI language (#295).
  The tax-year header's semicolons with the file's UTF-8 byte-order mark, the decimals and
  holding-date baselines, and Portugal's and XX's profile overlays move to #294, placed first,
  because the semicolons branch used both review rounds. The review-content skill's pre-D8 number
  example goes to #286. #294 landed the header semicolons with the byte-order mark (#298), 56
  baselines (#299) and Portugal's and XX's pt-PT profile overlays (#300). #297 follows with content
  tests a review can pass and the review's backstop, placed after #294 and before #286 on 2026-11-16,
  because #294's design check found tests a review could not pass. #297 landed in part: the review's
  rule for a test that pins a value it changed (#302), the lump-cut property's reach check at a fixed
  seed (#303), the content tests a review can pass with their rule in `docs/ENGINEERING.md` §2
  (#304), and the app's and the settings and e2e tests on literal profiles (#305, #306). The facts'
  review-safe tests move to #286 as its first branch, and the owner's first real `/review-content`
  run waits for them. #286 landed five branches: a failed dynamic import's own rejection under the
  chunk reload (#308), Settings' data section (#309) and the Log (#311) in pt-PT, the review-content
  skill's separator by number locale (#310), and the learn messages with `lang` on English content
  (#312). Its design check moved the figures' review-safe tests to a validator rule. The facts
  branch, which waits with two findings of its second review round (2026-11-16), and the validator
  go to #287 as its first branches, with the facts loader, DE and ES and the grouped figures. The
  settings and onboarding `lang` sites and the tax-year file's profile language go to #271.
  #287 landed the pt-PT profile overlays of the United Kingdom, Ireland and the United States, with
  round 2's wording on Portugal's and the generic profile's (#315). Its design check of grouped
  figures decided how a comma-decimal page groups them. It found 13 fields of the DE, ES, IT and NL
  profiles, already shipped, that put a decimal comma beside a grouping comma (`6,00%` beside
  `EUR 59,357`). On 2026-11-17, 3 branches reached their 2-round limit and moved to #316, which comes
  before #271. #316 restores the Taxes test's literal example pins. It adds a cancelled flag to the
  Learn module body's retry effect, with tests under StrictMode and for an unmount while the retry
  is pending. It fixes the grouped-figures check's suggestion for an amount with 3 decimals and
  applies the content roles' round-2 doc wordings. After those, #316 takes the figures validator,
  the Noise and When the market drops modules in pt-PT, the FR, IT and NL overlays, the DE and ES
  overlays with Germany's SolZG § 4 check, the review-content skill's figure clause and number
  wording, the cited point with 3 digits, Portugal's English numerals with its 42 baselines, and the
  last 3 modules in pt-PT. On 2026-11-17, #316 split the Learn translation's validation off its
  loader and gave the facts, the grouped figures and the validation each a fix and two review
  rounds. Each round found one more case: a dropped pin, a figure shape whose suggestion changes the
  value, and code that a regex reads unlike the MDX compiler. So none merged, and the four branches
  move to #318, which comes before #271, with the rest of #316's list. On 2026-11-17, #318 re-cut
  the facts branch on main with main's literal pins and merged it (#321): a content review's dates
  and sign-off no longer fail the tests. Its design check, two designers and a judge, settled the
  grouped figures' suggestion: only a figure with one value, read as English writes numbers and as
  the page does, gets the page's form. The Learn validation, the grouped figures and the new
  figures validator then each used both review rounds on one more case of the same kind (a soft
  hyphen or a block boundary in the compiled page's text, a translated figure's fix, a message's
  fix refused once applied), so they move to #322, which comes before #271, with the Learn folder,
  the overlays and the rest of #318's list. On 2026-11-17, #322 merged the grouped figures (#325),
  the Learn validation per compiled block (#324), the first three pt-PT modules (#326) and the Learn
  folder that shows them (#327). Its design check, two blind designers and a judge (#322's
  comments), settled the figures validator, which moves to #328 with the FR, IT and NL overlays, the
  other three modules and a currency code joined to its figure, before #271. On 2026-11-17, #328
  merged a currency code and a form's name joined to their figures (#330), the Bitstamp sources with
  their request windows (#332), the Cycles and Taxes where you live modules in pt-PT (#331) and the
  FR, IT and NL overlays (#333). Nine items move to #334, which comes before #271: the figures
  validator's PR 1 (round 3) and PR 2, the translated h2 ids by position (round 3), the
  review-content skill's figure clause, the DE and ES overlays, Risk honestly in pt-PT, Portugal's
  English numerals with its baselines, the Learn index in the person's language, the module checks
  per block with `figure-join` over modules, and `number-group`'s open shapes. On 2026-11-17, #334
  merged the translated h2 ids by position (#336), Portugal's numerals (#337), the DE and ES
  overlays (#338) and the render of the 58 baselines missing on main (#339). The figures validator's PR 1
  (feat/template-figure-shapes at f84ed02b, both review rounds used: its closed sentence shapes
  held, and two confirmed findings stay open on the trigger that decides what counts as a
  percentage) and its PR 2, the module rules, move to the next session's issue, which comes before #271,
  with the rest of #334's cut list: the review-content skill's figure clause, Risk honestly in
  pt-PT, the Learn index in the person's language, a module's joins and per-block checks,
  `number-group`'s open shapes, the Coinbase source's window, the template pins' removal and the
  stale translated meta under `pnpm dev`. On 2026-11-17, #340 merged #334's docs sync (#341) and the
  Coinbase facts' request windows (#342). The figures validator's PR 1 (feat/template-figure-shapes
  at 7123363a) used #340's two rounds: round 3 made the percentage trigger a closed set and round 4
  read it over the whole text, and each confirmed one finding with one root, the checker splitting
  paragraphs at a blank line that holds spaces while the app splits only at an empty one. PR 1, PR 2
  (the module rules), the review-content skill's figure clause and the rest of #340's cut list move
  to #343, which comes before #271. On 2026-11-17, #343 merged the Learn page reader (#345), each
  profile source's title language (#346), the figures validator's PR 1 with its closed sentence
  shapes (#347) and one percent token for the check and the template step (#348). PR 2, the module
  rules (feat/module-figures at b76874a9), used both review rounds, each confirming new forms of one
  kind, and moves with the module facts rule (`figure-fact`, cut from it) and the rest of #343's cut list to
  #349, which comes before #271. On 2026-11-17, #349 merged the Learn index in the person's
  language (#352), the review-content skill's figure clause (#353) and the module rules on two closed
  shapes, taken from an unanchored design check (#354). Risk honestly in pt-PT on pt-PT's own
  chart-section shapes (`docs/CONTENT-STYLE.md` §9; a translated chart section is closed), the joins
  `docs/CONTENT-STYLE.md` §4 does not cover, the overlay check's own percent regex and the
  review-content skill's remaining wording move to #355, which comes before #271. On 2026-11-17,
  #355 merged nothing: Risk honestly in pt-PT and the review-content skill's remaining wording used
  both review rounds, each confirming new forms of one kind, and move with the rest of #355's cut
  list to #358, which comes before #271. On 2026-11-17, #358 merged the finish's refusal of a
  removed chart row, counted per coin, and the review-content skill's remaining wording (#360).
  Risk honestly in pt-PT, the fact value route and the English profile joins used both review
  rounds and move to #361, which comes before #271. #358's design check closed a translated chart
  section instead of listing words: each sentence is B, E or a listed one, and #361 builds it. On
  2026-11-18, #361 merged the English profile joins (#364), Risk honestly in pt-PT on its closed
  chart section (#365), the review-content skill's route for a fact value or FALLS row change (#366)
  and the pt-PT overlay joins (#367). Portugal's card still splits a figure from its unit word
  (`365 days`, `365 dias`) and a source title's law number, which the joins rule never covered; those
  joins, the figure wording, the review-content route's remaining gaps and pt-PT's form name move to
  #368, which comes before #271. On 2026-11-18, #368 merged the figure wording and the frozen pt-PT
  rows (#371). It joined units, citations, suffixes and source titles in every profile and pt-PT
  overlay (#372); the evaluator passed Portugal's card 14 of 14 in both languages. It closed the
  review-content skill's search and route gaps after two dry rehearsals (#373). Twelve items move to
  #370, which comes before #271: among them a Learn module's count joined to its noun and the source
  titles in de, es, fr, it and nl; the rest are check details and the skill's words. On 2026-11-18,
  #370 merged two changes: one printing of every quoted text and gap in the content checks'
  details (#375), and the review-content skill's routes for a figure, citation or range join,
  with its test search (#376). The count join's branch, fix/module-count-join, waits at ccf65959
  with two docs findings after two fix rounds. Round 2's review found its prose misdescribing a
  character class again, and the round limit holds the branch. Nine items move to #377, which
  comes before #271. On 2026-11-18, #377 merged one gap rule for every join in the content checks
  (#379). The rule refuses U+00A0 beside another space and reads a figure two pairs share in both.
  It merged the review skill's note that leaves a translation's repeated words to the owner (#380).
  fix/module-count-join and fix/printed-details each wait with one confirmed finding after two
  review rounds. Five items move to #381, which comes before #271. On 2026-11-18, #381 merged four
  changes. B's count is joined to its noun, and the check reads a control character in that gap as
  the joins do (#383). Every content-check detail prints the file text it quotes by code point
  (#384). The es, fr and it source titles are read with their own lists, nl titles with the code
  and form joins only, and 20 titles are joined (#385). R7 checks that a Learn module's count
  before a listed noun is joined to it, and 28 counts are joined (#386). An agent compared each
  image before 10 English baselines were updated. fix/review-note-forms waits with
  one confirmed finding after two review rounds. Five items move to #387, which comes before #271.
  On 2026-11-18, #387 merged only its docs sync. fix/review-note-forms waits after two more review
  rounds. Each round found one more test that pins a chart row: first
  `packages/app/src/lib/services/red-day.test.ts`, then
  `packages/content/src/template-figures.test.ts` with
  `packages/app/src/features/onboarding/components/template-step.test.tsx`, both through the
  templates' explanation sentences. fix/r7-hidden-break waits after two review rounds. Round 1
  found a hidden character at a word edge, and round 2 a default-ignorable that is itself a mark or
  a letter at an edge. #388 carries both branches, then the review skill's older gaps, and comes
  before #271. fix/review-note-forms takes an unanchored design check first. fix/r7-hidden-break
  first lists every place a dropped character can sit against every general category, each tested
  against main's verdict, and takes a design check only if that list leaves a doubt. #387 dropped
  the in-app Learn hash-link scroll on 2026-11-18. Nothing writes a `learn/<slug>#` URL. The app's
  section links open the sheet and focus the section. A link to a site page's anchor scrolls to
  that section. On 2026-11-18, #388 merged three changes. The portfolio e2e test answers the coin
  history as well as the prices and reads each figure from its own term or definition (#392).
  R7 reads a count, its gap and its noun as the file writes them: a default-ignorable code point
  is part of the gap, never a letter beside the count or the noun, and refused inside a count; every
  content-check detail prints each default-ignorable code point by its code point (#390). The
  review skill spells a change row's joiners as `\x{HHHH}`, gives its note forms, and finds a chart
  row's pins by a search it describes, not by a list of tests (#391). Each of #390 and #391 took an
  unanchored design check first, and both blind designers of each reached the same design. The
  review skill's older gaps, three R7 neighbours (the profiles' joins class, a character reference
  in a module body, `pageSpaces`' copy of the page's white-space class), brand's three optional
  wording points, the eight gaps of #391's rehearsal and a search of the other e2e specs for
  #392's double match move to #393, which comes before #271. #393 closed them. On 2026-11-18, #393
  merged three changes. Four more e2e specs answer the coin history from fixtures as well as the
  prices, so none of them reaches CoinGecko (#396). The content joins read the gap R7 reads,
  default-ignorable code points included, and `pageSpaces` reads the page's white-space class from
  the one place that defines it (#398). The review skill and `docs/CONTENT-OPS.md` close the skill's
  older wording gaps, and a change row spells as `\x{HHHH}` every character a check's detail names
  by its code point (#399). The review skill's remaining wording gaps move to #152, for the owner's
  first real run. A hidden code point at a join's edge or inside a part, and character references
  in a module body, move to #397. The Today-only e2e specs move to #395. All three come after M2.
  With #340, #343, #349, #355, #358, #361, #368, #370, #377, #381, #387, #388 and #393, pt-PT
  takes 22 build sessions more than #269 planned before German starts. A render-and-axe-only story run,
  opened by the stage audit, shipped on 2026-12-04 (#752): pt-PT and German at both widths in the
  light theme, plays skipped; the plays in those languages come after M2 (#753). On 2026-11-18, #271 ran D11's
  unanchored design check and merged six changes: the site's messages in pt-PT without routes
  (#401), the remaining `lang` marks (#402), the language picker listed on protected previews and
  hidden in production (#403), the country step that preselects only agreeing signals (#404), the
  UI language derived from the device among the offered languages (#405) and the pt-PT convention
  for a control named inside a sentence (#406); the re-rendered baselines follow in #407. pt-PT now
  waits for the owner's native read (`docs/CONTENT-STYLE.md` §8). German started on 2026-11-23,
  still hidden: its own message files and loaders (#413, ADR-0045 Deviations of 2026-11-19) and its
  first strings (Today, the shell, the errors and one Plan key, #419). The German voice and the
  directive rule, designed in #20's comments 7095208321 and 7096014700, were merged on 2026-11-24
  (#449; `docs/CONTENT-STYLE.md` §2 and §10). The German rows of the ban list and the German
  template overlays followed (#455), then a translated module's body read with English's module
  reads too (#456, ADR-0048 Deviations), and each language's country forms with Learn's two
  sentences that name a country (#457, ADR-0045 Deviations of 2026-11-24). German Portfolio and Log
  followed the same day (#460), with the other screens' sentences on the country forms (#463,
  ADR-0045 Deviations of 2026-11-24) and the German registration-claim patterns of the ban list
  (#462; `docs/CONTENT-STYLE.md` §2 and §10), their third round on 2026-11-24 (#467). German's
  country forms and the prose check (D3's PR 3, #473) followed, with the German Log's two change
  lines (#472). German Onboarding and Learn (#476, as designed on #464), the risk disclosure left
  in English and marked `lang="en"` (`docs/LEGAL.md` §4), the German Plan (#477) and German
  Settings' screen (#478) followed on 2026-11-24, then the same day the tax-year file's German
  header (#483), the German exchange import (#484, which made German whole and emptied
  `GERMAN_PARTIAL`), German Today's rule-change notice with the country forms (#482) and de in the
  preview's language picker (#485, production unchanged). The ten German profile overlays followed
  on 2026-11-25 (#490, #493, #491 and #492; ADR-0057 Corrections of 2026-11-25), each whole by a
  test, with the German prose joins (`docs/CONTENT-STYLE.md` §10). The six German Learn module
  overlays followed on 2026-11-25: Start here and Noise with the German count nouns (#497), the
  closed German chart shapes (#498, after the shapes moved to
  `packages/content/src/module-shapes.ts`, #496), When the market drops, Cycles and Taxes where you
  live (#499) and Risk honestly (#500). The German site's messages followed on 2026-11-25 without
  routes, as pt-PT's (#401): every site message but the four legal pages' own objects, which stay
  English and marked `lang="en"`, and the site languages typed as the UI languages (#507, ADR-0045
  Deviations of 2026-11-25). The same day pt-PT's modules came to read as many counts as English's
  (#506). Still to come: the native read (`docs/CONTENT-STYLE.md` §8 item 9), then German in
  production's picker. CSV import, free (ADR-0039), for the
  main exchanges of Portugal and Germany, chosen from research and recorded in ADR-0056 (Kraken, then Trade
  Republic; Kraken's ledger reader built on 2026-11-13 (#168) and the core's import plan against the
  Log the same day (#178, `docs/DOMAIN.md` §3.13, "Meeting the Log"), then its write (#183) and the
  Settings step that previews and imports the ledger (#184, #185); Trade Republic's reader (#191) and
  the same step for its transaction export, recognised by its header, shipped on 2026-11-14; a month's
  one-tap estimates replaced only when its imported buys reach half the largest of them, 2026-11-23), and a receipt at no cost in an
  export (a welcome bonus, an airdrop) recorded as coins held (`held`) with the amount 0, the one kind
  that allows it (decided 2026-11-05, the kind 2026-11-06: the invested total adds nothing, the
  average cost and the P/L count the units, the tax-year export carries the lot at cost 0, and the
  entries' version is 3, which the newer-version screen of 2026-10-30 covers; a gift is not such a
  receipt, since Germany, Italy and the United States carry the giver's cost, so it goes in as coins
  held with its cost unknown); a sale the starting amount's or a Coins added entry's guard reaches,
  left out and named when its cover, which counts other imports' entries too, holds less of its coin
  (2026-11-23, `docs/DOMAIN.md` §3.13, step 4);
  the Learn modules, the country pages and the holding-date page public and indexable
  (`docs/GROWTH.md` §4.1): the Learn index and every module, Taxes with every country's row,
  the country list, one page per country and the holding-date page's static half prerendered under
  `/en/` on 2026-11-15 and kept out of search until the launch (ADR-0045 Deviations of
  2026-11-15); the holding-date page's tool half, a script island that reads the purchase date and
  the country from the URL's fragment, live on 2026-11-15 with a link from each dated country page
  (`docs/research/holding-date-tool.md`).
- Launch readiness: `docs/RELEASE.md` checklist complete for what M2 ships; Vercel Pro in place
  because the free tier forbids commercial use (ADR-0005); the UK explanatory page live (ADR-0029;
  proven by the owner's check from a UK vantage point in `docs/RELEASE.md`); the legal pages' full
  text (Risk disclosure and Cookie-free statement at launch quality, with the Risk page's dated
  drawdowns; Terms, Privacy and Contact/Impressum drafted, Contact/Impressum waiting on the owner's
  identity), live before the public launch per `docs/RELEASE.md`; the Risk disclosure built at
  launch quality, with the dated falls, on 2026-11-15 (#250).
- **The name is Proof of Calm** (ADR-0040). Before anything public ships: the TMview search in
  classes 9, 36, 41 and 42 and, if it is clean, the EUTM filed in classes 9, 41 and 42
  (`docs/LEGAL.md` §1).
  The WebAuthn Relying Party ID is proofofcalm.com; the sending domain is mail.proofofcalm.com.
- Carried from M1, before the build that needs each: the screen for rows from a newer version, built
  on 2026-10-30 (#291); it ships in a release before any build writes plans above v3, entries above v2
  or encVersion above 0 (`docs/RELEASE.md`). Deferred, not cut:
  holding-rule overrides in the early-window check (`lastBuyEligible`, `earlyOpen`, `planIssues`, the
  prototype import) with `saleWarning`'s per-lot effect, built when the first profile holds
  `holdingRuleOverrides`; none does in M2 (DE's change is a proposal, `docs/JURISDICTIONS.md` §7.7),
  and until then `pnpm validate:content` refuses a profile that holds one.
- Three items no build can reach yet, each built when it becomes reachable (the first cards under
  review on 2 Jan 2028, or the first profile whose holding rule changes: a plan stores the holding
  rule beside the rule version, and Portugal's version 2 changed rates only), added on 2026-11-25:
  `Tax-free from` on the Log's and Plan's rows while the card is under review (`docs/JURISDICTIONS.md`
  §1 speaks of the card); the dates computed under a rule the card shows as not reviewed, decided as
  one set (`Tax-free from`, `Last buy tax-free`, `Sellable now`, the sale's holding warning, the
  early-window notice, Change country's `Last buy tax-free from … now`), with sources beside them for
  `docs/LEGAL.md` §6 Q13's source half; and a plan left on an earlier rule after a rule-version bump
  showing that it still uses the earlier rule.
- The disclosure's acknowledgement is asked again when the recorded wording version is below the
  current one (`docs/DOMAIN.md` §2.1 owns when, an import's case among it), built on 2026-11-02
  (#308); its tests pass a raised version, and no build reaches the screen until the text gets a
  new version.
- The manifest's screenshots per form factor and the OG image 1200 × 630 (`docs/DESIGN.md` §9),
  deferred from M1 by its stage audit on 2026-10-27; the OG image shipped on 2026-11-15 (#232), the
  screenshots moved to #21 after counsel's ruling of 2026-11-15 (`docs/GROWTH.md` §2.1); the
  manifest names the coin-free set of ADR-0009's Reading of 2026-11-23 (#545), and its five images,
  rendered by snapshots.yml in the pinned container and read by counsel and brand, shipped on
  2026-11-26 (#559).
- With counsel, decide whether an installed worker must stop serving the precached shell to a person
  now in the UK (the precached shell never meets the 451 route, and ADR-0029 accepts VPN leakage
  only), and record the decision in ADR-0029's Readings (found by the stage audit's security lens on
  2026-10-27); decided on 2026-11-05 (ADR-0029 Readings of 2026-11-05): the worker keeps serving the
  shell, nothing is deleted on a geolocation signal, and the API stays outside the block.

**Proven by**

- Playwright: each module opens from Learn, and from its "Why?" link where `docs/EDUCATION.md`'s
  table places one (every module but Noise), on all projects; Red day banner and page with a
  fixture price history that triggers each threshold; simulator with fixture data;
  tax-year export produces the expected CSV for fixtures in PT (calendar year), GB (6 April), FR (the
  cessions) and NL (the snapshot);
  country library pages; UK path per ADR-0029.
- Content tests: every jurisdiction file validates; every module has the required front matter;
  banned words lint on content and UI strings.
- Core: threshold boundary tests; episode tests; simulator maths (property: buying the same amount
  every month into a constant price gives the exact multiple 1.0, minus fees).

**Not in M2**: accounts and sync, email reminders, store apps, languages beyond English, Portuguese and
German, CSV import for the other exchanges, payments. Cut from M2 at its start (2026-10-30), each to
the milestone its reason names: Supabase Pro to M3, since nothing in M2 reads Supabase; error
monitoring to M3, since ADR-0027 picks the Vite host's SDK there and `docs/RELEASE.md` needs it before
the public launch, which comes after M2; backups and the restore drill to M3, since there is no server
data before it; the email domain's authentication to M3, where the provider is picked (ADR-0026,
`docs/OWNER-SETUP.md` §6); CoinGecko Basic to M5, since ADR-0036 needs it before Plus launches; and,
dropped, a mailing list to choose the CSV exchanges, which would need a third-party account and
something public. Deferred beyond M2 on 2026-12-01 (#579, D17; neither is in M2's Done-when, and the
stage audit #22 confirms): the fall from the cycle high on the Red day page, and the simulator's
inputs held in the URL (`docs/GROWTH.md` §4.1). Decided against on 2026-11-05, not deferred, for
coins held before the plan: an onboarding step, a screen for everyone (a sentence in the starting
amount's hint names the way in instead); a date range, because one date keeps the form and every reader simple, and the latest
day it might have been is the cautious choice for the holding rules, so a tax-free date never comes
early (the value chart and the Dutch 1 January value then count the units from that day, which can
leave a 1 January out); a stored mark
for an estimated cost, since the app fills no cost for an earlier day and ADR-0003 labels the
one-tap's estimate (the Log's label on its units built on 2026-11-07, `docs/DOMAIN.md` §2.2); a cost filled from the close of the
latest day the coins might have been bought, which is the price on a bound, not the price paid
(BTC fell 78 % in the year to 21 Nov 2022, `packages/content/cycles/drawdowns.json`), and which
the history's last 364 closes do not reach for coins held longer. The first version of this
decision cut an unknown cost for three reasons that the check on #350 found wrong: the close is a
few percent off only on the real purchase day, the previous build's import refuses an amount of 0
as well, and every entry the Log records has the source `manual` (what an edit does to an
entry's source: `docs/DOMAIN.md` §2.2), so no export tells an estimated cost by its source.

---

## M3 — Accounts, sync, reminders, store apps

Frozen on 2026-12-07 by ADR-0060: M3, M4 and M5 as written below wait for the re-plan that follows
the direction review, and M3 does not start from this text.

M2's carry-overs, which M3's planner reads first: #755 (from M2's stage audit).

**Done when**

- At its start: Supabase Pro (eu-central-1) in place, because the free tier pauses after a week idle
  (ADR-0005); the email provider picked (ADR-0026) and the sending domain authenticated.
- Sign-in with email (one-time code or magic link per ADR-0035) and passkeys; no password, no profile.
  The account stores one thing: the plan and its log. The onboarding step reads "Where should we send
  the monthly reminder?".
- Sync per ADR-0021: offline-first, last-writer-wins per entity with tombstones, convergence proven by
  property tests; the local-only user upgrades without losing data; sign-out keeps a local copy by
  choice; account deletion removes server data within the stated period and sends a final export.
  The merge keeps `MAX_ENTRIES` (`docs/DOMAIN.md` §9). A purged tombstone ends a one-tap estimate's
  reach in an exchange import, so the purge's design checks that reach (`docs/DOMAIN.md` §3.13, steps 5
  and 6). Sync brings other devices' pauses, so Plan offers
  ending an open-ended pause still to come (`resumePlan` already handles it), and other devices' ends
  while this window has the focus, so the focus is read before such a change is committed and handed on
  when it unmounts the control that held it (Pause from today, Resume, End buying). In M1 only another
  browser tab ends buying, which writes while this window is blurred; the focus then falls to `body`,
  and nothing is lost or misstated.
- The per-row write identity in the plan and entry row envelopes (ADR-0021), which M3's push maps; it
  closes M1's known undo residue (#130): a replace in another tab in the same millisecond as a delete
  writes equal stamps, and the delete's Undo restores.
- RLS policies with automated tests (no cross-user read or write possible); rate limits on API and
  auth routes; error monitoring with PII scrubbing on the Vite host's SDK (ADR-0027); backups with a
  tested restore.
- Reminder emails on the buy day in the user's timezone, idempotent, with one-click unsubscribe; the
  email opens Today with the one-tap button.
- Schema ready for client-side encryption (opaque payload column, key id, plaintext metadata limited
  to what reminders need), per ADR-0030.
- Capacitor wrappers for iOS and Android from the same code: push notifications for the buy day,
  local notifications fallback, deep links from email into the app, store listings with the honest
  description; external links (Hold & sell's "Sources", About's legal links and its Risk link) open the
  system browser, and the mobile export links the Risk page; the native Platform adapter answers
  `installed()` with true; the web build unchanged.
- The store apps may ship first as local-only wrappers with local notifications, before accounts and
  sync (ADR-0041). Features that belong to Plus are labelled "part of Plus, free until Plus launches"
  from their first day (`docs/GROWTH.md` §3.3).

**Proven by**

- Playwright: sign-in both methods (test inbox), upgrade from local to account, two-device sync
  scenario (two browser contexts), conflict scenario, sign-out and deletion flows, reminder email
  rendering snapshot, unsubscribe.
- pgTAP or integration tests for every RLS policy, including the negative cases.
- Property tests for sync convergence (random operation interleavings on two replicas converge).
- A restore drill executed and logged in `docs/SECURITY.md`.
- Device tests on at least one physical iPhone and one Android phone for install, push and deep link.

---

## M4 — CSV import

Exports from the exchanges not covered in M2 (Bitpanda's reader next, then Coinbase, Bitvavo and a
history-only Binance reader as candidates; this list owns the order, as ADR-0056's Corrections of
2026-11-23 say) mapped to entries with a preview, de-duplication by exchange id, fee handling, and
synthetic fixtures (ADR-0056). Conversions between coins join the import here, and so
do rewards (staking and earn), coin deposits as entries and coin withdrawals as moves (ADR-0056,
Corrections, 2026-11-13). Proven
by unit tests per parser and a Playwright flow per exchange.

Two import choices wait here too (ADR-0056, Corrections, 2026-11-14): choosing, per purchase, whether
one dated on or before the first buy day plus 15 days is the starting amount, where the import now
leaves them out and names them, and brings back the sales it covers; and a lone cancellation whose trade the file no longer holds, matched
by its figures, where the import now names only a trade the file pairs with its cancellation.
Two cases of #200's design check (2026-11-14) wait for them or for the month rule: Ana*, who
imports first, stays at Invested €1,050 against €950 (€100 counted twice) with no line, because the import stored a
purchase as the next month's monthly buy; and after an
import, Today's "Record it or skip the month" can still lead to a purchase counted twice, since no
preview line about a month still late can be true before then (`docs/DOMAIN.md` §3.13).

Two more import lines wait here (`docs/DOMAIN.md` §3.13 step 2 states both costs): a named line for an
export that cuts inside a purchase date within 3 days of a starting amount, on either side the step
states (a purchase counted twice, 1,700 against 1,400, or a purchase left out, 400 less: 3,100 against
3,500); and the per-purchase choice of the starting amount extended past the first buy day plus 15 days,
where the import now stores a late starting purchase as a monthly buy with no line (2,400 against 1,400).

Free in the core (ADR-0039). After the preview, an import replaces the matching one-tap estimates
by the rules `docs/DOMAIN.md` §3.13 owns (ADR-0056), as the Kraken and Trade Republic imports do. A month whose imported
buys come to less than half of its largest estimate keeps its estimates (step 5's half gate); the per-month answer, cutting
that estimate to what was bought from the preview, waits here.

---

## M5 — Plus tier and payments

Merchant of record per ADR-0038 and `docs/LEGAL.md` (company, VAT, refund and withdrawal handling in
place first); entitlements for sync, reminders, multiple plans and reports (CSV import stays in the
free core, ADR-0039); tips stay out of Plus's launch (ADR-0038); no affiliate links. Before Plus
launches, live prices move from the CoinGecko Demo plan to Basic ($35/month, ADR-0036). Proven by
end-to-end tests against the provider's sandbox and a manual checklist.

---

## Parallel tracks (continuous)

- Content review cadence: quarterly for the jurisdictions and the modules' facts, with a second pass
  on the jurisdictions on 15 January; a module that cites a fact last reviewed more than twelve
  months ago fails the content test (`docs/CONTENT-OPS.md` §2, §7).
- Dependency updates weekly with the full gate.
- Accessibility audit before launch and yearly (manual screen-reader pass on iOS VoiceOver and Android
  TalkBack, in addition to automated checks).
- Growth: public pages before launch, launch moments and the rules for marketing (`docs/GROWTH.md`);
  every piece of marketing passes the copy review in `docs/CONTENT-STYLE.md` §8.
- The figures validator's remaining rules, after M2's stage audit (decided 2026-11-17, #349): the
  module facts rule (`figure-fact`; not CONTENT-STYLE §4's R7, the count join), whose closed list of date and money shapes starts from designer A's with
  designer B's refusals (the judge's comment on #349); the template pins' removal, with D13's
  mutation table; `number-group`'s open shapes; a module's joins and blocks checked like a profile's.
