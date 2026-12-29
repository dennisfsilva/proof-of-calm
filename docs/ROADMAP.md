# Proof of Calm roadmap

Milestones, each with what "done" means and the tests that prove it. Nothing ships with a known defect
(`docs/RELEASE.md`). M0 to M2 stand as written. From M3 on the plan was rewritten on 2026-12-07 under
ADR-0060, ADR-0061 and ADR-0062, after a direction review found that nobody outside the owner's machine had
used the product: a stateless public page first, a gate read on strangers' use, then the app reworked once
around the record. M3 was built from that plan and stands as written. M4 and M5 were written again on
2026-12-27 (ADR-0065 to ADR-0072): the public site opens by 2027-02-28, the free app by 2027-04-01.

The build session works milestone by milestone, in order, keeping every gate green and the documents
current. The rule for adding anything (ADR-0070 item 9) and the stop at twice a topic's sessions
(ADR-0061) are in `docs/BUILD-PROMPT.md`; until 2026-12-07 the rule read: it removes a tap from the
monthly loop, prevents a costly mistake (tax, data loss, a missed month), or answers "where am I"
faster.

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
  stays (the owner created it on 2026-12-10, `docs/SECURITY.md` §8). On 2026-12-04 session 20y built the re-entry check (#735, `tools/data/README.md`, The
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

## From M4 on: the order, the weeks and what code cannot speed up

Written again on 2026-12-27 under ADR-0065 to ADR-0072, after the owner approved a new direction and every screen
(#932). M3 stands as written. The plan that stood here before, with the old M4 and M5, is in this file's history at
commit 8c4980678, and nothing in it is a requirement any more.

**The order** (ADR-0070 item 2): the look, the public site, the app, one sale, the read. The order and the dates are the
commitment. The weeks say what has to be done by when, not how fast a session works: M2 ran 151 sessions in five weeks,
and the owner's steps take longer than that.

| Week of | Sessions of M4 | The owner's desk | By its end |
|---|---|---|---|
| 28 Dec 2026 | 3 | Read this plan. Choose an address that is not a home, and a mailbox | The site's missing pages are drawn |
| 4 Jan 2027 | 3, 4 | The content reviews due on 1 and 15 January; merge the rule's words; send Kraken and Bitstamp the question about the sample | The rule's words are right; the shades and the type stand |
| 11 Jan | 4, 5 | The first sitting, planned for these weeks, was held on 29 December 2026 (#949) | The mark and the controls |
| 18 Jan | 5, 6 | Join the forum and the subreddit | The strip and the chart |
| 25 Jan | 6, 7 | The points to weigh (`docs/LEGAL.md` §9); the figures of the June read, which nobody can change once a public page is open | The app's missing states are drawn; the site's frame |
| 1 Feb | 7, 8 | Vercel Pro, the WAF rule, the deploy hook; the identity for the legal texts | The legal pages |
| 8 Feb | 8, 9 | Read the Portuguese of the tools; merge the guide | The tools, whole in both languages |
| 15 Feb | 9, 10 | **The second sitting, by 21 February**: the app's missing states. The search consoles | The landing page |
| 22 Feb | 10, 11, 12 | Merge the landing page as the home page and the site's pictures, then the opening | **28 February, a Sunday: the public site is open** |
| 1 Mar | 12, 13 | Ask two or three creators | The first visit, Home |
| 8 Mar | 13, 14 | Move the repository to an organization, if that is still wanted | The forms, Transactions, Holdings |
| 15 Mar | 15, 16 | Read the Portuguese of the app | Everything but the switch |
| 22 Mar | 17, 18 | First, own record in `/app` beside the planner's: the switch waits for it. Then own phone; merge the app's pictures | The switch, the audit |
| 29 Mar | 18 | Merge the opening | **1 April, a Thursday: the free app is open** |
| Apr to Jun | M5 | The launch on Hacker News; the legal form, a merchant's yes and the price-data answer before a sale | **30 June, a Wednesday: the read** |

**What holds in every session of M4:**

1. **The reference decides** look, order and words (`docs/design-reference/README.md`). What it does not draw is drawn
   there first, read by one fresh reader who is asked only whether a person would want it (ADR-0070 item 8), and shown
   to the owner in one of the two sittings. If three days pass without an answer, the session builds it as drawn and
   says so on the tracker; it opens only with the owner's yes.
2. **English and Portuguese arrive together**, in the same pull request, the Portuguese written and not translated. Both
   content roles read them.
3. **No new code imports the planner's**, and nothing is added to the planner (ADR-0071).
4. **No screen does arithmetic.** Every figure and every date comes from `packages/core`.
5. **Pictures are committed twice**, the site's in session 10 and the app's in session 18. Until then a pull request
   shows its screens, and the evaluator compares them with the reference.
6. **A pull request that only deletes** may pass the line limit of `CLAUDE.md`; it says what it deletes and why nothing
   needs it.

---

## M3 — The front door: a stateless public page

> 2026-12-27: done, and history. The page this milestone built stays online until the public site of
> `docs/UX.md` §3 takes its place (ADR-0070 item 3). Its rules of the copy (item 1 below) were replaced by
> ADR-0066 and ADR-0069.

Planned on 2026-12-07 (ADR-0060 items 2 to 4, ADR-0061). One public page, in English and Portuguese,
where a person types purchases or reads a Kraken or Trade Republic file and sees the record and its
long view, worked out on the device, and keeps it as a record file; six counted doors and a price page
that count interest with no identifier; and the copy and legal rules the page is written under. No
schema change, no new navigation in the app, no new exchange reader, and no change to the app's own
strings, which change once, in M4.

Estimate: 12 sessions on existing code, by the session lines below; the four weeks and their fixes
left M3 for gate 1 after M4's launch (ADR-0064). The notes and ADR-0060 said 8 to 11: the legal reads that ADR-0062 puts in place of a lawyer
add one, and the page's three parts and the stage audit are counted as sessions here. M3 stops and
reports at 20 sessions, and a topic that reaches twice its line's number stops and reports
(ADR-0061). M2's carry-overs (#755) concern the app's screens and wait for M4's planner, except two:
the site footer's plain ` · ` join (`apps/web/src/site/layout.tsx`), which the page's foot takes in
session 5c, and the advisories `osv-scanner.toml` ignores, each with its expiry there, which session 9, the stage audit,
read again (#869).

**Done when**

1. The rules of the copy say what ADR-0060 items 6 and 7 decide, before any page copy merges:
   `docs/LEGAL.md` §3 to §5, `docs/CONTENT-STYLE.md` §1, §2 and §8,
   `packages/content/style/banned.json`, and the briefs `.claude/agents/counsel.md` and
   `.claude/agents/brand.md`. The voice is plain, exact and dry: never praise, never hedge twice,
   never tell anyone to buy, hold or sell. The legal weight is one line at the door, a plain Risk
   page, and one "computed from your dates under this rule, reviewed on this date" line where a date or
   a document is produced, with no acknowledgement. Kept: no questionnaire that selects anything, no
   ranking, no claim of regulatory status. The same branch settles what the page meets in
   `docs/LEGAL.md` §3, §4 and §6: Q4's carve-out for venue names widened to the page's file reader
   (Kraken, Trade Republic) and to the doors that name a venue (Bitpanda, and the "my exchange is"
   list: alphabetical, unlinked, with no logo, status word or reason); the projection door as a
   counted interest that shows no projection (§3.6) until its own record; and which of §4's lines
   the page shows at its decision points (the first view of past values on the chart, the record
   file), or that the door line replaces them. CONTENT-STYLE §8 names the owner as the reader of the
   Portuguese.
2. The legal reads are answered under ADR-0062 in `docs/research/legal-reads-2026-12.md`:
   what a free tool that keeps a record on the device and in a file owes for lost data under Directive
   (EU) 2024/2853 and Portugal's law; whether a counted price offer for a product not yet built is
   lawful under Directive 2005/29/EC and Portugal's Decreto-Lei 57/2008; whether the page's
   holding-date lines for Portugal are information and touch no reserved act, the lawyers' acts
   included; what the opt-in ping needs under the ePrivacy Directive's Article 5(3) and Portugal's
   Lei 41/2004; whether a public page may name venues outside the app's import (`docs/LEGAL.md` §6
   Q4's carve-out, read here instead of before charging, since the page names them before the first
   share); whether the tax-figures door and its page stay clear of saying that Proof of Calm computes
   a tax result (§6 Q14); and whether the price offer must show its price with VAT. Each question the
   texts leave open is in `docs/LEGAL.md` §9 with the cautious default the page follows.
3. The spike's record, `docs/research/keep-spike.md`, says whether a record file the
   page writes, in today's backup format with a plan that has ended, restores sanely in today's app
   (each screen read; `extra`, `sell` and `held` entries; estimated lines marked; more than 20 coins;
   non-euro rows), the page's measured script size with the readers loaded on "Read a file", and, on
   the owner's iPhone, where the download lands and whether the installed app can pick the file. It
   decides whether Keep ends at the file or also opens the app.
4. The measurement record decides what the server counts with no identifier and no script (loads of
   each door page and of the price page, requests for a coin's price file, loads of the route that
   receives a kept record), how each of gate 1's counts is read and by what report, and the
   opt-in anonymous monthly ping the owner said yes to on 2026-12-07, which M4 builds. It supersedes
   ADR-0028 in part; the cookie-free statement and the Privacy text change in the session that ships
   the counts.
5. A stranger on a phone opens the page, types one purchase (the coin by one search field, what was
   paid, the date) and sees a dated line: the units worked out from that day's reference close and
   marked as an estimate, the time held and, for Portugal, the day the purchase leaves its holding
   period with its one meaning sentence and a row of country choices; above the lines, the put-in step
   chart with a worth line and the gap in words. No coin is ever suggested, and the first purchase is
   confirmed as written down ("Written down: 1 purchase"), never as an achievement. A German visitor
   sees time held and no dates, and so does another country until its meaning sentence is reviewed.
6. Nothing leaves the device but the request for a coin's price file, and nothing is stored but the
   tab's own copy in sessionStorage: a reloaded tab keeps the record, a closed one loses it, and every
   outside link opens a new tab.
7. A Kraken ledger and a Trade Republic export (the synthetic fixtures of ADR-0056) each produce the
   record on the device with its left-out list; a Trade Republic file's buys of other assets are
   counted on the device, never sent, and offered as a counted door.
8. Keep this record: the record file first, which the app restores with the same purchases, units,
   dates and places; then the install steps; then what the spike decided. The bar says what the page
   did, never what it cannot know.
9. The trust block (who built it, how it earns, the source code, exactly what leaves the device, the
   file that outlives the app) and the one door line are on the page; nothing on it praises,
   instructs or repeats a legal line.
10. The page reads in English and in Portuguese; a visitor from the UK gets the 451 page (ADR-0029).
11. Six counted doors and the price page, each a plain link to a page at a fixed address that says it
    is not built yet and that visits to it are counted. The doors (ADR-0060's Reading of 2026-12-10): a
    Bitcoin address, read on this device; my Bitpanda purchases, read on this device; other assets in
    my file, not only crypto, which names no venue; another exchange's file, read on this device ("my
    exchange is", which names no venue and has no list, `docs/LEGAL.md` §9); the year's figures I
    logged, listed for my tax return; where this goes if I keep going, on my own assumptions. Opening
    one adds one to that page's count for the day, with no identifier, no cookie and no script, and no
    door asks for an email, an address or a key. The price page's offer alternates by week between the
    three offers of ADR-0060 item 4, each at one final price; its page says that the paid app is not built
    yet, so there is nothing to buy, and that visits to the price page are counted.
12. The home page `/` is the tool with its headline; every page stays `noindex`, and the page is
    shared with nobody until M4's launch, which meets `docs/RELEASE.md`'s launch list (ADR-0064).
13. The page meets its own script budget, set by `docs/ENGINEERING.md` §4's rule from a measured
    build, the public pages' Lighthouse thresholds, zero CSP violations, no horizontal scroll at 360 px, and axe in both
    languages, light and dark.

**Proven by**

- 1: `pnpm lint:docs` and `pnpm validate:content` green on the rewritten rules; counsel and brand
  read the rewritten documents and briefs; the session's diff changes no message file.
- 2: ADR-0062's verification table in the session issue and the PR's Proof section, every quoted
  source fetched again by a second agent.
- 3: the spike's research file merged, its iPhone row the owner's report in a few words.
- 4: the record merged and indexed in `docs/ADR/README.md`; counsel reads its wording of the ping and
  the counts.
- 5 to 8: Playwright specs of the page on the seven projects (layout, axe, no horizontal scroll, touch
  targets) and on desktop and iphone for the flows: one purchase typed; a reload keeps the record and
  a new tab does not; the first purchase's "Written down: 1 purchase" line; a request log in which no
  request carries an amount, a date or a file row; a
  Kraken and a Trade Republic fixture each giving the expected lines and left-out list; the record
  file saved from the page and imported by the app with the same purchases. A forward read test in
  `packages/core` holds the record file to the backup schema, the page's pure half has unit tests, and
  `apps/web/scripts/bundle-islands.test.ts` holds that the island carries no `react`.
- 9: counsel's and brand's reads on every copy branch, the perimeter clear; the banned-words lint.
- 10: the page's specs in `en` and `pt-PT`, a `de` browser's case, and
  `apps/web/e2e/uk-block.spec.ts` covering the page's addresses, the six door pages and the price page.
- 11: request tests of each door and of the price page: the count rises by one, and the response sets
  no cookie and carries no script; the store's test of one count per UTC day with capped fields.
- 12: the landing's spec, and `apps/web/lib/vercel-config.test.ts` still pinning `noindex`.
- 13: `pnpm --filter @proofofcalm/web lighthouse` with the page's URL at the public pages'
  thresholds in `apps/web/lighthouserc.json` and its own script budget; `apps/web/e2e/csp.spec.ts`.

**Not in M3**: holdings without a plan in the app; the goal; the plan mode and its monthly backfill;
editing a line beyond its units; typed sales and moves; an unknown cost; the generic CSV; any
connection; the German page; payments; indexing; the app's own copy and navigation; the ping's build;
a new exchange reader.

**Gates outside the code** (the owner's; the sessions proceed without them up to session 6's merge and
the first share). Since ADR-0064 (2026-12-14) the first share is M4's launch: an item below due
"before the first share" is due before that launch, not before M3's close.

- Before session 6's doors merge: the Upstash Redis database (free tier, eu-central-1) with its two
  variables in Vercel's production environment, so the counts survive a cold start (the owner's
  answer of 2026-12-07, ADR-0061 decision 2). Done by the owner on 2026-12-10 (`docs/OWNER-SETUP.md`).
- Before the first share: the legal pages (#255) merged with the owner's identity fields; the trust
  block's name and its line on how the product earns, in the owner's words; the data token (ADR-0059), done by the
  owner on 2026-12-10, so the daily job proposes the closes and a purchase from the last days finds its close; the
  owner's read of the page's Portuguese; the page's visual baselines, rendered by `snapshots.yml` and
  merged by the owner; the landing's PR, which makes the tool the home page, merged by the owner.
- Answered no by the owner on 2026-12-10: the fetch-order path, the first closes file of a page load
  counted on its own path (`docs/LEGAL.md` §9's L1 item, ADR-0063). Every closes file the page fetches
  goes through `/data/p/`, and the count reads files.
- Before the first share: the processor terms with the host, through Vercel Pro's DPA (GDPR Art.
  28(3); `docs/LEGAL.md` §9's L2 item). Upstash's terms were read on 2026-12-11: its DPA names no
  plan, so its cover of the free tier is not established, and the counts it stores carry no visitor's
  data (ADR-0061, Readings recorded on 2026-12-11; `docs/research/measurement-2026-12.md` §4).
- Done on 2026-12-14: the Privacy text's retention sentence, written on 2026-12-11 from the host's
  runtime-log period and locations, merged on the owner's word with the four legal pages in pt-PT
  (#861; `docs/LEGAL.md` §9's L2 item, ADR-0063).
- Weighed by the owner on 2026-12-11: the first share goes out with the count on, L1 open and the
  CNPD's guidance on audience measurement unread (`docs/LEGAL.md` §9's L1 item, ADR-0063).
- During the spike: the owner's iPhone.
- The first share: at M4's launch, not in M3 (ADR-0064, replacing the owner's sitting of 2026-12-11,
  "as soon as everything before it is done"); until then nothing links to the site and it stays
  unindexed. After it: gate 1's four weeks (below). The five watched sessions were dropped by the
  owner on 2026-12-11 (ADR-0061, Readings recorded on 2026-12-11).
- Hosting: Vercel Hobby until M4's launch, and Pro switched on before the launch's first share
  (ADR-0064 decision 4, which replaces the owner's decision of 2026-12-11, Pro before the first share).
  The legal pages stay written for Pro and the launch setup (ADR-0064 decision 5).

**Sessions** (name · scope · risks and tier · proof · sessions estimated)

1. The rules of the copy · Done when 1, from the direction review's evidence (§3.3, §3.8, §5) and the
   blueprint's placement table; no message file changes · legal and content (tier 2): a rewritten ban
   that fails an existing string, the content roles reading their own briefs · Proven by 1 · 1
2. The legal reads · Done when 2, under ADR-0062's method, correcting session 1's rules where a read
   finds otherwise; nothing built · legal (tier 2): a source that cannot be fetched stays not
   established, never inferred · Proven by 2 · 1
3. The spike · Done when 3: a branch that is not merged, a preview for the owner's iPhone, the record
   merged as research · docs (tier 0) for the record; the backup format read, not changed; the
   owner's phone · Proven by 3 · 1
4. The measurement record · Done when 4: the record and its design (the door pages, the price files,
   the keep route, the store, the weekly report, the ping) · privacy and web (tier 2) · Proven by 4 · 1
5a. The page: typed purchases · the island `apps/web/src/site/islands/record.ts` with its
    own budget, its pure half in `packages/app/src/features/record/site/`, the search
    field, the lines with time held and Portugal's dates and sentence, the country choices, the chart
    and the gap, sessionStorage; a dated ADR-0045 Deviations entry for a public page that reads the
    device's clock, which reverses decision 4 of `docs/research/holding-date-tool.md` · the page's
    rules (tier 2, security), the core reused and unchanged · Proven by 5 to 8, 13 · 2
5b. The page: files · Kraken's and Trade Republic's readers loaded on "Read a file", the left-out
    list, the other assets' count and its door link · untrusted input parsed in the browser, the
    readers' size · Proven by 5 to 8 · 1
5c. The page: Keep, trust and Portuguese · the record file and its read into the app, the install
    steps and what the spike decided, the Keep bar's states, the trust block, the door line, the foot,
    the Portuguese messages and the first route under `/pt/`, a German browser's case · stored data
    (the core's export, tier 2), copy (counsel, brand), routes and the UK block (web, tier 2) · Proven
    by 5 to 10 · 2
6. The counted doors and the price page · Done when 11, as the measurement record decided; the PR
   waits, labelled `needs-owner`, until the owner confirms the Upstash variables are set in
   production (ADR-0061 decision 2) · web (tier 2: a function path and the store), counsel on every
   label, Q14 on the tax-figures door · Proven by 11 · 1
7. The landing · Done when 12: `/` becomes the tool with its headline, still `noindex`, in a PR
   labelled `needs-owner`; then the check before M3's close: the evaluator on every proven-by
   item on the seven projects, light and dark, and `pnpm gate` on main; the gate issue opened · making
   the tool the home page · Proven by 12 and all items · 1
8. The four weeks · moved after M4's launch by ADR-0064: they are gate 1's weeks (below) · none in
   M3
9. Stage audit · the stage audit, without gate 1's read (ADR-0064); the OSV ignores read again
   before 2027-01-31; its README line names M4's start on the owner's `/crew:next-checkpoint start
   M4` · all · all items · 1

---

## Gate 1 — four weeks of the page with strangers

> 2026-12-27: history (ADR-0070). Its numbers stand here only because the weekly report is tested against them; M4's
> session 8 changes the report and takes this section out.

Placed here until 2026-12-14; since ADR-0064 it is read four weeks after M4's launch, whose first
share starts the weeks, not in M3's stage audit. The owner writes the first share's date in the gate
issue (#852), which session 7 opened labelled `needs-owner` and which stays open for this read.
The thresholds are judgement, not evidence (ADR-0060 item 3), each counted as the measurement record
says:

- at least 150 records made by strangers;
- at least one in five of them reaching Keep;
- at least 25 opens of the price page.

The gate reads these counts alone since the owner dropped the watched sessions on 2026-12-11; the
history of ADR-0060 item 3's other threshold is in ADR-0061, Readings recorded on 2026-12-11.

During the four weeks: sharing by hand for about 20 hours; a fix session for each defect a person
meets, failing test first; the counts read each week (the weekly report, `tools/counts/report.ts`;
its command: `CLAUDE.md`) into the gate issue. These were M3's session 8 (#774).

All three met: the gate's closing PR says so, and the owner runs M5's re-plan. A first miss: one
session changes the headline once (the record against the long view), the app runs four more weeks,
and the gate is read again. A second miss: the site stays online, the sessions stop, and the owner
decides in writing what follows. Either way the six doors and the price page's three offers are
ranked in the closing PR; that ranking, with the ping's month-two return once it exists, chooses what
M5 holds.

**Proven by**: the gate issue holds each week's counts' report, the first share's date and the
decision.

---

## M4 — The look, the public site and the free app

Started on 2026-12-14. Sessions 1 to 2c ran under the plan of 2026-12-07: they read the name on the registers (ADR-0040,
`docs/LEGAL.md` §9) and built a prototype, which the owner refused on 2026-12-24. Written again on 2026-12-27 (#932).

A stranger in Portugal finds a page that answers their question, sees what the product is without giving anything, and
can keep their own record from 1 April. It is built from the approved screens (`docs/design-reference/`), beside the
planner and not out of it (ADR-0071), on a record that may have no plan (ADR-0072).

Estimate: 62 sessions, besides the five already run. A topic that reaches twice its number stops and reports (ADR-0061).

**Done when**

*The look*

1. The approved look stands in `packages/ui`: the shades, the type, the spacing, the mark, buttons, rows, fields and
   folds, by day and by night, each in Storybook. The planner still looks as it did.
2. The strip, the band of one purchase, the chart with its table, and the calendar of the first weeks are drawn from
   pure functions that the app and the site share. Each can be read without colour, with a finger, a pointer or the
   keyboard, and stands on the page before any script has run.
3. The core knows what those pictures show: ages, full years, a rule's day, what is still held and what was paid for it,
   and value beside invested day by day, only from published closes (ADR-0072).

*The public site*

4. Every page of `docs/UX.md` §3 stands in Portuguese and in English, in the words the owner saw. None says anything
   that is not true that day. Until the app opens, the landing page's button leads to the sample record on that page
   (ADR-0073).
5. What is said about a country's rule is what the law says, with its source and the day it was read: Portugal's in the
   words of `docs/LEGAL.md` §4, Germany's mark for purchases from 2027, and every profile whose review falls due before
   1 April.
6. Search engines see the pages on the list the owner merged, in both languages, and nothing else. M3's page with its
   doors and prices, and the old Learn, country and holding-date pages, are gone.
7. What is counted is what ADR-0070 item 7 names. The privacy notice names every count, and the weekly report prints
   them with the month's average.
8. On the first public day, everything `docs/RELEASE.md` asks of a public page is done, the owner's steps included.

*The app*

9. A record needs no plan. Whatever an earlier version wrote opens whole: rows, backups of versions 2 to 6, and the
   record files of M3's page.
10. Every screen, flow and state of `docs/UX.md` §4 to §9, §11 and §12 works in both languages, on a phone and on a
    computer, as drawn.
11. Nothing is lost and nothing is invented. Every act can be undone, an import adds nothing twice, an estimate says it
    is one, a day without a close is said and never filled, and the sample touches nothing of a person's own.
12. There is one app, at `/app`. The planner's addresses lead to it, an installed planner opens it with its record, and
    the planner's code, words and pictures are gone.
13. It holds for everybody: 320 px wide, text at 200 %, by keyboard, by screen reader, without motion, offline, with
    10,000 entries, and within the budgets of `docs/ENGINEERING.md` §4.
14. The free app is open by 1 April 2027, after an audit that left nothing known to be broken.

**Proven by**

- 1: `pnpm storybook:test` at 360 and 1280 px, by day and by night, with axe; a contrast test over every pair of tokens
  that meet on a screen; the planner's 364 committed pictures, unchanged in CI on the pull request that brings the
  tokens; a test that finds no module of one app among the scripts the other's document loads.
- 2: unit tests on records worked by hand (none, one, nine, sixty and over 400 purchases, a sale, a transfer with a
  fee); story plays by touch, pointer and arrow keys; a server render that holds the words and no style attribute.
- 3: property tests: for any record the parts add up to the whole to the cent, and no figure depends on the order in
  which entries were stored; tables for 29 February, for the 365th day that comes before a full year and for 12 January
  2018, which has no close; the golden tests as ADR-0072 changes them.
- 4: Playwright on the seven projects in both languages, with scripts and without; the links test, with Contact and
  Privacy one step from every page; counsel and brand on every copy branch; the first sitting; the owner's read of the
  Portuguese.
- 5: ADR-0062's verification table for each read; the five profiles whose review falls due on 1 January (Germany, France,
  Italy, the Netherlands, the United States) read again; a test, added with them, that fails for any profile on offer
  whose next review falls before 1 April 2027 (`pnpm validate:content` by itself allows twelve months).
- 6: for each address in the one table of pages, a request test of its status, noindex header and meta, canonical, the
  other language's address both ways, and the sitemap; a 404 for each address that left; the `preview-checks` run on the
  branch that opens them; `lighthouse-vercel` on `main`.
- 7: request tests of the counting middleware (a page counts once, nothing else counts; of the app's requests for the
  closes, one answered with yesterday's close counts and one answered before it was out does not); a browser test that
  the landing page and the sample ask for no closes; the report's tests; a test that finds every count in the privacy
  notice.
- 8: the list ticked in the pull request that opens the site, which only the owner merges.
- 9: forward and rollback read tests for every version, with the build before kept frozen
  (`packages/core/test/previous-build.ts`); a new row read through the planner's own services and still in its place
  afterwards; property tests of the round trip with and without a plan; the record files M3's page wrote (`pageBackup`
  on `packages/core/test/fixtures/page-record-v1.json`), for Portugal and for the generic country, read as a file and
  as the row the planner made of one.
- 10: a Playwright flow for each screen and state on the seven projects; the evaluator against the reference, on the
  projects of `.claude/crew.json`, by day and by night; counsel and brand; the second sitting; the owner's merge of the
  app's pictures.
- 11: the failing test for a purchase the import adds twice, then its fix; a browser test that lists every request the
  app makes; one that finds the device's storage unchanged after a visit to the sample.
- 12: a browser test that starts from the planner's database and an installed worker, once from before the two documents
  and once from the trial: offline before the update, online while it waits, and offline after it; a request test for
  each old address; `pnpm lint:dead`.
- 13: axe on every page; a measured run at 10,000 entries with sales and transfers among them; the owner's pass with
  VoiceOver on an iPhone and TalkBack on an Android phone; Lighthouse on `/app` and on the landing page.
- 14: `docs/RELEASE.md` ticked in the pull request that opens the app; the audit's report on its issue.

**Not in M4**: Plus, "Before you sell", the year as a document, anything that takes money; the two emails and their
field; sync and accounts; a third file reader; other assets; store apps; German screens; the United Kingdom; the ping.

**Gates outside the code**

| Before | What | Who |
|---|---|---|
| The first sitting, held on 29 December 2026 (#949) | The site's missing pages are approved as drawn, but for what `docs/design-reference/README.md` calls not final | the owner |
| The first public page, 28 February | The table at the top of `docs/OWNER-SETUP.md`: the address, the mailbox, Vercel Pro (USD 20 a month), the WAF rule, the deploy hook, the identity and the signature, the search consoles | the owner |
| | The points of `docs/LEGAL.md` §9 weighed, after a session has read what can be read | the owner |
| | An answer from Kraken and Bitstamp on the landing page's sample, asked in the first week of January. Without one, the second hard day of the first sitting stands: it is no later than 26 November 2026, the last day that rests on Kraken's closes alone (ADR-0036) | the exchanges |
| | The merges of pull requests that change a rule, a figure, a date or a source (`docs/CONTENT-OPS.md` §1): the profiles in January, the guide in February. Until then what follows is built, and no page that prints them opens | the owner |
| The second sitting, 21 February | An hour with the app's missing states | the owner |
| The second of the switch's three deployments, about 22 March | The owner opens `/app` on their own device and compares it with the planner, before anything is saved there: after that the planner no longer shows the record. The switch waits for it, since no other record is known to exist | the owner |
| The free app, 1 April | The checks on the owner's own phone; the merges of the pictures and of the opening | the owner |

**If time runs short** (ADR-0070): the tools and the legal pages open first, and the landing page follows. Until it
does, the guide and Privacy stand without their sentence on the date typed on the front page. Of the app, these may come
after 1 April, the first to wait first: the keys on a computer, the year's picture, a month, the calendar file, a year,
the tax-year file. Never: backup and restore, export, undoing an import, the safety states, Portuguese, accessibility.

**Sessions** (name · scope · risks and tier · proof · sessions estimated)

1. The name read · done, with 1b · legal · ADR-0062's table · 2
2. The prototype · done, with 2b and 2c; refused, and replaced by the reference · none · none · 3
3. What cannot wait · the site's missing pages and a second hard day for the sample drawn into the reference; the
   dependency advisories; the reads the first public page needs, and the letters to the exchanges and the merchants
   drafted for the owner; Portugal's words and Germany's mark in the profiles; Lighthouse's new version and the budgets
   measured again; dates that have passed · CI and content (tier 2) · Proven by 4, 5 · 5
4. The look in code · the tokens, the two typefaces, the mark and its files, the controls; the planner's look frozen;
   the two documents of ADR-0071, each with its scripts, its budget and its place in the worker · ui (tier 1), web
   (tier 2) · Proven by 1 · 4
5. Ages, what is still held, and the strip · the core's ages, full years, leap note and remaining cost, in functions
   beside the planner's, which do not change (ADR-0072); the strip and the band from geometry to touch; hidden amounts ·
   core (tier 2), ui (tier 1) · Proven by 2, 3 · 3
6. The chart and the first weeks · value and invested by day, the split by age, "since", the highest day; the chart with
   its ranges and table; the calendar; the app's missing states drawn into the reference · core (tier 2), ui (tier 1) ·
   Proven by 2, 3 · 4
7. The site's frame and its legal pages · one table of pages with their addresses; head, header and foot; the language
   pairs; search opened page by page; Terms, Privacy, Risk, Cookies and Contact in the new look, and the UK, the
   offline and the not-found page; the daily rebuild's check moved to the Risk page, which stays · web (tier 2), copy
   (counsel, brand) · Proven by 4, 6 · 4
8. The tools and the counts · What to keep, the guide, the question under them, and no calculator (ADR-0074); the
   middleware, the report and the privacy notice's words · web and content (tier 2),
   copy (counsel, brand) · Proven by 4, 5, 7 · 4
9. The landing page · the samples worked out at build time, the live part, Pricing, Help and About · web (tier 2), copy
   (counsel, brand) · Proven by 4 · 4
10. The site, checked and opened · `/`; the old pages out, with their counts; Playwright raised, the planner's pictures
    out and the site's made once; a stranger's walk; the launch list · web and CI (tier 2) · Proven by 6, 8 · 3
11. The record without a plan · the core and the store on the record, beside what the planner calls; the record's row and
    the backup's version 7, on the trial database; the daily closes, their count and its words in the privacy notice ·
    core and storage (tier 2), web (tier 2), copy (counsel) · Proven by 7, 9, 11 · 4
12. The app's frame, the first visit and Home · the bar and the sidebar, the sample, the country, installing on an Apple
    device; Home from the record; the states of `docs/UX.md` §11 that belong to the frame and to Home: offline, two tabs,
    a store that refuses, the five safety states, a changed rule, old or missing closes · app (tier 1), web (tier 2) ·
    Proven by 10 · 5
13. Add, edit, delete; Transactions · the forms and their one frame, estimates, a sale, a transfer, undo, search and
    filters · app and core (tier 2) · Proven by 10, 11 · 4
14. Holdings, a coin, a purchase, the large chart · with the rule, its conditions and its states (under review, none, no
    advantage, Germany from 2027, 29 February), and the colours' key · app (tier 1) · Proven by 10 · 3
15. In and out · Import with its review and undo, Export with the tax-year file, Back up, Restore, Move, the calendar
    file · import and storage (tier 2) · Proven by 9 to 11 · 5
16. Plan, a month, a year, Settings, Help and About, the computer · with the year's picture, the keys, the change of
    country · app (tier 1), core (tier 2) · Proven by 10 · 4
17. The switch · the three deployments of ADR-0071, each looked at in production, the first by the owner as well, with
    their own record, before the second is merged; the planner and its content out; `docs/RELEASE.md`'s lines for every
    release rewritten for the new app · storage and web (tier 2) · Proven by 9, 12 · 3
18. The app, checked and opened; stage audit · the app's pictures made once; 10,000 entries; the screen reader pass; the
    launch list; the audit of every item; then the opening, which only the owner merges · all · Proven by 13, 14 · 3

Session 10 ends when everything but the owner's merges is done, and 11 starts then: it needs no screen that waits. Home
and the first visit open things that later sessions build. Session 12 leaves out what does not work yet, and 13, 15 and
16 each connect what they build (the forms; Import, Restore, the backup's date and the calendar; the buy day, a month, a
year) to Home, to the first visit and to the sample, and prove it there. A state of `docs/UX.md` §11 belongs to the
session that builds the screen it shows on. What each session has to settle, with the traps found in the code, is in its
issue.

---

## M5 — The season, Plus and the read

Written on 2026-12-27 (ADR-0068, ADR-0070). Starts after M4's stage audit, on the owner's
`/crew:next-checkpoint start M5`. Portugal's filing season runs from 1 April to 30 June 2027. The site and the app are
open; this milestone looks after the people who come, puts one thing on sale if every gate is clear, and ends with a
decision. The read happens on its day whatever else is done.

Estimate: 22 sessions.

**Done when**

1. Nobody who keeps a record waits in silence: each defect somebody reports is answered within two working days, and
   mended with a failing test first. The guide has been read again in April, May and June, and says when.
2. Every week's counts stand in one issue, and June's average is worked out as `docs/PRODUCT.md` §8 says.
3. The one launch on Hacker News is made, on a day the owner chose, or the owner has written down why not.
4. The reads that `docs/LEGAL.md` §7 asks for before a charge are done, and each open point has its default.
5. A year of the record can be saved as a document, in both languages, made on the device, with no value from the price
   data in it.
6. "Before you sell" stands for Portugal, if its read was clear. If not, Plus is the document, and the owner has said
   what that costs.
7. Plus can be bought once, at one final price with tax, with everything `docs/LEGAL.md` §7 asks of a shop. It opens
   without an account, works offline, and can be given back. If a gate is still shut on 30 June, the pricing page says
   that nothing can be bought, and this point closes with that reason.
8. The field for the two emails is open, or the owner has chosen no provider and the page stands without it.
9. On 30 June the read is written down: stop, one more season with one thing changed, go on, or widen. So is whether
   this is a business or a hobby.

**Proven by**

- 1: the reports' issues with their dates; the guide's dated lines.
- 2: `tools/counts/report.ts` and the issue.
- 3: the link, or the owner's line.
- 4: ADR-0062's verification tables; counsel.
- 5, 6: core tests on records worked by hand; a test that finds no price and no estimate's euros in either; Playwright on
  the seven projects; counsel and brand.
- 7: a purchase, a withdrawal and a refund in the merchant's test mode and one real one by the owner; a browser test
  offline and on a second device; `docs/LEGAL.md` §7 ticked row by row.
- 8: request tests of the sign-up and the way out; the privacy notice read by counsel.
- 9: the read's issue, closed by the owner.

**Not in M5**: a subscription, sync, a statement for the tax annexes, more countries, shares and ETFs, store apps, any
paid link. The read may open one of them; none is prepared before it.

**Fixed**: no code that takes money before a merchant of record has said yes in writing, the reads of session 2 are
done, and Kraken and Bitstamp have said whether the free part still counts as non-commercial beside a paid one
(ADR-0036, ADR-0068).

**Gates outside the code**, each the owner's: the legal form and the start of activity; a merchant of record's yes in
writing; Kraken's and Bitstamp's terms for a paid product; the complaints book; an accountant for invoices and VAT; the
email provider. Asking early costs nothing: the questions to the merchants and the exchanges can go out in January. One
more is an hour, a third sitting before session 3 starts: the year as a document, "Before you sell", the purchase with
its licence and the email field have no approved screen, and session 2 draws them (`docs/BUILD-PROMPT.md`, Inputs).

**Sessions** (name · scope · risks and tier · proof · sessions estimated)

1. The season's watch · what people report, the guide each month, the counts each week · any path · Proven by 1, 2 · 4
2. The reads before a charge · the paid terms, withdrawal, invoices, what a merchant takes over; what sessions 3 to 6
   need, drawn into the reference · legal · Proven by 4 · 2
3. A year as a document · core and app (tier 2), copy (counsel, brand) · Proven by 5 · 3
4. Before you sell · only after a clear read · core and app (tier 2), copy (counsel, brand) · Proven by 6 · 3
5. The purchase · after the merchant's yes; a licence the device checks by itself, with no account · web and app
   (tier 2) · Proven by 7 · 5
6. The two emails · after the owner has chosen a provider · web (tier 2) · Proven by 8 · 2
7. The read of 30 June · the figures put beside the table, the owner decides · none · Proven by 9 · 1
8. Stage audit · all · all items · 2

A session whose gate is shut is passed over, and the tracker says which gate. Sessions 1 and 7 wait for nothing.

---

## Parallel tracks (continuous)

Updated on 2026-12-27.

- **Content**: every country profile quarterly, with a second pass on 15 January, after the budget laws; the guide each
  month of the season; a cited fact older than twelve months fails the content test (`docs/CONTENT-OPS.md` §2 and §7).
  The owner's first real run is due on 1 January 2027.
- **Dependencies** weekly, with the full gate. A red OSV scan on `main` is mended within the week.
- **Accessibility**: a pass by hand with VoiceOver and TalkBack before the app opens, and yearly.
- **Growth**: the channels, their order and the dates are in `docs/GROWTH.md`; what marketing may say, in its §2.8.
- **Closed**: the figures validator's remaining rules (#349). The modules and the templates they would have checked
  leave with the planner; the rules that exist read the guide and the profiles.
