# "Before you sell" as a paid thing: a computation or legal consultation, 2026-12-29

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked or read it. Nothing
here is a rule. What the product does is in `docs/LEGAL.md` §2 and §9. This file is dated and never edited; a later read
is a new file.

## The questions

"Before you sell" is planned as a part of Plus: one payment of about EUR 39, from about May 2027, in Portugal only at
first. A person types an amount they think of selling. The product applies one published rule, the same for everyone
(the oldest purchases leave first, and 365 days), to that person's own record. It answers in units and days: which
purchases would leave, and how old each one is. It recommends nothing and places no order.

1. Once it is sold, is that still a computation, or is it legal consultation ("consulta jurídica") under Lei
   n.º 10/2024, art. 6.º, n.º 1, with art. 4.º, n.º 5? What does the price change?
2. Does naming and offering it on a pricing page fall under art. 12.º, n.º 1, "promoção, divulgação ou publicidade"?

This file builds on H4.q1 to H4.q7, H4.q10 and O1.q4 of `docs/research/legal-rework-2026-12.md` and does not repeat
them. It answers row 5 of that file's "Not established", as far as the texts go.

## The answer

Every sentence in this section is this file's own reading, except where a cell says "established by the texts".

| Question | Grade | Answer |
|---|---|---|
| 1. Is it legal consultation once it is sold? | Open | No Portuguese law, ruling or opinion that was read speaks of software that computes on one person's data. A result that stays with units and days is nearer to a computation: it says a fact about the record, and no right or duty. But three parts of the definition can be argued against it: the person asks, a legal rule is applied, and it is applied to that person's own facts. The bar's published opinions draw the line at exactly that last point |
| 1, second half. What does the price change? | The definition: established by the texts. The rest: our own reading | The definition has no word on price (H4.q1), so a price does not turn a computation into consultation. What a price supplies is the other condition, "atividade profissional" (H4.q2): a court took paid work as professional work (BS7). And the lack of a price does not take that condition away (BS9, BS11). So the line between free and paid is not the line between safe and unsafe. What the result says is |
| 2. Is naming it on a pricing page advertising under art. 12.º? | That the article reaches only a lawyer's act: established by the texts. That a pricing page is "divulgação": our own reading. The two together: open | The offence is about advertising "atos próprios" (H4.q6). If the thing is not such an act, the article has nothing to hold on to (BS13). If it is one, a page that names it, describes it and puts a price on it is "promoção, divulgação ou publicidade" in the plain sense of the words. So question 2 has the answer of question 1, with one difference: the page is judged by its own words (BS13) |

**What the product does until it is settled.** The far side is a crime (H4.q5), so the cautious default of ADR-0069
holds: "Before you sell" is neither sold nor named on Pricing, and the page names the document alone. This read does not
lift the default. It says what is left for the owner to weigh, and on which conditions the risk is smallest.

**If the owner takes the risk, these conditions keep the thing on the side of a computation.** They follow from the
passages; none of them is a promise that a court would agree.

1. The result is units and days and stops there. It never says "exempt", "tax-free", "taxable" or "you owe", and no
   colour, order or icon says it either. To tell a person their rights and duties in a concrete case is what the bar and
   the public prosecutor's council call consultation (BS8, BS9).
2. The rule stands beside the result as a published rule with its source, its limits and the day it was read, in the
   same words for everyone. General words on a rule are information (BS9).
3. It leaves no doubt about the law to be solved for the person. Where the rule is unsettled, the product says so in
   general words and does not choose for that person's case.
4. Nobody answers a question about one person's result: no reply, no chat, no assistant (`docs/LEGAL.md` §2, line 4).
5. Its name and its page never say "advice", "consultation", "legal", "tax advice" or "find out whether you pay". The
   words on the page are what the authority and the bar read (BS13), and a name can itself cause the confusion (BS9).
6. The five conditions above hold as well if it is given away, because being free does not settle the question (BS9,
   BS11).

## The evidence

All passages were read on 29 December 2026 by one agent and checked word for word, by a script, against a saved copy of
each source. "[…]" marks an omission. Translations are this file's own. "Binds" says whether the text is law in Portugal.

