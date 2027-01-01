# Engineering standards

The rules for writing code in this repository, with examples. They are enforced by configuration
(TypeScript flags, lint rules, the dependency rule, CI gates), not by memory. Tool choices and pinned
versions are in the ADRs referenced; this document is about how we work whichever tool it is. The
commands are in `CLAUDE.md`; what each CI job runs is the header of `.github/workflows/ci.yml`.

## 1. Principles

### 1.1 Functional core, imperative shell (ADR-0016)

`packages/core` is pure TypeScript: no framework, no I/O, no clock, no randomness, deterministic.
Everything with side effects lives in the shell (`packages/app` and the hosts); the features reach it
through small interfaces (ports, `packages/app/src/lib/ports`) with adapters
(`packages/app/src/lib/adapters`). Time is an argument: `actionsNow(plan, entries, today)`; the shell
owns `clock.today()` and the store. Rules: the core's `package.json` has no runtime dependency
besides the decimal library and zod; a lint rule forbids `Date`, `Math.random`, `fetch`, `window`,
`process.env` and `console` in `packages/core`; tests of the core never mock anything.

### 1.2 Exact arithmetic (ADR-0017)

Money and coin units are never JavaScript floats. The core uses the decimal type; storage holds
decimal strings; formatting happens once, at the edge.

```ts
// wrong (the prototype)
const units = eur / price; const fee = Math.round(feeAll * eur / total * 100) / 100;

// right
const units = quotient<Units>(amount, price, coin.decimals, 'down'); // unitsFor: toward zero (ADR-0017)
const feeParts = splitLargestRemainder(fee, parts.map(p => p.amount), MINOR_UNITS[currency]);
```

Rules: the core's amounts, units and percents are branded decimal types (`Money`, `Units`,
`Percent`), so the typecheck refuses a `number` where one belongs; `toFixed` and `parseFloat` are
banned outside `packages/app/src/lib/format`, the formatting layer and its input-parsing module
(`packages/app/src/lib/format/number-input.ts`), by an ESLint `no-restricted-syntax` rule over the
hosts, `packages/app` and `packages/ui` (the core uses big.js's own `toFixed` and its tests build
decimals with Number's, so there the ban is a review rule); every division names its rounding mode;
sums of rounded parts are tested to equal the rounded whole.

### 1.3 One date policy (ADR-0018)

Calendar dates are `YYYY-MM-DD` strings in the user's local calendar; instants are ISO 8601 with
offset; one date library; the shell derives `today` from an instant and an IANA timezone, once per
render (the Clock adapter, ADR-0042); the core never does. Tested across month ends, leap years, DST
transitions and offset boundaries (`docs/DOMAIN.md` §8).

### 1.4 Validate at the boundaries

zod schemas for storage reads, import files, API responses, the API function's inputs and content files;
types are inferred from schemas (`z.infer`), never written twice. Inside the boundary, trust the
types: a corrupt record fails loudly in the adapter's `parse`, not in a render.

### 1.5 Feature folders with a dependency rule

`app` routes → `features` → `lib` and `packages/ui`, `packages/core`, `packages/content`,
`packages/data`; nothing points upward; features do not import each other's internals (only their
`index.ts`). The rule is enforced by the tool in ADR-0025 and fails CI.

### 1.6 Small, explicit code

- Small components: one responsibility, props typed, under about 150 lines; a component that needs
  a scroll to read is split.
- No premature abstraction: duplicate twice, abstract the third time, and only when the three uses
  agree on the shape.
- Exhaustive switches over closed unions with `assertNever(x)` in the default branch; adding a status
  must fail the build where it is not handled.
- No `any`; no non-null assertions except in tests; strict TypeScript (`strict`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `isolatedModules`).
- Immutable state updates: core functions return new values; the shell's store writes whole entities.
- Errors as values at the core boundary: `Result<T, DomainError>` with a closed union of codes;
  the shell has a single error surface that maps codes to copy and reports unexpected errors once.

### 1.7 Naming and comments

Names say what; comments say why (a constraint, a regulation, a browser bug, a link to an ADR). A
function longer than a screen is split. A source file longer than 400 lines fails `pnpm lint:size`
unless its header carries a reason. Abbreviations only when universal (`id`, `url`).

### 1.8 Commits and pull requests

Commit, branch and PR-size rules: `CLAUDE.md`. A PR that changes behaviour changes or adds a test; a
PR that changes a decision adds an ADR; a PR that changes visuals updates snapshots and says why.

## 2. Correctness regime

What must have a test, per layer. Which CI job runs which check, and what a pull request that
changes only documents skips: the header of `.github/workflows/ci.yml`. The documents themselves
have a lint, `pnpm lint:docs`: every path, command and ADR number they name resolves, or carries a
planned marker with its milestone, `(planned: M<n>)`; a session number in the marker is a finding,
since sessions are renumbered when one is inserted.

