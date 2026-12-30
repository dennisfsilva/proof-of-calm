# ADR-0072: A record without a plan: what it stores and what its figures count

Status: Accepted · Date: 2026-12-27 · Deciders: the re-plan's session, on the points ADR-0067 left to it (#932) · Supersedes in part ADR-0012 (the second currency), ADR-0053 (one currency per plan; now per record), ADR-0054 (what a network fee does to the average price) and ADR-0056 (an amount never holds a fee)

## Context

- A person who writes down purchases has no plan (ADR-0067 item 8). Today a plan is the root: the country, the currency
  and the coins live in it, and without one the app shows its set-up.
- The approved form asks for one figure, what left the account. Stored amounts leave the fee out, and an import keeps it
  beside the amount (ADR-0056).
- "Invested" counts every purchase ever made, sold ones too, and the average divides by the units bought
  (`docs/DOMAIN.md` §3.6). ADR-0067 item 7 changed what both words mean and left the arithmetic open.
- A build that meets a row of a later version leaves it alone and says so (ADR-0019). One that meets a later version of
  the database cannot open it at all.
- M3's record files are on people's disks. Each holds an ended plan that nobody set.

## Options considered

1. **A store of its own for the record's settings.** It needs a new version of the database, so going back one
   deployment would lock a person out.
2. **An invisible plan**, as M3's files have. Every reader has to know that this plan is none.
3. **A mark on each entry that says whether its fee is inside.** Old entries lack it, and it would change no figure.
4. **The record in the plan's row, at its next version, with the plan as a part that may be missing.** Chosen.

## Decision

### What is stored

1. **One row for the record**, in the `plans` store under the same key, payload version 5. It holds the country with the
   version of its rules that the person last saw, the currency, the coins in use with their price ids, the plan or
   none, what an older plan held (item 5), what an import asked and nobody has answered yet (item 8), and the stamps.
   The database's version does not rise. Loading and looking rewrite nothing; the row becomes version 5 with the first
   change. The schema is `docs/DOMAIN.md` §2.1's.
2. **The country is empty until the person has confirmed it.** Until then no date under a rule is shown, and a sale
   takes the oldest purchases first, over all places, which its page says. Once confirmed, the profile alone decides the
   rule, the order and whether places count apart. If that moves a figure, the line that confirms the country says so.
3. **One currency for the whole record**: the suggested country's until something is saved, the euro when the device
   suggests none, and fixed from the first save. Another country later asks ADR-0053's question, and only when the
   currencies differ. There is no second currency to show prices in.
4. **Any number of coins** of the catalogue. The limit of twenty was the plan's.
5. **The plan is one coin, one amount, a day from the 1st to the 28th, and a place if the person names one.** Taking it
   away leaves the record's row. An old plan becomes that when one coin alone has a share, its monthly amount is above
   zero, and it is still buying on the day it is read: not ended, its last buy day not past, no pause that covers that
   day, and none without an end still to come. Every other old plan becomes none, and Plan offers to set a new one;
   several coins are not guessed at. **The old plan stays whole inside the row** and in every backup, the person's own
   sentence included. No screen shows it.
6. **A holding rule somebody had set for themself no longer counts** (`docs/DOMAIN.md` §2.1). The profile's rule does:
   a rule of one's own beside a country's name would state the law wrongly. Where a date changes, one line says so once.
7. **The backup's version 7** holds the record and its entries. Files of versions 2 to 6 are read through the same
   function as an old row, which is given the day, and M3's record files open as a record without a plan. If the
   country in one is the generic one, it opens empty, so that the person is asked: M3's page wrote the same for "another
   country" and for no answer. Such a plan is known wherever it stands, in the file, in a planner's row it was restored
   into or in a backup of that row, because its id was worked out from the instant it was made:
   `importId('poc-page-1|plan|' + createdAt)` (`packages/core/src/export/page-file.ts`). Any other row or backup
   keeps that country, since the planner's set-up asked.
8. **Entries keep their version and their shape.** A new preference gets a new key and never a new value under an old
   one, because the build before refuses the whole row over a value it does not know. **"I'll say later"**, about coins
   that left an exchange, is no preference: the coin, the units, the day and the place stand in the record's row, so
   that a backup carries the question to another device. It goes with the answer, or with the undo of its import.

