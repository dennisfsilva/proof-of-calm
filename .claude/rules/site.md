---
paths:
  - "**/apps/web/src/site/**"
  - "**/apps/web/lib/site/**"
  - "**/apps/web/lib/counts/**"
  - "**/apps/web/middleware.ts"
  - "**/apps/web/messages/**"
tier: 2
security: true
proof: the request tests of every address the branch touches (status, noindex, canonical, the other language, sitemap) and its pages on all seven projects in both languages, with the run id
docs:
  - path: docs/UX.md
    sections: §3 (the public site); §12 (what is settled)
  - path: docs/design-reference/README.md
  - path: docs/BRAND.md
    sections: §2 and §3 (the voice, the words); §5 (the strip)
  - path: docs/DESIGN.md
    sections: §3 (the look rules); §5 (the type steps); §8 (the frame)
  - path: docs/LEGAL.md
    sections: §4 to §6 (where legal words stand, the pages, the questions for new words); §9 (what is open before the first public page)
  - path: docs/GROWTH.md
    sections: §2 (what people are told, the addresses); §6 (what is counted)
  - path: docs/ADR/0070-the-season-and-the-order-of-building.md
  - path: docs/ADR/0073-an-age-and-no-birthday.md
  - path: docs/ADR/0074-no-page-for-the-calculator.md
  - path: docs/ADR/0063-measurement-record.md
  - path: docs/ADR/0045-host-vite-spa.md
    sections: §6 and the Deviations of 2026-11-15, 2026-12-30, 2026-12-31 and 2027-01-01 (site pages, the island, the fragment; the table, the two looks; What to keep, the guide, the two answers, robots.txt, the calendar files; the landing page beside `/`)
  - path: docs/ENGINEERING.md
    sections: §4 (the islands' script budgets)
---

# The public site (apps/web)

Prerendered pages, each with at most one small script (an island), in Portuguese and English. Tier 2 because a page
states the law, shows dates a person may act on, is counted, and is seen by everybody.

Rules and the tool that checks each:

- **One table of pages**, `apps/web/lib/site/pages.ts`: name, address in each language, the languages it is built in,
  open to search or not, legal or not, counted or not. Head, header, foot, sitemaps, header rules, the UK routes, the route for a wrong address under `/pt` and the tests read it
  (`indexing.test.ts`, `vercel-config.test.ts`, `links.test.ts`). `apps/web/lib/counts/fields.ts` takes the counted pages
  from it, each from the day it is built, after the older counted paths it lists itself; `apps/web/middleware.ts` repeats every counted path
  as a literal list, so the branch that builds a counted page adds its path there (`fields.test.ts`). An address never changes once its page is open.
- Addresses have no slash at the end (`trailingSlash` is false), so a rule written for "/en/" misses "/en"; and
  `Disallow` in robots.txt matches by beginning, so "/en/price" covers "/en/pricing" as well (request tests).
- Every page of `docs/UX.md` §3 exists in both languages and names the other one both ways; the two pages behind the
  answers about shares and ETFs are Portuguese only. Nobody is redirected by address or browser.
- **The page is whole before any script runs.** An island holds no React and no words: the words stand in the markup, where
  the word lint reads them (`apps/web/scripts/bundle-islands.test.ts`, `pnpm validate:content`).
- No `style` attribute in the markup: the policy drops it. Widths and shades are SVG attributes and classes
  (`apps/web/e2e/csp.spec.ts`).
- Nothing typed on a page leaves the device: not in a request, not in an address (the old `/en/holding-date` keeps its
  date behind the `#` until it leaves). No page asks for a price; samples carry their closes from the build (the page's
  e2e request log).
- Figures and dates come from `packages/core`, at build time or in the island, never from the page's own arithmetic. One
  exception: how a read day of a chart compares with what had been invested, its difference and its percentage, is counted in
  `apps/web/src/site/islands/day-standing.ts`, because the core's functions bring 3.5 kB, and its test holds it to them. The
  days of the three samples are fixed in their data and the daily rebuild never moves them. Which day
  each age and each picture is counted to: `docs/UX.md` §3. The answer's shade and ruler change with its words, always together (`showAnswer` in
  `apps/web/src/site/islands/landing-answer.ts`).
- **The strips and charts of the landing page get their data and sentences from a `<template>` after each**
  (`strip-data.tsx` and `chart-data.tsx` in `apps/web/src/site/landing/`, read by `landing-strips.ts` and `landing-charts.ts` in
  `apps/web/src/site/islands/`; the test beside each of the first two compares what the script says with the app's own functions).
  A chart's holds every range that its row of buttons offers, and sends each day once (`landing-ranges.ts` works the row).
  The words of a read stripe or day stand in the same cell as the text at rest, one voice at a time
  (`apps/web/src/site/islands/readout.ts`), and nothing under them moves but for the one line `docs/UX.md` §3 allows
  (`landing-strips.spec.ts` and `landing-charts.spec.ts` in `apps/web/e2e/`).
- **The landing page's island has one day.** `apps/web/src/site/islands/landing.ts` reads it (`pageToday`) and hands it
  to each module it starts, every one in a task of its own, and reads it again when the reader comes back to the page: on
  another day each module counts anew (`CountTo`); a part of the page that moves is a module beside it and a line
  there. An age is marked with its purchase's day (`data-since`), its words come from the page's one template
  (`apps/web/src/site/landing/age-words.tsx`). The lines of the answer, and the day of the country's rule, come from one module each for the server and the script
  (`apps/web/src/site/landing/answer-lines.ts`, `rule-lines.ts` beside it). A text that changes holds its room with
  `apps/web/src/site/islands/room.ts` (the tests beside them; `apps/web/e2e/front.spec.ts`).
- What a page says is true on the day it is read: of the app, the price, the counts. A new count or a new thing kept in the
  browser changes the Privacy or Cookie-free page in the same pull request (`docs/SECURITY.md` §2, `docs/LEGAL.md` §5).
- No page links to the planner of M2 or offers to install it (ADR-0071).
- A page is opened to search only by a pull request that the owner merges (`docs/BUILD-PROMPT.md`).

Security checklist: the reviewer applies it (headers and CSP, input at the boundary, what is counted).

Empirical gate (named in the PR's Proof section): the request tests above and the page's e2e on all seven projects in
both languages, with scripts and without, green in the branch's CI run, with its id.

Escape hatch: a CSP relaxation follows `web.md`'s.

Review: tier 2 (reviewer with the security checklist, then a refuter over every finding), plus counsel and brand on words.
