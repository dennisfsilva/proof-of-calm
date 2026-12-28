# Which address the site may state, and what else it owes, 2026-12-28

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked or read it. Nothing
here is a rule. What the site states is in `docs/LEGAL.md` §5, and what stays open is in its §9. This file is dated and
never edited; a later read is a new file.

## The questions

1. The site has to state the "geographic address at which the service provider is established". May that be an address
   that is not a home: a rented desk or office, a business address with a virtual office, a mail-forwarding address, a
   post office box (in Portugal, an apartado)?
2. What must a private person state on a free site, with no company and nothing for sale: name, address, email, tax
   number, register? What falls away while nothing is sold, and which day changes that?

## The answer

The address need not be a home and may be rented, but it has to be a place where the person really works on the site and
can be reached. A desk or office used for that work is enough, a post office box is not, and an address that only takes
in mail probably is not. The person states name, address, email and tax number from the first public page: none of the
four waits for a sale.

No text or ruling that binds a Portuguese court was found that says which kinds of address count. The grades below are
readings of the texts in the next section.

| Kind of address | Grade | Why |
|---|---|---|
| A rented desk in a shared office, or a rented office, where the person really and regularly works on the site | Clearly enough | EU law counts a rented place where the work is done (A4, A5), Portuguese law gives a working person a professional domicile there (A12), and a court's letter can be sent there (A13). A day pass, or a desk that is paid for and not used, does not have this |
| A business address with a virtual office ("domiciliação"), under a contract in the person's name, with a real street address, a workplace the person may use and does use for the site, and staff authorised in writing to accept registered and court mail | Probably enough | The work done there makes it a place of establishment (A4, A5). It is not "clearly", because a Munich court refused a virtual office even if rooms had been hired there now and then (A17), and no Portuguese ruling was found |
| The same business address for mail alone, with no work done there | Probably not | The texts ask where the activity is carried on (A1, A2, A5, A10), and Portuguese procedure sends a court's letter to a person's home or place of work (A13). Written authority to accept court mail helps; the Munich court left open whether it is enough (A17) |
| A mail-forwarding address | Probably not | The same reasons, and Germany's highest civil court refused one for a private person in a lawsuit (A18). The best point for it is a ruling on invoices, which says that "address" alone can include a letterbox (A8) |
| A post office box | Not | It is no place where anybody works. The European Commission says of the same words in the consumer rules that a box number is not sufficient (A7); a Lisbon court refused one as a party's address (A14), and the Munich court did for a website (A17). From the first sale the Portuguese text says "physical address" (A11) |

A home counts when the site is run from it. No text read asks for a home as such.

**What each item does while nothing is sold:**

| Item | On the first public page | What changes it |
|---|---|---|
| Name | Due (A10) | Nothing |
| Geographic address | Due (A10) | From the first sale it is due again before each order, as a "physical address" (A11) |
| Email address | Due (A10) | The first sale adds a telephone number (A11) |
| Tax number | Due (A10). Portugal asks it of every provider; the directive asks only for a VAT number, and only from somebody whose activity is subject to VAT (A3) | Nothing. A VAT number is added when the activity is subject to VAT |
| Entry in a public register | Nothing to state while there is none. Portugal lists the provider's entries (A10); the directive has the item only "where" there is one (A3) | The day of an entry, a company's for example |
| Authorisation, regulated profession | Nothing to state: each applies only to somebody who has one (A10) | An activity that needs one |

So nothing falls away because the site is free. What could remove the whole list is a site that is no economic activity
at all (A9, A15). This one prepares a product that will be sold, so the reading followed in `docs/LEGAL.md` §5 stays:
the duty starts with the first public page. The day of the first sale adds duties and removes none.

**The privacy notice** asks the same person for something less exact, "the identity and the contact details" (A16): no
place of establishment, and no link to whether anything is sold. The same name, address and email serve both.

## What to look for in an address, and what not to take

These are choices drawn from the grades, not terms of any law. Look for:

