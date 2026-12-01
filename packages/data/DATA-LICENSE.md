# The reference closes: terms

This file covers the dataset in this package's prices folder: one file per coin and an index. The
folder is empty until the dataset is published.

## What the values are

Each value is a daily reference close of one coin in euros (EUR), computed by Proof of Calm from
exchanges' public data. A reference close is neither any exchange's data nor a price anyone can trade
at. Each date is a day in UTC, from 00:00 to 24:00.

## How they are made

- A day with a close from Kraken and from Bitstamp takes the exact mean of the two, with nothing
  rounded. Its entry says `"sources": 2`.
- A day with Kraken's close alone takes that close as it is. Its entry says `"sources": 1` and
  `"only": "kraken"`: that value is Kraken's own close, and it is credited to Kraken. Kraken allowed
  such days to be published on 27 Nov 2026.
- A day with no close, or with Bitstamp's close alone, has no entry. A missing day is never filled.
- A daily candle without trades is not a close.

## Sources and periods

- Kraken: its downloadable OHLCVT archive and its public OHLC endpoint, from each coin's first day
  with a EUR close on Kraken.
- Bitstamp: its public API, from the pipeline's first run on 27 Nov 2026. No Bitstamp close before
  that day is used.
- No Coinbase data is used.

## Credit

Anyone who shows these values credits them with this line:

> Reference closes derived from Kraken and Bitstamp public data; FX: ECB reference rates

## No warranty and no advice

The values are given as they are, with no warranty of any kind: they can be wrong, late or missing.
They are not advice to buy, sell or hold anything, and they are not a record for any tax return.

## Reuse

No licence is granted yet. The files may be read, but not reused, until the owner of this repository
chooses a licence, which is the same position the code takes (ADR-0051). Any licence chosen will allow
non-commercial use only. Bitstamp allows its data to be used for non-commercial purposes, and that
condition applies to every close that includes Bitstamp's. No licence will grant any right in an
exchange's own data.