### What a purchase cost

9. **Paid is the amount plus the fee stored beside it, if there is one. What a sale brought in is its amount less that
   fee.** A person types what left the account or, for a sale, what arrived after fees; it is stored as the amount, with
   no fee. An entry that an import or the planner stored with a fee of its own keeps both figures. No table says that a
   purchase had no fee: it says "paid, fees included".
10. **Editing a purchase or a sale that has a fee of its own shows that one figure.** Left as it is, both stored
    figures stay. Changed, the fee stays and the amount takes the difference. A purchase's new figure that is not above
    its fee becomes the amount, and the fee goes.
11. **An estimate is an entry whose units came from a day's close**, marked by the source it has today (`one-tap`).
    Typing units ends it, and clearing them brings it back. The units are worked out from the close as published and
    rounded towards zero. One that is stored is never worked out again when a later close arrives.
12. **A purchase whose cost nobody knows** (ADR-0056) keeps its units and its age. It stands outside Invested, and the
    total says how many units that leaves out.

### What the figures count

13. **Invested is what was paid for the units still held.** From each purchase it used, a sale takes the part of the
    cost still in it that its units are of the units still in it at that moment. What has left a purchase is added up
    exactly and shown rounded, half to even, to the cent, or to the paid figure's own last digit when it has more. A
    sale's figure is the difference between two such totals. So the parts add up to the whole, and nothing that follows
    a sale changes its figure. For a purchase without a fee of its own, and with no network fee before the sale, this is
    the split of the tax-year file. What the sale brought in stands with the sale.
14. **A network fee takes units and no cost.** What was paid stays with the units that remain, so a transfer leaves
    Invested alone, and a later sale of them carries it whole. One unit was bought for €100 and half of it sold, which
    took €50; a transfer then pays 0.1 units as its fee, and €50 stands behind the 0.4 units left. When a fee takes the
    last units of a purchase, what was paid for it, less what has left it as shown, passes to the next purchase of known
    cost that the transfer moved; without one, to the oldest of that coin still held whose cost is known; without that,
    it leaves Invested, and the total names it. **Units that no purchase covered on their day carry no cost either, a
    sale's like a fee's.** They come off the oldest units left at the end, as built, and what was paid for those stays
    in the record in the same way. One unit was bought for €100, two were sold, and three were bought later for €600:
    the sale took €100 and always will have, and €600 stands behind the two units left.
15. **The average price is Invested divided by the units held** whose cost is known. It is the price at which value
    equals what was invested, so it rises a little after a network fee.
16. **The tax-year file keeps its own arithmetic** (ADR-0014), which follows a country's law and not this screen. Its
    header says that an amount without a separate fee may hold one.
17. **A sale or a transfer typed by hand is refused when its place held too few units that day**, with the number it
    held. Units whose place nobody named count for every place. Imports and restored files stay tolerant, as built.

### Where a price comes from

18. **One close a day.** The first time the app is opened on a day (UTC) it asks for one small file with the newest
    close of every coin and the date of each. That request is counted (ADR-0070 item 7). While the newest close on the
    device is older than yesterday's, it asks again, at most once an hour, at an address that is not counted: the closes
    are published in the morning, and whoever opens the app before that would otherwise keep an old price all day. The
    device keeps the closes in its `prices` store, under keys of their own, with the day of the last counted request;
    each coin's series of closes, once a chart has needed it, stands beside them, and never in `history`, which the
    planner clears of whatever is older than 24 hours. That limit is CoinGecko's and does not hold for them. Delete
    everything clears them all, so a device that is emptied and opened again on the same day counts twice; that is
    accepted. The worker keeps no copy. The landing page and every sample carry their own closes and never ask.

## Consequences

- **The new figures are new functions beside the old ones.** What the planner calls keeps its signature and its results
  until the planner is deleted (ADR-0071 item 7), because its browser tests compare its Invested with the prototype's.
- About 70 files read the plan today. Those the new app shares learn to read the record as well; the others leave with
  the planner. `docs/DOMAIN.md` §2, §3.6, §3.13 and §12 change with the code. The golden files stay, and once the planner
  is gone the golden tests compare the prototype's figures with a sum over all purchases.
- Invested now depends on the country wherever something was sold, because the profile decides which purchases a sale
  takes.
