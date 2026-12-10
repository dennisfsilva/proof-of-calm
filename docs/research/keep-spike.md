# The spike behind M3's Keep

Research date: **2026-12-08**. Scope: Done when 3 of `docs/ROADMAP.md` (M3), the record of session
3's spike. The sources are issue #767: the design notes and the owner's steps in its body, and its
two comments of 2026-12-08, "Spike measurements (2026-12-08)" and "iOS and Vercel facts for Keep
(2026-12-08)". Every number and fact below comes from them. The iPhone row (§7) is the owner's,
reported on 2026-12-10, and it settles the decision in §8.

## 1. The question

Done when 3 asks three things:

1. Whether a record file the page writes, in today's backup format with a plan that has ended,
   restores sanely in today's app: each screen read; `extra`, `sell` and `held` entries; estimated
   lines marked; more than 20 coins; non-euro rows.
2. The page's measured script size, with the readers loaded on "Read a file".
3. On the owner's iPhone, where the download lands and whether the installed app can pick the file.

The answer decides whether Keep ends at the file or also opens the app.

## 2. Method

- The branch: `spike/keep` at e7a63e20218f72e41a0d0d8f704570d2bd918103. It is never merged and has
  no PR. It changes only `apps/web`: 9 files, +633 −2, nothing in `packages/core` or the app's
  storage. The backup format (`docs/DOMAIN.md` §3.13, `packages/core/src/schema/backup.ts`) is read,
  not changed.
- The preview: https://proof-of-calm-git-spike-keep-incubating.vercel.app/en/keep-spike, behind
  Vercel's sign-in. Its Vercel status is `success`.
