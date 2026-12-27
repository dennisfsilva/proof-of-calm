# ADR-0068: The record is free, and Plus is bought once

Status: Accepted · Date: 2026-12-27 · Deciders: owner (the offer on 2026-12-25; the whole design reference on 2026-12-27); the rework's session (no themes in Plus, on 2026-12-27, a choice the owner left to it; #932) · Supersedes ADR-0060 item 9 (money) and the price offers of its item 4 · Supersedes in part ADR-0010 (what Plus holds, its price and its date), ADR-0030 (sync first and its encryption later), ADR-0038 (charging without a merchant of record), ADR-0039 (what Plus keeps) and ADR-0041 (the price)

## Context

- Tracking is free everywhere. Three paid things are accepted: a document for somebody else, depth such as a
  preview of a sale, and sync (`docs/research/product-rework-2026-12.md`). Locking what a person typed is what
  draws anger.
- Yearly plans in this kind of app lose most buyers at the first renewal. "Not used enough" is the first reason,
  and this product is honestly opened about once a month.
- The first proposal was a statement for the tax annexes at EUR 19 a year and Plus at EUR 79 with every year's
  statement. Two agents, one arguing against the new direction and one for the old, landed on it independently:
  nobody had scoped it, it would be built last, tools sell it at EUR 0 to 25, "every year" sold once is a duty
  without an end, and it is where the law on legal consultation is under most strain.
- The odds, one researcher's judgement from base rates: a crypto-only record reaches EUR 20,000 a year within
  three years with about 10 to 15 % likelihood and EUR 100,000 with 1 to 2 %. At EUR 39 a sale leaves about EUR
  29.50 after VAT and fees, so EUR 20,000 is about 680 sales a year.

## Options considered

1. **A subscription** at EUR 39 a year, or EUR 99 once, the pricing researcher's choice. Rejected for the
   launch: the product's rhythm does not carry a renewal.
2. **The tax statement** as the thing on sale. Waits (item 5).
3. **Paid after a trial.** Better numbers in other categories, and it would lock a record behind a payment.
4. **A learning season with one real sale.** Chosen.

## Decision

1. **Free, with no account and no limit**: the record, the strip and the chart, how long everything has been
   held, the dates, import, export, backup, a month in short, a year in review.
2. **Plus, once, about EUR 39**, holds two things and nothing else:
   - **Before you sell**: type an amount and see which purchases a sale would use and how long each has been
     held, from the person's own record. It names no gain, no tax and no better moment, and it gives no verdict;
   - **a year of the record as a document**: what happened in one year, line by line, for a folder, a bank or an
     accountant. It is not a tax form and fills in no annex.

   Neither shows a value from the price data, which Kraken and Bitstamp allow in the free app and not yet in a
   paid part (ADR-0036). Units that were estimated from a close stand there without their euros, or not at all,
   because one divided by the other gives the close back.
3. **On sale from about May 2027, when the owner's gates are clear**: a legal form that can invoice and an
   address, a merchant of record's written yes, the price-data terms for a paid product (ADR-0036), and a read
   of the seller's duties under ADR-0062 (ADR-0069, line 7). Until then the pricing page says that nothing can
   be bought. One read is due earlier, **before the pricing page is public**: whether "Before you sell", paid
   and built on one person's record, touches legal consultation in Portugal. Advertising such consultation
   without the right to give it is an offence of its own there (Lei n.º 10/2024, art. 12.º, n.º 1). Until the read
   is clear, Pricing names the document alone.
4. **Portugal only at first** for "Before you sell".
5. **The statement for the tax annexes waits** for a legal read and for evidence that people want it. ADR-0014's
   "never computes a tax bill" stands until a new record replaces it for a country.
6. **Encrypted sync comes later, for a yearly fee**, because it is the one part that costs money every year. It is
   encrypted on the device from its first release, so nobody else can read what it stores.
7. **Never**: locking anything a person entered; an affiliate link of an exchange. **Not at launch**: a
   subscription, any affiliate link. One labelled tax-report partner is a later decision of the owner.
8. **One real pricing page** replaces the counted doors and the price page whose offer changed by the week. The
   counts per page stay as measurement (ADR-0070).

## Consequences

- The pricing page says "What is free stays free, and nothing that was typed in is ever locked away." That is a
  promise a buyer may rely on, so charging for the record itself is closed from the day the page is public.
- Plus sold once has to be kept in working order for as long as it is supplied, or for as long as a buyer may
  reasonably expect (Directive (EU) 2019/770, Art. 8(2), both cases). That is why it holds no figure that changes
  with a tax law.
- There are no colours to buy: the shades are the key that the line under the strip explains, and a set that
  somebody needs in order to see the picture may not cost money. What was sold once can never be withdrawn; it
  can always be added later.
- ADR-0038's comparison of merchants is out of date: Lemon Squeezy takes no new sellers and stops on 31 March
  2027, and none says in public that it takes a crypto record. The written question to Paddle and Stripe is the
  owner's step.
- Two questions on the price data are the owner's to put to Kraken and Bitstamp: before the site is public,
  whether the sample on the landing page is covered by what they allowed; before the first sale, whether the free
  part still counts as non-commercial beside a paid one (ADR-0036).
- `docs/PRODUCT.md` holds the current text of the offer.

## Disagreement

None. The price is a guess that the first season tests.
