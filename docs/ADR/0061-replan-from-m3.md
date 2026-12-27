# ADR-0061: The re-plan from M3 on: two more counted doors, the test's hosting, German set aside, and a stop at twice the planned sessions

Status: Accepted; superseded in part by ADR-0070 (items 1 to 3 and 7) · Date: 2026-12-07 · Deciders: owner (the answers of 2026-12-07 to the re-plan's questions), planning session (the `/crew:roadmap` re-plan under ADR-0060) · Amends ADR-0060 (item 4's doors) and ADR-0046 (a stop rule for the sessions)

## Context

ADR-0060 decided the order of work (a stateless public page, a gate read on strangers' use, the app
reworked once around the record, then the paid offer) and froze M3 to M5 as `docs/ROADMAP.md` wrote
them. The re-plan writes those milestones. Four things were left to it:

- The owner's aim, named on 2026-12-07: EUR 100,000 a year, or at least a very well paid side
  project. The research of that day (`docs/research/revenue-ceiling-2026-12.md`) found no precedent
  of a private record at that level. The teams of at most three people that reached it sold a yearly
  tax result with a deadline (a Norway-only crypto tax calculator) or a long-term plan with
  projections for a worldwide English community, or charged everyone for the product. One
  researcher put EUR 100,000 a year within four years at 5 to 8 % at best. Portugal's investor-tax job
  is real, unreserved, crowded at EUR 0 to 25 a year and shrinking as brokers report sales.
- The owner's answers of 2026-12-07: an opt-in anonymous monthly ping, yes, built with the reworked
  app; the counters' store now and Vercel Pro at M4's launch; no hired lawyer or attorney
  (ADR-0062); Portuguese and English only.
- M2 ran 151 sessions against 28 planned; pt-PT took 22 sessions more than its plan before German
  started, and 41 sessions went to two translations no native reader has read
  (`docs/research/direction-review-2026-12.md` §3.2).
- The roadmap's rule for adding anything was written for the monthly loop: "it removes a tap from
  the monthly loop, prevents a costly mistake (tax, data loss, a missed month), or answers 'where am
  I' faster".

## Options considered

- The two shapes with a precedent: build one now (a tax figure for Portugal, or projections), which
  needs ADR-0014 superseded and a legal read and meets a crowded, free market; leave them untested,
  so the aim rests on the record alone; or test them as counted doors beside ADR-0060's four, at the
  cost of two links.
- Hosting during the test: Vercel Pro before the first share (USD 20 a month), or Hobby until the
  launch. The counters: Upstash Redis on its free tier, or the memory store, which empties on a cold
  start.
- German: keep translating every change (each copy change paid twice, no reader); delete the German
  files (the work lost); or set it aside, hidden and untouched.
- Overruns: no rule (M2 ran 5.4 sessions per planned topic); a ceiling per milestone only (ADR-0060's
  20 for the page); or a stop per topic at twice its planned sessions.

## Decision

1. **Two more counted doors**, beside ADR-0060 item 4's four and the price page: "the year's figures
   for my tax return" and "where this goes if I keep going, on my own assumptions". Each is a plain
   link to a page at a fixed address that says it is not built yet, counted like the others, asking
   for nothing. Neither is built without a new decision: a tax figure supersedes ADR-0014's "never
   computes a tax result" for the country concerned, after a legal read under ADR-0062; a projection
   needs its own record under ADR-0011's honesty and ADR-0013's refusals.
2. **The test runs on Vercel Hobby**, by the owner's decision; Vercel Pro comes at M4's launch, as
   `docs/RELEASE.md`'s launch list already requires. The counters' store, an Upstash Redis database
   in eu-central-1 on its free tier, is in place before the counted doors go live.
3. **The opt-in anonymous monthly ping**: yes. M3's measurement record designs it and supersedes
   ADR-0028 in part; M4 builds it, off until the person switches it on.
4. **German is set aside.** The locale stays hidden and nothing new is translated into it. A check
   that fails a German file because the English changed is fixed by deleting the German text, which
   then shows the English. German returns only after a native read is bought (ADR-0060 item 10).
5. **A stop at twice the planned sessions.** Each session line of `docs/ROADMAP.md` carries its
   estimated number of sessions; a topic that reaches twice that number stops, its session reports
   in the info box, and it waits for the owner. M3 also stops at 20 sessions.
6. **The rigour stays where a wrong number costs someone money**: the lot and date engine
   (`packages/core`), storage and migrations, the record file and the dates the public page shows
   keep tier 2 and their empirical gates.
7. **The rule for adding anything**, from M3 on: it makes a person's record more exact, or easier to
   keep, check or carry, or real people asked for it through a counted door or a watched session.
   When in doubt, cut.
8. **The owner's own date**: by 30 June 2027 the owner writes whether the product is a business or a
   hobby, against the aim (the direction review's order of work).

## Consequences

- `docs/ROADMAP.md` holds M3 (the front door), gate 1, M4 (the record) and M5 (return and the paid
  offer, chosen at its start). The old M3's accounts and sync and its email reminders, and the old
  M5's paid tier, are M5 candidates; the store apps and more exchange readers stay frozen (ADR-0060
  item 11); the old M4's two import choices wait for M4's rework.