- a street, a number, a door or floor and a postcode, not a box number;
- a contract in the person's own name, for an indefinite or a renewing period, that allows the address on a website;
- a workplace there, and the habit of working on the site from it;
- staff in office hours who accept registered mail and court mail, with that authority written into the contract or a
  separate paper, and who pass it on the same day.

Do not take a post office box, an address that only scans or forwards mail, or an address whose terms forbid its use as a
place of business. A contract without use is the weak point: what counts is the work done there, not the paper.

## The evidence

All passages were read on 2026-12-28 by one agent. "[…]" marks an omission. Translations are this file's own. "Binds"
says whether the text is law in Portugal.

### European Union

| Id | What it says | Passage | Source | Binds |
|---|---|---|---|---|
| A1 | Who is an established provider | "a service provider who effectively pursues an economic activity using a fixed establishment for an indefinite period. The presence and use of the technical means and technologies required to provide the service do not, in themselves, constitute an establishment of the provider" | [Directive 2000/31/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32000L0031), Art. 2(c), as published | Yes, through A10 |
| A2 | Where the place is, for a company with a website | "not the place at which the technology supporting its website is located or the place at which its website is accessible but the place where it pursues its economic activity" | The same, recital 19 | A recital: it explains and does not bind |
| A3 | What must be stated | Art. 5(1), "at least": (a) the name; (b) "the geographic address at which the service provider is established"; (c) details, the email address included, "which allow him to be contacted rapidly and communicated with in a direct and effective manner"; (d) "where the service provider is registered in a trade or similar public register", the register and the number; (g) "where the service provider undertakes an activity that is subject to VAT", the VAT number | The same, Art. 5(1). Points (e) and (f), on authorisation and regulated professions, also begin with "where" | Yes, through A10 |
| A4 | A rented place counts; a letter box does not | "This requirement may also be fulfilled where a company is constituted for a given period or where it rents the building or installation through which it pursues its activity." and "According to this definition, which requires the actual pursuit of an economic activity at the place of establishment of the provider, a mere letter box does not constitute an establishment." Between the two: an establishment "may consist of an office managed by a provider's own staff or by a person who is independent but authorised to act on a permanent basis for the undertaking, as would be the case with an agency" | [Directive 2006/123/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0123), recital 37 | A recital of another directive, on services in general: the nearest EU text, used by analogy |
| A5 | What an establishment is | "the actual pursuit of an economic activity, as referred to in Article 43 of the Treaty, by the provider for an indefinite period and through a stable infrastructure from where the business of providing services is actually carried out" | The same, Art. 4(5) | By analogy, as A4 |
| A6 | Why an address is asked beside an email | "the Community legislature did not intend to limit the possibility of entering in contact and communicating with the service provider solely to electronic mail, but that it sought to offer recipients of the service access to a postal address" | [Court of Justice, C-298/07](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:62007CJ0298), 16 October 2008, para. 18 | Yes. The case was about Art. 5(1)(c), not about kinds of address |
| A7 | A box number is not enough, in the consumer rules | "Since the information about the ‘geographical’ address is required, it should refer to a physical location:" and "For example, it is not sufficient to merely provide the PO Box number as the trader’s address." The same section says that "The concept of ‘establishment’ in this information requirement is the same as the one used, for example, in the Services Directive 2006/123/EC" | [Commission Notice 2021/C 525/01](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52021XC1229(04)) on Directive 2011/83/EU, section 3.2.2.3 | No: "only the text of the EU legislation itself has legal force". It explains the duty that starts with a sale |
| A8 | The other side: "address" alone is a wide word | "the usual meaning of that term covers any type of address, including a ‘letterbox address’, provided that the person may be contacted at that address" | [Court of Justice, C-374/16 and C-375/16](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:62016CJ0374), 15 November 2017, para. 35 | On VAT invoices, where the rule says "address" and no more. The rule here adds "at which the service provider is established" |
| A9 | A free service can be an economic one | "the performance of a service free of charge is provided by a service provider for the purposes of advertising the goods sold and services provided by that service provider" | [Court of Justice, C-484/14](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:62014CJ0484), 15 September 2016, para. 42; para. 40 asks that the service "represent an economic activity" | Yes. There the goods were already on sale; here the product comes later, so the step from one to the other is a reading |

