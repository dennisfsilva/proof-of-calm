# ADR-0073: A purchase has an age, and no birthday

Status: Accepted · Date: 2026-12-29 · Deciders: owner (that birthdays leave, the headline and the landing page's button on 2026-12-29, after seeing them drawn; the other screens by the yes to the pull request that brings them; #932) · Supersedes in part ADR-0065 (the day a purchase turns a year older, as part of what the product is), ADR-0066 (a purchase's birthday as a word, a day and a moment), ADR-0067 (a birthday as a reason to come back and in the calendar file) and ADR-0071 (where the site's button leads until the app opens)

## Context

- ADR-0066 gave every purchase a birthday. On that day Home said so, the stripe changed its shade in front of the
  person, and Home, Plan, the calendar file, the month and the year listed the days. The landing page's headline was
  "Every purchase has a birthday."
- The owner asked what that means for somebody who buys on the same day of every month. Drawn on such a record (EUR 100
  on the 15th since January 2023, 47 purchases), every birthday falls on the buy day. Plan said "Four purchases. The
  oldest turns four." six times in a row, and Home announced three birthdays above the line on the buy day. The sample
  of three years had hidden it: its monthly purchases go back only 20 months, so a date brought one birthday or two.
- For somebody with few purchases the day is rare instead. With five purchases on five different days and one to three
  visits a month, the chance of opening the app on a birthday even once a year is 15 to 39 %.
- The day says nothing about how the purchase did. Every monthly purchase of bitcoin made in 2025 that had turned one by
  14 December 2026 was worth less than was paid, 29 % less on average.
- In 5,013 public reviews of eight comparable apps, a rough count of words finds an average price 35 times, how long
  something was held twice, and an anniversary never.
- The landing page's button until the app opens led to the birthday of one date. The owner found the next one drawn,
  "See how old your first purchase is", odd as well: it made the age look like the point.

The counts, how they were made and what they cannot say: `docs/research/age-not-birthdays-2026-12.md`.

## Options considered

1. **Birthdays as they were drawn.** Their headline is the one people would remember, said the reviewers, all of them AI
   agents. But birthdays repeat themselves for whoever buys regularly, who is the first person the product is for.
2. **Birthdays only where they are rare**: on a record with few purchases, or at most one birthday a month. Three of the
   four reviewers would have kept that much. Whoever has few purchases would hardly ever meet the day, and the app would
   say it to some and not to others.
3. **No age at all.** The shades would lose their meaning, and where a country has a rule, the age is what it asks for.
4. **The age, without the days.** Chosen.

## Decision

1. **A purchase has an age.** It stands in words on its page, in the lists and, every day, under the strip on Home: "The
   oldest purchase is 2 years, 11 months old. 15 of the 27 are at least a year old." The second sentence stands only when
   more than one of them, and not all, are at least a year old.
2. **It has no birthday**: no screen, file or text calls the day one, announces it or shows when the next one is. On that
   day a purchase's page reads as on any other.
3. **What a full year leaves stays**: the next shade, a notch on the band, and a dated line on the purchase's own page
   with what it was worth that day, under "Year by year". The stripe has its new shade when the app is next opened, and
   nothing moves to show it. The rest of ADR-0066 item 6 stands: no praise, no target, no level, and a purchase sold
   whole keeps its shade and its lines.
4. **What looks ahead** is the buy day and, where a country has a rule, the day a purchase turns 365 days old. Home has
   the next buy day. Plan has two facts on the rule in place of two lists of dates: how many purchases have been held
   that long, and the next date. The calendar file has the buy day and the rule's days.
5. **The headline** of the landing page is "Your crypto, purchase by purchase." «A tua cripto, compra a compra.» It says
   what the product keeps. The strip below it shows the age.
6. **Until the app opens, the landing page's button is "See a sample"** «Ver um exemplo». It leads to the sample record
   on the same page: what was paid in all, what it is worth, and a stripe for each purchase. The field for one date
   stays further down and answers with the purchase's age and, for Portugal, its 365th day. From the opening the button
   is "Start your record".

## Consequences

- `docs/BRAND.md`, `docs/UX.md` and `docs/design-reference/` hold the current words and screens. The reference has one
  more sample, `person=monthly`, so that a screen that repeats itself shows it at once.
- The core will have to work out the day on which a purchase is a year older, because the shades, the yearly lines and
  the count on Home need it. What it does not need is the next such day.
- No mark looks ahead any more, so nothing can count down to the next shade (`docs/LEGAL.md` §4). Plan's count and its
  date come from the 365 days of the rule and never from the years.
- **Not decided here**: whether the calculator gets a page of its own. The owner put it on hold on 2026-12-29 (#949), and
  its drawing still names a birthday. If it stays, it is drawn again without one.
- **Whom it loses**: whoever would have smiled at the day. The product keeps one moment less, and the headline is
  plainer than the one before.
- **What would change it**: five people who own crypto see both headlines, and three of them can say what the product is
  after the old one and not after the new one. The owner may ask them before the site opens. Nothing waits for it.

## Corrections recorded on 2026-12-29

- **Item 6, the button from the opening.** In Portuguese it is «Registar a primeira compra». The session recommended it,
  and the owner took it the same day, after seeing it drawn beside «Começar o registo». The session's reason: that one
  stands right above «Sem conta» and can be read as opening an account. In English it stays "Start your record".
- **"Not decided here".** The owner decided the same day: the calculator gets no page of its own (ADR-0074).
