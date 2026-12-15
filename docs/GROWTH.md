# Growth: the three-year plan

How people find Proof of Calm, why they choose it and stay, what ships when, and what its marketing
may never say, from October 2026 to October 2029. Written 2026-10-17 from the planning documents, the
research and the sources at the end, and accepted by the owner the same day. The decisions are
recorded in ADR-0039 (automation limits), ADR-0040 (the name) and ADR-0041 (the position and launch
plan); the ones still open are listed in §9.

ADR-0060 (2026-12-07) supersedes this plan's position (§2.1 to §2.4), its release order (§3), its
targets and its Plus tier (§6). Those sections are history. The re-plan of the same day replaced
them: the release order and the targets (gate 1's counts) are in `docs/ROADMAP.md` from M3 on,
the position is ADR-0060's, and the paid offer is chosen from the price page's counts in M5
(ADR-0061). The channels (§4) and the rules for marketing (§2.8 and §5) stand, except that the
languages are Portuguese and English and German is set aside.

## 0. The plan on one page

1. **Position.** A DCA planner, the category people search for, with a calm character carried by the
   name and the tone, and one difference nobody else offers: every purchase kept with its date and
   price across exchanges and wallets, and the day each one passes the holding period (§2).
2. **First people.** Monthly buyers in Portugal and Germany who move coins to their own wallet or use
   more than one exchange. English for everyone else outside the UK (§2.4).
3. **No forecast.** The plan does not depend on a bull run. It runs on dates that are certain: tax
   seasons, Germany's draft law, DAC8 reporting, the 2028 halving (§1).
4. **Release order.** Build at the speed AI allows, launch quietly, go loud later: the web app and the
   site in late November 2026, the store apps in January 2027, the loud launch in February or March
   2027 once the first users' second and third months are in, Plus in the second quarter of 2027
   (§3).
5. **Channels.** Search and AI answers first; communities and the mailing list second; the stores
   once the apps exist; press and launch moments around dates; video only as a measured test (§4).
6. **Mailing list: yes.** Opt-in, for the launch and country-rule changes. Never market news (§4.5).
7. **Web and mobile: both, web first** (§3.2).
8. **Never**: orders or exchange keys (ADR-0039), paid ads before the numbers justify them, affiliate
   deals, paid influencers, a performance number in marketing, urgency, a token (§5).
9. **Targets with decision rules**, so the plan changes when the numbers say so (§6).

Success by October 2029: about 10,000 people keep a plan in the app, 300 to 500 pay for Plus, the
project covers its costs, and in six countries it is the page people find when they ask when a
purchase can be sold tax-free or how to keep a record across exchanges.

## 1. The market, the cycle and the calendar

### 1.1 What is known

Bitcoin's highest price so far in this cycle was $126,272 on 2025-10-06; the lowest since was $57,735
on 2026-07-01; it closed at $81,501 on 2026-10-16 (`docs/EDUCATION.md` §9, facts
`c` and `p`). The next halving is due around 2028-04-12 (fact `j`). In the 4 earlier cycles the
high came 12 to 18 months after a halving (fact `h`). 4 data points are not a law, and whether a
bull run is starting is not known. The plan is built so that it does not matter:

| If the market | Attention | What the plan does |
|---|---|---|
| rises | Searches and sign-ups rise; hype apps get louder; ads get dearer | Ready to be found; the same message; no chasing the noise |
| falls | Attention drops; the calm message matters most | "When the market drops" and the Red day page are what people search for; retention comes first |
| moves sideways | Steady | Build, write and ship on schedule |

The users a calm app keeps are made in the falls, not the rallies. Price rises bring new users "in
particular among more risk-seeking segments", and most retail app users lost money on their bitcoin
between 2015 and 2022 (BIS, `docs/research/market-data-competitors.md` §6.1). A 7-day fall of
10 % or more happened on 5.7 % of days in the last 5 years, about 6 episodes a year
(`docs/EDUCATION.md` §9, fact `q`). Each one is a moment when people look for a way to stay with a
plan.

### 1.2 Dates that are certain

| When | Event | What it means here |
|---|---|---|
| 1 July 2026, passed | MiCA's transitional period ended at the latest; exchanges without a licence had to stop serving EU customers | People who changed exchange keep their whole history only if they kept it themselves |
| Late 2026 to 2027 | Germany's draft law on crypto taxation through cabinet, Bundestag and Bundesrat (`docs/JURISDICTIONS.md` §7.7) | The largest search moment in the largest market; the German pages must be live before it and change the same day |
| Late November 2026 | The final vote on Portugal's 2027 budget (`docs/JURISDICTIONS.md` §7.6) | The Portuguese card confirmed or changed that week |
| Every 1 April–30 June | Portugal's IRS season (Modelo 3) | The Portuguese pages refreshed by mid-February |
| By 31 July 2027 | Germany's first DAC8 reports: providers report 2026 to the Federal Central Tax Office | People learn that their exchange reports to the tax office; their own record matters |
| By 30 September 2027 | The EU's first DAC8 exchange between countries | The same message, in every country |
| Around April 2028 | The next halving | The most covered crypto event of the cycle; the "Cycles" page refreshed in February |
| Each country's tax season | §4.7 | Its pages refreshed four to six weeks before |

### 1.3 What competitors are likely to do

| Move | Likely? | The answer |
|---|---|---|
| Exchanges show "tax-free from" for the coins they hold | Yes; it is one sprint for them | The record covers coins after they leave, across exchanges and wallets |
| Tax tools add a forward plan (Blockpit, CoinTracking) | Yes | Free core, no keys, use before buying, calm |
| Wallet apps deepen profit and loss (Ledger, Trezor) | Already happening | They see arrivals, not purchases |
| SEO incumbents with affiliate budgets defend "DCA calculator" and "Sparplanrechner" | Already the case | Specific, dated country pages and tools rather than one more generic calculator |

Sources: `docs/research/market-data-competitors.md` §3.4–3.5, and §2.2 below.

## 2. Position and brand

### 2.1 Position

The name carries the calm; the line under it carries the category. People search for what a thing is
("DCA", "Sparplan", "holding period") and choose by what makes it different.

| Layer | What it says | Where it appears |
|---|---|---|
| Name | Calm, and a nod to crypto's "proof of work" and "proof of stake" | everywhere |
| Category | A crypto DCA planner and purchase log | page titles and the first line of every listing and post; a store title carries the descriptor (§4.6), and the description under a title is the message `manifest.description` |
| Difference | Every purchase kept with its date and price after the coins leave the exchange; one record across exchanges and wallets; the day each purchase passes the holding period in Portugal and Germany; a plan with its end decided in advance; custody-free and usable without an account; no news, no feed and no price notifications (one line on Today, once per fall) | the landing page and store subtitles in words; example images follow ADR-0009's Reading of 2026-11-23 and show only the holding date, on the public holding-date page |
| Proof | Dated country rules with sources; a "what this app leaves out" page; a simulator that shows drawdowns first; "free core forever" in writing; no affiliate links; never asks for keys (ADR-0039) | the site, the press page |
| Promise about DCA | It takes the timing decision away. It does not make crypto less risky. | the landing page, store descriptions, Learn "Start here" |

Counsel ruled on 2026-11-15 that the earlier Category line, which named four of the catalogue's
coins in the Cycle plan's order, read as a pick (`docs/LEGAL.md` §3.3 and §6 Q3 and Q12, ADR-0009,
ADR-0029). The line above was decided on 2026-11-23 on the owner's delegation of 2026-11-18, not by
the owner's own rewording. The manifest, link previews, store titles, listings and posts name the
category in these words or in `manifest.description`'s sentence (`apps/web/messages/en.json`, which
owns that line), and no coin. The record pages, `/en/record` and `/pt/record`, carry their own
description instead, `record.page.description`, in their meta and link preview (ADR-0045's Deviation of
2026-12-11); the Category line's rewrite under ADR-0060 waits for M4's copy pass. Each translation of the Category line takes counsel's read with its
language's copy review, and the Portuguese and German lines are the native readers' (§2.5, #414).

### 2.2 What exchanges and wallets show, and what they cannot

Holdings and profit are no longer a reason to use a separate app. Exchanges show both for the coins
they hold. Ledger Wallet shows profit and loss on its portfolio, analytics and asset pages since
8 July 2026, and Trezor Suite shows profit or loss and price per unit on each transaction since
version 26.8.1 (August 2026).

What they cannot do follows from how they are built:

- The exchange stops counting coins once they are withdrawn. For coins bought elsewhere, the wallet
  sees them arrive, not what was paid or when they were bought. In Portugal and Germany the purchase
  date decides the tax (`docs/JURISDICTIONS.md` §7.6, §7.7).
- Neither puts several exchanges and wallets into one record of purchases.
- The research found the country rule per purchase only in 21bitcoin, for Bitcoin bought there, and in
  tax tools such as Blockpit, inside a €47.90 plan (`docs/research/market-data-competitors.md`
  §3.4).
- Neither holds a plan: what was committed, how far along it is, and the sell window decided in
  advance.

The app's difference sits in these four places. If its front door is holdings and profit, it is one
more tracker with a calm name.

### 2.3 Two positions not taken

- **"Just a DCA app."** Exchanges already run free recurring buys, and calculators funded by
  affiliate links own the generic searches (research §3.5, threat 3). It would also draw people who
  expect price notifications and live charts. The calm is the one thing competitors cannot copy without hurting
  how they earn: exchanges earn when people trade, most free tools from affiliate links.
- **"The best strategy to build wealth with less risk."** It is not true: DCA removes the timing
  decision and the asset's risk stays; the app's own computation found 12-month Bitcoin DCA windows
  that ended at 0.45× cost (`docs/EDUCATION.md` §9, fact `o`). "Wealth", "safe", "safer" and "best"
  rankings are banned in marketing (`docs/CONTENT-STYLE.md` §2, `docs/LEGAL.md` §6), nothing in
  marketing may call the app a tool to profit (ADR-0038), and the legal research names this kind of
  line as the main exposure (`docs/research/legal-regime.md` §1.4). It also draws the people who
  should keep their money out, which breaks ADR-0011.

### 2.4 Who it is for first, and who it is not for

For: adults in Portugal and Germany, the two countries that ship in M1, who already buy crypto every
month or have decided to, and who move coins to their own wallet or use more than one exchange. That
is where the exchange's view ends and the purchase date still decides the tax. Everyone else in
English, except the UK (ADR-0029).

- Germany: 37 % of active crypto investors had a savings plan in PwC's 2026 survey, up more than six
  points in a year (research §6.2). If the draft law passes, the message becomes which coins were
  bought before the cut-off, never "buy before 2027".
- Portugal: the owner's home market. The 2027 budget proposal of 2026-10-08 has no crypto measure, so
  the 365-day rule stands for now (`docs/JURISDICTIONS.md` §7.6).

Not for: someone with one exchange who buys automatically and never withdraws, because the exchange's
own view is enough; traders; anyone looking for signals or price notifications; money that cannot be lost. The
landing page says so in one sentence. It loses a few sign-ups and keeps the wrong users away.

### 2.5 The brand

| Element | What it is |
|---|---|
| Promise | A plan you keep, and a record of every purchase wherever the coins are |
| Motto | "Discipline. Consistency. Averaging." Its initials spell DCA. Chosen by the owner on 2026-10-17 over "Don't chase. Accumulate.", whose "Accumulate." is a second-person imperative about buying that `docs/CONTENT-STYLE.md` §2 and `docs/LEGAL.md` §6 ban. It stays in English in every language, because the initials work only in English. It goes on the landing page, in bios and on the press page; at 35 characters it does not fit the 30-character store subtitle (§4.6) |
| Character | Plain, exact and dry: "a careful friend who happens to be an accountant and a developer" (the register, with what it never does: `docs/CONTENT-STYLE.md` §1) |
| Signature page | "What this app leaves out": news, price notifications (one line on Today, once per fall, in their place), sentiment indexes, ads, affiliate links, streaks and badges, trading, exchange keys, a token; one sentence of reason for each |
| Look | The ring is the plan and the accent dot is "now" (`docs/DESIGN.md` §1–2); warm paper, matte charcoal, no gradients or illustration. Marketing images show the mark, a product screen or one sentence, never a price chart |
| Descriptor | "DCA planner" in English; the German and Portuguese descriptors chosen by native speakers against the search terms in §4.1 |
| Form of address | German: `Sie`, capitalised (`docs/CONTENT-STYLE.md` §10 holds the reasons), for the owner to confirm at the end of M2 (§9). Portuguese: formal third-person forms without "você" (decided 2026-11-15, `docs/CONTENT-STYLE.md` §9) |
| About the name | On the About page only: "Proof of work. Proof of stake. Proof of calm." Rule 5 of the content style says no jokes; the owner decides whether the name's own pun is the exception (§9) |

### 2.6 Domain and site structure

- proofofcalm.com is the one address; proofofcalm.app redirects to it permanently. The owner
  registered both at Spaceship (ADR-0040, `docs/OWNER-SETUP.md` §4).
- No proofofcalm.eu (ADR-0044): without an EU data promise it signals nothing; defensive registrations
  (.eu, .pt, .de) are weighed at launch, with the EU trademark (`docs/LEGAL.md` §1).
- Content lives under `/en/`, `/pt/` and `/de/`, later `/es/`, `/fr/` and `/nl/`, with `hreflang`
  between versions and `/en/` as `x-default`. The app's screens live at their own paths, such as
  `/today` (ADR-0033, ADR-0045 §9), and are not indexed.
- No redirect by IP address or browser language; a one-line language suggestion instead, as for
  countries (`docs/JURISDICTIONS.md` §3).
- The passkey Relying Party ID is proofofcalm.com (ADR-0030, item 7). Product mail is sent from
  `mail.` (ADR-0026) and the list from its own subdomain (§4.5).

### 2.7 Brand protection

- The EU trade mark, as the word mark in classes 9, 41 and 42 (`docs/LEGAL.md` §1), or a rename:
  the owner's question since the name read of 2026-12-15 (`docs/LEGAL.md` §9).
- Handles checked on 2026-10-17: free on YouTube (@proofofcalm), TikTok (@proofofcalm), Bluesky
  (proofofcalm.bsky.social), GitHub (organisation proof-of-calm) and npm (organisation proofofcalm);
  probably free on Telegram; X, Instagram, Threads, LinkedIn and Reddit could not be checked
  automatically. On Bluesky the handle can be the domain itself, which verifies it.
- Every handle is reserved, including on platforms the app will not use, so nobody else can take the
  name. Unused accounts say so in their bio and link the site.
- One line on the site, in every bio and in every store listing: "No token, no airdrop, no direct
  messages. Support only by email from proofofcalm.com." Crypto brands attract fake tokens and fake
  support accounts as soon as they are visible.
- "Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an
  exchange's API key or login, or for coins or money to buy them" stays true (ADR-0039, the Risk page's words) and is repeated on the security page.
