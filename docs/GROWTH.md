# Growth

How people find Proof of Calm in its first season, what they are told, and what is counted. What is sold, when, and how
the season is read: `docs/PRODUCT.md` §6 to §8. Decided in ADR-0070, with the evidence in
`docs/research/product-rework-2026-12.md` §5.

**Rewritten on 2026-12-27.** The three-year plan of 2026-10-17 that stood here (a planner, for Portugal and Germany,
with targets to 2029) is in the repository's history. Code and other documents cite sections by number, so the ones that
are left kept theirs, and some numbers are missing. A citation of a missing one, in text older than this page, means
that plan.

## 1. The season

Design keeps the people who come. It does not bring them. So the first season has one country, one occasion and very few
channels: **Portugal's filing season, 1 April to 30 June 2027, found through pages in Portuguese that are tools.**

- **Why this and nothing broader.** The nearest precedent, a Swedish crypto tax tool, had "a couple of hundred users"
  within weeks of one long guide in its own language and posts in local groups. Paid ads lost it money. Of the 40 most
  relevant "Show HN" posts for a portfolio tracker, 39 have fewer than 10 points.
- **What to expect**: hundreds of started records by the end of June, low thousands if everything works. Ten thousand
  needs a stroke of luck, and nothing here counts on one.
- **What works against it.** The rule fits in three sentences, and an answer engine gives them away: where an AI
  overview stands, the first result gets about 58 % fewer clicks. So the reason to visit has to be the tool and never
  the explanation. And a deep fall empties the whole market, whatever a page says.

| When | What | Who |
|---|---|---|
| January 2027 | Join the forum and the subreddit as the maker, read their rules, ask the moderators before showing anything | the owner |
| late January to early February, by 28 February | The landing page and What to keep, public and open to search; the guide once the owner has merged it | sessions, once what `docs/PRODUCT.md` §7 names beside that day is settled |
| March | Two or three creators are asked, with a page that is worth showing | the owner |
| 1 April, not before | The free app | the owner merges the opening |
| April to June | The guide read again each month and dated; what people ask becomes general answers in it | sessions, with the owner's yes |
| May | One launch on Hacker News; Plus, if its conditions are met | the owner |
| 30 June | The read | the owner, with a session |

## 2. What people are told

### 2.1 Position

| Layer | What it says |
|---|---|
| What it is | "A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it." The first words under every title, listing and post |
| What is different | The record stays: every purchase with its date and its age, across every exchange and wallet, on the person's own device, from one year to the next |
| What shows that it is true | A sample anyone can touch without an account. The code in public. Every rule with its source and the day it was read. What it leaves out, said openly |

- A page's title is the question it answers; its description says what the product is.
- **The link preview, the app's manifest and a store title name no coin**: they present the software. A coin may stand
  in an example inside a page.
- What is never claimed: `docs/PRODUCT.md` §1. How it sounds: `docs/BRAND.md` §2.

### 2.6 Addresses

- proofofcalm.com is the one address; proofofcalm.app redirects to it for good (ADR-0040, `docs/OWNER-SETUP.md` §4).
- Every public page has its own address in each language: `/en` or `/pt`, then words of the page's own language.
  `hreflang` ties the two together as `en` and `pt`, with the English page as the `x-default`. All of them stand in
  one table (`apps/web/lib/site/pages.ts`), and none changes once its page is open: a search engine that knows an
  address is slow to learn another. The English legal pages keep the addresses they have.
- `/` will show the English landing page, whose proper address is `/en`, once the owner merges that change
  (`docs/UX.md` §3 and §12).
- Nobody is sent to a language or a country by their internet address or their browser. A link offers the other
  language.
- The app stands under `/app` (ADR-0071) and stays out of search engines.

### 2.7 The name, protected

- Whether the name is filed as a trade mark: `docs/LEGAL.md` §1 and §9. Nothing is filed for now.
- Every handle worth having is reserved, also on platforms the product will not use, so that nobody else can speak in
  its name. Checked on 2026-10-17 and free: YouTube, TikTok, Bluesky (where the domain itself can be the handle), a
  GitHub organisation, an npm organisation; probably Telegram. X, Instagram, Threads, LinkedIn and Reddit have to be
  checked by hand.
- One line stands in every profile and in every listing: "No token, no airdrop, no direct messages. Support only by
  email from proofofcalm.com." Names in this market attract fakes as soon as they are seen. On the site it stands
  on Contact, in that page's words.

### 2.8 What marketing may say

It presents the software and never a crypto-asset. The words are the landing page's. Never:

- a sentence that tells anyone to buy, hold or sell, or an asset's name behind a verb that orders;
- a performance figure in a title, a post or a listing;
- urgency from a price or a law: "while it is down", "before the rule changes";
- a comparison with savings, a pension or inflation;
- a promised tax result, or a claim to be the only one with dates;
- an exchange recommended, ranked or linked for reward. In a guide to its export file an exchange is named as a fact;
- the owner's own holdings, purchases or prices;
- anything about a price because it moved.

The fifth follows from law, and so does the first when it is said to one person. Of the sixth the law asks only that a
paid link says it is one (`docs/LEGAL.md` §2, lines 1, 3 and 5). The rest is how this product wants to be known.

## 3. The landing page

What stands on it, in which order, and why: `docs/UX.md` §3. What the evidence asked for, and where it went:

- 57 % of viewing time goes to what is visible without scrolling, so the first screen has the picture, one sentence and
  the button.
- People are "utterly vexed to have to enter information before they get a taste of what is in store for them", so the
  page can be tried before anything is typed, and nothing ever asks for an account.
- 66 % of Portuguese adults were the target of a money fraud in the twelve months before the survey. So the page says
  who makes it, what it costs, what leaves the device, and that there is nothing to log in to.

## 4. Channels

In this order: the owner's time goes to the first one that still needs it.

### 4.1 Search and AI answers

- **Two pages in Portuguese first, each also in English**: what to keep for the tax return, a list one can tick, which
  ends in starting a record; and one long guide, which exists to be quoted. On which day a purchase turns 365 days old
  stands in the guide's first part. A calculator for it was drawn and dropped (ADR-0074).
- **Written to be cited**: the answer in the first sentence with its date and source, facts in tables, one heading for
  each question. No page exists only to rank.
- **Words people type**, to be tested, since no volumes are known: «criptomoedas 365 dias», «mais-valias criptoativos
  IRS», «declarar cripto IRS».
- **Technical**: finished HTML, a sitemap for each language, `hreflang`, the budgets of `docs/ENGINEERING.md`, a page
  rebuilt daily because it shows dates. Every crawler is allowed, the AI ones too, on every page but the two that answer
  the question about shares and ETFs. A page is in search once its row in `apps/web/lib/site/pages.ts` says `open`, in a pull request
  the owner merges (`docs/RELEASE.md`). Google Search Console and Bing Webmaster Tools need the owner's accounts
  (`docs/OWNER-SETUP.md` §4).
- Later, and only if these two bring people: more questions, as pages of the same kind.

### 4.2 The forum and the subreddit

The Portuguese investor forum has about 1,500 members, a tax section, a crypto section and a place for members' own
projects. The owner is there as a person who makes this, and says so each time.

- On keeping records and on what the law says in general. **Never on a poster's own case**: that may be legal
  consultation, which is a crime to give without the right to (`docs/LEGAL.md` §2, line 4). "The guide has the rule and
  its source" is an answer; "you can sell in March" is not.
- Never a link without an answer, never a paid post, never a second account.
- The tool is shown once, with the moderators' leave, as a request for criticism.

### 4.3 Creators

Two or three Portuguese voices on personal finance, asked in March. They get a page worth showing and a record whose
amounts can be hidden for a video. No fee, no share of sales, no script. None of those found so far covers crypto, so
the way in is keeping records for the tax season and never the asset.

### 4.4 Hacker News

One launch, in English, with the code public, on a day when the owner can answer for hours. The title is a sentence by a
person and not a product's name: the same simulator had 9 points under its name and 479 nine days later as a story. A
lottery ticket, and cheap.

### 4.5 Two emails a year

One before the season, one in December, for whoever asked. Nothing else is ever sent to that list. The field opens only
with a provider, a consent text and its lines in the privacy notice (`docs/LEGAL.md` §9).

### 4.6 App stores, later

Only with a legal entity and with features that need a native app (ADR-0070 item 4). A listing's pictures show the
strip and a purchase's page, on sample data that is named as such. No UK storefront
(ADR-0029).

## 5. What it does not do, and why

| Not done | Why |
|---|---|
| Paid advertising | A sale leaves about EUR 29.50, and few clicks become people who keep a record. Google also asks exchanges and wallets for a licence before they advertise in the EU and does not say where a record falls |
| Affiliate links, paid placements, a revenue share | None at launch, and never an exchange's (`docs/PRODUCT.md` §6) |
| Referral rewards, giveaways, countdowns, "limited" offers | Pressure, and a poor way to meet people who want calm |
| Calculators in English | Exchanges and tax vendors own those searches |
| Product Hunt | Small, unreliable, and the wrong people |
| Germany | Its rule may end, the field is full, and nobody here can judge the copy |
| A post when prices move | It is what everybody else does |
| Support in direct messages, Telegram or Discord | That is where the impostors are |
| Marketing to the United Kingdom | ADR-0029 |

## 6. What is counted

By ADR-0063's method: at the server, by path and day, with no identifier, no cookie and no script.

| Count | What it tells | What it cannot tell |
|---|---|---|
| Opens of the landing page, Pricing, What to keep and the guide, in each language | Whether a page is found, and which one | People from search engines: a trend, never a verdict |
| Requests for the day's closes that are answered with yesterday's close | On about how many devices the app was opened that day after the closes were out (`docs/PRODUCT.md` §8). It is read, and nothing is built to push it up | Who, how often, or with what in it |
| Opens of the two links under "Do you also hold shares or ETFs?" | Whether the record should widen | Who answered twice |
| Clicks and search terms, from the owner's search consoles | What people looked for | What they did next |
| Sign-ups for the two emails; sales | Interest that lasts, and money | – |

A count that needs an identifier is not made. Whether the counts at the server need consent is open, and the owner
weighs it before the first public page (`docs/LEGAL.md` §9, L1). A page is counted from the
day it is built. The weekly report (`tools/counts/report.ts`) prints the last seven days and each month's average a day,
by page and language, and says that crawlers are in the numbers and that visits from the United Kingdom may be.

## 7. Open with the owner

1. The handles to reserve, and whether any account besides the forum and the subreddit is run at all.
2. The email provider, before the field for the two emails opens.
3. Who the creators are.
4. The day of the launch on Hacker News.
