# The reference closes and the ECB rates files: terms

This file covers the dataset in this package's prices folder: one file per coin, an index, and the ECB's rates files (below). The
folder is empty until the dataset is published. Pull requests to this repository change the files.
Today they are opened by hand. Once the owner of this repository adds a token for it, a scheduled
job opens them too. A pull request that changes a published close merges only after ADR-0036
records the change.

## What the values are

Each value is a daily reference close of one coin in euros (EUR), computed by Proof of Calm from
exchanges' public data. A close from two sources is no exchange's data; a close from Kraken alone is
Kraken's own close (below); neither is a price anyone can trade at. Each date is a day in UTC, from
00:00 to 24:00.

## How they are made

- A day with a close from Kraken and from Bitstamp takes the exact mean of the two, with nothing
  rounded. Its entry says `"sources": 2`.
- A day with Kraken's close alone takes that close as it is. Its entry says `"sources": 1` and
  `"only": "kraken"`: that value is Kraken's own close, and Proof of Calm credits it to Kraken where
  it shows it. ADR-0036's Reading of 2026-11-30 records Kraken's answer of 27 Nov 2026 on such
  days.
- A day with no close, or with Bitstamp's close alone, has no entry. A missing day is never filled.
- An exchange that recorded no trades on a day has no close for that day.

## Sources and periods

- Kraken: its daily EUR closes, from each coin's first day with a EUR close on Kraken; index.json
  gives each coin's first and last day.
- Bitstamp: its public API, from its close of 26 Nov 2026, which the pipeline's first run read on
  27 Nov 2026; no older Bitstamp close is used.

## Credit

Proof of Calm shows these values with one line, chosen by the days the chart or figure shows:

- Every day from Kraken and Bitstamp:
  > Reference closes derived from Kraken and Bitstamp public data
- Every day Kraken's close alone:
  > Reference closes: Kraken's own daily closes, from Kraken public data
- Days of both kinds:
  > Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is
  > the only one

A value converted from euros with the ECB's reference rates adds "; FX: ECB reference rates" to the
line, on converted values only, as the simulator's in a plan's USD, GBP or CHF. The closes files hold
no such value: they are in euros, so a line over euros alone, such as the simulator's for a euro plan or
none, leaves that part out. The French and Dutch tax-year files choose the line by the days their values use
and write that part as " · FX: ECB reference rates", since no header cell of theirs holds a `;`, then a
line of their own saying that the reference closes and the values from them are converted from euros
(`docs/DOMAIN.md` §3.13).

## The ECB rates files

EUR-USD.json, EUR-GBP.json and EUR-CHF.json hold the euro foreign exchange reference rates of the
European Central Bank as the ECB publishes them: the values are unchanged, and the files reformat the
ECB's XML as JSON and keep three currencies from 2013-09-10. Source: European Central Bank. This
repository grants no licence for them; the ECB's own terms apply.

## No warranty and no advice

The values are given as they are, with no warranty of any kind: they can be wrong, late, or missing.
They are not advice to buy, sell, or hold anything, and they are not a record for any tax return.
Past performance is not a reliable indicator of future results.

## Reuse

For the reference closes: no licence is granted yet. Their files may be read but not reused until the owner of this repository
chooses a licence; the code is in the same position (ADR-0051). The sources allow non-commercial use
only and give no right in their own data, so no licence of their files can allow more. Bitstamp has
allowed Proof of Calm to use its data for non-commercial purposes only, pending its written
attestation, and that condition applies to every close that includes Bitstamp's.