- Store developer accounts in the business's name where possible (§3.2); `security.txt` as in
  `docs/LEGAL.md` §5.

### 2.8 Messages

Lines that pass the rules, for the owner to choose from; each still goes through the copy review
(`docs/CONTENT-STYLE.md` §8):

- "Discipline. Consistency. Averaging." The motto (§2.5).
- "Nothing to chase. A plan to keep."
- "Your exchange has your purchases. Your wallet has your coins. One plan keeps both."
- "The day each purchase passes the holding period, wherever the coins are now."
- "A DCA planner with nothing to watch."
- "Plan once. Log each buy in under a minute."
- "No news, no feed, no price notifications: one line on Today, once per fall."
- "The crypto app you open once a month."
- "See the day each purchase passes Portugal's 365 days." One per country with a holding rule.
- "DCA takes the timing decision away. It does not make crypto less risky."

Never in marketing:

- A performance number in an ad, store listing, post or headline. History lives in Learn and on the
  history pages, dated, with the past-performance line.
- A sentence that tells anyone to buy, hold or sell, or an asset name with an imperative verb
  ("start stacking", "buy bitcoin monthly", "accumulate").
- Urgency from prices or laws: "while it is down", "before the rule changes".
- Comparisons with savings accounts, pensions or inflation.
- Exchange names, except in factual import guides: alphabetical, no links, no comparisons
  (`docs/LEGAL.md` §3).
