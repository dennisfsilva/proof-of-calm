# ADR-0069: Seven hard lines from the law, and every other question goes to the owner as a risk

Status: Accepted · Date: 2026-12-27 · Deciders: owner (the seven lines as corrected by the second read, and the rule for open questions, on 2026-12-25; #932) · Supersedes ADR-0060 item 7 (legal weight) · Supersedes in part ADR-0014 (the label "tax-free from"), ADR-0047 (where disclosures sit, the word budgets, the acknowledged text) and ADR-0062 item 4 (the cautious default)

## Context

- The law asks little of a product that holds nothing, executes nothing and recommends nothing. Keeping a record
  is none of the ten crypto-asset services of Regulation (EU) 2023/1114, and no text that was read forbids
  warmth. Tone does count in judging whether a message to a person is advice, where it suggests an asset or a
  transaction (ESMA35-43-3861, para. 85).
- The documents had turned caution into law: a legal line beside every date, a budget of 120 words for warnings,
  and a "cautious default" for every open question, which is how Germany's dates came to be hidden.
- A few lines are real, and two were new to the documents: answering one person's tax question, and promising a
  tax result. The sources were read on 2026-12-24 and fetched again by other agents, the last of them on
  2026-12-27. The second read corrected the wording of six of the seven (`docs/research/legal-rework-2026-12.md`,
  with ADR-0062's verification table).

## Options considered

1. **Keep the cautious default.** It hid true facts from people, and it filled screens with sentences no text
   asks for.
2. **No written limits.** One of the lines has a crime behind it, and most of the others a fine.
3. **A short list with its sources, and one rule for everything else.** Chosen.

## Decision

**The hard lines.** `docs/LEGAL.md` §2 holds their full wording and sources.

1. **No recommendation made for a person.** Never tell a person to buy, sell, hold or wait, or which exchange to
   use, as something that is right for them or built from their own data. No questionnaire, profile or score
   that selects an asset, an amount, a plan, a moment or a provider. A view on patience, said to everyone on the
   public site, is allowed.
2. **No look or sound of a provider.** Not an exchange, a broker, a wallet or an adviser. No custody, no orders
   (ADR-0039). A button that writes an entry says "add", "record" or "save", and none reads as placing an order:
   never "Buy" or "Sell". "Set a buy day" and "Before you sell" are names of things in the record, not orders.
3. **Nothing false or misleading** about the product, about what a person can expect from it or about a
   crypto-asset's price, and anything paid for is labelled. Stricter than the law, by choice: no exchange or
   broker recommended, ranked or linked for reward, no forecast, and past figures carry their dates.
4. **A date or a figure is a computed fact**, with its rule cited and dated, and never a verdict on a person's
   case. No reply, chat or assistant answers one person's tax question: in Portugal that may be legal consultation,
   and giving it is a crime for anyone the law does not name.
5. **No promise of a tax result.** The pages say what the figures are, under which rule, and where they end.
6. **What is said about privacy is true and complete**: what stays on the device, what leaves it and who
   receives it.
7. **What is owed is there on the day it is owed**: who runs the site, an address and a privacy notice from the
   first public page; the price, the withdrawal right, the complaints book, the order's words and the rest
   before the first charge.

**Everything else is a judgement made for the product.** Where the law leaves a question open: do what
established tools on that market do openly, state the rule and its limits on the screen, and bring the question
to the owner as a risk to weigh. An unanswered question is not a prohibition. The cautious default holds in two
cases only: the downside is one of the seven lines, or it is a criminal matter, such as the United Kingdom.

**Where legal words stand.** One statement of what the service is and is not, and one of the risk, both on
About; the foot of every public page says the two in one short line and links there. Where a date or a figure
rests on a rule: the rule in one plain sentence, with its conditions and its source one tap away. No legal line
as furniture anywhere else, no acknowledgement, no checkbox, no word budget.

**Marks and dates.** A mark states that time has passed. A date ahead is shown as a date, and never as something
to reach.

## Consequences

- `docs/LEGAL.md` is cut to this. Its sentences for the public page of M3 stay as built, because tests compare
  the page with them, until the build replaces the page.
- `counsel` reads for the seven lines only and blocks only on one of them. `.claude/rules/legal.md` takes the
  rule for open questions in place of the cautious default. ADR-0062's method stands.
- ADR-0029 stands: the United Kingdom stays blocked until it is read again.
- ADR-0011 stands in its sense: the pages say plainly how much of its value crypto can lose.
- Open, for the owner to weigh as they come up: `docs/LEGAL.md` §9. First among them, before the landing page is
  public: its chart carries no sentence on past performance. The rules that ask for one bind investment firms and
  crypto-asset service providers, and whether leaving it out misleads anyone has no answer in a text.

## Disagreement

None on the lines. The record repeats the limit of ADR-0062: research can quote the law and be checked, and it
cannot make a reading certain where no authority has spoken. No authority has spoken on a tracker that marks a
purchase's age.
