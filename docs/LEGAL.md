# Legal

The lines this product may not cross, the legal words it shows, the pages it owes, what has to be true before money is
charged, and what is open. Research for product design under ADR-0062, not legal advice: no lawyer has read it. The
decision behind it is ADR-0069.

**Evidence.** `docs/research/legal-rework-2026-12.md` holds the quotes behind §2, §5 and §7, with their addresses, the
days they were read and the verification table: ids such as H1.q3, D2.q4 and T1.q1 are in it. Ids with R are in
`docs/research/legal-reads-2026-12.md`, with L in `docs/research/legal-measurement-2026-12.md`, with A in
`docs/research/legal-address-2026-12.md`, with BS in `docs/research/legal-before-you-sell-2026-12.md`, with CN in
`docs/research/legal-counts-2026-12.md`, with N in the two trade-mark files of 2026-12-15. Older background:
`docs/research/legal-regime.md`, which the file with the A ids corrects on the address, and `docs/BENCHMARK.md`.

**"As built".** The app and the public page that exist today (M2 and M3) were built under older rules. A passage marked
"as built" records their words, because code, tests and other documents point here for them. It binds nobody who builds
a new screen, and it goes when that screen replaces the old one.

## 1. The name

The product is called **Proof of Calm** (ADR-0040). Before anything public ships (`docs/ROADMAP.md`, M2):

1. Search TMview by hand for "Proof of Calm" and close variants in classes 9, 36, 41 and 42, at the EUIPO and at the
   national offices of the launch countries. If it finds an identical or confusingly similar earlier mark, ADR-0040 is
   superseded before launch.
2. Decided on 2026-11-23 on the owner's delegation of 2026-11-18 (not the owner's own review or signature): file the EU
   trade mark at EUIPO as the word mark, in classes 9, 41 and 42: EUR 850 for the first class, EUR 50 for the second and
   EUR 150 for the third, so EUR 1,050. Class 36 is left out: the product is software and education and offers no
   financial service, and the search of 2026-11-09 (`docs/research/trademark-search.md`) found CALM registered in class
   36 and a pending PROOF in 9 and 36; the owner can add it at filing for EUR 150, and after filing a class needs a new
   application, since a filed list can be restricted but not extended (Regulation (EU) 2017/1001 art. 49). No clearance
   opinion is bought. The filing publishes the applicant's name and address, so it uses the address
   the site states, which by §9's default is not the owner's home. The filing's facts and the two-step route through a
   national application are in `docs/research/trademark-filing.md`. Item 1's class list stays as history of the search. From 2026-12-07
   the filing waited for a read of the registers under ADR-0062, and from 2026-12-14 to 2026-12-27 nothing was to be
   shared under the name before M4's launch (ADR-0064, which ADR-0070 replaced). That read, of 2026-12-15, found no
   record of "proof of calm" in INPI Portugal's index (N3.q1, `docs/research/trademark-registers-2026-12.md`), which is
   not EUIPO's register (that file's N3 Reading 1). It left CALM and PROOF marks in 9, 41 and 42 as possible conflicts,
   not decided (§9, The name). Whether to file or to rename was then the owner's question; item 4 is the answer.
3. Register every handle (`docs/GROWTH.md` §2.7): those found free on 2026-10-17 (YouTube, TikTok, Bluesky, the GitHub
   and npm organisations, and probably Telegram), and X, Instagram, Threads, LinkedIn and Reddit once checked by hand.
4. Since 2026-12-25 nothing is filed for now (the owner's decision, ADR-0066 item 9). The public site opens under the
   name with the possible conflicts of §9 undecided, and the question comes back at the first revenue. Items 1 and 2
   describe the filing if it comes.

## 2. The seven hard lines

The only "never" that comes from law. Everything else the product leaves out is a choice, and says so (ADR-0065 item 6).

1. **No recommendation made for a person.** Never tell a person to buy, sell, hold or wait, or to use a particular
   exchange or broker, as something that is right for them or that is built from their data. No questionnaire, profile
   or score that selects an asset, an amount, a plan, a moment or a provider. A disclaimer does not undo it.
   - Source: Regulation (EU) 2023/1114 (MiCA), Art. 3(1)(24) and 59(1); ESMA Q&A 2882; for "hold", ESMA guidelines
     ESMA35-1872330276-2031, para. 78 (H1).
   - Crosses it: "You are 30 % down: hold on until March." Does not: "Held 3 years and 2 months."; a view on patience on
     a public page, said alike to everyone.
2. **No look or sound of a provider.** Not an exchange, a broker, a wallet or an adviser. No custody, no orders
   (ADR-0039). A purchase, a sale and a transfer are entries. So a button that writes one says "add", "record" or
   "save", and none reads as placing an order: never "Buy" or "Sell". "Set a buy day" and "Before you sell" are names of
   things in the record, not orders.
   - Source: MiCA, Art. 59(5) (H2).
   - Crosses it: "Trade Bitcoin with Proof of Calm." Does not: "Add a purchase you made at Kraken."
3. **Nothing false or misleading, no promised return, and what is paid for is labelled.** That holds for the product,
   for what a person can expect from it, and for a crypto-asset's price, supply or demand.
   - Source: Directive 2005/29/EC, Arts. 5 to 7; for paid messages its Art. 7(2) and Annex I, point 11, and point 11a
     for paid places in search results; MiCA, Art. 91(2)(c), which binds any person (H3).
   - Stricter than the law, by choice: no exchange or broker recommended, ranked or linked for reward; no forecast; past
     figures carry their dates.
   - Crosses it: "People who keep a record earn more." Does not: "Value on 15 December 2026, at the close."
4. **A date or a figure is a computed fact**, with its rule cited and dated, and never a verdict on a person's case. No
   support reply, chat or assistant answers one person's tax question.
   - Source: in Portugal, interpreting and applying the law for one person at their request is legal consultation, which
     only lawyers, solicitors and the few others the law names may give. For anyone else it is a crime, and advertising
     it is an offence (Lei n.º 10/2024, arts. 4, 6, 7, 11 and 12; H4). Whether an answer about tax is that is not
     settled (H4.q1 against H4.q10), and the line holds because the far side is a crime. The German rule is near it and
     not the same: it asks for a legal examination of the one case (§ 2(2) StBerG; H4.q8), and the Portuguese text does
     not say so.
   - Crosses it: "You can sell tax-free from 14 March." Does not: "Turns 365 days old on 14 March 2027.", with the rule
     in one sentence under it and article 10(22) of the IRS Code (formerly 10(19)) one tap away (§4).
5. **No promised tax result.** What the public pages say a paid thing does becomes part of what a buyer may reasonably
   expect. A general disclaimer does not cure a wrong figure: a limit counts only if the buyer was told of it
   specifically and accepted it separately. Say what the figures are, under which rule, and where they end.
   - A claim stops counting in three cases only, each for the maker to show: they did not know of it and could not
     reasonably have known; it stood corrected before the order, as visibly as it was made; or it could not have
     influenced the purchase.
   - Source: Directive (EU) 2019/770, Art. 8(1)(b) and (5); Decreto-Lei n.º 84/2021, art. 29; for the free product
     Directive 2005/29/EC, Art. 6(1) (H5).
   - Crosses it: "Your tax return, done right." Does not: "Counted from your entries under article 10(22) of the IRS
     Code. It does not know where the other side of a sale lives."
6. **What is said about privacy is true and complete**: what stays on the device, what leaves it and who receives it. A
   privacy notice stands from the first visit. Storing on the device needs no consent only while it is strictly
   necessary for what the person asked for.
   - Source: Regulation (EU) 2016/679 (GDPR), Arts. 5, 12 and 13; Directive 2005/29/EC, Art. 6(1); Directive 2002/58/EC,
     Art. 5(3); Lei n.º 41/2004, art. 5 (H6).
   - Crosses it: "Nothing ever leaves your device." Does not: "Your record stays in this browser and is never sent to
     us.", with what does leave in the next sentences and a link to the whole list (§4).
7. **What is owed is there on the day it is owed.** From the first public page: who runs the site, with name, address,
   email, tax number and any register entry, and the privacy notice beside it (§5). Before the first charge: §7.
   - Source: Directive 2000/31/EC, Art. 5(1); Decreto-Lei n.º 7/2004, arts. 10 and 27 to 29; Directive 2011/83/EU; and
     the acts that §7 names (D1, D2).
   - Crosses it: a checkout whose last button says "Continue". Does not: "Order with obligation to pay", in Portuguese
     «Encomenda com obrigação de pagar».

**Every other question.** Where the law leaves something open: do what established tools on that market do openly, state
the rule and its limits on the screen, and bring the question to the owner as a risk to weigh (§9). An unanswered
question is not a prohibition. The cautious default holds in two cases only: the downside is one of the seven lines, or
it is a criminal matter, such as the United Kingdom.

**What the product is in law**, as long as it stays inside lines 1 and 2:

- Not a crypto-asset service provider: a record is none of the ten services of MiCA Art. 3(1)(16) (H2.q4). No authority
  has spoken on a tracker (row 1 of "Not established" in the legal record).
- Not registered with or supervised by any financial supervisor, and no compensation scheme covers it. The Risk page
  says so.
- A controller under the GDPR for what its server receives, established in Portugal. Whoever hosts the site, the mail
  and later the email list are its processors. What stays on the device is outside (H6.q5).
- Not a sender of financial promotions into the United Kingdom, because requests from there are blocked (ADR-0029). It
  stays blocked until it is read again: a breach is a crime there (O1.q7).

## 3. How the lines read on a screen

Code and the ban list cite these numbers. Each item puts a line of §2 into practice and names it in brackets. Where it
says **choice**, the rule is stricter than any text that was read, and the owner may change it.

1. The person chooses the coins, the amounts and the dates. Nothing is picked for them as the right one, from their data
   or from their answers. A form may open on a default, the same for everyone or what this person entered last, and it
   can be typed over. (Line 1.)
2. No question about income, goals, age or appetite for risk picks or ranks anything. (Line 1 for an asset, an amount,
   a plan, a moment or a provider. Beyond those it is **choice**.)
3. No ranking, no score, no "top coins". Lists are alphabetical or in the person's own order. (Line 1 where a list, a
   ranking or a score picks something for one person, as right for them or from their answers or their data. The rest is
   **choice**.)
