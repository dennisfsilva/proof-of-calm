# How often the Red day banner meets each template

Research date: **2026-12-02**. Scope: whether the Red day banner needs a minimum gap between banners
on the templates that hold ETH, SOL and LINK. The source is issue #671: the measurer's report (comment
7342137253) and the judge's verdicts (comment 7342141278), both at main 50077d8f9. `docs/DOMAIN.md`
§3.11 owns the rule; this file holds its evidence, and
`docs/research/scripts/analysis/red_day_templates.py` reproduces Tables 1 to 3 from the repository.

## 1. The question

The thresholds fire 1.9 to 2.4 times as often on ETH as on BTC (`docs/EDUCATION.md` §9,
`q.red-day-frequency-eth`). If a plan heavy in ETH met the banner that much more often, a minimum gap
between banners would keep Today calm (ADR-0013). How many episodes a year does each template meet?

## 2. Method

- The rule is the core's, as `docs/DOMAIN.md` §3.11 states it: `heldValueSeries` at fixed units,
  `drawdowns` (the 7-day change and the 90-day high, truncated at four decimals), `redDay` (−10 % or
  −30 %), `redDayEpisode` (ended by `RED_DAY.episodeClearDays`, 7 clear days), and `bannerFor`'s
  red-day key, recorded on first show and covering an episode that starts up to `RED_DAY.coverDays`
  (7) days after it.
- Closes: `packages/data/prices` in EUR, up to 2026-11-30.
- Units: €1,000 split by the template's shares at the cent (largest remainder, as the planned parts),
  each part in units at the close of 2026-11-30, rounded down to the coin's decimals: the units of a
  person who starts that day, held fixed over the span as `heldValueSeries` holds today's units.
- Span: from the template's latest first close (BTC 2013-09-10, ETH 2015-08-07, SOL 2021-06-17);
  counting starts 90 days later, once the 90-day high is complete. btc-only-hold's series is BTC
  alone; ETH alone is a control.
- The visitor opens Today every day, or on the 1st of each month only (the monthly column). A gap G
  sets `RED_DAY.coverDays` to G: "incl" covers an episode that starts exactly G days after the last
  banner's start (coverDays G, today's `≤`), "excl" shows it (coverDays G − 1).
- The measurer ran the core's own functions; the script re-implements them in Python decimals and
  prints the same three tables. The judge's own recount gave the same episode counts and the 30-day
  gap's 21 of 74 on BTC and 20 of 66 on two-coins.

## 3. Results

Table 1. Span, Red days, episodes a year. Last 3 years counts starts from 2023-12-01, last 5 years
from 2021-12-01.

| Series | Span measured | Closes / days | Red days (7-day / 90-day) | Episodes | A year: all / last 3 / last 5 | Monthly visitor a year | Episode median / longest (days) |
|---|---|---|---|---|---|---|---|
| btc-only-hold = BTC alone | 2013-12-09..2026-11-30 (12.98 y) | 4,739/4,740 | 21.9 % (8.8 / 17.3) | 74 | 5.7 / 5.3 / 5.4 | 2.3 | 5 / 123 |
| ETH alone | 2015-11-05..2026-11-30 (11.07 y) | 4,044/4,044 | 38.3 % (13.2 / 34.1) | 68 | 6.1 / 6.0 / 5.6 | 2.8 | 5 / 251 |
| two-coins | 2015-11-05..2026-11-30 (11.07 y) | 4,044/4,044 | 24.7 % (9.1 / 20.3) | 66 | 6.0 / 5.3 / 5.8 | 2.3 | 5 / 144 |
| accumulate | 2021-09-15..2026-11-30 (5.21 y) | 1,903/1,903 | 27.0 % (8.6 / 22.8) | 29 | 5.6 / 5.3 / 5.4 | 2.1 | 6 / 90 |
| cycle-plan | 2021-09-15..2026-11-30 (5.21 y) | 1,903/1,903 | 28.0 % (9.5 / 23.3) | 29 | 5.6 / 5.7 / 5.6 | 2.3 | 6 / 89 |

Table 2. Gaps between episode starts (days). Every gap under 14 days is a second leg of one fall; two
starts are at least 8 days apart, because an episode ends only after 7 clear days.

| Series | Gaps | Median | p10 (nearest rank) | Min | < 14 | < 30 | < 60 |
|---|---|---|---|---|---|---|---|
| btc-only-hold = BTC | 73 | 47 | 15 | 8 | 6 | 22 | 43 |
| ETH alone | 67 | 44 | 16 | 8 | 4 | 26 | 43 |
| two-coins | 65 | 41 | 13 | 11 | 7 | 25 | 40 |
| accumulate | 28 | 53.5 | 20 | 15 | 0 | 11 | 16 |
| cycle-plan | 28 | 47 | 19 | 15 | 0 | 12 | 17 |

Table 3. Banners a minimum gap G removes (daily visitor), incl / excl. Removals cascade: a gap counts
from the last banner shown, not the last episode.

| Series | Banners, no gap (coverDays 0) | G=0 | G=7 | G=14 | G=30 | G=60 | G=90 |
|---|---|---|---|---|---|---|---|
| btc-only-hold = BTC | 74 | 0 / 0 | 0 / 0 | 7 / 6 | 21 / 18 | 31 / 31 | 42 / 41 |
| ETH alone | 68 | 0 / 0 | 0 / 0 | 4 / 4 | 21 / 19 | 31 / 31 | 39 / 39 |
| two-coins | 66 | 0 / 0 | 0 / 0 | 6 / 6 | 20 / 18 | 30 / 30 | 38 / 38 |
| accumulate | 29 | 0 / 0 | 0 / 0 | 0 / 0 | 8 / 8 | 12 / 12 | 16 / 16 |
| cycle-plan | 29 | 0 / 0 | 0 / 0 | 0 / 0 | 8 / 8 | 13 / 13 | 16 / 16 |

A 14-day gap removes 0 to 9 % of the banners; a 30-day gap removes 28 to 30 % of a template's (ETH
alone 31 %), each a new fall after at least 7 clear days.

## 4. Limits

- These are EUR reference closes, not the app's CoinGecko copies in the pay currency; another
  currency moves the values by its exchange rate.
- accumulate and cycle-plan cover 5.21 years only, since SOL's closes start on 2021-06-17.
- Units are fixed. The measurer's other unit choices (a split on other dates, €100 bought each month,
  the app's last 365 closes) moved the whole-span rate by at most 0.6 a year (Table 4 of its report);
  the script does not reproduce them.
- `today` is the close's date; the app reads closes up to the previous UTC day, which changes no
  count. `docs/EDUCATION.md` §9's q figures are Bitstamp USD; these closes are EUR.

## 5. Verdict

No minimum gap: `RED_DAY.coverDays` stays 7 with its `≤` (`docs/DOMAIN.md` §3.11). Each template meets
5.6 to 6.0 episodes a year, as BTC alone's 5.7: the extra Red days of ETH, SOL and LINK gather into
longer episodes, not more of them. A gap long enough to matter would hide new falls, the moment
ADR-0013 makes the page for. No words change; a figure from this file that reaches a screen or a site
page takes the past-performance line of `docs/LEGAL.md` §4 with its source and dates.

The question reopens if a refresh of `packages/data/prices` puts a template above 8 episodes a year
(about 1.5 times BTC alone) when the script runs again.
