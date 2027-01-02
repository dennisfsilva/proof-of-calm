# Brief lessons

What M1 to M4 taught about briefing builders, reviewers and research agents in this repository,
one lesson per bullet, most with the PR or session that taught it. M1's and M2's were moved
verbatim from `docs/BUILD-PROMPT.md` on 2026-12-07 (ADR-0061), so a session reads them per branch
instead of at every orient. The planner searches this file for each branch's paths and kind of
change and quotes the lessons that match in the design note; a new lesson is added here, never to
the build prompt.

> 2026-12-27: a lesson that names the counted doors, the price page's three offers, gate 1, the
> questions of `docs/LEGAL.md` §6 or the ten rules of `docs/CONTENT-STYLE.md` §1 speaks of the
> direction of its day. Where one differs from `docs/PRODUCT.md`, `docs/BRAND.md`, `docs/UX.md` or
> ADR-0069, those win; what it says about method holds.

- Briefs for content copied from a document name CONTENT-STYLE §1 and §4 and "a value holds only the
  quotable fact" up front.
- A brief that edits one list in a shared JSON file names that list's key.
- A data file's first content read takes the whole file, and a reviewer recomputes every figure
  against its source, before the first fix round; later rounds read only the diff.
- A date proposed for a fact is checked like a figure: what happened on that day, in the source, not
  when the source was published.
- A check that a stricter gate backs may refuse too much and never emulates the stricter reader; it
  reports early, and its edge cases belong to that gate.
- A module's sentences are claims about the product, so the reviewer's fact check runs before counsel
  and brand, and a replacement wording gets the same check (#305: `No buy is due` carried the flaw of
  the line it replaced).
- A keyboard step on the iphone project walks with bounded presses and asserts only the press under
  test: Linux WebKit's Tab reaches links where the Windows and macOS builds' does not, and only CI shows
  it.
- A plan that adds a surface showing profile data first checks every instrument its lines cite against
  the profile's `sources`, so the gaps land in the content PR's first round (#325 needed a third round
  for four such instruments).
- A change to how the entry form reads each row's entry (the sale warning, the save, the session
  draft) tests a grouped Log edit with two and with three sales of one coin, one row cleared, and its
  design note says which entry each row's save takes (`rowEntries` in
  `packages/core/src/actions/rows.ts`: each row first keeps its own entry, then a row with none takes
  the first unused edited entry of its coin, else a fresh id): #358 needed a rework and two more
  review rounds for these cases.