4. No provider is recommended, compared or linked for reward. A provider's name is a fact and the same for everyone, or
   it is the person's own data (§6, question 4). (Line 1 where a provider is named as right for one person, or picked
   from their answers or their data. The rest is **choice**.) As built, the Risk page has one plain link to ESMA's
   public register of providers, with no word on their status, so that a reader can check one before sending money
   (H1.q4).
5. The second person speaks about the person's own record and plan ("the day you set"), never about the market.
   (Line 1 where such a sentence suggests what to do. The rest is **choice**.)
6. A past figure carries its date and its source. No forecast and no projection. (**Choice**, all of it; what line 3
   asks is that nothing said about a price is false or misleading, and that no return is promised.) A template's range
   of falls, as built, is a dated fall and not a return.
7. A reminder states a date: "Today is your buy day", never "a good time to buy". (Line 1.)
8. Learn and the guides state facts and documented practice, and link to no provider: teaching is not soliciting unless
   it sends the reader to a firm (ESMA's guidelines on reverse solicitation, February 2025). (Line 1 where a text tells
   its reader what is right for them, line 3 where it says something false or misleading about the product or a price.
   The rest is **choice**, the rule that no page links to a provider included.)
9. The Terms say that the service is software for keeping a record of the person's crypto purchases and, in its app, a
   plan the person designs. (Line 2.)

## 4. Where legal words stand

**One statement of what the service is and is not, and one of the risk.** Both stand on About. The foot of every public
page carries them in short and links there. The Risk page is the long form, linked from About.

| Where | English | Português |
|---|---|---|
| The foot of every public page | "Not an exchange, a wallet or an adviser. Crypto can lose almost all its value." | «Não é uma corretora, uma carteira nem um consultor. A cripto pode perder quase todo o valor.» |
| About, "What it is not" | "An exchange, a wallet or an adviser. It holds no coins, places no orders, and never tells you whether to buy or sell." | «Uma corretora, uma carteira ou um consultor. Não guarda moedas, não compra nem vende por ti, e nunca te diz se o deves fazer.» |
| About, "The risk" | "Crypto can lose almost all its value, and stay there. Nobody pays you back if it does, and a tidy record does not change that." | «A cripto pode perder quase todo o valor, e não voltar a subir. Se isso acontecer, ninguém devolve o dinheiro, e ter o registo em ordem não muda nada.» |
| About, "Tax" | "The record counts the days and shows the rule. It does not fill in a tax return. An accountant can, and the export is made for one." | «O registo conta os dias e mostra a regra. Não preenche a declaração. Um contabilista pode fazê-lo, e a exportação foi feita a pensar nele.» |
| About and the landing page, "What leaves this device" | "The app asks our server for the price of your coins, and never says how much you have. As with any website, the company that hosts it sees your IP address. And we count how often the main pages of the site are opened, and on how many devices the app is opened each day, without cookies and without knowing who you are. The privacy notice has the full list." | «A aplicação pergunta ao nosso servidor o preço das tuas moedas, e nunca lhe diz quanto tens. Como em qualquer site, a empresa que o aloja vê o teu endereço IP. E contamos quantas vezes as páginas principais do site são abertas, e em quantos dispositivos a aplicação é aberta por dia, sem cookies e sem saber quem és. O aviso de privacidade tem a lista completa.» |
| Help | "What we cannot do is answer questions about your own taxes." | «O que não podemos fazer é responder a perguntas sobre os teus impostos.» |

Before "What leaves this device" stands what does not: "Your record stays in this browser and is never sent to us." «O
teu registo fica neste navegador e nunca nos é enviado.» The last sentence links to the notice, which names the small
things as well, such as the report a browser sends when it blocks something on a page. The list has two more sentences
to take. The question about shares and ETFs, whose answers are counted (ADR-0070 item 7), has stood on What to keep since
2026-12-31 and stands on the guide as well, so its sentence stands on About. The landing page leaves it out since 1
January 2027, and that is complete while four things hold: the landing page says "some pages of the site" and links
the privacy notice straight after; the notice names the question, both addresses and the count; the words beside the
question say that yes and no are counted; and an answer is counted only as the opening of its page, one number a day.
If more than that is ever counted, the landing page names the question again. And it says "some pages" for good, also
where the table has "the main pages of the site", because the two pages behind the answers are no main pages. The other
sentence comes when the email list opens (§9): the address somebody types, and who keeps it.

