# ADR-0065: A private long-view tracker for crypto bought to hold, Portugal first

Status: Accepted; superseded in part by ADR-0073 (the day a purchase turns a year older, as part of what the product is) · Date: 2026-12-27 · Deciders: owner (the direction point by point on 2026-12-25, the whole design reference on 2026-12-27; #932) · Supersedes ADR-0060 (items 1 and 10; ADR-0066 to ADR-0070 take the rest) and ADR-0041 (the position and the first people) · Supersedes in part ADR-0008 (more languages by demand) and ADR-0013 (what "alerts" means)

## Context

- On 2026-12-24 the owner saw the prototype built from ADR-0060 and refused it (#873): paragraphs where an
  interface should be, invented names for known things, no character, and a data-entry form as the first thing a
  stranger meets.
- The cause was in the documents. They described the product by what it must never do, every check judged
  whether a screen conformed to them, and no check asked whether a person would want to open it.
- Seven researchers who had not read this repository then looked at demand, prices, channels, brand, structure,
  law and precedents. Four more agents read the sources behind the main facts again, and two argued against the
  result, blind to each other (`docs/research/product-rework-2026-12.md`). What decided this record:
  - A dated record with holding dates is something holders ask for. Elsewhere it ships as a feature of a
    tracker, and people know at once what a tracker is.
  - Tools that fill Portugal's tax annexes cost EUR 0 to 25. One of them shows each open purchase's 365-day
    date, from files it keeps nowhere. No tool that was found there offers that date on a record that stays, on
    the person's own device and without an account.
  - Nobody asked for less information about prices. What matters is which figure stands first: when Israel
    barred its retirement funds from showing returns for under twelve months prominently, trading fell by about
    30 %, with the shorter figures still available.
- Nobody outside the owner's machine has used the product. Every panel, judge and reviewer so far was an AI
  agent, so what they say about people is a hypothesis.

## Options considered

1. **ADR-0060 with better screens.** Its character, names and voice are what the owner refused, and they come
   from the decision itself. Rejected.
2. **A connected portfolio tracker**, with exchange logins and live prices. It is free elsewhere, needs partner
   agreements, and gives up the one promise that is easy to believe. Rejected.
3. **A Portuguese tax tool.** Crowded at EUR 0 to 25, needs a legal read for every figure a person files, and
   gives nobody a reason to come back before the next spring. Not now (ADR-0068).
4. **A private long-view tracker whose signature is time.** Chosen.
5. **The same for shares and ETFs too.** The best odds the research found, and a different scope: securities
   prices, broker files, more tax rules. Decided later, on figures (item 5).

## Decision

1. **What it is.** A private long-view tracker for crypto that people buy to hold: every purchase in one place,
   what was invested against what it is worth, how long each purchase has been held, and the day each one turns
   a year older. It is a tracker by structure, so that people know what it is. Time is its signature. Calm is
   its character and not its headline.
2. **What leads.** The record that stays, and its dates, across every exchange and wallet. Two things are never
   claimed: that it is the only one with dates, and an import for a file it does not read.
3. **Who first.** People in Portugal who buy crypto to keep it, in European Portuguese and in English. English
   serves everyone else. These two are the only languages; the German text stays as it is, set aside (ADR-0061
   item 4).
4. **Countries.** A country's dates are shown wherever its rule has been read and sourced. Germany is not a
   launch market, and its dates are no longer hidden: shown for purchases up to 31 December 2026 under § 23 EStG
   as in force, and for a later purchase shown and marked as depending on a law not yet made. The United Kingdom stays
   blocked (ADR-0029) until it is read again, because being wrong there is a criminal matter. Anything paid that
   works on a person's own case is for Portugal only at first (ADR-0068).
5. **Other assets.** Crypto first. Whether the record widens to shares and ETFs is decided by 30 June 2027
   (ADR-0070). Until then new work stays neutral about the asset where that costs nothing.
6. **What it leaves out, by choice and not by law**: news, a sentiment gauge, price alerts, market movers,
   leaderboards, a social feed, streaks, points, levels, collectibles, a celebration of a purchase, a chat.
   Regulators' experiments tie several of these to more trading. The product says so with some wit. Three words
   mean less than they did:
   - "alerts" are price alerts; a reminder a person sets and the dates of their own purchases are in;
   - "badges" are points, levels and collectibles; the shade and the dated line a purchase gets with each year
     are marks of time and are in (ADR-0066);
   - "social features" do not include a picture that a person chooses to share.
7. **The privacy promise.** Data stays on the device by default and the product works with no account. No
   third-party script, no cookie that needs consent, no analytics SDK, no exchange login or key, no wallet
   address (ADR-0028, ADR-0039).
8. **Scope, unchanged.** One portfolio. No NFTs, staking, DeFi or leverage.
9. **What the owner never refused stands**, with its own ADRs: exact arithmetic, purchases as lots, the holding
   rules, the sourced country profiles, the file readers, the price data, storage, the offline app, the tests.

## Consequences

- ADR-0060 is history. Its items continue here or in: ADR-0066 (6, the voice), ADR-0067 (2, 5 and 8:
  destinations, first run, ways in), ADR-0068 (9, money), ADR-0069 (7, legal weight), ADR-0070 (2 to 4 and 11:
  order, gate, doors, what was frozen).
- `docs/PRODUCT.md` holds the current text. A session reads that page, not this history.
- `docs/design-reference/` shows it, screen by screen, as the owner approved it.
- A country profile has no place yet for "depends on a law not yet made": ADR-0031 takes enacted rules only, and
  the app boots on a generated file. That mark is added before a new screen shows a German date; a purchase made
  from 1 January 2027 on needs it.
- The app as built is still the planner of M2 beside the public page of M3. The re-plan (`/crew:roadmap`) orders
  the work; until a screen is rebuilt, the documents of built behaviour describe the old one.

## Disagreement

None on the direction. Both challengers put the paid tax statement of the first proposal first among its
weaknesses; ADR-0068 changed because of it.
