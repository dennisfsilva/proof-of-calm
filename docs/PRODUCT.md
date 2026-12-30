# Product

What Proof of Calm is, for whom, what it does and leaves out, what it sells, when, and how its first season is read.
This page owns those facts. The voice, the words and the look are in `docs/BRAND.md`, the screens and flows in
`docs/UX.md`, the law in `docs/LEGAL.md`. Why each thing is so: ADR-0065, ADR-0068 and ADR-0070, with the evidence in
`docs/research/product-rework-2026-12.md`.

**State on 2026-12-27.** This page describes what is being built. What runs today is the planner of M2 and the public
record page of M3; the documents that say "as built" describe those. The approved screens are in
`docs/design-reference/`, and `docs/ROADMAP.md` puts the work in order.

## 1. What it is

**A private long-view tracker for crypto that people buy to hold.** Every purchase in one place: what was invested
against what it is worth, and how long each one has been held.

- **A tracker by structure**, so that a stranger knows at a glance what it is: Home, Holdings, Transactions, Plan.
- **Time is its signature.** Other tools lead with the day's change. This one shows how long each purchase has been
  held, the one number that only goes up.
- **The record that stays is what every text leads with**: on the person's own device, with no account, from one year to
  the next, across every exchange and wallet.
- **Calm is how it behaves**, and never what it promises: one price a day, nothing that blinks, the same picture on the
  worst day as on the best.

Never claimed, because it is not true:

- that no other tool shows holding dates. One Portuguese tax tool does, for EUR 25, from files it keeps nowhere;
- an import for a file it does not read. It reads two today, Kraken's and Trade Republic's;
- that it prepares, fills in or checks a tax return.

## 2. Who it is for

**First, a person in Portugal who buys crypto to keep it.** They put in a little money most months, or now and then, at
one or two exchanges. Some have moved coins to a wallet of their own. They seldom sell. They look when something reminds
them, and once a year somebody asks for dates they never wrote down. Which purchase the 365 days count from is a known
question: "É a 1ª entrada que conta para os 365 dias?" is a chapter of its own in a video on crypto tax that a
Portuguese forum links to. Most hold little: 54 % of the euro area's holders had under EUR 1,000 in November 2024. They
read Portuguese or English. This picture comes from surveys, forums and reviews. No holder has been asked yet.

**English serves everyone else.** Two languages, and no third until a new decision.

| Where the person lives | What they get |
|---|---|
| Portugal | Everything, with the 365-day rule, its conditions and its source |
| Germany | The record, and dates under § 23 EStG for purchases up to 31 December 2026. A later purchase shows its date marked as depending on a law not yet made. Not a launch market |
| Another country whose holding rule has been read | The record, with that rule |
| A country without such a rule | The record with the age of every purchase, and no rule's date anywhere |
| The United Kingdom | One plain page and the legal pages (ADR-0029). Being wrong there is a crime, so it stays shut until it is read |

The rules themselves: `docs/JURISDICTIONS.md`.

**Not for** people who trade, who want news, alerts or green and red, who need a live link to their exchange, who want
their tax return done, or who stake, lend, collect NFTs or use leverage. The landing page names the main things that are
missing, so that they find out before they begin.

## 3. What people use it for

| The moment | What they want | What it does |
|---|---|---|
| "I just bought some." | To write it down in half a minute | Add: what was paid, which coin, which day. The units are worked out from that day's close until the real figure is typed |
| "How do I stand?" | One honest answer | One sentence: what it is worth, and how much less or more that is than what was invested, in euros and percent |
| "How long have I had these?" | The age and the dates of each | The strip, a list led by each purchase's age, and the day it turns 365 days old, where a country counts the days |
| "My accountant is asking." | The dates, in a file | Export, free. A year as a clean document, in Plus |
| "I am thinking of selling." | To see which purchases a sale would take, before it happens | Before you sell, in Plus |
| "I have years of this at Kraken." | Not to type it all | Import: read on the device, looked at before it is added, undone in one step |
| "I have a new phone." | Not to lose anything | Back up, Restore, Move to another device |
| "It is December." | A look back worth having | A month in short, a year in review, and a picture to show that holds no amounts |

