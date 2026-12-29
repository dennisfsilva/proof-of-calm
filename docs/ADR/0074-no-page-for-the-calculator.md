# ADR-0074: The 365-day calculator gets no page of its own

Status: Accepted · Date: 2026-12-29 · Deciders: owner (that the calculator gets no page, on the session's recommendation and after seeing it drawn; item 4 and what would change it, by the yes to the pull request that brings them; #949, #932) · Supersedes in part ADR-0070 (the calculator among the pages of 28 February)

## Context

- ADR-0070 planned a page for 28 February: the date of one purchase goes in, and the day on which it turns 365 days old
  comes out. It was drawn on 28 December 2026, and the owner's yes to the site's other pages on the 29th left it out
  (#949).
- The owner asked whether that does more than add a year to a date. It hardly does. 365 days after a purchase is the
  same date a year later, unless a 29 February lies between: then it is one day earlier. The next 29 February is in
  2028, so that will next concern purchases made from 1 March 2027 on.
- For somebody who buys every month, the page gives one such date at a time. What is hard to know is which purchases a
  sale takes, and how old those are. That needs the whole record.
- For the page: people come for a tool rather than for an explanation (`docs/GROWTH.md` §1), and the tax season is when
  they ask. How many ask this question is not known.

## Options considered

1. **The page as drawn.** It can be found, and it answers in one large date. But an answer engine adds a year just as
   well, and the page has little to say to whoever buys most months (`docs/PRODUCT.md` §2).
2. **A larger calculator**: how often somebody buys, and the strip that comes of it. For whoever buys every month and
   never sells, the answer is always the same: all but the last twelve.
3. **No page.** The guide answers the question, and the landing page keeps its field for one date. Chosen.

## Decision

1. **The calculator has no page.** The picture its link would have shown goes with it, and so does the small calendar
   file the page offered. The app's own calendar file keeps the rule's days (ADR-0073 item 4).
2. **The landing page keeps "Try it with one date".** It answers with the purchase's age and, for Portugal, with its
   365th day and the rule. No line leads from there to another tool.
3. **The guide answers the question in its first part**: the rule, how the days are counted, and a 29 February in
   between, with two dates worked out. For any other purchase it leads to the landing page's field.
4. **The question about shares and ETFs** stands at the foot of two pages in Portuguese, What to keep and the guide.

## Consequences

- `docs/UX.md` §3 and `docs/GROWTH.md` §4.1 hold the current text. `docs/design-reference/` no longer has the page; the
  drawing stays in the history (#949).
- One page fewer is counted in each language, so the privacy notice names one fewer.
- The old page at `/en/holding-date`, built in M2, leaves when the site opens, as planned (`docs/ROADMAP.md` M4), and no
  page takes its place.
- **Whom it loses**: whoever types the question into a search engine and wants a tool in place of a sentence.
- **What would change it**: the search consoles show, once the site is open, that many people look for that day. Then a
  field for one date goes into the guide, and still no page of its own.
