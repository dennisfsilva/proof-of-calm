# ADR-0028: Analytics

Status: Accepted; counting in route handlers and server actions superseded by ADR-0045 (functions in `server/`); superseded in part by ADR-0063 (`events_daily` and its five events, the Analytics port's event list, Plausible behind a toggle) · Date: 2026-10-16 · Deciders: planning session (research: `docs/research/legal-regime.md` §3.8, `docs/research/stack-backend-security.md` §9)

## Context

The brief asked for privacy-first analytics or none, with a cookie-free setup so that no consent banner is needed. The research found that "cookie-free" is not the same as "consent-free": under the EDPB's 2023 guidelines on the technical scope of ePrivacy Article 5(3), a script that instructs the browser to send data is "gaining access" to the terminal, so cookieless script tools (Plausible, Umami, Vercel Web Analytics) need consent in Germany (§ 25 TDDDG, DSK guidance: visitor counting is not per se strictly necessary) and in Portugal (Lei 41/2004 has only the strictly-necessary exemption), are exempt in France only under the CNIL's audience-measurement conditions, and are exempt in the UK under the 2026 "statistical purposes" exception with an opt-out. Pure server-side counting from request logs, with no script and no identifier kept, is consent-free in all four. The CSP (no third-party scripts) points the same way.

## Options considered

1. **None at all.** Simplest; the builder flies blind on whether onboarding completes.
2. **Server-side counting**: a handful of events incremented in route handlers and server actions into one table of daily aggregates; no IP, no user id, no cookie, no script.
3. **Cookieless script analytics** (Plausible EU, Umami self-hosted, Vercel Web Analytics). Needs consent in DE and PT, a CSP exception, and a US processing question for Vercel's product.

## Decision

Option 2. One table `events_daily (day, event, count)` and five events: `plan_created`, `entry_logged`, `account_linked`, `reminder_sent`, `export_downloaded`. Traffic volume comes from Vercel's built-in observability (no script); errors from Sentry. CSP violation reports are counted the same way (directive and blocked URI only). No consent banner, and the cookie-free statement (`docs/LEGAL.md`) describes exactly this.

## Consequences

- Funnels, sessions and per-page metrics do not exist. If a product question ever needs them, the path is Plausible (EU) behind an in-app opt-in toggle (consent by action, no banner), recorded as a new ADR, never a default script.
- The events are counted in the shell's actions layer, never in the core, and never in local-only mode where no server is involved (so `plan_created` undercounts by design; the statement says so).
- Copy and legal pages can truthfully say: no cookies or local storage for tracking, advertising or analytics; only what the service you asked for needs.

## Disagreement

None. The brief said "prefer a cookie-free setup so no consent banner is needed"; this is the only setup that achieves it in all launch countries.

## Corrections recorded on 2026-12-08

ADR-0063, the measurement record, supersedes this record in part
(`docs/research/measurement-2026-12.md`, What it replaces in ADR-0028):

- Superseded: the table `events_daily (day, event, count)` and its five events, by one hash per UTC
  day of fixed path counts; the Analytics port's event list, since nothing in the app emits an
  event and the server counts the paths ADR-0063 lists; Plausible behind an in-app opt-in toggle as
  the path for a later product question, by the opt-in monthly ping that M4 builds,
  which adds no identifier of its own.
- Stays: no script, no identifier, no cookie and no consent banner; the CSP violation counts, whose
  store the path counts share; Sentry for errors. The cookie-free statement changes in the PR that
  builds the counts (ADR-0063's Consequences).

The legal read of 2026-12-08 corrects this record's Context and Disagreement (`docs/LEGAL.md` §9's
L1 item, `docs/research/legal-measurement-2026-12.md`): their reading that pure server-side counting
from request logs, with no script and no identifier kept, is consent-free in all four countries, and
"the only setup that achieves it in all launch countries", no longer stand. Whether a count made at
the server is a gaining of access under Art. 5(3) is open, and the product follows that item's
cautious default.
