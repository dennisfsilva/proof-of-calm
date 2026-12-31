# ADR-0063: The measurement record: path counts at the server per UTC day, and an opt-in monthly ping

Status: Accepted; superseded in part by ADR-0070 (what is counted; gate 1's numbers and report) · Date: 2026-12-08 · Deciders: session 4b on the owner's delegation for the unattended M3 run (#784; decisions taken without the owner are listed there for the owner to confirm) · Supersedes in part ADR-0028 (`events_daily` and its five events, the Analytics port's event list, Plausible behind an in-app toggle as the future path)

## Context

- `docs/ROADMAP.md` M3, Done when 4, asks for a record of what the server counts with no identifier
  and no script, how gate 1's four numbers are read and by what report, and the opt-in monthly
  ping that the owner said yes to on 2026-12-07 (ADR-0061 decision 3, in the owner's words "The
  opt-in anonymous monthly ping": yes), which adds no identifier of its own and which M4 builds.
- ADR-0028 counted five events of the planner's account era into `events_daily`. Since ADR-0060 the
  front door is a stateless public page: no account, no plan, no server action to count in. What it
  must learn is which doors are opened, whether records are made and kept, and whether the price
  page is opened (ADR-0060 item 4, ADR-0061 decision 1).
- The counters' store is an Upstash Redis database on its free tier in eu-central-1, on Vercel Hobby
  (ADR-0061 decision 2).
- The design and its reasons, with each count's error direction, are
  `docs/research/measurement-2026-12.md` (cited below as "the design", §1 to §10). The legal reads
  are `docs/research/legal-measurement-2026-12.md` (L1, the count at the server; L2, the internet
  address at the host); `docs/LEGAL.md` §9's L1 and L2 items own the open questions and the defaults
  the product follows until a later read settles them. This record restates none of them.

## Options considered

1. **Keep ADR-0028 as written.** Its five events belong to an app the public page does not have;
   counting them answers none of gate 1's numbers.
2. **A cookieless script tool**, or Plausible behind a toggle. Rejected for ADR-0028's reasons, which
   stand: a script that instructs the device brings the count within Art. 5(3) (L1's Answer).
3. **A function behind a rewrite of each counted page.** Makes the pages uncacheable (the design §1).
4. **Path counts at the server, before the CDN cache, reading the method, the path and the UTC day
   only** (the design §1), with an opt-in monthly ping for return (the design §8). Chosen.

## Decision

1. **What the server counts** (the design §1, §2, §3), each a GET request, with no identifier and no
   script, for Done when 4:
   - the loads of the six door pages and of the price page, both languages counting to one field;
     the price page's field names the offer of that week;
   - the page's price-file fetch, through the page-only path under `/data/p/`; the app's own fetches
     of the same files are not counted;
   - the keep page's loads, which stand for "reached Keep".
   Nothing else is counted: not the record page itself, not the 451 page, no path outside the
   design's table.
2. **Where it counts** (the design §1): Vercel's Routing Middleware, before the CDN cache, with a
   matcher that lists exactly the counted paths. The count runs after the request passes through
   unchanged and fails open. The one change the middleware makes to an answer is the price page's
   rewrite to the week's offer page, chosen by the date alone, never by the request; the offer pages
   are linked from nowhere and count nothing on their own paths (the design §1). It reads the method,
   the path and the UTC day only, under
   `docs/LEGAL.md` §9's L1 default: no address, header, cookie or query string. A HEAD counts nothing.
3. **How it is stored** (the design §4, §5): one Redis hash per UTC day, `count:<UTC day>`, with the
   eleven fixed fields the design's §4 lists, incremented by HINCRBY and kept 24 months, as the CSP
   counts are. The request's path only picks a field; no field is built from request data, and no
   address, user agent, referrer, cookie, query string, coin, language or typed value is stored. The
   store's variables live in Vercel's production environment only, so previews, `pnpm dev` and the
   end-to-end runs count into memory.
4. **How gate 1's four numbers are read** (the design §6): records made by strangers from `prices`,
   less the owner's noted own records; the Keep share as `keep` over `prices`; the price page's opens
   as the sum of its three offer fields, less the owner's noted opens; the watched sessions from the
   owner's notes, never from the store. The days, not only the totals, are read against inflation
   (the design §9).
5. **By which report** (the design §7): a weekly report run by hand from the repository root with the
   store's read-only token, printing a row per day of the last seven, the totals since the first
   share and the four numbers with their thresholds; it is pasted into the gate issue each week.
6. **The opt-in monthly ping, which adds no identifier of its own** (the design §8): an empty PUT to
   `/api/ping` once per UTC month while the switch in Settings is on, off by default; the count
   reads the method and the path only, one key per month kept 24 months. Its consent is shown by the code and its tests, never by
   a record of the person, and whether that meets R4.q20 stays open (the design §8; `docs/LEGAL.md`
   §9's ping item). M4 builds it, under `docs/LEGAL.md` §9's ping item.
7. **Not established** (the design §10, its last list): the vendor facts no page settled, each with
   the section it bears on and how the build proves or works around it.

What stays of ADR-0028: no script, no identifier, no cookie and no banner; the CSP violation counts,
which the path counts share a store with; Sentry for errors.

## Consequences

- The owner's Upstash step gates session 6's merge: the database and its variables in Vercel's
  production environment, and the read-only pair for the weekly report in `apps/web/.env.local`.
- The Privacy text and the cookie-free statement change in the PR that builds the counts, under
  `docs/LEGAL.md` §9's L1 and L2 defaults; the Privacy line keeps no absolute claim, and its
  retention sentence for the host waits for the owner's read of the host's retention and locations
  before the first share.
- The fetch-order path, the first closes file of a page load through `/data/p/`, goes beyond L1's
  default: it is the owner's yes or no before the first share, and session 6's doors PR asks it; on
  a no, `prices` counts files, not records.
- The ping is built in M4.
- The first share goes out with L1 open, the owner's to weigh (`docs/LEGAL.md` §9).
- ADR-0028's reading that server-side counting is consent-free in all four countries is
  corrected in its Corrections of 2026-12-08: `docs/LEGAL.md` §9's L1 item leaves Art. 5(3) open
  for the counts.

## Readings

- **2026-12-10, the fields and the bounds as built** (M3, #772). The Bitpanda door's field is `door:bitpanda`,
  its path's slug, not the design's `door:bitpanda-key` (`docs/research/measurement-2026-12.md` §4): one string a
  door, the same in the path, the field and the report (`apps/web/lib/counts/fields.ts`). The bound of the
  last-good copy's SETs in the design's command table, at most 4,464 a month, holds per warm instance: the shared
  cache is memory per instance until the Runtime Cache store lands (`apps/web/lib/server/shared-cache.ts`), so each
  warm instance fetches upstream and writes the copy on its own, and the month's SETs are that bound times the
  instances warm at once. The `lastGood` GET is bounded as the design asks, one a minute per cold instance during
  an outage (`apps/web/lib/prices/handler.test.ts`).
- **2026-12-10, the fetch order and the Analytics port** (M3, #772). The owner answered no to the fetch-order
  path: every closes file the record page fetches goes through `/data/p/`, so `prices` counts files, not records;
  the records the report shows err high by the coins per record and the Keep share errs low (`docs/LEGAL.md` §9,
  L1). The app's Analytics port (`packages/app/src/lib/ports/index.ts`) stays until M4's rework: its only adapter is
  `noAnalytics` (`packages/app/src/lib/adapters/web-platform.ts`), which counts nothing and sends nothing.
- **2026-12-11, gate 1 reads three counts** (M3, #858). The owner dropped the five watched sessions on
  2026-12-11, so gate 1 reads the three counts alone, which `docs/ROADMAP.md`'s Gate 1 owns, and the
  weekly report prints those three (`tools/counts/report.ts`). The fourth number of the Context and
  of items 4 and 5, the watched sessions, reads as history (ADR-0061, Readings recorded on 2026-12-11).
  The same day the owner weighed L1, so the first share goes out with the count on, and the host's
  retention sentence comes from Pro's runtime-log period and the locations; the Consequences' "waits
  for the owner's read" and "L1 open, the owner's to weigh" read as history (`docs/LEGAL.md` §9, L1
  and L2).
- **2026-12-14, gate 1 read after M4's launch** (ADR-0064). The first share is M4's launch, so the
  weekly report's `--from` is that share's date and gate 1 reads the three counts four weeks after
  it; until then the counts hold the owner's own visits and stray requests. The host's retention
  sentence from Pro's runtime-log period stands, written for the launch setup, and is true from the
  day Pro is on (ADR-0064 decision 5).

## Corrections recorded on 2026-12-27

- 2026-12-27: the doors, the alternating price page, and gate 1's numbers and report (items 1, 2, 4 and 5) are
  superseded by ADR-0070, which names what is counted instead; the ping (item 6) waits. Counting at the server by path
  and UTC day, with no identifier, cookie or script, the store and the 24 months stand.
- 2026-12-27, the re-plan of the same day: the app's request for the day's closes is counted once a day (UTC). A second
  request, at most once an hour while the newest close on the device is older than yesterday's, goes to an address that is
  not counted (ADR-0072 item 18).

## Corrections recorded on 2026-12-29

- 2026-12-29: the second address in the last entry of 2026-12-27 is dropped. The app asks for the day's closes at one
  address, and the server counts a request only when the file it answers with already holds yesterday's close (ADR-0072
  item 18, its corrections of 2026-12-29).

## Corrections recorded on 2026-12-31

- 2026-12-31, what is counted: the page table (`apps/web/lib/site/pages.ts`) says which pages are, and each counts from
  the day it is built, one field for each page and language: `page:landing:en`, `page:landing:pt`, and the same for
  `pricing`, `keep` and `guide`; `answer:yes` and `answer:no` for the two answers about shares or ETFs, which are in
  Portuguese alone. No page of the table that is counted is built on this day, so nothing new is counted yet. The older
  fields stay until their pages leave.
- 2026-12-31, the weekly report: it prints the last seven days and each month's average a day, by page and language, and
  the older counts in a table of their own. The four-week windows and gate 1's numbers are gone from it, and gate 1's
  section from the roadmap; they stand in ADR-0060 item 3 as history (ADR-0070).
- 2026-12-31, what the numbers hold: requests from crawlers are counted, and a request from the United Kingdom may be,
  although its visitor is shown the notice and not the page. No code tells them apart, and the report says both.
- 2026-12-31, later that day: What to keep is built, so `page:keep:en` and `page:keep:pt` count from now on. In a browser
  with the earlier version's worker, an opening that the kept copy answers may be missing from them, as it may from `keep`,
  the field of "Keep this record" (ADR-0045, Deviations recorded on 2026-12-31).
- 2026-12-31, the guide to tax in Portugal is built too: the page is there, and `page:guide:en` and `page:guide:pt`
  count, from the day the owner merges its text. The worker keeps a copy of it as well, so the same openings may be
  missing from them.
- 2026-12-31, the two answers: they are built, so `answer:yes` and `answer:no` count from now on. This version's worker
  keeps no copy of them, so it never shows one without a request. A browser that still runs the worker from before keeps
  an answer page like any other, until the person takes the update or closes every tab of the site, and with no network
  it shows that copy again, which is not counted (ADR-0045, Deviations recorded on 2026-12-31). A reload, or the way
  back and forward, may ask again and count again, and nothing tells it apart from another person's answer.
- 2026-12-31, Pricing: it is built, so `page:pricing:en` and `page:pricing:pt` count from now on, beside the
  old price page's field for each offer. This version's worker keeps no copy of it, and the worker from before errs as it does with
  the two answers (ADR-0045, Deviations recorded on 2026-12-31).
- 2027-01-01, the landing page: it is built, so `page:landing:en` and `page:landing:pt` count from now on, for `/en`
  and `/pt`. The front page at `/` is still the record page and is not counted (ADR-0045, Deviations recorded on
  2027-01-01).
