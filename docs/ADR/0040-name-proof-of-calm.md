# ADR-0040: The name is Proof of Calm

Status: Accepted; superseded in part by ADR-0066 (when the name is filed as a trade mark) · Date: 2026-10-17 · Deciders: owner

## Decision

- In copy: "Proof of Calm". The wordmark: "proof of calm" in lowercase on one line (`docs/DESIGN.md`
  §1). The paid tier: "Plus", or "Proof of Calm Plus" where the full name is needed.
- Domains: proofofcalm.com is the one address and proofofcalm.app redirects to it (`docs/GROWTH.md`
  §2.6).
- Repository and folder: `proof-of-calm`. Workspace packages: the `@proofofcalm/*` scope; the root
  package `proof-of-calm`.
- Files and formats: `proof-of-calm-backup-YYYY-MM-DD.json` with `format: 'proof-of-calm'`, and
  `proof-of-calm-log-YYYY-MM-DD.csv` (`docs/DOMAIN.md`).
- The WebAuthn Relying Party ID is proofofcalm.com (ADR-0030, item 7); product mail is sent from
  mail.proofofcalm.com (ADR-0026).

## Consequences

- Before anything public ships: the TMview search and, if it is clean, the EUTM filing
  (`docs/LEGAL.md` §1). A conflict supersedes this ADR before launch.

## Readings

### The name read of 2026-12-15

The decision stands. M4's name read under ADR-0062 (`docs/research/trademark-registers-2026-12.md`
and `docs/research/trademark-oppositions-2026-12.md`, cited by quote id) found:

- No record of "proof of calm" or "proofofcalm" in INPI Portugal's index (N3.q1, N3.q2), and none
  holding "of calm" in classes 9, 41 or 42 (N3.q3, N3.q36). The index holds national, EU and
  international rows (the registers file's method note). It is not EUIPO's register, and that the
  two hold the same marks is an inference (that file's N3 Reading 1).
- Earlier marks in 9, 41 or 42: the CALM EUTMs the 2026-11-09 search gave to Calm.com and Axiell,
  still rows in that index (N3.q4, N3.q5); two CALM EUTM rows not named before, 768481 and 18267986
  (N3.q25, N3.q6); Calm.com's CALM HEALTH with an EU statement of grant, gazette 15.06.2023 (N3.q16,
  N3.q17); PROOF, IR 1665984, granted for the EU in 41 and 42 "in the field of art" (N3.q18 to
  N3.q20, N3.q42); IR 1865300, with an EU statement of the goods granted, gazette 29.01.2026
  (N3.q22). Rasa's CALM, class 9, has a total provisional refusal for the EU (N3.q13) and a
  limitation (N3.q14, N3.q39); the refusal's ground and outcome are not established.
- At the US Board, 55 proceedings name Calm.com (N1.q1); none of its 14 oppositions reached a
  decision on the merits (an inference from the history entries, the oppositions file's N1 Reading).
- Not established: any EUTM's owner or status, since EUIPO's registers did not answer or refused
  every request;
  Calm.com's EU oppositions; confusion between Proof of Calm and any mark found.

Each mark is a possible conflict, not decided, so the clause "A conflict supersedes this ADR before
launch" is not met. This ADR is superseded only if the owner decides a rename. The filing or the
rename is the owner's question in `docs/LEGAL.md` §9 (Read on 2026-12-15), with both sides and the
default until the owner answers.

## Corrections recorded on 2026-12-27

- 2026-12-27: the trade-mark filing "before anything public ships" is superseded by ADR-0066: nothing is filed for now,
  and the question returns at the first revenue. The wordmark follows the approved reference. The possible conflicts in
  the Reading of 2026-12-15 stay open. The name, the domains, the packages and the file names stand.