The reason to come back is a date or an act of one's own, and never the price: the buy day, a purchase just made, the end
of a month or a year.

## 4. What is in, and what is out

**In, and free**: every purchase, sale and transfer; the strip, the chart and the table; the age of each
purchase, its lines year by year and its rule's date; import, export and backup; a plan, which is a reminder the person
sets; a month in short and a year in review; a theme, two languages, and a switch that hides every amount. All of it
offline and without an account.

**Out, by choice.** The law asks for almost none of this. It is what the product thinks of its trade:

| Left out | Why |
|---|---|
| News, a sentiment gauge, market movers | They are about other people's money, and they are everywhere already |
| Price alerts, an intraday view, a live price | "Your phone has enough to say." When Israel stopped its retirement funds from leading with short-term returns, trading fell by about 30 % |
| Points, levels, streaks, collectibles, leaderboards, a social feed, a party for a purchase | Regulators' experiments tie several of them to more trading, and none of them keeps a better record. A level to reach, or a reward for holding on, would also push one person to hold (`docs/LEGAL.md` §2, line 1) |
| A birthday for each purchase: a line on the day, a list of the days ahead | Whoever buys on the same day of every month would read the same line every month (ADR-0073) |
| A chat | Somebody would ask it about their taxes or their next purchase, and it may answer neither (`docs/LEGAL.md` §2) |
| A forecast, a goal with a finish line | The first is a guess. The second makes holding a target, and it is the person's business |
| Exchange logins and keys, wallet addresses | None of our business, and nothing to steal |
| Several portfolios, NFTs, staking, DeFi, leverage | Another product. One person, one record |

Three words are narrower than they sound. An **alert** is about a price: a reminder somebody set and the dates of their
own purchases are in. A **badge** is a point, a level or a collectible: the shade and the dated line that a purchase
gets with each year are in. **Social** is a feed or a ranking: a picture that a person chooses to show is in.

This list is a judgement and can change with one, brought to the owner as a rendered screen with its reason. The lines
that come from law cannot (`docs/LEGAL.md` §2).

**The landing page says it with a smile**: "Price alerts. Your phone has enough to say. News, market movers and rewards
for opening it every day: they will find you anyway. And your exchange login, which is none of our business."

## 5. The privacy promise

A promise, kept in code and checked by tests (ADR-0028, ADR-0039, `docs/SECURITY.md`):

- the record lives on the device; nobody else has a copy, and so nobody else can bring it back;
- no account, no cookie that needs consent, no third-party script, no analytics kit, no exchange login, no wallet
  address;
- three things reach the server: the app's requests for prices (the newest close of every coin, at most once an hour
  until it has yesterday's, and a coin's own history when it is first needed; never an amount), the requests for public
  pages, and a short report when a browser blocks something on a page (what it blocked, and nothing else);
- counted, by day and with nothing that says who it was: how often each of the main public pages is opened, the answers
  to one question (§8), and how often the small daily file is sent with yesterday's close in it, which tells on about
  how many devices the app was opened;
- the host receives the internet address of every request, as every website's does. The landing page and About say what
  matters of this in three sentences, and the privacy notice says all of it;
- a file that is imported is read on the device and goes nowhere.

What the product says about this must be the whole truth (`docs/LEGAL.md` §2, line 6). When something new leaves the
device, the words change in the same pull request.

## 6. The offer

**The record is free. Plus is bought once.**

| | Free | Plus |
|---|---|---|
| Price | nothing | about EUR 39 with tax, once. One exact price from the day it can be bought |
| What | Everything in §4 | **Before you sell**: type an amount and see which purchases a sale would take, and how old each one is. **A year of the record as a document**: one year, line by line, for a folder, a bank or an accountant |
| Where | Everywhere but the United Kingdom | The document everywhere the merchant sells; "Before you sell" in Portugal only at first |

- **What Plus never does.** It names no gain, no tax and no better moment to sell. It fills in no tax form. It has no
  extra colours: the shades are the key to the picture, and somebody who needs others to see it may not have to pay.
- **Plus shows no value taken from the price data** until Kraken and Bitstamp have said that a paid product may
  (ADR-0036). Units estimated from a close stand there without their euros, because one divided by the other gives the
  price back.
