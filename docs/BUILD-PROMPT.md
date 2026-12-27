# Proof of Calm: what this repository adds to the process

**The direction** is in `docs/PRODUCT.md`, `docs/BRAND.md` and `docs/UX.md`, drawn screen by screen in
`docs/design-reference/README.md` and decided in ADR-0065 to ADR-0070. The owner approved the direction
on 2026-12-25 and the screens on 2026-12-27; where a session decided something, the record's Deciders
line says so. These records supersede ADR-0060 and ADR-0064, and ADR-0061's order and its rule for
adding anything.

The process is the `crew` plugin: sessions run with `/crew:next-checkpoint`, `/crew:progress` shows
where things stand, and the plugin's README owns the roster, the loop, the tier model and the three
verdicts. This file holds only the repository's inputs. Commands and conventions: `CLAUDE.md`.

## Inputs the plugin reads

- Commands and limits: `.claude/crew.json`. Tiers, empirical gates and reading sets per path: the
  frontmatter of the rules files in `.claude/rules/`. Content roles: `.claude/agents/counsel.md` (the
  seven hard lines of ADR-0069, blocks only on one of them or on letting the United Kingdom in) and
  `.claude/agents/brand.md` (clarity, voice and life; proposes, never blocks).
- Hand-written translation files count in full against the 300-line PR limit; generated files such
  as `packages/app/src/messages/pt-PT/*.json` and `packages/content/rules/pt-PT/*.json` do not, since
  the stale checks prove them.
- The rule for adding anything (ADR-0070 item 9, `docs/PRODUCT.md` §9): it makes a person's record
  more exact, or easier to keep, check or carry; or it makes the product clearer, or more of a
  pleasure to open; or it helps a stranger understand the product and trust it; or real people asked
  for it. When in doubt, show it rendered and ask a fresh reader whether a person would want it;
  what is still in doubt after that is left out.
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
- Merging the PR that makes the landing page the home page (ADR-0067) and the `PUBLIC_INDEXABLE`
  switch.
- Repository visibility, spending money, creating accounts or third-party resources, making anything
  public, anything under the owner's legal identity (filings, registrations, applications,
  signatures). Draft such items and continue with the rest. What falls due when: the table
  at the top of `docs/OWNER-SETUP.md`.

## Known gaps

- At a preview `lighthouse-vercel` asserts `errors-in-console` on `/` only, since deployment
  protection redirects the worker's script fetch there (`tools/lighthouse/vercel.ts` strips it from the
  other pages for every URL but the production origin); production and the local run assert it on
  every page.
- The app as built is still M2's planner; its look, copy and navigation change in the sessions
  `/crew:roadmap` writes (ADR-0066, ADR-0067). Until then a session changes no app string unless a
  defect needs it.
- German is set aside (ADR-0061): hidden, nothing new translated; a check that fails a German file
  because the English changed is fixed by deleting the German text.
- The public site opens to people and to search engines by 2027-02-28, the free app by 2027-04-01
  (ADR-0070). The host is Vercel Hobby until the owner upgrades to Pro, due the day the public site
  opens, and the legal pages stay written for Pro and the launch setup. Nothing recurring is paid
  for before the public site needs it; every paid item is on `docs/RELEASE.md`'s launch list.

## Milestone report

In the closing info box and PR, under 400 words: what shipped, by "Done when" item; the gate with
numbers (core coverage, the public page's script and Today's, Lighthouse scores); deviations and the
ADRs written; open questions for the owner, each with the default taken; the next milestone's first
task.