- The files exist only on that branch, so they are cited at the SHA:
  [the record](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/src/site/islands/keep-spike-record.ts)
  and [its unit test](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/src/site/islands/keep-spike-record.test.ts),
  [the island](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/src/site/islands/keep-spike.ts),
  [the readers](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/src/site/islands/keep-spike-readers.ts),
  [the page](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/src/site/keep-spike.html),
  [the e2e spec](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/e2e/keep-spike.spec.ts)
  and [the size script](https://github.com/dennisfsilva/proof-of-calm/blob/e7a63e20218f72e41a0d0d8f704570d2bd918103/apps/web/scripts/keep-spike-size.ts).
  The branch also changes `apps/web/scripts/build.ts` and `apps/web/scripts/bundle-islands.ts`.
- What ran, and where:
  - The unit tests of the record: 9 passed. `pnpm check` passed in 6 steps, and `pnpm lint:dead`
    flagged nothing.
  - The size table: `node apps/web/scripts/keep-spike-size.ts` on the branch (§5).
  - The restore: the e2e spec, run locally with `PORT=3100` (port 3100) on two projects: desktop
    (Chromium) and iphone (Playwright's WebKit on Windows). A local WebKit result is provisional:
    CI's Linux WebKit and a real iPhone can differ.
  - The iOS and Vercel facts: Apple's, WebKit's and Vercel's own pages, each fetched on 2026-12-08
    (§6).
  - The owner's iPhone: the nine steps on 2026-12-10, reported in the owner's sitting (§7).

## 3. The restore in today's app

In a fresh browser context the spec opens `/today`, taps "import a file" (it leads to Settings, the
tab "Currency & data"), chooses the file and taps "Import this backup". Each currency's file ends
with "Plan imported. Entries now: 70." Both files download as `proof-of-calm-backup-2026-12-08.json`.

Each screen in each run, local, 2026-12-08:

| Screen | desktop, EUR | desktop, USD | iphone, EUR | iphone, USD |
|---|---|---|---|---|
| `/` | no screen error | no screen error | no screen error (a) | no screen error (a) |
| `/today` | no screen error | no screen error | no screen error (a) | no screen error (a) |
| `/log` | no screen error | no screen error | no screen error (a) | no screen error (a) |
| `/plan` | no screen error | no screen error | no screen error (a) | no screen error (a) |
| `/portfolio` | no screen error | no screen error | no screen error (a) | no screen error (a) |
| `/settings` | no screen error | no screen error | no screen error (a) | no screen error (a) |
| The spec | 3 passed in 12.0 s, every soft check passing | (same run) | 1 passed, 2 failed (a) | (same run) |

(a) Each of the two iphone failures is the soft page-error check only: one unhandled "Fetch API
cannot load …/api/history/<coin> due to access control checks", from a history fetch cut off when
the spec moves to the next screen. The comment does not name the screen. Everything else passed on
iphone: the import line, no screen error, the estimate label, the held and sell rows, the 24 coins
and the currency amounts (§9).

What the screens show:

- **Log.** "(estimated)" appears in the detail of the 5 Mar 2025 row, for example
  "0,00005882 BTC (estimated)" for 5,00 US$. It also shows "Coins added" and "Sale" rows.
- **Portfolio.** All 24 coins: Invested 3580,00 US$, Fees 4,00 US$, P/L +66,0 %, and "No recorded
  cost for 0,5 BCH".
- **Plan.** "1430,00 US$ invested. Buying ended on 31 Mar 2025." and "3 entries of coins added with
  a recorded cost are not in the amount invested above."
- **Amounts.** US$ in the USD file, € in the EUR file.

The record file. `keepSpikeRecord('EUR' | 'USD')` builds it through `exportBackup` and
`writtenBackup`, which write version 4, the lowest version that holds it, since
`riskAcknowledgedAt` is null.

- The plan: Portugal, 20 coins (the format's limit), buying ended on 2025-03-31, with `lastBuy`
  equal to `endedBuyingOn`.
- The entries: 70, on 24 coins: 4 `held` (one with amount `null`, one with `0`), a lump, two monthly
  buys, 4 extras, 2 sells and 3 one-tap estimates.
- HBAR, ICP, BCH and ARB appear only in entries, not in the plan.
- A plan with 21 coins is refused with `invalid-backup` on `plan.coins` (a unit test).

The readers on the same page: the readers chunk is requested 0 times before "Read a file" and once
after. Kraken's synthetic file (`packages/core/test/exchange/kraken-synthetic-2025-12.csv`) gives
10 movements with 21 left out; Trade Republic's
(`packages/core/test/exchange/trade-republic-synthetic.csv`) gives 4 movements with 9 left out.

Defects: none confirmed on desktop.

## 4. The format's limits

- A plan holds at most 20 coins and one currency (ADR-0053). A person's record of more than 20 coins
  carries the rest in entries only, as HBAR, ICP, BCH and ARB do here. The 21-coin plan is refused.
- A record in two currencies does not fit one file: the spike's non-euro rows are a second file
  whose plan is in USD.
- The coins off the plan read in today's app: Portfolio lists all 24 coins, and BCH, one of the coins
  off the plan, reads "No recorded cost for 0,5 BCH". Plan says what its amount leaves out: "3 entries of coins added with a recorded cost are not in the amount invested above."

## 5. The script size

Measured by the size script on the branch, in bytes, 2026-12-08. The core, zod and other columns
give raw bytes by input package, from esbuild's metafile.

| Bundle | Files | Raw | br q3 | br q5 | br q9 | br q11 | core | zod | other |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Keep island: entry and its static chunks | 2 | 52289 | 19523 | 18034 | 17923 | 16811 | 11936 | 28971 | 10522 |
| Readers chunk, lazy on "Read a file" | 1 | 11985 | 5245 | 4847 | 4834 | 4566 | 11633 | 0 | 173 |
| Readers and the plan step (planExchangeImport), lazy | 3 | 24574 | 10834 | 9991 | 9981 | 9476 | 23770 | 0 | 171 |
| Base: the holding-date island (ISLANDS, no keep) | 1 | 29223 | 10330 | 9592 | 9533 | 8982 | 2830 | 23385 | 3007 |

What each row holds:

- The Keep island is the page's script on load: the downloads and the "Read a file" button. Its
  "other" bytes include the spike's sample record (24 coins and 70 entries with invented prices),
  which the real page does not carry. zod is its largest input, 28971 raw bytes of 52289.
- The readers chunk is what "Read a file" loads: Kraken's and Trade Republic's readers.
- The third row adds the plan step, `planExchangeImport`, to the readers.
- The base is today's holding-date island, built from the same worktree without Keep.

The gap: the page's own interface (session 5a's search field, lines, chart and country choices) is
in no row. The planner cut a stand-in for it (#767's design notes), so the Keep row leaves out the
interface and still carries the sample record.

Budgets proposed. These are proposals; sessions 5a and 5b set the final figures and record them
where the budgets live (`docs/ENGINEERING.md` §4).

| Session | What it covers | Proposed | Measured here | Headroom |
|---|---|---|---|---|
| 5a | The page's script on load (the island and its static chunks) | 24576 B (24 KiB), brotli q5 | 18034 B, Keep island, q5 | 6542 B (36 %), before the sample record leaves |
| 5b | The script "Read a file" loads | 12288 B (12 KiB), brotli q5 | 9991 B readers and plan step; 4847 B readers alone, q5 | 2297 B over the readers and plan step (23 %); 7441 B over the readers alone |

The method that sets the final figure: measure the branch against a base built in the same
worktree, at brotli q5, q9 and q11 beside q3, as `docs/BRIEF-LESSONS.md` says of Today's size gate
(q3's noise exceeds a small headroom). The proposals use q5 because the q5 and q9 columns above
differ by at most 111 B, while q3 sits 1489 B above q5 on the Keep row.

## 6. The iOS and Vercel facts

Fetched on 2026-12-08 from Apple's, WebKit's and Vercel's own pages, each with the version it names.
A fact no fetched page settles is marked not established.

### iOS: Safari's downloads and Home Screen web apps

| Question | Answer | Established | Source and version |
|---|---|---|---|
| Q1a. The prompt shown when the page starts the download | No fetched page describes it; the owner's test records it | no | none |
| Q1b. The folder it lands in | The Downloads folder in iCloud Drive or On My iPhone, or an Other location, set at Settings > Apps > Safari > Downloads; no default named, nothing on blob URLs | yes | https://support.apple.com/guide/iphone/customize-safari-settings-iphb3100d149/27/ios/27, iPhone User Guide, iOS 27 (the iOS 26 page is identical) |
| Q1c. Finding it afterwards | Files app, Browse, iCloud Drive, Downloads; or Safari's Downloads button next to the search field | yes | https://support.apple.com/en-us/102440, no version named, published 2025-12-17 |
| Q2a. The same download in a standalone Home Screen web app | No fetched page says whether it works or where the file goes | no | none |
| Q2b. A file input picking from Files there | WebKit documents only that a `webkitdirectory` input opens the document picker on iOS | no | https://webkit.org/blog/16574/webkit-features-in-safari-18-4/, Safari 18.4 |
| Q2c. Its storage and cookies separate from Safari's | Yes; neither source names IndexedDB or localStorage individually | yes | https://developer.apple.com/videos/play/wwdc2023/10120/ (WWDC23, 2023) and https://webkit.org/tracking-prevention/ (no version) |
| Q2d. Safari's cookies copied when the app is added | Yes, the login state included; no other storage is copied | yes | https://webkit.org/blog/14787/webkit-features-in-safari-17-2/ and https://developer.apple.com/documentation/safari-release-notes/safari-17_2-release-notes, iOS and iPadOS 17.2 (Safari 17.2, released 2023-12-11) |

Not established, with what was searched:

- Q1a: Apple's support page 102440; the iPhone User Guide's pages on Safari settings, downloaded
  files and browsing (iOS 27) and its topic lists (iOS 13, 15, 18, 27); every Safari release note
  Apple lists (12 to 27.3); WebKit's posts for Safari 13, 17 beta, 17.2, 18.4, 26 beta, 26.0 and
  27 beta to 27.2. Apple names only Download Linked File in the long-press link menu; nothing covers
  blob URLs.
- Q2a: the same release notes for download, blob, Home Screen and web-app items; WebKit's posts on
  Web Push for web apps (16.4) and Updates to Storage Policy; the guide's Turn a website into an
  app; WWDC23's What's new in web apps. The only web-app download fixes (Safari 17.2) name no iOS
  behaviour.
- Q2b: the same, plus Apple's archived Creating Compatible Web Content (2016: file inputs work on
  iOS 6 and later), WebKit's Clipboard API Improvements (2018), WWDC19 sessions 203 and 515, and
  the iCloud.com upload guide. Only a user report, bugs.webkit.org 319985 (Safari on iOS 26.5.2),
  picks a PDF from Files through a file input: not WebKit's statement, and not a web app.

### Vercel: a protected preview in a Home Screen web app (Hobby)

Listed for the owner only, with no recommendation: each option makes a preview reachable without a
sign-in, and whether to use one is the owner's decision. All four are available on Hobby.

| Option | What it does and exposes | Source |
|---|---|---|
| Shareable Links (one per account on Hobby) | A copied link's query parameter opens the branch's latest preview, or one commit's, to anyone with the link, until revoked | https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links, https://vercel.com/docs/deployments/sharing-deployments |
| Protection Bypass for Automation | A project secret in the `x-vercel-protection-bypass` header or query parameter skips protection; `x-vercel-set-bypass-cookie=true` sets a cookie for later requests. Exposes every deployment of the project to anyone with the secret, until revoked; it also skips Firewall system mitigations and Bot protection, and URLs leave it in logs and history | https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation, https://vercel.com/docs/deployment-protection/automated-agent-access |
| Vercel Authentication off | Removes the login from every deployment URL of the project, previews included; Hobby cannot keep only production protected | https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication |
| Deployment Protection Exceptions | Makes one named preview domain, such as a branch URL, public, for its existing and future deployments, until removed | https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/deployment-protection-exceptions |

The owner's steps for each option are in #767's facts comment.

Not established: whether Safari's Vercel sign-in or bypass cookie reaches a Home Screen web app,
whether that app keeps the added page's query string, and whether Vercel's login completes inside
it (no vercel.com docs page covers iOS, Safari or Home Screen apps; its sitemap, 2026-12-08);
whether a Shareable Link sets a cookie; whether viewing through one needs a Vercel account (the
sharing page and the Vercel Authentication page disagree); whether a dashboard-made Shareable Link
expires (only the REST API says one without `ttl` never expires); the bypass cookie's lifetime and
host; the dashboard step that switches Vercel Authentication off.

### What the facts mean for Keep

- The download goes to Files' Downloads folder, in iCloud Drive or On My iPhone, by the Safari
  setting (Q1b, Q1c).
- A Home Screen web app has its own storage (Q2c). A record kept in Safari's page does not reach the
  installed app except through the file.
- Since iOS 17.2, Safari's cookies are copied at Add to Home Screen (Q2d), so signing in to Vercel in
  Safari before adding the app carries over, as far as Apple's pages say; Vercel's pages do not
  cover it.
- Whether a standalone web app downloads (Q2a) and whether its file input picks from Files (Q2b) are
  not established. The owner's row answers both.

## 7. The iPhone row

| Device | Where the file landed | Picked in the installed app | The screens | Date |
|---|---|---|---|---|
| The owner's iPhone | Files' Downloads folder | Yes: Files opened, the file was picked, and "Plan imported. Entries now: 70." appeared | Fine: none stayed loading; Portfolio's charts could not load on the protected preview (below) | 2026-12-10 |

The owner's steps, as the spike page shows them:

1. In Safari, open this page; sign in to Vercel if asked.
2. Tap "Download the record (EUR)" and accept; note what appears.
3. In the Files app, find proof-of-calm-backup-….json; note its folder.
4. Back in Safari, open this preview's /, tap Share, "Add to Home Screen", Add.
5. Open the app from the Home Screen; sign in to Vercel again if asked (if the sign-in does not
   stick, say "blocked at sign-in" and do steps 6 to 9 in Safari).
6. On Today, tap "import a file" (Settings, the tab "Currency & data"), then "Choose a file": note
   whether Files opens and the file can be picked.
7. Tap "Import this backup"; the line "Plan imported. Entries now: 70." should appear.
8. Note whether the screen stays loading (greyed) for more than 10 seconds.
9. Open each tab once; note any screen that looks wrong.

The one reply asked for: "1: where the file landed · 2: picked yes/no · 3: screens fine/stuck".

The owner's reply, 2026-12-10: "1: Files › Downloads · 2: picked yes · 3: screens fine".

- The file: the owner found it under Downloads in Files, with neither iCloud Drive nor On My iPhone
  in front of it (§6, Q1b and Q1c).
- The Home Screen app opened past Vercel's sign-in, so no step ran in Safari instead.
- Step 4 needed spelling out. "This preview's /" is the preview's root address. Share sits behind
  the ••• button on iOS 26 and later, then "Add to Home Screen" and "Add". The keep page's install
  lines name the same items (`keep.install.iphone`).
- Portfolio's charts read "The price history could not be loaded, so there is no chart. Open
  Portfolio again to retry" for every coin. The app's API client fetches with `credentials: 'omit'`
  (`packages/app/src/lib/adapters/api-client.ts`), so the preview's Vercel protection turns
  `/api/history` away. Production answers it: `/api/history/BTC` returned 365 closes on
  2026-12-10. It is the preview's lock, not a defect of the app or of Keep.

## 8. Keep

Decided on 2026-12-10 by the owner's iPhone row (§7): Keep is the file plus "open the app". The
file lands in Files' Downloads folder, and the installed app picks it and restores the plan. Until
the row, the provisional decision ended Keep at the file. The file restored sanely in today's app on
desktop and on local WebKit (§3), and the download's folder in Safari was established (§6), but
whether the installed app could pick the file was not.

What each answer of the row would change (the first line applied):

| The row says | Keep |
|---|---|
| The file lands in Files and the installed app picks it | The file plus "open the app" |
| It lands, but the installed app cannot pick it | Keep ends at the file; session 5c's install steps restore from Safari |
| The download fails | Session 5c takes the share button the plan cut (`navigator.share` with files), and the spike runs again, recorded as a dated entry in this file |

## 9. The carry-over from #755

- `aria-busy` after the import: `main#main` was not busy after the import on local desktop and
  local WebKit. Desktop cleared it in 3 ms (EUR) and 8 ms (USD), iphone in 5 ms for each; it never
  reached the 10 s cap. The owner's iPhone confirmed it on a real device on 2026-12-10: no screen
  stayed loading (step 8).
- The WebKit page error: an unhandled "Fetch API cannot load …/api/history/<coin> due to access
  control checks", when the spec moved to the next screen during a history fetch (§3, note a). The
  history fetch's rejection may not be caught. It is a watch item for CI's Linux WebKit or the
  owner's iPhone, not a defect: neither has confirmed it. On the owner's iPhone the history fetch
  failed for another cause, the preview's lock (§7). Portfolio showed its could-not-load line, so
  that rejection was caught, and the page error itself was not seen.