| Layer | What must have a test | Where |
|---|---|---|
| Core unit | every exported function, every error code; 100 % statements and branches | `packages/core/src/**/*.test.ts` |
| Core property | slot generation, planned-parts splitting, eligibility monotonicity, portfolio identities, lot conservation, `matchUnits` giving the result of `matchLots`, all that was paid being held, sold or named as outside, ages and the strip, the coins' values and differences adding up to those in all, the value of the units of known and of unknown cost adding up to the whole, each day's worth being that of the record cut after it when every unit sold was held, the chart's age bands and the rows by year adding up to the value, each place on the chart's axis giving back its amount, sync convergence (if sync comes) | `*.property.test.ts`, or `fc.property` cases in the module's own `*.test.ts`, with `fast-check` |
| Core golden | the prototype's outputs on the same data | `packages/core/test/golden/` |
| Data | every schema of the price history and the publish switch; 100 % statements and branches | `packages/data/src/**/*.test.ts` |
| Content | every data file validates; front matter complete; banned words absent | `packages/content/src/**/*.test.ts` |
| Component | every stateful component: form, coin editor, range selector, toast with undo, onboarding steps | `features/**/*.test.tsx`; `packages/ui/src/components/*.test.tsx` (jsdom per file) |
| Storybook | every component at 360 px and 1280 px, light and dark; axe; a story per component is asserted by a test. packages/app's stories also render in pt-PT and German at both widths with axe, plays skipped (`renderOnly`, `packages/config/vite/render-only.ts`), in light only, since the theme changes colours alone and the English projects cover both themes; plays in pt-PT and German come after M2 (#753) | `*.stories.tsx` + test runner |
| End to end | every user flow on every viewport project | `apps/web/e2e/` |
| Visual | one screenshot per screen per project in light and dark, compared on change; a human reviews the diffs | Playwright `toHaveScreenshot` in a fixed Linux container |
| Accessibility | axe on every page in e2e; manual passes before launch and yearly | e2e + checklist |
| Performance | the budgets of §4 | `apps/web/lighthouserc.json` (the local build and Vercel's deployments; when each runs: §4) |
| Build | web build, static-export build for the wrapper | CI |
| Tooling | every repository script and every plugin of the hosts' Vite factory, case by case; the server guard against a real `vite build` of a fixture | `tools/**/*.test.ts`, `packages/config/vite/*.test.ts` (Node environment) |

**Axe during a transition.** An axe finding taken while a popup's opening fade still runs is not a
defect: a story that leaves a popup open for the axe pass waits until the transition has ended, as
the Select story `Open list` does (`packages/ui/src/components/select.stories.tsx`; decided at the
stage audit, 2026-12-04, #22). A report to Base UI upstream would be public, so it is the owner's.

**Tests and content reviews.** A test that reads the content data asserts only what no content
review can change: the fields no source states (each profile's `code`, `locales`, `timezones`,
`numberFormatLocale`, `dateFormatLocale` and `englishConfidence`, and the generic profile's rules),
what code computes from them, and relations that hold in every file the validator accepts. Any other
value is the review's to change and the owner's to read (`docs/CONTENT-OPS.md` §8), so code that
reads it is tested on a literal fixture. One table is the exception:
`packages/content/src/profiles/holding-rules.test.ts` pins every country's `holdingRule`,
`holdingRuleOverrides`, `lotRule` and `lotScope`, because a changed rule moves every date the product
shows, so it takes two hands: the profile and its row (`docs/CONTENT-OPS.md` §8 step 4). The rest lives
elsewhere:

- code: the core's and the loaders' tests, on literal fixtures;
- a rule that holds for every file: the validator;
- "a rule's source is not `secondary`": one test over the live profiles
  (`packages/content/src/profiles/invariants.test.ts`), with Germany's two rules excepted until the
  full review due 2027-01-01 repoints their sources (the change is prepared in
  `docs/JURISDICTIONS.md` §7), when the exceptions go and the rule moves into the validator;
- the country facts: the `docs/JURISDICTIONS.md` §7 rows, which the review agent compares and the
  owner reads.

Three tests still pin figures a review sets, until the figures validator's remaining rules after
M2's stage audit (`docs/ROADMAP.md`, Parallel tracks): `packages/content/src/facts.test.ts` ties
each fact's value to its `docs/EDUCATION.md` §9 row, `packages/content/src/cycles.test.ts` holds
the falls of facts a and b in its `FALLS` literal, and `packages/content/src/loaders/templates.test.ts`
holds each template's falls and the Cycle plan's fields but `lastReviewed`. A review that changes a
fact's value, or a fall no template carries, passes through its `unlogged` or `unloggedFalls` entry
(`docs/CONTENT-OPS.md` §8 steps 4 and 5). A fall a template carries (the 2021 falls of BTC, ETH, SOL
and LINK) also fails `templates.test.ts`, whose pins go only with D13's mutation table
(`docs/research/review-safe-figures.md`, Amendment 7).

The screenshots are an exception too: a review that changes what a screen shows fails its visual
baselines. Deleting a baseline that no longer matches goes in the review's PR; adding or updating
one waits for the owner's review (`CLAUDE.md`, Visual snapshots).

Flaky tests are fixed or quarantined the same day with an issue; a quarantined test cannot stay
quarantined for more than one release. A unit test that mounts a screen loading a jurisdiction
profile or a message namespace answers them from memory through the `vi.mock` factories of
`packages/app/src/lib/services/testing-modules.ts`: Vite's module runner makes a round trip on every
`import()`, and under load that outlasts a `findBy`.

## 3. Responsiveness is tested, not assumed

Seven Playwright projects (ADR-0024), each running every flow but the request-level specs (desktop
only), five specs on iphone and desktop only (`language.spec.ts`, `record-language.spec.ts`,
`templates-language.spec.ts`, `import-failure.spec.ts` and `app-document.spec.ts`), and the long-date
and German layout specs (`language-layout.spec.ts`, `language-layout-de.spec.ts`,
`onboarding-language-layout-de.spec.ts`, `plan-language-layout-de.spec.ts` and
`settings-language-layout-de.spec.ts`, android-small and zoom-125 only): two phones (one WebKit), a tablet, two desktops, a 125 % text-zoom
phone and a reduced-motion phone, defined in `apps/web/playwright.config.ts` (the four lists are
its `requestOnly`, `phoneAndDesktop`, `narrowOnly` and `desktopOnly`, the last holding the Log at the
cap, `log-cap.spec.ts`, and the record page's file read at its caps, `record-file-cap.spec.ts`, both §4, which the
desktop project runs only with `LOG_CAP=1` and `FILE_CAP=1`, the commands in `CLAUDE.md`).
A test that waits for an installed worker, in a spec that the preview checklist runs, carries the tag
`@worker`: a protected preview refuses the worker its script, so the checklist leaves the tag out
(`.github/workflows/lighthouse-vercel.yml`) and the test runs locally and in CI only.
Assertions in every flow: `document.documentElement.scrollWidth <= window.innerWidth` (no horizontal
page scroll); every interactive element's bounding box at least 44 × 44 px (or 24 px with sufficient
spacing per WCAG 2.5.8, checked only where the layout forces it and documented); forms remain usable
with the on-screen keyboard open (viewport height reduced to 45 % on the two phones and the tablet while a field is
focused: the focused field and the submit button stay reachable). Every spec takes `test` from
`apps/web/e2e/support.ts`, whose `page` has a 20 px root on the zoom-125 project, so every flow runs at
125 % text there. A page of the public site (`apps/web/src/site/frame.tsx`) also passes at 320 px with its text at
200 %, where nothing scrolls sideways and every link can be reached: `apps/web/e2e/site-frame.spec.ts`. A new page
joins the list `PAGES` there.
Every page of `apps/web/e2e/matrix.spec.ts` passes in light and dark, and so do the Today, Log, end-buying, pause and Undo-focus flows; the other flows run in light. Every page of the matrix also
matches its reviewed screenshot on every project, in light and dark, with the clock fixed, the prices
and closes answered from fixtures and the prices line and the holding-date and record pages' date fields masked;
the baselines are rendered and reviewed as ADR-0024's Corrections say, and the test skips on a
platform without one.

## 4. Performance budget

- Today page total script transfer ≤ 160 kB brotli as served (Lighthouse CI assertion
  `resource-summary:script:size ≤ 163840` bytes), of which application code ≤ 45 kB brotli
  (46,080 bytes): `node tools/size/today.ts`, in ci.yml's e2e-build job at error (its method:
  `tools/README.md`). `node tools/size/documents.ts` runs after it, at error too: neither app loads a
  module of the other in any chunk, a lazy one included (ADR-0071 item 2), and the new app's start, the
  application code of the `app.html` entry and its static imports, stays within the same 46,080 bytes
  until it has a budget of its own (planned: M4). Once Home calls `recordWorth`, that start also holds
  `packages/core/src/money/significant.ts`, for the average price. The shell boots on
  the plan's country's generated rules file, under 1 kB brotli (the measurement: ADR-0049), never on the
  profile with its card text. The coin catalogue
  (`packages/content/coins.json`, about 100 coins under ADR-0052) stays out of Today's chunks:
  today.ts fails, naming the module, when the catalogue or a module of packages/content that imports
  it (the loader, `packages/content/src/style/banned.ts`) sits in a chunk it counts, from each chunk's
  app modules in the chunk report; its test fails when a new importer is not in the guard. Main at a20d28d9
  measured 40,215 bytes in 10 chunks, Portugal's the profile, on 2026-10-29; at 044e2619, with the
  country library, 46,030 bytes in 12 chunks on 2026-11-05; at 9a543833, booting on the rules file
  (ADR-0049), 42,142 bytes in 12 chunks on 2026-11-05; at 3f7d7523, with the red-day port's stub,
  44,870 bytes in 13 chunks on 2026-11-09; at 5c03211d, 44,928 bytes in 14 chunks, and with Today's
  code-splitting group 35,928 bytes in 3 chunks, the same static modules, on 2026-11-09; after #566,
  46,032 of the 46,080 bytes, 48 to spare, on 2026-11-26; after #595, 46,063 of the 46,080 bytes,
  17 to spare, on 2026-11-27; after #607, 46,065 of the 46,080 bytes, 15 to spare, on 2026-11-27
  (its pull-request run); after #613, 46,064 of the 46,080 bytes, 16 to spare, on 2026-11-27 (its
  pull-request run); after #619, 46,010 of the 46,080 bytes, 70 to spare, on 2026-11-30 (its
  pull-request run); with the first review's 101 coins (#628), 46,049 of the 46,080 bytes, 31 to
  spare, locally on 2026-11-30, where CI measures about 30 bytes lower (measure on the base before adding to
  Today); with the significant-figure helpers and `percentOf` moved to
  `packages/core/src/money/significant.ts`, which only lazy screens and the server import, after
  #638, 45,885 of the 46,080 bytes, 195 to spare, on 2026-12-01 (its pull-request run
  46558941605); with the live prices' coin check (#627), after #641, 45,992 of the 46,080 bytes,
  88 to spare, on 2026-12-01 (its pull-request run 46567004090 on the merged head); after #651,
  45,973 of the 46,080 bytes, 107 to spare, on 2026-12-01 (its pull-request run 46595762353); with the rate schemas moved out of
  `packages/core/src/schema/prices.ts` into `packages/core/src/schema/fx.ts` (#695, after #692's 46,065),
  45,984 of the 46,080 bytes, 96 to spare, on 2026-12-02 (its pull-request run 46803621387). Today's entry lists every shared chunk it may load in Vite's preload list, so each
  automatic shared chunk's name cost Today its bytes, and a lazy entry sharing modules with other
  screens added chunks to that list; since 2026-11-30 an automatic shared chunk is named by its hash
  alone (`assets/<hash>.js`; the rule: `packages/config/README.md`, createHostConfig). Measured
  locally on 2026-11-30 (local figures run about 30 bytes above CI's): main 46,094 bytes in 160
  chunks, its preload list 43 paths in 1,406 characters; with the rule 46,037 bytes in 160 chunks,
  1,046 characters; with the rule and the simulator screen's commits 46,043 bytes in 164 chunks,
  47 paths in 1,130 characters, where the screen without the rule measured 46,154 bytes and
  1,540 characters. Rolldown groups modules by the entries that reach them, so a lazy chunk that imports some of the entry's
  modules would split them into new shared chunks; one group (`packages/config/vite/chunk-groups.ts`,
  both hosts) keeps every module the entry imports statically in its chunk instead, and enters
  another feature's modules only for the names Today imports through its barrel. A module Today runs
  that the group left out would sit in a chunk importing the group's back, and that chunk runs before
  the code it reads (the app stopped at boot so on 2026-11-09): the build fails on any static import
  cycle between chunks. today.ts multiplies each chunk's brotli by its app share, so its figure
  depends on how chunks mix vendor and app code (37,094 bytes in one mixed chunk against about 46,900
  under a vendor split for the same modules, 2026-11-09), and Lighthouse's script total on Today is
  the measure that decides a chunking change. The group lowered today.ts's figure by 9,000 bytes for
  the same 195 modules, so its gate in e2e-build is weaker by that margin; what replaces it is the
  script budget above, at error in Lighthouse on every push to main and, before review, on any branch
  that changes what Today loads (`gh workflow run lighthouse-branch.yml --ref <branch>`;
  `docs/BUILD-PROMPT.md`). today.ts's method and its 45 kB budget stay until its measure no longer
  depends on chunk mixing and the budget is re-based on it. With the group, dispatch 42590923685 on
  2026-11-09 measured Today at 144,222 bytes of scripts in 3 requests (main: 161,818 in 14),
  Portfolio 207,689 (225,487), Log 213,258 (230,866) and Plan 188,441 (206,179), performance medians
  0.99 on Today and 0.96 on the other three. A lazy screen still takes shared data through Services.
  Today's foot (its banners, DESIGN §8) ships statically with the screen. Before the group the
  red-day banner's branch measured 46,441 bytes in 13 chunks with the foot in the entry and 44,992 in
  17 with it on demand behind its own error boundary; with the group, a local merge with the foot
  static measured 37,270 bytes (46,466 without the group) and the rebased branch 37,414 bytes in 3
  chunks, on 2026-11-09, so the on-demand chunk and its boundary went. Lighthouse's script total on
  the branch is the measure against the budget and main's figures above. The foot asks the red-day
  model on Today's load, and its drawdowns over the year of closes, three exact divisions a day, were
  one long task: dispatch 42597401623 measured TBT 334 ms and performance 0.91 against main's 94 ms
  and 0.98. The model now reads the last two weeks' drawdowns, and earlier 90-day blocks only while
  the episode may have started before them, with a pause between its steps
  (`packages/app/src/lib/services/red-day-model.ts`); at 4x CPU locally Today's TBT median went from
  82 ms to 47 ms (main 43 ms), with no long task of its own, on 2026-11-09.
- Lighthouse mobile ≥ 95 for Performance (TBT ≤ 200 ms, LCP ≤ 2.5 s, CLS ≤ 0.1) and 100 for
  Accessibility on Today, Portfolio, Log, Plan; five runs per measured deployment, each screen with
  the fixture plan in IndexedDB and a prefs record reviewed at the run's now, so the annual review
  never takes the backup box's place on Today (`apps/web/lighthouse/seed.ts`, run before each URL; Lighthouse's reset
  before every run clears the worker and the caches and keeps the store), so the median is of cold loads
  of a screen with data.
- Where they fail: wherever they are measured. Production's deployment (`lighthouse-vercel`, by itself
  on main's head) fails on any of them, and so does a preview measured by hand; at its branch URL a
  preview passes only while its commit is the branch's head (the header of
  `.github/workflows/lighthouse-vercel.yml`). `tools/lighthouse/vercel.ts` turns every warn of the
  measured commit's rc into error, so a deployment asserted the seeded screens at error before the
  local flip below as after it; the `lighthouse-vercel` status is not a required check, so a miss there
  turns it red and blocks no merge. The local run (`apps/web/lighthouserc.json`, ci.yml's `lighthouse`
  job on push to main, the same steps in lighthouse-branch.yml on a branch) fails the job on any
  assertion: the four seeded screens, and `/`, the landing page at `/en` and the public pages `/en/learn/risk-honestly`, `/en/countries/pt`, `/en/holding-date`, `/en/record`, `/en/keep`, `/en/what-to-keep`, `/en/crypto-tax-portugal` and `/risk`; the pages with an
  island have a script budget for it: 12,288 bytes for the holding-date tool's (ADR-0045 Deviations of 2026-11-15), 30,720 bytes
  for the record page's, which `/` takes too as the English record page in place (ADR-0045 Deviations of
  2026-12-11), and 25,600 bytes for the keep page's (ADR-0045 Deviations of 2026-12-09). The keep island is one
  file with no lazy chunk, 21,998, 20,518, 20,382 and 18,948 bytes at quality 3, 5, 9 and 11 from one `pnpm build` on
  2026-12-09, most of it the core's backup writer with zod and big.js; q5 is past 20,480, so the record island's rule
  below sets 21,504 plus 4,096. What to keep takes 12,288 bytes, the holding-date tool's figure, for the print island: 126, 98, 98
  and 113 bytes at quality 3, 5, 9 and 11 (143 as a file) from one `pnpm build` on 2026-12-31. The guide to tax in Portugal has no island and takes the same budgets. `/risk` stands for the legal pages, which
  load no script, so it has no script budget and is held to the same scores and to a clean console. The landing page
  takes 30,720 bytes, the record page's figure, for an island that grows by a module for each part of the page that moves:
  28,416, 26,468, 26,302 and 24,596 bytes at quality 3, 5, 9 and 11 on 2027-01-02 with the field for one date, the country's
  rule, the day on paper, and the strips and charts that are drawn again and read, over the range that the reader
  chooses, 28,373, 26,442, 26,273 and 24,603 before the script wrote that day, 27,818, 25,974, 25,802 and 24,135 on
  2027-01-01 before the ranges, 27,500, 25,610, 25,465 and 23,822 before a day read on a chart veiled the strip, 19,253,
  17,955, 17,867 and 16,775 the same day before the charts, 12,216, 11,392, 11,323 and 10,628 before the strips, 5,677,
  5,282, 5,267 and 4,972 before the field and the rule too, most of that zod: the dates of the core's calendar, and since the
  field the objects of the rule that the page hands its script. The page itself is 411,442 bytes in English and 420,292 in
  Portuguese, 44,961 and 45,449 compressed at quality 3, of which 9,599 and 9,641 came with every range of the two charts;
  there is no budget for it. Before it had its script, five runs of `/en` from one `pnpm build` on 2027-01-01 each gave a performance
  score of 1.00, 1,051 ms for the first paint, the largest paint (the title) and the Speed Index, at most 8 ms of blocking
  time and no shift, and the same with its motion off; with the strips and the charts, before the veil and the ranges, the
  same day, a score of 1.00, 1,052 ms, a median
  of 13 and at most 64 ms of blocking time, and no shift. Five runs on a GitHub runner each, also on 2027-01-01: with the
  veil and every range (`lighthouse-branch.yml`, run 53215848914 of 481a5a2b2, benchmark index 2,939) a score of 1.00,
  1,202 ms for the largest paint, a median of 79 and at most 105 ms of blocking time, and no shift; without them (`main`, run
  53212131687 of 2e04c8047, index 2,566) 0.99, 1,052 ms, 104 and 128 ms. The page itself grew from 34,473 to 44,063 bytes as
  sent, which costs one more round trip. The first record budget, 24,576 bytes, was
  set on 2026-12-09 from one `pnpm build` measured with brotli: the record island 21,244, 19,859,
  19,723 and 18,477 bytes at quality 3, 5, 9 and 11, the holding-date island 10,330, 9,592, 9,533 and
  8,982; the rule is 24,576 bytes while q5 is at most 20,480, otherwise q5 rounded up to the next KiB
  plus 4,096. The same day the long view's chart took q5 past 20,480 (#804), and the
  rule set 27,648 bytes: the record island 24,666, 23,038, 22,849 and 21,439 bytes at quality 3, 5, 9
  and 11, from one `pnpm build`. The same day the file read (#770) built the island with esbuild's splitting
  (ADR-0045 Deviations of 2026-12-09), and the rule set 30,720 bytes: on load the entry and its shared chunk,
  27,777, 26,075, 25,912 and 24,107 bytes together at quality 3, 5, 9 and 11, from one `pnpm build` (25,047, 23,401,
  23,213 and 21,754 bytes before it, the island then one file). The readers "Read a file" loads are its lazy chunk,
  9,314, 8,656, 8,597 and 8,030 bytes with the core's `importId` for the app's ids (#810), which no page load fetches, so Lighthouse does not see them:
  `apps/web/scripts/bundle-islands.test.ts` holds them at quality 3 under 13,312 bytes by the rule: 12,288 bytes while q5
  is at most 8,192, otherwise q5 rounded up to the next KiB plus 4,096. Vercel serves brotli at quality 3, as `tools/serve/vercel-local.ts`
  does, so the page's script transfer size follows the quality-3 figure plus its headers. It
  serves the real handlers with CoinGecko as a fixture (`apps/web/lighthouse/api.ts`: BTC and ETH in
  EUR and USD, flat daily closes ending that day), so the keyless upstream's 503 no longer fails
  Today's console check, as it did three times on 2026-11-15 and 2026-11-16; the deployment runs keep
  the live API. It serves HTTP/2 over TLS, as a deployment does (`tools/serve/vercel-local.ts --tls`,
  ADR-0045 Deviations of 2026-11-25): Lantern, Lighthouse's simulation, gives an HTTP/1.1 origin six
  connections, and so a round trip per wave of lazy chunks, where an h2 origin gets one multiplexed
  connection, which put the plain server's LCP up to about 1 s above a deployment's.
  The seeded screens' performance score, TBT and LCP held at warn until then, since a check that
  could fail main lands in warn first (`.claude/rules/tools-ci.md`): over HTTP/1.1 the first CI run
  with data, dispatch 40312910780 on 2026-10-26, missed all three on every seeded screen (medians of
  five: Today LCP 2,526 ms, performance 0.91, TBT 300 ms; Portfolio 2,733 ms, 0.92, 224 ms; Log
  3,232 ms, 0.88, 238 ms; Plan 2,742 ms, 0.92, 226 ms). The first push run on main over HTTP/2, ci.yml
  run 45606457093 on 9d3f57b9 (2026-11-25), measured them within budget (medians of five, benchmark
  index medians 4,163.5 to 4,278.5): Today LCP 1,888 ms, performance 0.99, TBT 43.5 ms; Portfolio
  2,145 ms, 0.99, 23 ms; Log 2,159 ms, 0.98, 28 ms; Plan 2,143 ms, 0.98, 18 ms. The gate,
  lighthouse-branch.yml run 45608826901 on 64e178de9 (2026-11-25), ran at a benchmark index of about
  2,500, about 0.58 of that speed, and passed every budget at error with TBT medians of Today 114 ms,
  Portfolio 39 ms, Log 47 ms and Plan 45 ms. TBT grows faster than the slowdown, since it sums each
  long task's time over 50 ms (a 180 ms task gives 130 ms; at 1.5 times as slow it takes 270 ms and
  gives 220 ms): Today's grew 2.6 times and Plan's 2.5 times, Portfolio's and Log's about 1.7 times.
  So the margin is read from runs like these, not scaled from one, and the twelve went to error on
  2026-11-25.
- A slow runner may fail TBT. No automatic retry and no runner gate: decided 2026-10-29, when
  production Portfolio's TBT failed `lighthouse-vercel` run 40679020243 on 51a3cf60 with a median of
  205.5 ms (runs of 318, 205.5, 97, 215.5 and 187.5 ms; green on re-run), the check keeps five runs
  and 200 ms, and the screen does less main-thread work at load, since it measured 26 ms on deedc753
  and more runs would hide that growth rather than remove it. Production's Today measured 202 and
  217 ms in 2 of 14 runs to 2026-10-30, each green on re-run; one commit, fce8b9b8, measured 60 and
  191 ms, and a docs-only commit failed; `lighthouse-vercel` run 45454233866 measured a median of
  204.5 ms (374.5, 204.5, 228.5, 127.5 and 132 ms). So a TBT miss, local or at a deployment, is read at
  its benchmark index (`environment.benchmarkIndex` in each report): a miss on a run whose index median
  is below that of the last green production run is re-run once, as an upstream outage is below, and
  the re-run's result stands; a miss at an index at or above it is the code's.
- Measured again with Lighthouse 13.9.0 (`@lhci/cli` 0.18.0) on 2026-12-29, and no budget moved. Three runs of
  lighthouse-branch.yml on a56230f84 (52428443815, 52429203499 and 52430063137, benchmark index medians about
  4,150, 3,470 and 2,990) passed every assertion. The worst of the three medians of five: Today performance 0.98,
  TBT 96 ms, LCP 2,202 ms; Portfolio 0.98, 41 ms, 2,444 ms; Log 0.98, 37 ms, 2,442 ms; Plan 0.98, 42 ms,
  2,289 ms; `/` 1, 39 ms, 902 ms; the record page 1, 41 ms, 902 ms; the holding-date page 1, 4 ms, 902 ms; the
  keep page and the two pages without script 1, 0 ms, 902 ms. Accessibility is 1 on all ten. Script bytes and CLS
  equal those of Lighthouse 12.6.1 on the same app code (main's runs 52418889938 and 52413652293). LCP is what moved,
  about 300 ms up on the seeded screens and 300 to 375 ms down on the others, while the paints observed in the
  browser stayed where they were: the simulation changed, not the pages. So an LCP from before that day does not
  compare with one from after it, and Portfolio and Log now have about 55 ms left to the budget. The preview at
  its branch URL, `lighthouse-vercel` run 52428891459 at an index of about 2,450, passed as well, with Log's LCP
  at 2,461 ms and Today's TBT at 145 ms (production before it, run 52418993039 at about 2,500: 2,313 and 183 ms).
- Why these numbers, and what the Next floor measured: ADR-0005, ADR-0043, ADR-0045. The Vite
  floor (the script transfer on Today before session 4's shell and lazy screens): 78,268 bytes
  locally, the median of five Lighthouse runs through `tools/serve/vercel-local.ts` on 2026-10-19
  (performance 1.00, accessibility 1.00, TBT 0 ms, LCP 1,661 ms, CLS 0; `/` carries no script);
  77,834 bytes on the Vercel preview, the median of five in `lighthouse-vercel` run 39320130989 on
  2026-10-19 (performance 1.00, TBT 4 ms, LCP 1,357 ms, CLS 0). With the shell of session 4 (the
  services over the browser's adapters, the IndexedDB store, the header, the tab bar, the toast
  viewport): 113,530 bytes locally, the median of five runs through the same server on 2026-10-20,
  all five equal; `packages/content`'s rules loader is about 430 bytes of it (measured by stubbing
  it), so it keeps its one entry point. With the fixture plan seeded (session 21): Today 151,267
  bytes, the median of five runs through the same server on 2026-10-23 (performance 0.97, TBT 16 ms,
  LCP 2,423 ms, CLS 0.007); Portfolio, Plan and Log missed LCP there (medians 2,585, 2,580 and
  3,033 ms) and Log the performance score (0.94). What is lazy-loaded and what the
  service worker caches: ADR-0045 §9, ADR-0033. Fonts: `docs/DESIGN.md` §5.
- A section that loads after the first render reserves its loaded height: it renders its loaded
  structure, busy and hidden, until its data arrives, so nothing below it moves (CLS), as Portfolio's
  value chart does while the daily closes load. A line whose words come with the data holds its place
  with its widest forms, invisible in one grid cell under the real line in both states, since a line
  of another length wraps onto another number of lines (the chart's source line, and Today's and
  Portfolio's prices line, whose forms are drawn from an attribute so the page's text holds the line
  once); the forms are built once for each set of locales, zone, year, clock changes and words, not on
  every mount. A value shown before its prices keeps the priced block's place: Portfolio's unpriced
  value stands over the 40 px figure's line, unseen, and keeps the P/L row, the same row unseen and unread
  (its words drawn from attributes, its Why? a stand-in of the link's size). The P/L holds its widest
  forms as the prices line does, so its Why? wraps the same way in both states and on every font: the
  figure's cell holds, invisible, the P/L with one integer figure more than the invested total and a
  percent of three, gained and lost, every figure a zero (`widestPnl`), each free to break anywhere, so
  in a box narrower than a form it adds lines to the row but never a width past the box; a P/L past
  ten times the invested total or 999.9 % may still be wider and wrap its Why? (decided 2026-11-26).
  A state with nothing to draw (a failed read, too few closes, a range with nothing, closes that end
  before the first entry, nothing held) keeps the same structure, its frame unseen and its line at
  the frame's top in a `role="status"` slot mounted empty with the section, so the line is spoken once
  and the ranges never remount (`docs/DESIGN.md` §6); main measured CLS 0.165 at android-small and
  0.227 at zoom-125 when one close swapped in a shorter tree, and 0 with the structure kept
  (2026-11-26). A state known before the read, a coin outside the catalogue, reserves nothing.
- The store's reads at load (profiled 2026-11-25, not cut). At 4× CPU on a cold `/today` and
  `/portfolio` (main 11e29df42, medians of seven), `packages/app/src/lib/adapters/idb/rows.ts`'s own
  code took 1.58 and 1.08 ms and, with what it calls, 20.5 and 16.1 ms, almost all of it zod's and
  core's first parse on a cold load (V8 compiling them), so it stays while zod validates every field
  (ADR-0019). Carried into M4, each profiled first (#755): core's
  `planIssues`, the load's long task split in `idb-store.ts`, the second plan read during the load,
  and Today's unpriced `portfolio()` (8.0 to 9.7 ms at 4×, #526).
- The Log at the cap (decided 2026-11-25). The rule: Chromium's CPU throttle at 6× stands in for a
  slow phone, and an input on the screen whose Event Timing duration, or the longest task it starts
  before the screen settles, passes 100 ms there is fixed: Event Timing ends at the next paint and
  misses a render that blocks the main thread after it, which a person waits through all the same.
  `apps/web/e2e/log-cap.spec.ts` fills the fixture plan to `MAX_ENTRIES` live entries and records
  each input's duration and longest task as annotations, with the longest task that starts before
  the input, which is the harness's own work, since the app is idle once settled. That figure counts
  only long tasks, of 50 ms or more, that start before the input, so 0 ms means no long harness task
  precedes the input, not that the window holds only what the input made: the wait for the shown
  state after the input polls a selector in the page inside the window, in short tasks, and a
  harness task under 50 ms before the input is not counted. It asserts only the inputs measured under
  half the rule here (five since 2026-11-26, below) and takes about half a minute, so it runs only on request (`LOG_CAP=1` on the desktop project, the command in
  `CLAUDE.md`). The figures are local: Windows, Playwright's Chromium, five runs, 2026-11-25. Fixed
  here, with nothing the Log shows changed: each row built its own formatters and every toggle
  rendered every row (unthrottled, Show all took 15.2 s, 5.1 s of it in the rows' formatters); rows
  now take the screen's formatters and skip their render while their props stay the same, which took
  Show all's longest task from 94.4 s to 43 to 47 s and its rows from 158 s to 93 to 100 s
  (`log-screen.formatters.test.tsx` counts the `useFormatters` calls under Show all and fails
  while each row calls it again; the formatters' calls cannot show it, since the hook shares one
  set per pair of locales). After the fix the heading
  shows after 4.5 to 5.2 s (longest task 1.1 to 1.2 s), a load the rule does not cover, since it
  measures the screen's inputs once it shows. The entry sheet and form scanned the 10,000 entries
  on every render (opening a row 136 to 192 ms, Edit entry 1,160 to 1,288 ms, one keystroke in the
  amount 648 to 776 ms, closing the sheet 720 to 800 ms): the sheet now reads what is held once as
  it opens, never while closed, and the form runs neither the save nor the move line before Save
  while no live move is stored, since no save can leave a move short then (`docs/DOMAIN.md` §3.7;
  `entry-sheet.test.tsx` and `entry-form.test.tsx` count `heldUnits` and `movesLeftShort`). Three
  runs at 6× after that fix (same machine, 2026-11-25): one keystroke 48 to 64 ms and closing the
  sheet 80 to 88 ms, under the rule; Show all's longest task 17 to 20 s; the heading after 3.0 to
  3.7 s. Show all then mounted every row (its longest task 17 to 20 s); it now shows a window of
  `LOG_WINDOW` transactions with Show newer and Show older entries and Go to year (`docs/DOMAIN.md`
  §3.9). With the window of 100 it keeps, the figures are the session gate's of 2026-11-26 (00:03 to
  00:10 UTC, a quiet machine): `--repeat-each=3 --workers=1` after a forced web build, main 11e29df42
  run before and after the two branches below. One worker matters: with the config's default workers
  the three repeats ran at once on the throttled CPU and inflated the figures of 2026-11-25. Input /
  longest task at 6×, main's two runs: opening a row 64 to 80 / 0 to 64 ms, Show older 16 to 32 / 62
  to 68 ms, Show newer 16 to 24 / 55 to 86 ms, choosing the oldest year 48 to 56 / 0 ms and one
  keystroke in the amount 32 / 0 ms, under the rule; Show all 16 to 24 / 273 to 300 ms, Edit entry
  184 to 224 / 156 to 192 ms and opening Go to year 24 to 32 / 113 to 160 ms, over it; the heading
  after about 1.8 to 1.9 s (longest task before it 381 to 412 ms), and after a reload with Show all
  stored a longest task to the heading of 370 to 425 ms. Show all now writes `logShowAll` alone
  (`domain.writePrefs`, ADR-0019 Readings of 2026-11-25; #533), so the snapshot keeps its entries and
  the Log its rows: 16 / 0 to 53 ms, under the rule. `LogRow` now compiles under the React Compiler
  (`log-row.compile.test.ts`), and the sheet and the form scan what is held only where they use it (a
  new entry's kinds, a sale's rows; #532): Edit entry 144 to 160 / 116 to 129 ms, still over. The
  spec also records, measured on #533's build: Delete entry 32 / 288 to 297 ms, the toast's Undo 56
  to 64 / 279 to 305 ms, Save with a changed amount 40 to 48 / 278 to 363 ms, and one keystroke in the
  amount with a live move stored 416 to 440 / 408 to 428 ms. A window of 48 was tried and not kept
  (2026-11-25, the repeats at once): Show all's longest task and opening Go to year measured as at
  100, and only the moves shortened (0 to 52 ms), while a Log of 49 to 100 transactions would page.
  The move line now runs the save and `movesLeftShort` only while a live move of a coin the save
  writes is dated on or after the earliest date it writes, since a move's shortfall reads only the
  entries dated on or before it (`moveShortLines`, #539; `form.move-gate.test.ts` counts both calls,
  and `form.move-gate.property.test.ts` checks its lines against the ungated ones). The session gate
  of 2026-11-26 (#537), measured the same way on a quiet machine, input / longest task at 6×. Main
  before, 903bd4314: Edit entry 176 to 216 / 140 to 181 ms, opening Go to year 32 / 128 to 147 ms,
  Delete entry 24 to 32 / 283 to 303 ms, the toast's Undo 56 to 64 / 290 to 294 ms, Save with a
  changed amount 48 / 308 to 314 ms, one keystroke with a live move stored 416 to 440 / 409 to 429 ms
  and one keystroke 32 to 40 / 0 ms. Main after #538 and #539, 1e2485f84: one keystroke with a live
  move stored 32 to 40 / 0 ms and one keystroke 32 to 40 / 0 ms, under the rule; Edit entry 176 to
  208 / 141 to 177 ms, opening Go to year 32 to 176 / 132 to 143 ms, Delete entry 32 / 296 to 335
  ms, the Undo 64 to 72 / 289 to 304 ms and Save 48 / 305 to 377 ms, over it (#538 changed neither
  the keystroke nor Edit entry). A profile of those inputs (#537's comment 7180595696) finds that a
  write (Delete, the Undo, Save) runs four long tasks in turn, the IndexedDB clone, the parse, the
  action's checks and the render, about half of the render being core's `transactions()` over every
  entry; that Edit entry is React mounting the sheet and the form (Base UI's Dialog and Field, 65 %),
  with Base UI's focus code 7 to 12 ms of its own; and that opening Go to year is Base UI's Select
  popup and floating-ui's measuring. Inside the measured window, Playwright's own locator resolution
  made a 75 to 101 ms task before the Delete and Undo clicks, and the spec's first run with the
  task before the input recorded (2026-11-26, a loaded machine) found one before Show older and Show
  newer entries too (123 and 210 ms, the longest task of both windows); the spec now waits on those
  four buttons with a trial click and clicks them by handle, so their click resolves no selector
  inside the window (the wait for the shown state after it still polls one, in short tasks), and
  the figures above for them were measured with the harness's task inside the window. The gate
  took one keystroke with a live move stored under the rule, with one caveat: the spec's move sits
  on the oldest entry's date
  (`apps/web/e2e/log-cap.spec.ts`), so the measured keystroke takes the gate's skipped path, and a
  keystroke on an entry dated on or before a later live move still runs the move line, unmeasured
  at the cap. The session gate of 2026-11-26 after #547 (10:09 to 10:12 UTC, a quiet machine, a
  forced web build, main b3e526191, two runs of three repeats), input / longest task at 6×: Show
  older entries 0 to 16 / 0 ms and Show newer entries 0 / 0 ms, which the click by handle freed of
  the harness's task; opening a row 40 to 48 / 0 ms, one keystroke in the amount 16 to 40 / 0 ms and
  Show all 16 to 24 / 0 ms. Those five stayed under half the rule in every repeat, so the spec
  asserts them (`ASSERTED`). Under the rule, though not under half in every repeat: closing the sheet
  24 to 56 / 0 ms, choosing the oldest year 24 to 56 / 0 to 74 ms, opening Go to year 16 to 24 / 0
  to 79 ms (the 79 ms a harness task before the input) and one keystroke with a live move stored
  16 to 40 / 0 ms (recorded by its own test). Edit entry measured 72 / 50 to 54 ms in five repeats
  and 168 / 136 ms in one; Delete entry 0 / 112 to 314 ms, the Undo 24 to 32 / 100 to 203 ms and
  Save 24 to 32 / 132 to 235 ms; the heading after 1.45 to 1.98 s (longest task before it 267 to
  486 ms), and after a reload with Show all stored a longest task to the heading of 267 to 358 ms.
  Over the rule still, which the stage audit decides (#22), since no cut under 300 lines brings any
  of them under it: Delete entry, the Undo and Save by their longest task, and Edit entry in one
  repeat of six. Decided at the stage audit (2026-12-04, #22's carry-over D8): M2 ships the inputs
  measured over the rule, with the figures of main 1e2485f84 above (Edit entry, opening Go to year,
  Delete entry, the Undo and Save), and an incremental Log in core and a lighter sheet go to M4
  (#755).
- The record page's file read at its caps (decided 2026-12-09, #770). The rule: at Chromium's CPU throttle of 6×, a
  read takes at most 2,000 ms from the input's change event to the result's first words, the lazy chunk's load
  included; each cap in `packages/app/src/features/record/site/limits.ts` is the largest size whose median of three
  stays within it. `apps/web/e2e/record-file-cap.spec.ts` reads Kraken ledgers of 250, 500, 1,000 and 2,000
  purchases and rewards-only ledgers of 5,000,000, 2,000,000 and 1,000,000 bytes, records each time as an
  annotation and asserts only that the read finished, so it runs only on request (`FILE_CAP=1` on the desktop
  project, the command in `CLAUDE.md`); a size over the cap needs a build with the cap raised. Measured on
  2026-12-09 on this machine, three repeats, medians: 327, 455, 591 and 1,068 ms for the purchases, 6,049, 1,175
  and 539 ms for the bytes. The caps: 2,000 purchases (`PAGE_MAX_PURCHASES`) and 2,000,000 bytes
  (`PAGE_FILE_MAX_BYTES`).
- An upstream outage may fail the production check. It measures what production serves: a 502 that
  reaches the browser is a fault people see, and `errors-in-console` names it. Since Portfolio's
  layout holds on that path (`lighthouse-vercel` run 40917845879 on a20d28d9, 2026-10-29, measured
  CLS up to 0.209 before it did), an outage leaves only that miss, and a production failure whose only
  misses trace to an upstream 5xx of `/api/history/*` or `/api/prices` is re-run once the endpoint
  answers 200; the re-run's result stands. Serving the last good copy during an outage would belong
  to a cache shared across instances, which is not built: the handler falls back to one memory store
  per instance (`apps/web/lib/server/shared-cache.ts`), since the owner answered no on @vercel/functions
  on 2026-10-30 (ADR-0045, corrections of 2026-12-04), and whether to use a runtime cache is M4's
  decision (#755).

## 5. Accessibility baseline

WCAG 2.2 AA. Visible focus everywhere; every control labelled; colour never the only cue (P/L carries
a sign, statuses carry text); `prefers-reduced-motion` respected (no movement, instant transitions);
`prefers-color-scheme` respected with a manual override; a chart is said in words and has a table
alternative (how: ADR-0022 with its corrections); dialogs trap focus and restore it; live regions for toasts and for the lines a form shows before Save (`docs/DESIGN.md` §6); the whole monthly loop
works with a keyboard and with a screen reader.

## 6. Security in code

Headers and CSP, secrets, dependencies and the supply chain: `docs/SECURITY.md` §4, §8 and §9. The
headers and the CSP are static (`apps/web/vercel.json`, written from the code by
`apps/web/scripts/vercel-config.ts`): a change to a header is a change to
`apps/web/lib/security` and a regenerated file, and `apps/web/lib/vercel-config.test.ts` fails
while the two differ. Server code (`apps/web/server`, `apps/web/lib/server`) imports
`server-only`; `packages/config/vite`'s guard fails a host build that pulls it into the browser.

## 7. Dependencies

The pins, the catalog and the install settings: `pnpm-workspace.yaml`; Renovate:
`docs/OWNER-SETUP.md` §2; the scanners and the accepted-advisory list: `docs/SECURITY.md` §9. A new
runtime dependency needs the sentence `CLAUDE.md` asks for.

## 8. Definition of done

A change is done when: the behaviour has tests at the right layers; the gate is green; the docs that
describe the changed thing are updated in the same PR (`docs/DOMAIN.md` for domain rules, an ADR for
a decision, `CLAUDE.md` for a command); copy passed the checklist; visuals were reviewed; it works on
a phone in light and dark; and nothing is left behind a TODO without an issue link.