About says this for the time before the app opens (`apps/web/src/site/leaves.tsx`, whose words the landing page takes
too), and the table above has the words from the opening on. Until that day both pages say "Your record will stay in your
browser. It will not be sent to us." «O teu registo vai ficar no teu navegador. Não nos vai ser enviado.» in place of
"Your record stays in this browser and is never sent to us." On About, "Tax" stands in the future tense ("The record will
count the days and show the rule."). Two more sentences hold only for now. "For now, this site still has an
older page for recording purchases, and it asks for prices in the same way." stands on About in the place of "Nothing you type on
this site is sent to us.", which may return only when the old record page at `/` and the planner at `/today` are both
gone, because the planner asks for prices and for a country's tax rules as well, and only until the app opens: from that
day the app asks for prices on this same site, and the table's words stand. The landing page says "Nothing you type on this
page is sent to us." there, which is true of that page. And on About "some pages of the site" stands for "the
main pages of the site" until the front page is counted. Whoever does either puts the drawn words back there
(`docs/design-reference/README.md`, Built differently).

**Where a date or a figure rests on a rule**: the rule in one plain sentence, and one tap away its conditions, its
source and the day it was checked. The words belong in the country's profile. Portugal's
(`packages/content/jurisdictions/pt.json`, reviewed on 5 November 2026) does not name the agreements to exchange tax
information yet, and the build brings it in line with these.

The sentence: "In Portugal, under some conditions, a gain on crypto held for 365 days or more is not taxed, and a loss
on it cannot be deducted." «Em Portugal, com algumas condições, os ganhos com cripto guardada há 365 dias ou mais não
pagam IRS, e as perdas também não se podem abater.» It says that there are conditions, because without them it is not
true when the other side of the sale is a tax resident of any country the rule leaves out.

Behind "Conditions and source", a short paragraph each:

| English | Português | Evidence |
|---|---|---|
| "Under article 10(22) of the Portuguese IRS Code (formerly 10(19)), gains and losses on crypto held for 365 days or more are excluded from tax, provided both sides of the sale are tax residents of the EU, the EEA or a country with which Portugal has a tax treaty or an agreement to exchange tax information (no. 24)." | «Nos termos do artigo 10.º, n.º 22, do Código do IRS (anterior n.º 19), os ganhos e as perdas com criptoativos detidos por 365 dias ou mais ficam excluídos de tributação, desde que as duas partes da venda sejam residentes fiscais na UE, no EEE ou num país com o qual Portugal tenha convenção fiscal ou acordo de troca de informações fiscais (n.º 24).» | T1.q1, T1.q3 |
| "A sale that this rule leaves untaxed is still declared, in Anexo G1. One line of its instructions says “more than 365 days”; its table and the Code say “365 or more”." | «Uma venda que esta regra deixa sem IRS também se declara, no Anexo G1. Uma linha das instruções do anexo diz «superior a 365 dias»; o quadro e o Código dizem 365 dias ou mais.» | T1.q10, G1.q9, G9.q11 |
| "Tokens that are securities, and unique, non-fungible tokens, are outside the rule (nos. 1 and 21). Losing tax residence in Portugal is treated as a sale (no. 25)." | «Os criptoativos que sejam valores mobiliários, e os que sejam únicos e não fungíveis, ficam fora da regra (n.ºs 1 e 21). Perder a residência fiscal em Portugal é equiparado a uma venda (n.º 25).» | T1.q2, T1.q5 |
| "A sale takes the oldest purchases first, separately at each exchange (article 43). Articles 10 and 43 do not mention a wallet of your own, nor say whether the days before a swap of one coin for another still count. The record treats a wallet like an exchange, and a swap as a sale and a new purchase, so its days start again." | «Numa venda saem primeiro as compras mais antigas, em separado em cada corretora (artigo 43.º). Os artigos 10.º e 43.º não falam de carteiras próprias, nem dizem se contam os dias anteriores à troca de uma moeda por outra. O registo trata uma carteira como uma corretora, e uma troca como uma venda e uma nova compra: os dias recomeçam.» | T1.q4, T1.q6, T1.q7, rows 15 and 17 |
| "Checked 31 December 2026." | «Verificado a 31 de dezembro de 2026.» | all read again on that day (`docs/research/legal-rule-pt-reread-2026-12.md`). The guide says "Rule checked on 31 December 2026." «Regra verificada a 31 de dezembro de 2026.» |
| On the guide, after the day: "The 2027 budget does not change the 365 days." | «O Orçamento do Estado para 2027 não muda os 365 dias.» | B1.q1, B1.q2 (`docs/research/legal-budget-pt-2027-2026-12.md`) |

The rows are those of "Not established" in the legal record. One ruling keeps the exclusion for a coin held 365 days
that is swapped into USDC and sold for euros at once (T1.q16); it answers one applicant's case, so the profile names it
and the record does not work it out. A date beside the rule says "Turned 365 days old on 2 January 2025." «Fez 365 dias
a 2 de janeiro de 2025.»: what the calendar did, and not what the person may do.

**Marks and dates.** A mark states that time has passed. A date ahead is shown as a date, never as something to reach or
to earn, and no screen counts down to the next shade (K1).

**Nothing else.** No legal line as furniture, no warning on every screen, no acknowledgement, no checkbox, no count of
words. Rejected: ADR-0047's four placements with their word budgets, its acknowledged text and its "computed from your
dates" line. No text that was read asks this product for them (O1), and they made the product sound like a contract. One
of them is still open, the sentence under a past figure, and only for the landing page's chart (§9). No text forbids
warmth either. Tone counts in one place: where a message suggests an asset or a transaction to somebody (O1.q3).

### As built: the app of M2

New screens copy none of this (ADR-0067, ADR-0069).

| Where | The words |
|---|---|
| Plan creation, acknowledged once | "Proof of Calm is software for a plan you design: no orders, no financial or tax advice. You can lose all of it: Bitcoin has fallen more than 75 % from a high four times since 2011; Ethereum fell 94 % in 2018. Use only money you will not need for years." then the link `Risk disclosure`. The version and the language of the text shown are recorded; the approved languages are English and pt-PT (`RISK_WORDING_LANGUAGES` in `packages/app/src/lib/brand/index.ts`), and any other language shows the English text and records `en`. When it is asked again: `docs/DOMAIN.md` §2.1 |
| A template, before it is picked | The risk label first ("High risk" or "Very high risk", never "low"), then the card's dated band of falls; below the cards, once: "A starting point some people use. You choose every setting. Not advice." and the link |
| The first view of historic data on a path, directly under the figure | "[Source] closes, [first date] to [last date]. Past performance is not a reliable indicator of future results." The simulator: "Simulated from [first date] to [last date]." and the same second sentence. Falls from intraday prices: "[Source] intraday highs and lows in US dollars, [first date] to [last date]; the falls are Proof of Calm's own computation." and the same; falls from daily closes say "[Source] daily closes in US dollars" in that place, and rows of both kinds name each source once under its kind. In a Learn module the renderer sets the second sentence and the link as one element, and the module's text never writes them |
| An export, directly above the buttons | "Exports are generated by Proof of Calm from your own entries; not advice. Check figures before any tax or financial use." and the link. The backup and the CSV of entries hold no text of their own; the tax-year file's header names the app, the span, the country's review date and "Not a tax computation" (`docs/DOMAIN.md` §3.13). A dialog that offers an export away from Settings shows the line itself |
| The country card's date line | Plain: `Reviewed on 16 Oct 2026 · general information, not advice`. With the rule's source known: the same and `· Sources`. The general profile: `Reviewed on 17 Oct 2026: the general profile, not a rule for your country · general information, not advice`. Under review (`docs/JURISDICTIONS.md` §1): `Not reviewed since 16 Oct 2026 · general information, not advice` |
| A holding date | "Computed from your dates, not tax advice", once for each country, beside the first date ("Computed from the template's dates, not tax advice" where the dates are a template's); then the profile's conditions, the first in full and the rest behind one control; then the date line. The public holding-date page shows the same lines for a typed date, which it never sends and writes only into its own address, behind the `#`; a country under review shows only its under-review line |
| Site pages and Settings → About | The site line: "Data and tools, not advice. Crypto-assets can lose all their value." with a link to the Risk page |

### As built: the public record page of M3

- The door line, once, under the headline: "Crypto can lose all its value. Proof of Calm writes down your purchases on
  this device; it gives no financial or tax advice and places no orders." It links the Risk page.
- The computed-from line, `Computed from your dates under {rule}; rule reviewed on {date}.`, once, beside the first
  dates, its rule and date from the country's profile. For Portugal: "Computed from your dates under Portugal's 365-day
  rule (art. 10 n.º 22 CIRS); rule reviewed on 5 Nov 2026." The meaning sentence for Portugal: "Under Portugal's rule,
  gains and losses on crypto held 365 days or more are excluded from tax, under the conditions below." The order: the
  meaning sentence, the profile's conditions, the computed-from line, the rule's Sources. A country under review shows
  how long each purchase has been held and only `Not reviewed since 16 Oct 2026`.
- Under the chart, the data line "[Source] closes, [first date] to [last date]." and in the same element the sentence on
  past performance from the table above (§9, the chart). `packages/data/DATA-LICENSE.md` owns the credit's words.
- Beside Keep: "Proof of Calm writes this file from your own entries; check its figures before any tax or financial
  use." The record file itself holds no text.
- The price offer says "not built yet" beside its price, in the same element, shows one final price in euros and says
  nothing about VAT.
- The trust block closes the column (`apps/web/src/site/trust.tsx`): who built it and how it is paid for, the source
  code, what leaves the device, and that a downloaded file opens in a text editor if Proof of Calm shuts down.

## 5. The pages, and who runs the site

### Due with the first public page

On the day the first page of the new site is open to everyone (ADR-0070), the site says who runs it, one step away from
every page: full name, a geographic address (§9 says of which kind), an email address that somebody reads, the tax
number and any entry in a public register (D1.q1, D1.q2). The privacy notice stands beside it (H6.q1). That a free site
already owes this is a reading of D1.q3, and it is the one followed. About gives a first name only; that is the voice of
the product and does not meet this duty, so the Contact page carries the rest. The foot of every public page links
Contact and Privacy, and About links them with Terms and Risk. The owner fills the fields in and signs the texts. No
session writes them.

### The pages

| Page | What it holds |
|---|---|
| Terms of use (`apps/web/src/site/terms.tsx`) | in Portuguese and English: who we are; what Proof of Calm is and is not (§2, §3 item 9); 18 and over; blocked countries; acceptable use and the notice channel of the Digital Services Act; where a person's record lives, and that Proof of Calm holds no copy; where the prices come from and that they can be late or wrong: Kraken's and Bitstamp's public data and the ECB's rates, named and unlinked; the risk, with the first two fixed sentences below; changes and availability; liability within the law, with no limit or exclusion for a lost record (§9, R1); Portuguese law with the protections of the person's own country; the date of its version. Its last section, on the versions there are before the opening, names the earlier version at `/today`, unlinked (ADR-0071 item 5), with CoinGecko and the exclusion its terms §7 ask for (version of 5 September 2025, read 2026-11-15), and the record page; it goes on the day the app opens, with the sentences that say the app is not open yet. As built it says that nothing is for sale and that what is free stays free, the promise Pricing makes as well (ADR-0068, `docs/PRODUCT.md` §6). Two things drawn for it wait: the sentence on the list of what to keep and the guide, for the new front page, in the place of the paragraph that names the record page today (`legal.terms.what.p3`); and "nothing you type on this site is sent", which is not strictly true while the record page asks for the price file of a coin typed there. Before the first charge: a section on Plus (§7) |
| Privacy notice (`apps/web/src/site/privacy.tsx`) | first, a table of what leaves the device, who receives it and how long it is kept, with the report a browser sends when it blocks something on a page; who the controller is; what stays on the device; every path that is counted; what the earlier version of the app and the record page ask for and keep, for as long as they stand; purposes and lawful bases (the table in `docs/research/legal-regime.md` §3.1); who receives what: Vercel, the mail host, CoinGecko while it is asked for prices, and later the provider of the email list and the merchant of record, each before it starts; transfers; the counts (§9, L1) and the internet address (§9, L2) in the words settled there; how long each thing is kept (below); rights and how to use them; complaint to the CNPD; date |
| Risk disclosure (`apps/web/src/site/risk.tsx`) | in Portuguese and English: what can go wrong, with dated falls; custody; tax; what Proof of Calm does not do; the link to ESMA's register with the day it was read, and three official warnings with one day for all (`apps/web/src/site/risk-links.ts`); how to find a professional adviser; and three fixed sentences, below |
| Cookies, the cookie-free statement (`apps/web/src/site/cookies.tsx`) | in Portuguese and English: what is not done: no advertising or analytics cookie, no third-party script, no fingerprinting; the date of its version; what the browser keeps of the site's own pages, with the one exception, the copies of pages and of files they use that the earlier version at `/today` keeps once it has been opened; how opens are counted (§9, L1), with the link to Privacy; why there is no banner. Its last section, on the versions there are before the opening, lists every kind of thing the earlier version and the record page keep, with the reason and for how long (the list as built is the messages `legal.cookies.stores*` in `apps/web/messages/en.json`, and no shorter one stands here). The address that the page of holding rules writes, which a browser's history can keep, stands in the first section alone (`legal.cookies.keeps.p1`). A new kind of thing kept in the browser gets its sentence in the pull request that adds it: `apps/web/src/site/cookies-stores.test.ts` reads the sources for the stores, preferences, keys, caches, and addresses they write, and fails until a message is named for a new one |
| Contact (`apps/web/src/site/contact.tsx`) | in Portuguese and English: what to write about, and that nobody's own tax question is answered (§2, line 4); how to tell a real message from a false one; the fields due above, with the line "Authorisation: None is needed to keep a record" at their end; the privacy contact; the security contact, with what a researcher in good faith can expect; the point of contact under the Digital Services Act. The VAT number, the register entry and the manager are optional fields and show no line while they are empty (`apps/web/src/site/legal.tsx`). Before the first charge: the complaints book and the bodies for consumer disputes (§7), and a German note on § 36 VSBG, unsourced (`docs/BENCHMARK.md` §4). The EU's platform for online disputes closed on 20 July 2025, so there is no link to it and nothing to say about it |
| `/.well-known/security.txt` | `Contact`, `Expires` (at most 12 months ahead), `Preferred-Languages: en, pt`, `Canonical`, `Policy`; CI fails 30 days before it expires |
| The page shown in the United Kingdom | one plain sentence and the legal pages, no persuasion (ADR-0029) |

**The Risk page's fixed sentences.** Terms quotes the first two word for word, and Privacy the second.

- On status, the only statement of its kind anywhere: "not registered with or supervised by any financial supervisor,
  and no investor-compensation or deposit-protection scheme covers crypto-assets".
- On scams (`legal.risk.scams.p1`): "Proof of Calm never offers you an investment and never asks for your seed phrase, a
  private key, an exchange's API key or login, or for coins or money to buy them."
- On the register: "ESMA keeps a public register of the providers authorised under MiCA: [ESMA's register of
  crypto-asset service providers]. Check any provider there before sending money. Proof of Calm is not a provider and is
  not listed." The link's label carries no word on status (§3 item 4).

**The owner's fields.** The drafts carry no name, address, email or tax number. Each is a visible `[Owner: …]`
placeholder under `legal.owner` in `apps/web/messages/en.json`; three written in words (`legalForm`, `mailHost`, `date`)
also stand in `apps/web/messages/pt-PT.json`. `firstName` is for About alone, which gives no other name; `name` is the
full name of the other pages. `apps/web/src/site/legal.test.ts` passes a file with every field a
placeholder or every required field filled, and fails one that is half filled. Until the mailbox exists, the
`security@proofofcalm.com` of the live `security.txt` reaches nobody, and the promise to answer a report within 72 hours
has nothing behind it; the owner accepted that for a site shared with nobody (ADR-0064), so it ends with the first
public page (ADR-0070 item 3).

**As built, the site line.** "Data and tools, not advice. Crypto-assets can lose all their value." with the link to the
Risk page, in Settings → About and on the site's pages in the old look, but for these: the public record page (also at
`/`) and its keep page have the door line instead (§4), and the offline page has no foot. The app's own screens carry
neither line. Onboarding's first step links the Risk page and the four pages About links, in one row under the step. New
pages carry the two sentences of §4 instead.