- **On sale from about May 2027, and not before all of this is true**: a legal form that can invoice, an address, a
  merchant of record's yes in writing, the price-data answer, and a read of the law on the seller's duties (ADR-0068).
  Until then the pricing page says "Not on sale yet. Nothing here can be bought today."
- **One question is weighed before the pricing page is public**: whether "Before you sell", paid and built on one
  person's record, comes near legal consultation in Portugal, which it is an offence even to advertise there. The read
  of 29 December 2026 left it open (`docs/LEGAL.md` §9). Until it is settled, or the owner's yes to the risk stands in
  ADR-0068, Pricing names the document alone. If the answer is no, Plus is the document, and the owner decides again
  what it costs.
- **"What is free stays free, and nothing that was typed in is ever locked away."** From the day that sentence is public
  it is a promise a person may rely on. Nobody charges for the record itself after that.

**Later, perhaps**: encrypted sync for a yearly fee, because it is the one part that costs money every year; a statement
for Portugal's tax annexes, after a read of the law and only if people ask for it.

**Never**: a link that an exchange pays for; a locked record. **Not at launch**: a subscription, any paid link. One
labelled partner for tax reports is a later decision of the owner.

**The arithmetic, so that nobody plans on a wish.** A sale at EUR 39 leaves about EUR 29.50 after tax and fees. EUR
20,000 a year is about 680 sales, EUR 100,000 about 3,400. One researcher's odds for a crypto-only record within three
years: 10 to 15 % for the first figure, 1 to 2 % for the second. The aim is a side project that pays for itself, until
the figures of §8 say more.

## 7. The calendar

| By | What | Who can hold it up |
|---|---|---|
| January 2027 for an early opening, February at the latest | For the public site: an address that is not a home, a mailbox that works, the paid hosting plan. For the sale in May: the legal form, which does not hold up the site (`docs/LEGAL.md` §7) | the owner alone |
| **Once it is ready**, aimed at late January to early February, by 28 February 2027 | The public site of `docs/UX.md` §3, in both languages and open to search engines: the landing page with Pricing, Help, About and the legal pages, and the two pages that are tools, what to keep and one sourced guide. The guide may follow later | the owner's steps for that day (the table at the top of `docs/OWNER-SETUP.md`), and what `docs/LEGAL.md` §9 lists to weigh before the first public page: "Before you sell" on Pricing, the chart, the counts, the address, the prices in the sample |
| **1 April 2027**, not before | The free app, finished by about the end of February. Portugal's filing season runs from 1 April to 30 June | the owner, who merges the opening |
| 31 May 2027 | Exchanges' first reports under the European rules reach the tax authority | |
| about May 2027 | Plus, if everything in §6 is true | the owner, a merchant, Kraken and Bitstamp |
| **30 June 2027** | The read (§8) | |

**The order of building**: the design system, then the public site, then the app. If time runs short the Portuguese
tools go out first and the landing page follows. Where people come from: `docs/GROWTH.md`.

## 8. How the season is read

On 30 June 2027 three questions get one answer: does it stop, go on, or widen to shares and ETFs. The figures below were
**proposed on 2026-12-27 by the session that wrote this page. The owner can change them until the first public page is
open, and nobody can after that**: a target moved in June tells nobody anything.

**The one figure that decides: opens a day.** When it is opened, the app asks for one small file with the newest close
of every coin, and once it has yesterday's close it does not ask again that day. The landing page and every sample carry
their own prices and never ask. The server counts a request when the file it sends back already holds yesterday's close
(ADR-0072 item 18, its corrections of 2026-12-29). The closes come out in the morning. So the count is the number of
devices on which the app was opened that day after they were out, with no idea whose they are, and a device opened only
before that is missed. Read: the average of June, less the owner's own. A day on which the closes reached `main` after
12:00 UTC, or not at all, is left out; the hour is that of the merge, which the repository's history holds.