- The milestone references in the documents move with the re-plan: accounts, sync, email and the
  database to M5; launch items and M2's carry-overs (#755) to M4; the store apps frozen.
- `docs/BUILD-PROMPT.md` carries the stop rule and the rule for adding anything. Its brief lessons
  move verbatim to `docs/BRIEF-LESSONS.md`, which the planner searches per branch, so a session reads
  about 40 lines of it at orient instead of 130 KB.
- German: its message files, content overlays and ban rows stay as M2 left them, and the German story
  renders keep running on what exists.
- The cookie-free statement and the Privacy text change with the measurement record, not here.
- The aim: on the evidence a free core earns a side income; the six doors and the price page test
  the shapes that could raise it before anything is built for them.

## Disagreement

Hosting: the planning session recommended Vercel Pro before the first share. The stack research of
2026-10-16 (`docs/research/stack-backend-security.md` §4's sources and its flags) quoted Vercel's fair-use guidelines, "Hobby
teams are restricted to non-commercial personal use only", with commercial use "defined as any
Deployment that is used for the purpose of financial gain of anyone involved in any part of the
production of the project", and read Proof of Calm as commercial even while free; the page also shows
a price offer. The owner decided Hobby until M4's launch, and the plan follows. The terms were not
read again for this record.

## Corrections recorded on 2026-12-07

- Decision 1 quotes ADR-0014 as "never computes a tax result"; ADR-0014's decision says "never
  computes a tax bill in v1" (`docs/ADR/0014-country-adaptation.md`, Decision). Found by the M3 legal
  reads' verification (#766, #781).

## Readings recorded on 2026-12-11

- **Decision 2's host, changed at the owner's sitting of 2026-12-11** (#858). Vercel Pro comes before
  the first share, replacing the owner's decision of 2026-12-07 (Hobby until M4's launch, with the
  planning session's disagreement above, which stands as history). The facts the owner weighed, read
  on 2026-12-11:
  - Vercel's DPA: "This Addendum applies to Vercel's Processing of Personal Data as a Processor under
    the Agreement for Customers who are on Enterprise and Pro plans" (https://vercel.com/legal/dpa).
  - Vercel's Terms, s. 4: "You shall only use the Services under a Hobby plan for your personal or
    non-commercial use." (https://vercel.com/legal/terms).
  - The price, from https://vercel.com/docs/plans/pro-plan: "$20/month Pro platform fee", "1
    deploying team seat included", "$20/month in usage credit", and "All prices shown are in USD and
    exclude value-added tax (VAT)". VAT is not in that price.
  - The owner first proposed to write the site for Pro and upgrade later. Told that the Privacy page's
    hosting paragraph, its third (`legal.privacy.hosting.p3` in `apps/web/messages/en.json`: "Data
    reaches Vercel in the United States under the EU-U.S. Data Privacy Framework and the EU's standard
    contractual clauses."), would be untrue until the upgrade, since the clauses come with Pro's DPA,
    Schedule 3, the owner chose to upgrade before the first share.
- **The counters' store's terms, read on 2026-12-11** (decision 2). Upstash's DPA
  (https://upstash.com/static/trust/dpa.pdf, "Last Update Date: April, 2025") applies, where Upstash
  acts as processor, to "the entity or other person who is a counterparty to the Agreement", which it
  defines as "the Terms of Service set out at https://upstash.com/trust/terms.pdf", together with any
  other agreement between the parties that incorporates the DPA by reference. No passage names a
  plan, so that it covers the free tier is not established; that a free-tier account is such a
  counterparty is an inference. The counts it stores carry no visitor's data
  (`docs/research/measurement-2026-12.md` §4).
- **The watched sessions, dropped by the owner on 2026-12-11** (#858): the first share goes out as
  soon as everything before it is done, with no watched sessions. Gate 1 reads the counts alone, and
  ADR-0060 item 3's "three of five watched people finishing unaided" reads as history. Whether anyone
  hears advice in the page now rests on counsel's reads alone (`docs/LEGAL.md` §6 Q1 and Q2).

## Readings recorded on 2026-12-14

- **Decision 2's host, back to Hobby until M4's launch** (ADR-0064 decision 4). The owner's re-plan of
  2026-12-14 replaces the Reading of 2026-12-11 above, Pro before the first share: the first share is
  now M4's launch, and Pro is switched on before it, decision 2's own timing. The Reading of
  2026-12-11 and the Disagreement stand as history. The legal pages stay written for Pro's DPA and
  its standard contractual clauses (ADR-0064 decision 5), so `legal.privacy.hosting.p3` is true only
  once Pro is on; until then nobody is sent to the site and it stays unindexed.
- **The test's hosting and the first share** (ADR-0064 decisions 1 to 3). The counted doors and the
  price page wait unshared until M4's launch; gate 1 reads them four weeks after it.

## Corrections recorded on 2026-12-27

- 2026-12-27: items 1 and 2, the doors and the hosting, and item 7, the rule for adding anything, are superseded by
  ADR-0070, where item 3's ping waits. German set aside, the stop at twice the planned sessions and the rigour stand.
  Item 8's date, 30 June 2027, now reads figures written beforehand.
- 2026-12-27, the re-plan of the same day: no German screen is built in the new app, and a device set to German opens it
  in English. The German country profile stays: a country is not a language.
