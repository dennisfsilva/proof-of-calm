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
  Error: none on the count; four weeks show one offer twice and two once, so §6 ranks the offers by
  opens per week shown. Source: ADR-0060 item 4 (the three offers), `docs/ROADMAP.md` M3 Done when 11.
- **Not counted:** the record page itself, the 451 page and every path outside the table.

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
| The same handler's `lastGood`: a GET of `prices:last` on every request that reaches a cold instance while the upstream fails; the 503 it then answers is `no-store`, so the CDN absorbs none | unbounded: driven by traffic during an upstream outage |
| CSP counts: three per violation, budgeted at 1,000 violations | 3,000 |
| The counts' EXPIREs: eleven fields a day | 341 |
| The weekly report (§7): about 70 reads a run, five runs | 350 |
| Left for HINCRBY, one per counted request | about 491,800 (15,800 a day) in a month without an outage; less one GET per such request in one |

  Session 6 bounds the GET: `lastGood` keeps what it read for the instance, the copy or its absence,
  until its next upstream attempt (one a minute), so a cold instance spends one GET a minute at most;
  a failing test in `apps/web/lib/prices/handler.test.ts` first. Gate 1 needs hundreds of counts in
  four weeks, so the quota binds only in a flood or a long outage (§9). Past the quota, commands
  fail (U1): counts are lost and the site serves on. Error: low, in those only.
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
  its URL and full token in Vercel's production environment only, never preview, development or
  `apps/web/.env.local`, which `pnpm dev` (`apps/web/scripts/dev-api-plugin.ts`) and the e2e and
  local Lighthouse server (`tools/serve/vercel-local.ts`) load into the process. For the report, the
  URL and the read-only token (U2) go in `apps/web/.env.local` as `COUNTS_READ_URL` and
  `COUNTS_READ_TOKEN`, names no other code reads: the store never reads them, so local runs still
  count into memory (§4). Session 6 documents the pair in `.env.example`. The PR waits, labelled
  `needs-owner`, until the owner confirms.

## 6. Gate 1's four numbers

The thresholds are `docs/ROADMAP.md`'s, Gate 1, quoted; that section owns them. Each is read over
the four weeks from the first share, whose date the owner writes in the gate issue.

| Threshold | Counted as | Error direction |
|---|---|---|
| "at least 150 records made by strangers" | the sum of `prices`, less the owner's own production records noted in the gate issue | high: reloads, people the owner asked to try it, an unnoted own record, deliberate inflation (§9); low: lost counts |
| "at least one in five of them reaching Keep" | the sum of `keep` over the sum of `prices` | either way: both sides err high by reloads and deliberate inflation (§9), `keep` also by crawlers and low by an offline Keep |
| "at least 25 opens of the price page" | the sum of the three `price:` fields, less the owner's noted opens | high: crawlers that ignore `nofollow`, a browser's prerender, reloads, deliberate inflation (§9) |
| "three of five watched people finishing unaided" | not counted: the owner's note of each watched session in the gate issue | not from the store; the watcher's presence errs high |

- **Strangers.** No count can tell a stranger from the owner, by design (§1). The owner checks the
  page on previews, which count into memory (§4), and notes in the gate issue each record made and
  each price page opened on production; the report subtracts nothing by itself.
- **The ranking** the closing PR carries (`docs/ROADMAP.md` Gate 1): the doors by opens over the
  four weeks; the offers by opens per week shown (§1).

## 7. The weekly report

- **`tools/counts/report.ts` (planned: M3)**, dependency-free Node with a test beside it, run by hand
  from the repository root. It sends Upstash REST commands with `fetch`, using `COUNTS_READ_URL` and
  `COUNTS_READ_TOKEN` from `apps/web/.env.local` and no other name (§5). Inputs: the first share's
  date and the last day, by default yesterday in UTC.
- **Commands:** HGETALL on `count:<day>` for each day from the first share, named one by one, since
  the read-only token refuses SCAN and KEYS (U2); TTL on the last seven days' keys. Whether that
  token allows HGETALL is not established (U2): if it is refused, HMGET with the eleven fields, the
  same one command a day. At most about 70 reads a run (§4).
- **Output, printed only:** one Markdown table with a row per day of the last seven and a column per
  field, its totals row; the totals since the first share; the four numbers of §6 with their
  thresholds, "watched" written as not counted; a line for each day whose key has no expiry; a line
  when the seven days hold no count at all, pointing to §5's variables. Session 8 pastes it into
  the gate issue each week (`docs/ROADMAP.md` M3).