### How long things are kept

- The host's runtime logs: up to 1 day (Vercel's documented period on Pro without Observability Plus; 1 hour on Hobby;
  `docs/research/legal-pages-questions.md`, Retention). Mail logs: the period the owner's `mailHost` field states.
- Support mail: until the January clean-up of the third year after the year of the last message, 24 to 37 months (the
  owner's decision of 2026-12-10).
- Counts of opens: 24 months. Invoices: 10 years (Portuguese tax law).
- Once they exist: an account and its data for the life of the account and 30 days after its deletion, with a warning at
  24 months without use and deletion at 27; security logs 90 days; error reports 30 days; backups of the server 35 days;
  an address on the email list until its owner leaves the list.

18 and over by policy, said where somebody signs up, never checked. One page of records of processing is kept outside
this public repository, because the processing is not occasional. No data-protection officer and no EU representative
are needed; a UK representative only if people there are ever served.

## 6. Reading new words for the lines

`docs/BRAND.md` owns the voice. This section owns what the law stops: words that a lint refuses, and questions for
whoever reads new words (`.claude/agents/counsel.md`). Only two findings block a merge: one that names one of the seven
lines, and one that lets the United Kingdom in, which is a criminal matter (question 12). Any other doubt goes to the
owner as a risk (§9), and what a line or an item calls a choice never blocks.

**Refused words**, in English, German and Portuguese. Each belongs to a line:

- *Advice (line 1)*: recommend, you should, must buy, we suggest, our pick, tip; an order to buy, sell or hold beside a
  coin's name.
- *Status (lines 2 and 3)*: regulated, licensed, authorised, MiCA-compliant, approved by. Telling people that crypto is
  "regulated" raises demand and false confidence (`docs/BENCHMARK.md` §3). The one statement on status is the Risk
  page's (§5). Contact says "Authorisation: None is needed to keep a record", a line on this product alone, which the
  lint passes. The words it had before, "no authorisation scheme applies; no supervisory authority", hold no refused
  word either (`packages/content/src/style/banned.test.ts` has the case); a German page would take DDG § 5 Abs. 1
  Nr. 3's words, „Keine Tätigkeit, die der behördlichen Zulassung bedarf; keine Aufsichtsbehörde.“
- *Promises (line 3)*: safe, guaranteed, risk-free; wealth, get rich, passive income, yield; expected return, target
  price, will rise, bound to recover; outperform, beat inflation; best coin, winners; opportunity, now is the time, buy
  the dip; digital gold or inflation hedge said as a fact; a comparison with a savings account or a pension.
- *Where data lives, said as a blanket (line 6)*: "data stays in the EU", "never leaves the EU" (ADR-0044). A sentence
  on where one kind of data is kept is fine when it is true.

`packages/content/style/banned.json` is the list, and `docs/CONTENT-STYLE.md` §2 says what it holds, how it reads each
language and what it lets through; its legal exceptions are "API key", "private key", the Risk page's sentences on
the register and on scams, and in Portuguese the opening of its section on tax, Contact's sentence on what we never
ask for and Terms' two on what the product is and what it never does. It runs over the messages, the content and the
site pages, and over emails once there are any. The name of a template needs a person's sign-off.

**The questions.** The numbers stay, because code and documents cite them. A finding on 1 to 6 or on 10 to 17 that
crosses a line blocks; 7 to 9 belong to pages as built.

1. Does a sentence put a coin's name together with an order or a "should"? (line 1)
2. Is something presented as right for this person, or picked for them, as the right one, from what is known about them?
   (line 1)
3. Does the screen rank, score or pick a coin, an amount, a template or a provider as the right one for this person, or
   from their answers or their data? (line 1) A default that can be typed over is not that, when it is the same for
   everyone or what this person entered last (§3 item 1). A ranking or a score that is the same for everyone is ruled
   out by choice (§3 item 3).
4. Does it tell somebody to use an exchange, a wallet or another provider? (line 1; recommending one to everybody,
   comparing or linking them is ruled out by choice, line 3.) Naming one is not that, when there is no word on its
   status, no comparison and no reason to use it. By choice the names are also alphabetical and unlinked, with no logo:
   - the exchanges whose files the import reads, Kraken and Trade Republic today, wherever the import is described: the
     landing page, Pricing, Settings, Help and the import itself (ADR-0056, ADR-0067). A name shown alike to everyone
     "without further indications" is no recommendation in ESMA's reading (H1.q4, R5.q3);
   - an exchange or a wallet that the person typed or whose file they gave: it is their own data (C2, decided
     2026-11-13);
   - the source of a figure: Kraken and Bitstamp for the closes, in the order of the credit
     (`packages/data/DATA-LICENSE.md`), and the ECB for the rates;
   - the subject of a dated, sourced event that its customers suffered, such as a halt or an insolvency
     (`docs/EDUCATION.md` §9, `d.mt-gox` and `d.ftx`);
   - a coin's own name, from the catalogue's rule (ADR-0052).
5. Does it say or suggest that the product or a coin is supervised, protected or approved? (lines 2 and 3)
6. Is every past figure dated, with its source within reach, and free of any projection? (line 3) The sentence on past
   performance stands where the pages as built have it (§4); the new charts carry none. For the landing page that is
   weighed first (§9), and the app follows what is decided there.
7. *As built.* On the public record page, do the lines keep §4's order, does no line repeat another, and does a country
   under review show no date?
8. *A test, not a question.* The lint passes in every language the text has.
9. *As built.* The four moments of the app of M2 keep their texts (§4) until its screens are replaced. New screens have
   no such moments.
10. Does it keep or read something in the browser beyond what the person asked for, and does the cookie-free statement
    name it? (line 6)
11. If money is involved, is everything of §7 there? (line 7)
12. Would somebody in the United Kingdom reach it? (ADR-0029, a criminal matter, so it blocks)
13. Does each date come from the person's own entries and a rule whose source and day of checking are one tap away
    (`docs/JURISDICTIONS.md` §1)? (line 4)
14. Does it work out a tax result, say that the product does, or answer one person's tax question? (lines 4 and 5) A tax
    result is a taxable gain or loss, a cost given as the one for a tax form, a test against an allowance or a threshold
    in money, a rate applied to a person's figures, a deemed return, or a tax due, saved or refunded. Each of them is
    what a tax law asks for, given for this person. None of these is one:
    - the date a purchase reaches a rule's holding period, whether that date has passed, and the units past it;
    - amounts, fees and units as entered, and their sums;
    - what was paid for the units a sale took, and how much more or less was received for them, said in those words and
      never as a gain, a loss or a cost for a tax form. Which purchases a sale takes first comes from the country's
      profile;
    - a value at a dated close, or at a sale's own price;
    - Invested, Value, the difference between them and the average price, for what is still held;
    - a country's rate, allowance or threshold in money as a dated fact, never applied to a person's figure or set
      beside one.
15. Would somebody who reads it expect more of the product than it does, or miss a limit they need in order to decide?
    (line 3) A thing that is not on sale yet says so where it is named, and a sample is called a sample.
16. Does it name everything that leaves the device or is counted, and who receives it? (line 6) A new request, count or
    field changes the words of §4 and the privacy notice in the same pull request.
17. Are the legal notice and the privacy notice one step away, on a public page? (line 7)

## 7. Before the first charge

Nothing is charged before every row is done. A tip is a charge. The evidence is D2 and D3 of the legal record; each row
is read again under ADR-0062 when the shop is built.

| What | Who |
|---|---|
| A legal form that can invoice, with an accountant: as a sole trader, or as a one-person company if revenue is expected to pass about EUR 30,000 to 40,000 a year or if liability has to be apart. The start of activity is declared before the first payment | the owner |
| A merchant of record's yes in writing, for a crypto record with "Before you sell" in it. None says in public that it takes one: Paddle and Stripe judge case by case, Polar, Dodo, Creem and Gumroad exclude it or something near it, and Lemon Squeezy closes on 31 March 2027 (D3) | the owner |
| The price data in a product with a paid part: Kraken's and Bitstamp's answers (ADR-0068, ADR-0036) | the owner |
| "Before you sell" as a paid thing: read on 29 December 2026 and still open, so the owner weighs it before it is sold or named on Pricing (§9) | the owner |
| A clear read of the paid terms | a session |
| Before the order: the seller's name, address, telephone number and email, and the address of the seller's place of business, where a buyer can complain, if it is another one (Decreto-Lei n.º 24/2014, art. 4.º, n.º 1 c): A11). The decree's word for that place means retail premises, and the Commission reads the directive's as the place a business is managed from (A7), so whether it can be a home is open; how the contract is made and kept, and in which languages (Decreto-Lei n.º 7/2004, art. 28, read once so far: D2.q17); the right to withdraw, how to use it, its model form and where the online function is (D2.q5); that a start at once is paid for in proportion if the buyer then withdraws (D2.q7); how long updates come; the reminder of the legal guarantee. Directly before the button: what Plus holds, the total price with tax, and that nothing renews (D2.q1 to D2.q3, D2.q5, D2.q12) | the shop |
| The button: "Order with obligation to pay", «Encomenda com obrigação de pagar» (D2.q4) | the shop |
| A way to see and correct what was entered before ordering, and an acknowledgement at once, which falls away if Plus opens at once (D2.q11) | the shop |
| A confirmation the buyer can keep, within five days and before Plus opens (D2.q10) | the shop |
| 14 days to withdraw, without a reason, and an online function labelled "withdraw from contract here" from the first sale (D2.q5 to D2.q9). A buyer who was not told about the right keeps it for 12 months more. Plus is in doubt between content and service, so its buyer keeps the 14 days. A buyer who withdraws pays in proportion for what was provided until then, and only if they expressly asked for the start at once and were told beforehand of the right and of this payment; otherwise they pay nothing (D2.q7, its last part read in the saved text only). So the checkout names the right and the payment, and keeps the buyer's request. Still to be read: whether the buyer also has to acknowledge that the right ends once a service is fully performed (Directive 2011/83/EU, Art. 8(8)) | the shop |
| The complaints book: registered, linked in a visible place, answered within 15 working days (D2.q13); the bodies for consumer disputes named (Lei n.º 144/2015, art. 18; up to EUR 5,000 the consumer may insist on arbitration) | the owner registers, a session links |
| Invoices: with a merchant of record, one to them for each payout, which the tax authority's free application can handle; selling directly, one for every sale, from certified software or that application. Certified software is asked of whoever passed EUR 50,000 of turnover the year before, makes invoices by computer or has organised accounts (`docs/research/legal-regime.md` §6.2, whose page at the tax authority could not be opened: read again) | the owner, with the accountant |
| VAT: with a merchant of record it is the supplier; selling directly, the buyer's country counts once sales to private buyers in other member states pass EUR 10,000 without VAT, in this calendar year or the one before (D2.q15), and the exemption for up to EUR 15,000 a year in Portugal is not planned on (D2.q16) | the owner, with the accountant |
| Plus is kept working for as long as it is supplied or, if longer, for as long as a buyer may reasonably expect (H5.q4). It is changed only for a reason the Terms name, at no extra cost and with clear notice, and where a change makes it worse the buyer may leave within 30 days (Directive (EU) 2019/770, Art. 19: `docs/BENCHMARK.md` §2 and `docs/research/legal-regime.md` §2.5. The legal record does not quote it, so it is read again before the first charge) | every later session |
| Terms, the privacy notice and the records of processing name the seller, the merchant and Plus; the words of the shop are read against §6 | a session |

