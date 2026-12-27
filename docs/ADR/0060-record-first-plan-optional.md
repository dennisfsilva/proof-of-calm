# ADR-0060: The record first, the plan optional, and a public tool before any rebuild

Status: Accepted; superseded by ADR-0065 to ADR-0070 · Date: 2026-12-07 · Deciders: owner (2026-12-07), on the direction review of 2026-12-06 and 2026-12-07 · Supersedes in part ADR-0003 (the monthly tap as the product's one loop), ADR-0009 (templates in the first run), ADR-0010 (the Plus tier's contents and price, and "free core forever" as a published promise), ADR-0041 (the position, the first people and the release order) and ADR-0047 (the acknowledged plan-creation text and where the disclosures sit) · Amends ADR-0039 (the condition for reopening connections) · Leaves ADR-0013 as it stands

## Context

M2 ended on 2026-12-04 with no release, no landing page and no person outside the owner's machine
having used the product. On 2026-12-06 the owner asked for an unbiased review of the whole direction
before launch: whether a DCA planner with Learn can succeed and earn, whether the warnings are
necessary, whether to add the wallet and exchange connections CoinMarketCap offers, how the product
earns, the brand, the user experience, and the feeling the owner wants from it. The review's
evidence is in `docs/research/direction-review-2026-12.md`. What decided this record:

- No standalone DCA planner or tracker shows traction; a free app of the same shape has too few
  ratings to display. The need holders voice is a dated record of their purchases across exchanges
  without a spreadsheet.
- As built, nothing can be recorded before a plan with an end date exists; the first value takes 10
  taps, 2 typed fields and about 520 words; the holding date shows only inside an opened Log row.
- No warning, acknowledgement or "not advice" line is legally required of a product that executes
  nothing and recommends no provider (`docs/BENCHMARK.md` §2, re-tested and adversarially checked).
- Exchange sign-in "without API key" is partner-only at Binance, Coinbase and Kraken, and Trade
  Republic offers no interface. Of five breaches since 2022, three leaked lists of who holds what,
  not keys.
- EUR 3 a month for sync and reminders is the weakest paid offer in the category. With a free core
  the comparable products earn up to about EUR 1,000 a month; the products that pay a salary charge
  for the product itself or cover every savings plan.
- In two simulated panels (350 people; hypotheses, not measurements) the record was the front door
  holders chose, a connected tracker the one they rejected most, and plain wording was preferred to
  warm 145 to 45.
- Three red-team attacks showed that keeping a record needs the costly change to the data model, so
  a stateless public tool is the smallest true test, and that the owner's own steps are the critical
  path.

The owner's aim, stated on 2026-12-07: EUR 100,000 a year, or at least a very well paid side
project. The owner works in Portuguese and English, not German.

## Options considered

1. **The current plan, repaired**: a DCA planner and log with fewer warnings and a better first run.
   Its own audience was the most loyal in the simulated test; five of seven holder segments never
   opened it.
2. **A connected portfolio tracker**: closed to an independent developer (partner sign-in), set
   against the breach evidence, and the option holders rejected most.
3. **The monthly ritual as the product**: the cheapest change, read by most as a game.
4. **The record first**: every purchase as a dated line, a long view on top, the plan as an optional
   mode, proof documents later; a stateless public tool before any rebuild.
5. **A wider or deeper product at once**: a tracker for every savings plan, or a tax-result product.
   Each has the better revenue evidence and needs a team, securities data or a lawyer's answer first.

## Decision

Option 4, with the parts of option 5 tested by counted doors before anything is built for them.

1. **The product** is a private record of what a person put into crypto and how long they have held
   it. Four layers: the record (every purchase as a dated line: coin, units, cost, place, time held,
   and where the country has a holding period the day the purchase leaves it, stated as a fact with
   both its sides); the long view (cumulative money put in and units, a goal the person sets in
   money put in or units, worth as a second line, nothing shorter than a year by default); the plan
   (an optional mode: a buy day and an amount, one question a month or none when an exchange file
   settles it, no end date required, the dated sell window reduced to an optional exit note); proof
   (per-purchase year documents, encrypted backup and sync; later, paid). The name stays.
2. **Order of building.** First a stateless public page: type a purchase or read a Kraken or Trade
   Republic file, see the record and the long view computed on the device, keep it as a record file.
   No schema change, no new navigation, no new reader. Then, only after strangers have used it, the
   app reworked around the record (the plan optional, three destinations: Home, Record, Plan while a
   plan is on), built once together with the visual redesign from a prototype the owner approved.
