# Legal

What the product must say, show and avoid; which pages exist at launch; what must be true before
money is charged. General information gathered for product design on 2026-10-16, not legal advice;
the sources and the reasoning are in `docs/research/legal-regime.md` (75 sources); the competitor
benchmark and the regulatory minimum, read on 2026-10-19, in `docs/BENCHMARK.md`. Decisions: ADR-0029
(UK), ADR-0038 (payments), ADR-0028 (analytics), ADR-0026 (email), ADR-0047 (where disclosures sit),
ADR-0063 (measurement).

## 1. The name

The product is called **Proof of Calm** (ADR-0040). Before anything public ships (`docs/ROADMAP.md`, M2):

1. Search TMview by hand for "Proof of Calm" and close variants in classes 9, 36, 41 and 42, at the
   EUIPO and at the national offices of the launch countries. If it finds an identical or confusingly
   similar earlier mark, ADR-0040 is superseded before launch.
2. Decided on 2026-11-23 on the owner's delegation of 2026-11-18 (not the owner's own review or
   signature): file the EU trade mark at EUIPO as the word mark, in classes 9, 41 and 42: EUR 850
   for the first class, EUR 50 for the second and EUR 150 for the third, so EUR 1,050. Class 36 is
   left out: the product is software and education and offers no financial service, and the search
   of 2026-11-09 (`docs/research/trademark-search.md`) found CALM registered in class 36 and a
   pending PROOF in 9 and 36; the owner can add it at filing for EUR 150, and after filing a class
   needs a new application, since a filed list can be restricted but not extended (Regulation (EU)
   2017/1001 art. 49). No clearance opinion is bought. The filing publishes the applicant's name and
   address, so it uses the non-home address of §5's Contact row. The filing's facts and the two-step
   route through a national application are in `docs/research/trademark-filing.md`. Item 1's class
   list stays as history of the search. Since 2026-12-07 the filing follows the name read at M4's
   start, a research read of the registers under ADR-0062; since 2026-12-14 nothing is shared under
   the name before M4's launch (ADR-0064, `docs/ROADMAP.md`). The read of 2026-12-15 found no record
   of "proof of calm" in INPI Portugal's index (N3.q1, `docs/research/trademark-registers-2026-12.md`),
   which is not EUIPO's register (that file's N3 Reading 1). It left CALM and PROOF marks in 9, 41
   and 42 as possible conflicts, not decided; the filing or a rename is now the owner's question (§9,
   Read on 2026-12-15).
3. Register every handle (`docs/GROWTH.md` §2.7): those found free on 2026-10-17 (YouTube, TikTok,
   Bluesky, the GitHub and npm organisations, and probably Telegram), and X, Instagram, Threads,
   LinkedIn and Reddit once checked by hand.

## 2. What Proof of Calm is, in legal terms

- **Not a crypto-asset service provider under MiCA** (Regulation (EU) 2023/1114): it provides none
  of the ten services of Art. 3(1)(16); "advice" is a personalised recommendation (Art. 3(1)(24)),
  and ESMA's Q&A 2882 (18 June 2026) reads the perimeter as broader than MiFID's because
  recommending a particular provider can itself be advice. This holds only while the product keeps to
  the behaviours in §3.
- **Not a UK financial promotion communicator**, because GB requests are blocked at the edge
  (ADR-0029; an installed shell opened in the UK is the leakage its Reading of 2026-11-05 accepts).
- **Not registered or supervised** by the CMVM, Banco de Portugal, BaFin, the FCA, the SEC or any
  financial supervisor, and no compensation scheme covers it; the Risk page says so.
- **A controller under the GDPR** (established in Portugal; settled on 2026-10-17, §9); Supabase,
  Vercel, the mail provider and Sentry are processors; CoinGecko receives no personal data.
- **A hosting service under the DSA** at most (the user's plan stored at the user's request, never
  disseminated): one point of contact and one paragraph in the Terms satisfy it.

## 3. Behaviours that keep the product on the information side

1. The user chooses coins, amounts, cadence and rules. Templates pre-fill structure and defaults the
   user sees and edits; the risk label comes first.
2. No questionnaire that selects anything (ADR-0060 item 7): no question about income, goals, risk
   tolerance or age picks or ranks a template, a coin, an amount, a plan or a provider.
3. No ranking, scoring or "top coins"; lists are alphabetical or by the user's choice.
4. No exchange or provider recommendations, comparisons, links or affiliate codes, permanently
   (ESMA: introducing a provider can be advice; UK: no "arranging"). One exception: the Risk page
   carries one neutral link to ESMA's public register of crypto-asset service providers, labelled
   without a status word, so that a reader can check a provider before sending money (ESMA Q&A 2882,
   2026-06-18: a bare reference equally accessible to all is not a recommendation; ADR-0047). A
   venue is named only within §6 Q4's carve-out: as a file's format, as the person's own data and,
   on the public record page, as a counted door; the M3 legal reads support that widening for the
   names beside "Read a file", the Bitpanda door and the list, and leave the venue named back from
   the person's file and the other-assets door open (R5.q3, R5.q4 of
   `docs/research/legal-reads-2026-12.md`; C2; §9).
5. Second person only for the user's own plan ("the plan you set"), never for the market.
6. Historic data is descriptive, dated and carries the past-performance line; no projections (a
   template card's drawdown band is a dated fall, not a return: it carries its dates, and the line
   comes with the path's first view of historic data, §4's Template row; the dated falls in the
   template explanations read the same way; a labelled assumption naming its source, Plan's timeline
   label "Cycle high … assumes", is not a projection, `docs/CONTENT-STYLE.md` §6). On the public
   record page the door line carries the past-performance line's weight (§4, The public record page;
   §9). The page's door "where this goes if I keep going, on my own assumptions" (ADR-0061 item 1) is
   a counted interest: a plain link to a page that says it is not built yet, with no projection, no
   figure and no field, until a projection has its own record under ADR-0011 and ADR-0013. The
   price offer, which carries a price, is treated as an invitation to purchase (R2.q3, R2.q13 of
   `docs/research/legal-reads-2026-12.md`; open in §9) and follows §4, The public record page, the
   price offer.