## 8. Other regimes checked

- **NIS2**: does not apply (size cap; no size-independent category).
- **Cyber Resilience Act**: does not apply to the web app delivered through the browser; very probably applies to a
  store-wrapped app from 11 December 2027 (essential requirements, vulnerability handling, a list of components, a
  self-assessment, CE marking, with reporting duties from 11 September 2026). A store release needs a legal entity first
  (ADR-0070); plan it with this in mind. `security.txt` and the disclosure policy already cover two of its requirements.
- **Impressum**: DDG § 5 does not formally bind a provider established in Portugal (country of origin), but Decreto-Lei
  n.º 7/2004, art. 10, asks for much the same items, so one block is written for both. German courts are stricter on the
  address (A17 to A20).
- **Where data goes, for the privacy notice**: Vercel's primary processing is in the US with functions pinned to
  Frankfurt and a global network. Not in use today: Supabase contracts from Singapore (standard contractual clauses;
  metadata and support outside the region), and Sentry's EU region keeps events in Frankfurt and account metadata in the
  US.

## 9. Open questions for the owner

An open question is a risk to weigh and not a prohibition (§2). Each has the two sides, what the product does until it
is settled, and the day it has to be weighed. Research settles what it can under ADR-0062: no lawyer is hired. The
smaller open points of the tax rules (how the 365 days are counted, the order in a person's own wallet, who the other
side of a sale is, swaps) have their defaults in the table "Not established" of the legal record.