| June's average | The answer | What it means |
|---|---|---|
| under 3 a day | **Stop** | Too few come back to carry a second season. No new feature. The pages and the app stay online while they cost little. Plus is not put on sale or, if it already is, is sold to nobody new; whoever bought it keeps it in working order (ADR-0068) |
| from 3 to under 10 a day | **One more season**, with one thing changed and named beforehand | Something works. More features are not the answer |
| 10 a day or more | **Go on** | Between a hundred and three hundred people keep a record. The next season is planned |
| 10 a day or more, and at least half of 100 or more answers say yes | **Widen** | The people who came also hold shares or ETFs, and a record without them is half a record |

- **It counts devices that come back, and it is no target.** A device counts once a day at most, however often it is
  opened. Nothing is built to raise the number for one person: the reasons to come back are those of §3, and they stay
  few.
- **How opens become people**: a person who keeps a record opens it between once a month, which is what ADR-0068 reckons
  with, and three times (a buy day, a purchase, a look). So 10 a day is between a hundred and three hundred people, and
  3 a day between thirty and ninety. The old gate drew its line at thirty (150 records, one in five kept). This is an
  estimate, and the only one here.
- **The daily file is there for the app's sake**: it saves loading every coin's history again, and it says nothing about
  the coins a person holds. In December 2026 the owner said no to a request path that existed only in order to count
  (ADR-0063). This one is the prices themselves, and it is weighed again with the other counts before the first public
  page (`docs/LEGAL.md` §9, L1). If the answer is no, nothing here decides by itself, and the owner judges from the
  trend of page opens and from what people write.
- **The question about shares and ETFs** stands at the foot of What to keep and of the guide, in Portuguese, from each
  one's first day, with a link for each answer, and only the links are counted. The market for shares and ETFs is larger
  whatever people answer; the question tells whether the same people and the same pages would reach it. Fewer than 100
  answers settle nothing, and the question waits for the next read.
- **Read beside it, deciding nothing alone**: opens of the main public pages (search engines are in them), people on the
  email list, sales of Plus, which will have been possible for weeks at most, and what people write.
- **The day stands, as the owner decided.** If the app has been open for less than eight weeks by then, June's average
  settles nothing. The read says so, and the owner decides about the autumn without it.

By the same day the owner writes down whether this is a business or a hobby.

## 9. What gets added

Something is built when one of these is true:

1. it makes a person's record more exact, or easier to keep, check or carry;
2. it makes the product clearer, or more of a pleasure to open;
3. it helps a stranger understand the product and trust it;
4. real people asked for it.

In doubt it is shown rendered, and a fresh reader who knows none of these documents is asked whether a person would want
it. What is still in doubt after that is left out. New work stays neutral about the kind of asset where that costs
nothing.

**Before a day of work goes into it**: does it need an account, a server, a third party, or a figure somebody files with
the tax office? Each of those changes what this product is, and the owner decides it.

## 10. What stays under it

The engine was never the trouble: exact decimal arithmetic, purchases as lots, the holding rules with their sources, the
file readers, one closing price a day, storage on the device, an app that works offline, and the tests that hold all of
it. `docs/DOMAIN.md`, `docs/JURISDICTIONS.md`, `docs/ARCHITECTURE.md`, `docs/ENGINEERING.md` and `docs/SECURITY.md` own
those. A new screen is a new face on the same arithmetic, with one change: what "Invested" and the average price count
(ADR-0067 item 7).

## 11. Rejected, with the reason

| Idea | Why not |
|---|---|
| A public tool for one purchase as the whole front door (ADR-0060) | A stranger met a data-entry form. The owner refused it on sight |
| A connected portfolio tracker | Free elsewhere, needs partner agreements, and gives up the promise that is easiest to believe |
| A Portuguese tax tool | Crowded at EUR 0 to 25, each figure needs a legal read, and nobody would come back before next spring |
| Calm as the headline | It tells nobody what the thing does, and others say it already |
| Shares and ETFs from the start | The best odds the research found, and another product to build: prices, broker files, more tax rules. Decided on figures (§8) |
| A subscription at launch | A product opened a few times a month does not carry a renewal |
| Plus with every year's tax statement, for EUR 79 | A duty without an end sold once, in the place where the law is under most strain. Two reviewers who had never met found the same hole |
| Free for a while, then pay | Locks a person's own record behind a payment |