## 8. The ping (M4)

- **What is sent:** a PUT to `/api/ping` with no body, no query string, no header of the app's and
  no credentials, once per UTC month, at the first open of the app that month while the switch is
  on. No crawler, prefetch or cache sends or answers a PUT. PUT is not a CORS-safelisted method and
  no form sends one, so a browser on another site sends a preflight first; the route answers it with
  the API's `preflight` of `apps/web/lib/http/cors.ts`, 204 for the allow-listed origins (the
  product's and the Capacitor wrapper's) and 403 otherwise, so no third-party page can make a
  browser send the ping. The app sends it same-origin, without a preflight. The preflight reads
  `Origin` to answer CORS, as every API route does, and counts nothing. The PUT's handler reads the
  method and the path only, counts INCR on `ping:<YYYY-MM>`, with EXPIRE when INCR returns 1 (24
  months), and answers 204 with `no-store`. `/api/ping` joins the API rewrite in
  `apps/web/lib/vercel-config.ts`. A script can still send it (§9).
- **What the device keeps:** "on" and the last month sent, nothing else; nothing derived from the
  record leaves the device (R4.q7). The month is stored before the send and nothing is retried.
  Error: low by a failed send; high by one person's second device, a storage cleared mid-month or a script (§9).
- **The switch** in Settings: off by default and not pre-set (R4.q22); a note beside it says what is
  sent, how often, to whom and why, and that switching it off at any time stops it (R4.q1, R4.q21);
  switching it off is one action at the same place and removes both stored values. No words here.
- **How consent is shown:** by the code and its tests, never by a record of the person. The only
  writer of "on" is the switch's handler; tests pin that no ping leaves without "on", that the
  default is off and that switching off removes both values. Reason: a stored consent would need an
  identifier, and Art. 11(1) does not oblige a controller to acquire information to identify a
  person only to comply (L2.q12); reading it as covering the ping is an inference (L2's Reading).
  Whether this shows consent as R4.q20 asks is not settled: `docs/LEGAL.md` §9's ping item stays
  open, and M4 builds the ping under this default.
- **The address:** the host receives it with the ping as with any request; the Privacy text says so
  (L2's Consequence). One command a month per active device, plus one EXPIRE, against §4's quota.

## 9. Abuse and inflation

| Source | What holds it | Error |
|---|---|---|
| Crawlers: `noindex` does not stop a fetch | every page's `X-Robots-Tag: noindex, nofollow` keeps a compliant crawler off the links; once indexing is switched on, the robots.txt of `apps/web/lib/site/indexing.ts` disallows the counted paths (session 6 adds the lines) | high, by crawlers that ignore both |
| Prefetch and prerender | the pages declare no prefetch link and no speculation rules; a browser's own prediction can still load a page, and the headers that mark it are not read (L1) | high |
| Reloads | none: each load is a count | high |
| The owner's visits | previews count into memory; production uses noted in the gate issue (§6) | high where not noted |
| Lighthouse | `lighthouse-vercel` measures production after each deployment; no URL in `apps/web/lighthouserc.json`, mapped to the deployment by `tools/lighthouse/vercel.ts`, is a counted path, and `/` fetches no price file without input; a session-6 test fails when one matches the middleware's matcher | none while the test holds |
| End-to-end runs | local builds and previews count into memory (§4); the preview checklist refuses production | none |
| Deliberate inflation: a script looping on a counted path, or a third-party page whose visitors' browsers request one (an `img` or a no-cors fetch of `/data/p/<COIN>-EUR.json` is sent and counted even where CORP and `frame-ancestors` block the answer), from many addresses | nothing in the count, which reads no address, `Origin` or `Sec-Fetch-Site` (L1's default); the one WAF rule holds one address only; the gate is read against it (below) | high, and enough to pass a threshold of 150 or 25 |
| The ping (§8): a script sending PUTs, `curl` included | the WAF rule, per address; a browser on another site cannot send it (§8) | high: the month-two return is read below |

- **Reading the gate against inflation**, within L1's default: the report prints a row per day (§7)
  and the owner reads the days, not only the totals; the watched sessions (§6) are the cross-check;
  no page or post points to a counted path (this repository is public, so that only lowers the
  odds). The owner's rule: a day that looks like a burst, a count far above its neighbours that no
  share of the owner's explains, is left out of the sums and named in the gate issue with its
  numbers. The ping's month-two return is read the same way, against month one.

- **A flood.** Each counted request is a CDN request and a middleware run billed as fluid compute
  (V2). Upstash's quota goes first: some 490,000 counted requests in a month exhaust it (fewer
  during an upstream outage, §4), after which
  counts fail and the site serves on (§4). Vercel's Hobby caps (1,000,000 CDN requests and 1,000,000
  function invocations a month, 4 CPU-hours, 360 GB-hours) pause the whole deployment with
  `503 DEPLOYMENT_PAUSED` until the owner acts, and Hobby cannot buy more (V2).
