# The measurement record: the design, 2026-12-08

Research date: **2026-12-08**. Scope: `docs/ROADMAP.md` M3, Done when 4: what M3 counts and where
(the door pages, the price page, the keep page, the price files), what the store keeps, the weekly
report and the ping that M4 builds (ADR-0061 decision 3). The legal reads it follows are
`docs/research/legal-measurement-2026-12.md` (planned: M3), cited as L1 and L2, and R4 of
`docs/research/legal-reads-2026-12.md`; the vendor facts are §10, cited as V1, V2, U1 and U2. Each
decision gives its reason, its error direction (whether the count it produces errs high or low) and
its source. Nothing here is built: session 6 builds §1 to §7 and §9 (`docs/ROADMAP.md` M3), M4 builds
§8. The decision itself is the ADR written from this file; this file is dated and never edited.

## What it replaces in ADR-0028

| ADR-0028 | Here |
|---|---|
| `events_daily (day, event, count)` and its five events | superseded: one hash per UTC day with eleven fixed fields (§4) |
| The Analytics port's event list | superseded: the counted paths of §1; nothing in the app emits an event |
| Plausible behind an in-app opt-in as the future path | superseded: the opt-in monthly ping (§8) |
| No script, no identifier, no cookie, no banner | kept |
| The CSP report counts, Sentry for errors | kept; the counts share the CSP counts' store (§4) |

## 1. Counted events and the counting point

| GET of | Field | Stands for |
|---|---|---|
| `/en/door/<slug>`, `/pt/door/<slug>` | `door:<slug>` | a door opened (six slugs, §4) |
| `/en/price`, `/pt/price` | `price:<offer>` | the price page opened, with the offer of that week |
| `/en/keep`, `/pt/keep` | `keep` | reached Keep (§2) |
| `/data/p/<COIN>-EUR.json` | `prices` | the page's first close of a page load (§3) |

- **Counting point: Vercel Routing Middleware**, `apps/web/middleware.ts` (planned: M3), at the root
  of the Vercel project, which is `apps/web` (ADR-0045 §1). Reason: it runs before the CDN cache (V1),
  so a page the CDN serves from its cache is still counted; a function behind a rewrite would make
  the pages uncacheable. Its runtime is Node.js, the API function's; what Vercel's "same runtime as
  your app" means for a static host with one Node.js function is not established (V1), so session 6
  proves the middleware on a preview before merging. Whether the rewrite below needs
  `@vercel/functions` (a new runtime dependency, with its sentence) or the documented response
  header alone is read by session 6 in the reference (V1). `docs/ARCHITECTURE.md`'s "Nothing runs in
  front of the pages" changes in that PR.
- **The matcher lists exactly the counted paths** (`config.matcher`, V1): without one the middleware
  runs on every request, static files included (V1). The middleware also holds the allow-list as a
  table from path to field; a path outside the table counts nothing. Error: none of its own.
