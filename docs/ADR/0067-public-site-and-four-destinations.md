# ADR-0067: A public site, and an app of four destinations that opens without an account

Status: Accepted; superseded in part by ADR-0073 (a birthday as a reason to come back and in the calendar file) · Date: 2026-12-27 · Deciders: owner (the structure, the names, the first visit and the safeguards on 2026-12-25; forms as pages, "Invested" and "Value", and the whole design reference on 2026-12-27; #932) · Supersedes ADR-0060 items 2, 5 and 8 (destinations, first run, ways in) · Supersedes in part ADR-0003 (the monthly tap as the product's loop), ADR-0004 (an account by default), ADR-0006, ADR-0036, ADR-0050 and ADR-0052 (live prices), ADR-0009 (templates in the first run; its Reading on example images, for the landing page), ADR-0013 (the sentence written at set-up), ADR-0014 (the country chosen in a set-up), ADR-0026 and ADR-0037 (the reminder by email), ADR-0045 (what stands at `/`), ADR-0056 (where the import's files are named) and, in one or two sentences each, ADR-0001, ADR-0002, ADR-0020, ADR-0033 and ADR-0034

## Context

- The product had no landing page: a stranger arrived on a data-entry form. The app's menu was Home, Record,
  Plan and More, with verbs of its own ("Write down", "Keep the record file"). In finance a write-down is an
  asset losing its book value.
- Platform guidance and the leading apps agree: three to five destinations with single, known words, no overflow
  tab, settings outside the menu. Tours do not help. Finance apps have the longest first runs of any category,
  about 40 screens (`docs/research/product-rework-2026-12.md`).
- Safari can clear what a website keeps on a device, and an app installed on the Home Screen starts empty: only
  cookies are copied into it (the same file, second read). A record typed in Safari does not appear there.
- A country suggested by the device can be wrong, and a wrong holding date can cost a person money.

## Options considered

1. **One timeline** as the whole app. It is the notebook the owner refused, and it does not answer "how am I
   doing".
2. **A destination named after a tax rule.** Empty or wrong in most countries.
3. **A home built on a goal.** It forces a goal and leans towards telling people to buy more.
4. **Four known destinations with time made visible in each.** Chosen.

## Decision

1. **Two parts.** A public site (landing page, pricing, free tools, guides, legal pages) and the app.
2. **Four destinations**: Home, Holdings, Transactions, Plan. In Portuguese: Início, Ativos, Transações, Plano.
   Add is a button with Purchase, Sale and Transfer, and Import a file beside them. Settings sits behind a gear,
   with Help and About; on a computer the three stand at the foot of the sidebar. There is no "More".
3. **Names.** Standard words, one for each thing, in the interface and in the documents: `docs/BRAND.md` holds
   the list. Labels are "Invested" and "Value"; sentences say "you invested" and "is worth". Holdings and
   Transactions hold until a quick test with people says otherwise.
4. **First visit.** The landing page shows the product on sample data, with named coins, percentages and the value
   chart, and has a holding-date calculator. One button opens the app, with no account. The app opens on an empty
   record that is already a good screen, with three ways in: add a purchase, import a file, restore a backup. It
   shows what the record will look like, on sample data that is marked and never touches a person's own record,
   their storage or a backup. There is no tour and no set-up form. The device suggests the country, and one tap on
   its name confirms it before any date is shown under its rule. A person who comes back, or who installed the app,
   goes straight to it.
5. **On an Apple device: install first.** The first screen says so before anything is typed, and the installed
   app's first screen offers Restore. Elsewhere the app asks the browser to keep the data after the first saved
   purchase and shows the answer. No copy names a number of days.
6. **Ways in.** By hand, with the units worked out from that day's closing price and marked as an estimate until
   the real figure is typed. By file, for Kraken and Trade Republic today: read on the device, reviewed before
   anything is added, and undone in one step. Further files as people ask for them. No exchange login or key
   (ADR-0039). The amount a person types is what left their account, fees included.
7. **Money.** Euros and percent both. Ranges from one month to everything, opening on everything; the range
   changes the picture and not the headline. Every value uses the last daily close, so there is no live price, no
   intraday view and nothing to refresh; when that close is older than the day before, the screen says its date.
   "Invested" is what was paid, fees included, for what is still held: a sale takes its share out, and what the
   sale brought in stands with the sale. The average price is Invested divided by the units still held, so it is
   the price at which value equals what was invested. One switch hides every amount, and hiding moves nothing on the page.
8. **Plan is optional**: a coin, an amount and a day of the month, as a reminder a person sets for themself.
   Nothing is bought. Templates, the required end date, the sell window and the acknowledged text of the plan's
   creation are not in the approved app.
9. **Reasons to come back that do not depend on price**: a purchase's birthday, the buy day, a month in short, a
   year in review with a picture to share that holds no amounts and no coin names. They arrive in the app,
   through "Add to calendar" (a file with coins and dates, no amounts) and through an optional list of two
   emails a year.
10. **Back up, Restore and Move to another device** are named features, and Home and Settings say when the last
    backup was made. Encrypted sync comes later (ADR-0068).
11. **Forms** are full pages on a phone and a panel beside the record on a computer. All of them share one
    frame, so that nothing moves when the kind changes and Save stays where it is. Leaving with something typed
    asks first.
12. **Learn is not a destination.** Its modules become short explanations where a question comes up, and public
    guides.

## Consequences

- `docs/UX.md` holds the current text: every destination, state and flow. `docs/design-reference/` shows them.
- **Nothing is dropped in silence.** What the app as built has and the reference does not show gets one line each
  in the re-plan: kept and where, or dropped and why, with an entry in its ADR. First the country's tax-year
  file, which is free today; then the templates, the end date and sell window, skipping and pausing, the
  simulator, the allocation bar, the Red day page, the country cards, amounts in US dollars, "Missing a coin?",
  the yearly check of units and the yearly review of the plan, the sentence for a country that gives long holding no
  tax benefit (ADR-0011), the Risk page's sentence on the product's status with its link to ESMA's register
  (ADR-0047), Learn's own page and the opt-in monthly ping. Until then their code, content and documents stay.
- **To settle before the app's sessions start**, in a record of its own or in the session's design:
  - where the country, the currency and the coins live once a record may have no plan (they sit in the plan
    today, ADR-0053), and the new version of the backup that needs;
  - how an entry says that its amount holds the fee, since an imported one keeps the fee beside it (ADR-0056);
  - the arithmetic of "Invested" and of the average price for what is still held: today the core counts every
    purchase, sold ones too, and divides by the units bought (`docs/DOMAIN.md` §3.6), so a transfer's network fee
    does not move its average (ADR-0054). That text and the golden files change with the code;
  - what the first screen says when the device names no usable time zone (ADR-0014), and the list of the other
    countries, which no approved screen draws.
- **To settle in the public site's first session**: which language stands at `/`, and how somebody who has the
  app gets from there to it without a cookie. Both languages keep their own addresses (ADR-0045).
- ADR-0014 stands in the rest: the country decides the rule and the order in which a sale uses purchases, so
  sentences drawn for Portugal come from its profile, and no tax bill is worked out. ADR-0019 and ADR-0033 stand
  for storage and the offline app. Numbers are written the way the person's country writes them (ADR-0023); the
  reference's English screens draw them the English way.
- The email list is the first personal data the product would hold. It needs consent, a way out in each mail, its
  own lines in the privacy page and a decision on where addresses are kept, all before the field goes live
  (`docs/LEGAL.md`). Without them the page opens without the field.
- The public pages come before the reworked app (ADR-0070), so the landing page's button leads to an app that
  has to be there: until the app is ready the page says what works today.

## Disagreement

The session had recommended naming the maker on the landing page, since European authorities call a professional
site without credible contact details a warning sign. The owner chose: the landing page says that one person
makes it and links to About, and About names the maker. The plan follows (ADR-0070).

## Readings

- 2026-12-27, Consequences, "That text and the golden files change with the code": the golden files hold the first
  prototype's own results and stay as they are. What changes with the code is what the golden tests compare with them,
  and `docs/DOMAIN.md` §12 gets a row for the difference.
- 2026-12-27, Consequences, "with an entry in its ADR": the ADR that the kept or dropped thing comes from (ADR-0009
  for the templates, for example), and not a record of the re-plan's own.
