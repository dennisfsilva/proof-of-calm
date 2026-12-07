# The direction review of December 2026

Research dates: **2026-12-06 and 2026-12-07**. Scope: the owner's request, made on 2026-12-06 with M2
finished and nothing released, for an unbiased review of the whole product direction before launch.
ADR-0060 owns the decision; this file holds its evidence. Nothing here is a rule.

Marks on external facts: (R) the page was opened and says so; (S) only a search result said so; (P)
recalled, unverified. Web sources were read on 2026-12-06 unless a date is given. Every figure about
users in sections 4 to 6 comes from simulated people and is a hypothesis, not a measurement.

## 1. Why a review was needed

The owner asked ten things: whether a DCA planner with Learn and tax information can succeed and earn,
or whether people want a portfolio and occasional purchases; whether the warnings across the app are
necessary; whether to offer the wallet and exchange connections CoinMarketCap offers; how the product
earns without greed and without dying for lack of payers; how it becomes a brand; a rethink of a user
experience the owner called confusing and amateurish; a later redesign of a bland interface;
engagement, marketing and reputation; a product that makes its user want to save and see effort come
to fruition; and feedback from hundreds of simulated users, sorted into signal and noise.

The state on 2026-12-06: `CHANGELOG.md` says there has been no release; the home page
`apps/web/src/site/home.tsx` is one sentence and links nowhere; no person outside the owner's machine
had used the product; nothing measures use (ADR-0028's counters wait for accounts).

## 2. How it was done

| Step | What ran | How far to trust it |
|---|---|---|
| Evidence | Nine research tracks (trackers, savers, engagement, connections, money, two on law, market, brand); four were re-checked by an agent told to refute them; three audits of the repository (every self-imposed rule and who decided it, every disclaimer and the copy's tone, what the code can carry) | Solid on law, connections and prices; weak on market size and on demand, which rests on one German forum |
| The app as it runs | 56 screen states captured on phone and desktop from the production build, then two UX audits | Solid |
| Direction | Five strategists with different lenses, blind to each other, one told to defend the current plan; three red-team attacks on what they agreed | Reasoned judgement |
| Users | 150 simulated people met the app as built; 200 more chose between five front doors; two model families, briefed against politeness | Hypotheses only |
| UX blueprint | Three designers blind to each other, a 13-task walkthrough of each design, an engineering costing, a merge and an adversarial review | A design to prototype and test |

About 50 agents and 7.7 million tokens. The full reports, both panels' raw records, the atlas and the
blueprint are kept outside the repository, in the owner's sandbox folder direction-review-2026-12;
this file is the summary of record.

## 3. What was found

### 3.1 Demand

- No standalone DCA planner or tracker shows traction. Stackbook, an iOS journal with recurring plans,
  pending entries, sells, transfers and CSV import, free and with no account, "hasn't received enough
  ratings or reviews to display an overview" (R, apps.apple.com/us/app/stackbook-crypto-dca-tracker/id6826448069).
  Five other DCA trackers found have between 3 ratings and about 150 downloads (S).
- The need savers voice is another one. In a German savers' forum thread of 2024-01-24 on tax-free
  dates across exchanges, the advice was a spreadsheet and the asker answered "Eine Excel Tabelle ist
  doch auch aufwendig und nicht so mein Ding"; of a tax tool's import, "dass ich die Daten nach
  Übernahme von der CSV-Datei auch überprüfen und bearbeiten muss" (R,
  forum.blocktrainer.de/t/steuerfreiheit-nach-1-jahr-sparplan-bei-verschiedenen-boersen/36303). No
  request for a planner, for motivation or for lessons was found. The sample is one forum.
- Savings plans are common and often short-lived. "Gut jeder vierte BISON Kunde hat per Sparplan in
  Kryptowährungen investiert"; "Vier von zehn Sparern zahlen seit mehr als einem Jahr ein" (R,
  bisonapp.com/blog/zum-weltspartag-krypto-ist-im-sparalltag-angekommen, 2026-10-30). A German survey
  reports 49 % using a savings plan, method not given (R, presseportal.de/pm/80210/6401149).
- A plan with a dated sell window is offered by no product found, and in a forum thread on exit
  strategies holders name price ladders, need or a horizon of 20 years, never a calendar date (R,
  forum.blocktrainer.de/t/exit-strategie/4259).
- The holding date is not scarce in Germany: Blockpit's checker gives one purchase's date free and
  its tracker costs EUR 59 a year (R, blockpit.io/de-de/optimieren); BISON and 21bitcoin show dates
  for coins held there. No per-purchase date tool was found for Portugal.

### 3.2 The product as built

From the atlas of 2026-12-06 and the repository at main 5e819e2b5:

- Nothing can be recorded before a plan with an end date exists: with no plan, Today, Portfolio and
  Plan are one sentence, the Log has no record button and an exchange file is refused.
- From the empty first screen to the first screen after setup: 10 taps, 2 typed fields and about 520
  words, 239 of them on the template step, whose five cards each open with a risk label and a dated
  fall. The largest thing on the screen that follows reads 0,00 €.
- The plan has no place in the navigation: it opens from a text link on Today, is seen in four places
  and is edited behind the gear across three tabs.
- The holding date shows only inside an opened Log row. No text marks a purchase passing its holding
  date, a plan starting, or a year completed.
- The English messages hold 1,112 keys and 13,925 words. They deny advice 18 times and use "not" 191
  times; no string contains welcome, thanks, please or "we". On the path from the first screen to the
  first logged purchase 72 counted disclosure words are shown, inside the budget of `docs/LEGAL.md`
  §4, against a legal minimum of none.
- About 25 coined terms, several never explained at the point of use ("still open", "sell window",
  "Out by", "Why?").
- The model: one plan per device; country, currency, coins and holding rule live in the plan, and 77
  application files read them. The lot, holding-date and tax-year code needs only coins, currency and
  rule, and the two exchange file readers return plan-free rows.
- Process weight: M2 took 151 sessions against 28 planned and 661 merged pull requests; 41 sessions
  went to two translations no native reader has read.

### 3.3 Law

Research, not legal advice; the items that need a lawyer are named in ADR-0060.

- The conclusion of `docs/BENCHMARK.md` §2 held: no in-app risk warning, acknowledgement, "not advice"
  line or past-performance line is required of a product that executes nothing, holds nothing and
  recommends no provider. MiCA's warning duties bind offerors and service providers; the directive on
  unfair practices concerns the trader's own product, here the software.
- ESMA's test for advice needs a recommendation "presented as suitable or based on a consideration of
  the person's circumstances" and "issued otherwise than exclusively to the public"; "providing solely
  a reference to a CASP (without further indications) equally accessible to all potential investors
  should not constitute a recommendation" (R, esma.europa.eu/publications-data/questions-answers/2882,
  2026-06-18). No questionnaire and no ranking are what carry the perimeter.
- A disclaimer changes liability little. German law gives no liability for advice outside contract,
  tort or statute (R, gesetze-im-internet.de/bgb/__675.html). Under Directive 2024/2853 software is a
  product for products placed on the market from 9 December 2026; compensable damage includes
  "destruction or corruption of data that are not used for professional purposes" and that liability
  cannot be excluded by contract (R, eur-lex.europa.eu, OJ L 2024/2853, Art. 6 and 15). It needs a
  defect and a loss; a backup the person can restore from removes the loss (recital 20).
