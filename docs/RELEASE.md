# Release checklist

Nothing ships with a known defect. A release is a tagged commit on `main` that has passed the full
gate and this checklist; every merge to `main` goes to production, tagged or not
(`docs/OWNER-SETUP.md` §3). Preview deployments are not releases.

## Before every release

- [ ] The full gate is green on `main` (`.github/workflows/ci.yml`).
- [ ] No open issue labelled `bug` targets this release. Every bug fixed since the last release has a
      test that failed before the fix (link the PR).
- [ ] Visual snapshot changes were reviewed by a human on the PRs that changed them.
- [ ] `docs/` are current: new decisions have ADRs; `CLAUDE.md` commands still work from a clean clone
      (`pnpm install && pnpm turbo test`).
- [ ] Copy review: the banned-words lint passes on UI strings and content; new copy read once aloud.
- [ ] No page shows an `[Owner:` marker. `apps/web/src/site/owner-markers.test.ts` passes, which proves
      that, once no field of the owner file holds a marker, no page the build writes holds one, and names
      each page that does (`docs/LEGAL.md` §5); the owner file is `apps/web/messages/en.json`'s
      `legal.owner` and `apps/web/messages/pt-PT.json`'s three worded fields (`legalForm`, `mailHost`,
      `date`). Before the first share, search the built pages, those under `/pt/` included, for any
      `[Owner:` marker: the search must find none.
- [ ] Content dates: any jurisdiction or module touched has `lastReviewed` updated; nothing shows
      "under review" unintentionally.
- [ ] Performance: Today first-load JS under budget; Lighthouse mobile ≥ 95 on Today, Portfolio, Log,
      Plan on the preview.
- [ ] Accessibility: axe clean; one manual keyboard pass through the monthly loop; before launch and
      yearly a screen-reader pass (VoiceOver iOS, TalkBack Android), which includes a stacked table
      in Safari with VoiceOver, upright and sideways (`docs/DESIGN.md` §8).
- [ ] Offline: install the preview on one phone, go offline, open Today, log an entry, come back online.
- [ ] Storage migration: if the IndexedDB schema version changed, the migration ran on a fixture
      database from the previous release (automated test) and on a real device.
- [ ] Export/import round trip on the preview with the owner's data.
- [ ] Security headers and CSP verified on the preview (`curl -I`, browser console clean of CSP reports);
      `security.txt` expiry at least 6 months away.
- [ ] Dependencies: no known high or critical advisories (`pnpm audit`, CI scanner); lockfile committed.
- [ ] Changelog current: each session's docs sync adds the user-visible changes merged to `main`
      under `Unreleased` in `CHANGELOG.md`, in plain words (`docs/CONTENT-STYLE.md` §1 and §2), and
      the release PR gives that section its version and date (decided 2026-11-15).

## Additional before the public launch

Since 2026-12-27 there are two dates (ADR-0070): the public site by 2027-02-28 and the free app by
2027-04-01. This list still holds every paid or account item, and what a public page needs falls due
with the first date: the legal pages with the owner's identity and address, the mailbox, Vercel Pro,
the WAF rule, L1, the daily rebuild and the `PUBLIC_INDEXABLE` switch. The session that prepares the
public site puts those before the owner first. Where an item says "the first share", read the day the
first public page opens; the door pages and the price page that some items name go with the page of M3
(ADR-0068), and what those items check then holds for the pages that are counted in their place.

- [ ] Legal pages live and linked from the site's footer, onboarding and Settings → About: Terms,
      Privacy, Risk disclosure, Cookie-free statement, Contact/Impressum (`docs/LEGAL.md` §5).
- [ ] The four legal texts (Terms, Privacy, Contact/Impressum, the Cookie-free statement's launch
      text) signed by the owner through the needs-owner PR that fills in the owner's identity, which
      only the owner merges; their visual baselines rendered after that merge.
- [x] The owner's name question: answered. The name stays, no trade mark is filed for now, and the
      question comes back at the first revenue (ADR-0066 item 9, `docs/LEGAL.md` §9).
- [ ] Vercel Pro in place, since the free tier forbids commercial use (ADR-0005).
- [ ] One mailbox at the domain for contact, privacy and DSA mail, with its mail host's phrase in the
      owner's `mailHost` field (`docs/LEGAL.md` §5); it also receives `security@proofofcalm.com`
      (`docs/OWNER-SETUP.md` §4).
