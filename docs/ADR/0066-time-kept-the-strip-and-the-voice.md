# ADR-0066: Time, kept: the strip, the marks and the voice

Status: Accepted; superseded in part by ADR-0073 (a purchase's birthday as a word, a day and a moment) · Date: 2026-12-27 · Deciders: owner (the voice and the idea on 2026-12-25; the look, the strip and the mark on 2026-12-27; the whole design reference the same day; #932) · Supersedes ADR-0060 item 6 (the dry voice) and the identity in `docs/DESIGN.md` · Supersedes in part ADR-0013 (the price-change chips), ADR-0022 (a colour for each coin, the list of charts), ADR-0040 and ADR-0062 (when the name is filed as a trade mark; the name itself stands)

## Context

- ADR-0060 asked for a voice that is "plain, exact and dry" and never praises. Its evidence was a simulated
  panel that preferred plain wording to warm, 145 to 45. The product built from it read like a legal note.
- Published style guides agree on one shape: a constant voice whose tone changes with the situation, plain near
  money and trouble, warmer elsewhere. Calm as a headline is taken in this market. Time held as the thing a
  product shows first is not (`docs/research/product-rework-2026-12.md`).
- The look was chosen by seeing it (`docs/research/look-2026-12.md`): fifteen templates in three rounds, then a
  last round in which five builders, blind to each other, answered one brief. Two judges who had seen none of it
  before ranked the six: the first put the strip second, the second put it first, as the one good enough to
  build after three repairs. Both judges were AI agents.

## Options considered

1. **The dry register with one accent colour**, as built. Refused by the owner on sight.
2. **A familiar finance look in green and red.** Readable at once, forgotten a week later, and an alarm on every
   bad day.
3. **"The letter"**: Home as a page one reads, in one ink. The most trusted of the six and the least remembered.
   It is the fallback (see Consequences).
4. **Ranks by colour**, the owner's idea. Half of it is the heart of the product now: a purchase of eleven years
   must look like something. The ladder itself is out: badges led to more risk-taking in an experiment
   that IOSCO reports, a sale would take the highest rank first, and a next level leans towards advice
   (ADR-0069).
5. **"The strip"**: an ordinary, careful money page with one loud thing on it. Chosen.

## Decision

1. **The idea.** Time, kept. Time held is the one number that only goes up, and the record is the proof. "Proof
   of work. Proof of stake. Proof of calm." stands on the landing page, on Pricing and on About, in English in
   both languages.
2. **The picture.** A person's purchases as a strip of colour: a stripe each, as wide as what was paid, a shade
   deeper on every birthday. It holds no price, so a bad day does not change it. The line under it, which says
   what width and depth mean, is part of the picture and is never shortened away or hidden.
3. **Where it is loud.** The lower half of the landing page's first screen and the top of a purchase's own page.
   Elsewhere it is one band, and the page around it is ordinary: white by day, plum black by night, dark ink.
4. **Colour and type.** Twelve shades, one for each whole year held, apricot to aubergine by day and pale
   apricot to mauve by night. A fall is never red: sign, words and position carry it. There is no colour setting
   and no other set of colours, free or paid. Besley for headlines and money, Source Sans 3 for the rest. The logo
   is the strip in small: four stripes in a rounded square, from dark and wide to light and narrow. The values are
   in `docs/design-reference/css/tokens.css` until the design system holds them.
5. **Time in words.** Years are always also said in words, by a gap or by a notch, never by colour alone. There
   is no "Day 1,065" anywhere. "365" stands only where a country's rule counts days, beside the date it decides.
6. **The marks.** On each birthday a purchase gets its next shade, a notch and a dated line with what it was
   worth that day, and nothing takes them away. A purchase sold whole leaves the strip, which shows what is still
   held, and keeps its shade and its lines on its own page. The day is the anniversary, in every country;
   the date of a tax rule stands beside it as a separate fact. A mark states time. It is no tax result, no
   praise and no target. The person and the whole record get no mark, level or rank.
7. **The charts.** Three pictures and no more: the strip; the value over time in the strip's shades, with what
   was invested as a step line, in euros from zero, opening on everything; the table by year bought. In the
   record's first weeks a calendar stands where the chart will stand. Left out: a logarithmic axis, candles, the
   day's change, a small line beside each coin, an average time held, any projection.
8. **The voice.** The fact first, then at most one warm line. Plain and human. It praises care (a backup made, a
   record kept) and marks time. It never praises a purchase, an amount or the decision to hold, and never urges
   what comes next. Wit by dial: none near money, errors, losses and tax; a little in empty states, the yearly
   review and the landing page. Portuguese says "tu" in the app and on the landing page and is impersonal on
   tax, legal and pricing pages.
9. **The trade mark.** No filing for now. The public site opens with the possible conflicts of the read of
   2026-12-15 undecided, which is a risk the owner takes. The question comes back at the first revenue
   (`docs/LEGAL.md` §9).

## Consequences

- `docs/BRAND.md` holds the current text with examples in both languages. `docs/DESIGN.md` keeps describing the
  app as built until the design system replaces its tokens.
- The ban list loses its words of praise for care, and keeps points, levels and streaks, reassurance about the
  future and urging what comes next (`docs/CONTENT-STYLE.md` §2).
- The words are judged by whether a person would want to read them. The brand role proposes and never blocks.
- **Whom it loses**: people who want green and red, movement and news; people who want a rank to show; some who
  want no colour on a money page. For the last group Settings has a switch that takes the strip off Home.
- **What would change it**: three of five to eight people who hold crypto and read the stripes as a barcode or
  as decoration with the line under them in place, or who cannot say what was invested. Then "the letter" is
  built, with the strip as something a person can open. Whether that sitting happens is the owner's choice; it
  costs nothing.

## Disagreement

None that stands. The owner found the strip a little like a barcode and asked to see refinements; four were drawn
and shown, none was taken, and the strip stays as the reference draws it.

## Corrections recorded on 2026-12-30

- **Item 2, the line under the strip.** It is still never shortened, and it gives up its place in two cases, which
  `docs/BRAND.md` §5 names: to the link that opens a raised purchase, and in the picture a link shows.