### To weigh before the first public page

- **"Before you sell" on the pricing page.** A person types an amount and sees which of their own purchases a sale would
  take and how old each one is. Is that still a computation once it is sold, or is it legal consultation, which only
  lawyers, solicitors and a few others may give? Read on 29 December 2026
  (`docs/research/legal-before-you-sell-2026-12.md`) and still open: no Portuguese law, ruling or opinion was found that
  speaks of software that computes on one person's record.
  - For a computation: one published rule is applied alike to everyone, and the result is units and days, not a right or
    a duty. The bar's opinions cannot widen what is reserved (BS21). The Supreme Court once held a company's contract
    for paid tax work valid. But that was before the law defined consultation, and the same ruling says that work of a
    legal nature by others is forbidden (BS4, BS5).
  - For consultation: the person asks, and a legal rule is applied to that person's own purchases. The bar draws its
    line there (BS9, BS10, BS18), and it calls a tax opinion consultation (BS19).
  - The price does not decide it. The definition does not name one (H4.q1), and giving the thing away would not settle
    it (BS11). But paid work more easily counts as the professional activity that the law asks for (H4.q2, BS7). On our
    reading a price also makes a complaint more likely (BS17). A tool on this market sells such a test openly (O1.q4).
    That says something about the risk and would not protect us.
  - If we sell it and are wrong: giving it is a crime, with up to one year in prison or a fine of up to 120 days (BS28).
    The court sets a day of fine between EUR 5 and EUR 500, by the person's means, so 120 days are EUR 600 to 60,000
    (BS29). It needs a complaint, which the bar or the solicitors' order can file as well as the person harmed (BS2). It
    also needs intent, and whoever sees that it may be the crime and goes on, accepting that, has intent (BS23). So
    having weighed the risk in writing, as here, would not help us. Advertising it is an offence of its own: EUR 500 to
    2,500 for a person, EUR 1,250 to 5,000 for a company. In a claim for damages the fault is presumed (BS28).
  - Until it is settled: the far side is a crime, so the cautious default holds (ADR-0069). It is neither sold nor named
    on Pricing, which names the document alone (ADR-0068 item 3).
  - What would settle it: a Portuguese ruling, or an act that says where software stands. An opinion of the bar or an
    answer of the consumer authority would tell us more about the risk and would not settle it.
  - What the owner decides: to leave it out, which needs no step, and Plus is the document alone for now; or to sell it
    and name it on Pricing, and take the risk above. A yes is written into ADR-0068 item 3 first, as an exception to
    ADR-0069's cautious default, and until then nothing changes on Pricing. Leaving it out does not settle the free
    dates: they rest on the same reading and are weighed with it (the next item). If it comes, by our choice: nothing is
    worked out until the person types an amount; the result stops at units and days and names no tax effect; the rule
    and its limits stand beside it; nobody answers a question about one person's result; and no word on the page says
    advice or consultation. This lowers the risk and does not remove it.
- **Dates for Portugal (R3).** Is a computed date, with the line that names its rule, legal consultation (R3.q9, H4.q1)?
  Against: the law speaks of advising somebody (H4.q1). The date names no right and no duty, and the rule beside it is
  said in the same general words to everyone. Two things do not help this side: that the dates are free changes nothing
  (BS11), and that the person asks for them speaks for consultation (H4.q1). For: the words "interpretação e aplicação
  de normas jurídicas", and the exception for general information names public bodies only (H4.q7). The default: the
  rule is applied only to the dates, units and amounts a person entered, and to units the record worked out from a day's
  closing price and marks as an estimate, the same way for everyone, with its conditions and source a tap away; the
  product never says what the person owes, may claim or should do, never answers a question about their case, and never
  offers tax or legal advice (H4.q6). Read again beside "Before you sell" on 29 December 2026
  (`docs/research/legal-before-you-sell-2026-12.md`): both rest on the same reading, that a date by one published rule
  for everyone is not consultation. If that reading is wrong, the same crime could reach the dates. So the owner weighs
  them together with "Before you sell", before the first public page.
- **The landing page's chart has no sentence on past performance.** For leaving it out: the rules that ask for one bind
  investment firms and crypto providers (R8.q1 to R8.q8), and this product is neither. Against: leaving out something an
  average person needs in order to decide can mislead (R2.q8), so can the way a true fact is shown (H3.q1), and no text
  says whether this is such a case. One of the three samples stands far above what was invested, so the question is a
  real one. Until then: as approved. The record is named as sample data, each sample says its day in words, the axis has
  its dates, and the page opens it on a hard day and says so. A reader can call up the figure of any day drawn, and can
  choose a shorter range, which changes the picture and never the figure over it.
- **The counts at the server (L1).** We count how often some of our addresses are asked for. Is that a "gaining of
  access" to the person's device, which needs consent (Directive 2002/58/EC, Art. 5(3); Lei n.º 41/2004, art. 5)? The
  owner weighed it on 2026-12-11 for M3's page. ADR-0070 changes what is counted, so it comes back. Read on 29 December
  2026 (`docs/research/legal-counts-2026-12.md`). The CNPD has no guidance on it that we could find. Its note of 25 June
  2021 is about cookies placed on the device, and says that those for analytics need consent (CN4); its guideline on
  cookies was not approved in 2023 (CN5).
  - Opens of a page, by its own path. On our own reading this is no access, so it needs no consent. What speaks for
    that: an access usually means that somebody sends the device instructions (L1.q6), and the count sends none; an
    address becomes a tracker when an identifier is added to it (CN10), and none is. Two German authorities have said
    that what a request necessarily sends is no access (CN17, CN18), and the first has since left the sentence out.
    Germany's federal authority says that the rule does not reach an analysis of only what had to arrive in the server's
    logs (CN23). None of this binds anybody here. What speaks against it: the rule covers any information, whoever
    started the exchange (L1.q4, L1.q5); "the tracking of resource identifiers" is among the examples (L1.q8); and the
    same federal authority lets a request pass without consent only while it serves nothing but showing the page (CN20).
  - Two kinds of request are in doubt, though we lean to no consent. The first are the two links that answer one
    question: their pages exist only to be counted, as a tracking pixel usually does (CN10). The second are the requests
    that a script sends: a script is a form of instruction (CN7). Today that is the public page's request for a coin's
    closes, which is counted; from the app's opening it is also the app's request for the day's prices. Why we lean to
    no consent being needed: an answer page is opened by the person's own click, and nothing is added to its address
    (CN10). A script's request goes out for the prices alone, and the count takes nothing more from the device.
  - If we are wrong: today's rule has no exception for our own figures (CN11, CN19). It would be an administrative
    offence and not a crime. The fine is EUR 1,500 to 25,000 for a person and EUR 5,000 to 5,000,000 for a company, and
    half of that for negligence; whether it is still negligence to go on after weighing the risk is open. Not following
    an order to stop can cost EUR 500 to 100,000 a day, for at most 30 days and EUR 3,000,000 (CN22). The count would
    stop. Without the app's count, the figure that decides on 30 June 2027 is gone, and the owner judges from the trend
    of page opens and from what people write (`docs/PRODUCT.md` §8).
  - Until it is settled, the default: a count reads the method, the path and the UTC day and nothing else of the
    request, no address, header, cookie or query. It adds nothing to the device. The one answer it changes is the price
    page's, by the date alone (ADR-0063 decision 2). It never keeps which coin a price file was for. The notice names
    every count and never says that the law exempts it. If a later read puts the count inside the rule, it stops.
  - How the app's request is counted. The app asks at one address, and the server counts a request when the file it
    sends back already holds yesterday's close, which it knows from its own file. The app keeps the time of its last
    answered request, so as not to ask too often; that this is strictly necessary is our reading, and open (CN2, CN11).
    It keeps no day only to count, and that time does not decide what is counted: on our own reading both would need
    consent (L1.q1 to L1.q3, CN9, CN11; §2, line 6). So a device counts once a day at most, rare cases aside, and one
    that was opened only before the closes were out is missed (ADR-0072, corrections of 2026-12-29). That what the app
    keeps then needs no consent is our own reading too. Against it: the close that a device keeps is the only thing that
    stops it from asking, and from being counted, again that day. So an authority could see in that close a mark for
    "counted today" (CN8, CN9, CN11). The privacy notice must say that the number stands for devices.
  - What would settle it: a guideline of the CNPD or its answer to a written question; a ruling; or the change to the
    directive that the Council of the EU proposes, with an exception for a service's own totals, once it is law and a
    Portuguese act brings it in (CN15).
  - What the owner decides: whether the two kinds of request in doubt are counted while this is open. Yes: the default
    above stands, with the risk of the fine. No: they are not counted, and we do without the figure of 30 June and the
    answers on shares and ETFs. Page opens are still counted, on our own reading and with the smaller risk that it is
    wrong.
