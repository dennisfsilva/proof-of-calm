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
  of the Vercel project, `apps/web` (ADR-0045 §1). Reason: it runs before the CDN cache (V1), so a
  cached page is still counted; a function behind a rewrite would make the pages uncacheable. Its
  runtime is Node.js; what "same runtime as your app" means for this host is not established (V1),
  so session 6 proves it on a preview before merging, and reads in the reference whether the rewrite
  below needs `@vercel/functions` (a new runtime dependency, with its sentence) or the response
  header alone (V1). `docs/ARCHITECTURE.md`'s "Nothing runs in front of the pages" changes in that PR.
- **The matcher lists exactly the counted paths** (`config.matcher`; without one the middleware runs
  on every request, static files included, V1); a table from path to field is the allow-list, and a
  path outside it counts nothing. Error: none of its own.
- **The count runs in `context.waitUntil` after the request passes through unchanged** (V1), and
  fails open: a store error or timeout loses that one count and never delays, changes or fails the
  answer, which is the same counted or not (L1's cautious default). Error: low, by lost counts.
- **GET only.** A HEAD is not a view; it passes uncounted. Error: none for the four numbers.
- **The query string is never read.** The middleware reads the method, the pathname and the UTC day
  from the clock, nothing else: no `x-forwarded-for`, `x-vercel-ip-country`, user agent,
  `Sec-Purpose`, `Referer` or cookie (L1's cautious default; V1 lists which headers carry what).
  Error: high, since crawlers and prefetches are counted (L1's Consequence; §9).
- **The UK route answers first in effect, and counts nothing.** The route in `apps/web/vercel.json`
  answers 451 to every path but its exemptions, none of them counted, so a UK visitor gets the 451
  page whichever runs first. The middleware's place against that `routes` entry is not documented
  (V1, §10's Not established; the Build Output API's routes carry `middlewarePath` without an
  ordering rule). Session 6 reads it from a local Vercel build's route list before merging, since it
  cannot be observed from outside the UK, and records it in the PR. If the middleware runs first, a
  UK request for a counted path is counted while the visitor sees the 451 page. Error: high, and
  small, since the page that links to the doors is itself blocked in the UK (ADR-0029).
- **The price page renders the offer of the week.** The middleware rewrites `/en/price` (and
  `/pt/price`) to one of three prerendered pages, `/en/price/<offer>`, and counts that offer: whole
  weeks since Monday 1970-01-05 00:00 UTC modulo 3, in the order `yearly-pass`, `after-60-days`,
  `once`, so a 53-week ISO year breaks nothing. Reason: a static page cannot change weekly without a
  build; the rewrite depends on the date only, never on the request. The offer pages are linked from
  nowhere and count nothing on their own paths. Error: none on the count; four weeks show one offer
  twice, so §6 ranks the offers by opens per week shown. Source: ADR-0060 item 4, `docs/ROADMAP.md`
  M3 Done when 11.
- **Not counted:** the record page itself, the 451 page and every path outside the table.

## 2. The keep page

- **Keep's action is a plain link to `/en/keep` (or `/pt/keep`); its load is the counted "reached
  Keep".** The keep page reads the record from the tab's sessionStorage, so nothing of it travels in
  the URL. Reason: a load is the only Keep signal the server sees without a script sending anything.
  Error: high by reloads and crawlers that ignore `nofollow`; low by an offline Keep (below).
  Source: `docs/ROADMAP.md` M3 Done when 8 (what Keep holds), L1's cautious default.
- **What leaves the device, read against Done when 6 and 9.** Opening a door, the price page or Keep
  sends a page request the server counts by its path, beside the price file's. Done when 6's
  "Nothing leaves the device but the request for a coin's price file" is the roadmap's words; this
  design reads it as: nothing a person typed leaves the device, and the page requests a person makes
  are counted by path. The trust block's "exactly what leaves the device" (Done when 9) names them.
- **The worker today.** `apps/web/src/sw.ts` sends every same-origin document network-first (cache
  "pages", a 10-second timeout, 32 entries for 7 days, `/~offline` as fallback), and `PUBLIC_PAGES`
  in `apps/web/src/shell-navigation.ts`, matching `/en/` only, keeps public pages out of the shell's
  fallback. A door page opened again offline, or after the timeout, would come from cache uncounted.
- **What changes in session 6.** Before that route, a network-only route for the door and price
  paths of both languages, `/~offline` as fallback; `PUBLIC_PAGES` takes `/pt/` if session 5c has
  not. A door or price page is then counted at every open or shows the offline page. The worker
  reaches only someone who opened the app.
- **The keep page keeps the network-first copy**, so Keep works offline for someone who reached it
  once; an offline Keep is not counted. Error: low, and accepted: Keep offline matters more.

## 3. The price files

- **What was found.** The app fetches `/data/prices/<COIN>-EUR.json`, the rates files and the index
  through `packages/app/src/lib/closes/reference-closes.ts`; the worker neither routes nor precaches
  `/data/prices/`, and `apps/web/vercel.json` serves it with `public, max-age=0, must-revalidate`
  (`packages/config/vite/prices-plugin.ts` writes the files). Counting `/data/prices/` would count
  the app; it stays uncounted.
- **The page fetches through `/data/p/<file>`**, a rewrite to `/data/prices/$1` generated by
  `apps/web/lib/vercel-config.ts`; no file exists under `/data/p/`, and a rewrite cannot take over a
  static file's path (V1). A header rule repeats the folder's `Cache-Control`, so every fetch
  revalidates and reaches the middleware; which header rule applies to a rewritten path is not
  established, so session 6's request test asserts the header on `/data/p/`.
- **One count per page load.** The island `apps/web/src/site/islands/record.ts` (planned: M3) fetches
  the first closes file of a page load through `/data/p/` and every later one through
  `/data/prices/`, so `prices` counts records started, not coins. The matcher accepts
  `^/data/p/[A-Z0-9]+-EUR\.json$` only; the coin selects nothing and is never stored. Choosing the
  path by the fetch's order goes beyond L1's cautious default (a path only the page uses): the path
  then also says "first of this page load", which is not the resource's identification, an
  inference against L1.q10, which `docs/LEGAL.md` §9's L1 item names. It is the owner's to weigh
  before the first share, with L1 open: session 6's doors PR builds it, and its body asks the owner
  yes or no. On a no, the page fetches every closes file through `/data/p/`, and `prices` counts
  files, not records (§6 names what that changes).
- **A 304 counts:** a page load that needed a close. Error: high, by a reload of a restored record
  and by a guessed name under `/data/p/` that answers 404 (the middleware does not see the status);
  low, by lost counts. Source: L1's cautious default, V1.

## 4. Stored and never stored

| Key | Fields (allow-listed in code) | Lifetime |
|---|---|---|
| `count:<UTC day>`, a hash | `door:bitcoin-address`, `door:bitpanda-key`, `door:other-assets`, `door:my-exchange`, `door:tax-figures`, `door:projection`; `price:yearly-pass`, `price:after-60-days`, `price:once`; `prices`; `keep` | 24 months |

- **The six slugs** follow the doors of `docs/ROADMAP.md` M3 Done when 11 in its order: a Bitcoin
  address, a Bitpanda read-only key, the other assets of a Trade Republic file, "my exchange is", the
  year's figures for a tax return, where this goes if I keep going. The exchange picked from "my
  exchange is"'s list is not counted: the allow-list has no field for it. Both languages count to
  the same field; the language is not kept. Reason: the gate reads doors, not languages.
- **What the counts never store:** an internet address, user agent, referrer, cookie, query string,
  coin, language or anything a person typed. The request's path only picks one of the fixed fields;
  no field is built from it or any other request data. The host still receives the internet address
  with every counted request, as with any request (L2's Consequence); the count never reads it.
- **Lifetime 24 months**, as the `csp:` keys of `apps/web/lib/csp-report/report.ts` (730 days).
- **Commands:** HINCRBY on the day's key; EXPIRE when it returns 1. Session 6 adds this as a count
  method beside the store's `increment`, whose three commands enforce a field cap the fixed fields do
  not need. A lost EXPIRE leaves one day's key without an end; the report prints such a day (§7).
- **Arithmetic** against Upstash's free 500,000 commands a month, which every command spends,
  pipelined or not (U1), shared with the CSP counts and the prices handler:

| Spender | Commands a month, at most |
|---|---|
| The last-good prices copy of `apps/web/lib/prices/handler.ts`: a SET per upstream fetch, one per 600 s | 4,464 |
| The same handler's `lastGood`: a GET of `prices:last` on every request that reaches a cold instance while the upstream fails. With a copy younger than 24 h it answers a stale 200 with `public, s-maxage=60`, which each CDN region treats as fresh for 60 s (V1); with none, or when the GET fails, a 503 with `no-store`, which the CDN keeps not at all | unbounded: driven by traffic during an outage, through the empty store's 503s and the URLs the CDN holds no copy of, such as other query strings |
| CSP counts: three per violation, budgeted at 1,000 violations | 3,000 |
| The counts' EXPIREs: eleven fields a day | 341 |
| The weekly report (§7): about 70 reads a run, five runs | 350 |
| Left for HINCRBY, one per counted request | about 491,800 (15,800 a day) in a month without an outage; less one GET per such request in one |

  Session 6 bounds the GET: `lastGood` keeps what it read for the instance, the copy or its absence,
  until its next upstream attempt (one a minute), so a cold instance spends one GET a minute at most;
  a failing test in `apps/web/lib/prices/handler.test.ts` first. Gate 1 needs hundreds of counts in
  four weeks, so the quota binds only in a flood or a long outage (§9). Past the quota, commands
  fail (U1): counts are lost and the site serves on. Error: low, in those only.
- **Previews use the memory store.** The store's variables live in Vercel's production environment
  only (§5), so a preview, `pnpm dev` and the e2e suite never count into the gate's numbers.
- **What Upstash's DPA and logs mean here.** The counts are field names and integers, so the DPA's
  processing by Upstash Inc. in the US (U2) carries none of the visitors' data. The commands come
  from Vercel's function, so Upstash sees Vercel's address rather than a visitor's: an inference from
  this design; whether it logs a command's client address is not established (U2). Its audit logs
  keep the owner's address 7 days on free, with a logging sub-processor in Denmark (U2). The Privacy
  text says of the host and the address what `docs/LEGAL.md` §9's L2 item sets; its retention
  sentence for the host waits for the owner's read of the host's retention and locations before the
  first share. It promises nothing about Upstash's logs, which §10 leaves not established.

## 5. Variable names

- **The two pairs.** Vercel's Marketplace integration sets `KV_REST_API_URL`, `KV_REST_API_TOKEN` and
  `KV_REST_API_READ_ONLY_TOKEN` (U2); `apps/web/lib/server/store.ts` reads `UPSTASH_REDIS_REST_URL`
  and `UPSTASH_REDIS_REST_TOKEN` (`.env.example`), silently memory without them. Whether a custom
  prefix yields the UPSTASH names is not established (U2).
- **Default:** session 6's store reads either pair, UPSTASH first. A production deployment
  (`VERCEL_ENV` is `production`) with neither writes one error line per instance at the first count;
  since Hobby keeps runtime logs one hour (V2), the owner sees it as the report's empty week (§7).
  Error: low, every count of such a deployment.
- **The owner's step**, which gates session 6's merge (`docs/ROADMAP.md` M3, ADR-0061 decision 2):
  the database, free tier, in eu-central-1 (U1), through the Marketplace or Upstash's console; its
  URL and full token in Vercel's production environment only, never preview, development or
  `apps/web/.env.local`, which `pnpm dev` (`apps/web/scripts/dev-api-plugin.ts`) and the e2e and
  local Lighthouse server (`tools/serve/vercel-local.ts`) load. For the report, the URL and the
  read-only token (U2) go there as `COUNTS_READ_URL` and `COUNTS_READ_TOKEN`, names the store never
  reads, so local runs still count into memory (§4); session 6 documents them in `.env.example`. The
  PR waits, labelled `needs-owner`, until the owner confirms.

## 6. Gate 1's four numbers

The thresholds are `docs/ROADMAP.md`'s, Gate 1, quoted; that section owns them. Each is read over
the four weeks from the first share, whose date the owner writes in the gate issue.

| Threshold | Counted as | Error direction |
|---|---|---|
| "at least 150 records made by strangers" | the sum of `prices`, less the owner's own production records noted in the gate issue | high: reloads, people the owner asked to try it, an unnoted own record, deliberate inflation (§9), and on the owner's no (§3) by the coins per record; low: lost counts |
| "at least one in five of them reaching Keep" | the sum of `keep` over the sum of `prices` | either way: both sides err high by reloads and deliberate inflation (§9), `keep` also by crawlers and low by an offline Keep; on the owner's no (§3), the share errs low by the coins per record |
| "at least 25 opens of the price page" | the sum of the three `price:` fields, less the owner's noted opens | high: crawlers that ignore `nofollow`, a browser's prerender, reloads, deliberate inflation (§9) |
| "three of five watched people finishing unaided" | not counted: the owner's note of each watched session in the gate issue | not from the store; the watcher's presence errs high |

- **Strangers.** No count tells a stranger from the owner (§1). The owner checks the page on
  previews (memory, §4) and notes in the gate issue each record made and price page opened on
  production; the report subtracts nothing by itself.
- **The ranking** the closing PR carries (`docs/ROADMAP.md` Gate 1): the doors by opens over the
  four weeks; the offers by opens per week shown (§1).

## 7. The weekly report

- **`tools/counts/report.ts` (planned: M3)**, dependency-free Node with a test beside it, run by hand
  from the repository root. It sends Upstash REST commands with `fetch`, using `COUNTS_READ_URL` and
  `COUNTS_READ_TOKEN` from `apps/web/.env.local` and no other name (§5). Inputs: the first share's
  date and the last day, by default yesterday in UTC.
- **Commands:** HGETALL on `count:<day>` for each day from the first share, named one by one (the
  read-only token refuses SCAN and KEYS, U2), or HMGET with the eleven fields if it refuses HGETALL,
  which is not established (U2); TTL on the last seven days' keys. At most about 70 reads (§4).
- **Output, printed only:** a Markdown table with a row per day of the last seven, a column per field
  and a totals row; the totals since the first share; §6's four numbers with their thresholds,
  "watched" as not counted; a line per day whose key has no expiry; a line when the seven days hold
  no count, pointing to §5. Session 8 pastes it into the gate issue each week (`docs/ROADMAP.md` M3).

## 8. The ping (M4)

- **What is sent:** a PUT to `/api/ping` with no body, no query string, no header of the app's and
  no credentials, once per UTC month, at the first open of the app that month while the switch is
  on. The browser's own headers and the internet address reach the host with it, as with any
  request (L2's Consequence); the Privacy text names the address the host receives (`docs/LEGAL.md`
  §9's L2 item), and the switch's note never says nothing else is sent. No crawler, prefetch or cache sends or answers a PUT, and no form sends one. PUT is
  not CORS-safelisted, so a cross-origin caller sends a preflight first; the route answers it with
  the API's `preflight` (`apps/web/lib/http/cors.ts`): 204 for the allow-listed origins, the
  product's and the Capacitor wrapper's, 403 otherwise, so no third-party page can make a browser
  send the ping.
- **CORS on the PUT.** The web app's ping is same-origin, without a preflight; the wrapper's is
  cross-origin, so preflighted, and a PUT answer without `Access-Control-Allow-Origin` is a network
  error to it (Fetch, the CORS check) although the count landed. So the PUT's handler answers CORS
  as every API route does, with `corsHeaders(origin)` as `apps/web/lib/prices/handler.ts` and
  `apps/web/lib/history/handler.ts` do, reading `Origin` for that answer only. The count reads the
  method and the path only: INCR on `ping:<YYYY-MM>`, EXPIRE when INCR returns 1 (24 months); the
  answer is 204 with `no-store`. Against L1's default: the ping leaves only after the person
  switched it on (R4), and `Origin` shapes the response, never the count, and is never stored.
  `/api/ping` joins the API rewrite in `apps/web/lib/vercel-config.ts`. A script can still send it
  (§9). One command a month per active device, plus one EXPIRE, against §4's quota.
- **What the device keeps:** "on" and the last month sent, nothing else; nothing derived from the
  record leaves the device (R4.q7). The month is stored before the send and nothing is retried.
  Error: low by a send that never reached the host; none by one counted but failed in the browser
  (nothing is retried); high by a second device, a storage cleared mid-month or a script (§9).
- **The switch** in Settings: off by default, not pre-set (R4.q22); a note says what is sent, how
  often, to whom and why, and that switching off at any time stops it (R4.q1, R4.q21); switching off
  is one action at the same place and removes both stored values. No words here.
- **How consent is shown:** by the code and its tests, never by a record of the person: the switch's
  handler is the only writer of "on"; tests pin that no ping leaves without "on", that the default is
  off and that switching off removes both values. Reason, an inference: a consent record the owner
  held would need an identifier, while the device's "on" value already records the choice; Art.
  11(1) does not oblige a controller to acquire information to identify a person only to comply
  (L2.q12), and reading it as covering the ping is an inference (L2's Reading). Whether this shows
  consent as R4.q20 asks is not settled: `docs/LEGAL.md` §9's ping item stays open, and M4 builds
  under this default.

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
  (V2). Upstash's quota goes first: some 490,000 counted requests a month (fewer during an upstream
  outage, §4), after which counts fail and the site serves on. Hobby's caps (1,000,000 CDN requests
  and 1,000,000 invocations a month, 4 CPU-hours, 360 GB-hours) pause the whole deployment with
  `503 DEPLOYMENT_PAUSED` until the owner acts, and Hobby cannot buy more (V2).
- **The owner's lever** is Hobby's one WAF rate-limit rule, keyed by IP or JA4, over 10 seconds to 10
  minutes (V2). `docs/SECURITY.md` §2 owns it and plans one per IP over the API at launch; on Hobby
  it covers the API and the counted paths together, an edit for the PR that builds the counts. That
  is the firewall reading the address to secure the site (L2's cautious default), never the count.

## 10. Vendor facts

A research agent of this session read every page on 2026-12-08 and quoted each row's passage.

| Id | Fact | Source |
|---|---|---|
| V1 | Routing Middleware is on all plans; Node.js is the default runtime | https://vercel.com/docs/routing-middleware/getting-started |
| V1 | A root middleware file or `proxy.entrypoint`; `config.matcher` limits the paths; `context.waitUntil` runs after the response | https://vercel.com/docs/routing-middleware/js-reference |
| V1 | It runs before the cache; without a matcher, on every request, static files included | https://vercel.com/docs/routing-middleware |
| V1 | A rewrite's source should not be a file: the file takes precedence | https://vercel.com/docs/project-configuration/vercel-json |
| V1 | `x-forwarded-for` and `x-real-ip` hold the client's address | https://vercel.com/docs/headers/request-headers |
| V1 | "The `s-maxage` directive sets how long the CDN treats a cached response as fresh, not how long a region keeps it."; "Vercel's CDN Cache is segmented by region." | https://vercel.com/docs/caching/cdn-cache (read by the review's verifier on 2026-12-08, #787) |
| V2 | Hobby a month: 1,000,000 CDN requests, 10 GB Fast Origin Transfer, 4 CPU-hours, 360 GB-hours, 1,000,000 invocations | https://vercel.com/docs/plans/hobby |
| V2 | Middleware is priced as fluid compute; an I/O wait bills memory, not CPU | https://vercel.com/docs/routing-middleware, https://vercel.com/docs/functions/usage-and-pricing |
| V2 | Past the caps the deployment answers `503 DEPLOYMENT_PAUSED` and stays paused until acted on; Hobby cannot buy more usage | https://vercel.com/docs/functions/usage-and-pricing, https://vercel.com/pricing |
| V2 | Hobby: three custom rules, one of them a rate limit keyed by IP or JA4, windows of 10 s to 10 min | https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting |
| V2 | Hobby keeps runtime logs one hour (what the host keeps elsewhere is not established) | https://vercel.com/docs/limits, https://vercel.com/docs/logs/runtime |
| U1 | Free: 500,000 commands a month, one database; commands past the quota return an exception | https://upstash.com/pricing/redis, https://upstash.com/docs/redis/help/faq |
| U1 | Every command bills, inside a pipeline or transaction too; eu-central-1 (Frankfurt) is a listed region | https://upstash.com/docs/redis/overall/billing, https://upstash.com/docs/redis/features/globaldatabase |
| U2 | The read-only token allows reads only and refuses SCAN and KEYS | https://upstash.com/docs/redis/features/restapi |
| U2 | The Marketplace sets `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN` | https://upstash.com/docs/redis/howto/vercelintegration |
| U2 | Audit logs show the actor's address, kept 7 days on free; the logging sub-processor, Humio, is in Aarhus, Denmark | https://upstash.com/docs/common/account/auditlogs, https://upstash.com/static/trust/subprocessors.pdf |
| U2 | The DPA allows processing worldwide; Upstash Inc. receives European data in the US | https://upstash.com/static/trust/dpa.pdf (April 2025) |

Not established, and where it bears:

- The middleware's order against the UK block's `routes` entry, and what "same runtime as your app"
  means for this host (§1: session 6 reads the one and proves the other on a preview).
- Whether a `routes` entry overrides a static file, and which header rule applies to a rewritten
  path (§3: the request test asserts the header); whether `Sec-Purpose` or `Purpose` reach the code
  (§9: not read either way, L1).
- Whether a middleware run counts as a function invocation, its maximum duration, which bounds
  `waitUntil`, and its latency (§1, §9).
- Whether the read-only token allows HGETALL (§7: HMGET otherwise).
- Whether a custom prefix yields the UPSTASH names (§5: the store reads both pairs).
- Whether Upstash logs a data command's client address, and where REST traffic to eu-central-1 is
  processed; what the host's logs keep of a visitor's address (§4: the Privacy text's retention
  sentence for the host, `docs/LEGAL.md` §9's L2 item, waits for the owner's read).
