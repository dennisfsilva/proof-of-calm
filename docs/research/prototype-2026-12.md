# The prototype of M4's reworked app: the design check

Research date: **2026-12-15**. Scope: the clickable prototype that M4's second session builds before
the app is reworked (`docs/ROADMAP.md`, M4, Done when 2): which design it draws, why, which states it
can show and what it leaves out. The decisions are the design check's; this file holds their evidence
and their outline. Nothing here is a rule. The source is issue #873: its design notes and the eight
reports posted as its comments on 2026-12-15 (section 3).

## 1. Why the prototype exists

ADR-0060 turned the product from a monthly planner into a record of purchases, and ADR-0064 has M4
rework the app once, together with the visual redesign. The direction review's blueprint
(`docs/research/direction-review-2026-12.md` §6) is a design on paper. Done when 2 asks for a
clickable prototype of it, approved by the owner and walked by five people on the blueprint's tests,
with the changes it forces recorded before the build. Nothing in `packages/` or `apps/` changes for it.

Status on 2026-12-15: the design check is done and settled; every view of the file is built (session
2, #873, and session 2b, #906), and session 2c fixed it from counsel's and brand's reads of the whole
file and a pre-walk of the five tests by simulated people (#912; its cuts are in §6). The prototype is
approved when the owner says so on #873 (Proven by 2); the five walks follow in their own session,
and their outcomes go to #873 in a few words.

## 2. Where it lives and how to open it

- The file: `docs/prototype/index.html`, one self-contained page with inline CSS and JS,
  no library, no build, no network request and no storage of any kind.
- On a desktop: open the file in a browser from the checkout.
- On a phone: the owner's private claude.ai artifact of the same file, published in the prototype's
  last session; only the owner decides whether to share it. A file opened from a phone's storage is
  unverified, so it is not the way in.
- It is not part of the product. Nothing imports it, no test reads it, and no build ships it.
- The repository is public, so the file, its screens and its words are public once merged. It holds
  invented purchases and invented prices only. The approval request says so.
- It is in English only (open question 4). A walker who reads no English walks it with the owner
  reading along.

## 3. The design check

Lessons followed (section 8): an unanchored check before the decisions the prototype fixes, with
blind designers walked along the defaults, judges that audit every reason at the line it cites, and
the reports posted to the session issue on the day.

| Step | Who | What it produced |
|---|---|---|
| P | The planner | Defaults for the 60 questions, with waves and cuts |
| A | A designer, blind to P and B, with the person's lens | An answer and a reason for each question |
| B | A designer, blind to P and A, with the record-and-law lens | An answer and a reason for each question |
| Walk judge | Read all three | Seven people walked through P, A and B on the blueprint's five tests, step by step |
| Audit judge | Read all three | Every stated reason checked at the line it cites, and the checks upstream of each answer |
| Reconciler | Read the two judges | D1 to D65, ten open questions with defaults, the cuts |
| Counsel and brand | Read the strings table | 5 and 8 findings, all 13 taken, before any builder started |
| Settlement | The session | The ten defaults taken, each a line on #898 for the owner |

The seven walkers: Ana (Portugal, 27 purchases since 2024 on Kraken and a Ledger, a plan on, buy day
today, 30 % under what she put in); Jonas (Germany, 12 purchases on Trade Republic); Claire (France,
9 purchases and one sale); Sem (the Netherlands, 15 purchases on Bitvavo, one move); Giulia (Italy,
20 purchases on two exchanges, one sale); Rui (Portugal, first open on an iPhone, no country chosen);
someone who owns no crypto. Each step is cited as its walker and number, Ana.1 to None.1.

The walk judge marked each step against twelve checks: 1 a way back; 2 no deadline on Home; 3 a fall
brings no consolation or trigger, and the gap is in words; 4 no denominator; 5 nothing unconfirmed and
estimates marked; 6 Germany shows no holding dates; 7 France and the Netherlands in units only; 8 no
rule, said why; 9 money taken out beside money put in; 10 one name per thing; 11 one primary action;
12 no coin suggested. "Rule n" in section 4 is one of these.

**The tally.** The walk preferred A alone in 28 questions, B alone in 14 and a mix in 18. P alone won
none, though three of P's parts enter mixes: its Undo after a month is logged (D53), its units per
place after a move (D25) and its "Differs from your exchange?" line (D39).

**The audit.** No reason was false. Of 180 reasons: P 48 true and 12 partly; A 57 true, 2 partly and
1 unsourced; B 55 true and 5 partly. Upstream, P's answers contradicted M3's built words, `docs/LEGAL.md`
§4 or the country files in 13 places, A's in 2 and B's in 4. The reasons marked partly are not used.

**What broke, by candidate.** P: a chart default shorter than a year (ADR-0060 item 1), the meaning of
the holding period applied to a person's own purchase (`docs/LEGAL.md` §4), and a row in More that led
to German dates. A: the add form showed Portugal's date with no computed-from line (ADR-0060 item 7).
B: Home showed a holding date with no computed-from line, and "past" beside "out of" and "lot" gave
one thing two names. Gaps no candidate closed: Sem's exchange has no reader in M4 and none named the
way on; none said that an iPhone's installed app starts empty (M3's `keep.install.storage` line closes
it, D59); A and B never said where a move is written (D25).

The reports, in full:

1. The planner's report (P): https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735461659
2. Designer A: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735463303
3. Designer B: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735464859
4. The walk judge: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735466401
5. The audit judge: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735467822
6. The reconciler's decisions, D1 to D65, in full: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735469314
7. Counsel and brand on the strings: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735470882
8. The settlement and the settled strings table: https://github.com/dennisfsilva/proof-of-calm/issues/873#issuecomment-7735472381

## 4. The decisions

One line each; the words, the examples and the full reasons are in report 6. "From" names the
candidate the decision keeps. Walk steps are the walkers' (section 3), U1 to U17 the audit's items,
and RM the lines of `docs/ROADMAP.md` at c10d963a7. (2b) marks what the prototype's second session
draws.

| D | Decision | From | Main reason |
|---|---|---|---|
| 1 | Destinations: Home, Record, Plan, More; a bottom bar on a phone, the header on a wide screen | A | Walk Ana.1; the built bar's breakpoint (audit Q1) |
| 2 | Plan joins the bar only while a plan is on or paused; Home names no plan otherwise | A | Walk Rui.3: P put four invitations on the first result |
| 3 | Every sub-view's first link names where it returns | A + B | Rule 1; walk Jonas.4; audit U9 |
| 4 | One `nav`; one link marked current, by weight and a bar, never colour alone; title and focus per view | A | The only answer that marks a sub-view; #866 |
| 5 | First open: the door line, Coin, Paid and Purchase date, and "Write down" on the empty Home | A + M3's words | Audit U14: `docs/LEGAL.md` §4 puts the door line there |
| 6 | Nothing asked before the first purchase but its three fields | P, with A's and B's list | All three agree; ADR-0039 |
| 7 | "I do not own crypto" opens "Nothing to write down", with no coin or offer (2b) | A | Walk None.1; rule 12 |
| 8 | Country asked after the first purchase, chips in alphabetical order, none preselected | B, with A's note | Walk Jonas.3; a date under the wrong rule is worse than none |
| 9 | Home with one purchase: put in first, worth second, no holding date | A + B | Walk Rui.3; RM 937-938 |
| 10 | Home with many purchases and no plan: one shape for every record, every date with its year | A, with B's money taken out | Walk Ana.1 and Jonas.6; rule 9 |
| 11 | Home with a plan on asks only on the buy day or after it; no dated to-do | A | Walk Ana.1 and Ana.2; rules 2 and 4 |
| 12 | A falling market changes only the figures and "below" | A = B | Walk Claire.3; audit U7; rule 3 |
| 13 | Holding dates on Home are a count, "out of it, … inside it", never a countdown | A | RM 937-938; walk Ana.4; rule 10 |
| 14 | The record-file line says the file was handed to the browser, with its date | B, with M3's verb | Walk Ana.6; audit U10 |
| 15 | One primary action per view | A | Rule 11; walk Ana.1 |
| 16 | The chart: "1 year" and "All", nothing shorter than a year by default, full column width | B, with A's range names | Walk Rui.3; ADR-0060 item 1; #866 |
| 17 | Worth in M3's built sentence; units of unknown cost left out of both sides | B + A | Walk Claire.3; audit U12; rule 5 |
| 18 | The chart's table view carries the gap in words and the estimate mark | B | Walk Ana.3; audit Q18 |
| 19 | A goal is shown without "of" a total or a projected date | B, with A's words | Walk Rui.6 and Jonas.6; ADR-0060 item 1 |
| 20 | Money taken out sits in the sentence beside money put in | B | Rule 9; walk Claire.3 |
| 21 | The purchase line keeps M3's "Out of Portugal's holding period from" | A, with M3's words | Audit U8 and U2; walk Claire.2 |
| 22 | Partly sold, unknown cost, estimated and approximate date are marked in words | A, with M3's words | Walk Rui.2; rule 5; RM 930-931 |
| 23 | Record by date with year headers; no place or year filter | A + P | Walk Ana.4; `docs/LEGAL.md` §3.3 |
| 24 | An opened purchase is its own screen with the computed-from line once | B | Walk Ana.6; audit U15; ADR-0060 item 7 |
| 25 | A sale matched to several purchases; units per place after a move; a minimal move form | B + P | Walk Giulia.3, Ana.6 and Sem.4 |
| 26 | The fast path: coin, paid with fees included, date, and that day's reference close (2b) | B, with A's details | Audit U13; walk Rui.4 and Sem.2 |
| 27 | Unknown cost and an unsure day, with no holding period named where none applies (2b) | A + B | Walk Sem.3 |
| 28 | Three checks before saving, next to the field they concern (2b) | A's words, B's placement | Walk Sem.2; `docs/CONTENT-STYLE.md` §1 rules 5 and 8 |
| 29 | Choosing a coin: no coin suggested; presets only from the person's own record (2b) | A | Rule 12; walk None.1 |
| 30 | A file is previewed before anything is written (2b) | A + B | Walk Jonas.2, Claire.1, Giulia.1 and Sem.1 |
| 31 | Rows left out are named, with the next step for each (2b) | A + B | Walk Ana.7; audit U3 |
| 32 | Overlaps with typed purchases and settled estimates are shown before writing (2b) | A + B | Rule 5; walk Ana.7 |
| 33 | Write down a sale, in Portugal: its rows matched first in, first out at the place, with its citation, no cost (2b) | A | Walk Ana.5 |
| 34 | Italy's sale preview: last in, first out across places, with dates and no cost (2b) | A + B | Walk Giulia.4 |
| 35 | Germany's sale preview names no order (2b) | B | Walk Jonas.5; rule 6 |
| 36 | France's and the Netherlands' previews in units only, with the rule's review date (2b) | A | Walk Claire.4; rule 7 |
| 37 | The preview refuses a future date and more units than the place holds (2b) | A, with B's words | Walk Ana.5 |
| 38 | By holding date: Portugal only, counts and units, no cost, the calendar file here | A | Audit U4; walk Ana.4; rule 2 |
| 39 | By place: units per place at the end of a day, and why they may differ from the exchange | A + P | Walk Sem.4 |
| 40 | Where there is no By holding date, Record's head says why | B + A | Walk Giulia.2 and Jonas.3; rule 8 |
| 41 | Plan: the rule, the next buy day and the controls, so Home stays plain (2b) | A | Walk Ana.2 |
| 42 | Plan's progress without a percentage of a total (2b) | A = B | Rule 4 |
| 43 | Start, change, pause and stop; earlier months come in through a file (2b) | A + P | RM 935-937 and 946-948; walk Ana.2 |
| 44 | No question when a file settles the month (2b) | A (P in effect) | ADR-0060 item 1; rule 5 |
| 45 | The stored M2 sentence shown on Plan, dated, with "Remove" and no edit (2b) | B + RM 1029 | Walk Ana.3; open question 6 |
| 46 | More: no row that leads to German dates; the calendar is not here (2b) | A, with P's spreadsheet copy | Walk Jonas.4; rule 6 |
| 47 | Changing country previews what changes, without a lone fourth condition (2b) | B | Audit U1 and U5 |
| 48 | Portugal: holding dates with the computed-from line on every screen that shows one | B | Walk Rui.4; audit U4 and U17 |
| 49 | Germany: days held, no date row, no order, and why | A + B | Walk Jonas.4; rule 6; the open StBerG question |
| 50 | France and the Netherlands: no "held" claim after an unmatched sale | A | Walk Claire.2; audit U2 and U11; rule 7 |
| 51 | Italy: no holding period, and why a purchase lost units to a sale at another place | B | Walk Giulia.2 and Giulia.3; audit U11 |
| 52 | The first purchase: what was written down, with no praise | A | RM 949; walk Rui.3 |
| 53 | A month logged, with Undo | A, with P's Undo | Rule 10; walk Ana.2 |
| 54 | A purchase leaves its holding period: once, past tense, the computed-from line, no money | B, with A's link | Audit U16 and U17; walk Ana.4 |
| 55 | A falling market adds no banner, no percentage and no plan sentence | A = B (P in effect) | RM 951-952; walk Ana.3 |
| 56 | A late month and "No purchase" without a day count or reassurance | A | Walk Ana.2; rules 2 and 4 |
| 57 | An import finished: what was written, sales and settled estimates included (2b) | A + B | Walk Jonas.2 |
| 58 | The first open of a new year: worth beside money taken out | A, with rule 9 | Walk Ana.8; audit 2.4 |
| 59 | Keeping the record: the in-page keep panel, M3's iPhone line, never "safe" | A, with M3's line | Walk Rui.5; `docs/CONTENT-STYLE.md` §2 |
| 60 | One name per thing: estimated, approximate date, reference close, record file, place, holding period beside holding date, written down | A + B | Walk Q60; audit U6; rule 10 |
| 61 | A purchase dated today waits for that day's reference close | A's missing list | Admitted: more exact (ADR-0060 item 8; audit U13) |
| 62 | "Paid" is the amount that left the account, fees included | A's and B's missing lists | Admitted: more exact, easier to check |
| 63 | Rewards and coins sent in at unknown cost; coin-for-coin trades named, with no entry | A's and B's missing lists | Admitted as words only: easier to check |
| 64 | Another device: keep the record file and open it there | A's missing list | Admitted: easier to carry |
| 65 | A file row's day names its row and the device's time zone | B's missing list | Admitted: easier to check |

D61 to D65 came from the designers' lists of what was missing and were admitted under the rule for
adding anything (ADR-0061 item 7). Not admitted: hiding amounts on screen, a dated residence for a
person who moved country, and coins lost at a failed exchange.

## 5. The state model

The prototype shows invented states, chosen on a strip above the header; nothing is remembered
between visits.

- **Views.** The hash carries a plain view name only: `home`, `record`, `record-dates` (Portugal
  only), `record-places`, `purchase-01` to `purchase-27`, `write`, `sale`, `move`, `file`, `plan`,
  `more`, `risk`, `how`, `country` and `no-crypto`. An empty or unknown hash shows `home`.
- **Five dimensions.** Country: unset, pt, de, fr, nl, it or other (default pt). Record: empty, one or
  many (default many). Plan: off, on or paused (default off; only with many). Day: plain, buyday,
  late, passing or newyear (default plain). Market: steady or fallen (default steady).
- **The code.** `{country}-{record}-{plan}-{day}-{market}`, for example `pt-many-on-buyday-fallen`.
  The strip prints the view and the code, so a walker reads the state out; the state itself lives in
  page memory, since only a plain view name passes through the artifact's link (open question 3).
  Changing a select or "Reset this state" clears what the walker did.
- **Today per day.** plain, buyday and passing: 15 Dec 2026; late: 22 Dec 2026; newyear: 2 Jan 2027.
  The latest reference close is the day before today. For passing, the last open was 8 Dec 2026.
- **The fixture.** Eight coins (Avalanche, Bitcoin, Cardano, Ethereum, Litecoin, Polkadot, Solana,
  XRP). Invented closes in euros on the first of each month, linear between: Bitcoin from 40 000 € in
  January 2024 to 96 000 € in February 2027, Ethereum between 1 600 € and 3 700 €, the others flat. In
  the fallen market a factor falls from 1 on 15 Nov 2026 to 0,5 on 14 Dec 2026. Units are integers of
  hundred-millionths of a coin and money integers of cents, with no float arithmetic.
- **Record many.** 27 purchases from 3 Jan 2024 to 15 Dec 2026: six by hand or from a file (Bitcoin
  and Ethereum at Kraken and Trade Republic, one approximate date, one at unknown cost marked "Kraken
  rewards", one estimated), 20 from a plan of 100,00 € of Bitcoin on the 15th at Kraken from 15 Apr
  2025 (October 2026 answered "No purchase"), and one of 300,00 € on 20 Oct 2026. One move of
  0,02000000 BTC from Kraken to a Ledger on 4 Jan 2026; one sale of 0,00600000 BTC at Kraken on
  3 Nov 2026 for 520,00 €. The record file was last handed to the browser on 12 Nov 2026.
- **Record one.** Bitcoin, 100,00 €, 5 Dec 2026, no place, units estimated from that day's close.
- **Time zones.** The device's zone follows the country (Lisbon, Berlin, Paris, Amsterdam, Rome),
  Lisbon with no country.
- **Matching.** Portugal: first in, first out per place. Italy: last in, first out across all
  places. Germany, France, the Netherlands, no country and another country: no matching; a sale or a
  move changes place totals only. In Portugal and Italy a move takes the oldest units at its source,
  the moved units keep their dates, and the network fee comes off the newest moved purchase. Italy
  matches across all places, so there this order decides only which purchase's units By place shows
  where and which purchase the fee comes off; it moves no other unit of a sale's matching. This order
  for moves is the prototype's assumption, not a reading of Portuguese or Italian law.

## 6. What was cut

Each cut follows the rule for adding anything (ADR-0061 item 7); when in doubt, the item was cut.
From the planner's list:

1. Plan's "Why" edit: the edit stays cut (RM 1029); the stored sentence is shown, dated, with
   "Remove" (D45, open question 6).
2. The monthly backfill: earlier months come in through a file (D43).
3. The "See the example" record.
4. "How a first purchase works" (D7 replaces it with "Nothing to write down").
5. "Earlier falls" (D12).
6. Goal projection dates (D19).
7. The Year document and Currency rows (RM 983; the five countries use the euro).
8. The place and year filters; P's year headers stay (D23).
9. "2026 so far" on Home.
10. Cost totals in By holding date, cost in the sale preview, money in the passing line (D33, D38, D54).
11. The move form: changed, kept as a minimal form, since no candidate said where a move is written (D25).
12. The opt-in ping row in More: its own session designs it with counsel's words.
13. A Portuguese prototype; "Português" on the empty Home opens a panel that says so (D5).
14. Keep and installing: in part; the in-page keep panel is drawn (D59), M3's Keep flow is not.
15. The language switch on the door and offer pages (a site matter).
16. The UK 451 page.

From the reconciliation:

17. A "5 years" range: no fixture record is that old; "1 year" and "All" stay (D16).
18. P's Calendar file row in More: the calendar sits in By holding date (D38).
19. P's "About {country}'s holding period" row: it opens a door to German dates (D46, D49).
20. P's "This writes it down. It does not buy." on the empty Home: the door line says it; the line
    stays under the add form's button (D26).
21. The lone fourth condition on a country change (D47; audit U5).
22. Hiding amounts, a dated residence, lost coins and a coin-for-coin entry (section 4).
23. Icons in the bar: left to the identity session (D1).

From session 2b's build (#906):

24. Starting or changing a plan for real (D43): Plan's "Change the plan" and "Change the exit
    note" open a panel under their own label saying the prototype does not change its invented
    plan, with no form; More's start form shows its preview, and "Start the plan" opens the same
    panel. Pause, Resume, Stop and the two Remove buttons work.
25. "Reading the file." (D30): the invented files are read at once.
26. D44's "not in a file yet": only a plan that the exchange buys for shows it, and the fixture's
    plan is not one.
27. Opening a record file: a pointer line; merging or replacing a record is not decided.
28. The risk disclosure's text, Terms, Privacy and Contact: pointer lines, since the built pages own
    those texts.
29. Trade Republic's other-assets line and door (not in D30 to D32).

From session 2c's fixes (#912), each because the walker went on unaided or the decision stands
(ADR-0061):

30. "Use the file's amount" for a possible duplicate: the walker leaves the row out and changes
    the amount on Record.
31. Which Kraken export to download: the walker finds it at their own exchange (LEGAL §6 Q4).
32. The rule card's words, such as "counterparty" and "Anexo G Q18B": the card's own, never
    trimmed; a change belongs to `packages/content` with its own counsel read.
33. Germany's "days held" in the head line against "days since purchase" on the lines.
34. A line on what a goal does, a lead-in above the sale preview's rows, and the empty Coin field
    beside a pressed coin.
35. The date preset to today and Write down below the fold at 800 px (D29).
36. The long view's columns at 360 px: the table scrolls inside its own frame.
37. Italy's zero-cost fact moved to How this works (D34).

## 7. Open questions, with the defaults taken

The reconciler left ten questions, each with a default. Session 2 took every default without the
owner, during an unattended run, and wrote each one the owner should see as a line on #898, for the
owner to confirm or overturn.

1. **The public repository.** Committing the prototype puts its screens and words online before the
   approval. Default: commit; the design records are already public; the approval request says so.
2. **Opening on a phone.** A file opened on a phone is unverified. Default: phones use the owner's
   private artifact link, desktops the file; the last session checks it on the owner's phone.
3. **Sharing a state.** Only a plain view name passes between the artifact's link and the page.
   Default: the state lives in page memory and the strip prints a code a walker reads out.
4. **Walkers who read no English.** Default: English only; the Portuguese prototype stays cut and the
   Portuguese app comes in its own session; the owner reads along where needed.
5. **Tests 2 and 3 on a static prototype.** Default: the walker finds the export at their own
   exchange, then walks the preview of the fixture's file; keeping is walked on the in-page panel.
6. **The stored M2 sentence.** Default: shown on Plan, dated, with "Remove" and no edit (RM 1029).
7. **Germany on the public site.** `/en/countries/de` links the holding-date tool, which dates a
   German purchase, while the app shows no German dates (rule 6). Default: the app links neither; the
   site stays as built until the German question is read. The gap is a carry-over on #873.
8. **Home's count wording.** RM 938 quoted "9 purchases past · 12 inside"; rule 10 gives "out of it,
   … inside it". Default: "out of it"; the roadmap's example changed to it in the PR that built
   Home (#902).
9. **Coin-for-coin trades.** Default: no entry in M4; the file preview and By place say so (D63).
10. **The move form.** Default: a minimal form in the branch that adds sales; if it grows too large,
    the move form takes a branch of its own.

## 8. Lessons quoted

From `docs/BRIEF-LESSONS.md`, as the planner quoted them for this check:

- "When review rounds keep finding one more state of the same mechanism, stop and run an unanchored
  design check." Applied before the build: A and B were blind to P and to each other.
- "A design check's reports go into the session issue or a dated research note on the day they are
  written." The eight reports went to #873 on 2026-12-15; this note is the dated record.
- "A judge of a design check audits every stated reason at the line it cites, the planner's and the
  designers' alike." The audit judge read 180 reasons (section 3).
- "A design check's judge reads the checks upstream of the rule under design." The audit's upstream
  checks found P against M3's built words in 13 places.
- "A design check's judge walks each design in the browser on the branch it will build on." No
  candidate existed as a page, so the walk judge walked the written designs; the prototype is the
  page, and the owner's approval and the five walks are its walks in a browser.
- "A branch whose copy or images the content roles read gets them in the same pass as its first
  review." Counsel and brand read the strings once, before any builder.
- "Counsel and brand can read a branch's copy while its last builder still runs." Not needed here:
  they read before the first builder.
- "Counsel and brand read a copy branch's planned strings before its builder starts." Done: their 13
  findings were settled into one table that every builder carries word for word.
- "A builder that reaches its turn cap can end with its work uncommitted in its worktree." Each
  builder commits and pushes after each step.
- "A builder that finds half of its design note's premise false drops that half and says why in its
  result." Each builder records such a finding in its result instead of improvising.
