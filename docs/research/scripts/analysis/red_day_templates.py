"""How often the Red day banner meets each template (docs/research/red-day-frequency.md, 2026-12-02).

Run from the repository root: python docs/research/scripts/analysis/red_day_templates.py
Python 3 standard library only, decimal arithmetic. Reads packages/data/prices/<COIN>-EUR.json and
packages/content/templates/<id>.json, and implements the core's rule as docs/DOMAIN.md section 3.11
states it: heldValueSeries at fixed units, drawdowns, redDay, redDayEpisode and bannerFor's key recorded
on first show, covering an episode that starts up to RED_DAY.coverDays after it.
"""

import calendar
import json
from bisect import bisect_left
from datetime import date, timedelta
from decimal import Decimal, getcontext
from pathlib import Path

getcontext().prec = 100  # products and sums stay exact; every rounding below is explicit
SEVEN_DAY, FROM_HIGH90 = Decimal(-10), Decimal(-30)  # RED_DAY in packages/core/src/constants.ts
CLEAR_DAYS, COVER_DAYS, KEPT_DAYS = 7, 7, 365  # RED_DAY.episodeClearDays, coverDays, keptDays
SUM, GAPS = Decimal(1000), [0, 7, 14, 30, 60, 90]


def days(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def add(d, n):
    return (date.fromisoformat(d) + timedelta(days=n)).isoformat()


def minus_years(d, n):  # addMonthsClamped(d, -12 n), then one day on, as the measurer counted
    y, m, dd = date.fromisoformat(d).year - n, date.fromisoformat(d).month, date.fromisoformat(d).day
    return add(date(y, m, min(dd, calendar.monthrange(y, m)[1])).isoformat(), 1)


def trunc(a, b, dp):  # quotient(a, b, dp, 'down'): exact, toward zero
    return ((a * 10**dp) // b).scaleb(-dp)


def history(coin):
    data = json.loads(Path(f"packages/data/prices/{coin}-EUR.json").read_text(encoding="utf-8"))
    assert data["coin"] == coin and data["currency"] == "EUR"
    return [(d["date"], Decimal(d["close"])) for d in data["days"]]


def template(name):
    t = json.loads(Path(f"packages/content/templates/{name}.json").read_text(encoding="utf-8"))
    return [(c["id"], c["decimals"], Decimal(t["split"][c["id"]])) for c in t["coins"]]


def split(total, weights):  # splitLargestRemainder(total, weights, 2): ties to the earlier weight
    whole, step = sum(weights), Decimal("0.01")
    parts = [((total * w) // (whole * step)) * step for w in weights]
    rest = sorted(range(len(weights)), key=lambda i: (-(total * weights[i] - parts[i] * whole), i))
    for i in rest[: int((total - sum(parts)) / step)]:
        parts[i] += step
    return parts


def close_on(hist, dates, d):  # closeOn: the close on d, else the first after it, else the last
    return hist[min(bisect_left(dates, d), len(hist) - 1)][1]


def measure(coins, hists, end):
    start = max(hists[c][0][0] for c, _, _ in coins)  # the latest first close
    trimmed = {c: [p for p in hists[c] if start <= p[0] <= end] for c, _, _ in coins}
    dates = {c: [p[0] for p in h] for c, h in trimmed.items()}
    parts = split(SUM, [w for _, _, w in coins])
    units = [(c, trunc(p, close_on(trimmed[c], dates[c], end), dp)) for (c, dp, _), p in zip(coins, parts)]
    grid = max((trimmed[c] for c, _, _ in coins), key=len)  # the longest; max keeps the first on a tie
    series = [(d, sum(u * close_on(trimmed[c], dates[c], d) for c, u in units)) for d, _ in grid]
    flags, recent, highs, week_ago = [], [], [], None  # drawdowns, then redDay on each point
    for d, v in series:
        recent.append((d, v))
        while days(recent[0][0], d) >= 7:
            week_ago = recent.pop(0)
        while highs and highs[-1][1] <= v:
            highs.pop()
        highs.append((d, v))
        while days(highs[0][0], d) >= 90:
            highs.pop(0)
        seven = trunc((v - week_ago[1]) * 100, week_ago[1], 4) if week_ago and week_ago[1] > 0 else None
        high = trunc((v - highs[0][1]) * 100, highs[0][1], 4) if highs[0][1] > 0 else Decimal(0)
        flags.append((d, seven is not None and seven <= SEVEN_DAY, high <= FROM_HIGH90))
    visits, episode, i, today = [], None, 0, series[0][0]  # redDayEpisode(flags, today) on each day
    while today <= end:
        while i < len(flags) and flags[i][0] <= today:
            d, red = flags[i][0], flags[i][1] or flags[i][2]
            if red:
                episode = (episode[0], d) if episode and days(episode[1], d) <= CLEAR_DAYS else (d, d)
            i += 1
        visits.append((today, episode if episode and days(episode[1], today) < CLEAR_DAYS else None))
        today = add(today, 1)
    return start, add(start, 90), flags, visits  # counting starts once the 90-day high is complete


def banners(visits, cover, monthly=False):  # bannerFor with the red-day foot only, then withBannerKey
    keys, shown = [], []
    for today, episode in visits:
        if episode is None or (monthly and today[8:] != "01"):
            continue
        s = episode[0]
        if s in keys or any(days(k, s) <= cover and days(k, today) >= 0 for k in keys):
            continue
        shown.append(s)
        keys = [k for k in keys if days(k, today) <= KEPT_DAYS] + [s]
    return shown


def pct(n, d):
    return f"{100 * n / d:.1f} %"


def main():
    hists = {c: history(c) for c in ["BTC", "ETH", "SOL", "LINK"]}
    end = min(h[-1][0] for h in hists.values())
    rows = [("btc-only-hold = BTC alone", template("btc-only-hold")), ("ETH alone", [("ETH", 6, Decimal(100))])]
    rows += [(name, template(name)) for name in ["two-coins", "accumulate", "cycle-plan"]]
    t1, t2, t3, short = [], [], [], []
    for name, coins in rows:
        _, ms, flags, visits = measure(coins, hists, end)
        years = lambda a: (days(a, end) + 1) / 365.25  # noqa: E731
        shown = lambda c, monthly=False: [s for s in banners(visits, c, monthly) if s >= ms]  # noqa: E731
        base, pts = shown(COVER_DAYS), [f for f in flags if f[0] >= ms]
        y3, y5 = max(minus_years(end, 3), ms), max(minus_years(end, 5), ms)
        last = {}
        for _, e in visits:
            if e and e[0] >= ms:
                last[e[0]] = e[1]
        lengths = sorted(days(s, x) + 1 for s, x in last.items())
        red = sum(1 for f in pts if f[1] or f[2])
        rate = lambda n, a: f"{n / years(a):.1f}"  # noqa: E731
        per = " / ".join(rate(len([s for s in base if s >= a]), a) for a in [ms, y3, y5])
        t1.append(f"| {name} | {ms}..{end} ({years(ms):.2f} y) | {len(pts):,}/{days(ms, end) + 1:,} "
                  f"| {pct(red, len(pts))} ({pct(sum(f[1] for f in pts), len(pts))[:-2]} / "
                  f"{pct(sum(f[2] for f in pts), len(pts))[:-2]}) | {len(base)} | {per} "
                  f"| {rate(len(shown(COVER_DAYS, True)), ms)} | {median(lengths)} / {lengths[-1]} |")
        gaps = sorted(days(a, b) for a, b in zip(base, base[1:]))
        t2.append(f"| {name} | {len(gaps)} | {median(gaps)} | {gaps[-(-len(gaps) // 10) - 1]} | {gaps[0]} | "
                  + " | ".join(str(sum(g < n for g in gaps)) for n in [14, 30, 60]) + " |")
        short.append(f"- {name}: " + (", ".join(f"{a}->{b} ({days(a, b)})" for a, b in zip(base, base[1:])
                                               if days(a, b) < 14) or "none"))
        none = len(shown(0))
        t3.append(f"| {name} | {none} | " + " | ".join(
            f"{none - len(shown(g))} / {none - len(shown(g - 1))}" for g in GAPS) + " |")
    print(f"Reference closes: packages/data/prices, last close {end}.\n\nTable 1. Span, Red days, episodes a year")
    print("| Series | Span measured | Closes / days | Red days (7-day / 90-day) | Episodes "
          "| A year: all / last 3 / last 5 | Monthly visitor a year | Episode median / longest (days) |")
    print("\n".join(["|---" * 8 + "|", *t1]))
    print("\nTable 2. Gaps between episode starts (days)\n| Series | Gaps | Median | p10 (nearest rank) | Min "
          "| < 14 | < 30 | < 60 |")
    print("\n".join(["|---" * 8 + "|", *t2, "Gaps under 14 days, previous start -> start (days):", *short]))
    print("\nTable 3. Banners a minimum gap G removes (daily visitor), incl / excl\n| Series "
          "| Banners, no gap (coverDays 0) | " + " | ".join(f"G={g}" for g in GAPS) + " |")
    print("\n".join(["|---" * 8 + "|", *t3]))


def median(xs):
    n = len(xs)
    m = xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2
    return int(m) if m == int(m) else m


if __name__ == "__main__":
    main()