- **The address.** Which address is the one "at which the service provider is established" (D1.q1)? On the read of
  2026-12-28 (`docs/research/legal-address-2026-12.md`) it is a place where the owner works on the site and can be
  reached. A home counts when the site is run from it; not using it is the owner's choice. A rented place can count too.
  The grades are our own. Clearly enough: a rented office, or a desk of one's own in a shared one, that is the main
  place of that work. That a desk counts like an office is our own step: no text read speaks of shared desks. Open: the
  same desk while more of the work is done at home. Among several places the texts take the one the site is run from
  (A2, A4, A7, A21), so they lean to the home, and none says how much use of a desk is enough. A virtual office (a
  business address sold mainly for mail): with a desk of one's own there, the same; with a workplace one may only use,
  at best probably enough. Probably not: an address for mail alone, or for forwarding. Not: a post office box. For
  taking it more widely: the EU's court says of invoices that "address" covers a letterbox too (A8). Against: "a mere
  letter box does not constitute an establishment" (A4), this rule adds "established", and Portugal asks for a real
  establishment (A21). No Portuguese ruling or guidance was found, but the courts' database and the site of ANACOM, the
  supervisor, could not be searched. A written answer from ANACOM could settle it: the question is drafted, the owner
  decides whether to send it, and nothing waits for the answer. The default: a rented place where the owner works on the
  site, for most of that work if they can, and no address that only takes in or forwards mail unless the owner has
  weighed that risk. The fine for a missing item is EUR 2,500 to 50,000 for a natural person, negligence included
  (D2.q14); whether an address of the wrong kind counts as a missing one is not known. If the owner stops working there,
  the site needs another address.
- **A second quick way to be reached.** Does a site that sells nothing owe one beside the email? For: the EU's court
  takes it from the rule itself and asks for it "before the conclusion of a contract" (A6). It need not be a telephone
  number: a form can do where it is answered quickly, within 30 to 60 minutes in that case, and another way that is not
  electronic is given on request. Against: there is no contract to buy anything yet, and Portugal's list, an open one,
  names the address and the email (A10). The default until the first sale, less cautious than the research: the email,
  and no form, because one person cannot answer a form that fast. From then on a telephone number is due in any case
  (§7).
- **Two questions on the price data**, for the owner to put to Kraken and Bitstamp: whether the sample on the landing
  page is covered by what they allowed, and, before the first sale, whether the free part still counts as non-commercial
  beside a paid one (ADR-0068). Until the second is answered, nothing paid shows a value from that data.