3. **The gate between them**, four weeks after the page is live; the thresholds are judgement, not
   evidence: at least 150 records made by strangers, at least one in five reaching "keep", at least
   25 opens of the price page, and three of five watched people finishing unaided. A miss changes
   the headline once and runs four more weeks; a second miss leaves the page online and stops the
   sessions.
4. **Counted doors on the page** decide what is built next: a Bitcoin address read from the device;
   a Bitpanda read-only key kept on the device; the other assets a Trade Republic file holds; "my
   exchange is"; and a price button whose offer alternates by week between a EUR 29 yearly pass with
   a free core, the whole app paid after 60 days at EUR 29 to 79 a year, and EUR 79 once.
5. **Templates, the required end date and the acknowledged plan-creation text leave the first run.**
   Learn leaves the navigation: its modules become explanations in context and public pages.
6. **Voice**: plain, exact and dry. The product says what happened and what it means at the moments
   that are silent today, and never praises, never hedges twice and never tells anyone to buy, hold
   or sell.
7. **Legal weight**: one line at the door, a plain Risk page that is easy to find, and one "computed
   from your dates under this rule, reviewed on this date" line where a date or a document is
   produced. The acknowledgement and its re-ask stop; the stored field stays. Kept: no questionnaire
   that selects anything, no ranking, no claim of regulatory status, and the UK block (ADR-0029).
8. **Ways in**: fast typing with units estimated from the day's close and marked as estimates; files
   read on the device, a documented generic CSV, readers added by counted requests; coins already
   owned. Never an exchange login, a key on a server or a server-side list of holdings. ADR-0039
   stands, and its condition for reopening connections becomes the door counts of item 4.
9. **Money**: "free forever" is not published for the product; the record and its export are always
   free. The offer is chosen from the price button's counts. No affiliate links in the app.
10. **People and languages**: long-term holders, scheduled and irregular buyers alike; Portuguese
    and English first; a German page only after a lawyer's and a native reader's read.
11. **Frozen until the gate or a later decision says otherwise**: accounts and sync (M3 as
    `docs/ROADMAP.md` wrote it), store apps, new countries and languages, new Learn modules, more
    exchange readers, the trade-mark filing.

## Consequences

- The roadmap from M3 on is re-planned by `/crew:roadmap`; until then M3 does not start.
- The rule documents change with the first branch that changes the copy, as every document does
  with the behaviour it describes: `docs/LEGAL.md` §3 to §5, `docs/CONTENT-STYLE.md` §1, §2 and §8,
  `packages/content/style/banned.json`, and the briefs `.claude/agents/counsel.md` and
  `.claude/agents/brand.md`, which today refuse what this record asks for.
- `docs/GROWTH.md` keeps its channels and its rules for marketing; its position, release order,
  targets and Plus tier are history until the re-plan rewrites them.
- The costly change (the plan optional: a new stored shape, a new backup version, 77 readers of
  country, currency, coins and rule) waits for the gate. The estimate for the public page is 8 to
  11 sessions on existing code, with a stop at 20.
- Measurement needs its own decision: ADR-0028 counts nothing in local-only mode, so the gate reads
  what the server already sees without an identifier (loads of each door, requests for a coin's
  price file), and an opt-in anonymous monthly ping waits for a new record.
- Still the owner's alone: spending on a lawyer (the German tax-help wording first, then paid terms
  and liability), on an IP attorney before any trade-mark filing and on a native German read;
  applying to payment providers; the legal pages; five watched sessions with real people.
- The honest range with a free core is a side income. The owner's aim needs one of the tested
  changes to win: the product paid after a trial, other assets in the record, or a paid pack at the
  sale, which needs the lawyer's answer first.

## Disagreement

None. The review's red team argued for testing a wider product alongside; item 4 does that.

## Readings

