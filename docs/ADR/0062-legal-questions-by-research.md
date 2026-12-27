# ADR-0062: Legal and trade-mark questions are answered by research on primary sources, not by a hired lawyer or attorney

Status: Accepted; superseded in part by ADR-0066 and ADR-0069 (the filing; the cautious default) · Date: 2026-12-07 · Deciders: owner (2026-12-07) · Amends ADR-0060 (its consequence that leaves spending on a lawyer and an IP attorney to the owner, the lawyer's answer it names before a paid pack at the sale, and item 10's lawyer's read before a German page, which becomes a research read) and `docs/LEGAL.md` §7 item 9

## Context

- ADR-0060's consequences left to the owner spending on a lawyer (the German tax-help wording, then
  the paid terms and the liability for lost data) and on an IP attorney before any trade-mark filing.
  The direction review named the questions its research could not settle
  (`docs/research/direction-review-2026-12.md` §3.3; `docs/BENCHMARK.md` §4).
- On 2026-12-07 the re-plan asked when to book them. The owner answered of the lawyer: "I don't need
  a lawyer, I want AI to research real documents and legislation up to date, ensuring it finds its
  answer and whatever needed from it, and also ensuring its 100% correct and accurate. No made up
  stuff." Of the IP attorney: "Same as step before, no need to hire anyone, use AI to research it."
- The questions the roadmap meets: what a free tool that keeps a record on the device and in a file
  owes for lost data under Directive (EU) 2024/2853 and Portugal's law; whether a counted price offer
  for a product not yet built is lawful under the unfair-commercial-practices rules; whether the
  public page's holding-date lines for Portugal touch a reserved act (the accountants' statute was
  read on 2026-12-07, the lawyers' acts were not); the CALM mark owner's oppositions before the EU
  filing of the name; before charging, the paid terms (pre-contract information, withdrawal, digital
  content); while German is set aside, nothing on the German tax-help wording; before any tax figure,
  the country's reserved acts.

## Options considered

1. A lawyer and an IP attorney, as ADR-0060 left open: a professional's judgement and liability, for
   a fee. The owner declined.
2. No answer: the product guesses. Rejected.
3. Research by agents on primary sources, under a method that makes a wrong reading visible and
   keeps the product on the safe side of what it cannot settle. The owner's choice.

## Decision

Option 3. Every legal or trade-mark question the roadmap names is answered by a research session
under this method:

1. **Primary sources carry every conclusion**: the law in its official publication (EUR-Lex, the
   Diário da República, the codes on the Portuguese tax authority's portal), the regulator's or the
   court's own text, the trade-mark office's own register (EUIPO, TMview, the USPTO's TSDR and
   TTABVUE). A law firm's note or an article may point to a primary source; it never carries a
   conclusion.
2. **Every claim quotes its passage**, with the URL and the day it was read. A claim without a quoted
   passage is written as not established. A consolidated text (EUR-Lex, the Diário da República) is
   quoted as consolidated, with its consolidation date, and an amendment found after that date is
   named; a read cannot prove more than that.
3. **A second agent verifies**: given only the file, it fetches every quoted source again and
   confirms or refutes each quote and the reading drawn from it. Its table goes into the session issue
   and the PR's Proof section. A quote it cannot find is removed with its claim.
4. **What the texts do not settle is listed**, with the cautious default the product follows until a
   later read settles it: `docs/LEGAL.md` §9 holds each one.
5. **Dated and never edited**: a legal research file is a dated report; a later read is a new file.
6. **Research, not advice**: the files say they are research for product design; nothing in them is
   shown to a person as advice.
7. **The owner still acts in person** where a law or a register needs the owner's identity: filings,
   registrations, signatures, applications.

## Consequences

- The roadmap names a legal read wherever ADR-0060 or the documents named a lawyer or an attorney:
  M3's legal reads before the page is shared; the name read at M4's start, before the identity work
  and the filing; the paid terms before M5 charges; a tax figure for a country only after its read and
  a new record that supersedes ADR-0014 for it.
- `.claude/rules/legal.md` puts `docs/LEGAL.md`, `docs/BENCHMARK.md` and the legal and trade-mark
  research files at tier 2, with this method's verification table as the empirical gate.
- `docs/LEGAL.md` §7 item 9 becomes a research read under this record, and §9's line on a lawyer's
  review points here.
- The trade-mark filing (EUR 1,050 in official fees, the owner's identity) follows the name read;
  ADR-0060 item 11's freeze of the filing ends with that read.
- The cost is agent time and no fees. What research cannot give is a professional's judgement where
  the texts leave a question open and a professional's liability for a wrong answer; there the product
  keeps the cautious default and the question stays open in §9.

## Disagreement

None on the choice. The planning session records the method's limit: research can quote the law
accurately and can be checked, but no method makes a reading certain where an office or a court has
not yet read a question, so the verification table shows what was read and the defaults keep the
product on the safe side of what was not.

## Corrections recorded on 2026-12-27

- 2026-12-27: item 4's cautious default is superseded by ADR-0069: an open question follows what established tools on
  that market do openly, states the rule and its limits, and goes to the owner as a risk. The default stays for a hard
  line or a criminal matter. No trade mark is filed for now (ADR-0066). The method stands.