### The law

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS1 | "O interessado é informado que, em caso de litígio emergente da situação objeto da consulta jurídica, o patrocínio forense apenas pode ser exercido por advogado ou solicitador." (The person is told that, if a dispute arises from the situation the consultation is about, only a lawyer or a solicitador can represent them in court. So the law pictures a consultation as being about a person's situation.) | [Lei n.º 10/2024, of 19 January 2024, art. 7.º, n.º 8](https://files.diariodarepublica.pt/1s/2024/01/01400/0011200117.pdf), the official journal | Yes |
| BS2 | "Além do lesado, são titulares do direito de queixa a Ordem dos Advogados e a Ordem dos Solicitadores e dos Agentes de Execução." "O processamento das contraordenações e a aplicação das coimas referidas no artigo anterior compete à Direção-Geral do Consumidor, mediante denúncia fundamentada do Conselho Regional da Ordem dos Advogados ou do Conselho Regional da Ordem dos Solicitadores e Agentes de Execução territorialmente competentes." (Beside the person harmed, the two professional orders may file the complaint that the crime needs. The consumer authority handles the fines, on a reasoned report by a regional council of either order.) | The same, art. 11.º, n.º 4, and art. 13.º | Yes |
| BS3 | "Considera-se consulta jurídica a actividade de aconselhamento jurídico que consiste na interpretação e aplicação de normas jurídicas mediante solicitação de terceiro." "Consideram-se actos próprios dos advogados e dos solicitadores os actos que, nos termos dos números anteriores, forem exercidos no interesse de terceiros e no âmbito de actividade profissional, sem prejuízo das competências próprias atribuídas às demais profissões ou actividades cujo acesso ou exercício é regulado por lei." (The definition of 2004 is that of 2024, so what was said under the old law still helps to read the new one. The end of the second sentence, which kept the powers the law gives to other regulated professions, is not in the new art. 4.º, n.º 5.) | [Lei n.º 49/2004, of 24 August 2004, art. 3.º and art. 1.º, n.º 7](https://files.dre.pt/1s/2004/08/199a00/56565657.pdf), the official journal | No longer: replaced by Lei n.º 10/2024, art. 16.º |

### The courts

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS4 | "Cremos, de qualquer modo, atidos a uma concepção e prática tradicionalmente aceites pela comunidade jurídica, que a actividade de consulta jurídica se encontra ligada a situações de aconselhamento no domínio da interpretação e aplicação da lei, bem como da sua subsunção concreta a factos expostos, enquanto que a procuradoria, […] constitui uma actividade de acompanhamento de processos, requerimentos e expedientes diversos, de carácter jurídico, junto de entidades públicas, […]" (Legal consultation is tied to situations of advising in the field of interpreting and applying the law, and of bringing stated facts under it; "procuradoria" is following files and requests before public bodies.) | [Supremo Tribunal de Justiça, 30 January 2003, case 02B4367](https://juris.stj.pt/ecli/ECLI:PT:STJ:2003:02B4367.DF), the court's own database | The parties only. Decided under the lawyers' statute of 1984, before any law defined the term |
| BS5 | "Parece, assim, havermos que concluir que a actuação da autora, por intermédio do seu sócio gerente C, economista, no cumprimento da obrigação que assumira perante o réu, ora recorrente, não pode ser tida como exclusivamente praticável por advogado, mostrando-se, por isso (tendo também em conta o preceituado no art. 405º do C.Civil - princípio da liberdade contratual) perfeitamente válido o objecto do contrato celebrado." (What the company did, through an economist, cannot be held to be for lawyers only, so the contract is valid. The work was a person's income tax return with a paid report and opinion on it.) But also: "[…] actividade no entanto que, se de natureza jurídica e exercida por quem não seja advogado (ou solicitador) é proibida por lei." (work which, if legal in nature and done by somebody who is not a lawyer or solicitador, is forbidden by law) | The same ruling | The same |
| BS6 | "Por último, não colhe a observação da recorrente de que a responsabilidade que se está a pretender assacar ao 1º réu é uma responsabilidade que se enquadra, não na actividade dos TOC, mas na dos advogados e solicitadores habilitados à prática de actos jurídicos e à consulta jurídica - fiscal, reservada a estes profissionais nos termos da Lei n° 49/2004, de 24 de Agosto. Desde logo porque, como já expusemos, a actividade de consultadoria fiscal do TOC em relação ao seu cliente se insere na sua competência funcional, […]" (The court rejects the argument that tax advice by an accountant to a client is legal consultation kept for lawyers, first of all because it falls within an accountant's own competence.) | [Supremo Tribunal de Justiça, 21 June 2011, case 1065/06.7TBESP.P1.S1](https://juris.stj.pt/ecli/ECLI:PT:STJ:2011:1065.06.7TBESP.P1.S1.6B), the court's own database | The parties only. Decided under the law of 2004, and it rests on a competence this product does not have |
| BS7 | "Assim, ainda que não seja obrigatória a constituição de advogado, designadamente para a prática de ato isolado, existirá procuradoria ilícita no caso da prática reiterada de atos daquela natureza ou da sua prática com caráter remunerado, profissional." (Even where no lawyer is needed, for a single act for example, there is unlawful practice when acts of that nature are done repeatedly, or done for pay, as a profession.) | [Tribunal da Relação de Coimbra, 19 February 2020, case 78/18.0T9MGL.C1](https://jurisprudencia.csm.org.pt/ecli/ECLI:PT:TRC:2020:78.18.0T9MGL.C1/), the judicial council's database | The parties only. About acting for others in nationality files, not about consultation; under the law of 2004 |

### The public prosecutor's council and the bar

None of these binds a court. The bar is one of the two orders that can file the complaint and ask for the fine (BS2), so
its reading shows where a complaint would come from.

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS8 | "Com efeito, enquanto esta última visa dar a conhecer o quadro geral do ordenamento normativo em vigor e, bem assim, dos direitos e deveres dos cidadãos, por forma a permitir-lhes que assumam, tanto quanto possível, um comportamento adequado e responsável, a consulta jurídica destina-se a proporcionar ao cidadão o conhecimento dos seus direitos e deveres face a um caso concreto." (Legal information makes the general rules known; legal consultation gives a citizen knowledge of their rights and duties in a concrete case.) | [Conselho Consultivo da Procuradoria-Geral da República, opinion 85/1992, 20 April 1993, point a) of its summary of legal aid law](https://www.ministeriopublico.pt/pareceres-pgr/8593) | No. Written about legal aid, before any law defined the term |
| BS9 | "Isto porque, a consulta jurídica, consiste na actividade de aconselhamento jurídico relativa a um caso concreto e interpretando e aplicando as normas jurídicas a esse mesmo caso concreto." "No caso da “informação jurídica” a resposta é sempre desligada da questão colocada tratando-se apenas, de forma geral, o instituto jurídico em causa e, caso assim seja, transmitindo meras orientações." "A segunda – a informação jurídica – não está já reservada a essas profissões." "Contudo, a fim de evitar confusão com o regime da consulta jurídica, sugere-se que a área da página da Internet em causa não tenha a denominação de “Consultório Jurídico”." (Consultation applies the rules to a concrete case. Information is always detached from the question asked and is not reserved. A company's web page may give it, free of charge in the case put, if it does not judge the concrete case; and the page should not be called a legal practice.) | [Ordem dos Advogados, Lisbon council, consultation 78/2005](https://www.oa.pt/cd/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=46450&idc=31890&idsc=42945&ida=44439), asked for in December 2005, under the law of 2004 | No |
| BS10 | "A distinção entre os dois conceitos não é pacífica, mas resulta necessariamente das características de abstração e generalidade da informação jurídica e do carácter concreto e individual da consulta jurídica." "Os serviços designados “apoio jurídico”, “encaminhamento jurídico” e “informação jurídica (prestada em contexto individual e a solicitação de terceiro)” integram-se no conceito de “consulta jurídica” e constituem ato próprio de advogados e solicitadores." (The line is disputed. Information is abstract and general, consultation concrete and individual. Legal information given in an individual context at another's request is consultation.) | [Ordem dos Advogados, a paper on the Porto council's page, 31 May 2021](https://www.oa.pt/cd/Conteudos/Artigos/detalhe_artigo.aspx?sidc=31690&idsc=161534), under the law of 2004 | No. A paper that argues for the profession, not an opinion on a case |
| BS11 | "Relativamente à questão de pagamento dos serviços, há que salientar que para a prática de crime de procuradoria ilícita não é condição sine qua non o pagamento pelos serviços, bastará que seja uma prática regular e continuada, no interesse de terceiros e no âmbito de actividade profissional." (Payment is not a condition of the crime. A regular and continued practice is enough, in the interest of others and as a professional activity.) | [Ordem dos Advogados, Coimbra council, opinion 23/PP/2018-C, 10 January 2019](https://www.oa.pt/ci/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=67376&idc=31890&idsc=116053&ida=157000), under the law of 2004 | No |
| BS12 | "A referência ao preço do serviço de consulta jurídica on-line, pelo qual é prestada resposta a questões jurídicas, com indicação do direito aplicável e das orientações jurisprudenciais, sem análise de documentação ou intervenção de advogado, constituí um elemento objectivo de informação de divulgação permitida." (Stating the price of an online consultation service is a piece of information a law firm may make public.) The service answered points of law "sem que envolva a resposta opinião de mérito quanto a caso concreto" (without an opinion on a concrete case), and the paper still calls it a consultation. | [Ordem dos Advogados, Conselho Superior, opinion 148/2008-CS/R, 5 October 2008](https://portal.oa.pt/publicacoes/revista-da-ordem-dos-advogados/ano-2009/ano-69-vol-iii/jurisprudencia-dos-conselhos/parecer-n%C2%BA-1482008-csr-prestacao-de-consulta-juridica-on-line/), about law firms; the page shows the rapporteur's proposal and not the vote | No |
| BS13 | "Importa ainda neste momento salientar que divulgar, promover e publicitar, designadamente, nas redes sociais, atos próprios de advogado, sem estar o seu agente autorizado a praticar tais atos, poderá consubstanciar a prática da contraordenação prevista e punida pelo artigo 12.º da Lei n.º 10/2024, de 19 de janeiro, […]" "Sendo certo que os serviços e consultoria anunciados respeitam à área médica, tais como as perícias e as peritagens, não se constatando a referência à possibilidade de prestação de qualquer serviço que contenda com os actos próprios dos advogados, exclusivos ou não, nomeadamente no que respeita à interpretação e aplicação de normas jurídicas ou ao exercício do mandato forense." "Não se estando perante actos próprios, exclusivos ou não, dos advogados fica prejudicada a questão relativa à publicidade dos mesmos." (Making a lawyer's acts known without being allowed to do them may be the offence of art. 12.º. The services announced here are medical, with no mention of interpreting and applying legal rules. Where there is no such act, the question of advertising it falls away.) | [Ordem dos Advogados, Coimbra council, opinion 8/PP/2025-C](https://www.oa.pt/cd/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=46432&idc=31890&idsc=116053&ida=168613), asked for by the consumer authority about a company's website, under the law of 2024 | No |

### Germany: persuasive only, never a conclusion for Portugal

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS14 | "Er hat es jedoch als unerheblich angesehen, mit welchen technischen Mitteln eine Rechtsdienstleistung erbracht wird […]" "Eine solche abstrakte Angelegenheit wird nicht dadurch zu einer konkreten Angelegenheit, dass der Nutzer des Rechtsdokumentengenerators durch die Beantwortung der vorgegebenen Fragen Angaben zu einem realen Sachverhalt macht." (The lawmaker held it irrelevant by which technical means a legal service is given. But an abstract matter does not become a concrete one because the user of a document generator types facts from real life.) | [Bundesgerichtshof, 9 September 2021, I ZR 113/20, full text at JurPC](https://www.jurpc.de/dokument/20210131), a private copy | No |
| BS15 | "Dabei wird sie nicht in einer konkreten Angelegenheit des Nutzers tätig." "Der Nutzer erwartet daher auch keine rechtliche Prüfung seines konkreten Falls." (The provider does not act in a concrete matter of the user, and the user expects no legal examination of their case.) The German law it applies: "Rechtsdienstleistung ist jede Tätigkeit in konkreten fremden Angelegenheiten, sobald sie eine rechtliche Prüfung des Einzelfalls erfordert." (A legal service is any activity in another's concrete affairs that needs a legal examination of the individual case.) | [The same court's press release 171/2021](https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2021/2021171.html), official | No. The Portuguese definition has no such last condition |

### What others do, which measures the risk and defends nothing

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS16 | "The report matches every sale to the coins it came from, oldest first, carries cost through swaps and transfers (and, by default, acquisition dates through swaps: see below), splits the 365-day lots from the taxable ones, and lays out the lines for Anexo G, G1 and J." "It is information for filing, and a contabilista signs off on your return." "Tax information is general guidance; verify with a contabilista before filing." Sold once, for EUR 15 until 28 February and EUR 39 after. | [TAXCLARA, a Portuguese company's crypto report](https://taxclara.pt/pro/crypto-report) | No. It is about sales already made |
| BS17 | "Em 2025, recebemos 19 queixas relacionadas com procuradoria ilícita e, em 2026, até à data, já rececionámos 33. Posto isto, entre 2025 e 2026, a OSAE já apresentou 12 queixas-crime e fez 5 participações à Direção-Geral do Consumidor." (The solicitadores' order received 19 complaints in 2025 and 33 so far in 2026; over the two years it filed 12 criminal complaints and made 5 reports to the consumer authority.) | [Ordem dos Advogados, page on a joint campaign, 2 November 2026](https://portal.oa.pt/publicacoes/tem-de-estar-em-ordem/) | No |

## The reading

Everything here is this file's own reading of the passages above.

### Question 1: the definition, piece by piece

| Piece of the definition (H4.q1, H4.q2) | "Before you sell" | Weighs |
|---|---|---|
| "mediante solicitação de terceiro", at another's request | The person asks, by typing an amount | For consultation |
| "aplicação de normas jurídicas", applying legal rules | The order of purchases and the 365 days come from a tax rule, and the rule is applied to the person's own purchases. BS4 speaks of bringing stated facts under the law | For consultation |
| "interpretação", interpreting | It is done once, before publication, for everyone, and nothing is interpreted for one person. The definition says "interpretação e aplicação", with "e" (and) | Against, weakly: whoever publishes a reading of a rule has interpreted it |
| "aconselhamento jurídico", legal advising | No conclusion on a right, a duty or a tax, and nothing said on what to do. But BS8 asks for no recommendation: knowledge of one's rights and duties in a concrete case is enough | Against, as long as the result stops at units and days. For, as soon as it says what follows in tax |
| "no interesse de terceiros", in the interest of others | It is made for the buyer | For consultation |
| "no âmbito de atividade profissional", as a professional activity | A product sold to many people at a price (BS7) | For consultation |

So one word carries the weight, "aconselhamento", and no text that was read says what it means for a tool.

**What speaks for a computation.** The rule is the same for everyone and is published. The result is a count of units
and days. The Supreme Court held a paid tax opinion by a company that was no law firm to be valid (BS5) and refused to
see an accountant's tax advice as a lawyer's reserved act (BS6). Both went further than this product goes. The law of
2024 calls consultation "not expressly reserved" (H4.q3), and tax consultancy is not reserved to accountants (H4.q10).
Germany's highest civil court looked at software that fills in one published pattern from typed answers and found no
concrete matter in it (BS14, BS15).

**What speaks for consultation.** The bar draws the line at the concrete and individual case (BS9, BS10), and this
product answers on one person's own purchases, not in general. Its own 2021 paper counts legal information in an
individual context as consultation (BS10). The two Supreme Court rulings are weaker than they look. BS5 is older than the
definition and says itself that work of a legal nature by others is forbidden. BS6 rests on the accountant's own
competence, which this product does not have, and the sentence in the old law that kept other professions' powers is
gone (BS3). "Not expressly reserved" (H4.q3) does not take the crime away: art. 11.º, n.º 2, reaches consultation by
name (H4.q5). That a machine does it is no answer either: the German court counted software as the provider's own
activity (BS14). And the German definition asks for "a legal examination of the individual case", which the Portuguese
one does not say.

**What the price changes.** Not the definition, which is silent on it. It supplies the professional activity, and it
makes a complaint more likely, since something is being sold in a field the two orders watch (BS17). To give the
feature away inside a product that sells something else would probably not take it out of a professional activity, and
one opinion says that payment is not needed (BS11). BS9 allows a free page only because the answer there stays general.
It follows that a condition on what the result says is worth more than a decision to give it away.

### Question 2: the pricing page

The article needs two things: a lawyer's act, "exclusivos ou não" (exclusive or not), and its "promoção, divulgação ou
publicidade" (promotion, making known or advertising). The three nouns are wide, and "divulgação" asks for no sale. The
bar writes of the price of an online consultation as a thing made known (BS12). So on this reading a pricing page is
reached if the thing is a consultation, and a line such as "coming in May" is reached as well.

The one opinion found under the law of 2024 (BS13) shows how a case runs. The consumer authority sent the bar pictures
of a company's website and asked whether it advertised lawyers' acts. The bar read the site's words and the company's
purpose and looked for a mention of "interpreting and applying legal rules". It found none, and the question of
advertising fell away. That helps this product only while its page mentions none either. The page could fail that test
by its words alone, with a harmless tool behind it.

The fine is EUR 500 to EUR 2,500 for a person (H4.q6). It is the smaller of the two risks: the same page is also the
evidence that the act is offered as a profession.

## Not established

| Not established | What the product does until then | What would settle it |
|---|---|---|
| Whether a paid computation by one published rule on one person's record is "aconselhamento jurídico". For: BS5, BS6, BS14. Against: BS4, BS8, BS9, BS10 | It is neither sold nor named on Pricing. The page names the document alone | A ruling under Lei n.º 10/2024; an opinion of the bar on such a tool; a written answer of the consumer authority; or an act that says where software stands |
| Whether naming it on Pricing is an offence of its own. It follows from the row above | The same | The same |
| Whether the free dates and ages in the record stand safer than the paid test. They rest on the same reading, that a date by one rule for everyone is not consultation, and not on being free | They stay as they are, under `docs/LEGAL.md` §2, line 4: a fact with its rule, never a verdict | The same |
| How often the two orders act against software, and whether they ever did in tax. BS17 gives totals only, and no case about a tax tool was found | Nothing rests on it | The orders' own list of cases |

## What was not found or not read

- **No Portuguese ruling or opinion on software** that computes on one person's data, in the Supreme Court's own database,
  the judicial council's database or the bar's pages, as far as a web search reaches them. This is "not found" and not
  "there is none".
- **dgsi.pt**, the main database of the courts, refuses automated reads. The rulings above came from the databases of the
  Supreme Court and the judicial council. The Supreme Court's ruling of 9 October 2008, case 08B2809, which BS6 cites
  for the same point, could not be fetched and is not used.
- **Opinions of the bar that could not be read**, because their pages no longer answer: 23/PP/2008-G, 21/PP/2009-G,
  13/PP/2019-G, E-57/04 and E-03/07. A search result says that one of them counts "mere information of a legal
  character" as consultation. That is a lead and carries nothing here.
- **Later changes to Lei n.º 10/2024.** The Lisbon prosecutor's office, whose
  [copy of the law](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3758&tabela=leis&ficha=1&pagina=1) is not
  official, says that the law has not been changed. A web search found none either. The official journal was not
  searched act by act.
- **The preparatory papers.** Only a copy of the government's bill, Proposta de Lei n.º 96/XV/1.ª, was read, on the page
  of another professional order. It explains neither "consulta jurídica" nor "atividade profissional". The debates and
  the committee's papers on parlamento.pt were not read.
- **Who may ask the bar for an opinion** was not looked into. BS13 shows that the consumer authority may.

**Two traps for a later reader.** In the ruling of BS4 and BS5, the sentences that call the contract void as legal
consultation are the losing side's arguments, set out in the ruling; search results give them as the court's words. And
a [ruling of the Lisbon court of appeal of 19 October 2010](https://jurisprudencia.csm.org.pt/ecli/ECLI:PT:TRL:2010:3390.06.8TVLSB.L1/),
case 3390/06.8TVLSB.L1-7, speaks for neither side. Its sentence that tax advice is within an accountant's competence
sums up the judgment under appeal, the opposite sentence is the insurer's, and the court decided on the lack of proven
damage without reaching the question.

## Not covered

Whether "Before you sell" is tax advice under any other country's law; it is planned for Portugal only. The paid terms,
the withdrawal right, the merchant of record's own rules, and whether the tax rule itself is right (`docs/LEGAL.md` and
its records hold that). The road by which a law graduate may give consultation (H4.q4) was not looked into: it would
make the thing a consultation on purpose, which the product does not want to be.

## What would change the answer

- A Portuguese ruling, or an opinion under the law of 2024, on a calculator, a simulator or tax software.
- A change of the product: a result that names a tax effect, an amount of tax or a better day moves it towards
  consultation at once, at any price. A result that is a plain list of purchases by age, with the rule only linked,
  moves it away.
- A change of Lei n.º 10/2024 that says what "aconselhamento" is, or that takes software in or out.

## What this corrects in earlier reads

- `docs/research/legal-rework-2026-12.md` puts the strain on "a paid computation". The strain is on the one person's
  record and on what the result says. The price adds the professional activity and a reason to complain, and the
  definition does not ask for it.
- The same file grounds "a date by one published rule is not reached" in the words "aconselhamento" and "mediante
  solicitação de terceiro". The second does not carry it: a person who types an amount asks. The first has to carry it
  alone.

## The second read

ADR-0062 asks that a second agent fetches each source again. This table is filled by that agent.

| Ids | Claim | First read | Second read | Result |
|---|---|---|---|---|