- **The count runs in `context.waitUntil` after the request passes through unchanged** (V1), and
  fails open: a store error or timeout loses that one count and never delays, changes or fails the
  answer. The answer is the same counted or not (L1's cautious default). Error: low, by lost counts.
- **GET only.** A HEAD is not a view; it passes uncounted. Error: none for the four numbers.
- **The query string is never read.** The middleware reads the method and the URL's pathname and
  the UTC day from the clock, nothing else: no `x-forwarded-for`, `x-vercel-ip-country`, user agent,
  `Sec-Purpose`, `Referer` or cookie (L1's cautious default; V1 lists which headers carry what).
  Error: high, since crawlers and prefetches are counted (L1's Consequence; §9).
- **The UK route answers first in effect, and counts nothing.** The route in `apps/web/vercel.json`
  answers 451 to every path but its exemptions, and no counted path is exempt, so a UK visitor gets
  the 451 page whichever runs first. Where the middleware sits relative to that `routes` entry is
  not documented (V1, Not established; the Build Output API's routes carry `middlewarePath` without
  an ordering rule). Session 6 reads the order from the route list of a local Vercel build before
  merging (it cannot be observed from outside the UK) and records it in the PR. If the middleware
  runs first, a UK request for a counted path is counted while the visitor sees the 451 page. Error:
  high, and small, since the page that links to the doors is itself blocked in the UK (ADR-0029).
- **The price page renders the offer of the week.** The middleware rewrites `/en/price` (and
  `/pt/price`) to one of three prerendered pages, `/en/price/<offer>`, and counts that offer. The
  week is the ISO week, Monday 00:00 UTC to Sunday; the offer is the number of whole weeks since
  Monday 1970-01-05 modulo 3, in the order `yearly-pass`, `after-60-days`, `once`, so the cycle does
  not break at a year with 53 ISO weeks. Reason: a static page cannot change weekly without a
  build, and the middleware already runs on the path; the rewrite depends on the date only, never
  on the request. The three offer pages are linked from nowhere and their own paths count nothing.
  Error: none on the count; four weeks show two offers twice and one once, so §6 ranks the offers by
  opens per week shown. Source: ADR-0060 item 4 (the three offers), `docs/ROADMAP.md` M3 Done when 11.
- **Not counted:** the record page itself, a door or price page served from any cache below the
  middleware (there is none: it runs before the cache), and the 451 page.

## 2. The keep page

- **Keep's action is a plain link to `/en/keep` (or `/pt/keep`); its load is the counted "reached
  Keep".** The keep page reads the record from the tab's sessionStorage (same tab, same origin),
  so nothing of the record travels in the URL. Reason: a load is the only Keep signal the server can
  see without a script sending anything. Error: high by reloads and by a crawler that ignores the
  `nofollow` every page carries; low by an offline Keep (below). Source: `docs/ROADMAP.md` M3 Done
  when 8 (what Keep holds), L1's cautious default.
- **The worker today.** `apps/web/src/sw.ts` sends every same-origin document through a
  network-first route (cache "pages", a 10-second network timeout, 32 entries for 7 days) with the
  offline page `/~offline` as fallback, and keeps public pages out of the shell's navigation fallback
  by `PUBLIC_PAGES` in `apps/web/src/shell-navigation.ts`, which matches `/en/` only. A door page
  opened a second time offline, or after the timeout, would come from that cache uncounted.
- **What changes in session 6.** Before the network-first route, a network-only route for the door
  and price paths of both languages, with `/~offline` as its fallback; `PUBLIC_PAGES` extended to
  `/pt/` if session 5c has not done so. A door or price page is then counted at every open or shows
  the offline page. The worker reaches only someone who opened the app; a first visitor has none.
- **The keep page keeps the network-first copy**, so Keep works offline for someone who reached it
  once (it needs only the device's sessionStorage). An offline Keep is not counted. Error: low, and
  accepted: Keep working offline matters more than counting it.

## 3. The price files

- **What was found.** The app fetches `/data/prices/<COIN>-EUR.json`, the rates files and the index
  through `packages/app/src/lib/closes/reference-closes.ts` (the simulator, the log's close credit,
  the tax-year export). The worker has no route for `/data/prices/` and does not precache it, so
  each such fetch reaches the network. `apps/web/vercel.json` serves the folder with
  `public, max-age=0, must-revalidate`; `packages/config/vite/prices-plugin.ts` writes the files into
  the build. Counting `/data/prices/` would count the app; it stays uncounted.
- **The page fetches through `/data/p/<file>`**, a rewrite of `/data/p/(.*)` to `/data/prices/$1`
  generated by `apps/web/lib/vercel-config.ts` into `apps/web/vercel.json`. It works because no file
  exists under `/data/p/`: a rewrite cannot take over a path that holds a static file (V1). A header
  rule for `/data/p/(.*)` repeats the folder's `Cache-Control`, so every fetch revalidates and reaches
  the middleware; which header rule Vercel applies to a rewritten path is not established, so
  session 6's request test asserts the header on `/data/p/`.
- **One count per page load.** The island `apps/web/src/site/islands/record.ts` (planned: M3) fetches
  the first closes file of a page load through `/data/p/` and every later one through
  `/data/prices/`, so `prices` counts records started, not coins. The matcher accepts
  `^/data/p/[A-Z0-9]+-EUR\.json$` only; the coin in the path selects nothing and is never stored.
- **A 304 counts.** A revalidation is a page load that needed a close. Error: high, by a reload of a
  record restored from sessionStorage and by a guessed name under `/data/p/` that answers 404 (the
  middleware does not see the answer's status); low, by lost counts. Source: L1's cautious default
  (a path only the page uses), V1.

## 4. Stored and never stored

| Key | Fields (allow-listed in code) | Lifetime |
|---|---|---|
| `count:<UTC day>`, a hash | `door:bitcoin-address`, `door:bitpanda-key`, `door:other-assets`, `door:my-exchange`, `door:tax-figures`, `door:projection`; `price:yearly-pass`, `price:after-60-days`, `price:once`; `prices`; `keep` | 24 months |

- **The six slugs** follow the doors of `docs/ROADMAP.md` M3 Done when 11 in its order: a Bitcoin
  address, a Bitpanda read-only key, the other assets of a Trade Republic file, "my exchange is", the
  year's figures for a tax return, where this goes if I keep going. The exchange picked from "my
  exchange is"'s list is not counted: the allow-list has no field for it. Both languages count to
  the same field; the language is not kept. Reason: the gate reads doors, not languages.
- **Never stored:** an internet address, user agent, referrer, cookie, query string, coin, language
  or anything a person typed. No field is built from request data, so none can hold one.
- **Lifetime 24 months**, as the `csp:` keys of `apps/web/lib/csp-report/report.ts` (730 days).
- **Commands:** HINCRBY on the day's key always; EXPIRE when HINCRBY returns 1, the first count of
  that field that day. Session 6 adds this as a count method beside the store's `increment`, which
  spends three commands to enforce a field cap the fixed fields do not need. A lost EXPIRE leaves one
  day's key of at most eleven fields without an end; the report prints such a day (§7).
- **Arithmetic** against Upstash's free 500,000 commands a month (U1), which every command spends,
  pipelined or not (U1), shared with the CSP counts and the prices handler:

| Spender | Commands a month, at most |
|---|---|
| The last-good prices copy of `apps/web/lib/prices/handler.ts`: a SET per upstream fetch, one per 600 s | 4,464 |
| CSP counts: three per violation, budgeted at 1,000 violations | 3,000 |
| The counts' EXPIREs: eleven fields a day | 341 |
| The weekly report (§7): about 70 reads a run, five runs | 350 |
| Left for HINCRBY, one per counted request | about 491,800, some 15,800 a day |

  Gate 1 needs hundreds of counts in four weeks, so the quota binds only in a flood (§9). Past the
  quota, commands fail (U1): counts are lost and the site serves on. Error: low, in a flood only.
- **Previews use the memory store.** The variables live in Vercel's production environment only
  (§5), so a preview, `pnpm dev` and the e2e suite count into memory and never into the gate's
  numbers.
- **What Upstash's DPA and logs mean here.** The counts are field names and integers with no
  personal data, so the DPA's global processing by Upstash Inc. in the US (U2) carries none of the
  visitors'. The REST commands come from Vercel's function, so Upstash sees Vercel's address, never
  a visitor's; whether it logs a data command's client address is not established (U2). Its audit
  logs keep the address of whoever acts on the account, the owner, for 7 days on free (U2), and its
  logging sub-processor is in Denmark (U2): the owner's data as Upstash's customer, not the
  visitors'.

## 5. Variable names

- **The two pairs.** Vercel's Marketplace integration sets `KV_REST_API_URL`, `KV_REST_API_TOKEN` and
  `KV_REST_API_READ_ONLY_TOKEN` (U2); `apps/web/lib/server/store.ts` reads `UPSTASH_REDIS_REST_URL`
  and `UPSTASH_REDIS_REST_TOKEN` (also `.env.example`) and falls back to the memory store without a
  word when they are absent. Whether a custom prefix can produce the UPSTASH names is not
  established (U2).
- **Default:** session 6's store reads either pair, UPSTASH first, then KV. A production deployment
  (`VERCEL_ENV` is `production`) with neither pair writes one error line per instance at the first
  count instead of falling back silently; since Hobby keeps runtime logs one hour (V2), the weekly
  report's empty week (§7) is where the owner sees it. Error: low, every count of such a deployment.
- **The owner's step**, which gates session 6's merge (`docs/ROADMAP.md` M3, ADR-0061 decision 2):
  the database, free tier, in eu-central-1 (U1), created through the Marketplace or Upstash's console;
  its URL and full token in Vercel's production environment only, never preview or development; the
  read-only token (U2) with the URL in `apps/web/.env.local` for the report, never the full token.
  The PR waits, labelled `needs-owner`, until the owner confirms.
