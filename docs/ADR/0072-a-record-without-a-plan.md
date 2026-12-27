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
   none, what an older plan held (item 5), and the stamps. The database's version does not rise. Loading rewrites
   nothing; the row becomes version 5 with the first change. The schema is `docs/DOMAIN.md` §2.1's.
2. **The country is empty until the person has confirmed it.** Until then no date under a rule is shown, and a sale
   takes the oldest purchases first, over all places, which its page says. Once confirmed, the profile alone decides the
   rule, the order and whether places count apart. If that moves a figure, the line that confirms the country says so.
3. **One currency for the whole record**: the suggested country's until something is saved, the euro when the device
   suggests none, and fixed from the first save. Another country later asks ADR-0053's question, and only when the
   currencies differ. There is no second currency to show prices in.
4. **Any number of coins** of the catalogue. The limit of twenty was the plan's.
5. **The plan is one coin, one amount, a day from the 1st to the 28th, and a place if the person names one.** Taking it
   away leaves the record's row. An old plan with one coin becomes that; one whose buying has ended becomes none; one
   with several coins is not guessed at, and Plan offers to set a new one. **The old plan stays whole inside the row**
   and in every backup, the person's own sentence included. No screen shows it.
6. **A holding rule somebody had set for themself no longer counts** (`docs/DOMAIN.md` §2.1). The profile's rule does:
   a rule of one's own beside a country's name would state the law wrongly. Where a date changes, one line says so once.
7. **The backup's version 7** holds the record and its entries. Files of versions 2 to 6 are read through the same
   function as an old row, and M3's record files open as a record without a plan.
8. **Entries keep their version and their shape.** A new preference gets a new key and never a new value under an old
   one, because the build before refuses the whole row over a value it does not know.

### What a purchase cost

9. **Paid is the amount plus the fee stored beside it, if there is one.** A person types what left the account; it is
   stored as the amount, with no fee. An imported purchase keeps both figures as its file has them. No table says that
   a purchase had no fee: it says "paid, fees included".
10. **Editing an imported purchase shows the sum.** Left as it is, both figures stay. Changed, the fee stays and the
    amount takes the difference.
11. **An estimate is an entry whose units came from a day's close**, marked by the source it has today (`one-tap`).
    Typing units ends it, and clearing them brings it back. The units are worked out from the close as published and
    rounded towards zero. One that is stored is never worked out again when a later close arrives.
12. **A purchase whose cost nobody knows** (ADR-0056) keeps its units and its age. It stands outside Invested, and the
    total says how many units that leaves out.

### What the figures count

13. **Invested is what was paid for the units still held.** A sale takes with it its share of each purchase it used, by
    the split the tax-year file uses, to the cent. What the sale brought in stands with the sale.
14. **A network fee takes units and no cost.** What was paid stays with the units that remain, so a transfer leaves
    Invested alone, and a later sale of them carries it whole. When a fee takes the last unit of a purchase, its cost
    passes to the next purchase the same transfer moved.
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
    worker keeps no copy. The landing page and every sample carry their own closes and never ask.

## Consequences

- About 70 files that read the plan read the record. `docs/DOMAIN.md` §2, §3.6, §3.13 and §12 change with the code. The
  golden files stay, and the golden tests compare the prototype's figures with a sum over all purchases.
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
