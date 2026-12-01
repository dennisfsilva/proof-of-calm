# The dataset's reuse licence: the options for the owner

Research date: **2026-12-01**. Scope: which reuse licence, if any, the owner grants on the reference
closes in `packages/data/prices`. The source is issue #579: its amendments A1 and A6 and counsel's
analysis in comment 7316772448, read at main bf728f6b4. ADR-0036's Reading of 2026-12-01 owns what is
published; this file holds the options for the grant, which is the owner's to choose. Counsel is the
project's legal-review role, not a lawyer: check each point below before a grant.

## 1. The question

The dataset was published on 2026-12-01 (#673) under `packages/data/DATA-LICENSE.md`, which says the
files may be read but grants no licence for reuse yet. The question is whether the owner grants one,
and which.

## 2. Why the session left it to the owner

- The repository has no licence file: ADR-0051's Decision says the code "can be read, not reused,
  until the owner chooses one". A reuse grant on the dataset is the same act under the owner's name
  (A1).
- Counsel read `DATA-LICENSE.md` before it merged and found that a draft grant would only pre-empt
  the owner's choices on termination, the database right and the governing law, so the planned
  `needs-owner` grant branch was not built (A6). The tracker holds the choice under Needs the owner.
- M2's Done-when names the dataset, not a grant, so nothing in M2 waits for it. Publishing with no
  grant gives no reuse at all, narrower than Kraken's third yes and Bitstamp's non-commercial
  condition.

## 3. Counsel's analysis (comment 7316772448)

1. **CC BY-NC 4.0 against an approval Kraken can withdraw.** CC 4.0 licences are irrevocable
   (§2(a)(1)); Kraken's approval can be withdrawn (EEA §11.1). Kraken's third yes covered
   "non-commercial reuse that grants no right in Kraken's own data", and its answer rules out
   anything "sub-licensed" or "published as a data service". Kraken-only days are Kraken's own
   closes, so an irrevocable licence over them would grant onward rights in Kraken's data: a CC
   licence does not fit those days. Two-source means are derived figures (ADR-0036's Reading of
   2026-11-27), which fit an irrevocable grant better, but their Bitstamp half waits for Bitstamp's
   attestation, whose permission was given to Proof of Calm. CC BY-NC 4.0 fits only if the grant
   leaves out the Kraken-only days and waits for that attestation; CC's NonCommercial definition may
   not match Bitstamp's meaning. CC 4.0's direct offer (§2(a)(5)) is not sub-licensing.
2. **The EU database right.** In a price series the main right is likely the sui generis database
   right (Directive 96/9/EC art. 7; in Portugal DL 122/2000), which the owner may hold in the
   compiled dataset. A grant should license the owner's own database right by name on the same
   non-commercial terms, license no exchange's right or data, and say whether extraction and
   re-utilisation of substantial parts are covered.
3. **A short non-commercial grant, if CC does not fit**, would cover: its scope (the files, and from
   which date); the grantor named in the grant, not in `DATA-LICENSE.md`; copy, display,
   redistribute and adapt, non-commercial only, with the definition tied to Bitstamp's attestation;
   no sub-licensing; no reuse as a data feed, API or paid service; Kraken-only days left out, or
   allowed only as displayed values credited to Kraken; attribution (the credit line, Kraken on its
   own days, the ECB for exchange rates on the ECB's terms); the owner's database right covered and
   the exchanges' excluded; termination for a source's values when that source withdraws or narrows
   its permission; no endorsement implied; no advice, and no warranty or liability as far as the law
   allows (Código Civil art. 809 keeps liability for intent or gross negligence); Portuguese law; a
   version and a date.

## 4. The options for the owner

1. **CC BY-NC 4.0 without the Kraken-only days**, once Bitstamp's attestation arrives: the
   two-source days only, with the owner's database right licensed by name.
2. **A short non-commercial grant** on counsel's list in §3.3, which can end for a source's values
   when that source withdraws.
3. **No reuse**: `DATA-LICENSE.md` stays as it is, and the files may be read only.

Whichever the owner picks goes into `DATA-LICENSE.md` by its own pull request, recorded in a Reading
of ADR-0036.