- The owner's own holdings, buys or prices.
- Anything the banned-words lint would flag. Site copy, store listings and social posts drafted in
  the repository go through the lint.

The test for every piece: it promotes the software, never a crypto-asset.

## 3. Release plan

### 3.1 Stages

| Stage | Target window | What ships | Who it reaches | Condition to start |
|---|---|---|---|---|
| A. Groundwork | by 2026-10-24 | The TMview search and the EU trade-mark filing; the .com and .app domains; every handle; the letters to Kraken and Bitstamp (ADR-0036); the address and identity details for the Impressum (`docs/LEGAL.md` §5); the Apple and Google developer accounts; a one-page site on proofofcalm.com with the mailing list | visitors to the one page | none |
| B. Build | 2026-10-26 to 2026-11-22 | M1 and M2 with the full gate; the Portuguese and German country pages and question pages; the seven Learn modules; the holding-date page; the legal pages; the German review | the owner and a few testers | the trade mark filed |
| C. Quiet launch | late November 2026 | The web app and the site in English, Portuguese and German, with CSV import for the main exchanges of both countries; the simulator and the history pages once the data licences are answered | everyone outside the UK, through search, the list and the communities | the launch checklist of `docs/RELEASE.md` complete |
| D. Store apps | January 2027 | The Capacitor apps with local notifications | everyone outside the UK | Google's closed test passed (§3.2); Apple's review passed |
| E. Accounts and sync | January–February 2027 | M3: accounts, sync, email reminders | everyone | the two-week mail test of ADR-0026; the M3 checklist of `docs/RELEASE.md` |
| F. Loud launch | February or March 2027, before Portugal's IRS season | Show HN, Product Hunt, the Portuguese and German press | everyone | at least 50 % of the first users logged their second month and 40 % their third |
| G. Plus | second quarter of 2027 | M5; everyone who joined before Plus keeps its features free for 12 months after it launches | everyone | the steps of `docs/LEGAL.md` §7; the provider's approval (ADR-0038) |
| H. More countries | from mid-2027 | Spain, France, the Netherlands, Ireland, Italy and Belgium in their languages; then Austria and Switzerland in German, the US, and Brazil in pt-BR, each evaluated on its own | the new countries | each country's data and pages reviewed |