- **2026-12-10, item 4's doors and offers as built** (M3, #772). The decision stands; these are the words and
  prices its text left open, set by the session's decisions 1 to 6 and built in `apps/web/src/site/doors.tsx` and
  the record page's list (`packages/app/src/features/record/site/page.tsx`), in English and in pt-PT.
  - The Bitpanda door reads "My Bitpanda purchases, read on this device", its slug and count field `bitpanda`, not
    a read-only key. Reason: an address that says "key" contradicts the Risk page's scams sentence and ADR-0039,
    which never asks for an exchange key, and the label names what the door would read.
  - The other-assets door reads "Other assets in my file, not only crypto" and names no venue. Reason: the list
    shows it to every reader, not only after a Trade Republic file is read, so it is equally open to all
    (`docs/research/legal-reads-2026-12.md`, R5.q3).
  - The "my exchange is" door reads "Another exchange's file, read on this device" (slug `my-exchange`): one
    page that names no venue and holds no list. Reason: `docs/LEGAL.md` §9's default for the list's rule holds
    until that rule is recorded, and the measurement record gives the chosen exchange no field, so a list would
    add no count.
  - The tax-figures door reads "The year's figures I logged, listed for my tax return", and its page holds only
    that it is not built yet and that visits to it are counted. Reason: `docs/LEGAL.md` §6 Q14 and §9's default
    for that label (R6).
  - The price page's three offers each show one final price, since `docs/LEGAL.md` §4 asks for one and the
    decision's "EUR 29 to 79" is a range: EUR 29 a year with the record free; EUR 49 a year, the first 60 days
    at no charge; EUR 79 once. Each price sits beside "not built yet" in the same element, as body text, with no
    word on VAT; in the yearly pass the marker comes right after the price, before "with the record free", so it
    cannot read as if the record were unbuilt. The page says "The paid app is not built yet, so there is nothing
    to buy.", since an offer is not a thing that gets built and the line must stay true beside the built record
    page (`docs/LEGAL.md` §9 R2 and R7). The record page's
    link shows no price ("What the app would cost", the price page's title too, with no "not built yet" of its
    own, since the list's heading says it for every link). Reason: the offer changes by week and the record page
    is a static file, so a price there would be wrong two weeks in three; "free" does not open an offer
    (`docs/CONTENT-STYLE.md` §2), and the record page is built and the record costs nothing, so neither line
    says that Proof of Calm is not built or would cost.
  - Each door page says "Not built yet. Proof of Calm counts visits to this page: one number a day, with nothing
    about you." Changed on 2026-12-10 (#840) from a line that said this visit was counted, because a count can
    fail or not happen (a missing or refused store pair, a store error, a preview), so the line states the
    practice rather than this visit. Each offer page says "Proof of Calm counts visits to the price page, /en/price: one
    number a day, with nothing about you.", naming its language's price page. Reason: an offer page opened at its own address is
    not counted (ADR-0063 decision 2), so its line speaks of the price page, which is, and stays true either way.
- **2026-12-11, the projection door's label kept** (the owner's sitting of 2026-12-11, #858; it builds on the
  Reading of 2026-12-10, item 4's doors and offers as built). The door keeps the label it has had since #838
  (2026-12-10), "Where this goes if I keep going, on my own assumptions" (ADR-0061 item 1). The owner declined
  brand's alternative, "What my record would show in later years, on assumptions I set" (#838), which counsel
  said needs `docs/LEGAL.md` §3 item 6 rewritten and a new read; §3 item 6 stands as written.
- **2026-12-11, item 3's watched-sessions threshold dropped** (the owner's sitting of 2026-12-11, #858). Gate 1
  reads the three counts alone; item 3's "three of five watched people finishing unaided" and Consequences' five
  watched sessions read as history. The record: ADR-0061, Readings recorded on 2026-12-11; the thresholds:
  `docs/ROADMAP.md`'s Gate 1.
- **2026-12-14, items 2 and 3's order superseded in part by ADR-0064** (the owner's re-plan of 2026-12-14). The
  page is not shared before M4's launch, so item 2's "only after strangers have used it" and item 3's "four weeks
  after the page is live" read as history: M4 starts after M3's stage audit without gate 1, and gate 1 reads the
  same three counts and thresholds four weeks after M4's launch, with item 3's rules on a first and a second
  miss. Item 4's ranking still chooses what M5 holds.

## Corrections recorded on 2026-12-27

- 2026-12-27: superseded as a whole: items 1 and 10 by ADR-0065; 6 by ADR-0066; 5, 8 and the destinations of 2 by
  ADR-0067; 9 by ADR-0068; 7 by ADR-0069; 3, 4, 11 and the order in 2 by ADR-0070. What this record superseded stays
  superseded, and the record and its export stay free.