- **The owner's lever** is Hobby's one WAF rate-limit rule, keyed by IP or JA4, over windows of 10
  seconds to 10 minutes (V2). `docs/SECURITY.md` §2 owns the rule and plans one per IP over the API at
  launch; on Hobby the one rule covers the API paths and the counted paths together, an edit for the
  PR that builds the counts. That is the firewall reading the address to secure the site, the host's
  processing under L2's cautious default, never the count reading it.

## 10. Vendor facts

A research agent of this session read every page on 2026-12-08 and quoted the passage each row
rests on.

| Id | Fact | Source |
|---|---|---|
| V1 | Routing Middleware is on all plans; Node.js is the default runtime | https://vercel.com/docs/routing-middleware/getting-started |
| V1 | A root middleware file or `proxy.entrypoint`; `config.matcher` limits the paths; `context.waitUntil` runs after the response | https://vercel.com/docs/routing-middleware/js-reference |
| V1 | It runs before the cache; without a matcher, on every request, static files included | https://vercel.com/docs/routing-middleware |
| V1 | A rewrite's source should not be a file: the file takes precedence | https://vercel.com/docs/project-configuration/vercel-json |
| V1 | `x-forwarded-for` and `x-real-ip` hold the client's address | https://vercel.com/docs/headers/request-headers |
| V2 | Hobby a month: 1,000,000 CDN requests, 10 GB Fast Origin Transfer, 4 CPU-hours, 360 GB-hours, 1,000,000 invocations | https://vercel.com/docs/plans/hobby |
| V2 | Middleware is priced as fluid compute; an I/O wait bills memory, not CPU | https://vercel.com/docs/routing-middleware, https://vercel.com/docs/functions/usage-and-pricing |
| V2 | Past the caps the deployment answers `503 DEPLOYMENT_PAUSED` and stays paused until acted on; Hobby cannot buy more usage | https://vercel.com/docs/functions/usage-and-pricing, https://vercel.com/pricing |
| V2 | Hobby: three custom rules, one of them a rate limit keyed by IP or JA4, windows of 10 s to 10 min | https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting |
| V2 | Hobby keeps runtime logs one hour; log details show no address | https://vercel.com/docs/limits, https://vercel.com/docs/logs/runtime |
| U1 | Free: 500,000 commands a month, one database; commands past the quota return an exception | https://upstash.com/pricing/redis, https://upstash.com/docs/redis/help/faq |
| U1 | Every command bills, inside a pipeline or transaction too; eu-central-1 (Frankfurt) is a listed region | https://upstash.com/docs/redis/overall/billing, https://upstash.com/docs/redis/features/globaldatabase |
| U2 | The read-only token allows reads only and refuses SCAN and KEYS | https://upstash.com/docs/redis/features/restapi |
| U2 | The Marketplace sets `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN` | https://upstash.com/docs/redis/howto/vercelintegration |
| U2 | Audit logs show the actor's address, kept 7 days on free; the logging sub-processor, Humio, is in Aarhus, Denmark | https://upstash.com/docs/common/account/auditlogs, https://upstash.com/static/trust/subprocessors.pdf |
| U2 | The DPA allows processing worldwide; Upstash Inc. receives European data in the US | https://upstash.com/static/trust/dpa.pdf (April 2025) |

Not established, and where it bears:

- The middleware's order against the `routes` entry of the UK block (§1: session 6 reads it).
- What "same runtime as your app" means for this host (§1: proven on a preview).
- Whether a `routes` entry, unlike a rewrite, overrides a static file, and which header rule applies
  to a rewritten path (§3: the request test asserts the header).
- Whether `Sec-Purpose` or `Purpose` reach the code (§9: not read either way, L1).
- Whether a middleware run counts as a function invocation, its maximum duration, which bounds
  `waitUntil`, and its latency (§1, §9).
- Whether the read-only token allows HGETALL (§7: HMGET otherwise).
- Whether a custom prefix yields the UPSTASH names (§5: the store reads both pairs).
- Whether Upstash logs a data command's client address, and where REST traffic to eu-central-1 is
  processed (§4: the client is Vercel's function either way).
