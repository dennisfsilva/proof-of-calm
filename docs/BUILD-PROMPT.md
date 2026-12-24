# Proof of Calm: what this repository adds to the process

> **2026-12-24: the direction is being reworked (#932).** The owner rejected the direction of ADR-0060 and the
> prototype built from it. Until the rework's documents merge, these are suspended for rework sessions: the two
> content roles below (their briefs), and the product paragraph, the "Never add" list and the voice rules that
> `CLAUDE.md` names. #932 says where the owner's instruction is. This notice records no new decision.

The process is the `crew` plugin: sessions run with `/crew:next-checkpoint`, `/crew:progress` shows
where things stand, and the plugin's README owns the roster, the loop, the tier model and the three
verdicts. This file holds only the repository's inputs. Commands and conventions: `CLAUDE.md`.

## Inputs the plugin reads

- Commands and limits: `.claude/crew.json`. Tiers, empirical gates and reading sets per path: the
  frontmatter of the rules files in `.claude/rules/`. Content roles: `.claude/agents/counsel.md` (the
  perimeter, blocks a merge) and `.claude/agents/brand.md` (proposes).
- Hand-written translation files count in full against the 300-line PR limit; generated files such
  as `packages/app/src/messages/pt-PT/*.json` and `packages/content/rules/pt-PT/*.json` do not, since
  the stale checks prove them.
- The rule for adding anything (ADR-0061): it makes a person's record more exact, or easier to keep,
  check or carry, or real people asked for it through a counted door or a watched session. When in
  doubt, cut.
- The stop rule (ADR-0061): each session line of `docs/ROADMAP.md` ends with its estimated number of
  sessions; a topic that reaches twice that number stops, and its session reports in the info box and
  waits for the owner. M3 stops at 20 sessions.
- Brief lessons: `docs/BRIEF-LESSONS.md`, 376 lessons, 324 of them from M1 and M2. The planner
  searches it for each branch's paths and kind of change and quotes the lessons that match in the
  design note; a new lesson goes there.

## High-risk classes and their empirical gates (the PR body's Proof section names one)

- CI, hosting and the sensors' configuration: a run of the branch's workflow, with the run id (the
  pull request's own run for `ci.yml`, which takes no dispatch; a dispatch for the others).
- Storage and migrations, import and export, the record file: a forward read test and a rollback read
  test, by name.
- Money and dates (the core, jurisdictions, templates, facts): the golden fixtures, and a dated source.
- The public record page (`.claude/rules/record-page.md`): its e2e on desktop and iphone (no input in
  any request, a reload keeps the record, the record file restores in the app) and its script budget.
- Legal texts and legal research (`.claude/rules/legal.md`): ADR-0062's verification table.
- Flows and screens: the evaluator on the two projects in `.claude/crew.json`, light and dark.

## Only the owner

- Adding or updating visual baselines: their own PR, labelled `needs-owner`, never merged by a
  session; deleting a baseline that no longer matches goes in the PR that changes the screen. The
  delegation of 2026-11-18 for compared baselines ended with M2.
- Merging the PR that makes the tool the home page (M3's landing) and the `PUBLIC_INDEXABLE` switch.
- Repository visibility, spending money, creating accounts or third-party resources, making anything
  public, anything under the owner's legal identity (filings, registrations, applications,
  signatures). Draft such items and continue with the rest.

## Known gaps

- At a preview `lighthouse-vercel` asserts `errors-in-console` on `/` only, since deployment
  protection redirects the worker's script fetch there (`tools/lighthouse/vercel.ts` strips it from the
  other pages for every URL but the production origin); production and the local run assert it on
  every page.
- The app as built is still M2's planner; its copy and navigation change once, in M4 (ADR-0060). Until
  then a session changes no app string unless a defect needs it.
- German is set aside (ADR-0061): hidden, nothing new translated; a check that fails a German file
  because the English changed is fixed by deleting the German text.
- Nothing is shared before M4's launch, the first share; the host is Vercel Hobby until the owner
  upgrades to Pro before that share, and the legal pages stay written for Pro and the launch setup.
  No recurring cost comes before the launch: every paid item is on `docs/RELEASE.md`'s launch list,
  which the session that prepares the launch puts before the owner (ADR-0064).

## Milestone report

In the closing info box and PR, under 400 words: what shipped, by "Done when" item; the gate with
numbers (core coverage, the public page's script and Today's, Lighthouse scores; for gate 1, its three
counts, read four weeks after M4's launch since ADR-0064); deviations and the ADRs written; open
questions for the owner, each with the default taken; the next milestone's first task.