- "Take the plan away" and "delete the row" are two different acts, and the old call does the second. Restore has to
  ask whether a record is there, not whether a plan is.
- `docs/PRODUCT.md` §5 and §8 and the privacy notice get the second request's words in the pull request that builds it.
- An old plan of several coins has no reminder until its owner sets one. Nobody but the owner of this repository is
  known to have such a plan.
- The new app writes all of this from its first day, into its trial database (ADR-0071 item 6).

## Disagreement

None. The storage report of 2026-12-27 proposed a plan that holds a list of coins, so that an old one could be carried
over whole. The approved screen draws one coin, so a list would have asked for a screen nobody has seen.

## Corrections recorded on 2026-12-28

- **Item 18, what the device keeps.** Not "the day of the last counted request". A day kept only so that the server can
  count is storing for our own purpose (`docs/LEGAL.md` §9, L1). The app keeps the time of its last answered request for
  closes, which it needs anyway to ask at most once an hour, and a request is the day's first when that time lies on an
  earlier day (UTC). A request that got no answer leaves the time as it was, so the next one is still the first. Whether
  this time may also decide which of the two addresses is asked is weighed in §9 before the session that builds the
  request.

## Corrections recorded on 2026-12-29

- **Item 18, one address and what is counted.** This answers what the entry of 2026-12-28 left open: the app asks at one
  address and not at two. It asks when it is opened and its newest close is older than yesterday's, at most once an
  hour, and it stops for that day (UTC) once it has yesterday's close. The time of its last answered request serves only
  to keep to that hour. The server counts a request only when the file it sends back already holds yesterday's close. It
  knows that from its own file and the day, and of the request it reads the method and the path and nothing more. So a
  device counts once a day at most, but for rare cases such as an answer lost on the way or a device that was emptied.
- **One test for "yesterday's close".** The app and the server use the same one: the same file, the same coins, the same
  day (UTC).
- **The app's rule for asking is what the prices need.** It is never tuned so that the count comes out right: then the
  kept close would serve the count, and that needs consent on our own reading.
- **What is missed.** A device opened only before yesterday's close was out, and every open of a day on which it never
  came. A day on which the closes reached `main` after 12:00 UTC, or not at all, is left out of the average
  (`docs/PRODUCT.md` §8). The hour is that of the merge, not the one at which the commit was written:
  `git log --format=%cd -- packages/data/prices`. Since 17 December 2026 it has been between 06:37 and 08:31 UTC.
- **Consent.** An address picked by a time the device keeps would need it, on our own reading
  (`docs/research/legal-counts-2026-12.md`, question 2). Whether counting a request that a script sends needs it at all
  stays open in `docs/LEGAL.md` §9 (L1).
- **Consequences, the second request's words.** There is no second request. `docs/PRODUCT.md` §5 and §8 say the new rule
  since this day; the privacy notice gets its words in the pull request that builds the request.
- **Item 14, a fee that empties more than one purchase.** "The next purchase of known cost that the transfer moved" is
  the first one, in the order the transfer took them, of which units arrived. A purchase the same fee empties is passed
  over. What was left in each of them goes to the same purchase.
- **Item 13, a finer cost that reaches a purchase already partly sold.** When what arrives has more decimals than the
  purchase's figures, its later sales are rounded to those. What was shown before stays, and no part is below zero.
- **Item 14, units nobody covered that empty a purchase.** They come off at the end, after every entry. What was paid
  for that purchase goes to the oldest one still held whose cost is known. Without one it leaves Invested, and the total
  names it.

## Corrections recorded on 2026-12-30

- **Item 9, rounded to the cent.** The amount plus the fee, and a sale's amount less its fee, are rounded to the cent,
  half to even, before anything is worked out from them. An import can store four decimals, and figures that were each
  rounded only when written did not add up on the screen (#973, #979).
- **Item 10, the one figure the form shows** is this rounded one. Left as it is, both stored figures stay with all their
  decimals.
- **Item 13, no figure finer than the cent.** What was paid is rounded first, so "or to the paid figure's own last digit
  when it has more" no longer holds, nor does the entry of 2026-12-29 on a finer cost that reaches a purchase already
  partly sold. Where a stored amount is finer than a cent, a sale's part can differ from that of the tax-year file, which
  keeps the stored digits.
