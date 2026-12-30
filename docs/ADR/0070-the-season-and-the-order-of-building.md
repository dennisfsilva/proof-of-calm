# ADR-0070: Public pages by the end of February, the free app by April, and a read on 30 June 2027

Status: Accepted; superseded in part by ADR-0074 (the calculator among the pages of 28 February) · Date: 2026-12-27 · Deciders: owner (the calendar and the channels on 2026-12-25; how the maker is named, changed on 2026-12-27); the rework's session (item 7, what is counted and the ping that waits; item 9, the rule for adding anything; #932) · Supersedes ADR-0064 (nothing shared before M4's launch), ADR-0060 items 2 to 4 and 11 (the order, the gate, the counted doors, what was frozen) and ADR-0041 (the release order and the channels) · Supersedes in part ADR-0002 (when store apps come), ADR-0039 (the doors as the condition for connections), ADR-0061 items 1 to 3 and 7 (two more doors, the hosting, the ping, the rule for adding anything), ADR-0063 (what is counted, gate 1's numbers and report) and ADR-0045 (counted pages kept out of search)

## Context

- ADR-0064 kept everything private until the whole app was reworked. Search needs months to find a page, and
  nobody outside the owner's machine has seen the product.
- Portugal's filing season runs from 1 April to 30 June 2027. It is the first for a year, 2026, on which crypto
  providers report to the tax authority under the European rules (Lei n.º 26/2026). Those reports are due by
  31 May 2027, during the season.
- Design keeps the people who come and does not bring them. The one channel with a close precedent is a set of
  pages that are tools, in the maker's own language, found in a filing season
  (`docs/research/product-rework-2026-12.md`).
- Some steps are the owner's alone, and no session can shorten them.

## Options considered

1. **The whole app first** (ADR-0064). It misses the season, and with it a year.
2. **A season that sells a tax statement.** Set aside with that statement (ADR-0068).
3. **A learning season**: public pages first, then the free app, then one real sale when the gates clear.
   Chosen.

## Decision

1. **The calendar.**
   | By | What |
   |---|---|
   | 28 February 2027 | The landing page and the Portuguese pages that are tools (the holding-date calculator, what to keep, one sourced guide), in Portuguese and English, public and open to search engines |
   | 1 April 2027 | The free app |
   | about May 2027 | Plus on sale, if the gates are clear (ADR-0068) |
   | 30 June 2027 | The read (item 6) |
2. **The order of building**: the design system from the approved reference, then the public site, then the app.
   The re-plan (`/crew:roadmap`) cuts it into sessions. ADR-0061's stop at twice the planned sessions stands.
3. **The owner's steps, in January and February**: an address that is not a home, a mailbox that works, the
   legal form, the hosting plan (Vercel Pro from the day the site is public, since Hobby is for non-commercial
   use). Before the sign-up for the two emails a year goes live: the email provider's account, with the sending
   domain set up. Before any charge: a merchant of record's written yes and the price-data terms. Nothing
   recurring is paid for before the public site needs it. Until the first public page, the page of M3 stays online
   as it is, shared with nobody and out of search engines, with the gaps that ADR-0064 accepted (no paid hosting,
   no identity, no mailbox). On the day the first page is public, all of that is in place.
4. **Channels, in order**: those Portuguese pages; membership of the Portuguese investor forum and subreddit,
   always as the maker, on the record and the tax angle only, and never on a poster's own case; two or three
   Portuguese creators, with amounts hidden for their videos; one launch on Hacker News in English with the code
   public. Left alone: more English calculators, Product Hunt, Germany, paid advertising. App stores only with a
   legal entity and features that need a native app. Marketing promotes the software, never a crypto-asset.
5. **Who makes it.** The landing page says that one person makes the product, without a name, and links to
   About. About names the maker by first name, without a photo or a town. The legal notice carries what the law
   asks (ADR-0069, line 7).
6. **The read on 30 June 2027** answers three questions: does it stop, go on as it is, or widen to shares and
   ETFs. The figures that mean each are written in `docs/PRODUCT.md` before the first page is public and are not
   changed after that. By the same day the owner writes whether the product is a business or a hobby (ADR-0061
   item 8).
7. **What is counted**, by ADR-0063's method and with no identifier: opens per day of the landing page, Pricing
   and each tool page and guide, in each language; the app's one request a day for the newest prices, which
   shows on how many devices it was opened; people on the email list; sales; and one question on the Portuguese
   pages from the first day, who also holds shares or ETFs, with one link for each answer. This method cannot
   tell a search engine's visit from a person's, so page opens are read as a trend and decide nothing alone. The
   opt-in monthly ping waits: the approved Settings has no switch for it, and it is built only if the read cannot
   be made without it.
8. **A person sees it before a document records it.** A change of look, order or words is shown to the owner
   rendered first. Every design check has one fresh reader whose only question is whether a person would want
   this.
9. **What gets added**, in place of ADR-0061 item 7. Something is built when one of these is true: it makes a
   person's record more exact, or easier to keep, check or carry; it makes the product clearer, or more of a
   pleasure to open; it helps a stranger understand the product and trust it; real people asked for it. In doubt
   it is shown rendered and a fresh reader is asked (item 8). What is still in doubt after that is left out.

## Consequences

- Gate 1 (four weeks, 150 records, one in five kept, 25 opens of the price page) is history, and so are the
  counted doors. The page of M3 and its counts stay as built until the public site replaces them.
- What is counted changes, so the open question whether such a count needs consent (`docs/LEGAL.md` §9, L1) goes
  back to the owner before the first public page.
- `docs/ROADMAP.md` gets a dated line at M4. Its open sessions (#874 to #889) are re-planned and not run as
  written.
- `docs/GROWTH.md` is rewritten short around this record. `docs/RELEASE.md`'s launch list still holds each paid
  or account item; what is due with the public site now comes first.
- The read on "Before you sell" (ADR-0068, item 3) is due by the same 28 February, because Pricing names it.
- Two months for a design system and a public site in two languages is short. If it slips, the Portuguese tool
  pages go first, and the landing page follows them.

## Disagreement

None on the order. The session recommended showing the two best looks to five to eight people who hold crypto
before choosing; the owner chose without it, and the sitting stays open and free of charge (ADR-0066).

## Readings

- 2026-12-27, item 3: "all of that" is what ADR-0064 had left out: paid hosting, an identity with its address, and a
  mailbox. The legal form is a step of the same two months because the sale in May waits for it. It does not hold up
  the public site: on the legal pages the owner is a private person until the product can take a payment
  (`docs/LEGAL.md` §9, Settled, 2026-12-11).
- 2026-12-29, item 7: the app's "one request a day" is now a request answered with yesterday's close. The app may ask
  more than once a day, and the count shows on about how many devices it was opened after the closes were out (ADR-0072
  item 18, its corrections of 2026-12-29).

## Corrections recorded on 2026-12-30

The owner's decision of that day, on the session's recommendation.

- **Item 1, the public site.** It opens as soon as it is ready, aimed at late January to early February 2027.
  28 February stays as the latest day. The reason is this record's own: search needs months to find a page, and a site
  that opens on 28 February has one before the season. The calendar came from the sessions' estimates, and the first
  two sessions of the build took four runs where seven were estimated.
- **Item 1, the guide.** The site does not wait for it. The guide opens when the owner has merged it, and until then no
  page leads to it or speaks of it.
- **Item 1, the app.** It opens on 1 April 2027 and not before, also if it is finished earlier, and there is no early
  version. The session had recommended to open it quietly in February, so that strangers meet it before the season. The
  owner likes the line "The app opens on 1 April 2027. No joke." and wants it to be the real day. The app is to be
  finished by about the end of February. In March the owner uses it with their own record.
- **Whom the later day loses**: strangers who would have found a fault before the season. Showing the finished app to
  five to eight people who hold crypto, which stays free of charge (ADR-0066), would make up for a part of it in March.
