# Proof of Calm documentation

Start with `BUILD-PROMPT.md`, what this repository adds to the process, if you run a build session.
Start with `ROADMAP.md` if you want to know what is being built and in what order. The rules for a
path you touch (its review tier, what to read first, the documents that own its facts) are the
files in `.claude/rules/`; the process itself is the crew plugin (ADR-0046).

| Document | What it holds |
|---|---|
| `BUILD-PROMPT.md` | What this repository adds to the process: the commands and limits it declares, the rule for adding anything and the stop rule, the high-risk classes and their gates, what only the owner does, the known gaps, the milestone report |
| `BRIEF-LESSONS.md` | The brief lessons of M1 to M3, moved from `BUILD-PROMPT.md` on 2026-12-07; the planner searches it per branch |
| `ROADMAP.md` | Milestones M0–M5 and gate 1 with acceptance criteria, the tests that prove them, the sessions and the weeks; M3 to M5 rewritten on 2026-12-07 (ADR-0061), re-ordered on 2026-12-14 (ADR-0064) |
| `DOMAIN.md` | The behavioural specification of `packages/core`, extracted from the prototype and extended |
| `ARCHITECTURE.md` | Repository layout, package boundaries, the dependency rule, feature folders, naming |
| `ENGINEERING.md` | Code design principles with examples, what must have a test per layer and what a test of content data may assert, the responsiveness regime, the budgets |
| `DESIGN.md` | The brand system: tokens in OKLCH, type, spacing, radius, motion, chart palette, components |
| `CONTENT-STYLE.md` | Voice and tone, microcopy, the banned-words list, the copy-review checklist, and the Portuguese (pt-PT) and German (de-DE) voice and nouns |
| `EDUCATION.md` | The seven Learn modules, the simulator, the Red day page, with sourced facts |
| `JURISDICTIONS.md` | The country content model, suggestion logic, tax years, and the country facts with sources |
| `CONTENT-OPS.md` | The "agent drafts, human publishes" pipeline: schedule, sources per country, PR template, guard rails |
| `content-review-log.md` | What each owner's review found wrong in the drafts, by kind of mistake |
| `LEGAL.md` | Legal pages and their outlines, disclaimer placement, UK handling, what must happen before charging money |
| `BENCHMARK.md` | The competitor benchmark for disclosures, the regulatory minimum for this product, the patterns to copy and avoid, the open questions; the counsel and brand roles read it |
| `SECURITY.md` | Security baseline, threat model for sync, RLS testing, CSP, secrets, backups and the restore drill |
| `RELEASE.md` | The release checklist |
| `CHANGELOG.md` (the repository root) | The user-visible changes in plain words: `Unreleased` until the release PR dates them |
| `OWNER-SETUP.md` | Steps only the owner can take (GitHub plan and rulesets, Renovate, Vercel, DNS, keys), with the defaults until they are done |
| `GROWTH.md` | The three-year growth plan: position, brand, release stages, channels, targets and the rules for marketing; accepted by the owner on 2026-10-17, its decisions in ADR-0039 to ADR-0041 and the open ones in §9; its position, release order, targets and Plus tier are superseded by ADR-0060 (2026-12-07), and the release order and targets now live in `ROADMAP.md` (M3 to M5, gate 1) |
| `ADR/` | Decision records, numbered, with an index that says which paths each one applies to |
| `prototype/` | The clickable prototype of M4's reworked app, one self-contained page with invented data, `prototype/index.html` (planned: M4); not part of the product, nothing imports it; its design check: `research/prototype-2026-12.md` |
| `research/` | Dated research reports with sources, read-only history: the planning session's (2026-10-16) with its scripts, the host measurements behind ADR-0045 (`research/host-plan-b.md`, 2026-10-17), the draft letters to Kraken and Bitstamp (`research/letters/`, 2026-10-17, with Kraken's resent letter of 2026-11-26) and to Coinbase (`research/letters/coinbase.md`, 2026-11-27), the trade-mark search for the name (`research/trademark-search.md`, 2026-11-09) and the name read that reads its marks again (`research/trademark-registers-2026-12.md`, `research/trademark-oppositions-2026-12.md`, 2026-12-15), the design check of the move between venues behind ADR-0054 (`research/move-step-2026-11-09.md`, 2026-11-09, amended 2026-11-10 for ADR-0055), the content review's resume policy and its blind designs (`research/review-resume.md`, 2026-11-12), the tax-result question behind `docs/LEGAL.md` §6's question 14 and the Taxes module's design check (`research/tax-result-question.md`, 2026-11-12), the choice of the exchanges the CSV import reads behind ADR-0056 (`research/csv-import-exchanges.md`, 2026-11-13), the design check of the holding-date tool's public form behind ADR-0045 §6 (`research/holding-date-tool.md`, 2026-11-15), the design check of the tables that stack behind `docs/DESIGN.md` §8 (`research/narrow-tables.md`, 2026-11-16), the design check of the figures validator that ties a text's figures to its data in any wording (`research/review-safe-figures.md`, 2026-11-16), the design check of a profile's grouped figures behind ADR-0057's entry of 2026-11-16 and `docs/CONTENT-STYLE.md` §4 (`research/grouped-figures.md`, 2026-11-16), the articles read for the legal pages' two questions behind `docs/LEGAL.md` §9 (`research/legal-pages-questions.md`, 2026-11-19), the fees, classes and routes of the trade-mark filing behind `docs/LEGAL.md` §1 (`research/trademark-filing.md`, 2026-11-19), the reading of Kraken's answer behind ADR-0036's Reading of 2026-11-27 (`research/kraken-answer-reading.md`, 2026-11-27), the design check of the coin catalogue rule behind ADR-0052's Reading of 2026-11-30 (`research/coin-catalogue.md`, 2026-11-30), the options for the reference closes' reuse licence with counsel's analysis (`research/data-licence.md`, 2026-12-01), how often the Red day banner meets each template behind `DOMAIN.md` §3.11 (`research/red-day-frequency.md`, 2026-12-02), the direction review behind ADR-0060 (`research/direction-review-2026-12.md`, 2026-12-07), the research on the owner's aim behind ADR-0061 (`research/revenue-ceiling-2026-12.md`, 2026-12-07), the M3 legal reads behind `docs/LEGAL.md` §9's items read on 2026-12-07 (`research/legal-reads-2026-12.md`, 2026-12-07), the measurement record's read of the server-side counts and the internet address behind `docs/LEGAL.md` §9's items read on 2026-12-08 (`research/legal-measurement-2026-12.md`, 2026-12-08), the measurement record's design behind ADR-0063 (`research/measurement-2026-12.md`, 2026-12-08), the spike behind M3's Keep (`research/keep-spike.md`, 2026-12-08), the design check, state model, cuts and open questions of M4's prototype (`research/prototype-2026-12.md`, 2026-12-15); nothing here is a rule |

Conventions for documents: plain words, dated facts with sources, no filler; one owner per fact,
every other document points to it; a path or command that does not exist yet carries a planned
marker (the rule: `docs/ENGINEERING.md` §2, checked by `pnpm lint:docs`). A document that describes
behaviour is updated in the same PR as the behaviour.
