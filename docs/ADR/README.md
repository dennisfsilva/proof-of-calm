# Architecture decision records

One file per decision, numbered. Format: context, options, decision, consequences; a "Disagreement"
section when the planning session disagreed with a decision taken before it and followed it anyway.
A superseded decision is replaced by a new ADR that links both ways.

Conventions (ADR-0046):

- An accepted ADR changes only in a dated `## Corrections recorded on <date>` section appended at the
  end; `## Readings` and `## Deviations` sections may be edited in place; nothing above those
  headings is edited. `pnpm lint:docs` compares each ADR with `main` and fails on an edit above them.
- An ADR is a decision, under 150 lines: context, options, decision, consequences. Design, evidence
  and measurements go to a dated file in `docs/research/`, which the ADR points to.

ADR-0001 to ADR-0015 record decisions the owner took before the planning session of 2026-10-16.
ADR-0016 onward record decisions made in that session after research (`docs/research/`).
ADR-0039 onward record decisions the owner took on 2026-10-17 in the growth session.
ADR-0042 onward record decisions the build session took while implementing the specification.
ADR-0060 records the owner's decision of 2026-12-07 on the direction review; ADR-0061 and ADR-0062 record the
re-plan that followed it the same day, with the owner's answers. ADR-0063 records the measurement
record of 2026-12-08, decided on the owner's delegation for the unattended M3 run. ADR-0064
records the owner's re-plan of 2026-12-14: M4 before the first share, gate 1 read after M4's launch.
ADR-0065 to ADR-0070 record the rework of December 2026 (#932), which the owner approved on screen on 2026-12-27:
the product, its picture and voice, its structure, its offer, the legal lines and the calendar. They replace ADR-0041,
ADR-0060 and ADR-0064. Start with them. ADR-0071 and ADR-0072 record what the re-plan of the same day decided on top of
them: how the new app is built beside the planner, and what a record without a plan stores and counts. ADR-0073 records
the owner's decision of 2026-12-29: a purchase has an age and no birthday, and the landing page says what the product
keeps. ADR-0074 records another of the same day: the 365-day calculator gets no page of its own.

The "Applies to" column names the paths or packages a change must read the ADR for; the rules files
in `.claude/rules/` list them per path.

| # | Title | Status | Applies to |
|---|---|---|---|
| 0001 | Rewrite from scratch in a monorepo; the prototype's logic becomes `packages/core` | Accepted; superseded in part by 0067 (the UX reference) | the repository; `packages/core` |
| 0002 | Web first as an installable PWA; store apps via Capacitor in M3; no React Native | Accepted; amended by 0041 (the store apps may ship before accounts); superseded in part by 0067 and 0070 (installing first; when store apps come) | `apps/web`, `apps/mobile` |
| 0003 | The usage loop is reminder → one tap → done | Accepted; superseded in part by 0060 (one mode of the product, not its one loop); superseded in part by 0067 (the home screen; reminders by email and push) | `packages/app` features: today, onboarding (the reminder step) |
| 0004 | Account by default, local allowed | Accepted; superseded in part by 0067 (an account by default) | `packages/app` features: onboarding, account (M3); `packages/app/src/lib/store` |
| 0005 | Stack: Next.js App Router, TypeScript strict, Tailwind, shadcn/ui, Supabase EU, Vercel, pnpm, Turborepo | Accepted; the runtime merging in `cn` superseded by 0043; superseded in part by 0045 (router and host: Vite with wouter, plan B; and the Base UI toast) | the repository; `pnpm-workspace.yaml` |
| 0006 | Prices through a server-side cache; historical closes bundled as static data | Accepted; superseded in part by 0067 (live prices) | `apps/web/server`, `apps/web/lib`; `packages/data` |
| 0007 | No exchange API connections in v1; CSV import in v1.1 | Accepted; amended by 0039, and by 0041 (CSV import for the launch exchanges in M2) and 0056 (Kraken, then Trade Republic; synthetic fixtures) | `packages/app/src/lib/adapters` (imports); `packages/core` import formats |
| 0008 | EU-first, worldwide-ready; i18n wired from day one | Accepted; amended by 0041 (pt-PT and German at the launch, M2); superseded in part by 0065 (German next, more languages by demand) | `packages/app/src/lib/i18n`, `packages/app/src/messages`; `packages/content` |
| 0009 | Templates, not recommendations | Accepted; superseded in part by 0060 (templates leave the first run); superseded in part by 0067 (its Reading on example images, for the landing page) | `packages/content/templates`; onboarding and Plan copy |
| 0010 | Free core forever; Plus tier later through a merchant of record | Accepted; amended by 0039; superseded in part by 0060 (the Plus tier, the published promise); superseded in part by 0068 (what Plus holds, its price and its date) | the product's scope; `packages/app` features: account, settings (M5) |
| 0011 | Honesty is a feature | Accepted; its placement list superseded by 0047 | every piece of copy; `docs/LEGAL.md`, `docs/CONTENT-STYLE.md` |
| 0012 | Coin prices in the pay currency by default, USD as the toggle | Accepted; superseded in part by 0072 (the second currency) | `packages/core` (prices, portfolio); `packages/app` features: settings, today |
| 0013 | No news, no sentiment, no alerts; the Red day page instead | Accepted; superseded in part by 0065, 0066 and 0067 (what "alerts" means; the price-change chips; the sentence written at set-up) | the product's scope; `packages/app` features: today, learn |
| 0014 | Country adaptation: profiles, cards, holding rules, tax-year export | Accepted; the currency a country change re-derives superseded in part by 0053; superseded in part by 0067 and 0069 (the country chosen in a set-up; the label "tax-free from") | `packages/content/jurisdictions`; `packages/core` (eligibility, lots, export) |
| 0015 | Content operations: the agent drafts, a human publishes | Accepted | `packages/content`; `.github/workflows` (the content review, M2) |
| 0016 | Functional core, imperative shell | Accepted; the location of the ports and adapters set by 0032 | `packages/core`; `packages/app/src/lib/ports`, `packages/app/src/lib/adapters` |
| 0017 | Exact arithmetic with a decimal type; strings in storage | Accepted | `packages/core` (money, units); `packages/app/src/lib/format` |
| 0018 | One date policy | Accepted; the location of `todayIn` superseded by 0042 | `packages/core` (dates); `packages/app/src/lib/adapters` (clock) |
| 0019 | Persistence: IndexedDB through `idb`, with the plan held in memory | Accepted | `packages/app/src/lib/adapters` (idb store), `packages/app/src/lib/store`; `packages/app/src/features/shell` (the newer-version screen) |
| 0020 | UI state management | Accepted; superseded in part by 0067 (silent drafts; the remembered chart range) | `packages/app/src/lib/store`; `packages/app` features |
| 0021 | Sync strategy and conflict handling | Accepted; the route handlers superseded by 0045 (functions in `server/`) | `packages/app/src/lib/store` (outbox); `apps/web` server functions (M3) |
| 0022 | Charts | Accepted; superseded in part by 0066 (a colour for each coin; the list of charts) | `packages/ui` (charts); `packages/core` (chart maths) |
| 0023 | i18n library and country-driven formatting | Accepted; next-intl superseded by `use-intl` (0045) | `packages/app/src/lib/i18n`, `packages/app/src/lib/format` |
| 0024 | Testing stack | Accepted; the Next Storybook framework and the brotli proxy superseded by 0045 | every package's tests; `apps/web/e2e`; `.github/workflows` |
| 0025 | Linting, formatting and the dependency rule | Accepted; the Next.js ESLint and knip plugins superseded by 0045 | `biome.json`, `eslint.config.mjs`, `knip.jsonc`, `packages/config`, `pnpm-workspace.yaml` |
| 0026 | Email provider | Accepted; its reason restated by 0044 (no promise that data stays in the EU); superseded in part by 0067 (the reminder by email) | `packages/app/src/lib/ports` (Mailer); `apps/web` server functions (M3) |
| 0027 | Error monitoring | Accepted; the Next.js SDK superseded by 0045 | `apps/web`; `packages/app/src/lib/errors` |
| 0028 | Analytics | Accepted; counting in route handlers and server actions superseded by 0045 (functions in `server/`); superseded in part by 0063 (`events_daily` and its five events, the Analytics port's event list, Plausible behind a toggle) | `apps/web` (server-side counting); `packages/app/src/lib/ports` (Analytics) |
| 0029 | UK visitors | Accepted; the proxy as the mechanism superseded by 0045 | `apps/web` (the UK block, the site pages), `apps/web/e2e` |
| 0030 | Client-side encryption of synced plans: v2, schema ready in v1 | Accepted; superseded in part by 0068 (encryption belongs to the first release of sync) | `packages/core` schemas; the database schema (M3) |
| 0031 | Jurisdiction content model | Accepted | `packages/content/jurisdictions`, `packages/content/src` |
| 0032 | Repository architecture and the store-wrapper build | Accepted; the Next.js hosts and `proxy.ts` superseded by 0045 | the repository; `packages/app`, `apps/web`, `apps/mobile` |
| 0033 | PWA and offline | Accepted; `@serwist/turbopack`, `app/manifest.ts` and `@serwist/window` superseded by 0045; superseded in part by 0067 (when an Apple device is asked to install; push), and by 0071 (the address an installed app opens on) | `apps/web` (the service worker, the manifest); `packages/app/src/lib/pwa` |
| 0034 | Forms, validation and numeric input | Accepted; superseded in part by 0067 (silent drafts) | `packages/app` features (forms, drafts); `packages/app/src/lib/format`; `packages/ui` inputs |
| 0035 | Authentication: one-time email code and passkeys, no password | Accepted; session handling in `proxy.ts` superseded by 0045 | `packages/app` features: account (M3); `apps/web` server functions (M3) |
| 0036 | Market data providers and licensing | Accepted; Next's Data Cache superseded by 0045; the credit's link superseded by 0050; the four coins of the reference closes and the hand-picked allow-list superseded by 0052; superseded in part by 0067 (live prices and recent charts) | `apps/web/server` (prices); `packages/data`; `tools` (the data pipeline, M2) |
| 0037 | Scheduled jobs | Accepted; superseded in part by 0067 (the reminder job) | `.github/workflows` (scheduled jobs); `apps/web/server` (the cron route, M3) |
| 0038 | Payments: merchant of record (deferred to M5, constraints recorded) | Accepted; its CSV-import finding settled by 0039 (all CSV import in the free core); superseded in part by 0068 (charging without a merchant of record) | `packages/app` features: account, settings (M5) |
| 0039 | Automation limits: no orders, no exchange keys, no address watching; CSV import in the free core | Accepted; its "same buy day" read by 0056 as the same month's buy, of at least half the estimate; its condition for reopening connections amended by 0060; superseded in part by 0068 and 0070 (what Plus keeps; the doors as the condition for connections) | the product's scope; `packages/app/src/lib/adapters` (imports); `apps/web/server` |
| 0040 | The name is Proof of Calm | Accepted; its Reading of 2026-12-15 (the name read: possible conflicts, not decided; the filing or a rename is the owner's question in `docs/LEGAL.md` §9); superseded in part by 0066 (when the name is filed as a trade mark) | `packages/app/src/lib/brand`; the site pages; `apps/web/lib/pwa` |
| 0041 | Position and launch plan | Accepted; superseded by 0065, 0068 and 0070 | `docs/GROWTH.md`; the site pages |
| 0042 | `todayIn` lives in the shell's Clock adapter | Accepted | `packages/app/src/lib/adapters` (clock); `packages/core` (dates) |
| 0043 | Class names are joined, not merged | Accepted; its plan-B trigger met, decided by 0045 | `packages/ui`; class names in `packages/app` |
| 0044 | No promise that data stays in the EU | Accepted | every piece of copy; `docs/LEGAL.md`; the site pages |
| 0045 | The hosts move to a Vite single-page app with wouter (ADR-0005's plan B) | Accepted; superseded in part by 0067 and 0070 (which pages search engines see), and by 0071 (one document for every app route) | `apps/web`, `apps/mobile`; `packages/app/src/lib/navigation` and `packages/app/src/lib/pwa`; `packages/ui` (the toast); `packages/app/src/features/shell` (the update prompt) |
| 0046 | Development process v2: the crew plugin, path-scoped rules, review tiers, deterministic sensors | Accepted; amended by 0061 (a stop at twice a topic's estimated sessions) | `.claude/`; `docs/`; `tools/lint`; `.github/`; the pull request and session issue shapes |
| 0047 | Disclosures at decision points | Accepted; superseded in part by 0060 (the acknowledged text, the placements); superseded in part by 0069 (the placements, the word budgets, the acknowledgement) | `docs/LEGAL.md` §4–§6, `docs/CONTENT-STYLE.md` §8, `docs/BENCHMARK.md`; every disclosure in `packages/content` and the message files |
| 0048 | Learn modules are MDX compiled at build, with flat front matter | Accepted; superseded in part by 0067 (Learn as a part of the app) | `packages/content` (the modules, the front matter parser); `packages/config/vite`; `packages/app` features: learn; the site pages |
| 0049 | Today boots on a generated rules file, not the country profile | Accepted | `packages/content` (`rules/`, `scripts/rules.ts`, the loaders); `packages/app/src/lib/services` (`browser.ts`, `use-profile.ts`, `hooks.ts`); `tools/size/today.ts` |
| 0050 | The CoinGecko credit is unlinked, at 14 px or larger | Accepted; superseded in part by 0067 (live prices) | `packages/app` features: today (the prices line), portfolio (the source line and credit, a holdings row chart's credit) |
| 0051 | The repository is public, from fresh history | Accepted; its fixture sentence amended by 0056 (synthetic fixtures) | the repository's settings and history; `docs/OWNER-SETUP.md` §1 and §3 |
| 0052 | The coin catalogue follows a published rule | Accepted; superseded in part by 0067 (the price route's allow-list, the paid price plan before launch) | `packages/content` (`coins.json`); `packages/app` features: onboarding, plan, settings (the coin picker); `apps/web/server` (the price route's allow-list); `packages/data`; `docs/research/letters` |
| 0053 | One currency per plan: a change of country asks before it relabels | Accepted; superseded in part by 0072 (one currency per record; no display currency) | `packages/core` (`actions/plan.ts`); `packages/app` features: settings (the country change), onboarding (the kept entries' currency question); `packages/app/src/lib/store` (`set-aside.ts`) |
| 0054 | A move between venues is one entry of kind `move`; its coin fee is the units sent less the units received | Accepted; "never from `to`" superseded in part by 0055 for the fee, and by 0067 and 0072 (what a network fee does to the average price) | `packages/core` (schema, lots, exports, backup); `packages/app` (storage rows, the Log, the tax-year header); `docs/research` (the move step) |
| 0055 | A move's fee that nothing outside its destination covers comes from the destination | Accepted | `packages/core` (lots, the cover refusal, the per-lot file); `packages/app` (Portfolio's notice, the Log's refusals, the tax-year header) |
| 0056 | Exchange CSV import: Kraken's ledger first, then Trade Republic, on synthetic fixtures | Accepted; superseded in part by 0067 (where the import's files are named), and by 0072 (an amount never holds a fee) | `packages/core` (the exchange readers, the import plan, the ids, the write); `packages/app` features: settings (the preview and the import); `packages/app/src/lib/adapters` (the export's ZIP reader); `docs/research/csv-import-exchanges.md` |
| 0057 | Translated content overlays: sparse prose over the English files, English the source of every number | Accepted | `packages/content` (the overlays under `i18n/` and their validation; `rules/<language>/` and the profile, rules and template-text loaders in a language; the facts overlay and its loader are cut, Corrections of 2026-11-16) |
| 0058 | The job that writes the private closes store runs in a private repository | Accepted; Decision 3 superseded in part by 0059 (the owner's token for the data pull request) | `.github/workflows` (the data dry run, M2); `tools` (the closes-store workflow and the pipeline's output lines, M2); the private repository's copy of the workflow |
| 0059 | The private job proposes the dataset to `main` by a pull request, with one fine-grained token of the owner's | Accepted | `tools` (the closes-store workflow's refresh and `publish` jobs, the pipeline's `revised` count, M2); `packages/data` (the data pull request and its merge); the private repository's secret `DATA_PR_TOKEN` |
| 0060 | The record first, the plan optional, and a public tool before any rebuild | Accepted; superseded by 0065 to 0070 | the product's scope; `docs/ROADMAP.md` from M3 on; the site pages; `packages/app` features; every piece of copy |
| 0061 | The re-plan from M3 on: two more counted doors, the test's hosting, German set aside, and a stop at twice the planned sessions | Accepted; its Reading of 2026-12-11 on decision 2 (Pro before the first share) replaced by 0064 (Hobby until M4's launch); superseded in part by 0070 (items 1 to 3 and 7) | `docs/ROADMAP.md` from M3 on; `docs/BUILD-PROMPT.md`; the site pages (the counted doors); every German file |
| 0062 | Legal and trade-mark questions are answered by research on primary sources, not by a hired lawyer or attorney | Accepted; superseded in part by 0066 and 0069 (the filing; the cautious default) | `docs/LEGAL.md`, `docs/BENCHMARK.md`; the legal and trade-mark research files; `.claude/rules/legal.md` |
| 0063 | The measurement record: path counts at the server per UTC day, and an opt-in monthly ping | Accepted; gate 1's read moved after M4's launch by 0064 (its Reading of 2026-12-14); superseded in part by 0070 (what is counted; gate 1's numbers and report) | `apps/web` (the counted paths, the counts' store; the ping's route, M4); the site pages (the doors, the price page, the keep page); `docs/LEGAL.md` (the Privacy text, the cookie-free statement); `packages/app` features: settings (the ping's switch, M4) |
| 0064 | M4 before the first share: gate 1 read after the launch, Hobby until then, and no recurring cost before it | Accepted; superseded by 0070 | `docs/ROADMAP.md` (M3's close, Gate 1, M4); `docs/RELEASE.md`'s launch list; `docs/LEGAL.md` §5 and §9; `docs/OWNER-SETUP.md` §3 |
| 0065 | A private long-view tracker for crypto bought to hold, Portugal first | Accepted; superseded in part by 0073 (the day a purchase turns a year older, as part of what the product is) | the product's scope; the countries whose dates are shown; `packages/app` features |
| 0066 | Time, kept: the strip, the marks and the voice | Accepted; superseded in part by 0073 (a purchase's birthday as a word, a day and a moment) | `packages/ui` (tokens, charts); every piece of copy; the site pages; `docs/design-reference/` |
| 0067 | A public site, and an app of four destinations that opens without an account | Accepted; superseded in part by 0073 (a birthday as a reason to come back and in the calendar file) | the site pages; `packages/app` features; `packages/app/src/lib/navigation`; the prices a screen shows |
| 0068 | The record is free, and Plus is bought once | Accepted | the pricing page; `packages/app` features: Before you sell, the year as a document; what is free |
| 0069 | Seven hard lines from the law, and every other question goes to the owner as a risk | Accepted | `docs/LEGAL.md`; `.claude/rules/legal.md`; the counsel role; every piece of copy |
| 0070 | Public pages by the end of February, the free app by April, and a read on 30 June 2027 | Accepted; superseded in part by 0074 (the calculator among the pages of 28 February) | `docs/ROADMAP.md` from M4 on; `docs/GROWTH.md`; `docs/RELEASE.md`; `docs/OWNER-SETUP.md`; the counts |
| 0071 | The new app is built beside the planner and takes its place in one switch | Accepted; superseded in part by 0073 (where the site's button leads until the app opens) | `packages/app/src/features` and `packages/app/src/lib/navigation`; `apps/web` (the documents, the worker, the manifest, `vercel.json`); `packages/ui` (the two looks); the trial database |
| 0072 | A record without a plan: what it stores and what its figures count | Accepted | `packages/core` (schema, portfolio, actions, export, import); `packages/app/src/lib/adapters` and `packages/app/src/lib/store`; every screen that shows Invested, an average price or an estimate; the daily closes |
| 0073 | A purchase has an age, and no birthday | Accepted | every piece of copy on time held; the landing page; `packages/core` (ages); `packages/app` features: Home, a purchase, Plan, a month and a year, the calendar file; `docs/design-reference/` |
| 0074 | The 365-day calculator gets no page of its own | Accepted | the site pages; `docs/GROWTH.md`; the counted pages; `docs/design-reference/` |

Template:

```markdown
# ADR-NNNN: Title

Status: Accepted · Date: YYYY-MM-DD · Deciders: …

## Context
## Options considered
## Decision
## Consequences
## Disagreement (optional)
## Corrections recorded on YYYY-MM-DD (appended after acceptance; never edit above it)
```