- The regulators' texts on gamification address authorised firms (R, the FCA research note of June
  2024; S, IOSCO FR/07/2025). The Digital Services Act's Article 25 binds online platforms only. A
  Digital Fairness Act was proposed on 2026-11-11, COM(2026) 1100, whose Article 17 covers features
  "incentivising engagement at regular times… including through penalties or loss of benefits" (R,
  the Commission's proposal text). Nothing in force restrains a count of months or a goal.
- Open: whether showing "tax-free from" a date is help in tax matters under the German StBerG § 2. No
  authority either way was found; market practice shows the date with one line.
- The United Kingdom: the financial-promotion regime does not require blocking a tracker as such; the
  named-coin templates and persuasive copy are what make the block prudent. It stays until a UK
  opinion.
- Affiliate links: links to things that are not crypto-asset services (hardware wallets, tax
  software) meet advertising-labelling law only. A labelled list of providers identical for everyone
  on a public page is probably outside the advice definition; a link chosen from a person's own data
  is the variant the ESMA text points at; German guidance treats a commission as a sign of brokering.
- Reading a public address or a read-only exchange key needs no authorisation; the limits are data
  protection (an address is personal data when linkable: R, EDPB Guidelines 02/2025 v2.0, paragraph
  26), each exchange's API terms and the stores' rules. Apple's guideline 3.2.1(viii) wants apps for
  "financial trading, investing, or money management" submitted by the institution, and 5.1.1(ix) a
  legal entity for apps that need sensitive information (R, developer.apple.com/app-store/review/guidelines).

### 3.4 Connections

- The sign-in CoinMarketCap offers "without using API key" is partner sign-in. Binance: "exclusively
  offered to close ecosystem partners" (R, developers.binance.com/docs/login/web-integration).
  Coinbase: "New OAuth client creation is temporarily disabled" (R, docs.cdp.coinbase.com). Kraken:
  "Access requires B2B partner approval" (R, docs.kraken.com/llms.txt). OKX reviews applications and
  forbids commercial use without written authorisation (R, okx.com/docs-v5/broker_en and its API
  agreement, §9.3). No public interface was found for Trade Republic.
- Tested on 2026-12-06 from a foreign origin: Bitpanda, OKX, Bybit and Crypto.com accept a browser's
  call to their private API; Kraken, Coinbase, Bitvavo, Binance and Bitstamp do not.
- A chain shows when coins arrived, not when or for how much they were bought, except where a service
  pays each order out to the buyer's own wallet. Etherscan's commercial tier starts at USD 299 a
  month (R, etherscan.io/apis). An aggregator costs USD 500 a month with 1,000 connections (R, AWS
  Marketplace listing for Vezgo).
- Of five breaches of trackers, tax tools and bots since 2022, three leaked no keys: they leaked lists
  tying identity to holdings (CoinTracker 2022, Koinly 2025 through an analytics service, Waltio
  2026). ADR-0039 dates the Waltio breach January 2025; the sources say January 2026.

### 3.5 Money

- Benchmarks for subscription apps, 2025 data: download-to-paid by day 35 is 2.1 % at the freemium
  median and 10.7 % behind a hard paywall; 28 % of yearly subscribers and 8 % of monthly ones still
  pay after 12 months (R, revenuecat.com/state-of-subscription-apps). Finance has no breakout.
- Sync is the cheapest wedge found: Wealthfolio sells it at USD 2.99 a month (R,
  wealthfolio.app/connect). No product was found charging for reminders. Tax tools give tracking away
  and charge per tax year from EUR 49 (R, blockpit.io/pricing).
- A local-first tracker with a free core: "Premium subscription revenue for October was 4.4k EUR"
  from about 5,000 to 6,000 users, "mostly grant funded" (R, Rotki's post on discuss.octant.app,
  2024).
- A solo product that charges everyone: Lunch Money "started as a side project in early 2019" and
  reached USD 100,000 a year by May 2021 at USD 10 a month (R, lunchmoney.app/blog/the-new-era).
  Parqet reports 10 to 20 % of monthly active users paying EUR 11.99 or more (S).
- Affiliate terms: Trezor "up to 15% commission on every sale" within 30 days (R, trezor.io/affiliate);
  exchange revenue share on small monthly buys is under EUR 1 a user a year by arithmetic.
- Payment: two merchants of record refuse crypto-related products (ADR-0038); Stripe Managed Payments
  lists Portugal and decides by an eligibility review (R). Apple's fee in the EU from 2026-10-01 is
  26 % in the app and 15 % on a link out, 10 % for small-business members (R, Apple's newsroom,
  2026-08-18).
- A paid tier needs three price-data steps first: the paid CoinGecko plan, Kraken's review, and
  Bitstamp's signed agreement or the removal of its closes (ADR-0036).

| What EUR 2,000 a month after VAT and fees takes | Payers | What that implies |
|---|---|---|
| A free core with a EUR 29 yearly pass | about 1,100 | 22,000 to 37,000 monthly active users at 3 to 5 % |
| The whole app paid after a trial, about EUR 45 a year | about 700 | about 7,000 new users a year at 10 %, then renewals |
| EUR 79 once | about 400 a year | new arrivals only |

The rates are store-app benchmarks applied to a web product nobody has used.

### 3.6 Engagement

- Harm, measured: in the FCA's experiment "Push notifications and points & prize draw increased the
  number of trades made, by 11% and 12% respectively"; a leaderboard raised shares traded by 6 % (R,
  fca.org.uk, research note on digital engagement practices, June 2024). ADR-0013's refusals match it.
- Horizon: when Israel required funds to show 12-month returns in place of monthly ones, "trading
  volume in the retirement funds decreased by approximately 30 percent" (R, chicagobooth.edu/review).
  Account logins fall 9.5 % after market declines (R, Sicherman and others, Financial Attention).
- Support for recorded progress and a named goal: a meta-analysis of 138 studies gives d+ = 0.40 for
  monitoring progress (S); a reminder naming the saver's own goal raised saving 16 % in a working
  paper and about 10 % as published (S). Making a streak easier to keep raised day-14 retention 3.3 %
  (R, blog.duolingo.com/improving-the-streak); a history shown as a broken streak lowers continuation
  (S).
- No study was found that tests units or months framing in a falling market.

### 3.7 Market and timing