- [ ] An address that is not the owner's home: a domiciliation or coworking address
      (`docs/LEGAL.md` §5's Contact row).
- [ ] The identity fields filled in on the legal pages from the two items above (`docs/LEGAL.md` §9,
      Settled on 2026-12-11).
- [ ] L1 (`docs/LEGAL.md` §9) put before the owner again: ADR-0070 item 7 changes what is counted,
      and the owner's weighing of 2026-12-11 was made for M3's page.
- [ ] The rest of `docs/LEGAL.md` §9, "To weigh before the first public page", put before the owner:
      the chart without a sentence on past performance, the address, the two questions on the price data.
- [ ] The legal read of "Before you sell" done and clear, or the pricing page names the document alone
      (ADR-0068 item 3).
- [ ] The início de atividade declared before the first payment (`docs/LEGAL.md` §9).
- [ ] Portuguese (pt-PT) read by a native reader before the language picker shows it
      (`docs/CONTENT-STYLE.md` §8). German stays hidden (ADR-0061).
- [ ] The owner's first `/review-content` run made, the review pipeline's one manual run
      (`docs/CONTENT-OPS.md` §3).
- [ ] The simulator, linked from Learn since 2026-12-01 (#680): its attribution text under every price and chart (ADR-0036).
- [ ] Before the public pages under `/en/` and `/pt/` are indexed: a daily production rebuild in place, since they
      render at the build's UTC date (ADR-0045, Deviations of 2026-11-15). The mechanism: a Vercel
      deploy hook called once a day by a scheduled workflow, which fails when production does not
      show the day's build afterwards: `.github/workflows/daily-rebuild.yml` at 00:17 UTC, which
      reads the build-date meta of `/en/holding-date` (`tools/rebuild/check.ts`) and ends with a
      notice until the owner stores the hook (`docs/OWNER-SETUP.md` §3). GitHub switches a public repository's schedule off after 60
      days without activity (GitHub's documentation, read 2026-11-19), so that failure has to be
      seen.
- [ ] The `PUBLIC_INDEXABLE` switch (ADR-0045, Deviations of 2026-11-15), the owner-approved PR that
      opens the public pages under `/pt/` and `/en/` to search by 2027-02-28 (ADR-0070), merged after
      brand's search polish of those pages (`docs/GROWTH.md` §4.1). True before it is merged: the legal
      pages merged (#255), the daily rebuild running, Vercel Pro in place (above), and a visitor walked
      through the public pages.
- [ ] The counted pages' robots.txt lines decided in the switch's PR. Their `Disallow:` lines
      (`COUNTED_PREFIXES` in `apps/web/lib/site/indexing.ts`, #833) keep crawlers from ever fetching
      those pages, so crawlers never see the pages' noindex (#838), and the indexable record page links
      to the door, price and keep pages. Google's documentation (read 2026-12-10,
      https://developers.google.com/search/docs/crawling-indexing/block-indexing): "For the noindex rule
      to be effective, the page or resource must not be blocked by a robots.txt file, and it has to be
      otherwise accessible to the crawler. If the page is blocked by a robots.txt file or the crawler
      can't access the page, the crawler will never see the noindex rule, and the page can still appear
      in search results, for example if other pages link to it." The PR takes one of two options: drop
      the `Disallow:` lines and accept crawler visits in the counts, or keep them and add
      `rel="nofollow"` to the record page's links to the door, price and keep pages.
- [ ] UK handling implemented as decided in ADR-0029 and tested; the two checks below run once
      from a UK vantage point against the production domain, because the e2e suite only injects
      Vercel's geolocation header (ADR-0045 Risks).
- [ ] The explanatory page proven live: a request from a UK vantage point gets it with 451
      for `/`, `/today` and `/manifest.webmanifest`, and 200 for the legal pages and `security.txt`.
- [ ] An installed PWA opened once from a UK vantage point, so the installed-shell leakage that
      ADR-0029's Reading of 2026-11-05 accepts is measured, not assumed: note what the shell shows
      and what `/api/prices` answers.
- [ ] The service-worker kill switch `apps/web/public/serwist/sw.js` (ADR-0045 §5) removed: the
      Next-era registrations it unregisters are gone once every pre-launch install has opened the
      app again; the launch is that line.
- [ ] Error reports, only if they come with the app; nothing sends them today (`docs/SECURITY.md` §11):
      the pages that say what leaves the device name them first (`docs/LEGAL.md` §2, line 6), and a test
      event that holds an email and an amount arrives with both redacted.
- [ ] The WAF rate-limit rule set on the API and the counted paths (`docs/SECURITY.md` §2, the request-floods
      row) and tested with a load script (429 at the edge). The script is written with the WAF rule (`docs/OWNER-SETUP.md`,
      Vercel), since it can prove a 429 only once the rule exists.
- [ ] A request from the United Kingdom to a door page or the price page answers 451 and adds nothing
      to the counts: checked on production from a UK address (a VPN), since Vercel's documents
      (Routing Middleware, `vercel.json`'s routes, the Build Output API) do not say whether Routing
      Middleware runs before the routes, and the UK block is a routes entry with a `has` condition on
      `x-vercel-ip-country` (`apps/web/vercel.json`). If such a request is counted, the counting
      middleware (`apps/web/middleware.ts`) skips requests whose `x-vercel-ip-country` is `GB` before
      the first share, with ADR-0063 and the Privacy text changed in the same pull request.
- [ ] The bundle secret scan (`tools/scan/secrets.ts`) running inside Vercel's production build,
      the only build with the production values, so it compares them as well as the shapes
      (`docs/SECURITY.md` §8).
- [ ] The Risk page's seven official links (`apps/web/src/site/risk-links.ts`) read again: each
      still opens and says what its label says; then their `READ` day there, which
      the page shows as "Link checked", set to the day of that reading. Nothing else ages it.
- [ ] Domain: HTTPS with HSTS, `www` redirect, apex serving the app, DNS CAA record.
- [ ] Status and contact: a support email that is read; a way to report a security issue.
- [ ] The coin request address: `COIN_REQUEST_ADDRESS` in `packages/app/src/lib/contact.ts` set to an
      address that is read (ADR-0052); while it is null the coin editor shows the rule and no email link.
- [ ] What is counted is what ADR-0070 item 7 names, by ADR-0063's method; the cookie-free statement is
      true.
- [ ] A rollback plan: the previous production deployment can be promoted in Vercel within minutes;
      IndexedDB schema changes are backward compatible for one release: rows of a later
      `schemaVersion` or `encVersion` are left in place, unread, by the previous build, which shows
      the newer-version screen over a newer plan and one line on Today over newer entries (ADR-0019
      readings; `docs/CONTENT-STYLE.md` §3, "Newer version"). The device-local preferences and prices carry no version: the previous build
      reads them ignoring fields it does not know, and a preferences write keeps the fields it
      ignored on the row (`idb-store.test.ts`, the rollback write test). A field narrowed there, or
      removed from the price record, is not backward compatible (the previous build resets the
      preferences and deletes a price record it cannot read) and is shipped like a version bump. A
      field removed from the preferences stays on the row, since the merged write keeps every key
      the build does not know, so the previous build reads its kept value; removing it needs an
      explicit delete (a numbered migration or a write that drops the key). A database version bump (a new
      migration) cannot be: the previous build gets a
      `VersionError` and shows its failure screen. Such a release says so in its PR, ships the
      reader of the new shape one release before the writer where it can, and is rolled forward,
      not back, once deployed.
- [ ] The owner's own prototype export compared with the prototype on the owner's own device: Today's
      lead, Portfolio's Invested and Value, whether the import reported adjustments, and one
      purchase's holding date. No file is handed to a session (decided on 2026-11-23 on the owner's
      delegation of 2026-11-18; not the owner's own review or signature).
- [ ] On the owner's iPhone, in the same install of the web app (added on 2026-11-25): Start here's
      JSON backup download produces a file in an installed iOS app, and the bottom bar clears the
      home indicator (`docs/DESIGN.md` §7).
- [x] Repository visibility decided (`docs/LEGAL.md` §9): public since 2026-11-08, from a fresh
      history with no personal email address (ADR-0051). A licence is still the owner's choice.

## Additional before accounts

There are no accounts, and none is decided. Backups, RLS and account deletion wait for the day sync is
(`docs/PRODUCT.md` §6). The reminder job is void, since no monthly email is sent (ADR-0067), and the
store listings wait for the store apps (ADR-0070 item 4).

The first two moved here from the launch list on 2026-11-15, following `docs/ROADMAP.md`'s cuts
from M2 of 2026-10-30: there is no server data before accounts, and the milestone that sends the first email picks the
mail provider (ADR-0026). Since 2026-12-27 the email item below is due earlier: before the list of
two emails a year opens on the public site (ADR-0067 item 9).

- [ ] Backups configured; a restore drill performed and logged in `docs/SECURITY.md`.
- [ ] Email domain authenticated (SPF, DKIM, DMARC) as soon as the provider is picked, so the domain
      ages before the first reminder is sent.
- [ ] RLS tests pass; a manual attempt to read another user's rows fails.
- [ ] Account deletion verified end to end; data export from the server verified.
- [ ] Reminder job idempotency verified (run twice, one email).
- [ ] Store listings reviewed against the copy checklist; screenshots from the real app.

## Release steps

1. Merge the release PR (version bump, changelog); Vercel deploys the merge to production.
2. Tag `vX.Y.Z` on that commit; the tag marks the release and deploys nothing.
3. Smoke test production: open Today, log and delete an entry, export, offline check.
4. Watch the runtime logs for one hour, and the error reports once the app sends any.
5. Note anything learned in the document that owns it or a new ADR; `CHANGELOG.md` holds only
   what users see.

## Versioning

Semantic versions for the app. The IndexedDB database has its own integer version, the number of
migrations, raised only with a migration and a test. Each entity's payload has another,
`schemaVersion`, which the stored rows and the export file carry; `docs/DOMAIN.md` §2 owns the
numbers. A payload version rises only with an upgrade path, either an upgrade on read
(`docs/ADR/0019-persistence.md` Readings, "Row shape") or a database migration, and with forward and
rollback read tests. A new payload version is read by one release before any release writes it: rows
and files are written at the lowest version that holds their data (`docs/DOMAIN.md` §2.1). Plans v4,
which record an acknowledgement's language, are read from the release that adds them and first
written by a later release that ships a translation that counsel approved. Every English acknowledgement
stays the v3 plan. The
newer-version screen (`packages/app/src/features/shell/newer-version.tsx`) ships in a release
before any release writes a higher row version, so the build a rollback returns to shows it. Until
the first `vX.Y.Z` tag, a release in this section is a production deployment of a `main` commit,
since every merge to `main` goes to production: a reader is in production before its writer merges.
