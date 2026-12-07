---
paths:
  - "**/docs/LEGAL.md"
  - "**/docs/BENCHMARK.md"
  - "**/docs/research/legal-*.md"
  - "**/docs/research/trademark-*.md"
tier: 2
security: false
proof: ADR-0062's verification table (every quoted source fetched again by a second agent, with its result) in the session issue and the PR's Proof section
docs:
  - path: docs/ADR/0062-legal-questions-by-research.md
  - path: docs/ADR/0060-record-first-plan-optional.md
  - path: docs/LEGAL.md
    sections: §3 to §9
  - path: docs/BENCHMARK.md
    sections: §2 and §4
---

# Legal texts and legal research

`docs/LEGAL.md` (the perimeter, the disclosures, the pages, the copy review's legal half, what comes
before charging), `docs/BENCHMARK.md` (the regulatory minimum) and the dated legal and trade-mark
research files. No lawyer or attorney is hired (ADR-0062), so the method below is the check.

Rules and the tool that checks each:

- A legal claim rests on a primary source quoted with its URL and the day it was read: the law in
  its official publication, the regulator's or the court's text, the trade-mark office's register. A
  secondary source may point to one and never carries a conclusion. No tool: the verification table.
- A claim without a quoted passage is written as not established; a quote the verifier cannot find
  is removed with its claim (the verification table).
- What a read cannot settle goes to `docs/LEGAL.md` §9 with the cautious default the product follows
  until a later read settles it (reviewed).
- A research file is dated and never edited; a later read is a new file (`docs/README.md`; no tool:
  reviewed).
- Research is not advice: nothing in these files is shown to a person as advice (counsel).
- Copy rules stay where they are: `docs/LEGAL.md` §6 owns the copy review's legal half, and counsel
  reads every change here (`roles.copy` in `.claude/crew.json`).

Empirical gate (named in the PR's Proof section): the verification table, one row per quoted source:
the claim, the source, the day, and the second agent's result (found and read the same way, found and
read otherwise, or not found).

Escape hatch: a source that cannot be fetched is cited as not read, and its claim stays not
established.

Review: tier 2 (reviewer, then a refuter over every finding), plus counsel.