7. Reminders are mechanical: "It is your buy day", never "a good time to buy".
8. Education states facts and documented practices ("a rule some people follow"); each module
   carries its own caveat and links to no provider (ESMA's reverse-solicitation guidelines of
   2025-02: purely educational material is not solicitation unless it directs the reader to a
   firm's services).
9. The Terms say the service is software for keeping a record of the person's crypto purchases and,
   in its app, a plan the person designs.

## 4. Disclosures at decision points (ADR-0047)

A disclosure is content at a decision point: it sits where a decision is made, once per path, in the
same type and background as the sentences around it, with a link to the Risk page, never a coloured
bar, a modal or a checkbox beyond the one acknowledgement below. A status the domain selects (the
Red day banner, `docs/DOMAIN.md` §3.11) is never a disclosure. The early-opening notice (Hold & sell,
the Plan tab, onboarding's numbers step, the country change) is such a status. Its text and its
acceptance box count toward no budget of this section and are not the plan-creation acknowledgement.
The acknowledged plan-creation text is the one long disclosure (three sentences, 40 to 50 words). The template line keeps its three
short sentences (12 words, ADR-0047); a translation keeps the three sentences and counts its own words,
within the onboarding path's 120-word budget. Every other disclosure is at most two sentences plus a link.
Budgets: at most 120 words of legal and educational copy from the first
screen to the first logged purchase, the data lines below excluded, at most 30 on Today. Words are
split at spaces, except that a figure with its unit is one word ("75 %") and `{product}`, shown as "Proof
of Calm", is three; the link `Risk disclosure` is left out, and so are the legal pages' links on the
first screen (§5), labels with no sentence. By this count the English plan-creation text is
50 words. A template's
`oneLine` describes the plan and stays outside the 120 words, except a sentence that states a risk,
as the Cycle plan's second does; it counts toward the 120 words and belongs to the Template row's
disclosure, with that row's line and link. The evidence and the competitor comparison:
`docs/BENCHMARK.md` §3 and §1. The Risk page's lead (§5) ends with the plan-creation text's last sentence,
"Use only money you will not need for years.", so the page and the acknowledged text ask the same of a
reader (decided 2026-11-15).

| Decision point | Text (adapt; keep the substance and the dates) |
|---|---|
| Plan creation, one screen, acknowledged once (40 to 50 words; see the note under the table) | "Proof of Calm is software for a plan you design: no orders, no financial or tax advice. You can lose all of it: Bitcoin has fallen more than 75 % from a high four times since 2011; Ethereum fell 94 % in 2018. Use only money you will not need for years." then the link `Risk disclosure`; the figures are sourced on the Risk page (§5, its volatility and drawdowns with dated ranges) |
| A template, before the user picks it | the risk label first (a worded level, "High risk" or "Very high risk" with an optional qualifier, never "low"), the Cycle plan's forecast sentence, then the card's dated drawdown band (its dates, not the past-performance line, which the next row's first view of historic data carries; decided 2026-10-29); below the cards, once, "A starting point some people use. You choose every setting. Not advice." then the link `Risk disclosure`; the band's sources stay in the template's `drawdowns` and reach the Risk page in M2; the picked template's explanation sits behind one closed control, opened only by the reader, because shown by default it would break the budget above (`docs/CONTENT-STYLE.md` §6) |
| The first view of historic data on a path (the Red day page, a chart, the simulator's result), directly under the figure | "[Source] closes, [first date] to [last date]. Past performance is not a reliable indicator of future results." The simulator's result reads "Simulated from [first date] to [last date]. Past performance is not a reliable indicator of future results.", its source named by the credit line directly under it (`docs/CONTENT-STYLE.md`, Prices attribution). Falls computed from intraday prices (the Learn drawdowns chart, the Cycles module's list) read "[Source] intraday highs and lows in US dollars, [first date] to [last date]; the falls are Proof of Calm's own computation. Past performance is not a reliable indicator of future results."; falls computed from daily closes read "[Source] daily closes in US dollars, …" in its place, and rows of both kinds name each source once under its kind: "[Source] intraday highs and lows, and [Source] daily closes, in US dollars, …" (the cycles file's `basis`, `docs/EDUCATION.md` §9); the fall page's line over each coin's earlier falls names its publishers the same way (`docs/CONTENT-STYLE.md` §3). In a Learn module the renderer sets the line's second sentence and the link `Risk disclosure` as one element, because Learn's route opens with no plan, so a reader can reach the figures with no plan-creation text and no footer; a module's own text never writes that sentence and holds no link (ADR-0048, Deviations), so a module with no such line shows no link (decided 2026-11-02); a module's line also stays in its sheet when the fall page's Why? opens it: the sheet's figures come with their own source and dates, and the line follows the first of them; the page's own line stays under the page's figure. |
| An export, beside the export action (the line directly above the export buttons) | "Exports are generated by Proof of Calm from your own entries; not advice. Check figures before any tax or financial use." in the present tense, as no file exists yet, then the link `Risk disclosure`. The JSON backup and the CSV log (`docs/DOMAIN.md` §3.13) carry no text of their own, because a header or comment row would break the backup's schema and the spreadsheet and tax-tool parsers of the CSV. The tax-year file is the exception: it is read by a person or an accountant, not imported, and its header names the app, the span, the country's review date and "Not a tax computation" (`docs/DOMAIN.md` §3.13); its control sits under the export buttons, so this line covers it too. An export started from a dialog ("Export a copy first": the replace dialog of the import; the delete-plan dialog, `docs/CONTENT-STYLE.md` §3) relies on this line, so the disclosure stays once per path, because the dialog opens only from a control below the line in Settings' data section, which shows the line whenever there is a plan to export. A dialog that offers an export and opens from anywhere else shows the line itself. The country change's files-first block (Settings' Currency & data, `docs/CONTENT-STYLE.md` §3 "Change country") shows the line itself too, with the link, because its tax-year control sits above Your data's line |

The plan-creation row's note. The acknowledgement is recorded with the wording version and the language of the
text shown. A wording version names the English text and each translation counsel approves as its equal, and a
translation's own words count under the row's 40 to 50 words. The approved list holds English and pt-PT
(`RISK_WORDING_LANGUAGES` in `packages/app/src/lib/brand/index.ts`; pt-PT by counsel's approval of #268,
2026-11-16, of the text at `onboarding.disclosure.text` in
`packages/app/src/features/onboarding/messages/pt-PT.json`, since the table holds only the English), so every
other UI language shows the English text, marked `lang="en"` (`disclosureLang`), and records `en`. `docs/DOMAIN.md` §2.1 also says when the same
text is asked again: in Today's place, never as a modal; an import triggers nothing new of its own, and a
plan brought in by "Replace everything" or the import with no plan, with an older recorded version, is asked
once, on Today. Asked again, the text counts under the row's 40 to 50 words, not under Today's 30 or the path's
120.

Lines that are data, not disclosures, and do not count as a repeat: the jurisdiction card's date line, in
one of four forms (this section owns them): plain, `Reviewed on 16 Oct 2026 · general information, not
advice`, while the rule's source is unknown; with Sources, `Reviewed on 16 Oct 2026 · general information,
not advice · Sources`; generic, `Reviewed on 17 Oct 2026: the general profile, not a rule for your country ·
general information, not advice`, for the generic profile, with no Sources; under review, `Not reviewed since
16 Oct 2026 · general information, not advice`, for a card more than twelve months past
`nextReviewDue` (`docs/JURISDICTIONS.md` §1), with no Sources; the card in Learn takes the plain form,
since each rule with a source ends with its own Sources link, and below the line the card ends with the section
`Sources for Portugal` (the country's name, with the article the app's language gives it, as in `Sources for the Netherlands`), the profile's sources with their publisher and date, each opening outside the app, none
for the generic profile or a card under review (what the list holds: `docs/JURISDICTIONS.md` §2); one "Computed from your
dates, not tax advice" line per jurisdiction beside the first holding-status date ("Computed from the
template's dates, not tax advice" on onboarding's template path, where the dates are the template's)
(`docs/JURISDICTIONS.md` §1); under that line on the Log and the Plan, under the early-opening notice (Hold & sell,
the Plan tab, onboarding's numbers step, the country change) and under the country change's `Last buy tax-free
from` row, while the plan keeps the profile's rule, the profile's conditions on the date, the first in full and
the rest behind one control (`docs/CONTENT-STYLE.md` §3), then the date line. The public holding-date page's
rows take the plain form as the card in Learn does: each country's holding-rule text, every condition, its
Sources, then the plain date line, or only the under-review line for a country under review. Its tool
shows the same lines for a purchase date a visitor types, which Proof of Calm never sends and, from the page's
first build on, never stores (a browser that a worker from before the page still controls can keep the date in
its `pages` cache until the current worker activates and deletes it, ADR-0045 Deviations of 2026-11-15): under "Tax-free from
[date]" or "Long-term rate from [date]" and "For a purchase on [date]", the line "Computed from your dates, not
tax advice", the profile's conditions, the first in full and the rest behind one control, the rule's Sources
once its source is known, then the date line in its plain form; a country under review shows only the
under-review line, and a country whose rule sets no period its card's holding-rule text, Sources and the
line. Where the country change's row
shows the note and the conditions, the notice under it shows neither. The date line stands alone where the
profile lists no conditions, with Sources once
the rule's source is known and plain until then; under review the conditions stay beside the date, with the
under-review form of the line (`docs/JURISDICTIONS.md` §2); the template cards'
dated drawdown bands (the Template row); the Log form's close lines for an earlier date, which say a
price filled in is the day's reference close and not the purchase price, the line naming the coins
whose closes are Kraken's US dollar closes converted at the ECB's rate (`closes.usdLine`), the
conversion line under them on a plan paid in USD, GBP or CHF, and their credit line (`docs/CONTENT-STYLE.md` §3, Entry
form, an earlier date); the site line of §5 on site pages and in
Settings → About. On the public record page (below) the computed-from line stands in the date line's place
and a date line beside it is a repeat (§6 Q7). For a country under review the page shows its own under-review form
(below).

The public record page (ADR-0060 items 2 and 7; built in M3, its script
`apps/web/src/site/islands/record.ts`). Its legal weight is two lines and the Risk page;
this section owns their English, and counsel and brand settle the final words:

- The door line, under the page's headline, once: "Crypto can lose all its value. Proof of Calm
  writes down your purchases on this device; it gives no financial or tax advice and places no
  orders." "All", because the site line (§5), the plan-creation text, the ESAs' warning of
  2022-03-17 and MiCA art. 6(5) (below) say all; "writes down", because the page keeps nothing past
  the tab (`docs/ROADMAP.md` M3, Done when 6). It links the Risk page and is the page's one
  disclosure. The app takes it on the empty Home and in About when M4 reworks the app.
- The computed-from line, `Computed from your dates under {rule}; rule reviewed on {date}.`:
  `{rule}` the rule in words with its short citation, `{date}` the profile's `status.lastReviewed`
  (`docs/JURISDICTIONS.md` §2) as the date lines write a date. For Portugal: "Computed from your
  dates under Portugal's 365-day rule (art. 10 n.º 22 CIRS); rule reviewed on 5 Nov 2026.", the
  citation as the profile's `holdingRuleText` writes it, with `docs/CONTENT-STYLE.md` §4's no-break
  joins. `{rule}` is the record page's message `rulePortugal`, "Portugal's {days}-day rule (art. 10
  n.º 22 CIRS)", its `{days}` the days of the profile's rule and its citation the one the profile's
  `holdingRuleText` writes. Once on the page, beside the record's lines where the dates show, never on a
  collapsed line, in place of the jurisdiction date line (`Reviewed on … · general information, not
  advice`, the date lines above), so "reviewed on" and "not advice" are not said twice on one
  screen; an opened purchase does not repeat it (§6 Q7). The order on the page: the meaning
  sentence, one per country whose profile is reviewed, shown once, first in the country block,
  before the conditions; then the profile's conditions beside the first holding-status date, the
  first in full and the rest behind one control; then the computed-from line; then the rule's
  Sources once its source is known (`docs/JURISDICTIONS.md` §1). The meaning sentence for Portugal:
  "Under Portugal's rule, gains and losses on crypto held 365 days or more are excluded from tax,
  under the conditions below.", its 365 the profile's rule; it restates the profile's
  `holdingRuleText` and R3.q16 of `docs/research/legal-reads-2026-12.md` and names no person's
  line. On the page the computed-from line replaces "Computed from your dates, not tax advice",
  which the app keeps until M4. For a country whose profile is under review the page shows each
  purchase's time held but no day it leaves the holding period, and only the under-review date line,
  as the public holding-date page shows only that line (the date lines above): §1 of
  `docs/JURISDICTIONS.md` shows neither an under-review rule's words nor its Sources, and a date
  computed from that rule is the rule applied, so no date is computed and there is no computed-from
  line. On the page the under-review line takes a page form without "general information, not advice", whose
  "not advice" the door line says: `Not reviewed since 16 Oct 2026`. The app's M2 lines for such a country stay as
  they are until M4.
- The first view of past values on the chart: the data line "[Source] closes, [first date] to [last
  date]." (on the page, `packages/data/DATA-LICENSE.md`'s Credit line for the days drawn, which names
  the closes itself, with its FX part after the dates) stays under the figure (data and credit, as the row above has it), with no past-performance
  sentence; the door line carries the weight (`docs/BENCHMARK.md` §2's conclusion;
  `docs/research/direction-review-2026-12.md` §3.3). The MiCA and Delegated Regulation 2017/565
  rules read bind only offerors, applicants for admission to trading, crypto-asset service providers
  and investment firms to the sentence, and on the Union definition the page is none of these
  (R8.q1 to R8.q8; R8.q11 to R8.q15, inference; whom the Regulation's Art. 1 adds to the chapter
  that holds Art. 44 is not established, R8 Reading 4); whether leaving it out omits material
  information (R2.q8) is open in §9; until a read settles R2.q8, the shared page carries both lines
  (§9).
- The record file holds no text, as the JSON backup holds none (the export row above), and the page
  shows no export line beside Keep: the door line stands in its place (§9); until a read settles
  R2.q8, the shared page carries both lines (§9). Keep presents the file as the person's backup, and
  the page offers the file at the moments the record changes, so the person can keep a current
  backup (R1.q9, §9).
- The price offer (ADR-0060 item 4; `docs/ROADMAP.md` M3, Done when 11) says "not built yet" beside
  its price, in the same element, and the page behind it says that the paid app is not built yet, so
  there is nothing to buy, and that Proof of Calm counts visits to the price page; the offer page's own
  address counts nothing (ADR-0063 decision 2) (R2.q6, R2.q7, R2.q10; §9).
  Each offer shows one final price in euros and no price before VAT, says neither "VAT included" nor
  "no VAT" while §7 item 1 is open, and does not change by the buyer's country while nothing is sold
  (R7.q1, R7.q8; §9).
- The trust block closes the page's main column (`apps/web/src/site/trust.tsx`; its English is
  `site.trust` in `apps/web/messages/en.json`): who built Proof of Calm and how it is paid for, two
  lines in the owner's own words, written on 2026-12-10; the source code's link, in a new tab; what leaves the device;
  that the site's host receives the internet address with each request; and that a downloaded
  record file stays on the device and opens in a text editor if Proof of Calm shuts down. The
  address line names no retention period: the period belongs to the Privacy text's retention
  sentence (§9, the host's item). The block is no disclosure and repeats no line above.
- No acknowledgement, checkbox or repeated line on the page. The app as built keeps the plan-creation
  text, its re-ask and the export line until M4 reworks it (ADR-0060 item 7).

Removed on 2026-10-19, one reason each: the footer in the app (the app shell has no footer; the line
moved to §5); the line at the top of each Learn module (a warning on every module is skipped, as
repeated banners are, `docs/BENCHMARK.md` §3; the module's caveat box and dated figures stay,
`docs/EDUCATION.md`); the jurisdiction-card
sentence (folded into the card's date line); the Red day page's three sentences (the past-performance
line under the figure does the work; the page's own text says what the user can do); the reminder
email's footer sentence (the email names no market, coin or amount, `docs/CONTENT-STYLE.md` §7, so
there is nothing to disclaim).

Regulator phrasings to adapt: MiFID II Delegated Regulation 2017/565 art. 44(4)(d) "past performance
is not a reliable indicator of future results"; the ESAs' warning of 2022-03-17 "the very real
possibility of losing all their invested money"; MiCA art. 6(5) white-paper statements (may lose its
value in part or in full; not covered by investor-compensation or deposit-guarantee schemes). Not
adapted: FCA COBS 4.12A.11R's fixed-top warning, a UK promotion rule (ADR-0029).

## 5. Pages at launch (L) and before charging (P)

| Page | When | Outline |
|---|---|---|
| Terms of use | L, drafted in `apps/web/src/site/terms.tsx` (ADR information P at the latest; Plus section and tips P) | who we are; what Proof of Calm is and is not: the public record page and the app; 18+; blocked jurisdictions; acceptable use and the DSA notice channel; your data: the record page's purchases kept in the page's tab until it closes, unless the browser reopens the tab with its data, and the record file Keep offers as the person's own copy, the app's plan and entries in the browser with the export in Settings, Proof of Calm holding no copy; prices and market data are third-party and may be wrong: CoinGecko named as the owner of the app's price data with its liability exclusion and its data disclaimers as its terms §7 require (CoinGecko API Terms, version of 5 Sep 2025, §7, read 2026-11-15), the reference closes named as derived from Kraken's and Bitstamp's public data, unlinked (§6 Q4), and the ECB named for the reference exchange rates; risk acknowledgement; availability and changes (that Proof of Calm costs nothing to use and nothing in it is for sale, with no promise that it stays free, ADR-0060 item 9); liability within the law, consumer rights unaffected, and no limit or exclusion of liability for a lost record (§9's lost-data default, R1); Portuguese law with home-country consumer protections; ADR information (P, as the Contact row has it: before anything is charged, and anything charged includes tips; a tip counts as a charge, so the draft's "charges for nothing yet" sentence, `legal.terms.law.p2`, stops being true at the first tip, and the page copy never says "tip", which §6's ban list holds); Proof of Calm Plus section (P): what it includes, price incl. VAT, cycle, renewal, cancellation, change process, refunds, 14-day withdrawal with model form, who the seller is; tips (P); version and date |
| Privacy notice | L, drafted in `apps/web/src/site/privacy.tsx` with only the recipients M2 runs, Vercel and CoinGecko, and the mail host as an owner field | controller identity; what is collected per feature and what local-only mode sends (at most a coin and a currency per request) and that it sends no entry, amount, date or identifier of Proof of Calm's; purposes and lawful bases (table in the research file §3.1); recipients: Supabase (Supabase Pte. Ltd., Singapore; EU region Frankfurt; SCCs), Vercel (US; API function in Frankfurt; counting middleware on Vercel's network, not only in Frankfurt; DPF/SCCs), the mail provider (ADR-0026), Sentry (US entity; EU event storage; DPF/SCCs), CoinGecko (no personal data), later the payment provider; transfers and safeguards; the lead in §9's L2 sentences (Proof of Calm's own code, which runs the counts, the app and these pages, keeps no internet address; the host receives it to answer and secure); what is counted (§9, L1): the six door pages, the price page, the keep page and the record page's price files under `/data/p/`, one number a day for each page and one shared by all price files, kept for 24 months, why (to decide what to build next), what a count reads, and that the count never records which coin; retention (below): the host's retention and locations, written on 2026-12-11 in both languages (`legal.privacy.hosting.p1`): its runtime logs for up to 1 day, the pages and price files served from a location near the visitor, the API function in Frankfurt and the count on Vercel's network, not only in Frankfurt (the sources, each read on 2026-12-11, in §9, L2), with a link to Vercel's own privacy notice (https://vercel.com/legal/privacy-policy) for anything else it keeps, and the mail host's log period in its owner field; rights and how to use them (self-service export and delete; privacy@ address; one month); complaint to the CNPD; security in one paragraph; 18+; storage (link to the cookie-free statement); date |
| Risk disclosure | L, built (#250) | the one-paragraph warning; what DCA does and does not do; volatility and drawdowns with dated ranges; custody and counterparty risks; the only statement on status, in these words: "not registered with or supervised by any financial supervisor, and no investor-compensation or deposit-protection scheme covers crypto-assets"; tax; scams, in these words: "Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange's API key or login, or for coins or money to buy them." (`legal.risk.scams.p1`; claims that stay true with reminder emails and a paid plan, ADR-0039); the register sentence: "ESMA keeps a public register of the providers authorised under MiCA: [ESMA's register of crypto-asset service providers]. Check any provider there before sending money. Proof of Calm is not a provider and is not listed." (§3.4; the link label carries no status word); how to find a professional adviser; links to official warnings (CMVM, BaFin, FCA) and to the ESAs' joint factsheet on crypto-assets and MiCA of 2025-10-06 in PT, DE and EN. The page has no draft notice. Its volatility is the cycles file's falls as a dated table with §4's source line for computed falls, and no other volatility figure. The official links and the day each was read live in `apps/web/src/site/risk-links.ts`, not in `packages/content`, and the page shows that day beside each link; each label says only what its page holds (CMVM's link is its investor portal's page "Criptoativos: o que precisa de saber", read in a browser since the portal loads its pages by script; BaFin's is its Risks in Focus page on crypto-asset investments and social media, since BaFin keeps no consumer crypto page a plain fetch reads) |
| Cookie-free statement | L | what we do not do (no advertising or analytics cookies, no third-party scripts, no fingerprinting); what the browser stores and why (the session, with accounts, an M5 candidate; the plan, the entries, and the prices fetched for your coins, so the app works offline in local-only and offline mode; the app's files in Cache Storage, so the app opens offline; the pages opened, the app's and the site's, for up to 7 days, and the latest price answers for 24 hours, so they show offline, with the date each copy was saved, so expired copies are cleared; the display settings you set: theme, reduced motion, chart range, the Log's view, and the language once there is more than one; the dates of your last JSON backup and last change, for the backup reminder; the banners and lines you dismissed or that showed once, so they stay hidden; the date of your last annual review, for the next one (from M2); a record of the entries deleted on this device, so a later import with "Add missing entries only" does not bring them back, and the plan and entries a "Replace everything" removed, in full and marked as deleted, for the same reason; in M1 these records stay until "Delete everything" or until the person clears the site's data, and with sync, an M5 candidate, the purge of `docs/DOMAIN.md` §3.15 applies; stored rows that failed their check on read, set aside (`meta` `corrupt`) instead of deleted; form drafts in session storage, until the tab closes; the public record page's purchases, typed or read from a file, and the country chosen, in session storage, until the tab closes, unless the browser reopens the tab with its data, so a reload keeps them; with them, once the keep page has handed the record file to the browser, the time the record file was last handed to the browser, and a short digest of the record, to tell whether it changed since, until the tab closes, unless the browser reopens the tab with its data; the one-reload note `poc.preload-reload` in session storage, so a tab whose update failed to load reloads once, until the tab closes); how visits are counted: which pages, and that a count reads only the method, the path and the UTC day, adds nothing to the browser, and is one number a day with nothing about the person, never that the law exempts it (§9, L1); why there is no banner; references (ePrivacy art. 5(3); Lei 41/2004; § 25 TDDDG; PECR); date |
| Contact / Impressum | L, drafted in `apps/web/src/site/contact.tsx` (RAL and complaints-book block and the § 36 VSBG note P at the latest) | name and legal form; establishment or seat address (a domiciliation or coworking address, never the home address); email (mandatory under DL 7/2004 art. 10 and DDG § 5); NIF/NIPC and VAT number; commercial register and number (Lda); manager (Lda); the VAT number, the register and the manager are the three optional owner fields of `apps/web/src/site/legal.tsx`, empty while no activity is opened, and an empty one shows no line on the page; "no authorisation scheme applies; no supervisory authority" (the identification line the status-claim ban of §6 keeps); DSA point of contact (languages PT, EN, the two the owner works in: ADR-0060's context, ADR-0061 item 4); security contact and `security.txt`; privacy contact; consumer disputes: RAL entities with websites, Livro de Reclamações Eletrónico link, no ODR reference (the platform was discontinued on 2025-07-20, so there is nothing to link and nothing to say); a German note that § 36 VSBG does not apply (unsourced; `docs/BENCHMARK.md` §4) |
| `/.well-known/security.txt` | L | `Contact`, `Expires` (≤ 12 months), `Preferred-Languages: en, pt`, `Canonical`, `Policy`; CI fails 30 days before expiry |
| Not-available page (UK) | L | a plain sentence, the legal pages, no persuasion (ADR-0029) |

Until M4's launch `security@proofofcalm.com`, the `Contact` of the live `security.txt`, has no
mailbox, so the Contact page's promise to acknowledge a report within 72 hours has nothing behind
it; the owner accepted that on 2026-12-14 (ADR-0064 decision 5, `docs/OWNER-SETUP.md` §4).

The drafts carry no name, address, e-mail or tax number: each identity field is a visible
`[Owner: …]` placeholder under `legal.owner` in `apps/web/messages/en.json`, which the owner fills in,
and the owner signs the texts, before they are published (decided 2026-11-15).
`apps/web/src/site/legal.test.ts` passes that file with every field a placeholder or every required
field filled, and fails it half filled. The three fields written in words (`legalForm`, `mailHost` and `date`)
also stand under `legal.owner` in `apps/web/messages/pt-PT.json`, in Portuguese, for the pages under `/pt/`, so the
owner fills those three in both files; the others are shared from the English file, and the test reads the two files
together (ADR-0045, Deviations recorded on 2026-12-11). Terms quotes the Risk
page's status statement and scams promise word for word, and Privacy the scams promise.

The site line: "Data and tools, not advice. Crypto-assets can lose all their value." with a link to
the Risk page, on every site page (the legal pages and the public Learn pages under `/en/`; `/` is
the English record page, whose door line stands in the site line's place) and in Settings → About. The app shell has no footer, so the line is not in the app's
screens: the app's own `/learn` index still has no line (ADR-0047). Onboarding's first screen, the
country step, links the Risk page and the four pages About links, in one row under the step (its
look: `docs/DESIGN.md` §8, the legal rows) and with no site line, so a person reaches them before a
plan exists; the later steps carry the Risk link of
their own disclosures only (the words: `docs/CONTENT-STYLE.md` §3, Country step).

On the public record page (§4, The public record page) the door line stands in place of the site
line: the page's foot carries the Risk link and the legal pages' links with no site line. The other
site pages keep the site line until M4 reworks the app (ADR-0060 item 7). The Risk page stays as built
(#250): plain, easy to find, linked from the door line and from the page's foot; a rewrite of its
text waits for M4 unless the owner asks for one before the page is first shared; its lead and tax
paragraph name the record page beside the plan since the plan change of 2026-12-10 (#772).

Retention: account and plan for the life of the account plus 30 days after deletion (undo), inactive
accounts warned at 24 months and deleted at 27; auth and security logs 90 days; error events 30 days;
the host's runtime logs, up to 1 day (Vercel's documented period on Pro without Observability Plus, the plan
the owner switches on before M4's launch; 1 hour on Hobby until then (ADR-0064 decisions 4 and 5); `docs/research/legal-pages-questions.md`, Retention); mail logs per the provider (the period the owner's `mailHost` value states);
backups 35 days; support correspondence until the January clean-up of the third year after the
year of the last message, 24 to 37 months (the owner's decision of 2026-12-10, §9); aggregate counters 24 months;
invoices 10 years (Portuguese tax law).

Age: 18+ by policy, stated at sign-up, no verification (the lawful basis is contract; the digital-consent ages, 13 in Portugal, are irrelevant).

Records of processing: one page, kept in this repository's private documentation, because the
processing is not occasional. No DPO; no EU representative (established in the EU); a UK
representative only if UK users are ever served.

## 6. Copy review (the legal half; voice in `docs/CONTENT-STYLE.md`)

Banned or restricted, in EN, DE and PT: recommend/recommended/recommendation (empfehlen, Empfehlung /
recomendar, recomendação); should buy, you should, must buy (Sie sollten, sollten kaufen / deve
comprar); safe, secure investment (sicher, sichere Anlage, risikolos / seguro); guaranteed (garantiert,
Garantie / garantido); wealth, build wealth, get rich (Vermögen, Vermögen aufbauen, reich werden /
riqueza, enriquecer); best coin, top coins,
winners; will rise, will go up, bound to recover; expected return, target price, projected; passive
income, yield, earn; we suggest, our pick, tip; opportunity, don't miss, now is the time, buy the dip,
stack sats; inflation hedge, digital gold, store of value stated as fact; cheap, undervalued,
discount; profit, gains, returns as promises; outperform, beat the market, beat inflation; comparisons
with savings accounts or pensions; any second-person imperative about buying or holding; any claim of
regulatory status or compliance: regulated, licensed, authorised, authorized, MiCA-compliant,
approved by (reguliert, lizenziert, zugelassen, beaufsichtigt, genehmigt, Erlaubnis / regulado,
licenciado, autorizado), because telling
people that crypto-assets are "regulated" raises demand and false confidence (FCA research note,
`docs/BENCHMARK.md` §3); the only statement on status is the Risk page's (§5). The ban keeps the
Impressum's identification line, "no authorisation scheme applies; no supervisory authority" (§5;
DL 7/2004 art. 10, DDG § 5): it carries no status word, so the lint passes it without an allow-list
entry (`packages/content/src/style/banned.test.ts` holds the case). In German the line takes DDG § 5
Abs. 1 Nr. 3's words, „Keine Tätigkeit, die der behördlichen Zulassung bedarf; keine
Aufsichtsbehörde.“, since `Erlaubnis` is a status word.

Allowed: template, starting point, a rule some people follow, the plan you set, your rule, data not
advice, historically / in the 2013–2022 cycles (dated), what happened, drawdown, volatility, you
decide, you can change this, learn how DCA works, record, log, schedule, the asset you chose.

Also restricted: a blanket claim about where data lives ("data stays in the EU", "never leaves the
EU"); a sentence may say where one kind of data is stored when that is true (ADR-0044).

The lint runs over UI messages, content, templates, the landing page and site pages
(`apps/web/messages`), and emails once M5 sends any; the list is
`packages/content/style/banned.json` (what it holds: `docs/CONTENT-STYLE.md` §2; the allow-list's
legal entries are "API key", "private key", the Risk page's register sentence and the Portuguese
text of §5's fixed scams sentence (`legal.risk.scams.p1`)). It also flags, in English, a sentence
with an asset name that opens with a buying, selling or holding verb on its list, and such a verb
that opens an ICU `plural`, `select` or `selectordinal` branch with or without an asset name; in
German, a line with an asset name that holds such a form on its list (in lower case anywhere,
with a capital only where a clause opens), a modal or advice frame with such an infinitive in any line, and such a form that
opens an ICU branch; in Portuguese, a sentence with an asset name that holds such a form anywhere
(the forms, the asset names and the gaps: `docs/CONTENT-STYLE.md` §2); and any percentage next to
a gain word. Each language's rule reads every text, so the German line rule also reads English and
refuses, beside an asset name, the English words spelled like its forms (the words and the
over-refusal: `docs/CONTENT-STYLE.md` §2).
Template names need a human sign-off.

The counsel checklist, answered for every change to messages, content, Learn, emails, site pages or
exports (their headers, columns and cells) (the role: `.claude/agents/counsel.md`; the evidence:
`docs/BENCHMARK.md`):

1. Does any sentence name a specific asset together with an imperative or a "should"?
2. Is anything presented as suitable for this user, or chosen from data about the user's
   circumstances?
3. Does the screen rank, score or pick coins, templates or providers?
4. Does it link to or name an exchange, wallet or provider, other than the Risk page's register
   link (§3.4)? Naming a figure's publisher as its source, unlinked and with no word on what the
   publisher offers or how it compares, is not naming a provider (§4's `[Source]`,
   `docs/EDUCATION.md` §9). Naming a provider as the subject of a dated, sourced event its customers
   suffered (a halt, an insolvency, a theft), unlinked, with no word on what it offers now and no
   comparison, is not naming a provider (`docs/EDUCATION.md` §9 rows `d.mt-gox` and `d.ftx`).
   Naming Kraken or Trade Republic as the format of a file the import reads and as the default venue of the entries
   it brings (ADR-0056), or showing back a venue the person logged, which is their own data
   (decided 2026-11-13), listed alphabetically, unlinked, with no logo, status word, comparison or reason to use it, beside
   `Choose a file`, in the not-recognised alert and in the import's own lines, nowhere else, is not
   naming a provider (`docs/CONTENT-STYLE.md` §3 rows `Import a file`, `Import not recognised` and
   `Import an exchange's file`). On the public record page the same conditions, with "unlinked"
   read as "linked only to Proof of Calm's own page, never to the venue", widen it to four places:
   the page's file reader, naming Kraken or Trade Republic beside "Read a file", in the list of rows
   left out and in the read's own lines; the Bitpanda door (ADR-0060 item 4); the other-assets door,
   which speaks of the person's file and names no venue while §9 holds it open; and the "my exchange
   is" list, fixed, alphabetical, never free text, its members chosen by a stated rule that does not
   depend on Proof of Calm's preference (which rule is open in §9; the list is not built until its
   rule is recorded), each name a counted link to Proof of Calm's own not-built-yet page and never to
   the exchange. Read on 2026-12-07: a venue's name shown alike to every reader "without further
   indications" is no recommendation in ESMA's non-binding reading (R5.q3, R5.q4, R5.q13 of
   `docs/research/legal-reads-2026-12.md`), which covers the names beside "Read a file", the Bitpanda
   door and the list. The venue named back from the person's own file, in the list of rows left out
   and in the read's own lines, rests on the own-data decision of 2026-11-13 (C2). Whether naming
   that venue back is a recommendation, and the other-assets door, are open in §9. Every place the
   page names a venue is one of the four places above, besides a figure's publisher named as its
   source under the carve-out above (the chart's data line credits Kraken or Bitstamp) and the venue a record line carries when the person's own
   file or entry names it, unlinked, with no logo, status word, comparison or reason to use it (the
   own-data decision of 2026-11-13, which covered "showing back a venue the person logged"; C2 of
   the M3 legal reads; Kraken for a purchase read from a
   Kraken file; ADR-0060 item 1, `docs/ROADMAP.md` M3, Done when 7 and 8). A catalogue coin's own name, as ADR-0052's rule selects it, listed
   alphabetically, unlinked, with no logo, status word, comparison or reason to use it, is not
   naming a provider.
5. Does it state or imply regulatory status, protection or compliance (regulated, licensed,
   authorised, MiCA-compliant, approved by)?
6. Is every historic figure dated, sourced and carrying the past-performance line (§3), with no
   projection and no hindsight figure without its label? On the public record page the chart's data
   line carries no past-performance sentence, the door line carrying its weight (§4, The public
   record page; read on 2026-12-07 for MiCA and Delegated Regulation 2017/565, open for R2.q8 in
   §9; until a read settles R2.q8, the shared page carries both lines (§9), and neither is a repeat
   under Q7 or Q9 while that holds).
7. Does the change add a checkbox, banner, modal or email sentence that repeats a warning already
   shown on this path, or a line on the public record page that repeats a legal line already on
   the page (the door line; the computed-from line, once on the page, so a second one in an opened
   purchase is a repeat; a jurisdiction date line beside it)? On that page, do the lines keep §4's
   order: the meaning sentence, then the profile's conditions beside the first holding-status date,
   then the computed-from line, then the rule's Sources, and for a country under review no such
   date and only the under-review date line, in its page form without "general information, not
   advice" (§4)?
8. Does the copy pass the banned-words lint in all three languages, and is the screen within the
   word budgets of §4?
9. Is this a decision point (plan creation, a template, the first historic view, an export,
   checkout)? If yes, is there exactly one disclosure within §4's sentence limits, with a link, in
   the content style (§4); if no, is there none? On the public record page the decision points are
   the door, the chart's first view of past values and the record file; the door line is the page's
   one disclosure, the chart carries only its data line (until a read settles R2.q8, the shared page
   carries both lines (§9), and neither is a repeat under Q7 or Q9 while that holds) and the record
   file no text (§4, The public record page).
10. Does it store or read anything in the browser beyond what the user asked for, and is that named
    in the cookie-free statement (§5)?
11. If money is involved: are the Consumer Rights Directive art. 6 items, the "order with obligation
    to pay" button and the start-now consent present (§7)?
12. Would a UK visitor reach this screen (ADR-0029)?
13. Does every holding date shown come from the user's own entries and the rule, and does every
    country rule shown carry its source and last-reviewed date (`docs/JURISDICTIONS.md` §1)?
14. Does any sentence, line, cell or figure compute a tax result from the person's own figures, or
    say that Proof of Calm computes one (`docs/JURISDICTIONS.md` §1)? A tax result is a taxable gain
    or loss; a cost a tax method sets (a fraction of total cost, a net cost, a pool's or an average
    cost under a lot rule); a test against an allowance or a money threshold; a tax rate applied to
    the person's figures; a deemed return; or tax due, saved or refunded. These are not tax results
    and may stand:
    - a holding-status date, whether it has passed, and the units past it (question 13);
    - amounts, fees and units as logged, their sums and counts, and a logged amount shared over the
      units a sale took under the Log's matching (`docs/DOMAIN.md` §3.7);
    - a price or a value at a dated close or at the sale's own price, with its source, named as an
      estimate where it is one;
    - Portfolio's value, invested, average cost and P/L (`docs/DOMAIN.md` §3.6), one formula in every
      country, beside no word that calls them taxable;
    - a country's rate, allowance or threshold as its card or a dated fact states it, never applied to
      a figure of the person's or set beside one.

    A door's label and its not-built page name only figures the person logged, never a tax result,
    and describe nothing that no decision allows yet (ADR-0061 decision 1; R6.q1, R6.q4, R6.q6 to
    R6.q8 of `docs/research/legal-reads-2026-12.md`; §9).

A finding on 1 to 5, 12 or 14 is a perimeter breach and blocks the merge (reported as judgment with
the rule); the others are findings the PR fixes.

## 7. Before charging money (M5)

1. Legal entity: open activity as an ENI (sole trader, simplified regime) if first-year revenue stays
   small, or incorporate a sociedade unipessoal por quotas if revenue is expected to pass roughly
   EUR 30–40k a year, if liability separation matters, or if the merchant of record asks for a company;
   both with a contabilista certificado; VAT status (art. 53 CIVA exemption or the normal regime) decided.
2. Payment path decided and approved in writing by the provider (ADR-0038) with the product
   description on file.
3. Invoicing path: one B2B invoice per payout to the merchant of record through the AT's free app, or
   certified invoicing software if selling direct (DL 28/2019; ATCUD, QR code, monthly SAF-T).
4. Terms updated with the Plus section; pre-contract information (Consumer Rights Directive art. 6)
   mapped to the checkout; confirmation email with it; the 14-day withdrawal right handled (a
   no-questions refund within 14 days of the first purchase exceeds the statutory position); the
   "start now" request recorded at checkout; the change process per the Digital Content Directive
   art. 19 (changelog, notice, right to terminate).
5. Livro de Reclamações Eletrónico registered and linked; RAL entities listed (Lei 144/2015 art. 18);
   consumer arbitration is mandatory at the consumer's option up to EUR 5,000.
6. Privacy notice and records of processing updated with the payment provider; invoice retention 10 years.
7. Copy review of all paid-tier text against §6.
8. UK and US VAT or sales tax are the merchant of record's problem; if selling direct, UK VAT
   registration from the first UK sale (moot while the UK is blocked).
9. A legal read on primary sources under ADR-0062 (no lawyer is hired, the owner's decision of
   2026-12-07), with these questions: the consumer-dispute (RAL) information and the electronic
   complaints book for an app that charges nothing, and the outbox copy (§9 holds both answers as
   settled without a lawyer); §6 Q4's carve-out for the venues the public page names, read earlier, in
   M3's legal reads, since the public page names venues before its first share (`docs/ROADMAP.md`);
   the paid terms of item 4. `docs/BENCHMARK.md` §4's open StBerG § 2(2) question on the German holding-period line
   waits while German is set aside (ADR-0061).

## 8. Other regimes checked

- **NIS2**: does not apply (size cap; no size-independent category).
- **Cyber Resilience Act**: does not apply to the web app delivered through the browser; very
  probably applies to the store-wrapped app from 11 December 2027 (essential requirements,
  vulnerability handling, SBOM, conformity self-assessment, CE marking, reporting duties from
  11 September 2026). Plan the store release, frozen by ADR-0060, with it in mind; `security.txt` and the disclosure
  policy already cover two of its requirements.
- **EU consumer law for the paid tier**: Consumer Rights Directive (pre-contract information,
  withdrawal), Digital Content Directive (conformity, updates, modification rules), DSA points of contact.
- **Impressum**: DDG § 5 does not formally bind a Portugal-established provider (country of origin),
  but DL 7/2004 art. 10 requires the same items; publish one identification block that satisfies both.
- **Data residency facts for the privacy notice**: Supabase's contracting entity is in Singapore
  (SCCs; metadata and support outside the region); Vercel's primary processing is in the US with
  functions pinned to Frankfurt and a global CDN; Sentry's EU region keeps events in Frankfurt and
  account metadata in the US; the mail provider per ADR-0026.

## 9. Open questions for the owner

Settled on 2026-10-17, on the owner's delegation:

- The name: Proof of Calm (§1, ADR-0040). It stays settled beside the open items of the read of
  2026-12-15 (the last block of this section): their marks are possible conflicts, not decided, and
  the filing or a rename is the owner's to choose.
- The country of establishment: Portugal, where the owner is based, as this document assumed
  throughout; the legal form is chosen before charging (§7).
- "Data stays in the EU": not a promise; the privacy notice says where each kind of data is
  (ADR-0044).

Settled on 2026-11-08, by the owner:

- Repository visibility: public, from fresh history, with the earlier history kept private
  (ADR-0051).

Settled on 2026-11-23, on the owner's delegation of 2026-11-18 (not the owner's own review or
signature; a lawyer has not read these answers):

- The consumer-dispute (RAL) information and the electronic complaints book stay for before charging
  (§5, §7). Lei 144/2015 art. 3 g) defines a service contract by a price the consumer pays or
  undertakes to pay; art. 18, which sets the duty to name the RAL entities a provider is bound to,
  does not itself mention payment. Directive (EU)
  2025/2647 says the ADR Directive applies today only to contracts for which the consumer pays or
  undertakes to pay a price. DL 156/2005 art. 2(2) is wider: it binds every supplier and service
  provider, those working through digital means included, and the articles read hold no condition
  that the service be paid. Its art. 9-A gives a warning with 90 consecutive days to comply before
  any proceeding is opened. If such a warning comes, or once anything is charged, both are
  published. The articles and their sources, read 2026-11-19:
  `docs/research/legal-pages-questions.md`.
- The outbox copy: the app stops writing it until the sync exists, the store is emptied in the same
  release, and the Cookie-free statement then drops its sentence; a session builds it (#415). A copy
  kept for a function the app does not offer does not meet the "explicitly requested" test of the
  Article 29 Working Party's Opinion 04/2012, and Lei 41/2004 art. 14 fines a breach.
- No lawyer is hired (ADR-0062, the owner's decision of 2026-12-07). These questions get a legal read
  on primary sources, part of §7's list before charging: the two above; §6 Q4's carve-out for the
  venues the public page names, read in M3, before the page is shared; `docs/BENCHMARK.md` §4's open StBerG § 2(2) question on the German
  holding-period line, which waits while German is set aside (ADR-0061).
- Support mail is deleted in one clean-up each January: the owner deletes a person's messages in
  January of the third year after the year of their last message, so they are kept 24 to 37 months
  after it (the owner's decision of 2026-12-10; `legal.privacy.mail.p1` says the same).

Settled on 2026-11-24 in the unattended M2 run (#415), on this section's own rule for the outbox
copy above, after counsel's question on #443 (not the owner's own review; a lawyer has not read it):

- The device identifier: until the sync exists, every row carries one fixed id, the same in every
  browser; each open deletes the random id that older builds kept (`meta` `deviceId`) and stamps
  their rows with the fixed one, and the Cookie-free statement drops its two sentences on it (#415,
  ADR-0019 Readings of 2026-11-24). The random id ordered writes only across devices, which only
  sync offers (an M5 candidate): every row of one browser carried the same id, so it never decided an order
  there. Kept for a function the app does not offer, it fails the same "explicitly requested" test
  as the outbox copy. Sync, if M5 builds it, makes the device's id when it registers the device at sign-in
  (ADR-0021) and stamps the rows it marks pending.
- The cleanup at open is best effort: emptying the outbox, deleting the random id and restamping
  the rows never blocks the open. If it fails, as on a nearly full disk, the app opens anyway and
  the person keeps their plan and its export. The next open tries again. Until an open succeeds,
  Delete everything runs or the site's data is cleared, the outbox copies and the random id an
  older build left (in `meta` and on the rows not yet restamped) stay on the device. This build
  never sends them, and never reads the outbox copies or the id in `meta` (ADR-0019 Readings of
  2026-11-24).

Settled on 2026-12-11, by the owner (#858):

- The identity on the legal pages: a private person until the app can take its first payment. No
  início de atividade is declared until then: the Código do IRS asks for it "Antes de iniciar alguma
  atividade suscetível de produzir rendimentos da categoria B" (art. 112.º n.º 1, the Portal das
  Finanças' consolidated code, which shows no consolidation date,
  https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs112.aspx,
  read 2026-12-11). That the free page before any payment is not yet such an activity is the owner's
  reading, which the article's words do not settle. So the VAT number, the register and the manager stay empty (§5's Contact row).
  The domiciliation address and a business mailbox at the domain come later, set up by the owner
  before the first share, which since 2026-12-14 is M4's launch (ADR-0064; `docs/RELEASE.md`'s launch
  list); the identity fields wait for them and stay visible `[Owner: …]` placeholders until then.

Chosen on 2026-12-14, by the owner (ADR-0064 decision 5):

- The identity before M4's launch. Until then the identity, the address and the e-mail of §5's
  Contact row stay unpublished on a site that is live but shared with nobody, against the
  cautious default of publishing them while the site is online. Whether the law asks for them
  while the site is online but shared with nobody is not established. The default applies again at
  the launch, when the fields are filled; no read is planned before then (ADR-0064 decision 5).

Open since 2026-12-07 and read on 2026-12-07 under ADR-0062 in
`docs/research/legal-reads-2026-12.md`, whose quote ids the findings name: the first item is settled
for the venue names every reader sees alike; what stays open keeps the default the product follows
until a later read settles it:

- §6 Q4's carve-out widened for the public record page: its file reader, the Bitpanda door, the
  other-assets door and the "my exchange is" list. For it: §3 item 4's reading of ESMA Q&A 2882, "a
  bare reference equally accessible to all is not a recommendation", and
  `docs/research/direction-review-2026-12.md` §3.3, "A labelled list of providers identical for
  everyone on a public page is probably outside the advice definition". Against it: `docs/BENCHMARK.md`
  §2's reading of the same Q&A, "recommending a crypto-asset service or a CASP can be advice without
  naming a transaction", and the direction review §3.3, "a link chosen from a person's own data is the
  variant the ESMA text points at", which the other-assets door, shown only for a Trade Republic file,
  comes nearest to. Read on 2026-12-07: settled for what every reader sees alike, the venues named
  beside "Read a file", the Bitpanda door and the list, since a reference "equally accessible to all
  potential investors" and "without further indications" is no recommendation in ESMA's reading
  (R5.q3, R5.q4), which is non-binding (R5.q13). The venue named back from a person's own file, in
  the file reader's list of rows left out and in the read's own lines, rests on C2, the own-data
  decision of 2026-11-13, not on R5.q3. Open for the other-assets door: for naming the venue, the
  door names the file the person's own data came from and none of ESMA's signs of promotion is
  present (R5.q10); against, a door shown only for a Trade Republic file is not equally accessible
  to all (R5.q3), and ESMA asks whether a recommendation rests on the person's circumstances
  (R5.q1). Open too: what "further indications" covers, which no text read lists (R5.q2, R5.q3),
  and, for a venue named back from the person's file in the file reader's lines or on a record
  line, what "recommendation" covers (C2, R5.q1). Default: as §6 Q4 writes it, the four places and
  no other, the other-assets door naming no venue, nothing beside a venue's name (no link to the
  venue, logo, status word, comparison, reason to use it or promotional deal), the list not built
  until its rule is recorded (the last item below).
- The door line in place of the past-performance sentence under the page's chart and of the export
  line beside Keep, and, beside the dates, in place of the date line's "general information, not
  advice" and the under-review line's, and of the "not tax advice" of the app's line "Computed from your dates, not tax advice"
  (§4, The public record page); the M3 legal reads settle them together. For it: `docs/BENCHMARK.md` §2, "nothing in MiCA,
  BaFin's test or CMVM practice requires a risk warning from a non-CASP; the warnings are a liability
  and positioning choice", and the direction review §3.3, "no in-app risk warning, acknowledgement,
  'not advice' line or past-performance line is required of a product that executes nothing, holds
  nothing and recommends no provider". Against it: the direction review §5, "One legal line was
  preferred to the long text 117 to 77, the long text winning with nervous and professional readers",
  and its §7, which lists "A lawyer's answer on any legal point above" as not established. Read on
  2026-12-07 (R8, joined with R2, R3 and R1): MiCA art. 6(5), 7(1) and 66(3) and Delegated
  Regulation 2017/565 art. 44(4)(d) bind offerors, crypto-asset service providers and investment
  firms (R8.q1 to R8.q8, R8.q10), and Proof of Calm is not an investment firm on the Union
  definition (R8.q11 to R8.q15, inference). Open: whether the chart without the sentence, or Keep
  without the export line, omits "material information that the average consumer needs" (R2.q8),
  and whether the dates are legal consultation (R3.q9, an item below). Default: §4 writes the page,
  the data line under the chart with no past-performance sentence, no export line, Keep presenting
  the file as the person's backup and offering it at the moments the record changes (R1.q9), the
  door line once under the headline, before the first date (R3's item below). While R2.q8 is open
  the page is not shared unless (a) the chart's data line carries the past-performance sentence of
  §4's row for the first view of historic data as its second sentence, in the same element and with
  no link of its own (the door line keeps the Risk link), and (b) a page form of §4's export row
  stands beside Keep, without the row's "not advice", which the door line says: "Proof of Calm
  writes this file from your own entries; check its figures before any tax or financial use.";
  neither line is a repeat under §6 Q7 or Q9 while this condition holds. A later read under
  ADR-0062 that settles R2.q8 lifts it. R3.q9 keeps R3's own default (the item below), which does
  not hold the share.
- The rule that picks the "my exchange is" list's members (§6 Q4). The members follow a stated rule
  that does not depend on Proof of Calm's preference; the candidates are the providers in ESMA's
  public register of crypto-asset service providers (the register §3 item 4 links) and the venues
  whose files the page reads (Kraken and Trade Republic). For a fixed list: the direction review
  §3.3, "A labelled list of providers identical for everyone on a public page is probably outside
  the advice definition". Against a list chosen by preference: `docs/BENCHMARK.md` §2's reading of
  ESMA Q&A 2882, "recommending a crypto-asset service or a CASP can be advice without naming a
  transaction". Read on 2026-12-07 (C1): ESMA's register is public, kept by ESMA, names each
  provider's host Member States and holds the venues whose files the page reads and Bitpanda (C1.q1,
  C1.q2, C1.q7 to C1.q11). No text read gives the rule; the rule is a product decision bounded by
  R5.q3.
  Default: the list is not built until its rule is recorded; then each member is in ESMA's register
  on a stated day's file with no withdrawal date (C1.q12), and the list carries that day.

Read on 2026-12-07 under ADR-0062 (`docs/research/legal-reads-2026-12.md`), each open until a later
read settles it, with both sides and the default the product follows until then:

- Lost data under Directive (EU) 2024/2853 (R1). Is the free page supplied in the course of a
  commercial activity, and is a fault that loses the record a defect? For: free supply is in scope
  where it "has an economic or business character" (R1.q3), and the damage list names "destruction
  or corruption of data" (R1.q8). Against: the directive leaves out free and open-source software
  "developed or supplied outside the course of a commercial activity" (R1.q4), and a defect is a
  lack of "the safety that a person is entitled to expect" (R1.q10). Default: the page and the app
  are treated as in scope from 9 December 2026; the Terms do not limit or exclude liability for a
  lost record (R1.q12, R1.q19, §5's Terms row); the page presents the file as the person's backup
  and offers it at the moments the record changes, so the person can keep a current backup (R1.q9).
- Where the price offer says "not built yet" (R2). For the offer itself: the click is a
  transactional decision (R2.q15), point 5 turns on what the invitation discloses (R2.q10, R2.q22),
  and the practice is judged on its "overall presentation" (R2.q6). For the page after the click:
  information is material only "if not already apparent from the context" (R2.q9, R2.q23). The next
  text to read: Directive 2005/29/EC Art. 7(2), not read. Default: §4's price offer, the words beside
  the price and again on the page behind it.
- The holding-date lines for Portugal (R3). Is a computed holding-status date, with the line that
  names its rule, "consulta jurídica" (R3.q9)? For information: the definition speaks of
  "aconselhamento jurídico" (R3.q9), and the acts are proper to lawyers and solicitors only "no
  interesse de terceiros e no âmbito de atividade profissional" (R3.q7), both conditions together.
  The act does not define "professional activity", so whether a free page that the owner may later
  charge for is one stays open (inference: no definition in its arts. 1 to 17). Against: the same
  definition's "interpretação e aplicação de normas jurídicas" (R3.q9), and the carve-out for "informações genéricas" names only public bodies
  (R3.q10). Default: the lines stand as §4 words them with the door line once, under the headline,
  on the same page as the dates and before the first of them (§4; no repeat, §6 Q7); the page
  applies the rule only to dates the person entered, never answers a question the person writes
  about their situation nor words a line as what the person owes, may claim or should do, and
  nothing on the page or its doors promotes legal or tax consultation (R3.q13).
- The opt-in ping (R4). It falls under Art. 5(3) and Lei 41/2004 art. 5.º even when it identifies
  no one. It needs prior consent with the GDPR's qualities (R4.q1, R4.q4, R4.q18 to R4.q22). Open:
  must a consent be demonstrable, and how (R4.q20)? For no record: R4.q20 and R4.q19 speak of
  personal data. Against: Art. 5(3)'s consent is the GDPR's (R4.q3, R4.q18). Default for the
  measurement record and M4: the ping off and the switch not pre-set (R4.q22); a note beside it says
  what is sent, how often, to whom and why, and that switching it off at any time stops it (R4.q1,
  R4.q21); switching it off is one action at the same place and removes the stored choice; nothing
  derived from the record leaves the device before consent (R4.q7); the measurement record says how
  a consent is shown without identifying the person.
- The tax-figures door's label (R6). Does "the year's figures for my tax return" lead a reader to
  expect a computed tax result (R6.q6)? For the label: it names figures only (R6.q1, R6.q8).
  Against: it ties them to a tax return (R6.q1), and a cost under a lot rule is a tax result
  (R6.q7). Default: §6 Q14's door sentence; the page holds only that it is not built yet and that
  visits to it are counted (R6.q4).
- VAT in the price offer (R7). Is a not-built offer an invitation to purchase or advertising that
  must show "the price inclusive of taxes" (R7.q1, R7.q8)? Against: an offer that says the app
  cannot be bought may not enable a decision to purchase (R2.q13). §7 item 1 decides the VAT in the
  total; under the exemption it holds none (R7.q14, R7.q15). Default: §4's price offer.

Read on 2026-12-08 under ADR-0062 (`docs/research/legal-measurement-2026-12.md`), each open until a
later read settles it, with both sides and the default the product follows until then:

- The counts made at the server (L1). Is counting a plain request by its own path a gaining of
  access under Art. 5(3) and Lei 41/2004 art. 5.º? If it is, it needs prior consent, since counting
  is neither the transmission nor the service asked for (R4.q12, R4.q13; inference). For outside
  Art. 5(3): in the EDPB's Guidelines 2/2023, access "[u]sually" entails the entity proactively
  sending specific instructions to the device (L1.q6), and the count sends none
  (inference). For within Art. 5(3): it covers any information, whoever started the communication
  (L1.q4, L1.q5) or instructed the sending (L1.q14), and relying on a request's headers or like
  mechanisms "to collect information", "the tracking of resource identifiers" among the EDPB's
  examples, "can lead to" it (L1.q8). Also open, settled by no text read: whether reading a path
  that carries the coin, to pick one name, is that tracking (L1.q8). The next text to read: the
  CNPD's guidance on audience measurement. Default: the count reads the method, the path and the
  UTC day, nothing else (no address, header, cookie or query string); nothing is added to the
  device or the request for it, and the answer is the same counted or not; the page's price-file
  fetch is told apart by a path only the page uses; on it the coin selects nothing and is never
  stored, the fetch counted under one fixed name; the measurement design's choice to send only a
  page load's first price file through that path goes beyond this default, since the path then
  also says "first of this page load" (inference, against L1.q10); the owner weighs that choice
  before the first share, with L1 open, and the PR that builds it asks the owner yes or no; on a
  no, the page fetches every price file through that path, and the count reads files, not records,
  so the records it reports err high by the coins per record and the Keep share errs low; the owner
  answered no on 2026-12-10 (#772), so every closes file the page fetches goes through `/data/p/`
  and `prices` counts files, not records; the door
  pages say that visits to them are counted, the offer page behind the price page says that visits to the price
  page are counted, and the Privacy text names every count, the
  keep page's too;
  while L1 is open, this default governs §5's Cookie-free statement row: the statement says what
  the count reads, never that the law exempts it, and the PR that builds the counts rewrites the
  row; the first share goes out with L1 open and the CNPD's guidance unread: the owner weighed that
  on 2026-12-11 (#858) and shares with the count on, a weighing made for M3's page that the session
  preparing M4's launch puts before the owner again if M4 changes what is counted (ADR-0064,
  `docs/RELEASE.md`'s launch list); the count stops if a later read puts it within Art. 5(3).
- The internet address at the host (L2). Is the address the host receives with each request, the
  counted ones and the ping included, personal data in the owner's hands when the owner registers
  none? For not: identifying a person needs means that the owner lacks (L2.q4, L2.q5), judged from
  the controller's view at collection, as the Court holds for the information duty of Art. 15(1)(d)
  of Regulation 2018/1725 (L2.q7; for the GDPR, inference). For personal data: an online identifier
  (L2.q2) whose identifiability counts another person's means (L2.q3), and data the controller puts
  at the disposal of one who can identify are personal for it indirectly (L2.q6); whether the owner
  puts the address at the host's disposal is open. Default: the address is treated as personal data
  the host processes for the owner (L2.q8) under the legitimate interest in serving and securing the
  site (L2.q10); the count and the owner's code never read or keep it (L2.q11). Before the first
  share, M4's launch since 2026-12-14, the owner upgrades to Pro (the owner's choice of 2026-12-11,
  timed by ADR-0064 decision 4). Until then the site runs on Hobby, shared with nobody and unindexed.
  The legal pages stay written for Pro: their sentences on the host's DPA and the standard
  contractual clauses are not true on Hobby, and they stand only while the site is unshared,
  unindexed and carries the visible `[Owner: …]` placeholders. Until Pro is on, no processor
  contract with the host exists, a gap the owner accepted on 2026-12-14 (ADR-0064 decision 5).
  From the upgrade, Pro's DPA, which applies "for
  Customers who are on Enterprise and Pro plans", is the processor contract with the host
  (L2.q9; ADR-0061, Readings recorded on 2026-12-11, holds the quote and its URL). The Privacy text
  names the host, the address, the purpose, the interest, the retention (L2.q14, L2.q15), the
  locations and that the counts keep no address, and, only once the owner has confirmed that the
  host's logs the owner can open show no address, that the owner cannot link a request to a person
  (L2.q13). On the read of 2026-12-11 that condition is not met: Vercel's runtime-logs page says its
  "Logs from your browser" filter "works by matching your IP address and User Agent against incoming
  requests" (https://vercel.com/docs/logs/runtime, read 2026-12-11). The Privacy text replaces
  "collects nothing" with "The counts and Proof of Calm's own code keep no internet address. The host
  receives your internet address with each request, to answer it and to secure the site." Its
  retention sentence for the host takes Pro's runtime-log period (§5's retention line), the pages and
  price files served from a Vercel location near the visitor, the API function in Frankfurt and the
  counting middleware on Vercel's network, not only in Frankfurt, and leaves the rest to Vercel's own
  privacy notice,
  since the runtime-log figure is not the host's whole retention (`docs/research/legal-pages-questions.md`,
  Retention). The locations' sources, each read on 2026-12-11: static files are "served from the
  region that is closest to them" and "Vercel deploys Routing Middleware to all regions by default,
  regardless of your region settings" (https://vercel.com/docs/functions/configuring-functions/region);
  the CDN "caches content near your visitors" (https://vercel.com/docs/cdn); the function's region is
  `fra1` in `apps/web/vercel.json`, which Vercel lists as "fra1 · eu-central-1 · Frankfurt, Germany"
  (https://vercel.com/docs/regions). Since 2026-12-10 (#772) the Privacy lead carries the two
  sentences, the first with the subject "Proof of Calm's own code, which runs the counts, the app, and
  these pages" (brand's review, #787), never "this site", which a reader can take to include the host
  whose retention the owner had not read then (counsel's review, #772); since 2026-12-14 (#861, on
  #858's facts of 2026-12-11) the host's retention and locations are written from these facts in `legal.privacy.hosting.p1`, in
  English and pt-PT, in two sentences: the runtime logs, which record some of the requests, kept for
  up to 1 day, and the pages and price files served from a location near the visitor, the count
  running on that network and not only in Frankfurt. "Up to 1 day" holds on Hobby (1 hour) and on
  Pro without the Observability Plus add-on (1 day; with it, 30 days, which would change the
  sentence), so it stays true for as long as the site runs on either plan without that add-on
  (`docs/OWNER-SETUP.md`); "near", not "nearest", since the CDN page says "near your visitors"
  and a request to the API function runs in its region.

Read on 2026-12-15 under ADR-0062, for M4's name read (`docs/ROADMAP.md`, M4's Done when 1), in
`docs/research/trademark-registers-2026-12.md` (quote ids N3 and N4) and
`docs/research/trademark-oppositions-2026-12.md` (N1 and N2). No register states confusion, and
neither file decides it. So every mark below is a possible conflict, not decided: it is not §1 item
1's "identical or confusingly similar" finding, and not the conflict that supersedes ADR-0040. The
name stays settled (the first block of this section); the defaults below change the identity work
and the filing. Each item stays open until a later read settles it:

- The owner's question: file the EU word mark "Proof of Calm" in classes 9, 41 and 42 (§1 item 2,
  EUR 1,050 in official fees) under the owner's identity, or decide a rename.
  - If the owner files, in this order: §5's non-home address, since the register publishes the
    applicant's name and address (`docs/research/trademark-filing.md`, The application and the
    register; ADR-0064 decision 6 leaves that address to the launch's list); the two hand reads of
    the next item, done or waived; the filing, which pays the EUR 1,050; then the identity's
    wordmark work.
  - If the owner renames: a new ADR supersedes ADR-0040. The new name is read the same way before
    anything uses it, and the wordmark work waits for it.
  - Recommendation: file in the three classes once the hand reads are done or waived and the
    non-home address is in place. No record of the name was found in INPI's index (N3.q1, N3.q2);
    the marks found stay possible conflicts an opposition could raise (N2.q3). If a later read finds
    an identical or confusingly similar earlier mark (§1 item 1), the recommendation becomes a
    rename.
  - Default until the owner answers: nothing is filed or paid; the name stays through the prototype
    and its walks; the identity's wordmark work waits for the answer; nothing is indexed or shared
    under the name (ADR-0064 decision 1); ADR-0040 is superseded only on the owner's rename. No
    word, image or claim of meditation, mindfulness, breathing, sleep or wellness stands beside the
    name, in the wordmark, the app, the site or a store listing. The test makes the oppositions
    file's cautious default concrete (calm not leaned on as meditation or wellness).
  - For filing: INPI Portugal's index has no record of "proof of calm" or "proofofcalm" (N3.q1,
    N3.q2) and none holding "of calm" in 9, 41 or 42 (N3.q3, N3.q36). Its rows are national marks,
    EU trade marks and international registrations (the registers file's method note); its Reading 1
    takes the international rows as those designating Portugal. The same Reading adds that INPI's
    index of EUTMs is not EUIPO's register, and that the two hold the same marks is an inference,
    not read.
    THE ART OF CALM, class 41, reads "Registered. The registration date is used to determine when
    post-registration maintenance documents are due." (N1.q6) after Calm.com only asked for time to
    oppose; CALLM, class 42, registered the same way (data, the oppositions file's table, row 15).
    None of Calm.com's 14 oppositions at the US Board reached a decision on the merits (an inference
    from the history entries, N1's Reading).
  - Against: Calm.com opposed SCHOOL OF CALM, for "Meditation training; Education services, namely,
    providing on-line courses in the field of meditation" (N1.q4), ending, after a "NOTICE OF
    DEFAULT" (N1.q2), "BD DECISION: OPP SUSTAINED" (N1.q3). Calm.com's CALM HEALTH, in classes 9,
    41, 42 and 44 (N3.q16), holds a "Statement of grant of protection made under Rule 18ter(1), EM :
    15.06.2023, 2023/22 Gaz" for the EU (N3.q17). An EU opposition asks whether "there exists a
    likelihood of confusion on the part of the public" (N2.q3), "appreciated globally" (N2.q12).
  - Not carried: the direction review's count of 53 proceedings and its sentence on an attorney
    (§3.8). The count read is "Number of results: 55" (N1.q1), of which 14 oppositions, 8 sustained,
    4 dismissed after the applicant withdrew, 1 dismissed with prejudice (N1.q15) and 1 pending
    (N1.q12; data copied by script, N1's Reading); and ADR-0062 hires no attorney.
- The hand reads before the filing, one gate. EUIPO's registers did not answer or refused every
  request of 2026-12-15, as each file's Not read list records. In the oppositions file: eSearch plus
  reset the connection, and TMview's detail API answered HTTP 403. In the registers file: eSearch
  plus gave no answer in 30 s; TMview's API answered the rendered search "Request Rejected"; EUIPO's
  portal redirected (HTTP 301) to a page that answered HTTP 403. So no EUTM's owner or status is
  established, and neither are Calm.com's EU oppositions. Madrid Monitor is read by hand
  only, for both files' records: its terms count "(ii) automated queries." as unfair use (N3.q24),
  which arguably covers scripted GETs of record pages (the registers file's reading), and a read
  keeps one saved copy per record. Default: the filing waits for two reads by hand. ADR-0062 ends
  ADR-0060 item 11's freeze of the filing with the name read; by default that freeze continues until
  both reads are done or waived. (a) EUIPO eSearch plus, for the EUTMs the files could not read,
  each with its owner, status and registration date: Calm.com's 013876941 and 013876974, Axiell's
  009674706, 018267986, 000768481, PROOF 019370556 and Proof of Asset 019295648; and for Calm.com's
  EU oppositions. The owner may waive it and file knowing it was not read (the oppositions file's
  default). (b) Madrid Monitor, for international registrations designating the EU filed since
  2026-11-09, PROOF OF ACT (IR 1927303, whose page was an error page, N3.q23) and Madrid records
  beyond the four read. The registers file names no waiver for it: a waiver departs from its
  default, so the owner weighs it at the filing and records it here; without one, the filing waits
  for the read.
- Confusion between Proof of Calm and any mark found: not established. An opposition under Art.
  8(1)(b) needs identical or similar signs, identical or similar goods or services and, from both, a
  likelihood of confusion (N2.q3), appreciated globally (N2.q12). Under Art. 8(5), for a registered
  earlier mark and whatever the goods, four cumulative conditions as N2's Reading counts them
  (N2.q4), among them the earlier mark's reputation: "These conditions are cumulative and failure to
  satisfy any one of them is sufficient to render that provision inapplicable" (N2.q13). Both sides:
  the owner's question above. Default: every mark the read found in classes 9, 41 or 42 is a
  possible conflict, a list that is not closed (among them the PROOF OF rows, N3.q30 and N3.q31,
  PROOF 019370556, N3.q8, and Proof of Asset 019295648, N3.q9); the filing and the identity work
  assume the name clear of none of them; nothing beside the name leans on calm as meditation or
  wellness (the test in the owner's question's default). Sorting the CALM rows by kind,
  wellness-type or not, is the registers file's reading of the signs, not a register fact.
- The CALM EUTMs the 2026-11-09 search gave to Calm.com (013876941 and 013876974, classes 9, 16, 35
  and 41, filed 25-03-2015 on INPI's index, N3.q4) and to Axiell (009674706, classes 9, 35, 38, 41,
  42 and 45, N3.q5): live, and with which owners? For: still indexed with those classes. Against: no
  status, owner or registration date was read; the owners are that search's, and its "figurative"
  for Calm.com's two is unchecked. Default: treat them as live earlier marks.
- EUTMs 768481 (CALM, class 9, filed 12-03-1998, N3.q25) and 18267986 (CALM, classes 9 and 42, filed
  06-07-2020, N3.q6): live earlier marks? For: EUTM rows in INPI's index. Against: nothing read
  gives their status or owner, and INPI's detail failed for both. Default: treat each as a live word
  mark CALM in its classes; "word" is an inference from the rows' `tipo_sinal` "V" (N3.q25, N3.q28),
  not a register fact.
- Rasa's CALM, IR 1817193, class 9, large language model software (N3.q12, N3.q37): on what ground
  was it refused for the EU, and with what outcome? For a live mark: "Limitation, CA, EM, GB :
  05.03.2026, 2026/8 Gaz" (N3.q14), with "Date of recording in the International Register
  01.10.2025" (N3.q39). Against: "Total provisional refusal of protection, EM : 08.05.2025, 2025/17
  Gaz" (N3.q13), and no later EU entry (the registers file, listed by script). The ground, whether
  an opposition caused it, and the outcome are not established; the 2026-11-09 search's "opposition
  pending" rests on no quote and is not carried. Default: treat it as a possible earlier CALM in
  class 9.
- The international registrations granted for the EU: CALM HEALTH (N3.q16, N3.q17, N3.q40); PROOF of
  PROOF Holdings, IR 1665984, classes 41 and 42, for services "in the field of art" (N3.q18 to
  N3.q20, N3.q42); and Likezero's COUNTERPARTY AGREEMENT LANGUAGE MODEL (CALM), IR 1865300, seven
  classes (N3.q21), with an EU statement of the goods and services granted, gazette 29.01.2026
  (N3.q22, N3.q43; the 2026-11-09 search's four classes are not carried). From which day each is
  protected in the EU is not in the records (an inference). Default: treat each as a live earlier
  mark in its classes.
- Proof of use as a defence. Against an earlier EU mark registered five years or more at the
  application's filing or priority date, the applicant may ask the opponent to prove that it "has
  been put to genuine use in the Union" for the goods it cites, "or that there are proper reasons
  for non-use"; "In the absence of proof to this effect, the opposition shall be rejected." (N2.q6).
  For an international registration designating the Union, those five years count from the EUIPO's
  publication under Art. 190(2) (N2.q16, N2.q17). For the defence: Calm.com's EUTMs were filed in
  2015 (N3.q4), so they may have been registered five years or more (an inference). Against: their
  registration dates, on which Art. 47(2) depends, were not read. And N2's Reading infers, only if
  the EUIPO's publication came no earlier than the receipt of 26.05.2023, that proof of use could not
  be asked of CALM HEALTH in an opposition to an application filed or with priority before 2028.
  Default: the filing assumes no proof-of-use defence against any mark found.
- National marks. INPI's national rows hold no "proof of calm" (N3.q1) and, by script with no quote,
  no CALM row in 9, 41 or 42 (N4.q1's note); they hold PROOF OF ATTENDANCE PROTOCOL, granted in
  class 42 (N4.q3, N4.q4), and O TEU LUGAR DE CALMA, an application in 9, 16 and 41 (N4.q5, N4.q6).
  The 2026-11-09 search's national marks in 9, 41 or 42 were not read again: Calma Financiera (ES;
  9, 41), CALM of Pivot Panda SAS (FR; 36, 41, 43, 45), CALMA CAPITAL (DE; 35, 36, 41, 45),
  Calmsurance (DE; 35, 36, 41) and PROOF Holdings' German PROOF (9, 35, 41, 42, 45). They are
  carried as read on 2026-11-09, with no quote, not established. No national office but INPI was
  read, and §1 item 1 asks for those of the launch countries. Default: treat these national marks as
  possible conflicts, as above. Class 36, which §1 item 1 also names, is out of the read's scope (the
  registers file's opening), and its class searches ran in 9, 41 and 42 only (S10 to S12). So a mark
  in class 36 alone is not among its findings (an inference); PROOF 019370556, in 9 and 36, was
  found through class 9 (N3.q8).

Open on 2026-12-15, for the owner to answer (not the owner's own review; a lawyer has not read
it):

- Germany's holding dates on the public pages (§ 2(2) StBerG, open above). M4's app shows no date
  for Germany while the question is open (`docs/ROADMAP.md`, M4), and the record page does not offer
  Germany. The holding-date tool at `/en/holding-date` still computes one. `docs/BENCHMARK.md` §4
  holds the question's default for the app's German line and its copy; this item covers the public
  tool only. Until a read under ADR-0062 settles § 2(2) StBerG, the cautious default is that the tool
  shows Germany's rule text, conditions, Sources and the date the rule was last reviewed, and
  computes no holding date, as its country card does (`docs/JURISDICTIONS.md` §1). The tool keeps
  computing Germany's dates until the owner decides; unless the owner chooses to keep them, the
  default applies before M4's first share.
