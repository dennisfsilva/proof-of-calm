---
paths:
  - "**/apps/web/src/site/islands/**"
  - "**/apps/web/src/site/record*"
  - "**/packages/app/src/features/record/site/**"
tier: 2
security: true
proof: the page's e2e specs on desktop and iphone (no request carries an input, a reload keeps the record, the record file restores in the app) and its Lighthouse script budget, with the run id
docs:
  - path: docs/ADR/0067-public-site-and-four-destinations.md
  - path: docs/ADR/0069-seven-hard-lines.md
  - path: docs/ADR/0070-the-season-and-the-order-of-building.md
  - path: docs/UX.md
    sections: §3 (the public site)
  - path: docs/ROADMAP.md
    sections: M3 (the Done when items the branch serves)
  - path: docs/research/holding-date-tool.md
    sections: §5 (the island pattern's decisions)
  - path: docs/ADR/0045-host-vite-spa.md
    sections: §6 and the Deviations of 2026-11-15 (site pages, the island, the fragment) and of 2026-12-09 (the record page's island, its clock read, its foot, its long view drawn into prerendered svg, the file read's island built with esbuild's splitting, the keep page's island and its URL's lifetime, the keep page out of search, and the keep island's kept stamp) and of 2026-12-11 (the record page's own description)
  - path: docs/ADR/0036-market-data-providers.md
    sections: the Reading of 2026-12-10 (the coins the page lists and those the keep page still writes)
  - path: docs/ADR/0022-charts.md
    sections: the Reading of 2026-12-09 (the long view's text equivalent and its overlay svg)
  - path: docs/ENGINEERING.md
    sections: §4 (the record and keep islands' script budgets and their rule, the lazy chunk's budget, and the file read's caps)
  - path: docs/LEGAL.md
    sections: §2 (the hard lines); §4 (the sentences of the page as built)
  - path: docs/BRAND.md
    sections: §2 and §3 (the voice, the words)
  - path: docs/CONTENT-STYLE.md
    sections: §2 (the refused words)
  - path: docs/DOMAIN.md
    sections: §3.11 (the page's record, the coins it lists, its kept stamp, its long view, its file read and the keep page's record file) and §3.13 (the backup format the record file uses)
---

# The public record page (M3)

> 2026-12-27: this file describes the page as built. The public site of `docs/UX.md` takes its place
> (ADR-0067), and the counted doors and the price page go with it (ADR-0068). The page is frozen: only a
> defect is mended in it. New pages and islands follow `site.md`, and this file is deleted with the page
> (`docs/ROADMAP.md` M4).

The stateless page where a person types purchases or reads an exchange file and sees the record on
the device: its island `apps/web/src/site/islands/record.ts` (the long view drawn by
`apps/web/src/site/islands/record-chart.ts` and the Keep bar by `apps/web/src/site/islands/record-keep-bar.ts`, both bundled into it, and the file read loaded by
`apps/web/src/site/islands/record-file.ts` as its lazy chunk), its prerendered markup
(`packages/app/src/features/record/site/page.tsx`, prerendered by `apps/web/src/site/`), and its pure
half beside it in `packages/app/src/features/record/site/`. The page and its keep page also live at `/pt/record` and `/pt/keep` in pt-PT. Its keep page at `/en/keep` holds the
record file, then installing, then restoring: its markup `packages/app/src/features/record/site/keep.tsx`,
prerendered by `apps/web/src/site/record-keep.tsx` with the record page's foot and driven by its island `apps/web/src/site/islands/keep.ts`, which
shows its download control, hands the tab's record over as the record file and then writes the kept stamp under its own key for the Keep bar (`docs/DOMAIN.md` §3.11). Tier 2: it shows money and dates a
person may act on and hands over the record file the app restores. Every other island in
`apps/web/src/site/islands/` takes the same rules.

Rules and the tool that checks each:

- Nothing leaves the device but the request for a coin's price file: no amount, date or file row in
  any request (the page's e2e request log). A new request is a change to the trust block's list and
  to the measurement record in the same PR.
- Storage: the tab's sessionStorage only, nothing before Keep, and every outside link opens a new tab
  (the page's e2e: a reload keeps the record, a new tab does not). Two keys: the record `poc.page-record`, whose
  envelope never gains a key (the builds before b2b568532 remove a record holding one), and the kept stamp
  `poc.page-kept`, which only the keep island writes (the rollback read in
  `packages/app/src/features/record/site/kept.test.ts`; `apps/web/scripts/bundle-islands.test.ts`).
- No React in an island and no `features/` import outside the page's pure half
  (`apps/web/scripts/bundle-islands.test.ts`).
- Words live in the prerendered markup and its template rows, never in the island's code, so the
  banned-words lint and the formatting layer hold (`pnpm validate:content`; the page's tests).
- No native select: WebKit refuses one under the hashed CSP; chips and one search field
  (`apps/web/e2e/record.spec.ts`'s CSP violation listener on the iphone project; `apps/web/e2e/csp.spec.ts` runs on desktop only).
- Dates come from the core's holding functions, never from the page's own arithmetic; a country shows a date
  only with its reviewed meaning sentence. Germany shows none on the page as built (`docs/ROADMAP.md` M3); the
  pages that replace it show its dates (ADR-0065 item 4).
- The record file is today's backup format and restores in the app with the same purchases: a
  forward read test in `packages/core` and the page's e2e.
- The page lists no coin of `NOT_LISTED`, and the keep page still writes a purchase of one into the record file
  (ADR-0036's Reading of 2026-12-10, `docs/DOMAIN.md` §3.11; `packages/app/src/features/record/site/coins.test.ts`
  and `apps/web/e2e/record-keep.spec.ts`).
- The script stays under its budget in `apps/web/lighthouserc.json` (`pnpm --filter @proofofcalm/web lighthouse`);
  the exchange readers load on "Read a file" as the island's lazy chunk, which no page load fetches, under its own
  budget (`apps/web/scripts/bundle-islands.test.ts`).

Empirical gate (named in the PR's Proof section): the page's e2e specs green on desktop and iphone in
the branch's CI run, with its id, and the Lighthouse script budget for the page.

Escape hatch: a CSP relaxation follows `web.md`'s; a change to what leaves the device follows the
first rule above.

Review: tier 2 (reviewer with the security checklist, then a refuter over every finding), plus
counsel and brand on its words.