- A brief for a branch that changes a screen names the visual-baseline rule: delete in the branch
  every baseline the change no longer matches, read from the e2e seed and the visual spec, and send
  new or updated ones to the owner (#369's first CI run failed on 14 baselines its brief never named).
- A property test that guards text at separators gets a generator brief naming the edge positions (a
  trigger at index 0, right after each separator, in runs, and a character that is both trigger and
  separator), listed as the property's examples: each review round of #207's fix found one such
  position, and the last held back the tax-year export (#383).
- A constraint on generated text is checked against every source of that text, the app's own messages
  and the profile's copied sentences alike (#33).
- A requirement handed to a reviewer is quoted from the design note, never paraphrased
  (dennisfsilva/proof-of-calm-archive#387). The other way too: a brief that relays a reviewer's
  judgment quotes what the reviewer proposed, not only the strings it cited. #777's fix brief read
  brand's "the planned strings with their years" as "keep the years", where brand had asked to add
  them, and that cost a review round (#778, 2026-12-07).
- A native form element on a screen the CSP specs open fails WebKit's hashed CSP (#33: a native select
  recorded a style-src-attr violation): use the ui components there, or run that CSP spec on the iphone
  project before the PR.
- A header line that describes a column is checked against the code that fills the column, not
  against the column's name. Two of #41's header lines described `purchase_costs_to_date` and
  `units_estimated` by their names. They missed costed `held` entries and the block-wide estimated
  flag. The fact check caught both after the words were written.
- A rule on when external data is final cites the vendor's documented publish time and cache. #40
  counted the close of 31 December as final from 00:00 UTC. CoinGecko publishes it at 00:10 UTC and
  caches the answer for 30 s, so #42 reworked it.
- A branch that changes what Today loads runs `lighthouse-branch.yml` before review, not only
  `node tools/size/today.ts`. today.ts counts Today's entry; Lighthouse counts every script the page
  loads. #52 passed the first (45,051 of 46,080 bytes) and failed the second (169,093 bytes over
  the script budget of `docs/ENGINEERING.md` §4). Since Today's code-splitting group lowered
  today.ts's figure, that Lighthouse run is what holds Today's scripts before a merge (§4 there).
  A branch that changes what Today runs at mount also reads that dispatch's performance median and
  total blocking time beside main's latest push run at a matched `environment.benchmarkIndex`, not
  only the script size. #52 passed its script budget and its review; only the dispatch showed
  Today's blocking time at 334 ms against main's 94 ms at the same runner speed (runs 42597401623
  and 42596180364).
- A module's `<PastPerformance />` ends its source line inside the paragraph, as
  `packages/content/learn/cycles.mdx` does. On a line of its own its `Risk disclosure` link fails
  the e2e matrix's touch-target check (#61's first CI run, 42631547433).
- A product claim in a module or message is checked in every state a person can be in, the hold
  phase included. #61 said the fall page shows "the next buy day", which it leaves out when no buy
  is ahead.
- A counsel read of a fix round is handed every changed copy file, `docs/LEGAL.md` included: on #69,
  counsel's read of the final delta used main's LEGAL and reported a §6 Q4 gap that the branch had already filled.
- A fact a module will quote is first trimmed to what its one cited source holds: #69's first read
  found 14 items in `e.scams` and 2 in `m.emergency-fund` that only the research report held.
- A design note for a save that is checked "no worse than before" names its edits as tests: one that
  keeps the units and the date, one that raises the units, one that moves the date and one that
  changes the coin. #81's move writer spent both its review rounds on two of them (an edit of only the
  note of a move that an earlier sale left short; an edit into another coin, measured against the old
  coin's excess), and its Log step moved to #87.
- A design note that sizes a new form counts its pure steps and its component apart, and plans them
  as two branches, the steps first, when together they pass the PR limit. #87's move form was noted
  at about 300 lines and built at 520 (steps 210, component 283, copy 27). It was split after the
  build, its steps used both review rounds, and the component waited for the next session.
- A copy fix that states what the core does is checked against every branch of the code it
  describes: everything matches, some of it does, nothing does. #87's short-source line said the
  Log counts a move's shortfall from units held elsewhere, while `matchLots` leaves it unmatched
  when only the destination holds other units; #93's fix said `matchLots` takes those units
  "exactly", false where it finds only some. Each claim cost a review round.
- A figure a form shows beside the core's matching reads the entries at the matching order's place
  on its date (purchases, then moves, then sales), never at the end of the date. #93's short-source
  line read a move's source at the end of its date and named a shortfall `matchLots` never takes
  when a sale at the source shared the move's date; `venueUnitsAtMove` now gives both the same
  figure.
- A refusal that names one entry is tested, from its design note on, in four cases before its words
  are written: the write worsens only that entry; the data was already short before the write (an
  import); only the count in total grows, not the one by date; the entry named is the one the write
  itself stores. #97's three review rounds each found one of these after the words existed: the
  first short step named instead of the one the write made worse, a later purchase said to cover an
  earlier move's fee, and a new move named as another move already in the Log.
- A form decides nothing its core save decides. A fix that refuses in the component before the
  core does is replaced by a save through the core, and a choice the form offers is read again
  inside the write, on the entries as stored. The no-source shortcut that fixed the move form's
  silent Save cost its branch two more review rounds (it refused an edit the core accepts and
  skipped the core's draft checks) and left a race for the next session (#98).
- A test of a choice that a save reads again inside the write writes as another tab would, through
  the stored plan (`planStore.write`), not through `services.domain.write`, which also updates this
  tab's snapshot. #100's race fix passed its same-tab test while another tab's write refused the
  Save with no field and no message on screen, and its second round reloads the stored entries
  before the refusal shows.
- A figure a line states about where the Log holds units is read from the source of the figures
  shown beside it (the move form's source cards, `venueUnitsAtMove`), never from the matching's
  takes: under global lots those sit where global sales left them. #108's round 0 found its
  outside-the-destination figure, read from the takes, contradicting the cards. A count that
  summarizes such lines elsewhere follows the same listing rule as the lines: the per-lot file's
  `feeAtDestination` header from #97 still counted a fee the global matching took at the
  destination while the Log held enough outside it, a move no line names, until #110.
- An e2e spec that makes the price history fail routes that failure before `seedPlan`. Seeding loads
  Today, whose red-day foot requests the history within milliseconds of the seed's return and keeps
  it in IndexedDB for 24 hours (`packages/app/src/lib/adapters/history-source.ts`), so a route added
  after the seed can come too late. #118's first CI run lost that race twice in
  `apps/web/e2e/this-fall.spec.ts` (run 43003072139), while `apps/web/e2e/layout-shift.spec.ts`'s 502
  test still routes after its seed.
- A function that makes untrusted text safe for a renderer (the content review job's pull-request
  body, rendered by GitHub's Markdown) never predicts the renderer's parse. Its output is safe under
  every reading, and from the first round its tests and its review render each hostile case through
  the real renderer (`gh api markdown -f mode=gfm`). Session 18's guard kept the agent's fences and
  code spans as trusted context, and each review round found a reading it had predicted wrongly: a
  fence closed by a list item, a code span split by a table cell, then the source URLs its escaping
  broke. The guard and the job moved to session 18b (#125).
- A skill that an agent runs for the owner is rehearsed once, by an agent following its text in dry
  mode, before the owner's first run. Session 18b's rehearsal of `/review-content` found ten gaps
  that no review of its code had shown: PDF sources its tools cannot read, a promise that off-list
  fetches are refused, bookkeeping fields with no place in the draft, an allowed tool the text
  forbids, and an example draft whose field does not exist (#136). Skills have their own rules file
  above tier 0 since (`.claude/rules/skills.md`), because a skill steers an agent with pre-approved
  tools under the owner's identity, and this one's text merged at tier 0 with no review agent before
  its rehearsal found those ten gaps. Each later rehearsal found new edge cases in the wording (ten
  in #141's, nine in #144's, eight in #150's (#152), none of them in the security model), so a rehearsal proves the wiring and the
  security model, and the owner's first real run is the gate for the remaining wording.
- When review rounds keep finding one more state of the same mechanism, stop and run an unanchored
  design check before the next round. Six review rounds of the content review's resume each found
  one more state; two blind designers found the root cause in #144: every review of a day shared
  one branch name, so finish guessed which pull request belonged to which review. Since #151
  (2026-11-12), each review takes its own name. #388's two design checks ended two more such runs
  of three rounds each, R7's reader and the review skill's list of a chart row's pins: both blind
  designers of each check reached the same design, and the review rounds of #390 and #391 drew no
  correctness finding (one wording finding from brand on #390's detail, confirmed by its test,
  2026-11-18).
- A test harness that copies an executable on Windows pays the antivirus scan of the copy on its
  first run. #147's fake gh, a copy of node.exe, took 27.6 s of a 30 s timeout cold in a fresh
  worktree and 1.7 to 7.9 s warm, while Linux CI never saw it: keep such a test's first run well
  under its timeout and run it once cold before reporting. #151 keeps one copy per node version in
  the temp folder and warms it in `beforeAll`, since a link to node.exe in Program Files fails with
  EPERM: 6.7 s cold and 6.1 s warm.
- A property test's local time is not CI's. CI runs the core's tests with coverage on a smaller
  runner, and fast-check draws a new seed each run. #178's import-plan properties took 3.6 s
  locally at 2,000 runs, passed on the pull request, then timed out at 20 s on main, at least 5.6
  times slower (#181). A brief asks for the worst time over several seeds under the full suite with
  coverage. It sets the run count and the timeout so that six times that worst stays under a third
  of the timeout. The core's default timeout is Vitest's 5 s; the content package's is 120 s since
  2026-12-28 (`packages/content/vitest.config.ts`), the tools package's and `apps/web`'s are 120 s,
  hooks included, since 2026-12-29 (`tools/vitest.config.ts`, `apps/web/vitest.config.ts`), and so is
  the ui package's for its unit tests since 2026-12-30: a walk over every px of 380 drawn records took
  0.3 s here and over 5 s on main after #999 (`packages/ui/vitest.config.ts`).
- A guard that limits what an agent's branch may change is checked against every required check that
  branch must pass. Session 18b's content review guard refused the baseline deletion that the
  required e2e-visual check needs after any change to text a screen shows; the integration read found
  it after the guard had merged (#137).
- A check that tells whether a change already landed on main reads the content or the record of the
  merge, never the patch. In #136, `git cherry` called a rebase-merged review unmerged whenever main
  had changed a line within 3 lines of the review's edit before the merge, because a patch-id
  includes its context lines. That was the fourth review round of the branch
  fix/review-finish-resume. #151 (2026-11-12) replaced that branch: finish now reads the PR's record
  first (`decide` in `tools/content-review/resume.ts`).
- A fix for a wiring bug is proven by a test that goes through the wiring: reverting the fixed line
  must fail a test. In #136, the rows branch's fix for a Learn module's review dates was tested only
  on the pure function it calls. Reverting the wiring line (the module branch of `changedLeaves` in
  `tools/content-review/propose.ts`) left all 57
  content-review tests green; a `finish --dry` test in `tools/content-review/propose.test.ts` now
  fails on that revert.
- A rule added to a skill's allowed-tools is the owner's own line: the auto-mode classifier refuses
  an agent's edit that widens what an agent may run without asking (Self-Modification). Session
  18e's `Bash(node tools/content-review/pdf.ts *)` was refused, so pdf.ts asks the owner on each
  run. Design a skill to work without a new pre-approval, and list any rule still wanted for the
  owner.
- A design check's reports go into the session issue or a dated research note on the day they are
  written. Session 18f's two blind designers' tables lived only in that session's transcripts, and
  18g recovered them from there for `docs/research/review-resume.md` (#150). A spike posts its
  measurements to its session issue as a comment as soon as they come back, so the sessions that
  need them read them there while its record waits for the owner (#767, 2026-12-08).
- A judge of a design check audits every stated reason at the line it cites, the planner's and the
  designers' alike. The Taxes module's check (#24, 2026-11-12) found 19 reasons false or partly
  false (`docs/research/tax-result-question.md` §8), among them the joiner mechanism the plan rested
  on, which no review of a branch would have reached before the code existed.
- A design check's judge reads the checks upstream of the rule under design. Both blind designers
  of #349's figures rules built a rounding step for chart rows that `drawdown-fall-not-whole`
  (`packages/content/src/validate.ts`) already keeps whole; only the judge found it (2026-11-17).
- A content-role path list is derived from every file that writes the copy, its fixtures and
  expected files included, never from where the copy is first seen. The two globs proposed for the
  tax-year export missed its fixtures, the core's expected files and its component, so its own
  review took them out again for a branch of their own (#24, 2026-11-13).
- A test that scans tracked files by a name pattern gets turbo inputs that hash its whole scan,
  derived from the same list. The export-copy-paths branch's test scanned every
  `tax-year` path outside `apps/web/e2e/` and `docs/`, while `tools/turbo.json` hashed only such
  paths under `packages/`. Each review round found one more place where a local run would replay a
  cached pass: the app fixtures folder in round 1, `apps/` in round 2. The branch waits with that
  finding (#159, 2026-11-13). It merged once the scan read only `packages/` from one list
  (`tools/lint/copy-paths-scan.ts`) that `tools/turbo/inputs.test.ts` probes (#166, 2026-11-13).
- A doc line that cites the pull request that builds it takes that PR's number at PR time: the next
  number from `gh api "repos/<owner>/<repo>/issues?state=all&per_page=1"`, checked after `gh pr
  create`. It never takes the session issue's number. #161's second review round found a ROADMAP
  line that cited #159 (2026-11-13).
- A design check of a matching walks each person through two imports as well as one: a shorter
  export first, then the whole file. The exchange import's check (#15) walked twelve people through
  one import each and settled the order of the plan's steps; the plan's first review round then
  found a hand-recorded purchase imported again, and its second a purchase dated before a `held`
  entry stored without the person's answer when the file came in two parts. The branch waits for
  an unanchored check of the order (#175, 2026-11-13).
- A design note that sizes a screen counts its sections, its alerts and its refusals apart from its
  copy, and a split it plans keeps each part true on main by itself. The exchange import's Settings
  branch was noted at about 245 lines and built at about 700, and it was split in three after the
  build. Its alerts could not merge alone. Until the preview rendered, they named a format the app
  could not yet import, a false statement about the software (LEGAL §3.9). So they shipped with the
  container, at 362 lines (#184, #185, 2026-11-13).
- A builder counts each commit subject before committing (`printf '%s' "<subject>" | wc -c`, where
  `§` counts as two bytes and `pnpm lint:commits` counts it as one character). Four builders of
  the exchange import pushed a 101-character subject. Each pushed branch then needed a re-cut by
  cherry-pick and a lease push that only the session may run (#183, #185, 2026-11-13).
- A screen that shows a choice the write reads again is also tested through the path by which
  another tab's write reaches this tab. `planStore.write` alone, as the lesson on a choice read
  again inside the write asks, leaves this tab's snapshot as it was. So the exchange import's tests passed, while a real second tab
  refreshed the preview silently and Import wrote it without the changed alert. The evaluator's
  two-tab run found it. The fix's tests drive a real `crossTabChannel` between two services over
  one `memoryPlanStore` (#188, 2026-11-13).
- A fixture whose counts a test pins is never extended for another branch's case; the new case
  gets its own synthetic file. The Kraken fold added five rows to the shared synthetic ledger, and
  the e2e spec's pinned "47 rows" and "7 entries" failed on every project until the rows moved to
  their own files (#189, 2026-11-13).
- A design note that puts a provider's name into the product's copy lists LEGAL §6 Q4's carve-out
  and the ADR that rules the naming among the files it changes. Counsel's first read of the Trade
  Republic screen marked every line that named Trade Republic a perimeter breach, because the
  carve-out named Kraken alone (#193, 2026-11-14).
- A change to what the core plans runs every story file of the feature it reaches, not only the
  stories the branch changed. The month rule's builders ran their own stories, and the exchange
  import's "Log Changed" story failed in all four story projects: under the new rule another coin's
  one-tap estimate no longer changed what the file adds, so the story's premise had moved
  (#196, 2026-11-14).
- A branch that widens a property's generator runs the whole affected property suite over seeds 1
  to 8 before review, and attributes a failure to main or to the branch before fixing it. The guards
  branch's early dates found, at one seed, a non-convergence in #196's step-2 fallback: a typed
  monthly buy fell back to its 3 days whenever its walk claimed nothing. Its fix then took the
  branch's second fix round (#197, 2026-11-14).
- A line that tells a person what to change in the Log, then to choose the file again, is proven by
  a test that makes the change to the stored entries and plans the file again, in every state the
  line can show: before the import, after the person imports first, and after a shorter export stored
  the purchase. Reasoning about the state missed each failure in session 22c (#197, 2026-11-14). The
  starting-amount line said to record a purchase the Log already counted. The still-late line named a
  month Record does not open. After the estimate line's date change, another hand entry took the
  purchase. #200's design check settled them on 2026-11-14: the starting-amount line names the
  purchases and asks for no change (#204); its instructions and the estimate line follow behind the
  plan-again check (#205); `replacesHint` was cut (#203); and the still-late line was cut. The same
  check then reasoned that importing first changes no claim of the delete sentence, and #203's first
  review round found it false: imported entries join a hand row by `transactionKey`, which holds no
  coin, and an imported sale changes which deletes the Log refuses. A design check's reason that
  drops one of these states is tested like the line itself.
- A fix that moves a rule into one shared function keeps each caller's guards, with a test for each.
  The first part of #205's starting-line instructions moved what an edit keeps from the Log's
  `keepUnchanged` into one core function, so the import's check would store an edit as the Log does.
  `keepUnchanged` gives a new transaction back as saved before its rule runs. The check's record path
  called the shared rule without that guard, and the second review round found a recorded fee
  dropped (2026-11-14).
- A cost bound is measured on the worst state the code allows at the bound, every capped list at
  its cap, and each figure names its state and its movement count in DOMAIN §9, which the test's
  comment points to. The estimate line's builder measured a state where no capped list was full,
  267 to 278 ms at 520 movements. Its review built 12 estimate rows over 12 sentence rows at the
  same 520 movements and measured 892 to 902 ms against §9's 600, which moved the bound to 400. The
  next round found the comment crediting 520 and 440 movements to a state that holds 432 (#210,
  2026-11-14).
- A rule about an entry the person taps is walked through every day the app offers the tap, and an
  instruction to type figures through every way the person can type them. Rule R was checked for a
  starting amount tapped on its purchase's day; the integration read found it tapped on a later buy
  day, where Today keeps offering it, claiming that day's monthly purchase. The starting line's
  change was checked with the date's summed figures, while the line lists each fill, so typing one
  fill's figures leaves the others out (#210, 2026-11-14).
- A rule that compares a date's summed amount with two targets is walked with the date cut on each
  side and with the targets in each order, and a property's precondition skips exactly the
  exception the documents state, each case pinned by a unit test. A lump's claim by its amount was
  decided with the cost of an export that ends inside the lump's date. The first review found one
  that begins inside it. The second found a starting amount below the monthly part, where part of a
  date passes the test the whole date fails, so a cut moves the claim to another date (#216,
  2026-11-14).
- A condition a document states for when two imports differ from one is derived by a property that
  runs both over the generator, not by walks. Three review rounds each found one more state of an
  export cut near a lump's date; the condition the next fix round was given, derived by hand, the
  property then refuted: a cut also moves another hand entry's claim and can leave out a purchase
  one import stores (#218, 2026-11-14).
- A design note's words for an order are checked against the implementation its design check
  measured, before the build. Rule G's note said a lump claims after the hand monthly buys, while the
  audit's scratch switch, which gave the note its figures, ordered a lump by date with the monthly
  buys that fall back to their 3 days. The fourth review round found a lump of 1 Sep claiming before
  an August buy of 400 typed 2 Sep: 1,600 against the rule's 1,700 (#223, 2026-11-15).
- A gate a design check sets on an amount is walked and measured at each boundary value, below, at
  and above it, before the build. Rule G's ratio gate, chosen by #221's design check and built in
  #223, was walked with a lump above and below its coin's monthly part. At the part it passed on
  every date, and the lump's walk began at a date an earlier import stored, stopped there, and left
  a date to a shorter export that the whole file's lump records. #223's runs and main's next two
  push runs passed; a docs-only pull request's run found it at a random seed (43674251573), and #227
  reworked it (2026-11-15).
- An oracle that recomputes a document's condition keys each claim by the role the condition
  names, and the condition names it. W2 said "the dates hand entries … claim", and #223's cut
  property keyed a claim by coin and date, so a hand sale's claim on a date with a purchase counted
  that purchase as doubled. The property held at 25 seeds, and main's push run after #227 failed at
  a random one, one world in 30,000. The code was right: #228 keyed the oracle by role, and W2 now
  says purchase dates (2026-11-15).
- A branch that changes `apps/web/scripts/build.ts`, `apps/web/src/sw.ts` or `packages/config/vite`
  runs `apps/web/e2e/pwa.spec.ts` and `apps/web/e2e/offline.spec.ts` on the desktop project before
  it hands back, since a development build or a worker that does not install fails only there.
  #234's first CI run failed there: Vite's `runnerImport` had set `NODE_ENV` to `development` for
  the client build (2026-11-15).
- A link to a feature, or a document sentence that describes it, lands in the branch that makes the
  feature live, never in an earlier branch of the same plan: each merged part is true on main by
  itself. #230's steps branch added the country pages' link "Show the date a purchase passes this
  holding rule" and LEGAL §4's and JURISDICTIONS §1's sentences on the tool's lines while the page
  had no tool (the island was the next branch); its second review round found the link promising a
  date the page does not give, and the branch waited for the next session (2026-11-15).

- A worker that keeps a value out of its cache keys also deletes the keys an earlier worker wrote.
  The earlier worker keeps control until the update is accepted or every tab it controls closes (the
  site pages never post SKIP_WAITING), and WebKit keeps a cache entry's first request URL on a later
  put of the same page. #245 kept the holding-date tool's fragment out of the `pages` keys; the
  integration read found a browser that the previous worker still controlled keeping the purchase
  date in a key after the update, and #247 deletes such keys when the worker activates (2026-11-15).
- A page with an empty native date field takes its WebKit baselines with the field masked: WebKit
  draws the day of the run into an empty `input type=date`, so the image fails the next day. The
  holding-date page's iphone pair was left out of #246 for this and moved to session 24
  (2026-11-15). The mask goes in with the page's matrix entry, before its first baseline renders:
  #683's `learn-simulator` entry had none, so #686 left the iphone pair out (2026-12-01).
- A scroll container on a prerendered page, which runs no client script, is always a focusable
  region named by its caption (`tabIndex` 0, `role="region"`, `aria-labelledby`): the UI kit's
  `Table` makes its wrapper focusable only after an effect measures the overflow, and that effect
  never runs there (`docs/DESIGN.md` §8). #250's falls table passed every project but zoom-125, where
  axe's scrollable-region-focusable failed in CI (2026-11-15).
- Counsel's wording goes through the banned-words lint (`pnpm validate:content`) before it reaches a
  builder's brief, and the session decides each refusal in the same brief: an allow-list entry with
  counsel's reason, or a fallback counsel rules on. On #250, "private key" and "deposit-guarantee"
  hit the ban list after counsel's first read, the builder fell back, and counsel's second read
  restored "private key" with an allow-list entry: one more fix round (2026-11-15).
- A design note that adds an e2e test names the projects its spec file runs on.
  `apps/web/playwright.config.ts` lists `site.spec.ts` in `requestOnly`, so it runs on the desktop
  project only, and #254's layout tests for zoom-125 and android-small would never have run there;
  its builder moved them to their own `apps/web/e2e/risk.spec.ts` (2026-11-15).
- A privacy notice's claim about what a request carries covers the transport as well as the
  payload. Counsel's first read of #255 found "These requests carry no plan, no entries, and no
  identifier" false twice: the history request names a coin of the plan, and the host receives each
  request's internet address. The notice now says the requests name at most a coin and a currency
  and carry no identifier that Proof of Calm sets (2026-11-15).
- A question left for the owner quotes both sides of the research it rests on. #255's first LEGAL §9
  question gave only research §4.4's "a free app arguably has no consumer transaction", and left out
  its course of publishing the RAL list and the complaints-book link from launch, with the footer
  link that brings; counsel's second read added both (2026-11-15).
- A ban-list rule for a language whose imperative is spelled like its subjunctive cannot be made
  exact by exceptions. Each pass a fix added for a needed sentence opened a hole the next review
  found (the subjunctive after "que", a word cap on a leading infinitive, "venda" before a figure),
  and two sentences it passed were refused by main. Such a rule refuses too much from the start, the
  needed sentences are reworded or allow-listed, and every pass a fix adds is checked against the
  sentences the previous head refused; the Portuguese ban list waits for its design check (#19,
  2026-11-15).
- A branch that adds a dynamic import emits chunks into both hosts' builds and into the worker's
  precache (`assets/**/*.{js,css,woff2}`), so it measures the precache and Today's bytes itself and
  keeps a hidden language's chunks out of the precache (`assets/messages/<locale>/`, #258). The
  content loaders in a language were split off #259 for this reason (2026-11-15).
- A size tool's file pattern is checked against every file the change adds that the pattern could
  match: `tools/size/today.ts` counted pt-PT's today chunk (1,444 bytes) as Today's until #258's fix
  round (2026-11-15).
- A fallback is tested through every value the boot derives from the decision, not only the one it
  resets. #258's first boot reset `html[lang]` and the registry but kept the provider and the
  services in pt-PT, so English text showed Portuguese dates; brand found it from the code, and a
  unit test and an e2e case that aborts the language's chunks now hold it (2026-11-15).
- A language added to the formats is evaluated on the narrow projects before any translation.
  pt-PT's dates pushed Log's entries table 2 px past the viewport at zoom-125 and cut the € off every
  amount, which `apps/web/e2e/language.spec.ts` (desktop and iphone only) could not see; the
  evaluator found it after #258 merged (2026-11-15).
- A layout that switches on a measured width and stores the width it measured goes stale with every
  input that width depends on. The pt-PT tables' fix stored the columns' width; its first review
  found that shorter rows never turned the table back, and its second that text which shrinks after
  the switch (a text-size change, a web font narrower than its fallback) leaves it stacked. Such a
  mechanism gets a design check before its second round; #268's check (two blind designers) chose a
  width measured afresh at every change with nothing stored, which #277 shipped (`docs/DESIGN.md` §8,
  `docs/research/narrow-tables.md`, 2026-11-16).
- When the test services take a fallback, a fix to that fallback turns red every test that relied on
  it. The test services load no rules for the Portuguese fixture plan, so #263's country-locale
  fallback changed 84 app tests' expected formats; a brief names that sweep when a fix changes what
  the test services default to (2026-11-15).
- A brief's expected format is checked against the ADR that owns the format before it reaches a
  builder. The brief for #264 asked for US-ordered template dates, while ADR-0023 decides that dates
  in copy follow the UI language; the builder's test built an en-US formatter by hand and passed, and
  only the evaluator showed the screen's `1 Jun 2028` (#267, 2026-11-16).
- A text a lint cuts into sentences is checked against every token the text can hold. #265 split
  sentences at a dot followed by a letter, and #264's placeholders hold dotted paths
  (`{date:sellWindow.opens}`), so an imperative before a placeholder and the asset after it fell
  into different sentences. The integration read found it. #274 reads a `{date:<field>}`
  placeholder as one word and counts the placeholders the app fills with units as asset names
  (`docs/CONTENT-STYLE.md` §2); counsel's judgment on a verb that opens an ICU branch in English
  moved to #269 (2026-11-16).
- An action a fallback offers is walked through the same failure. #262's offline toast offered
  Edit, whose sheet loads the namespace that had just failed; pressing it replaced Today with a load
  error, which only the evaluator's offline run showed (#266, 2026-11-16).
- ci.yml's push-to-main Lighthouse read the keyless CoinGecko API through `/api/prices`, and its 503
  failed `errors-in-console` on Today: twice on 2026-11-15, then on both attempts of run 43777047831
  on 2026-11-16, with the next push passing. A rerun is not a fix, and a red main stops the
  unattended chain; since #273 the local and branch runs answer the price and history API from
  fixtures (`docs/ENGINEERING.md` §4), and the deployment runs keep the live API (2026-11-16).
- A spec that boots in a language finds a control by that language's words, not by English. #277's
  layout spec opened Today's and Portfolio's tables by their English summaries in its pt-PT runs,
  which held only while those namespaces were untranslated, and #279 reads them from the merged
  message file (2026-11-16).
- A PR whose checks ran before a sibling's new spec merged is rerun on top of it before it merges,
  since strict is off. #276's and #278's green runs predated #277's spec (the integration read,
  2026-11-16).
- A story project in a second language needs plays that find elements without English names.
  #276's planned pt-PT story project failed 81 of 243 stories, and a render-and-axe-only run waited
  for #271 (2026-11-16). That run exists since session 28b (#742): pt-PT and German at both widths
  in light, plays skipped by `renderOnly` (`packages/config/vite/render-only.ts`); its one finding
  was learn's why-link story, whose English name missed the translated "Why?"
  (`label-content-name-mismatch`; 2026-12-04).
- A table's tab stop is derived again when anything inside it changes size. #277's first round
  dropped Table's observer and lost the stop when a nested `<details>` opened (2026-11-16).
- A probe that measures its box inside an auto-layout table cell measures its content. #277's nested
  chart table needed `w-0 min-w-full` to stack (2026-11-16).
- A translated text that a record names is approved per wording version, not per language. #278's
  guard keys the approved texts by `RISK_WORDING_VERSION` (the integration read, confirmed by a
  refuter, 2026-11-16).
- A fallback across a dynamic import is proven by an e2e case that aborts the chunk in the built
  app. Vitest has no preload helper, so a unit test never sees what a failed import gives its
  caller: the content loaders' fallback held in every unit test while the built app's import
  resolved to `undefined` (#281, #285); `apps/web/e2e/import-failure.spec.ts` holds the sites
  (2026-11-16).
- A narrow-project spec of a translation is read on CI's Linux Chromium before the translation is
  called fit. #278's pt-PT Portfolio passed at zoom-125 on Windows and scrolled sideways on CI (run
  43803113963, 2026-11-16).
- A branch's Lighthouse run on a slower runner is read against a page the branch does not touch on
  the same run. #277 measured Today at 117 ms against Plan's 68 ms, beside main's 70 against 31
  (2026-11-16).
- A layout fix found on a translation can move the English screen too. #278's `max-w-full` kept the
  English chart-range control in its column at zoom-125, where CI's fonts had put it 5 px past, so
  four English baselines changed (run 43809390983). The PR's own CI run is read for the English
  baselines of every screen a layout fix touches; those that no longer match are deleted in the PR,
  and the new ones are rendered after the merge (#282, 2026-11-16).
- A guard that widens what an agent's branch may change lands with the instructions that make the
  agent use it. The content review guard accepted overlay paths while the review-content skill still
  told the agent to fix or revert any validation failure, so CONTENT-OPS' new step was false on main;
  the guard waits in #270 with the skill's overlay step and its rehearsal (2026-11-16).
- A test helper that stands in for a hostile environment proves only the half it sets. A decoy
  `GIT_DIR` catches a git that inherits the environment, not one that drops its cwd, since a git
  without a cwd runs inside the same repository; the helper says which reverts it catches (#269's
  guard branch, round 2, 2026-11-16).
- A spec that checks that translated words differ from English checks each word on its own: a pair
  compared at once passed when one key reverted (#283, 2026-11-16).
- A check widened to catch one missed case is tested on the neighbours it now reads too. #270's
  decimals branch fixed a missed range (`12.2–48%`) by reading every figure before ` to ` or an
  unspaced dash as a percentage when one followed, so "Art. 33.1 to 28%" and "GBP 3,000 to 20%"
  were refused; the second review round found it, and the branch moved to #290 (2026-11-16).
- A wording that a content role proposes is checked against the code like the line it replaces.
  Brand's "que os tinha registados" in #288's first round said one entry recorded both the fee and
  the venue, which `defaultFee` and `lastVenue` take apart; the second round's reviewer and brand's
  own re-read found it (2026-11-16).
- A skill step that copies a figure from one file into another says in which file's number format
  it is written, and its rehearsal seeds a figure with a separator. #289's overlay step said "the
  English file's value", while a translation reads its own separators (`numberLocaleFor`: de-DE for
  Germany's pt-PT text); the rehearsal's integer seed could not show it, and the first review round
  did (2026-11-16).
- A layout spec of a translation checks each control's own box, not only the page's edge. #288's
  pt-PT Settings case passed while tab names ran into the next tab at zoom-125; the evaluator's
  `scrollWidth` against `clientWidth` per tab found it, and the fix moved to #290 (2026-11-16).
- A branch that adds the first import of a content folder checks `PRODUCT_FOLDERS` in
  `packages/config/dependency-cruiser.cjs`. #295's first build failed `product-reaches-only-product`,
  since `packages/content/i18n/` was not product content until a loader imported an overlay
  (2026-11-16).
- A test that must survive a content review pins structure with fixed literal fixtures, never a copy
  derived from the live data by `replace` and never a word a review may change. The semicolons
  branch's round 1 replaced `us.test.ts`'s word-for-word pin with an order check. Round 2 found its
  self-test built the reviewed copy from the live text, so a review that sets another year still
  fails `verify` (#294, 2026-11-16).
- A step that shows a translated text waits for it like the step that lists it. #295's summary
  showed the English template name for a resumed pt-PT draft while only the template step waited
  (2026-11-16).
- A width check of a control measures its widest state. #293's per-tab check found the selected
  "Detenção" 84 px in an 82 px tab at zoom-125. The evaluator's earlier report measured the
  unselected tab, where "repartição" was the widest word (2026-11-16).
- A translation shortened to fit a schema's length limit is checked field by field against its
  English before the content roles read it. #300's builder cut three strings to 240 characters and
  dropped "always" from mining's category B, "units" from the loss rule and a preamble's attribution;
  counsel's first read found all three (2026-11-16).
- Before the fix round applies a wording the session settled from the content roles, the round's
  reviewer checks it against the English, as it checks the text it replaces. #300's settled texts
  dropped "entre criptoativos" to keep a summary at 60 words and moved a comma that widened a
  condition; round 1's reviewer found both first. The noun counsel proposed for the declared sales in
  round 1 became its own finding in round 2 (2026-11-16).
- A scratch review that applies a full review's changes to a checkout, in the draft and the flipped
  state, finds the pins an audit misses, but only those its changes reach. #297's script found 44 and
  86 reds on main, and the reviewers still found pins on rule lengths, Italy's texts and source URLs
  it never changed; a review finding that names a change the script does not make extends the script
  (#297, 2026-11-16).
- A property test that checks every outcome was drawn runs that check at a fixed seed beside its
  random-seed property. 600 runs at a random seed missed an outcome at 2 of 30,000 seeds and turned a
  docs-only PR's CI red (#303, 2026-11-16).
- A test that drops a pin keeps the relation the pin held, and a relation that finds its sentences by
  a word list misses a rewording. #297's facts branch dropped two relations with their pins in round
  1 and, restored, read only sentences with five fall verbs in round 2 (#297, 2026-11-16).
- A relation that reads figures out of free text gets an unanchored design check before its build.
  #286's facts branch attributed each percent to a nearby coin. Round 1 found a bound dropped in a
  dated sentence and a figure placed before its coin attributed to the wrong coin. The check then
  moved the figures to a validator rule for the next session (2026-11-16).
- A branch that removes test pins lists, in its plan, every refusal and limit main holds in the files
  it changes. A content review changes values, never what a text may not say or how long it may be,
  so a refusal or a limit never needs to go. #286's facts branch took three builders and a second
  review round to restore refusals and a word cap that earlier commits had dropped with their pins,
  and round 2 still found one (2026-11-16).
- A `lang` mark goes on the element whose text is foreign, never on a wrapper that also holds the
  app's own lines. #312's module body wrapper marked the chart's controls and the official
  past-performance line English on a pt-PT screen. The mark is read from the loaded object whose
  text the element shows. Plan's general-profile line took its language from the rules and its text
  from the profile, and was wrong in both offline fallbacks (2026-11-16).
- Keep a relation in place of a literal pin only after running every mutation the pin refused and
  seeing the relation refuse each one; otherwise restore the pin. The Taxes examples' relation failed
  2 rounds on a verb outside its lists, swapped tax years, a negated condition and a figure matched
  inside a longer one (#287, 2026-11-17).
- A check's suggested fix is a value an author pastes, so its tests try edge values (a leading zero,
  three decimals) as well as the refusal. The grouped-figures check suggested `EUR 0125` for
  `EUR 0.125` (#287, 2026-11-17).
- An effect that starts a load after commit gets a cancelled flag its cleanup sets, a test under
  `<StrictMode>` and a test that unmounts while the load is pending (#287, 2026-11-17).
- A branch that drops test pins accounts for every test block of main's version of each file it
  changes, not only its refusals and limits, and restores by default. #316's first round found
  main's pins on fact values that literal examples quote, on claims about what screens show and on a
  module's `chart: none` dropped with nothing in their place, after a list of refusals and limits
  had passed (2026-11-17).
- A check's suggested fix is tested on every structure its reader can meet, not only on edge values:
  a group after the decimal mark, a range, and mixed marks in either order. Four rounds of the
  grouped-figures check each found one more shape whose suggestion changed the value, and the
  suggestion's scope went to a design check (#316, #318, 2026-11-17).
- A check of what a compiler reads, such as an element inside or outside code, compares the
  compiler's result, never a regex over the source. #316's code remover disagreed with the MDX
  compiler in both directions on fences and code spans, and the lesson above on emulating a stricter
  reader was not in its brief (2026-11-17).
- Before naming a new session, read the tracker's whole session list and take the next free letter
  (#287, 2026-11-17).
- A test branch whose relations keep failing review converges when re-cut on main: main's literal
  pins back, only the fields a content review sets dropped. #321 merged after one clean round, where
  nine rounds of relations since #297 had not (2026-11-17).
- A message's fix is a suggestion: its test applies the fix to the sentence and runs the check
  again, at the edges. The figures validator's fixes, added in a wording pass, were each refused
  again once applied, and the overlay check's fix for a translated figure picked an unrelated
  English figure in a sentence with two (#318, 2026-11-17).
- A check of the text a compiled page shows reads it per block, with default-ignorable characters
  removed. A soft hyphen or a zero-width space inside a word hid a banned phrase, and blocks joined
  into one spaced line read `Step 3` and `100` as 3100 (#318, 2026-11-17).
- A content role has no shell: its brief names a folder holding the branch's diff and its changed
  files, written right before the spawn. Every role briefed with git commands in #318 returned
  without reading the branch (2026-11-17).
- A design check of one function's suggestion names every function that prints a fix for the same
  figures. #318's judge settled `number-group`'s suggestion, and both rounds then found cases in the
  overlay check's fix, which the check did not cover (2026-11-17).
- A hook that keeps a load's result in a module-level map and reads it during render can freeze
  under the React Compiler, which caches a render's derived values on the hook's arguments; Vitest
  compiles without it, so such a fix is proven by an e2e case in the built app. #327's retry loaded
  the translation while the screen kept English (2026-11-17).
- A translation keeps its source's no-break spaces: a numeral and its unit or sign, and a date's
  parts, stay joined wherever English joins them, held by a test over the real files (CONTENT-STYLE
  §9). #326's first cut let `%` and `dias` wrap away from their figures and broke two dates across
  source lines (2026-11-17).
- A fact check of a translation reads who does what in each sentence: a verb without its subject
  takes the reader as its subject. #326's «os preços que lê» read as the person's prices, and «as
  moedas que detém» after the app as subject read as the app holding the coins (2026-11-17).
- A check that reads the words beside a figure meets one more sentence shape in each round: the
  review rounds of #316, #318 and #328 each found one more hedge or join (`Roughly, Solana fell
  97 %`, a numeral-led sentence joined to the one before). Before building such a check, settle a closed set of sentence shapes;
  otherwise land it with main's literal pins kept and remove pins in a later PR (#328, 2026-11-17).
  Kept pins do not stop the rounds: #343's module rules kept them and still met new forms in each
  round (round 1: code blocks, an open date and money trigger; round 2: years pooled per clause, a
  count beside a bound, a modifier on a row's figure, a widened year range), while the template
  rules' closed shapes drew no finding. So a section's figure sentences get closed shapes before
  their rules are built (#343, 2026-11-17). The module rules rebuilt on closed shapes from an
  unanchored design check drew no correctness finding in two review rounds (#354, 2026-11-17).
- A translation of a Learn module changes which language a screen in that language shows, so its
  branch searches the e2e specs for the module's `lang` attribute and its English title. #331's first CI
  run failed `apps/web/e2e/language.spec.ts`, which expected Cycles in English on a pt-PT screen
  (2026-11-17).
- A fix to what the dev server watches or imports is tested through a real dev
  server with the source broken mid-edit as well as changed. The second round of
  fix/learn-pt-section-ids found the translation dropped its English dependency while the English
  file failed to parse (#328, 2026-11-17).
- A fact that cites an exchange's price API carries its request window (Bitstamp's `limit` and
  `start`, Coinbase's `start` and `end`), and a series longer than one request says how the review
  reaches the rest (#332, #342, `docs/CONTENT-OPS.md` §7 and §8 step 1, 2026-11-17).
- A profile overlay translated under tight field limits gets a field-by-field fidelity check against
  its English before the content roles. The compressed fields of feat/pt-overlays-fr-it-nl dropped a
  condition («com essa carta» for "if you got that letter") and moved a deadline («a data da carta»
  for the date in the letter) (#328, 2026-11-17).
- A closed list holds for the shapes it lists, but the check that decides when the list applies
  stays open. In #334's second round the figures validator's whole-sentence shapes drew no
  finding, while the check that decides whether a sentence holds a percentage missed twice
  (`per cent` with a no-break space, then `15percent` and `15-percentage-point`). Brief that check
  as a closed list too: a sign, or the letters per and cent with any joiner, at a word start or
  after a digit. State in the requirement what it leaves out (#334, 2026-11-17).
- A check reads the text the app renders. When the checker's sentence or paragraph split differs
  from the renderer's, wording hides across the difference: in rounds 3 and 4 of #340, `\n \n` sat
  between "per" and "cent", then before an exact shape. Give the checker and the app one split, or
  refuse the input on which they disagree, before reviewing what the check closes (#340,
  2026-11-17). The same holds for a form the app formats: the check and the app read one
  definition. The template shapes accepted three percent joiners that the template step left
  unformatted, until #348 gave both `packages/content/src/percent-token.ts` (#343, 2026-11-17).
- A check fed through a script's argument is proven by a test of the script's real call that fails
  when the argument is dropped. #343's module rules could be unwired from `pnpm validate:content`
  with every test green (2026-11-17).
- A check that reads a compiled page reads every block kind the page shows, or refuses the kind.
  #343's module rules read paragraphs and headings and passed a figure in a fenced code block
  (2026-11-17). A container's visible marker counts too: #365's closed pt-PT chart section passed
  `1975. <a listed sentence>`, because the page reader kept an ordered list item's paragraph and
  dropped the number the page shows (2026-11-18).
- A branch with a rule of about 200 lines, a test list of about 60 rows and its docs goes to two
  builders from the start: the rule and its tests, then the docs and the checks. #354's first
  builder, briefed with all of it, stopped at its 120-turn limit with the docs, the checks and its
  report undone (2026-11-17).
- A skill clause that names a family of check codes is walked again through each code the family
  gains, by the integration read and a rehearsal. #353's figure clause, written for the template
  codes, merged before #354 added `figure-chart` and `figure-unstated`: a new chart row left the
  agent no edit its words allowed, and lowering a bound to a figure no source gives cleared three
  refusals at once (#357, 2026-11-17).
- A skill step that hands the owner a fix on the agent's branch is checked against CI's guard on
  that branch, by the rehearsal and the reviewer. #355's first wording of the translated-module rule
  told the owner to change a translated module's digits in a commit on the agent's branch, which the
  guard refuses as not content data (2026-11-17).
- A translated chart section is closed, never triggered in its language: each sentence is B, E or
  one its language lists, character for character. #355's pt-PT lists, walked against English's and
  both spelling norms, missed one more form in each of five rounds, and no list carries to the next
  language (#358, 2026-11-18).
- A rule that sets or keeps a mark so a pull request carries a note is walked through a run whose
  only outcome is that note. #355's mark rule left a removal-only run with nothing staged, so the
  finish refused and no pull request carried the note (2026-11-17).
- A walk is not a closure. A fix brief told to close a word list "as a class" by walking more forms
  (both spelling norms, then the cardinals' noun plurals) still met new forms in the next round
  (`undécuplo`, the `-á-` verb forms). After a list's second round, run the design check of the
  lesson on review rounds above before the next fix: #358's check closed the translated chart
  section instead of listing words (comments 6963962566 and 6964882009, 2026-11-18).
- Run a route that a skill hands the owner on main on a scratch main before the review; do not
  reason it. #358's FALLS route had the owner delete a data row that `cycles.test.ts`' whole-array
  comparison needs, and round 2 turned main red with it (comment 6964927489, 2026-11-18).
- A new check over profile text reuses its sibling checks' URL removal (`URL_IN_TEXT` in
  `packages/content/src/join-validate.ts`, which the percent and grouping checks import) from its
  first commit. #358's hyphen check flagged a figure inside a URL in round 2 (2026-11-18).
- Probe a design note's claim about where a browser breaks a line in Chromium and WebKit before the
  build. #358's D5 said a hyphen-minus range never breaks (UAX #14 LB25); the builder's probe found
  both engines break after it (S4, comment 6964566623, 2026-11-18).
- A limit relaxed in one schema is relaxed wherever the same field is parsed again. #367's joiners
  took two pt-PT fields to 241 and 242 characters of 240. The limit now skips U+2060, and the core's
  schema, which decodes the rules for the Learn holding tool, had to count the same way
  (2026-11-18).
- A list that repeats a table's column goes stale on the route that changes the column; derive it
  from the table. #366's Coinbase key list repeated `FALLS`' publishers and turned main red after a
  publisher change (2026-11-18).
- A builder counts each commit subject before it commits, since a pushed commit cannot be reworded
  under a builder's rules: two builders pushed 101-character subjects that the session re-cut by
  cherry-pick (#364, #366; 2026-11-18).
- A rehearsal gap that keeps main green moves to the next session with its proposed words; only a
  gap that turns main or the log pull request red holds the merge. #366's seventh rehearsal found
  three gaps after a scratch-main run and six rehearsals, each in a case the rehearsal before had
  not tested (2026-11-18).
- An English profile quotes its country's law in that law's language, so a check of the word beside
  a figure reads every language's list in every text. #372's first round found Portugal's English
  card holding `365 dias` with a plain space, which the English list could not read (2026-11-18).
- When a review round finds a fault in a line the branch did not change and main stays green, the
  finding moves to the next session and the branch merges; the round limit governs the branch's own
  change. #371's third round found two quoting paths that predate it (64a1906e, 6ef48c42), and they
  went to #370 (2026-11-18).
- A search that finds more also finds lines that hold the same word for another row, fact or
  series, so the rule that writes hits back says which hits belong to another row and stay as they
  are. #373's eighth rehearsal saw the log pull request turn red on `drops-noise.test.ts`'
  Bitstamp, fact q's series (2026-11-18).
- A builder briefed with a probe, a census, a rule, its tests, twenty data files and the docs
  reached its 120-turn limit before its report (#372's first builder); one message finished it. A
  data change of that size goes to a script the builder writes and reads back file by file, or to a
  second builder (2026-11-18).
- The Edit and Write tools can turn a typed `\uXXXX` escape into its character and can miss a raw
  invisible character in old text. A builder writes an escape or a joiner from a script that
  builds it with `chr()`, then checks the bytes with `od -c`. Two of #370's confirmed findings
  came from it: #376's two literal `\u00a7` and #375's ADR code span holding a raw U+00A0
  (2026-11-18).
- A pattern a skill hands an agent to type spells every invisible character as `\x{…}`. In #376's
  rehearsal the agent typed the joiner class's raw U+00A0 into the Grep tool as U+0020, and the
  search missed two pins (#370 comment 6971507531, 2026-11-18).
- An agent cannot type U+00A0 or U+202F: its Edit and Write tools write a typed one as U+0020,
  while U+2060 and U+034F arrive intact. A skill or brief that needs one in a file names the JSON
  escape `\u00a0`, keeps a module's edits clear of the line's U+00A0, and routes a fix that needs
  a typed one to a note for the owner. #399's first rehearsal failed its module case on this
  (#393 comment 6986113402, 2026-11-18).
- Describe a check's character class by what its code reads and where everything else goes, not by
  listing kinds of characters. The three review rounds of fix/module-count-join each found another
  class its prose misdescribed (format, default-ignorable, control), and the branch waited at the
  round limit (#377, 2026-11-18).
- Before removing a branch of a character class as dead, probe it with one character of every kind.
  Round 1 of fix/module-count-join dropped `\p{Cf}`, and U+0600, which the page keeps, proved it
  live (2026-11-18).
- Prose that restates how a shared reader treats characters fails at its corner cases. Round 4's fix
  on fix/module-count-join described how `paragraphsOf` collapses white space and missed its split
  at two line feeds. Name the reader and its file, and claim only what the check itself does (#377,
  2026-11-18).
- When a check's character class widens inside one global regex, probe the next pair: a pair that
  matches more can consume the part the next pair needs. #379 reads a pair's second part in a
  lookahead and pins a figure two pairs share (2026-11-18).
- A fix that routes one arm of a conditional through `printedText` can leave the other arm raw.
  Route the whole expression and test both arms (fix/printed-details, round 2; #377 comment
  6974076456).
- Brief a rehearsal to probe the builder's own `open` item. Probing the skill builder's out-of-scope
  note gave that builder's fix round its main change (#380, 2026-11-18).
- A rehearsal case that plants a defect the skill's own steps cannot put back ends in the finish's
  refusal of the plant, not in the skill's verdict. Plant only what an allowed edit can undo, or
  state the finish's expected refusal in the case's criterion. #399's second rehearsal ended this
  way (#393 comment 6986664960, 2026-11-18).
- For prose about a character class, brief the reviewer to probe one character of every general
  category and to report only a false sentence. With that brief, round 4's review of
  fix/module-count-join found one false sentence where each earlier round had found a new class
  (#377).
- A number a document states about the content is recomputed from the files, not taken from a
  probe's rows. #386's probe grouped 28 counts into 23 rows, and R7 first said 23 (2026-11-18).
- A check that reads a figure before a listed word is tested with a year and a date before each
  listed word, not only before unlisted ones. R7's first round read 2021 in "the 2017 and 2021
  cycles" as a count (#386, 2026-11-18).
- A closed list gets a test that fails when any one entry is cut. #385's month lists passed every
  test with 33 of their 36 months removed (2026-11-18).
- A check fed by a reader that drops default-ignorable characters cannot see a hidden break beside
  the words it keeps together. Make such a check refuse the reader's ignorable mark there, as R5
  does in the chart section. R7 reads each block's `written` text instead: a default-ignorable code
  point is part of its gap and never a letter beside a count or a noun, and one inside a count is
  refused (#390, 2026-11-18).
- A skill sentence that widens a rule from one case to every case is checked against each case in
  the files it names. "For a row of any coin" was false for 5 of the 9 chart rows
  (fix/review-note-forms, round 2, #381).
- A skill sentence that lists the tests pinning a value is false when a test it names pins only
  some of the values, or when a test it does not name pins one. fix/review-note-forms's list of a
  chart row's pins was wrong three review rounds in a row. First, tests it named pinned only some
  rows: in #381's round 2 it was `templates.test.ts` and the Cycles module's pins, the widened
  sentence of the lesson above. Then, twice, a test it did not name pinned a row: in #387's round 1
  it was `red-day.test.ts`, through `pastFalls`, and in #387's round 2 `template-figures.test.ts`
  and `template-step.test.tsx`, through the templates' explanation sentences. Make a skill
  describe the search its agent runs, every form the value is written in, and every place a copy
  of it lives. Give a list only as examples (#388, 2026-11-18).
- A check that matches on a transformed text judges every part of its pattern against the text as
  written: the gap, both word edges, and each class of character the transform drops. Three times
  on fix/r7-hidden-break, R7's view of the text missed a pair that main reports. Before review it
  was a soft hyphen inside a noun. In round 1 it was a zero-width space at a word edge in the front
  matter. In round 2 it was a default-ignorable that is itself a mark or a letter, such as U+FE0F,
  at an edge. Before the build, list each place a dropped character can sit (before, inside,
  between, after) and each general category it can have, and test each against the old verdict
  (#388, 2026-11-18).
- A test that answers some of a page's requests and leaves another to the live upstream passes or
  fails with the upstream. Answer every request the page makes, or abort it.
  `apps/web/e2e/portfolio.spec.ts`'s fixture-dates test answered `/api/prices` only; its coin chart
  drew from the live `/api/history`, and the chart's "Average cost" label made the average-cost
  locator match twice. It failed #390's pull request runs twice while #391's run passed it within
  the hour. #392 answers the history and reads each figure from its own `<dd>` or `<dt>`
  (2026-11-18).
- A search a skill hands its agent sets the Grep tool's `head_limit` to 0 when it can pass 250
  lines, the tool's default cut. One chart row's search returned 169 to 225 lines, and two rows
  about 335 (#391, 2026-11-18).
- A branch that changes the words of a page with visual baselines deletes that page's baselines in
  the same PR, and its brief names them. Builders run no e2e, so #403's first CI run failed all 14
  cookies comparisons over one changed sentence (2026-11-18).
- When one branch of a wave changes a shared default, a sibling branch's new tests can rest on the
  old one. #402 added two tests that took a `low` country suggestion's one tap, which #404 removed;
  the pre-PR check on #404's rebase caught both (2026-11-18). A brief that changes a default names
  the sibling branches' tests to check.
- Under Vercel's deploy cap a same-tree re-cut push retries a branch's preview. When the cap holds
  through a branch's review, a branch whose Vercel side another branch's preview checklist already
  proved merges on its preview cases run against a local `VERCEL_ENV=preview` build served by
  `tools/serve/vercel-local.ts` (#405 after #403's run 44389797339, 2026-11-18).
- Agents that each install a fresh worktree do not start their installs together: one installs and
  builds, and the others reuse its worktree. #271's pt-PT sweep ran
  `pnpm install --frozen-lockfile --offline` beside the changed-flows evaluator's, started in the same
  second; it stalled for about 40 minutes and the sweep walked no flow (2026-11-18).
- Vitest 5 keeps a persistent module cache (`fsModuleCache`, on by default, in the workspace root's
  node_modules, folder .vitest-cache): an unchanged test file kept its old `import.meta.glob` expansion,
  so #413's German files failed
  `packages/app/src/features/onboarding/model/disclosure.test.ts` locally while CI and fresh
  worktrees passed (2026-11-23). The app's unit project turns it off (`packages/app/vitest.config.ts`),
  at about 2 s more of a warm run; a package whose tests glob files it does not import turns it off too.
- A translation can be built before its ban rows land when the design check's judge leaves a
  runnable prototype of the final rule: #419's 139 German strings were checked against the D1
  judge's merged `findBanned` while the rule's own branch was still in review, and needed no change
  for it (2026-11-23).
- A fix that turns a rule off for one read first pins what that read alone refused. The German
  directive rule's first fix round let a Learn module's raw per-line read skip the German line rule
  to spare source wraps; the second review round found that read was the only one refusing German
  list items and headings (`- Kauft BTC jeden Monat`), since the joined read joins them into one
  line (#20, 2026-11-23).
- A document sentence that says when a line asks for a change is written from that line's own
  function, one assertion per state the line can be in, never from one example. The import's costs
  branch stated a tapped lump's line three times, and each review round found one more state: a lump
  at the monthly part gets the starting line, and that line shows only when its rule finds one date
  for every coin; `packages/core/src/import/exchange/plan-claims.test.ts` now pins each (#422,
  2026-11-23).
- A guard's reach over a second kind of movement is walked with an entry that guards nothing in the
  file and with cover that sits in another file. The sale guard took any later Coins added entry as
  its reach and counted only the file's own and the person's own entries as cover; two blind
  designers, the judge and three review rounds walked only Coins added entries that guarded the
  file's own purchases, and the integration read found a sale another file covers left out (#423,
  #425, 2026-11-23).
- A design check's judge runs the settled rule against the two-import properties at 25 seeds or
  more, not 8, when the rule reads a claim step 2 makes. #425's judge measured seeds 1 to 8; the
  build's 25-seed run found that a shorter export moves a one-tap lump's claim to another purchase,
  so the lump rule that counted the claimed units made two imports differ from one at seeds 13 and
  14, and it left the build for its own design check (#427, #424, 2026-11-23).
- A seed sweep counts only after a printed first world per seed shows that the seed changes what
  each property draws. Session 22l's builders set `fc.configureGlobal({ seed })` in a setup file and
  reported the exchange property files green at seeds 1 to 40, but the first world of
  `plan-remedy.property.test.ts`'s sentence property did not change with the seed; CI's random seeds
  then failed two of its properties, a gap open since #423 (#429, 2026-11-23).
- A property that asserts it reached a case fails at a seed that draws none. Before such a count is
  added, measure its minimum over 200 seeds; otherwise pin the case with a unit test, or run the
  count at a fixed seed as the lesson on every outcome says, and keep no reach count in a
  random-seed run. Session 22m's `carriedUnderHalf > 0` in `trade-republic.property.test.ts` failed
  at fast-check seed 167 (0 of 300 runs reached the case, about one CI run in 200) with nothing
  wrong in the code; 22n dropped it, and the unit tests "Nina, both buys in the earlier export" pin
  both worlds (#429, #424, #431, 2026-11-23).
- A rule that tells who wrote a record by a shared instant holds only while no other writer stamps
  that instant. Before such a rule is chosen, list every writer of the stamp and walk each; where
  the stored shape holds no provenance, state the cost instead. 22n's first fix told an import's
  tombstone from a hand delete by the import write's one `now`, but the Log's row edit
  (`saveTransaction`) also stamps the rows it keeps and the ones it drops with one `now`, so an
  estimate cleared from a Log row beside an imported buy passed as an import's (#431, 2026-11-23).
- A sentence that states when a function acts is checked against how each of its inputs is built,
  and against a property that draws every history the sentence names. 22o rewrote the cancelled
  line's documents from `carried()`'s condition as the session's brief gave it, but `left` in
  `packages/core/src/import/exchange/plan.ts` still holds the live estimates the same import
  replaces. The documents named a line the code never shows, and a month whose later estimate this
  import replaced stayed silent where one import keeps the earlier one live. The Trade Republic
  property drew only estimates that start live, so neither state could fail it (#432, #435,
  2026-11-23).
- An oracle's escape case quotes the condition the code documents, never a paraphrase of it. 22o's
  brief gave the Trade Republic property's second case as "a monthly buy of the coin that is not
  imported (the person's own record)", and two builders read it as hand entries only. The property
  then stopped twice on months that kept a live tap, which `carried()`'s doc comment already counts
  ("are all exchange-imported"), and each stop cost a builder round (#435, 2026-11-23).
- A property failure seen once in a check is hunted to its seed before the merge, on the branch and
  on main. 22q's hunt ran seeds 1 to 100 at 3,000 runs in four parallel lanes, in 18 minutes. Seed
  93 of the window property in `plan-claims.property.test.ts` fails at run 203 of its 300 on main as
  well: rule F's cost in a window that drops the file's earliest left-out purchase, which the
  property does not excuse. A world that rare (1 in 9,200) fails about one CI run in 100, and a
  25-seed sweep at 300 runs misses it (#435, #433, 2026-11-23).
- A clause read off one failing seed's world is checked against the shrunk world of every other
  failing seed before it is settled. Both of #433's blind designers wrote the lump-cut property's
  two-lump clause from seed 46's world (the doubled date's lump claims the cut date). The judge
  replayed seeds 190, 212 and 314: at seed 212 the lump stops its walk at the cut date's part
  instead, so the settled check reuses the test below the part (#441, 2026-11-24).
- A first world printed per seed skips the assert's `examples` and the entries' ids. Fast-check runs
  the examples first, so their hash is the same at every seed. `id()` numbered entries across every
  earlier run, shrink and seed of the process, so a sweep that looped seeds in one process drew
  other ids than fresh processes did, though never another outcome. The import's property
  arbitraries now restart `id()` for each draw (`restarted()` in
  `packages/core/test/exchange/plan-arbitraries.ts`; #441, 2026-11-24).
- A brief that asks one builder round for the build and its seed sweeps outruns the builder's 120
  turns. #441's first builder pushed all eight commits (nine tests, two properties, four doc
  passages) and stopped before its checks and its report. Under Remote Control it could not be
  resumed. A second builder checked the branch against the note, ran the sweeps and reported in 75
  tool calls. Brief such a branch as two rounds: the build, then the checks and the sweeps (#441,
  2026-11-24).
- A decision that removes one stored item to meet a legal test checks every other stored item
  against the same test before the plan is written. LEGAL §9 settled the outbox copy alone;
  counsel's read of #443 then found the random device identifier failed the same test, and a second
  storage branch (#444) followed inside the session (2026-11-24).
- Work the app does at open that the person does not need is best effort: a failure lets the open
  go ahead and the next open retries. #443 and #444 rejected the open when the cleanup failed, so a
  full disk would have locked the person out of their plan and its export; the integration read
  found it and its refuter's run showed the code before #443 loaded fine; the rework is
  fix/cleanup-never-blocks-open (2026-11-24).
- A test guard that must ignore known values in a text renders the text with neutral tokens in
  their place, and a placeholder check looks for its marker anywhere in a value. #255's first guard
  stripped the owner's values with a replace, so a one-character value blinded it, and an `[Owner:`
  fragment inside a longer value passed as filled (2026-11-24).
- A pull request that waits on the owner and falls far behind main is carried on a new branch with
  fast-forward pushes, and the session moves the pull request's branch once with a lease push.
  #255, 1,038 commits behind, took three builder rounds on feat/legal-drafts-rebased; the last
  rebase's builder handed back a local commit, checked by `git range-diff`, instead of pushing
  (2026-11-24).
- A reader that reads no tree keeps an uncertain line start inside its block, never a block end: an
  over-start at a lazy `3.` cut a form from its asset, since plainText drops the dot (D4, #421,
  2026-11-24).
- A rule whose word list a document also lists gets a test that reads the document's list and
  asserts each entry, so the two cannot part. The German separable row built `beihalten` while
  CONTENT-STYLE §2 listed `beibehalten`, and two review rounds passed it before a fresh review found
  it; `directive-de.test.ts` now reads §2's verbs (#449, 2026-11-24).
- A brief that hands a builder a design check judge's proposed sources asks it to run the package's
  typecheck and lint on them and to check each line against the note before it builds on them. D4's
  imported a helper that only the judge's harness exported and held an expression Biome refuses
  (#449, 2026-11-24).
- A wording a content role proposes is run against the rows the next branch adds before it is taken.
  Counsel's „… wird von keiner beaufsichtigt“ trips German's status rows, which D1's verdict had
  recorded, so #449 kept D1's „… unterliegt keiner Aufsicht“ and sent counsel's later
  „… keiner Finanzaufsicht“ to the branch that adds the rows (2026-11-24).
- A dedupe that pairs two reads' findings is a maximum matching, not a first fit, and its test runs
  the inputs in every order. The translated module read's first fit in block order let a short quote
  take the block finding a longer one needed, so one line was reported twice in a translation where
  English reports it once (D4's carry-over, 2026-11-24).
- A row that allows words between two of its parts says what a word may hold, in the code and in
  the document, and its tests put a hyphened compound and a number in the gap. The German
  registration row took up to three letter-only words, so „bei der BaFin als Krypto-Dienstleister
  registriert“ and „… seit 2024 registriert“ passed while CONTENT-STYLE §2 said "up to three words"
  (2026-11-24).
- A brief that takes a content role's wording for a length-capped field names the field's length
  and its limit. The Cycle plan's German `oneLine` and `explanation` sat at 193 of 200 and 1,196 of
  1,200 characters, so brand's longer wordings were cut down in the fix round and the next review
  reopened two of them (2026-11-24).
- A character class for a word in a ban-list pattern takes every character the style guide makes
  copy write inside a word, not only ASCII. C2's German gap word took U+002D only, so „bei der BaFin
  als 24‑Stunden‑Anbieter registriert“ with the no-break hyphen U+2011 (CONTENT-STYLE §4) passed,
  and the German gain join had the same gap (#455, 2026-11-24). A brief for such a pattern names
  those characters and asks for the same search across the file's other patterns.
- A namespace that one variant of a shared component reads loads with that variant, behind its own
  `lazy`, not in the loader every caller shares. The country forms' first build loaded `countries`
  in the "Why?" link's loader, so Today's links fetched a chunk their sheets never read, and failed
  with it (#457, 2026-11-24). A brief that adds a namespace lists each component that reads it and
  the screens that render each.
- A content role's judgment that changes only docs, a comment or a capped field within its limit is
  applied without another review round; only a code change goes back to the reviewer. Each round's
  roles proposed new wordings on the last round's (on C2: 9 in the first delta, 7 in the second), so
  a review round per wording pass would not end (#455, 2026-11-24).
- A test whose screen suggests a country or a language from the device (`deviceLocale()`: the time
  zone and the languages) stubs the device, as `onboarding-screen.test.tsx` does with its LISBON
  fixture. This machine's time zone is Europe/Lisbon and CI's runner is UTC, so the prototype
  import's country-step test passed here and failed in CI (#463, 2026-11-24).
- A branch that changes a lazy route's loader, or what a feature's index exports, runs
  `apps/web/e2e/chunk-reload.spec.ts` on one project. It compares the chunks the first screen and
  the changed screen load (the build's `apps/web/dist`). The plan barrel was Plan's dynamic entry
  and Onboarding's static import, so once both shared `lib/countries`, the bundler moved Plan's
  screen code into the chunk Onboarding loads, about 57 kB more minified script on its first visit
  (#463; ADR-0045's Deviations entry of 2026-11-24).
- A test that lists every position the code has asserts a rule the document states for every
  position ("each article may take one adjective"), contractions included. `docs/CONTENT-STYLE.md`
  §2 said so while the article inside `im` and `ins` took no adjective, and only the delta review
  found it (#462, 2026-11-24).
- A branch that moves an import between static and dynamic (a barrel's export, a loader, a route)
  runs `pnpm build` before it hands back: `pnpm check` builds nothing, and Rolldown's chunk-cycle
  check runs only in the build. The first loaders head passed the check and failed the build on the
  static cycle today, entry-sheet, today (26f, #469, 2026-11-24).
- Before a document says a word is never used on a screen, `git grep` the feature message files for
  it: a content role's "no shipped string uses it" is a claim to check, not a fact. The value chart's
  row said `Wertdiagramm` never stands on a screen, while `log.form.heldDate` writes it (26f,
  the German country forms branch, 2026-11-24).
- A pattern that refuses a name after a word ends the name at a letter boundary and keeps the name's
  own case: with the `i` flag and no boundary, `USA` also matches the start of `Usage` and
  `USAmerikaner` (26f, the country prose check, 2026-11-24).
- A guard whose first run on main may fail says in its brief what the builder does then: fix the
  offender with the pattern the guard enforces, or name an exception with its reason, so the branch
  grows with a reason instead of stopping. The loaders guard found four barrels (26f, #469,
  2026-11-24).
- A boundary added to a check's pattern after a name in an inflecting language comes after the
  name's case endings, and the fix's census compares every verdict with the base over the shipped
  texts and the test inputs: #473's letter boundary after `Niederlande` passed „in Niederlanden“,
  the dropped article the prose check exists to refuse, and only a third review round caught it.
- A builder's result reports each of the design note's "Tests first" items by name, with the test
  that holds it. #478's builder missed the design's control-names tab check, and only round 1 of
  the review found it, as a judgment (2026-11-24).
- A layout spec that finds a sentence by its lead matches the lead, a value and the words after it,
  since a sibling sentence can open the same way. #477's reviewed line and its set-up line both
  opened „Sie haben diesen Plan am“, and the strict-mode race failed 1 of 4 runs twice before the
  fix matched the lead, the date and the words after it (2026-11-24).
- When a content role's judgment on one branch states a rule, the session applies it to the
  sibling branches in the same round and writes it once, with its exceptions, in the owning
  document. Counsel's „die Regel …“, found on Onboarding (#476) and Settings (#478), also held for
  Plan (#477), and the `docs/CONTENT-STYLE.md` §10 row, first written without the early window and
  the term, drew a finding from the review, counsel, brand and the integration read in turn
  (2026-11-24).
- A design note names a fixture by its file, and the brief checks the file exists before relying on
  it. #484's design named a Bitvavo fixture of `apps/web/e2e/exchange-import.spec.ts`, which holds
  none; the builder used the core's synthetic Kraken ledger instead (2026-11-24).
- A counterexample a design gives for a guard is run on today's data before the brief names it.
  #485's `'sv'` was to show the collation guard bite, but no country name starts with an umlaut, so
  only `'haw'` reordered them (2026-11-24).
- When a fix round renames a label, the round rereads every sentence that quotes it. #484's
  „Ausgelassen“ became „Nicht importiert“, and `heldSales` then said „aus „Nicht importiert“
  importiert“, which only brand's delta read caught (2026-11-24).
- Branches that each add files to one shared registry build beside the branch that creates it: their
  first round adds only new files, so the rebase onto its merge stays clean, and their registry lines
  and tests come after the rebase. The first branch makes the shared tests and specs derive from the
  registry, so later branches leave them alone (#486, #490 to #493; 2026-11-25).
- Parallel copy branches in one language get one term read across all their files before review,
  and the first branch to merge records the terms in the glossary. Left to themselves, three
  builders wrote three German words for "medium confidence" (#486; 2026-11-25). Read before any
  builder translated (brand proposes, counsel reads the perimeter), it kept four module branches on
  one word per term (#497 to #500; 2026-11-25).
- A content role's wording runs against the lint before it is recorded as a rule. Counsel's cost
  row „über/unter dem investierten Betrag“ failed the German directive rule in a line that names an
  asset, and the glossary row had to change (#499; 2026-11-25).
- A shared helper that changes how a detail prints changes every reader promised to print alike.
  `printedMarks` made details spell a decomposed letter's marks by code point while the review
  table's `spellJoiners` did not, until both took one definition, `spellNamed` (#498; 2026-11-25).
- A review workflow's reviewer can hand back an empty list on a translation within two minutes; the
  delegated module read, with its figure-by-figure table, is the record that the figures were read
  (25, 118 and 22 figures on #497, #499 and #500; 2026-11-25); again on #507, where two branches
  came back empty in 118 s while counsel, brand and the figure read found two official texts, eight
  wordings and the register divergence (2026-11-25).
- A roadmap line that calls a language's build complete is checked against the earlier language's
  path to its native read. The sync of 2026-11-25 called German complete after its six module
  overlays while the site's messages, part of pt-PT's #401, had no plan, and only the sync's review
  found it (#502; 2026-11-25).
- A design note that predicts how a screen prints a figure is checked against the code before the
  test that pins it is written. D3's note expected a sheet's module text to keep its written „75 %“
  under a Portuguese plan, while a charted module joins its `N %` with the page's joiner on the
  route and in the sheet alike; the builder pinned the code's behaviour and the ADR-0023 reading
  says so (#505; 2026-11-25).
- A translated line that a document prescribes as an official text is checked against that
  document, never copied from an earlier translation of the same line. German Settings' About line
  had translated English's "can lose all their value" back (#478), the German site footer copied
  it, and only counsel's read found that `docs/CONTENT-STYLE.md` §10 prescribes MiCA's German
  (#507; 2026-11-25).
- A content role's proposal and the session's own wording note run against the glossary rows
  before a builder applies them. Brand's „die Haltefristen“ for every covered country (Spain,
  France and the Netherlands set no holding period) and a figure read's indefinite „Eine
  Steuerberatung“ (the accountant row says `Ihre Steuerberatung`) each took another round (#507;
  2026-11-25).
- A story whose play ends right after choosing an option lets the after-visit axe pass see the
  closing popup's focus guards. The language section's Chooses Portuguese failed twice on CI within
  20 minutes and passed on rerun; its play now waits for `[data-base-ui-focus-guard]` to leave, as
  country-section's choose helper did, and the onboarding country step had the same race (#509;
  2026-11-25).
- A test that reads a repository file outside its package adds that file to the package's turbo
  inputs and to `tools/turbo/inputs.test.ts`'s list in the same PR, reads through helpers such as
  `fromRepo` included. #504's `workflow-paths.test.ts` read `content-review.yml`, which the tools
  test task did not hash, and the fix found more unhashed reads, one of them through a helper
  (#510; 2026-11-25).
- A file a workflow reads from the deployed commit and a script it runs from its own commit skew on
  a dispatch from an older ref (`lighthouse-vercel.yml` reads `apps/web/lighthouserc.json` from the
  deployed commit and `tools/lighthouse/vercel.ts` from the workflow's): a filter in the script does
  not cover the file's new content until main carries the script, so the shared file stays safe by
  itself and a local-only setting goes in a layer the deployment path never reads (#514's first
  review round; 2026-11-25).
- An environment variable an opt-in test reads reaches the task only when turbo's `passThroughEnv`
  for that task names it (strict env mode strips the rest): a brief for one names that line and a
  `--list` check of the documented command (#516's first review round; 2026-11-25).
- A guard that counts a factory's calls stops guarding once a cache sits between the hook and the
  factory: a performance guard counts the call the fix removed, and the integration read runs the
  old shape against it (#516's guard after #515's cache, fixed in #518; 2026-11-25).
- Total blocking time sums each long task's time over 50 ms, so it grows faster than a runner slows:
  a margin is read from runs on a slower runner, never scaled from the budget (#517's review;
  2026-11-25).
- A measurement that asserts nothing runs opt-in, outside the default suite, with its command in
  `CLAUDE.md` (#516; 2026-11-25).
- A design check's fallback names the cost it rests on, and a miss is profiled before the fallback
  runs. #527's design note said "on a miss, set `LOG_WINDOW = 48`"; at 48, Show all's longest task
  (314–321 ms) and opening Go to year (172–197 ms) measured as at 100, since neither cost is the
  window's rows, while 48 made a Log of 49 to 100 transactions page, so the session set 100 back
  (#527; 2026-11-25).
- A baseline figure names the commit it was measured on, and a builder measures a control beside
  its change. #524's control, Show all at the cap, read 17–20 s against #516's 43–47 s, because #516
  measured on a branch whose last commit predates #515's formatter cache (#524; 2026-11-25).
- `--repeat-each=3` alone runs the cap's repeats on parallel Playwright workers, three throttled
  Chromium instances on one machine, so the gate adds `--workers=1`, forces the web build and runs
  main before and after the branches. #527's window moves read 82–95 ms in one measurement and up
  to 115 ms in the next (2026-11-25); on one worker main's Show older read 62–68 ms and Show newer
  55–86 ms, and four inputs listed over the 100 ms rule were under it (the gate of #533 and #532,
  2026-11-26). A figure within about a fifth of the rule is still measured again before it decides
  a constant.
- Paired `lighthouse-branch.yml` dispatches land on runners of different speed: one of #526's three
  pairs fell within 10 % of each other's benchmarkIndex (the others 16 % and 42 % apart), so a brief
  that needs a matched pair budgets three dispatches of each (#526; 2026-11-25).
- A change to a shared ui component is evaluated on every consumer, main against the branch, option
  by option. #527's bottom margin kept every Select's list above the phone tab bar and lost no
  option, but it lifted the lists opened by click about 60 px at 125 % text even far from the bar,
  which only the comparison showed (#527; 2026-11-25).
- A push during a GitHub incident can leave a pull request on its old head with no CI run: compare
  `gh api repos/<owner>/<repo>/pulls/<n> --jq .head.sha` with `git ls-remote origin <branch>`
  before reading its checks, and close and reopen the pull request to sync it (#527, GitHub's
  incident of 2026-11-25).
- A cut planned from a profile's figure is checked against the inclusive time of what the code
  calls before the branch is briefed. `packages/app/src/lib/adapters/idb/rows.ts`'s 10–15 ms in
  #515's profile was its own 1.1–1.6 ms
  plus zod's and core's cold first parse, which stays while zod validates every field, so the
  branch planned for it profiled, found nothing to cut and handed back without a commit (#528's
  comment 7177276862; 2026-11-25).
- A design check's judge walks each design in the browser on the branch it will build on, not on
  the designers' models. DC1's judge measured about 2,700 Select opens and found that neither
  report worked as written (one design's margins put a list that fell back onto its own trigger,
  the other kept a 47–61 px offset) and a height cap both had missed (#528, 2026-11-26).
- A confirmed finding and a design check's verdict on the same lines are built as one fix round on
  the first branch, not as a second branch after its merge: the Select margin branch's finding (a
  long list in mid-window sat 61 px off its trigger) was the mechanism DC1's verdict replaced, so
  its second round built the verdict and main never held the offset between two merges (#528,
  2026-11-26).
- A design check's judge runs in the browser every claim a design makes about a data path. DC-Q's
  judge ran designer A's claim that an import with no plan showing replaces, and found the entries
  recorded after the backup tombstoned on main, a silent loss no branch review had reached; the fix
  merged before the notice that sends people to that import (#540, #541; 2026-11-26).
- A fix that sends a case down another code path checks the invariants that path keeps for its
  usual inputs: #540's first review round found the add-missing path returning the file's skips
  beside the kept entries, and the result line leaving out what the path dropped (both confirmed;
  2026-11-26).
- A profile taken with on-stack replacement on can put a hot callee's samples in its caller's self
  time: the Log at the cap's profile read `transactions()` as `LogScreen`'s own time until a run
  with `--js-flags=--no-use-osr` gave them back (#537's comment 7180595696; 2026-11-26).
- A gate that skips work on a condition is measured on both of its sides: the Log at the cap seeds
  its move on the oldest entry's date, so the spec measured only the skipped path of #539's gate
  (2026-11-26).
- A measured window opens after the harness has resolved its locators: Playwright's `getByRole`
  made a 75–101 ms task inside the Log at the cap's window before the Delete and Undo clicks
  (2026-11-26).
- A measured window records the longest task that starts before its input, so the harness's own
  work in it is read, not inferred: the Log at the cap's first run with that figure found a
  123 and a 210 ms locator task before Show older and Show newer entries too, which the lesson
  above had named only for Delete and Undo (#547, 2026-11-26).
- A manifest or marketing capture rendered on Windows differs from the pinned Linux container in
  font metrics and in the native date field's order, so frame heights and the date field are
  judged on the container's render; a narrow screenshot's height is capped by Chrome's 2.3:1
  ratio, 828 CSS px at 360 wide (2026-11-26).
- A branch whose copy or images the content roles read gets them in the same pass as its first
  review, with its images rendered in the container first: the manifest screenshots' images were
  read only after two review rounds, and counsel's five and brand's nine findings then took a
  second fix round and moved the branch to the next session (#545); #550's copy went to counsel
  and brand beside its review, so one fix round covered brand's six findings (2026-11-26).
- A reserve is proved in the pinned container and against the wider-text layout tests, not on
  Windows: #553's Portfolio reserve passed locally, then CI's container wrapped the P/L row's Why?
  at zoom-125, and the widest form held to stop that overflowed the P/L's 91 px box in the German
  and pt-PT wider-text tests, so a widest form held as a minimum width must still fit the
  narrowest box (#553; 2026-11-26).
- A widest form that breaks anywhere fits its box by adding lines, and the baseline review reads the
  merged head's render, not an earlier round's record: #553's record expected the zoom-125 Why? to
  move right as on the other projects, from a render before its last round, and the re-rendered
  baselines showed an empty line under the P/L figure there instead (#558; 2026-11-26).
- A spec's file-level `launchOptions` reach every project, and a skip inside the test runs after
  the launch: Chromium's `--lang` flag stopped Linux WebKit before the iphone project could skip the
  manifest capture, while Windows WebKit took the flag, so only CI showed it (#559's first run); a
  file-level skip on the browser name runs before any launch. A branch carried across sessions
  without a pull request never meets the e2e matrix: that spec had run on two projects for three
  sessions (2026-11-26).
- Reduced motion shortens durations through the tokens, never by a `transition-duration` on every
  element: that gave each element that declares no transition a 1 ms one of `all`, so a tree shown by
  dropping `invisible` started a transition of the inherited `visibility` on every element inside
  it, and those inside a closed `<details>` never ended, failing the matrix's animation count on
  reduced-motion. #560 worked around it per frame; the root rule now sets only the animation and
  scroll lines, held by `packages/ui/test/reduced-motion.test.ts` and the Collapsible story "Shown
  again under reduced motion" (2026-11-26).
- A `fullPage` screenshot draws fixed layers at the scroll offset, so the skip link that waits above
  the viewport and the tab bar appear mid-page in the image. Read `document.activeElement`, `:focus`
  and the element's rectangle and take a viewport capture before calling an overlay a bug: 27f's
  "Skip to content" over Portfolio's ranges was the capture, not the page (#562's comment
  7191922099; 2026-11-26).
- A spec that holds requests to stage a retry holds only those that arrive after the press that
  starts it (a flag set right before the press), never every request after the n-th: requests
  answered before the screen's first read count too, and on the reduced-motion project they held the
  first read's own requests (#563; CI run 45822358259; 2026-11-26).
- Measure Today's application code (`node tools/size/today.ts`) on the branch's base before planning
  a change that adds to Today: DC-Q's 1,668-byte headroom was stale; main measured 46,019 of 46,080
  bytes and #566 left 48 (`docs/ENGINEERING.md` §4) (#562; 2026-11-26).
- A link that carries a query (`/settings?tab=data`) needs the hash host checked too: wouter's hash
  navigate kept the query on a later plain target until #565 (ADR-0045 Deviations of 2026-11-26)
  (#565; 2026-11-26).
- A change under `.claude/skills/` takes `.claude/rules/skills.md`'s tier 2 and its rehearsal,
  whatever else the branch touches: 19b's planner tiered the review skill's text as tier 0 by the
  docs rule, and the session corrected it before the build (#587; 2026-11-27).
- When a sweep across many tests runs in the same wave as a feature branch, the sweep's brief divides
  the files between them: 19b's synthetic-fixtures sweep and its close-basis branch both rewrote the
  falls test and the fall story, and the sweep handed those files back before review (#588, #589;
  2026-11-27).
- A near miss in a figures test sits one step from its datum, so a fixture whose datum moves takes
  its near misses along. #588's first round moved SOL's row from 97 % to 98 % and kept 96 %, which
  only a mutation check showed. A rule that also accepted one step below failed 3 of main's tests
  and none of the branch's (#588; 2026-11-27).
- A content change that sets a source's `accessed` date also moves the `lastReviewed` of its file or
  fact, since the validator refuses an `accessed` after the review date; the session's content PR
  says so, and the owner's merge confirms both (#577; 2026-11-27).
- An agent can work out figures from a private store while the wave before them is in review,
  writing only dates, percentages and ratios outside the repository: the builder then re-ran the
  agent's script, and the reviewer wrote its own, which matched every figure (#577; 2026-11-27).
- A change to a `packages/ui` component is a change to Today when Today imports it, as it does
  `ChartTable`: the planner measures Today's headroom on the base first (the #562 lesson above), and
  the builder runs `node tools/size/today.ts` after `pnpm --filter @proofofcalm/web build` before
  handing back, since `pnpm check` does not. A 13-line prop on `ChartTable` for Learn's falls table
  added 90 bytes to a main at 46,065 of 46,080, which only CI's e2e-build showed (#595; 2026-11-27).
- A caption takes its table's width, so a column that only some rows add can cut a scrolling
  table's caption at its box's edge while the main figure still fits: a check of such a table
  measures the caption's line boxes (a Range's client rects) as well as the figure's column (#595;
  2026-11-27).
- The session reads a screenshot's text as well as the evaluator: a zoom-125 run passed a Risk page
  caption whose coin list its own image showed cut, and the next brief, which asked for the caption
  read word by word and measured, got it right (#595; 2026-11-27).
- A check that guards another component's parsing is written from that parser's outputs, with a
  case one step from each branch of the check: the falls publisher guard followed the app's split on
  ` and ` shape by shape, and each of two review rounds found a shape it let through (brackets and
  quotes, then a name that is only "and") or a branch no case reached (#594; 2026-11-27).
- A builder checks each commit subject's length before the commit's first push, since the brief
  pushes after each step and the check's commit-subject step runs only at the end: a 101-character
  subject reached the remote, and only a re-cut pushed with the lease fixed it (#595; 2026-11-27).
- A feature that needs more from a shared component that Today imports, such as `ChartTable`, gets
  it from its own lazy chunk: a custom property set on the feature's wrapper and one rule in
  `globals.css` that reads it cost Today no byte. Set the property through the CSSOM after mount (a
  ref and `style.setProperty`), never with a `style` prop, when a public page prerenders the
  component: the prerendered HTML would carry a `style` attribute that the hashed `style-src`
  refuses with a console error, as the public Learn page's falls chart would have once its rows
  mixed bases. With `var()` a duplicate fallback declaration never applies, so say what a browser
  without the syntax shows (#595; 2026-11-27).
- A guard in which each of two review rounds found a gap is rebuilt as an allow-list of what the
  guarded parser reads whole, with a case one step from each clause and a mutation pass that weakens
  each clause in turn, its table in the PR. The falls publisher guard's third round, on such a
  grammar, found nothing (#598; 2026-11-27).
- A design note that sizes a screen counts the copy it adds in all three hand-written languages, in
  full: the simulator's result branch was noted without its copy and built at 424 lines, so it
  opened as two pull requests, split by commits, the second of which rebased clean once the first
  merged (#606, #607; 2026-11-27).
- A builder checks each spacing class against the tokens `packages/ui/src/styles/theme.css`
  defines: `gap-stack-2xs` matched none, so the simulator's figures had no gap and no lint caught
  it; brand found it, and a story step that reads the computed gap proves the fix (#607; 2026-11-27).
- The pre-PR hook's check fails on load-sensitive tests while builders run suites on this machine,
  so a session opens pull requests between builder runs and retries once after the load drops: #605
  sized the daily job's cases, and the app's and two more tools files, a carry-over, were sized from
  their worst under load in #611 (#605, #611; 2026-11-27).
- The pre-PR hook reads its command literally, so a body file named through a shell variable, or a
  branch switch that fails in the same command, fails it: one `gh pr create` per call with the
  literal body path, after the switch in its own call (#604; 2026-11-27).
- A workflow builder that ends without its schema report, as two did at about 140 tool uses, may
  have pushed commits that never passed the check: run `pnpm check` on its head before cutting a
  branch from it, since one cut so carried two Biome errors and a German wording the content
  validator refuses (#612; 2026-11-27).
- A design note that adds a second-level lazy screen reusing components the first-level screens
  share measures Today before building: Rolldown splits those modules into new shared chunks, and
  each adds a path to Today's entry preload list, 60 bytes for four (2026-11-27); since automatic
  shared chunks are named by their hash alone, the simulator screen's four new chunks added 6 bytes
  locally (`docs/ENGINEERING.md` §4; #618, #619; 2026-11-30).
- A reviewed branch that must move onto a newer main is re-cut by cherry-pick onto a new branch
  name, so no builder force-pushes; the next review round's base is the cherry-pick of the last
  reviewed head, and `git diff <old head> <its cherry-pick>` shows what the re-cut changed (#619;
  2026-11-30).
- The stories job can lose packages/app's browser page (`VITEST_BROWSER_CONNECTION_CLOSED`,
  `[birpc] rpc is closed`) before its last files run: 242 of 260 files in #618's run 46395544348
  (numbers-step), 255 of 260 in main's run 46399441555 (coins-step), 250 of 264 in run 46561248188
  (template-step) and 257 of 264 in #649's run 46587512931, attempt 3 (learn's why-link). Not the
  dependency optimiser: cold runs with `DEBUG=vite:deps` of the onboarding stories and of both whole
  suites logged "the scanner found every used dependency" for each project and no new dependency or
  reload, and none of the failed logs holds the optimiser's warning. Not the two packages
  overlapping: turbo's output shows packages/ui done about 110 s before app lost its page each time
  (10:00:31 then 10:02:23, 10:25:07 then 10:27:02, 02:30:16 then 02:32:19). Not shared memory: the
  stories container runs with `--ipc=host --init`. Fewer pages did not help: Vitest's `maxWorkers`
  bounds both the browser instances and the pages they share, and its default is the cores less one
  (three on CI's four cores); pinned to four cores and cold, three pages peaked at 4.0 GB of Chromium
  working set (largest renderer 984 MB) and two at 2.4 GB (largest 1,163 MB), far from the runner's
  16 GB, and a cap of two in CI lost the page on #649's own second rerun, so it was dropped. If it
  recurs, rerun the failed job once, and capture what closes the page (a renderer crash or a
  navigation) on the next failure before changing the run (2026-12-01). The job keeps that capture:
  its summary step prints one line (each log's size, the memory samples, `oom_kill` before and
  after, the lines matching an exit, a crash or a navigation), and a failed attempt uploads the
  folder as the artefact `stories-browser-log-<attempt>`: `browser-app.log` in the folders app-1
  to app-4, one per quarter of packages/app's run (each launch of its story browsers
  with its pid, their stderr and how each process exited, from Playwright's `pw:browser` channel;
  `STORIES_BROWSER_LOG` in `packages/app/vitest.config.ts`), and `memory.log` (the container's
  memory, its OOM kills and the five largest processes every 5 s). The third record changed the run
  (2026-12-03): in #714's run 46927075544, attempt 1, the container's memory peaked at 12.53 GB at
  16:38:36 while packages/ui and packages/app ran side by side, Vitest's main thread grew from 2.41
  to 2.90 GB, and three browsers exited with code 0 at 16:40:55 with `oom_kill=0` in all 41 samples;
  every loss came late, at 242 to 257 of 260 to 264 files. The stories job now runs packages/ui's
  stories alone, then packages/app's in two halves of 132 files each, one after the other (Vitest's
  `--shard=1/2` and `--shard=2/2`, which split the files, not the tests; the header of
  `.github/workflows/ci.yml`), so no run nears the earliest loss and the two packages never overlap.
  The halves became quarters of 132 files each (`--shard=1/4` to `--shard=4/4`, log folders app-1
  to app-4) when the pt-PT and German projects joined (#742; 2026-12-04).
- Builders run in a Workflow hit their 120-turn cap without their JSON report twice in one session
  (wave 2's two builders), though their briefs said to stop at turn 80: give a single branch to an
  Agent-tool builder instead, which one SendMessage resumes and which then reports (#578;
  2026-11-30).
- A copy rule a content role proposes is checked against the whole list it will meet: a case-blind
  "name a coin once" rule, fine for 26 coins, made "Stable is in your plan." read as reassurance once
  101 coins entered, so the rule became an exact match (#628; 2026-11-30).
- A catalogue that grows makes new whole-word guards: Bitget Token's ticker BGB matched the German
  civil code's abbreviation in Germany's rule on the holding-date page, and the manifest-capture spec
  failed in CI. Before a data PR adds names or tickers, search the product's own content for them
  (#628; 2026-11-30).
- The integration read runs before the data PR that activates the merged code paths, not after it:
  here it found the plan coin's identity, the price precision and Kraken's held codes while the first
  review was still open, so their fixes or carry-overs came first (#626, #627; 2026-11-30).
- Today's size gate (`tools/size/today.ts`) compresses at brotli quality 3, whose noise (sd about 18
  counted bytes; real edits read from −30 to +83) exceeds the headroom: measure a branch's Today cost
  against a base built in the same worktree, at q5, q9 and q11 beside the tool's figure, and never
  reshape code to move the q3 draw (#627's judge, comment 7289213479; #633 read 46,097 on CI;
  2026-11-30).
- An entry chunk's file name changes whenever a lazy chunk it lists changes, so an unchanged name
  proves nothing: "no new code in Today's entry" is proven by the entry being byte-identical once
  chunk names are normalised (#632, #634; 2026-11-30).
- A core module that only lazy screens import stays out of Today's entry chunk even though the core
  barrel re-exports it: the chunk report lists only the modules Today uses (this corrects #627's §5).
  Moving the significant-figure helpers and `percentOf` into `money/significant.ts` saved 130 bytes
  on CI (#638; 2026-12-01).
- A Bitstamp pair's identity was not enough: the readers stored a quiet day's repeated close. The
  no-trade rule leaves a day without trades out on both exchanges (ADR-0036's Reading of 2026-12-01,
  "a day without trades has no close"), so the 14-day condition for a hand-written pair lapsed.
  Check a source's quiet-day behaviour (volume or trade count) before storing its candles (#640;
  2026-12-01).
- CI's local Lighthouse asserts /log's LCP at 2,500 ms and main read 2,453 ms (run 46554743465), and
  Lighthouse runs only on push to main, so a branch that adds to /log's or the price path's loads
  dispatches `lighthouse-branch.yml` before it merges (#638, #641; 2026-12-01). Loading the Log's
  entry and move sheets on first tap (#648) brought /log's median LCP to 2,138 ms (lighthouse-branch
  run 46585309157), a margin of 362 ms (2026-12-01). That margin was Lighthouse 12's. Since
  2026-12-29 Lighthouse 13 simulates a higher LCP on the seeded screens, Portfolio and Log have far
  less left, and an older LCP does not compare (`docs/ENGINEERING.md` §4).
- A refresh that joins a request already in flight can carry the old pay currency: an action that
  changes the plan's currency refreshes again once that request settles, in the lazy action rather
  than in the services of Today's entry (#639; 2026-12-01).
- Two branches that both append a Reading to one ADR conflict, and the second needs a rebase; a
  Reading names the one it builds on by its date and title rather than "above" (#640, #641;
  2026-12-01).
- A test that pins a whole list (the core barrel's export names in `money/significant.test.ts`,
  #638) fails in every commit that adds to the list without editing the pin: #641's new export and
  its pin edit were separate commits, so three commits on main fail that test, which misleads a
  bisect. A pin checks a subset (`expect.arrayContaining`), and a commit that changes a pinned list
  edits the pin in the same commit (2026-12-01). The core barrel's pin is one now: its list is the
  floor of names the barrel keeps, and a new export passes it unedited (#647; 2026-12-01).
- A rule that decides which side of an import a stored entry belongs to cannot read it from a field
  either side can edit. Add missing's month rule took a monthly buy here as the file's by id, and a
  buy moved here to another month doubled that month; then by id and month, and a buy moved in the
  file dropped another coin's buy for the month it left. Each review round found the other side's
  edit, so such a rule gets a design check over edits on both sides before its build (#654, #658;
  2026-12-01).
- A gate a session writes for the next one names the line each premise rests on. 20g's gate for 20h
  said the page reader gives every purchase a fresh id; the reader keeps a page's `p…` ids
  (`packages/core/src/import/prototype.ts`), so the page repair needed only tests and two sentences,
  and the design check's time went to the defects its designers found instead (#654; 2026-12-01).
- An integration finding whose expected result contradicts the document that owns the rule is a
  question for that rule, not a defect. 20h's integrator expected a page's lower-case guess (ETC as
  `etc`) not to join; the page writes that guess into the file and DOMAIN §3.13 says such a coin
  joins, so its refuter refuted it and the cost went to the owner's decisions (#597) (#654;
  2026-12-01).
- The Proven-by items a session writes for a matching rule are checked against each other before
  the build. #658 asked both that a shorter export, then the whole file, end as the whole file once,
  and that no month hold a second live monthly buy of one coin. The judge's runs shrank the
  planner's failures of the first and the blind designer's failures of the second to one two-row
  world (a buy moved here and a buy moved in the file are the same stored state), so no rule meets
  both, and the design check reworded them before the build (#658; 2026-12-01).
- A property of two imports draws every piece of state the first import writes, and its oracle
  excuses only the world the owning document names. The month rule's two-import property drew
  entries only, and the first review round found a skip that a device with no plan takes from the
  shorter export's plan; the fix then excused such a skip on every device, and the second round's
  mutant (a device with a plan merging the file's skips) passed all ten backup properties. Each
  excuse in an oracle is run against a mutant it must not hide (#658; 2026-12-01).
- A new zod schema goes in a module Today does not import, because Rollup keeps the module-level
  schema calls of a module it includes, read or not: #692's rate schemas in
  `packages/core/src/schema/prices.ts` added 90 bytes to Today's chunks, and a helper Today shares
  keeps the shape it had, since a date-getter argument cost 29 of them (2026-12-02).
- A line that names a set of the log's coins takes them from the live entries' coins, not from
  `coinsWithEntries`, which starts from every plan coin, and not from all entries, which keep deleted
  ones: the files build their rows from live entries only. 20m's wave 2 named a deleted coin and a plan
  coin never logged on the Settings line before its reviewer caught both (rounds 1 and 2 of
  the branch feat/tax-year-csv-on; #670; 2026-12-02).
- A date shown as how far several coins' data reaches says which bound it is: the earliest last close
  among them is a lower bound ("to at least"), never "dated up to", since the file still uses a later
  close for a coin whose series goes on (20m's wave 2, round 1; #670; 2026-12-02).
- `packages/data` matches no `.claude/rules` path, so a change there would take tier 1 by default. A
  session holds a change to the publish switch or to the dataset to tier 2 and names its proof: the
  dataset and switch tests, and the Reading a flag cites (20m's D10, #670; 2026-12-02).
- A docs sync's CHANGELOG bullet is copy a person reads, so counsel and brand read it before the sync
  opens (`.claude/rules/docs.md`), and the docs-keeper's brief quotes the shipped strings the bullet
  sums up, so a bound or a claim stays as the screen states it: 20s's docs-keeper wrote "up to which
  date" for the Settings line's lower bound, and brand found 3 voice findings in the bullet
  (CONTENT-STYLE §1 rules 4, 9 and 10; #700; 2026-12-02).
- A rule that follows the Log form's date reads the date its fills were made for, never only the date
  the input shows, since a cleared or partly typed date reaches the form as `''`. 20n's close fill met
  one more path through that state in each review round: a close kept as if typed after a clear, then
  an amount derived from a close while the date stood cleared (rounds 1 and 2 of the branch
  feat/entry-price-by-date; #671, #706). Such a rule gets a property test over edit sequences, with
  dates cleared and partly typed, before its first review (2026-12-02).
- An import that adds a module to a second lazy chunk splits that module into a chunk of its own, and
  each new chunk's name lands in Today's entry preload map: 20n's branch A grew Today by 37 bytes
  through `publish.ts` and the catalogue, and came back to main's chunk set once both reads moved
  inside the lazy closes module (#671). A builder that adds an import builds main and the branch side
  by side and compares their chunk lists, not only the bytes (2026-12-02).
- A property that holds a fill's rules is run against mutants of the code before the first review,
  each reverted fix and each guard dropped, and every mutant fails on an explicit example. 20t's first
  property over the Log form's close fill passed a mutant that dropped the `kept` guard, since no rule
  said the opening day's fill runs, and that path was round 3's confirmed finding; round 4's property
  killed ten mutants of `dated.ts` (#708; 2026-12-02).
- An e2e assertion on an en-GB date in September matches `Sept?`: Linux Chromium in CI writes `Sept`
  where the Windows and macOS builds write `Sep`. A branch carried across sessions without a pull
  request has not met CI's e2e run, and #708's first run failed its own new test on every project for
  this (run 46886006866; 2026-12-02).
- A label change searches the specs, stories and tests for the label's message key and the helpers
  that read it, not only for its English words: 20u's first builder on the late card searched for
  `Bought as planned` and missed `import-failure.spec.ts`, which finds the button through
  `today.action.asPlanned`, round 1's confirmed finding (#712; 2026-12-02).
- An e2e assertion on a sentence that a select over the form's state words asserts the state the test
  has reached at that line: #711's euro test expected the close line's `all` units clause right after
  the date fill, before any cost was typed, where the form rightly said `other`, and CI's first run
  failed it on every project (run 46905827234). A builder who cannot run the e2e suite reads each such
  assertion beside the unit test that walks the same states, and names it as one CI runs first
  (2026-12-02).
- A random-seed property failure on a pull request that changes none of the property's package is
  main's: the session reruns that pull request's failed job once, and a fix branch pins the seed's
  world as an example before anything else, failing first. #712's run 46914954395 met the lump-cut
  property's fourth such world, where the code was right and the model was not (2026-12-02).
- A property over a form's openings closes the form and opens it again with the live price moved,
  since only then does a draft that keeps a filled price as the person's own show: #712's dated
  opening kept the live price it brought back on today as typed, and its tests and property held the
  live price still between openings. The integration read found it, confirmed through the component,
  and #715 fixed it (#709; 2026-12-02).
- A writer that must keep a rule about what is already published, such as a published day's sources
  never changing, names in its design note, before the first build, the CI check that holds the rule
  on every pull request. The writer reads only the folder and cannot see a hand edit's history. The
  refresh step's two review rounds each found another hand cut of `packages/data/prices` that a
  later refresh would write back with other sources: a coin file cut to its later days, and the
  index deleted with a coin file. Counsel's C4 breach was about removing a published day by hand
  (#672; 2026-12-03).
- A guard that counts a read as done at its first delivered answer is tested on the mixed cases, not
  only the whole ones:
  - a run cancelled after the mark is saved (a job's `timeout-minutes` is a cancel, so an `always()`
    step runs and a `!cancelled()` step does not);
  - an exchange whose first pair answers and whose later pairs fail;
  - a day pinned before steps that may start after midnight.

  20o's integration read confirmed all three on #719's day guard, whose tests covered only an
  exchange whose pairs all answered or all failed (#672; 2026-12-03).
- Under Remote Control a review workflow writes no transcript. A tier-2 review of data that returns
  no findings is backed by the session's own reproduction before the merge: #720's data review
  returned an empty list, so the session ran the writer again from the private store's clone and
  compared the 97 files (#672; 2026-12-03).
- A rule for sessions about a scheduled job is checked against the job's own step order and timing
  before it is written. It states its conditions, not its outcome, and names every way a session
  starts a run: a dispatch, a rerun of a red run, a rerun after a lost runner. On #725 each docs
  round's new rule drew the next round's findings. "A dispatch once both of the day's marks are
  cached reads no exchange" was false near midnight, since the job pins its day after about a
  minute of setup and may sleep past midnight. The next wording barred a rerun only after a lost
  runner, not a rerun of a red run whose mark was never saved (#723; 2026-12-03).
- A brief that corrects a rule's wording lists every place the rule is stated, found by a search
  for its citation, not only the place the finding names. The first fix of #724 changed the
  README's citation to #672's D5 and C4 and left the script's header comment citing D7 with no
  exception, which took a second fix round (#723; 2026-12-03).
- A fact about a past run of a workflow is checked against that run's own steps, not against the
  workflow as it stands now, since the private job's copy changes with each merge. On #728 the
  session's own replacement text said run 46987891680 passed the pin step within 36 s of its start.
  That run used the copy from before #725 and had no pin step. Round 4 confirmed the error
  (#726; 2026-12-03).
- A docs fix round keeps a claim to what its evidence shows directly. In #728's rounds 2 to 4, each
  round confirmed a finding in a sentence the round before had added to explain a figure: "later
  each day", "can reach the pin step", "within 36 s". Round 5 found none once the bullet kept only
  the five runs' start times (#726; 2026-12-03).
- A check that reads the prices folder's git history is sized against the folder's growth before
  its first review. Every data pull request rewrites the 93 coin files, about 11 MB. 20x's first
  re-entry check read every version into one 1 GiB buffer, so after about 100 daily commits it
  would have refused every re-entry (round 1, confirmed). The fix reads every version from before
  the check's own start, and after it only each file's last version before a deletion (#730;
  2026-12-03).
- A design that rests on another check's rule first names where that rule does not hold. 20x's
  re-entry read assumed the published-days check had compared every commit since its start, but
  that check compares a pull request's base with its head, and merges here are rebases. So a
  two-commit exit, a source change and then the emptying, passed (round 2, confirmed; carried to
  20y, #733; 2026-12-03).
- A check whose base's copy runs on the pull request that changes it takes no new flag from that
  pull request's workflow, since main's copy refuses an unknown flag (`published refused: usage`).
  20y's one-commit rule needed the pull request's head, so the check derives it: on a pull request
  the head is the second parent of the merge ref the checkout holds. Derive such an input, or pass
  it where the old copy ignores it (#735; 2026-12-04).
- A writer test that keeps published days through a change of source dates the new source's rows
  as a real listing would, after the published days. 20r's first test of a coin Kraken lists in
  euros later passed only because its euro rows covered exactly the published dates; with a listing
  day after them, the writer refused the run for every coin (#738, round 1, confirmed; #696;
  2026-12-04).
- Terms that describe a derived value key it to the marker on the day, not to the kind of coin,
  when a rule can change a coin's kind later. DATA-LICENSE.md's "a coin Kraken lists in US dollars
  only" left out the converted days such a coin keeps once Kraken lists it in euros, and counsel's
  first wording would also have called that coin's euro days converted (#738, rounds 2 and 3; #696;
  2026-12-04).
- A hand refresh is checked against the private job's own folder: a dispatch with both of the
  day's marks cached reads no exchange, writes the folder from `main`'s code and keeps it as the
  run's artefact `prices`, which the session compares with the branch by blob hash (#739: 105 of
  105 files; #696; 2026-12-04).
- A research brief that asks for real rows of a public file says: read the shape in place, save no
  file that holds personal data, and leave names and account numbers out of the report; a source
  like that is cited without its URL. On 2026-11-13 an agent saved six real exchange exports from
  public repositories, with their owners' names and IBANs, and they were deleted the same evening.
- A ban-list row's brief lists the praise forms the row must refuse and the plain sentences it must
  pass in every position, each a test before the row: at a sentence's start and end, before a colon,
  a comma, a dash or a paragraph break, and followed by "to". The style guide states the row's
  contract beside it, what it refuses and where, so a review reads the row against the contract. In
  #765 the rows failed a new position in each review round; in #777 the stated contract, "its own
  clause, no letter or digit before or after it across spaces alone", closed the regress (#778,
  2026-12-07).
- A new case added to a page's rule is read against every reason the same section gives for the
  rule's other cases before the builder starts. In #777 the record page's under-review case brought
  back the "not advice" that the computed-from line had removed, and three reviewers found it at
  once (#779, 2026-12-07).
- A carve-out that leans on an earlier decision names the clause that decision covered. #779's
  record-line venue cited the own-data decision of 2026-11-13, which covers a venue the person
  logged, not a venue read from a file (ADR-0056's import clause); the question is carried to the
  M3 legal reads (#766, 2026-12-07).
- A legal read under ADR-0062 gives each research builder at most two questions. In #781 each of the
  three parts, with three or four questions, ran past one builder's budget and needed a second, seven
  builders for ten questions (#766, 2026-12-07).
- A research builder checks each quote's label (the article, the paragraph, the act that worded it)
  against its download, and its reading names the exceptions the same article sets, besides checking
  the quote's words by script. The five verifiers of #781 found every quote, yet read nine otherwise:
  four for a wrong label or source line, five for a reading that left out part of its article (#766,
  2026-12-07).
- A fix that rewords a LEGAL sentence searches the research file for the old words. In #781 the C1
  Consequence still quoted, as kept, a §6 Q4 clause the first fix round had reworded: round 2's one
  confirmed finding (#766, 2026-12-07).
- A backup fixture with an ended plan sets `lastBuy` equal to `endedBuyingOn`, as DOMAIN's End
  buying today does. The spike's first e2e pass had a later `lastBuy`, and Today listed the nine
  months after the end as due (#767, 2026-12-08).
- A fixture of more than 20 coins holds 20 in the plan and the rest in entries only: a plan holds at
  most 20 coins and one currency (`packages/core/src/schema/plan.ts`, ADR-0053), and a 21-coin plan
  fails `invalid-backup` on `plan.coins` (#767, 2026-12-08).
- Islands are bundled by esbuild (`apps/web/scripts/bundle-islands.ts`), not Vite, so
  `tools/size/today.ts` cannot measure them, and an island's dynamic `import()` stays in its file
  unless its esbuild call sets `splitting: true`. The spike measured its island with its own
  metafile script (#785 §5, 2026-12-08).
- The docs lint reads only backtick tokens and skips a token that holds `://`: a record cites a file
  that exists only on an unmerged branch as a GitHub link at the branch's SHA, without backticks
  (#785, 2026-12-08).
- On Windows WebKit, moving to the next screen while a fetch runs raised an unhandled "Fetch API
  cannot load … due to access control checks" in the spike's restore spec: a soft page-error check
  on the iphone project names the request before calling it a defect, and CI's Linux WebKit decides
  (#785 §9, 2026-12-08).
- The owner's steps for a protected preview on an iPhone sign in to Vercel in Safari before Add to
  Home Screen: since iOS 17.2 a Home Screen web app gets a copy of Safari's cookies and nothing else
  of its storage (WebKit's Safari 17.2 post; #767's facts comment of 2026-12-08).
- Two branches that bind each other are briefed so neither contradicts the premise the other's
  default rests on: each brief quotes the other's decisions, each review's design note names the
  other branch's head, and where the schedule allows, a design that follows a legal read starts
  after that read merges. Session 4b wrote the legal read and the measurement design in parallel:
  the read said the price path is "read only to serve the file" while the design's middleware read
  the pathname to count. Round 2 found it, and round 3 found two more, the Privacy line and a
  departure from the default with no one to weigh it (#788, #789; session 4b, #787, 2026-12-08).
- A fix brief says: never drop a fact, a source or an error direction to fit a line limit; go over
  the limit with one sentence of why. A fix brief in session 4b held a file to its limit, and the
  builder's tightened prose dropped error directions and sources that round 1 had passed (session
  4b, #787, 2026-12-08).
- A design brief asks the builder to run the existing tests of each behaviour of the code it cites.
  Session 4b's design was wrong twice where a test on main showed the truth: the prices handler's
  stale answer with `s-maxage=60`, and the wrapper's cross-origin CORS answer (#789; session 4b,
  #787, 2026-12-08).
- A fix brief says to measure each commit subject against `CLAUDE.md`'s limit before committing:
  `printf '%s' "<subject>" | wc -m`. Both of session 4's second-round fix builders pushed one
  subject over the limit (105 and 103 characters); forbidden to amend or force-push, they left the
  subjects to the orchestrator's re-cut by cherry-pick (session 4b, #787, 2026-12-08).
- A brief that hands over a source's quotes says to paste them word for word in quotation marks,
  and its check is a grep for each quote, with a search phrase that matches the briefed wording
  exactly. In session 4b a fix builder paraphrased the CDN cache page's quotes under a "quoted"
  label in the design's §10 row, and a later brief's paragraph and its own check disagreed, so the
  builder had to reorder words (#789; session 4b, #787, 2026-12-08).
- A legal default that notes a departure the product builds says who weighs it, when, and what
  follows a no; otherwise `docs/LEGAL.md` §9 records that the product does not follow its own
  default (#788; session 4b, #787, 2026-12-08).
- A review round whose only open findings each have one exact fix, a text substitution or wording
  the content role gave, can close with a check that fails before the fix and passes after,
  recorded on the session issue, instead of another round. Session 4b did it twice: the design's
  round 4 and the ADR's round 2. The ADR had a second reason: a merged ADR changes only in an
  appended Corrections section, so its wording fixes belong before the merge (#789, #790; session
  4b, #787, 2026-12-08).
- A fix brief states the condition the defect needs, not only the shape of the fix. Session 5a's
  brief for the long view said "a line with one x position is drawn as a level segment across the
  plot width"; the fix then stretched a one-point worth series over a chart of several days, filling
  days with no close, and the second review round confirmed it (feat/record-site-long-view; session
  5a, #769, 2026-12-08).
- A blind design check that reads the data as well as the code finds the facts a plan assumes.
  Session 5a's judge found that every closes file ended five days before today, so the planned date
  limit at the last close would have refused every purchase made since, today's included; it also
  found 28 coins with missing days on which core `closeOn` returns a neighbouring close (#792;
  session 5a, #769, 2026-12-08).
- A content role reading a JSON file cannot see U+00A0: brand and counsel both reported plain
  spaces where the file held no-break spaces. Check such a finding by script before it reaches a
  builder (#794; session 5a, #769, 2026-12-08).
- Prerendered markup that names a hidden hint through a static `aria-describedby` makes a screen
  reader announce the hint on a fresh page (accname step 2A); the island sets the attribute only
  while the hint shows (#794; session 5a, #769, 2026-12-08).
- A builder whose branch's gate is an end-to-end spec it writes runs that spec itself, on desktop
  and iphone, on a port of its own (`PORT=3210 pnpm test:e2e --project=desktop record`), with
  netstat first and its server stopped after. Written blind, the island's first spec could not pass:
  a helper asserted an empty list on every call, and `check()` could not click a hidden radio. Once
  the builders ran their spec, the island and the line edits passed CI at their first runs (#800,
  #801; session 5a2, #795, 2026-12-09).
- A big branch's brief says to start writing within the first 25 turns and lists what is left in
  order. Session 5a2's first island builder spent its 120 turns reading and stopped before the
  island existed. The next builder, told what existed and what was left, finished in 66 calls
  (#800; session 5a2, #795, 2026-12-09).
- An end-to-end spec chooses a chip whose radio is visually hidden under its label by clicking the
  label, as a person does: Playwright's `check()` aims at the 1 px input and times out at 30 s
  (#800; session 5a2, #795, 2026-12-09).
- A message with a number slot is read with each count the slot can hold. "With at most <places>
  decimal places" read "at most 1 decimal places" for the 19 coins with one place. A wording
  without a plural, or one and other forms, serves every count (#801; session 5a2, #795,
  2026-12-09).
- A size budget that Lighthouse checks is compared at the quality the host serves: Vercel serves
  brotli at quality 3 (`tools/serve/vercel-local.ts`), while `docs/ENGINEERING.md` §4's rule reads
  q5, about 1.6 KB less for the record island. The chart took the island to 23,038 B at q5, under the
  24,576 B budget, but to 24,666 B at q3, over it; the builder's measurement at both qualities showed
  it before CI did, and the budget's own rule set 27,648 B (#804; session 5a3, #802, 2026-12-09).
- A fix brief for a formatting defect states the property every accepted input must keep, and its
  test sweeps inputs instead of replaying the repro. Round 1 fixed repeated tick labels for tops
  under 3.5 euros with cents, and round 2 found them again under 3 cents, since `readEntry` accepts
  a purchase of 0.01; the round-2 test asserts distinct labels over 13 tops from 0.0001 to
  12,345.67 (#804; session 5a3, #802, 2026-12-09).
- An end-to-end check of an svg text's size reads its rendered box, not its computed `font-size`:
  the computed value stays 12px while a viewBox scales the glyphs. #804's spec compares a label's
  rendered height at 360 and 1280 px, and it failed (4.99 px against 0.5) when one label was moved
  into the viewBox svg (#804; session 5a3, #802, 2026-12-09).
- Counsel and brand can read a branch's copy while its last builder still runs, from files written
  to the scratchpad: session 5a3 started them as the budget builder began, so their round-1
  findings joined the reviewer's in one fix round (#804; session 5a3, #802, 2026-12-09).
- An esbuild island built with `splitting` lists a module only under the output it lands in, so a rule
  test that reads the entry's metafile inputs misses the shared and lazy chunks: it reads every output.
  A probe import of `use-intl` into the page's shared `record.ts` passed the entry-only check and
  failed the test over every output (#811; session 5b, 2026-12-09).
- A lazy chunk's budget is measured again after a sibling PR that adds an import to it merges: #810
  gave the file read the core's `importId`, which took the readers' chunk to 8,656 B at q5, past the
  8,192 B under which #811's rule kept 12,288 B, so #811 was measured again and set 13,312 B (#811;
  session 5b, 2026-12-09).
- Counsel and brand read a copy branch's planned strings before its builder starts, from a table
  written to the scratchpad, and the session settles their two reads into one table the brief carries
  word for word: the built strings needed no rewording at review, counsel clearing all 39 and brand's
  two findings being the button's fill and an older string beside it (#809; session 5b, #770, 2026-12-09).
- A builder that reaches its turn cap can end with its work uncommitted in its worktree: session 5c
  saved that diff as a patch outside the repository and a second builder finished from it. Briefs say
  to commit and push within the first 20 turns and to count turns (#818; session 5c, #771, 2026-12-09).
- A change to the site footer's markup changes the visual baselines of every site page that carries
  it, not only the page the branch serves. The branch renders every baseline in the pinned container
  (`snapshots.yml`), compares each byte for byte with main's, deletes exactly the changed ones in the
  PR that changes the screen, and hands the re-renders to the owner in a `needs-owner` PR with a
  row-by-row diff (#816, #817; session 5c, #771, 2026-12-09).
- A record file's plan meets the app's import in two places that unit tests of the writer alone miss:
  the plan's longest span (240 months), and Add missing entries only onto a device that holds another
  plan, where a lump counts as that device's starting amount. The writer is read through the app's
  import paths, not only `readBackup` (the integration read of #814 with #815 and #818; session 5c,
  #771, 2026-12-09).
- A Blob URL handed to a download is never revoked on a short timer: iOS Safari reads it only after
  the person answers its download prompt, so the URL stays until the next press or `pagehide` (#818;
  session 5c, #771, 2026-12-09).
- An end date that several coins' files share is named only when every coin of the record shares it;
  otherwise a line of a coin whose file runs longer contradicts it (the dated-copy branch of session
  5c, carried to 5c2; #771, 2026-12-09).
- A field added to a stored envelope is read against every build that ever read that envelope: the
  Keep bar's stamp inside the tab's record would have made the builds before b2b568532, whose
  envelope is strict, erase the whole record on a rollback; a new item goes under its own key (#826;
  session 5c2, #771, 2026-12-09).
- Playwright's Chromium runs with `--disable-back-forward-cache`, and WebKit's Back is a fresh load in
  the tests, so a `pageshow` handler for `persisted` is tested by dispatching the event (#826; session
  5c2, #771, 2026-12-09).
- A rule the page's file read needs belongs in the core reader that the page and the app's import
  share, or the two disagree about one file (#825; session 5c2, #771, 2026-12-09).
- A word-by-word translation check removes names as whole phrases before splitting and compares words
  in any case (#827; session 5c2, #771, 2026-12-09).
- A translation merges before the routes that show it, so a pt-PT page never shows English without
  its lang mark (#827, #828; session 5c2, #771, 2026-12-09).
- A builder that finds half of its design note's premise false drops that half and says why in its
  result (#825's units half: the core readers already cut units to 10 decimals; session 5c2, #771,
  2026-12-09).
- A planner checks every `apps/web/vercel.json` form it designs (a rewrite, a header rule, a route)
  against what `tools/serve/vercel-local.ts` emulates: session 6 designed a named-parameter rewrite the
  emulator refused and found it mid-build, which cost a plan change and a fifth branch (#836;
  session 6, #772, 2026-12-10).
- A finding that one printed line can leak a secret is fixed for the whole class: every test's output
  goes through one check, and a mutation per kind of printed line proves it, not only the lines the
  finding named; the report's leak tests took three review rounds while each fix named only the last
  finding's lines (#842; session 6b, #840, 2026-12-10).
- A branch that narrows a shared helper's set names every caller of the helper in its design note and
  the set each caller needs: #848 narrowed `pageCoins` for the record page's search, and the keep page
  and the record island's name and decimals lookup both still needed the full set, which cost two review
  rounds, an integration finding and a fix PR (#853; session 7, #773, 2026-12-11).
- Brief a research builder to label every statement that is not a quote, as data copied by script,
  an inference or the file's own reading, and to state each Answer from its quotes alone: every
  finding of the two research files' four review rounds was an Answer or a reading that went past
  its quotes (#892, #893; session 1b, #895, 2026-12-15).
- Read WIPO's Madrid Monitor by hand only: its terms §6(a)(ii) count automated queries as unfair
  use, so a read keeps one saved copy per record, and the second fetch of a quote from a saved
  Madrid page compares that page with an earlier live read instead of fetching a third time (#893;
  session 1b, #895, 2026-12-15).
- Run the integration read and the content roles' read of the whole file on the gated trial merge,
  before the wave's PRs open: their confirmed findings, and a perimeter breach, are then fixed on
  the branches, each with a failing assertion first, and no Rework PR follows (#908 to #911;
  session 2b, #906, 2026-12-15).
- A content role's read of the built screens can remove a line its read of the strings table added:
  counsel's table read put Italy's zero-cost rule on every Italian sale preview, and its read of the
  whole file, with the person's own sale beside the line, marked it a breach (LEGAL §6 Q14; #909;
  session 2b, #906, 2026-12-15).
- Brief a refusal check as one test over everything the action writes, run on a trial of the whole
  result, not per row or per changed field: #918's place check tried each moved row alone, and the
  integration read showed an exact row at its own place (the file's units are always fewer than the
  estimate) and two rows moved together each leaving a written sale short (#918; session 2c, #912,
  2026-12-15).
- When a fix moves a block within a document, grep the document for words that point at the block's
  old or new place before pushing: moving a new LEGAL §9 item to the end of §9 turned an earlier
  item's "(the last block of this section)" into a pointer to the wrong block, a confirmed finding
  in the branch's second and last review round (branch docs/legal-de-site-gap; session 2c, #912,
  2026-12-15).
- When several builders of one wave keep shared assertion files passing, each branch's own run of
  those files fails on the other branches' rows: brief each builder to list such failures and leave
  them, and take the gated trial of all the wave's branches as the only clean run (#914 to #917;
  session 2c, #912, 2026-12-15).
- Playwright's `context.setOffline(true)` does not reach a service worker that took over by an update:
  the page is offline and the worker still fetches. A walk that needs the app offline after an update
  stops the server instead (#958, #961; session 4, #875, 2026-12-29).
- Sentences that stand in a story or on a page under construction come from `docs/BRAND.md` or from the
  drawing, never from the builder: say in the brief which ones. The first version of the type steps'
  stories made them up and had to be written again (#959; session 4, #875, 2026-12-29).
- Try a layout that was measured in a parent that stretches its children also in one that does not:
  Choice passed eighteen measured cases and then broke in a column that gave it no width (#962;
  session 4, #875, 2026-12-29).
- A story about wrapping asserts what a person needs (it wraps, no word is cut, every option is wide
  enough), not the number of rows: the same story made three rows in Chromium on Windows and two in
  CI's, by a fraction of a pixel (#962; session 4, #875, 2026-12-29).
- Vercel's plan allows 100 deployments a day, and every push of every branch takes one: a builder
  pushes once, at the hand-back, and the session looks whether its last merge was deployed, since the
  refused status is not a required check (session 4, #875, 2026-12-29).
- Measure what a change adds to a download as the server sends it, not as the files lie on the disk:
  119 kB of new files were 74 kB on the way (#961; session 4, #875, 2026-12-29).
- Run the integration read and the documents read on a local trial merge of the branches that are still
  open: they found twenty untrue sentences while a branch could still take them, and after the last
  merge those would have needed a pull request of their own (#960 to #962; session 4, #875,
  2026-12-29).
- A story leaves the browser as it found it, and the browser's own emulation does not: when touch
  emulation is switched off again, Chromium takes the machine's pointer and not the one its flags
  gave it. On Windows, with a mouse, every run and two reviews were green; in CI, without one, the
  hover stories of four other parts failed. Show the condition by the page's own rules, as
  `underAFinger` in `packages/ui/src/lib/states.testing.ts` does (#965; session 4, #875, 2026-12-29).
- A control whose look at rest is checked stands clear of the page's corner in its story. A test renders
  a story there without a margin, and Chromium on CI's Linux may rest a pointer at 0,0 by itself, which
  hovers one frame later: a check that failed in two of four setups in CI and never on Windows. A pointer
  put there by hand shows such a story in seconds (#967; session 4, #875, 2026-12-29).
- The brief for a part that shows amounts names the longest one it must hold and the narrowest place:
  a phone of 320 px leaves a list 280 px, and 240 px with text at 200 %, because the page's side grows
  with the text. Two reviews in a row found an amount that no story had drawn, last
  `1250,03791560 LINK` (#967; session 4, #875, 2026-12-29).
- Ask the builder to break each behaviour on purpose, one at a time, and to name the story that fails:
  three behaviours of a field with ten green stories were held by none of them (#965; session 4, #875,
  2026-12-29).
- A date field is four stops of the Tab key inside one input in Chromium, and on its calendar button
  only `:focus-within` matches, not `:focus`: the brief says so, and a story presses the real key, with
  `userEvent` from `vitest/browser` (#965; session 4, #875, 2026-12-29).
- A mend for large text or a narrow place is compared with the version before at 100 % too, over many
  widths, and looked at: a small fold kept inside its card at 200 % began to wrap at 100 % in the next
  parent, and its story allowed two lines (#967; session 4, #875, 2026-12-29).
- A rule taken from a drawing is tried with uneven data before it becomes a design note. The approved
  drawing's people buy the same amount every month; with purchases of €25 to €200, one pair of
  neighbouring stripes in five had nothing between them, and a year of bonuses left a gap at the strip's
  end (#971; session 5, #876, 2026-12-29).
- A test asks for a state directly and not through a figure that usually goes with it. "Has no cost" was
  read from a width of 0, and before a page is measured every stripe has that width (#971; session 5,
  #876, 2026-12-29).
- A mend of a layout is measured in Chromium and WebKit before it goes into a brief, and the script goes
  with it. The obvious one for an amount in a tight row, `1fr` with `min-width: 0`, worked in WebKit
  only (#974; session 5, #876, 2026-12-29).
- A part that always keeps the room of its longer state is also tried with the shortest content: the bar
  for a hidden amount is wider than `€1.11`, so a row that fitted as plain text pushed the shown figure
  69 px out at 200 % (#974; session 5, #876, 2026-12-29).
- A list of facts, like any row with an amount beside a label, wraps from its first story on
  (`docs/DESIGN.md` §8, **Amount**; #974; session 5, #876, 2026-12-29).
- The design note of a money branch gives its cases worked by hand and names a model written apart from
  the code. The model found the one fault of `held.ts` while it was built, in the digits of two costs
  passed on together, and the model the reviewer wrote for themself then found none in 60,000 records
  (#973; session 5, #876, 2026-12-29).
- A function's type refuses what the function must not be given. `purchaseStrip` said "still held" in a
  comment and took a sold purchase without complaint, since the core's purchases fit its type; each
  branch was right alone, and only the integration read, which handed the one's result to the other, saw
  a full strip for somebody who had sold everything (#975; session 5, #876, 2026-12-29).
- A story that measures text waits for `document.fonts.ready`, and compares an SVG text by its own
  geometry (`getStartPositionOfChar`, `getEndPositionOfChar`) and never by its box: Chromium rounds the
  width of that box up to a whole pixel. That geometry knows no transform, so each side goes to the
  screen through its own matrix (`getScreenCTM`). A comparison with half a pixel to spare passed on
  Windows and in one run of CI and failed in the next, on a branch that did not touch it (#976; session
  5, #876, 2026-12-29).
- When a server writes a picture's places as parts of the width, a small shift beside such a place stays
  in px. The last year's name was pulled left so that it fits at 320 px; written as a percentage the
  pull was four times as wide at 1280 px, and the name stood under the year before (#980; session 5,
  #876, 2026-12-29).
- What fits is asked for every state of a part, before the part is built. Judged by the shown amount
  alone, a strip would have lost its words on hiding, and the row of years would have come back and
  moved the page (#981; session 5, #876, 2026-12-29).
- Compare two widths of a text at one font size only, and try the comparison with whole-pixel
  characters, as CI's Chromium draws them. At one dot per pixel the runner's Chromium gives every
  character a whole number of pixels, so "2009" is 0.607 em a character at 21 px and 0.598 at 23. The
  builder could not make Windows round so; a setup file that rounds the canvas and the probe showed the
  runner's figures to the last digit (#981; session 5, #876, 2026-12-30).
- When a test stays green without the mend, look for what else does the same work, switch that off, and
  see the test fail. Chromium loads the typefaces again when a window moves to a screen with another
  density, and that event drew the strip again before the missing listener could be missed (#980;
  session 5, #876, 2026-12-30).
- A list that only a screen reader sees lies over the picture it names. As one hidden pixel in a corner,
  WebKit scrolled the strip out of sight when the focus came from below (session 5, #876, 2026-12-30).
- What answers to a finger, a mouse and the keys is played with one after the other, on two neighbours
  that are narrow. Each play with one of them alone passed; all three faults of the first review lay in
  the change from one to the next, such as a click on the stripe beside the one with the focus (#982;
  session 5, #876, 2026-12-30).
- A sentence that says that rows give the total to the cent is tested on the figures as the screen
  writes them. The core's figures added up exactly, with every decimal of an imported cost, and once
  each was rounded for a reader the total was a cent off (#979; session 5, #876, 2026-12-30).
- A picture of many parts is judged by the average colour of a group as well, on uneven data and beside
  the drawing. "Every second stripe is faint" was right from one stripe to the next, and over a year it
  made 2019 paler than 2020; the reviews and the tests had looked at neighbours only (#971; session 5,
  #876, 2026-12-30).
- A function given to a state setter never measures the page. React may run it at the next render, when the page has
  another width: the strip and the chart then kept the frame of the page before. It failed one story in CI and 6 of 200
  runs here. Measure when told, and hand React the result (#997; session 6, #877, 2026-12-30).
- A property does not return what `expect` gives back. In the pinned Vitest that is an object, and fast-check fails a
  property that returns anything but true or nothing: an early `return expect(…)` for records without a point failed
  right code in about one run of five (#996; session 6, #877, 2026-12-30).
- A rule that places words is tried at 320 px with text at 200 % before a brief states it. "It starts at its day in the
  left third, stands over it in the middle one and ends at it in the right one" reads well, and cut the note by 20 px
  there (#999, #1000; session 6, #877, 2026-12-30).
- What a script remembers of a picture is a day or a purchase, and not a place in a list. The reading of the chart kept
  the place; a new price took a day out of the list before it, and the sentence and the hand stood on two days. The
  tests of each part passed, and only the read over all five pull requests found it (#1002; session 6, #877,
  2026-12-30).
- What a component starts is also tried while it ends and the caller stays: the picture leaves the page, or is hidden
  and shown again, in the middle of a reading. The scripts of the strip and of the chart only stopped listening, so the
  sentence above went on naming a day that nobody saw any more (#1002; session 6, #877, 2026-12-30).
- A page's first measurement belongs to the branch that puts it on the list, and runs before the review. Risk joined
  Lighthouse and failed at once, on a fault older than the branch: the stand-in for the text typeface named Arial only,
  which no Android phone and no Linux machine has, so the page jumped there while the typeface loaded. On the builder's
  Windows nothing moved (#1023; session 8, #879, 2026-12-31).
- A sentence with "all", "only", "the other" or "never" about the site's pages is checked against the table of pages, each
  language, and a browser that still has the worker from before. The reviews of this session found more such sentences
  than faults in code (#1020, #1022; session 8, #879, 2026-12-31).
- A text on the law is read in two ways before it is built. Each sentence is held against its passage, with the step a
  reader takes next: "if a sale was left out, hand in a new return" had its passage, and led somebody with a sale from
  before 2023 wrong. And people with different cases are taken through the page, which finds the case nobody wrote down:
  a welcome bonus, and a move abroad in the autumn (session 8, #879, 2026-12-31).
- What no source settles gets one form and one place: a line that begins with "Open" at the end of its section, and whom to
  ask. Told as "the texts do not say", it stood about fifteen times on the page and closed it with nineteen doubts, and a
  worried reader would leave with more questions than they had brought (session 8, #879, 2026-12-31).
- An agent that reads whole codes of law keeps them in view at every later step, and that is what it costs: five of them
  took about half the tokens of the run that wrote the guide's text. One question, one agent, one short report, and a
  new agent for the next question. A law is fetched and turned into text once, by the session, and the agent gets the
  file and searches it (session 8, #879, 2026-12-31).
- What waits for something outside, such as a law that has to come out, is watched by a script that asks the official feed
  every ten minutes and ends when it is there. The budget law for 2027 was seen eight minutes after it was published, and
  the guide was checked against it before the owner got to read it (session 8, #879, 2026-12-31).
- A reader for a form of our own names what is allowed and refuses all the rest, with the line. The first version of the
  guide's reader listed what must not stand there, and its review found four things it let through in silence: an address
  with a backslash, words between two comments, a mistyped passage beside a good one, and lines that GitHub draws
  otherwise than the page (#1028, 2026-12-31).
- A page that waits for somebody's merge goes to `main` asleep, and is tried in a copy with the switch made: all unit tests
  and every end-to-end spec that opens the site, not only its own. A test that renders every page has to hold in both
  states, and the ADR lists what only the switch can change. The two reviews found eight test files that would have
  failed on the pull request the owner merges (#1030, 2026-12-31).
- A comparison of two long files goes from the outline to the detail: the headings, then how many blocks stand under each,
  then pair by pair. Pair by pair from the start, one missing paragraph gave fifteen reports, fourteen of them false
  (#1029, 2026-12-31).
- Safari may break a line at the edge of an `inline-block`, so a line began with the comma that followed a link. Words that
  belong together keep their no-break spaces where they touch a link, and a script looks at every width from 320 to
  1300 px: pictures at three widths had shown nothing (#1030, 2026-12-31).
- A finished text is read again on its finished page, by readers who jump straight to one section. Somebody who had only
  bought tapped "never declared" and landed among fines. The part on the conditions stopped where almost everybody's
  question begins, which brand and an evaluator on a phone both said; two other parts gave the rule without its condition,
  which counsel found. Five readers of the text alone, from top to bottom, had met none of it (session 8, #879, 2026-12-31).
- A spec that sleeps with its page has only run on the projects its builder chose. The branch that wakes the page runs it on
  every project before the review: a limit in pixels held on two of them and failed where the text is larger
  (session 8, #879, 2026-12-31).
- A branch that waits for the owner says nothing that is only true on the day it is built. "Since 31 December" and "from
  now on" stood in three documents of a pull request that may be merged weeks later; what a merge starts is said as "from
  the day the owner merges it" (session 8, #879, 2026-12-31).
- "Nothing else was changed" is a claim for a script. A draft told the owner that one approved sentence was different; a
  comparison of every drawn sentence with the text found two (#1032, 2026-12-31).
- A story that compares two pictures keeps the machine's own mouse out, and the comparison names the first place where
  they differ. #1034 was green on every machine but CI's, whose mouse rested on one of the two pictures (session 9, #880,
  2026-12-31).
- `site-frame` runs in CI on all seven projects, and a brief that touches a page of the site names them all. Twice a
  builder ran the two its brief named, and a reviewer or the session found the red ones: Pricing's list, About's motto
  (session 9, #880, 2026-12-31).
- A mend for large text is looked at again at the usual size over every width of a phone, and not only at 320 and 390 px.
  A soft hyphen put in for text at 200 % broke «dispositi-/vos?» on every phone 342 to 366 px wide. The check that lists
  broken words passed over it, since it takes a soft hyphen for the end of a word (session 9, #880, 2026-12-31).
- Where a line breaks depends on the machine's letters. "No sign alone on a line" was green on Windows, where a question
  broke as "subscriptio / n?", and red on CI's Linux, where it broke as "subscription / ?". A test of narrow lines asks
  whether a word breaks at all (`brokenWords` in `apps/web/e2e/support.ts`), and once more with each letter half a pixel
  wider, as the test of the headings does: a word that just fits on one machine breaks on another (#1038,
  2026-12-31).
- A plan had a page built on a branch and then CI run on it before its pull request opened. `.github/workflows/ci.yml`
  has no `workflow_dispatch`, so nothing starts it on a branch without one. What does run there, with
  `gh workflow run <file> --ref <branch>`: `lighthouse-branch.yml`, `lighthouse-vercel.yml` with `checks=true`,
  `osv-scanner.yml` and `snapshots.yml`. And CI's Linux draws letters 2 to 3 % wider than Windows: a local run with a
  little letter spacing shows before the pull request what will not fit there (#1050, 2027-01-01).
- A part that waits for the fonts can stay wrong. `document.fonts.ready` also answers when the fonts were there already, in
  Chromium they are often still loading when a page's script runs, and a request for a font can stall for good. Show at
  once, and hold the room anew when they come (#1061, three rounds; session 9, #880, 2027-01-01).
- A line at the end of a printed page costs a whole sheet where there is no room left. Put it where there is room already,
  and measure sheets on A4, A5 and Letter at 100 and 150 % (#1060; session 9, #880, 2027-01-01).
- What a script draws in px of the screen needs a word about paper. Chromium tells no `ResizeObserver` that the page has a
  sheet's width, it only asks the media questions again: a strip kept the phone's width on paper, and its buttons made a
  computer's page shrink to two thirds. Firefox does ask for `print`, but before it makes its copy, while the page is
  still as wide as the window; on the copy no script runs: a computer's strip ended at 2022, without its four newest
  years, so the server's drawing, in parts of the width, has to come back on `beforeprint`. Print from a window wider
  than the sheet, from a narrow one, with three dots per pixel (`android-small`), and from an installed Firefox, which
  the repository's `puppeteer-core` drives (`browser: 'firefox'`, `executablePath`, a profile folder of its own,
  `page.pdf()`): it showed in a minute what Playwright, which runs two engines here, Chromium and WebKit, had not
  (#1064; session 9, #880, 2027-01-01).
- A property test that builds the record again for every day took 0.9 s here and over 5 s in CI. Count a property's work
  when it is written (#1054, #1058; session 9, #880, 2027-01-01).
- Survey a layout in the text's own size. Heights in rem depend on the page's width in rem alone, so one pass over every
  width at 100 % covers every text size. Two surveys with picked sizes and picked dates each missed a case; take the
  longest texts from the formatter, not from examples (#1062, three rounds; session 9, #880, 2027-01-01).
- A picture of the whole page is not the window. A full-page screenshot lays the page out again, so it can catch a movement
  half way and a hover that a person never sees. Judge a state under a finger from a picture of the window, after the
  opening's animations are over (#1064; session 9, #880, 2027-01-01).
- A day that a page reads once is wrong as soon as the page stays open, and a tab lives for weeks on a phone. A brief for a
  page that counts to today says what happens when somebody comes back tomorrow (#1061; session 9, #880, 2027-01-01).
- No browser says into which part of a date a digit went. Chromium sends an event for every digit, and over a whole date
  each of them makes another whole date; Firefox keeps a single digit back until the next key or click; and the
  browser's own language decides whether the day, the month or the year comes first. A rule that waited for the last
  digit of the year failed in two rounds. Answer once nothing more has come for a while, and try it key by key in all
  three orders (Chromium's `--lang`) and in an installed Firefox (#1062, three rounds; session 9, #880, 2027-01-01).
- A guess of how wide a letter is decides what gets measured at all. The words that hold the room over a picture were
  picked by guessed widths, a "1" as narrow as an "i"; the days that needed one line more had been dropped before
  anything measured them. Pick by the typeface's own widths, word by word, in every type the line can be set in, and let
  a browser test measure the table (`apps/web/src/site/landing/letter-widths.ts`). And a sweep from 300 px up at 100 %
  says nothing of larger text: 393 px at 175 % is a page of 225 px (#1068; session 9, #880, 2027-01-01).
- "Every day" of a chart is every day of the range that is drawn: a shorter one draws days that the whole record skips,
  and some of those had the longest words. A sweep, a unit test and a browser test over a chart take all its ranges
  (#1073; session 9, #880, 2027-01-01).
- Search the documents for what a thing does and not for the name it has in the drawing. The veil over the stripes not
  bought yet was put off because no document named it; `docs/UX.md` §7 had it in other words, and a reader of the
  finished chart missed it at once (#1072; session 9, #880, 2027-01-01).
- WebKit sends a `pointermove` when the page scrolls under a mouse that lies still, Chromium sends none: whoever scrolled
  past lost the words on the page to whatever slid under the pointer. Compare the place with the last one heard
  (`packages/ui/src/lib/read-mouse.ts`); `movementX` tells nothing, since Playwright's own moves have 0. A brief for
  anything that answers a hover names this case, in WebKit (#1072; session 9, #880, 2027-01-01).
- A test that guards a configuration loads it and asks what it resolves to. One that read `playwright.config.ts` as text
  did not see a project that was added by reference. And browser tests are cut by project first: Playwright deals out
  files by the number of their tests and not by minutes, and the iPhone's take twice as long as another project's
  (#1067; session 9, #880, 2027-01-01).
- In a drawing that a page stretches, a place is per cent and a way from an edge is px. A dot that had to stand 4.5 px
  inside the picture was written as 1.41 % of the server's 320 px, and stood 18 px inside on a computer: before its script,
  and on Firefox's paper. Write the place in per cent and the way as a `transform` (`packages/ui/src/lib/worth-shapes.ts`),
  and hold an unmeasured drawing at 320, 680 and 1280 px (#1073; session 9, #880, 2027-01-01).
- A listener that is added while an event is on its way does not hear that event. A second `beforeprint` listener counted
  the page's day anew and so put a new strip on the page; the strip's own listener, which draws it for the sheet
  (`watchPrinted` in `packages/ui/src/lib/picture-measure.ts`), came too late, and it printed at the window's width. Draw
  nothing new during `beforeprint`, or lay out for the sheet what you drew in the same call (session 9, #880, 2027-01-02).
- Playwright answers a `:has()` of CSS itself and asks every element of the page for it: on a page of 4,500 elements one
  look took 1.2 s in CI's WebKit, and a test that looked 25 times went past its 30 s. Look among the few candidates with
  `filter({ has })` (#1073; session 9, #880, 2027-01-02).
