# ADR-0037: Scheduled jobs

Status: Accepted; superseded in part by ADR-0067 (the reminder job) · Date: 2026-10-16 · Deciders: planning session (research: `docs/research/stack-backend-security.md` §10–11)

## Context

Three scheduled jobs: reminder emails on each user's buy day in their timezone (M3), the daily append to the price history (M2), and the quarterly jurisdiction review (M2). Facts: Vercel Cron on Hobby runs once a day with ±59 minutes of precision and more frequent expressions fail deployment; on Pro it runs per minute; GitHub Actions schedules are free but imprecise and disabled after 60 days of inactivity on public repositories; Supabase pg_cron with pg_net runs inside the database at any cadence.

## Decision

| Job | Scheduler | Mechanics |
|---|---|---|
| Reminders (M3) | **Vercel Cron on Pro**, hourly, `GET /api/cron/reminders` protected by the `CRON_SECRET` bearer; **pg_cron + pg_net** calling the same route as the free, minute-precise fallback | select `reminder_prefs` with `next_due_at <= now()` (limit 200), insert into `reminder_sends (user_id, period)` and skip when the row existed, send through the `Mailer` port with idempotency key `reminder/<user_id>/<YYYY-MM>`, compute the next due instant in the user's IANA timezone (buy day clamped to the month's last day, local hour 09:00), `maxDuration = 60`. Idempotency lives in the table, so a double run sends nothing twice |
| Price-history append (M2) | **GitHub Actions**, daily at 01:17 UTC plus `workflow_dispatch` | fetch yesterday's close per coin from Kraken public OHLC, cross-check Bitstamp and Coinbase, compute the reference close, validate with zod (monotonic dates, positive prices, no gaps), append to `packages/data/prices/<coin>.json`, commit to `main` when the diff is append-only and valid, otherwise open a PR; `concurrency: price-history`; `permissions: contents: write`; a weekly job re-downloads 365 days and diffs |
| Jurisdiction and module review (M2) | **GitHub Actions**, quarterly (1 January, April, July, October at 06:23 UTC) plus 15 January, plus `workflow_dispatch` with a country filter | `anthropics/claude-code-action@v1` in automation mode with tools confined to `packages/content/**`, opens a PR; details in `docs/CONTENT-OPS.md` |
| Housekeeping | pg_cron nightly | purge tombstones older than 90 days; delete old `net._http_response` rows; recompute `next_due_at` for re-enabled reminders |
| Backups | GitHub Actions nightly at 03:00 UTC | `supabase db dump` → `age` → Cloudflare R2 bucket with EU jurisdiction (`docs/SECURITY.md` §10) |

## Consequences

- Vercel Pro ($20/month) is the launch tier anyway (Hobby forbids commercial use), so hourly cron costs nothing extra.
- Every job is idempotent and safe to run twice; every job has a manual trigger; every job's last run is visible (Actions logs, `cron.job_run_details`, Vercel cron logs).
- Secrets per job are minimal: `CRON_SECRET`, the mail provider key, the Anthropic API key, the R2 write-only token, the database URL for dumps.
- Pinned action versions by commit SHA, kept current by Renovate.

## Disagreement

None.

## Deviations

- 2026-11-11, the jurisdiction and module review: the owner decided to run it by hand, in their own
  Claude Code sessions with `/review-content`, instead of the scheduled `claude-code-action` job, so
  no model credential goes into CI. Two reasons: Anthropic's Consumer Terms §3 forbid access
  "through automated or non-human means, whether through a bot, script, or otherwise" except through
  an API key, and the owner declined an API account for about USD 25 a year. A reminder issue on each
  due date and a line at Claude Code's start replace the schedule (`docs/CONTENT-OPS.md` §2). The
  Anthropic API key leaves this ADR's list of secrets.
- 2026-11-27, the price-history append: until Kraken answers the owner's four questions (ADR-0036's
  Reading of 2026-11-27), the job writes to the private store behind a publish switch that is off,
  not to `packages/data` on `main`, and its logs hold no value. It reads Kraken's public OHLC endpoint
  at most once a second per address.
- 2026-11-30, the price-history append after Kraken's yes: Kraken answered the four questions yes
  (ADR-0036's Reading of 2026-11-30), so the append writes reference closes to `packages/data`
  once the publish switch's flags are on; until a pull request turns them on, the entry above holds.
- 2026-11-27, where the price-history append runs (ADR-0058): the job that writes the private store
  runs in the private repository dennisfsilva/proof-of-calm-closes, not in this one, so its logs are
  private and its own `GITHUB_TOKEN` writes; the Decision's `permissions: contents: write` is that
  token's. Its workflow is a byte-for-byte copy of `tools/data/closes-store.yml` (planned: M2),
  checked with `cmp`, that checks out this repository's `main` only and takes no ref input. This
  repository runs only a dry run that prints counts, `.github/workflows/data-dry.yml` (planned: M2).
- 2026-11-27, the price-history append's cross-check: Coinbase's public candles are not read until
  Coinbase consents in writing (ADR-0036's Reading of 2026-11-27 on Coinbase's terms), so the
  cross-check uses Bitstamp alone.
- 2026-12-01, the price history published (ADR-0036's Reading of 2026-12-01): `packages/data/prices`
  holds one EUR file per coin and an index, written from the private store by `tools/data/dataset.ts`.
  D5: a day without a close, or with Bitstamp's close alone, has no entry, so the Decision's "no
  gaps" now means that no day with a publishable close is missing. D7: until the scheduled refresh
  exists (a later session; it needs an owner credential), a session refreshes the folder by hand with
  `dataset.ts` and a pull request, not by a commit to `main`.
- 2026-12-03, the weekly re-read and the refresh's commit (ADR-0059): no weekly job. Each day's
  first run re-reads Kraken's latest 720 candles per pair, more than the 365 days above, which
  Kraken's yes covers (ADR-0036's Reading of 2026-11-27: its public OHLC endpoint, at most one
  request a second per address), and the store's merge counts a changed close as revised without
  storing it; Bitstamp's past candles are never read again (ADR-0036's Reading of 2026-11-23); the
  ECB's whole file is read on each run, and a changed committed rate stops `tools/data/ecb.ts`;
  `tools/data/dataset.ts` counts the published closes a refresh would change. Every line is a
  count. Once the owner creates the token, the refresh is to reach `main` by a pull request that
  the private job opens with it, merging by itself only when no published close changes; a
  revised close is to go out labelled `needs-owner`, which the owner merges after a session's
  review; a change between one and two sources on a published day never reaches `main`. Every
  refresh before the token exists is by hand (the entry above, D7). The secrets in the
  Consequences are to gain `DATA_PR_TOKEN`, held in the private repository once it exists.

## Corrections recorded on 2026-12-27

- 2026-12-27: the reminder job is superseded by ADR-0067: no monthly email is sent, so its schedule, its table and its
  sender are not built. The daily price append, the review run by hand, and jobs that are safe to run twice stand.