- Euro-area ownership of crypto-assets rose one point from 2024 to 2026, to about 10 % (R, ECB SPACE
  2026). 52 % of euro-area holders hold under EUR 1,000; the average is EUR 13,200 in Germany and
  EUR 2,400 in Portugal (R, Groupe BPCE's study of October 2026).
- Germany's one-year rule stands; its repeal for purchases from 2027 is a ministry draft with a
  cabinet date of 16 December pencilled in, unconfirmed (R, kleinstb.de, as of 2026-12-05).
  Portugal's 2027 budget passed on 2026-11-24 with no crypto measure reported (S).
- Bitcoin was USD 51,156 on 2026-12-04, 44.5 % down in a year, against a high of USD 126,198 on
  2025-10-06 (R, fortune.com). `docs/GROWTH.md` §1.1 predates the fall.

### 3.8 Brand and voice

- The guide `docs/CONTENT-STYLE.md` cites says "When the subject is sensitive, that's even more
  reason to focus on being warm and easy to understand" (R, monzo.com/tone-of-voice). The rule "not
  cheerful, urgent, clever or reassuring" had been applied as silence at every moment of the product.
- Craft-led products ration delight: "Delight tends to increase as the frequency of feature usage
  decreases" (R, benji.org/family-values).
- The owner of the CALM mark appears in 53 proceedings before the US trade-mark board, with 2026
  targets that include software marks (S, ttabvue.uspto.gov). An attorney's read precedes any filing.

## 4. The first panel: 150 simulated people meet the app as built

Fourteen segments, 17 countries, half on a second model family. Of 142 who could reach the app, 28
left at the first screen, 52 during setup and 62 finished; of those 62, 41 never returned and 5
became regular. The analyst kept as signal: a plan required before anything (38 people, among them
10 of 11 irregular buyers); a first screen that says nothing; doubt whether the app buys ("Accept
what, exactly?"); the holding date buried; imports for their own exchange; data on one device as the
one thing tied to payment; a missing source link and author. Marked as noise: net worth and ETF
analytics, live charts, alerts, DeFi, client reports. The simulation's limits: 44 % finishing a
ten-tap setup from a cold link is not credible for real people; phrases and names repeat; group
sizes were designed.

## 5. The directions, the second panel and the attacks

- Five strategists, blind to each other, converged: the record before the plan; the plan as an
  option; Learn out of the tab bar; the acknowledgement and most disclaimers gone; one yearly paid
  pass in place of EUR 3 a month; no keys, no server-side list of holdings; the refusals of ADR-0013
  kept. All five put the outcome with a free core between EUR 165 and 920 a month at month 36.
- 200 simulated people chose between five front doors. Among the seven long-term-holder segments
  (101 people): the record 37 % would open, a calm tracker 25 %, the planner 14 %, a ring ritual 8 %,
  a connected tracker 3 %. The connected tracker was the strongest rejection of 106 of 200. 34 % of
  holders would export a file, 14 % paste an address, 4 % create a read-only key. Plain wording was
  preferred to warm 145 to 45; "You kept it a year" drew about 32 negative mentions. One legal line
  was preferred to the long text 117 to 77, the long text winning with nervous and professional
  readers. The preferred paid model was EUR 29 a year; after discounting stated intent about 2 to 4 %
  would pay, for a year file an accountant accepts or for an encrypted backup.
- Three red-team attacks changed the plan: the order of work was inverted (keeping a record needs
  the costly change, so a stateless public tool comes first); the owner's own steps are the critical
  path; "free forever" should not be published before a price test; under German law a loss on a
  purchase sold after its year is not deductible (§ 23 EStG), so a holding date is a fact with two
  sides and never a congratulation; and the higher-ceiling options (charging for the product, other
  assets, a paid pack at the sale) deserve counted tests on the public tool.

## 6. The UX audits and the blueprint

- The two audits name twelve systemic faults; the first six: the plan has no home; one moment of use
  a month and then nothing; setup asks for decisions before giving understanding; the vocabulary is
  the system's; labels misname what is behind them; the differentiator is buried.
- The merged blueprint: a stateless public page (type a purchase or read a file, see the record and
  the long view, keep it as a file); then the app as Home, Record and a Plan destination only while a
  plan is on; a purchase line with time held and, where a rule dates it, the day it leaves its
  holding period; a chart of money put in and units with worth as a second line; a fast path of
  three fields with estimates marked; a sale recorded through a preview of the purchases it takes.
- The adversarial review's main fixes: the record survives a reloaded tab; no deadline and no
  consolation on Home; no denominator on months logged; nothing unconfirmed written; Germany's
  sentence and the sale preview's order wait for a lawyer; countries without a holding period show
  no date row.
- The costing, as estimates against M2's own counts: the public page 8 to 11 sessions on existing
  code with no schema change; the reworked app 35 to 50 sessions as a base, most of it the optional
  plan (schema v5, backup v7, the readers of country, currency, coins and rule).

## 7. Not established

- Any measurement of real people: no session, no return rate, no payment.
- The share of holders with purchases in several places, and of those who keep their own wallet.
- Search volumes for any candidate front door.
- Whether a records product reaches a salary in Portuguese or English markets; a further research run
  on that question started on 2026-12-07 after the owner named the aim.
- A lawyer's answer on any legal point above.