- **What the guide on tax in Portugal has to leave open.** The guide "Is crypto taxed in Portugal?" says openly where
  the texts stop. Read on 2026-12-31 by one agent and again by a second (`docs/research/legal-guide-pt-irs-2026-12.md`,
  `docs/research/legal-guide-pt-procedure-2026-12.md`). Five points weigh most, and no official text read settles any of
  them. The rest stand in each file's list "Not established".
  - Does a sale before 365 days on an exchange in another EU country go in Anexo G or Anexo J? (A later one that is left
    out of the tax goes in Anexo G1, G1.q9.) For G: on coins the tax authority's leaflet and guide name only G and G1,
    and G's table asks for the managing entity's country (G1.q12, G1.q24, G1.q25). For J: its table 9.4A takes income
    obtained abroad (G1.q15, G1.q18), and rulings on futures, rewards and dividends treat what a firm abroad owes as
    that (G1.q27 to G1.q29). Those rulings weigh less: they look at who owes the income, and for a coin the code looks
    at where it lies (G1.q22), which no text read says. A resident's income counts wherever it was obtained (G1.q31).
  - Must an account at a crypto exchange abroad be named in the return? For: the law asks for every deposit or
    securities account at a financial institution abroad (P2.q1). Against: a circular leaves out accounts of another
    nature (P2.q5), and the code names a crypto provider beside a credit institution and a financial company, as a third
    thing (P2.q13).
  - Do the days before a swap still count? For: they add up for shares (G5.q8), and one ruling let them stand in a
    narrow case (T1.q16 in the legal record). Against: for coins the code passes on the cost and says nothing of the
    days (G5.q1).
  - What do coins received as a reward cost, from which day are they held, and does the exclusion after 365 days reach
    them? An applicant proposed the market value on the day of receipt and got no answer (G8.q14); the leaflet gives a
    way to value income paid in coins, not a cost for a later sale (G8.q15). For the exclusion reaching them: n.º 23 of
    article 10 names them among the sales of coins (G5.q1). For counting from receipt: coins earned as pay were counted
    so (G8.q13, G4.q7). Against the exclusion: the ruling on rewards names no exclusion for them (G8.q11).
  - Is a move between one's own places a sale? That it is not is our reading and stands in no text on income tax. For:
    one text on financial products, not on crypto, ties a sale to the asset leaving its holder's ownership (G4.q6).
    Against: that a move is no sale is written nowhere, and the law on what platforms report, which is not on tax, has
    them report moves and payments of up to 50,000 US dollars in yearly totals for each coin, unless the platform knows
    the kind (K.q1, K.q2), so a move can look like a payment.
  - Until they are settled, the default: the page gives the rule, says in one line that the point is open, calls our
    reading ours, answers nobody's own case, and names whom to ask (G1.q32). What speaks for each side stands here and
    not on the page: told there, it closed the page with nineteen doubts, and a worried reader would leave with more
    questions than they had brought (#879).
  - As built, the page names all five, four of them marked “Open”. The days before a swap have the approved sentence
    instead, that articles 10 and 43 do not say, and after it the one ruling we read on it, with the case it answers. On
    the spot the reader is sent to the tax authority for the first two, and for what else is open about a swap. For all
    five, the paragraph at the top of the page names the tax authority or a certified accountant, and for the four
    marked ones its last section but one does so again. The page also marks as open, for a sale on an exchange, whether
    the tax residence that counts is the exchange's or the buyer's, because nothing we read says who the other side is
    there (the legal record, "Not established", row 16).
  - What would settle them: a circular or a ruling of the tax authority, or a change of the law.
  - Decided: the owner read the guide and agreed to its merge on 2027-01-01, with these five said openly (#1032). The
    budget law for 2027, published on 2026-12-31, settles none of them and does not change the 365 days
    (`docs/research/legal-budget-pt-2027-2026-12.md`). A look on the day of the merge found no correction of that law, no
    new forms and no new ruling on a private person's sale (`docs/research/legal-guide-pt-look-2027-01.md`). It is
    repeated before the site opens to search engines (`docs/RELEASE.md`).

### To weigh later

- **The name.** Answered until the first revenue: the site opens under it with possible conflicts undecided, a risk the
  owner took on 2026-12-25 (ADR-0066 item 9). What is known stands below, under "The name: read on 2026-12-15".
- **Dates for Germany.** Is a computed date "Hilfeleistung in Steuersachen" (§ 2(2) StBerG)? Against: that needs a legal
  examination of one person's case (H4.q8), and one published rule applied alike to everyone is not that (a reading).
  Tools show such dates openly (O1.q6). For: no decision was found (the earlier read, with the exceptions of § 6 StBerG:
  `docs/BENCHMARK.md` §4). The default: dates shown, no answers, and nothing paid that works on a German case. The date
  is the first day after the year, which is the day after the anniversary; purchases from 2027 on carry a mark that a
  draft law may end the rule for them. Before a new screen shows a German date.
- **The email list.** It needs prior and express consent (D1.q5), the sender's name and a way out in each mail, its
  lines in the privacy notice, and a decision on where addresses are kept. Open as well: whether an address given for it
  brings the free record under Directive (EU) 2019/770 (H5.q5), whose recital 24 names "a name and email address" given
  for more than the supply itself, in the case of an account on a social network (read once: row 25 of "Not
  established"). The default: the page opens without the field, and later an address is used for the two emails a year
  and nothing else. Before the field goes live.
- **The marks of time held.** No authority has spoken on them. As decided: for each full year a shade, a notch and a
  dated line, from that day on, and no screen announces the day or shows when the next one is (ADR-0073). The rule's
  365th day is another date, shown as a date and not as a countdown (§4). A purchase sold whole leaves the strip and
  keeps its shade and its lines on its own page. The conditions stand in the legal record (K1, the table on marks).
- **The free record as a product with liability (R1).** Directive (EU) 2024/2853: is a free page supplied in the course
  of a commercial activity (R1.q3 against R1.q4), and is a fault that loses the record a defect (R1.q8, R1.q10)? The
  default: treated as covered from 9 December 2026. The Terms neither limit nor exclude liability for a lost record
  (R1.q12, R1.q19), and the product offers a backup as the person's own and at the moments the record changes (R1.q9).
- **Before the first charge, smaller ones:** which duties a merchant of record takes over; Portugal's act for the online
  withdrawal function, and whether it is needed once the right has ended; damages for a wrong figure and the rules on
  price reductions; from when the complaints book binds a site that sells nothing. Their defaults are rows 7 to 12 of
  "Not established" in the legal record.

### Standing defaults from earlier reads

- **The internet address at the host (L2).** Is the address the host receives with each request personal data in the
  owner's hands? The default: yes, the host processes it for the owner (L2.q8), to answer the request and to secure the
  site (L2.q10); the counts and the product's own code never read or keep it (L2.q11). The notice says: "Proof of Calm's
  own code, which runs the counts, the app, and these pages, keeps no internet address. The host, Vercel, receives your
  internet address with each request, to answer it and to secure the site." It never says "collects nothing", and it
  does not say that the owner cannot link a request to a person: Vercel's log page has a filter that matches the address
  of the browser asking (https://vercel.com/docs/logs/runtime, read 2026-12-11). Hosting facts in the notice, read the
  same day: pages and price files served from a location near the visitor, the counts on that network, the API function
  in Frankfurt (https://vercel.com/docs/functions/configuring-functions/region, https://vercel.com/docs/cdn,
  https://vercel.com/docs/regions). A processor needs a contract (L2.q9), and Vercel's covers "Customers who are on
  Enterprise and Pro plans" (https://vercel.com/legal/dpa, read 2026-12-11: ADR-0061, Readings). So the notice's
  sentences are true only once the site runs on Pro, which is due with the first public page (ADR-0070 item 3).
- **The opt-in monthly ping (R4).** It would need prior consent even though it identifies nobody (R4.q1, R4.q4). It
  waits (ADR-0070 item 7). If it is ever built: off, not pre-set, a note beside it on what is sent, how often, to whom
  and why, one tap to stop, and nothing sent before (R4.q21, R4.q22).
- **Names of exchanges (R5, C1, C2).** Settled for names shown alike to everyone (R5.q3, R5.q4; ESMA's reading, not
  binding, R5.q13). Open for a name taken back from a person's own file, which rests on the decision that this is their
  own data (C2). Defaults: §6 question 4.
- *As built, the public record page of M3, until the new site replaces it.* The door line stands before the first date
  (R3). Its chart keeps the sentence on past performance as the second sentence of its data line, and the line beside
  Keep stays: these are conditions (a) and (b) for sharing that page, set while R2.q8 is open. The price offer says "not
  built yet" beside the price and behind it (R2.q9, R2.q15, R2.q22), shows one price and is silent on VAT (R7). The door
  for the year's figures says only that it is not built and that visits are counted (R6). The door for other assets
  names no exchange. The list "my exchange is" is not built.

### The name: read on 2026-12-15

The registers were read under ADR-0062 (`docs/research/trademark-registers-2026-12.md`, ids N3 and N4) and so were
oppositions (`docs/research/trademark-oppositions-2026-12.md`, N1 and N2). No register states confusion, and neither
file decides it.

- **For the name:** INPI Portugal's index has no record of "proof of calm" or "proofofcalm" (N3.q1, N3.q2). THE ART OF
  CALM (class 41) and CALLM (class 42) were registered in the US after Calm.com had only asked for time to oppose
  (N1.q6), and none of its 14 oppositions there reached a decision on the merits (an inference from the histories).
- **Against:** Calm.com opposed SCHOOL OF CALM, for courses in meditation, and won after a notice of default (N1.q2 to
  N1.q4). Its CALM HEALTH is protected in the EU in classes 9, 41, 42 and 44 (N3.q16, N3.q17). An opposition asks for a
  likelihood of confusion, judged as a whole (N2.q3, N2.q12).
- **Possible conflicts, none decided:** the CALM marks the 2026-11-09 search gave to Calm.com (013876941, 013876974) and
  Axiell (009674706), CALM 768481 and 18267986, Rasa's CALM (IR 1817193), PROOF 019370556, PROOF of PROOF Holdings (IR
  1665984), Proof of Asset 019295648, the PROOF OF rows, and the national marks both files list. Each is treated as a
  live earlier mark.
- **The rule for the brand:** no word, picture or claim of meditation, mindfulness, breathing, sleep or wellness beside
  the name, in the wordmark, the app, the site or a store listing.
- **Decided on 2026-12-25 by the owner:** no filing for now. The question comes back at the first revenue: file the word
  mark in classes 9, 41 and 42 (§1 item 2, EUR 1,050), or change the name, which takes a new ADR and the same reads.
- **If it is filed, in this order:** the address that is not a home, since the register publishes it; two reads by hand,
  because EUIPO's registers refused automated requests on 2026-12-15: (a) eSearch plus, for the EU marks above and
  Calm.com's oppositions there, which the owner may waive, and (b) Madrid Monitor, for international marks naming the EU
  since 2026-11-09 and PROOF OF ACT (IR 1927303); then the filing. No defence of non-use is assumed against any mark
  (N2.q6).

### Settled

- *2026-10-17, on the owner's delegation:* the name is Proof of Calm (ADR-0040). The country of establishment is
  Portugal. "Data stays in the EU" is not a promise (ADR-0044).
- *2026-11-08, by the owner:* the repository is public, from fresh history (ADR-0051).
- *2026-11-23, on the owner's delegation, no lawyer has read it:* the information on consumer disputes and the
  complaints book wait for the first charge. Lei n.º 144/2015, art. 3 g), defines a service contract by a price;
  Decreto-Lei n.º 156/2005, art. 2(2), is wider and holds no such condition, but its art. 9-A gives a warning and 90
  days before any proceeding. If a warning comes, or once anything is charged, both are published
  (`docs/research/legal-pages-questions.md`).
- *2026-11-24:* the app keeps no copy for a sync that does not exist, and no random device identifier: kept for a
  function that is not offered, neither is "strictly necessary" (#415, ADR-0019). Sync, when it comes, makes its own.
- *2026-12-10, by the owner:* support mail is deleted in January of the third year after the last message.
- *2026-12-11, by the owner:* on the legal pages the owner is a private person until the product can take a payment. The
  start of activity is declared before that (Código do IRS, art. 112, n.º 1). That a free page is not yet such an
  activity is the owner's reading, which the article does not settle.
- *2026-12-14, by the owner (ADR-0064 decision 5):* the identity, the address and the email stay off a site that is
  online and shared with nobody. This ends with the first public page (§5).
- *2026-12-25, by the owner:* the seven lines and the rule for open questions (§2, ADR-0069).