The windows are targets; `docs/ROADMAP.md` promises order, not dates. Stage D comes before Stage E
because of roadmap change 4 in §3.3. M1 started on 2026-10-17, ahead of stage B's window, on the
owner's confirmation and before stage A's trade-mark filing, which is still open
(`docs/LEGAL.md` §1).

### 3.2 How fast, and web or mobile

- **Build fast, launch quietly, go loud later.** The free web app can be built in weeks, and going
  live sooner starts the clock for search, which needs months to bring steady visits whatever the
  build speed. The loud channels give one big first impression each, so they wait until the first
  users show that the monthly loop holds.
- **What AI does not speed up:**
  - The name. The owner's name question is answered before indexing (ADR-0064 decision 6): the EU
    trade mark filed or a rename decided. The gate before a filing is in `docs/LEGAL.md` §9 (Read on
    2026-12-15). Filing takes a day, and the filing date protects the name while the registration
    takes months.
  - The data licences. The simulator and the history pages need the answers from Kraken and Bitstamp
    (ADR-0036). Both answered by 2026-11-26, and Kraken said yes to showing and publishing the
    history on 2026-11-27 (ADR-0036's Reading of 2026-11-30). Bitstamp's attestation sets the
    non-commercial terms of the published closes.
  - The stores. A personal Google Play account created after 13 November 2023 must run a closed test
    with at least 12 testers for 14 days in a row before it can publish; the first users from the
    list can be those testers in December. A company account avoids the test but first needs a D-U-N-S
    number, as Apple's company enrolment does. Apple reviews every build.
  - The calendar. A monthly app shows whether people come back only after two and three months.
  - Correctness. A wrong "tax-free from" date can cost a user real money. The core's tests and the
    full gate stay, whatever the date (`docs/RELEASE.md`).
- **Web first, the stores right after.** Search lands on web pages; there is no store review; there
  is one build; the installable PWA works on every phone, and installing it on iOS also protects
  local data from Safari's 7-day rule (ADR-0002, ADR-0019, ADR-0033). Many people look for apps
  only in the stores, and push reminders keep the loop going, so the store apps follow within weeks.
- **Store risks.** Apple rejects apps that are no more than "a repackaged website" (guideline 4.2);
  local notifications, deep links and offline use answer that, and push arrives with accounts.
  Guideline 3.1.5(iii) does not apply, because the app facilitates no transactions (ADR-0039).

### 3.3 Roadmap changes for the launch

Accepted on 2026-10-17 (ADR-0041) and applied to `docs/ROADMAP.md`:

1. Portuguese and German at the launch, not at M3. The first two countries need their language; M2
   excluded translations before this change.
2. CSV import for the main exchanges of Portugal and Germany at the launch, not at M4. The first
   people already have a purchase history, and ADR-0039 makes the import free.
3. Public, indexable Learn modules, country pages and the holding-date page with the launch.
4. The store apps before accounts and sync: the Capacitor wrapper of the local-only app, with local
   notifications, ships first; accounts and sync follow when their tests pass. M3 bundled them before
   this change.
5. Before accounts ship, decide which features belong to Plus and label them from their first day
   ("part of Plus, free until Plus launches"), so that nothing is taken away later. ADR-0010 puts sync
   and reminders in Plus, while M3 builds them before M5.

## 4. Channels

### 4.1 Search and AI answers

Search comes first because people type the questions the country pages answer, pages keep working
for years, and it needs time rather than money.

What changed: Google's AI Overviews reached Germany and Portugal on 2025-03-26, and AI Mode followed
during 2025. Where an AI Overview shows, the top result gets about 58 % fewer clicks (Ahrefs, 300,000
keywords, February 2026), and pages cited inside the overview get more clicks than pages that are not
(Seer Interactive). So:

- Write to be cited: the answer in the first sentence with its date and source, as the cards' 60-word
  summaries already do; facts in tables; one page per question.
- Build what an AI answer cannot replace: the holding-date page, the simulator and the app need the
  visitor's own dates and numbers.
- Make the name a search term: every channel points to it, so that people search for "Proof of Calm"
  itself.

Page types:

| Type | Examples | Notes |
|---|---|---|
| Country pages | "Crypto tax in Portugal: the 365-day rule"; "Krypto-Haltefrist in Deutschland" | the country card as a page, in the country's language and in English |
| Question pages | "Does moving coins to my own wallet restart the 365 days?"; "Gilt die Haltefrist pro Wallet?"; "What Germany's draft law means for coins bought before 2027" | one question, one answer, the sources, the date |
| Tools | the holding-date page; the simulator | shareable as plain URLs holding their inputs (the simulator's after M2: `docs/ROADMAP.md`, Not in M2); nothing tracked; the holding-date page, each country's holding rule and the tool that dates a purchase from the URL's fragment (`#country=pt&bought=2026-03-01`), is prerendered at `/en/holding-date` since 2026-11-15, each dated country page linking to it |
| History pages | "Bitcoin, €100 a month from January 2021: the path" | one per coin and start month from `packages/data`; path and drawdowns first, result last, the past-performance line, no number in the title; each page carries its own data, because thin pages made at scale break Google's spam policies |
| Event pages | the halving, DAC8, the German law tracker | dated updates in place |
| Glossary | DCA, FIFO, Haltefrist, mais-valias, self-custody | one short definition per term and language |
| Trust pages | the founder; "How country rules are checked" (`docs/CONTENT-OPS.md`); the rule changelog; corrections; "what this app leaves out"; press | the reasons a reader and a search engine believe the rest |

Technical:

- Static pages; `hreflang`; a sitemap per language; schema.org `Article` with author and dates,
  `SoftwareApplication`, and `Dataset` if the data is published.
- No reliance on FAQ rich results, which Google limited to well-known government and health sites in
  August 2023.
- The performance budgets of `docs/ENGINEERING.md`.
- Google Search Console, and Bing Webmaster Tools with IndexNow, since Bing's index also feeds
  Microsoft Copilot and other assistants.
- AI crawlers: allowing them in `robots.txt` is what makes citation possible; decided on 2026-11-23,
  every crawler stays allowed (§9).

Links: the dated German-law explainer, offered to the journalists who cover the law; the
reference-close dataset as open data, if the Kraken and Bitstamp terms allow it (ADR-0036); the Show
HN post; the accountant page (§4.4); answers in communities.

Production: the quiet launch opens with about 30 pages, then one or two pages a week. Pages go
through the content pipeline of ADR-0015 (an agent drafts, the owner publishes) and the copy lint.

Search terms to test; no volumes have been measured yet:

| Language | Terms |
|---|---|
| EN | crypto DCA planner, dollar-cost averaging bitcoin, crypto holding period Portugal, crypto tax-free after one year Germany, crypto records hardware wallet |
| PT | DCA cripto, criptomoedas 365 dias, mais-valias criptoativos IRS, declarar cripto IRS |
| DE | Krypto-Sparplan, Haltefrist Krypto, Krypto steuerfrei nach einem Jahr, Kryptosteuer 2027, Haltefrist Hardware-Wallet |
| FR | DCA crypto, flat tax crypto, déclarer ses cryptos |
| ES | DCA cripto, IRPF criptomonedas, modelo 721 |
| NL | periodiek beleggen crypto, box 3 crypto |
| EN, Ireland | CGT crypto Ireland |

### 4.2 Communities

The owner answers questions as the founder, says so, links the relevant page rather than the store,
and follows each community's rules on self-promotion. Never a link without an answer, never paid
posts, never extra accounts. Two or three useful answers a week. Places to check first:
r/literaciafinanceira, r/Finanzen, r/vosfinances, r/eupersonalfinance, r/irishpersonalfinance,
r/BitcoinBeginners.

### 4.3 Social accounts

| Platform | Role | Year 1 | Years 2–3 |
|---|---|---|---|
| Reddit | The founder's answers (§4.2) | yes | yes |
| X | The founder building in public; launch posts; rule changes | light | light |
| Bluesky, with the domain as handle | The same as X | light | light |
| LinkedIn | The founder's story; accountants; press | light | yes |
| YouTube | Explainers in Portuguese and German, which are searched for years | no | a test of six videos in year 2; kept if they bring visits |
| TikTok, Instagram | Reserved only | no | a test only if the YouTube explainers work |
| Telegram, Discord | Reserved only, never for support: both are common scam channels | no | no |

Rules: never about prices or markets; never the owner's holdings or buys; every post through the copy
review; every bio carries the risk line and the no-token line; impersonators are reported, not
argued with. One or two posts a week in total. Good material: what shipped, what was refused and
why (the "what this app leaves out" list is content), and dated rule changes.

### 4.4 Growth from use

- The tax-year export names the app in its header (`docs/LEGAL.md` §4), so accountants see it.
- An accountant page per country explains what the export contains. Accountants who suggest it to
  clients who hold crypto are the one referral that fits; nothing is paid for it.
- The simulator and the holding-date page are shared as plain URLs (the simulator's inputs held in
  the URL come after M2: `docs/ROADMAP.md`, Not in M2).
- One store review request after the third logged month, at most once a year, never after a Red
  day.
- No referral rewards, no invitations, no sharing of holdings.

### 4.5 The mailing list

Decided on 2026-10-17: yes (§0, item 6). The provider and its consent text are still open (§9).

- **What it sends:** the launch; the invitation to the closed store test; country-rule changes for the
  countries a subscriber picks; at most twice a year, what changed in the app. Never market news,
  prices or tips. At most one email a month.
- **At sign-up**, two optional questions: the country, and which exchanges or wallets the person uses.
  The answers inform the CSV importers after those ADR-0056 orders from research, and choose the next
  country pages.
- **Consent:** double opt-in, consent records, one-click unsubscribe; product news needs consent
  (`docs/research/legal-regime.md` §3.1); the list is named in the privacy notice.
- **Provider:** an EU-based list provider, such as Brevo (France) or MailerLite (Lithuania), separate
  from the product mail of ADR-0026 and sending from its own subdomain, so that complaints about the
  list can never touch sign-in codes and reminders.
- **No pop-ups.** The form sits at the end of pages and on the home page.

### 4.6 App stores (Stage D)

- iOS title, 30 characters: "Proof of Calm: DCA Planner" (26).
- iOS subtitle, 30 characters: one difference per language, for example "Crypto DCA, without the
  noise" (29).
- iOS keywords (100 characters) and the Google Play short description (80): the category and the
  local terms from §4.1; never another company's name.
- Screenshots: the set of ADR-0009's Reading of 2026-11-23, which names no coin. Four images, the
  one that shows the difference first: the public holding-date page with a result for Portugal;
  Portugal's country page; Today with the current month recorded and no price answer; the Learn
  index. The "What this app leaves out" page joins once it exists.
- No UK storefront (ADR-0029). Listing text lives in the repository, under the lint.

### 4.7 Launch moments and the calendar

- **Groundwork, this week:** the one-page site and the list.
- **Quiet launch, late November 2026:** founder posts in the communities that allow it, on LinkedIn,
  X and Bluesky; the list; the German pages ready for the law's next step.
- **Store launch, January 2027:** the closed test with people from the list in December, then the
  listings.
- **Loud launch, February or March 2027:** a Show HN post about how it is built (local-first, exact
  decimals, no third-party scripts, counting with no identifier, dated country rules, no keys);
  Product Hunt; Portuguese and German press; the list.
- **The German law:** the explainer updated the same day at every step, and offered to journalists.
- **DAC8 and the halving:** the dates in §1.2.
- **Red days:** the resting "When the market drops" page is public and indexable. Nothing is posted
  because prices moved.
- **Tax seasons:** each country's pages are refreshed four to six weeks before its window
  (`docs/JURISDICTIONS.md` §7).

| Country | Window |
|---|---|
| NL | by the date in the aangiftebrief, often 1 May |
| PT | 1 April–30 June (Modelo 3) |
| ES | 8 April–30 June in 2026 (Renta; an order sets the dates each year); Modelo 721 from 1 January to 31 March |
| FR | from April to late May or early June, by département |
| DE | by 31 July; later with an adviser |
| IE | CGT payment by 15 December and 31 January; the return by 31 October |

### 4.8 Press

The story: a solo builder in Portugal made a crypto app for their own monthly plan and built it to be
opened less. The door-opener: the clearest dated explainer of Germany's draft law, and of the
Portuguese rules at tax time. The press page holds one paragraph, screenshots, the risk line and a
contact. Targets: personal-finance and technology journalists in Portugal and Germany. No paid
placements and no sponsored articles.

## 5. What it does not do, and why

| Not done | Why |
|---|---|
| Orders, exchange keys, wallet addresses | ADR-0039 |
| Paid ads before Plus has measured numbers | With Plus at an assumed €3 a month, about €2 after VAT and fees, a subscriber who stays 18 months brings about €36. If 3 % of regular users pay, a regular user is worth about €1, so an ad would have to win one for less than that, and few clicks become regular users. Google also requires a MiCA licence and certification for EU ads by exchanges and wallets, and does not say where a planner falls. Revisit once Plus has six months of numbers |
| Affiliate links, exchange partnerships | `docs/LEGAL.md` §3, ADR-0010 |
| Paid influencers, sponsored posts | They turn marketing for software into a promotion of crypto, and the brand does not need them |
| Referral rewards, streaks, leaderboards, giveaways | ADR-0013 and the product rules; "win" is a banned word |
| Posts when prices move | Noise; the Red day page inside the app is the only thing prices trigger |
| A token, an airdrop, an NFT | Never; the no-token line protects users from the scams that copy crypto brands |
| Support through social direct messages, Telegram or Discord | Scam channels; support is by email from the domain |
| UK targeting | ADR-0029 |
| Countdowns, "limited" offers, fake scarcity | Urgency words are banned (`docs/CONTENT-STYLE.md` §2) |

## 6. Measurement, targets and decision rules

### 6.1 Instruments

All within ADR-0028: no tracking script, no identifier.

- Google Search Console and Bing Webmaster Tools: clicks, impressions and queries per page, language
  and country.
- The list provider: sign-ups and the two optional answers.
- The store consoles: product-page views and installs per country.
- `events_daily`: plans created and entries logged, for accounts (local-only use is not counted, by
  design).
- From Plus, the merchant of record: subscribers and cancellations.
- An opt-in counter for the first users, from the quiet launch: one anonymous "loop completed" count
  per month. It needs a short ADR first, as ADR-0028 itself requires for any new measurement.
- Ten conversations with users a month in the first three months and five after that. The most useful
  instrument a solo builder has.
- A monthly manual check: the twenty target questions asked in Google, ChatGPT and Perplexity, and
  whether the site is cited.

### 6.2 What counts as a regular user

A plan with entries logged in at least two of the last three months. It is counted for synced
accounts from row metadata (ADR-0030 keeps `updated_at` in plaintext), and the privacy notice says so;
before accounts, the opt-in counter gives a floor. Local-only users are not counted, so every figure
is a floor.

### 6.3 Targets

Targets to steer by, not promises; revisited every quarter.

| By | Target | Measured by |
|---|---|---|
| End of January 2027 | at least 50 % of the November and December users log their second month | the opt-in counter; conversations |
| End of February 2027 | at least 40 % log their third month | the same |
| May 2027, six months after the launch | 40 or more pages indexed in three languages; 1,000 search clicks a month; 500 list sign-ups | Search Console; the list |
| October 2027 | 1,000 regular users; Plus live with 35 or more subscribers | accounts and the counter; the merchant of record |
| October 2028 | 4,000 regular users; 120 subscribers | the same |
| October 2029 | 10,000 regular users; 300 to 500 subscribers; six countries in their own language | the same |

### 6.4 Decision rules

- The Portuguese and German pages bring fewer than 1,000 clicks a month nine months after they go
  live: rewrite the weakest pages and test new questions. Still under at twelve months: revisit the
  position in §2.
- Fewer than 50 % of the first users log their second month: no loud launch until the loop is fixed.
- List sign-ups stay under 1 % of visits: change the form's place and its sentence; test the
  holding-date page as the entry point.
- Plus converts fewer than 1 % of regular users after six months: change what Plus contains before
  any paid acquisition.
- A channel takes its time budget for three months without bringing visits: drop it.
- Germany's draft law passes: the German pages, card and messages switch to the record of coins bought
  before the cut-off within a week.

### 6.5 Business markers

Assumptions: Plus at €3 a month; hosting and price data at about $80 a month at current list prices
(Vercel Pro, Supabase Pro, CoinGecko Basic at $35); the accountant from `docs/LEGAL.md` §7.

| Plus subscribers | Covers |
|---|---|
| about 35 | hosting and price data |
| about 100 | also the accountant, and the trade mark earned back within two years |
| over 1,000 | a modest income for the owner |

At 3 % paying, 100 subscribers means about 3,000 regular users.

## 7. Budget and time

Cash for growth in year 1, apart from the product's running costs:

| Item | Cost |
|---|---|
| Domains (.com and .app) | about €20 a year |
| EU trade mark, three classes | €1,050 in official fees; no clearance opinion is bought (`docs/LEGAL.md` §1) |
| An address for the Impressum, never the home address (`docs/LEGAL.md` §5) | a monthly fee for a domiciliation or coworking address |
| A native German reviewer for the pages and the app | an estimate of €500–1,500 |
| The mailing list | €0 on a free tier for the first months |
| Apple developer programme and Google Play | $99 a year and $25 once |
| Ads | €0 (§5) |

Time: half a day a week on growth during the build (the one-page site, the handles, the letters, the
first pages); one day a week from the quiet launch; two days a week in the month of the loud launch.
A fixed weekly rhythm beats bursts: for example, one morning for writing and one for communities. If
the build slips, channels are cut before quality is.

## 8. Risks

| Risk | Response |
|---|---|
| Speed ships a wrong date or rule | The core's tests and the full gate stay; nothing ships with a known defect (`docs/RELEASE.md`) |
| The store gates delay the apps | The web app carries the launch; the closed test starts in December with people from the list |
| No bull run; a long, quiet market | Low costs; content and retention; nothing in the plan needs a rally |
| A loud bull run | The same message; more impersonation, so the no-token line and the reserved handles; no chasing hype |
| AI answers take the clicks | Pages built to be cited; tools that need the visitor's own numbers; the name as a search term; the list as an owned channel |
| A Google update hits the site | The list, the communities and the stores spread the risk |
| Exchanges add tax-free dates | The record across venues and after withdrawal; neutrality |
| Germany ends the one-year rule | The record of coins bought before the cut-off; the German pages switch within a week |
| A store rejects the app | The native features in §3.2; the web app keeps working |
| The name read finds a conflict | A rename before indexing supersedes ADR-0040; the plan does not change. The read of 2026-12-15 found possible conflicts, not decided, and left the filing or a rename to the owner (`docs/LEGAL.md` §9) |
| Impersonation and scams | Reserved handles; the no-token line; reports, and a warning on the site |
| A regulator questions the marketing | The copy review; software, never crypto-assets; the legal steps before Plus (`docs/LEGAL.md` §7) |
| Safari deletes local data | The install hint, `persist()` and the backup banner (ADR-0019, ADR-0033) |
| A breach of synced data | Hold less (`docs/SECURITY.md`); client-side encryption brought forward (§9) |
| The owner runs out of time | The fixed weekly rhythm; channels cut before quality; the content pipeline (ADR-0015) |

## 9. Decisions

Decided on 2026-10-17:

- The position in §2 and the launch plan in §3, with the five roadmap changes of §3.3, now in
  `docs/ROADMAP.md` (ADR-0041).
- The name, Proof of Calm, with proofofcalm.com as the one address (ADR-0040).
- No orders, no exchange keys, no address watching; CSV import in the free core (ADR-0039).
- The motto: "Discipline. Consistency. Averaging." (§2.5).

Decided on 2026-11-23, on the owner's delegation of 2026-11-18 (not the owner's own review or
signature; record #409):

- The Category line (§2.1).
- Every crawler stays allowed in `robots.txt`, the AI crawlers included (§4.1): the aim is to be
  cited, the pages' text is public in the repository already, and a block list ages.
- The product's own example images name no coin (ADR-0009, Readings).

Still open, for the owner:

1. The German form of address (§2.5): Sie, decided on 2026-11-23 under the unattended M2 rule
   (`docs/CONTENT-STYLE.md` §10), for the owner to confirm at the end of M2; the Portuguese one
   (`docs/CONTENT-STYLE.md` §9), set on 2026-11-15 under the unattended M2 rule, was decided on the
   owner's delegation of 2026-11-18 (#320).
2. The social accounts to run and the ones only to reserve (§4.3).
3. The list provider and its consent text (§4.5).
4. (Decided on 2026-11-23: see above.)
5. Publishing the reference-close dataset, if its licences allow (§4.1).
6. Repository visibility (`docs/LEGAL.md` §9): a public repository is a trust signal and the Show HN
   story.
7. The Plus price, and the 12 free months for people who join before Plus (§3.1, §6.5).
8. Client-side encryption of synced plans from the first sync, an M5 candidate (ADR-0061), instead
   of v2 (ADR-0030; ADR-0039, consequences).
9. The opt-in counter for the first users (§6.1), as a short ADR.
10. A personal or a company developer account for the stores (§3.2).
11. The name's pun on the About page (§2.5).

## Sources

- The planning documents and research of 2026-10-16, cited inline.
- Google Ads, "Updates to Cryptocurrency Advertising Policy in the EU (April 2025)",
  https://support.google.com/adspolicy/answer/16089943?hl=en-GB, accessed 2026-10-17.
- Google Play Console Help, the testing requirement for new personal developer accounts,
  https://support.google.com/googleplay/android-developer/answer/14151465, accessed 2026-10-17
  through search results: at least 12 testers opted in for the last 14 days in a row.
- Ledger, "Release Notes: July 8th, 2026", https://www.ledger.com/blog-release-notes-q2-2026-free-from-compromise,
  accessed 2026-10-17: "Profit and loss data now appear across the analytics page, portfolio view,
  and asset detail page." The method is not stated.
- Trezor Suite releases, v26.8.1 and v26.8.2, https://github.com/trezor/trezor-suite/releases,
  accessed 2026-10-17: "Transaction detail screen now shows profit / loss and price per unit."
- Ahrefs, "AI Overviews reduce clicks" (February 2026 update, 300,000 keywords),
  https://ahrefs.com/blog/ai-overviews-reduce-clicks/, accessed 2026-10-17, through search results.
- Search Engine Land, "Google AI Overviews CTR recovery study" (Seer Interactive data),
  https://searchengineland.com/google-ai-overviews-ctr-recovery-study-475566, accessed 2026-10-17,
  through search results.
- Search Engine Land, "Google rolls out AI Overviews in EU regions",
  https://searchengineland.com/google-rolls-out-ai-overviews-in-eu-regions-453595, accessed
  2026-10-17: Germany and Portugal from 2025-03-26.
- Handle checks of 2026-10-17: the Bluesky handle resolver, youtube.com/@proofofcalm,
  tiktok.com/@proofofcalm, t.me/proofofcalm, the GitHub users API and the npm organisation API.
- Store field limits (name 30, iOS subtitle 30, iOS keywords 100, Play short description 80), the
  D-U-N-S requirement for company accounts and Apple's guideline 4.2: prior knowledge; check in App
  Store Connect and the Play Console before Stage D.
- Google's August 2023 limit on FAQ rich results: prior knowledge; check Google Search Central before
  relying on it.