### Portugal

Consolidated texts of the Lisbon public prosecutor's office (PGDL), not the official journal.

| Id | What it says | Passage | Source | Binds |
|---|---|---|---|---|
| A10 | What a provider must state | "Os prestadores de serviços devem disponibilizar permanentemente em linha, em condições que permitam um acesso fácil e directo, elementos completos de identificação que incluam, nomeadamente: a) Nome ou denominação social; b) Endereço geográfico em que se encontra estabelecido e endereço electrónico, em termos de permitir uma comunicação directa; c) Inscrições do prestador em registos públicos e respectivos números de registo; d) Número de identificação fiscal." (Providers must keep online at all times, easy and direct to reach, complete identification that includes, among others: name; the geographic address where they are established and an email address, so as to allow direct communication; their entries in public registers with the numbers; tax number.) N.os 2 and 3, on authorisation and regulated professions, begin with "Se" (if) | [Decreto-Lei n.º 7/2004](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=1399&tabela=leis), art. 10.º, n.º 1; text up to Lei n.º 12-A/2026, the article unchanged since 2004 | Yes |
| A11 | What a sale at a distance adds | "Identidade do fornecedor de bens ou do prestador de serviços, incluindo o nome, a firma ou denominação social, o endereço físico onde se encontra estabelecido, o número de telefone e o endereço eletrónico" (identity of the seller, including the name, the physical address where it is established, the telephone number and the email address) | [Decreto-Lei n.º 24/2014](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=2062&tabela=leis), art. 4.º, n.º 1 a); text up to Lei n.º 10/2023 | Yes, before each consumer contract |
| A12 | A working person has a second domicile | "A pessoa que exerce uma profissão tem, quanto às relações que a esta se referem, domicílio profissional no lugar onde a profissão é exercida." (Somebody who practises a profession has, for the dealings that belong to it, a professional domicile in the place where it is practised.) N.º 2: with several such places, each one counts for its own dealings | [Civil Code](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=775&tabela=leis&so_miolo=S), art. 83.º, n.º 1 | Yes. That running a site is "a profession" here is a reading |
| A13 | Where a court's letter goes | "faz-se por meio de carta registada com aviso de receção, de modelo oficialmente aprovado, dirigida ao citando e endereçada para a sua residência ou local de trabalho" (it is done by registered letter with proof of delivery, on the official form, addressed to the person at their home or place of work). N.º 2: anybody found there who says they can pass it on promptly may take it. An exception: a place agreed in a written contract (art. 229.º, n.º 1) | [Code of Civil Procedure](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?ficha=201&artigo_id=&nid=1959&pagina=3&tabela=leis&nversao=&so_miolo=S), art. 228.º, n.º 1; text up to Decreto-Lei n.º 164/2026 | Yes, for lawsuits. That the site's address should serve this purpose is a reading; no Portuguese text read says so |
| A14 | A post office box does not identify a party | "a mera indicação de um apartado postal não satisfaz esta exigência" and "desde logo porque impossibilita a efetivação da notificação ou (da citação) por contacto pessoal" (merely giving a post office box does not meet this requirement, to begin with because it makes service in person impossible) | The Lisbon administrative court, 7 July 2021, as quoted by the [Tribunal Central Administrativo Sul, 954/21.3BELSB](https://vlex.pt/vid/acordao-n-954-21-1032049297), 9 February 2023 | No: a rule on statements of claim. Read in a private publisher's copy whose free part ends before the appeal is decided, so whether the sentence stood is not known. The person who appealed cited rulings that accepted a box for serving a defendant |
| A15 | Which services are covered | "qualquer serviço prestado a distância por via electrónica, mediante remuneração ou pelo menos no âmbito de uma actividade económica" (any service provided at a distance by electronic means, for payment or at least within an economic activity) | Decreto-Lei n.º 7/2004, as A10, art. 3.º, n.º 1 | Yes |
| A16 | What the privacy notice asks | "the identity and the contact details of the controller" | [Regulation (EU) 2016/679](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679), Art. 13(1)(a) | Yes, directly |

What a breach costs has been read before: D2.q14 in `docs/research/legal-rework-2026-12.md`.

### Germany: persuasive, not binding in Portugal

Germany's rule on websites took over the same words of the directive ("die Anschrift unter der er niedergelassen ist").
Its courts add a test that neither the directive nor the Portuguese text spells out: a lawsuit must be able to reach the
person there.

| Id | What it says | Passage | Source |
|---|---|---|---|
| A17 | A website of a private person, free and paid for by advertising: a box is not enough, nor was this virtual office | "Die Angabe eines Postfachs ist nicht ausreichend" (giving a post office box is not enough). The contract was one "das ausweislich der Anlage A 12 die Nutzung eines Privatbüros gerade nicht umfasst" (that, by its own annex, did not include the use of a private office). Rooms hired now and then would not have changed it, "da Zustellungen gleichwohl grundsätzlich unter der Anschrift nicht erfolgten konnten" (since service there was in principle still not possible). Left open: "ob die Erteilung einer Empfangsvollmacht an den Vermieter ausreicht" (whether giving the landlord authority to receive is enough) | Oberlandesgericht München, 19 October 2017, 29 U 8/17, section II.2, in a [private copy](https://www.lexika.de/?p=157319) |
| A18 | A mail-forwarding address of a private person, in a lawsuit | "die Adresse eines Postdienstleisters, der lediglich mit der Weiterleitung der an den Kläger gerichteten Post beauftragt ist, reicht hierfür nicht aus" (the address of a mail service that is only charged with forwarding the claimant's mail is not enough), para. 5. What would be needed is an authority "die sich auf die Entgegennahme zuzustellender Schriftstücke erstreckt" (that extends to accepting documents to be served), para. 14 | [Bundesgerichtshof, 7 July 2023, V ZR 210/22](https://www.bundesgerichtshof.de/SharedDocs/Entscheidungen/DE/Zivilsenate/V_ZS/2022/V_ZR_210-22.pdf?__blob=publicationFile&v=1) |
| A19 | A private person's workplace can serve | "nicht nur dessen Wohnanschrift, sondern in geeigneten Fällen auch die Angabe der Arbeitsstelle" (not only the home address but, in suitable cases, the workplace too), para. 15. For a company, the address of an office service that takes in and handles its mail was enough, paras. 18 to 22 | [Bundesgerichtshof, 28 June 2018, I ZR 257/16](https://www.bundesgerichtshof.de/SharedDocs/Entscheidungen/DE/Zivilsenate/I_ZS/2016/I_ZR_257-16.pdf?__blob=publicationFile&v=1) |
| A20 | A post office box, in a lawsuit | "Danach ist die Angabe eines Postfaches zwar grundsätzlich nicht ausreichend" (accordingly, giving a post office box is in principle not enough), para. 16. The exception, para. 17: interests in secrecy that deserve protection, there a dealer in explosives after repeated break-ins | [Bundesgerichtshof, 13 May 2025, VI ZR 186/22](https://www.bundesgerichtshof.de/SharedDocs/Entscheidungen/DE/Zivilsenate/VI_ZS/2022/VI_ZR_186-22.pdf?__blob=publicationFile&v=1) |

A18 to A20 are about the address a claimant gives a court, not about websites. A17 is about websites and applies the
same test.

## What the texts say, and what is concluded

- **The texts say** that the address is the one where the provider "is established" (A3, A10), that being established
  means pursuing the activity from a fixed place for an indefinite period (A1), and, in the services directive, that a
  rented place can be one and a mere letter box cannot (A4).
- **Concluded:** the test is the work done at the place, not who owns it or whether somebody sleeps there. The services
  directive and the consumer rules are carried over to this rule because they use the same words; no court was found that
  has done so for Art. 5(1)(b).
- **Concluded:** being reachable there matters too, since the address is asked "em termos de permitir uma comunicação
  directa" (A10) and to give access to a postal address (A6). That is why accepting registered mail is on the list.

## Not established

| Not established | What would settle it |
|---|---|
| Which kinds of address a Portuguese court or the supervisor, ANACOM, accepts under art. 10.º. Searches found no ruling and no guidance | A ruling, or a written answer from ANACOM |
| Whether written authority to accept court mail makes a mail-only address enough. The Munich court left it open (A17), and the ruling on companies (A19) was not extended to private persons (V ZR 210/22, para. 12) | A ruling on a private person's website |
| How often the person must work at the place. No text gives a number | A ruling |
| Whether the Portuguese appeal court kept the sentence in A14, and what the Supreme Court said on 22 March 2018 in the case its opponent cites, 1602/08.2YYLSB.L1.S1 | The two rulings in full on dgsi.pt |
| Whether a free site that prepares a later sale is an economic activity from its first day | A ruling. `docs/LEGAL.md` §5 follows the reading that it is |

**Not read.** dgsi.pt, the Portuguese courts' own database, answered with an error or did not resolve, so no Portuguese
ruling was read there, the Évora appeal court's 2549/16.4T8PTM-B.E1 on a post office box included. EUR-Lex refuses
automated reads: the EU texts came from the EU Publications Office by CELEX number, and the links here are EUR-Lex's, for
a person to open. The official journal (diariodarepublica.pt) was not read for the Portuguese acts.

**Not covered.** The choice of a provider or an address; the address given to the tax authority; what a company's
registered seat needs; tax.

## What would change the answer

- A Portuguese or EU ruling, or guidance from ANACOM, on "endereço geográfico".
- The person stops working at the rented place, or the contract ends: the address on the site has to change with it.
- A company is formed. The provider is then the company, and A19 suggests that an office service weighs differently for a
  company than for a private person.
- The first sale: a telephone number, and an address that is physical in so many words (A11).

## What this corrects in earlier reads

- `docs/research/legal-regime.md`, in its paragraph on an address without the home address, says that a staffed virtual
  office that receives mail meets the rule. It quotes no passage for it. For a private person this read finds less: with
  no work done there, probably not.
- `docs/research/legal-rework-2026-12.md`, "Not established", row 13, left this question open. This file is the read it
  asks for.

## The verification table

ADR-0062 asks that a second agent fetches each source again. This file was written before that read, so no row has it
yet.

| Ids | Claim | First read | Second read |
|---|---|---|---|
| A1, A2, A3 | The provider's establishment, and the items to state | 2026-12-28, the full text at the Publications Office | Not yet |
| A4, A5 | A rented place counts, a mere letter box does not | 2026-12-28, the same way | Not yet |
| A6, A8, A9 | Three judgments of the Court of Justice | 2026-12-28, the same way | Not yet |
| A7 | A box number is not sufficient, in the consumer rules | 2026-12-28, the same way | Not yet |
| A10, A15 | The Portuguese duty and whom it covers | 2026-12-28, PGDL | Not yet |
| A11, A12, A13 | Distance sales, professional domicile, service by post | 2026-12-28, PGDL | Not yet |
| A14 | A post office box in a statement of claim | 2026-12-28, the free part of a private copy | Not yet |
| A16 | The privacy notice | 2026-12-28, the Publications Office | Not yet |
| A17 | The Munich ruling | 2026-12-28, a private copy | Not yet |
| A18, A19, A20 | Three rulings of the Bundesgerichtshof | 2026-12-28, the court's own PDF | Not yet |
