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
| 1. Is it legal consultation once it is sold? | Open | No Portuguese law, ruling or opinion that was read speaks of software that computes on one person's data. A result that stays with units and days is nearer to a computation: it says a fact about the record, and no right or duty. But two parts of the definition can be argued against it: the person asks, and a legal rule is applied. A court, the public prosecutor's council and the bar add a third: it is applied to that person's own facts (BS4, BS8, BS9). The bar draws its line between information and consultation there (BS9, BS18), and its own paper calls the line disputed (BS10) |
| 1, second half. What does the price change? | The definition: established by the texts. The rest: our own reading | The definition has no word on price (H4.q1), so a price does not turn a computation into consultation. What a price supplies is the other condition, "atividade profissional" (H4.q2): a court took paid work as professional work (BS7). And the lack of a price does not take that condition away (BS11); a company's free page is held to general answers all the same (BS9). So the line between free and paid is not the line between safe and unsafe. What the result says is |
| 2. Is naming it on a pricing page advertising under art. 12.º? | That the article reaches only a lawyer's act: established by the texts. That a page offering the thing at a price is "publicidade": by the legal definition (BS22). That a page naming it without an offer is "divulgação": our own reading. Whether the thing is such an act: open | The offence is about advertising "atos próprios" (H4.q6). If neither the thing nor the page's words are such an act, the article has nothing to hold on to (BS13). If one of them is, a page that names it, describes it and puts a price on it is reached: the law defines advertising as any communication, in the course of a business, that aims to promote goods or services for sale (BS22). So question 2 has the answer of question 1, with one difference: the page is judged by its own words as well (BS13) |

**What the product does until it is settled.** The far side is a crime (H4.q5), so the cautious default of ADR-0069
holds: "Before you sell" is neither sold nor named on Pricing, and the page names the document alone. This read does not
lift the default. It says what is left for the owner to weigh, and on which conditions the risk is smallest.

**If the owner takes the risk, these conditions bring the thing nearer to a computation and lower the risk.** Conditions
1, 2, 5 and 6 rest on passages; 3 and 4 are prudence. None is a promise that a court would agree: on the bar's reading
the person's own purchases keep the thing exposed whatever the words say (BS9).

1. The result is units and days and stops there. It never says "exempt", "tax-free", "taxable" or "you owe", and no
   colour, order or icon says it either. To tell a person their rights and duties in a concrete case is what the public
   prosecutor's council calls consultation (BS8). For the bar, applying the rules to the concrete case is enough (BS9).
2. The rule stands beside the result as a published rule with its source, its limits and the day it was read, in the
   same words for everyone. General words on a rule are information when they are detached from the question asked
   (BS9), which a result is not.
3. It leaves no doubt about the law to be solved for the person. Where the rule is unsettled, the product says so in
   general words and does not choose for that person's case.
4. Nobody answers a question about one person's result: no reply, no chat, no assistant (`docs/LEGAL.md` §2, line 4).
5. Its name and its page never say "advice", "consultation", "legal", "tax advice" or "find out whether you pay". The
   words on the page are what the authority and the bar read (BS13), and a name can itself cause the confusion (BS9).
6. The five conditions above hold as well if it is given away, because being free does not settle the question (BS9,
   BS11).

## The evidence

All passages were read on 29 December 2026. BS1 to BS17 were read by one agent, fetched again by a second, and corrected
after that. BS18 to BS28 were named by the second and fetched again by the agent that made the corrections. BS29 was
added later that day: another agent had read it from a summary of the page, and the one that wrote it here fetched the
page and read it word for word. A script checked every quote word for word against a saved copy of its source; only
white space, hyphens at a line's end and page heads were ignored. "[…]" marks an omission. Translations are this file's
own. "Binds" says whether the text is law in Portugal.

### The law

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS1 | "O interessado é informado que, em caso de litígio emergente da situação objeto da consulta jurídica, o patrocínio forense apenas pode ser exercido por advogado ou solicitador." (The person is told that, if a dispute arises from the situation the consultation is about, only a lawyer or a solicitador can represent them in court.) | [Lei n.º 10/2024, of 19 January 2024, art. 7.º, n.º 8](https://files.diariodarepublica.pt/1s/2024/01/01400/0011200117.pdf), the official journal | Yes |
| BS2 | "Além do lesado, são titulares do direito de queixa a Ordem dos Advogados e a Ordem dos Solicitadores e dos Agentes de Execução." "O processamento das contraordenações e a aplicação das coimas referidas no artigo anterior compete à Direção-Geral do Consumidor, mediante denúncia fundamentada do Conselho Regional da Ordem dos Advogados ou do Conselho Regional da Ordem dos Solicitadores e Agentes de Execução territorialmente competentes." (Beside the person harmed, the two professional orders may file the complaint that the crime needs. The consumer authority handles the fines, on a reasoned report by a regional council of either order.) | The same, art. 11.º, n.º 4, and art. 13.º | Yes |
| BS3 | "Considera-se consulta jurídica a actividade de aconselhamento jurídico que consiste na interpretação e aplicação de normas jurídicas mediante solicitação de terceiro." "Consideram-se actos próprios dos advogados e dos solicitadores os actos que, nos termos dos números anteriores, forem exercidos no interesse de terceiros e no âmbito de actividade profissional, sem prejuízo das competências próprias atribuídas às demais profissões ou actividades cujo acesso ou exercício é regulado por lei." (The definition of 2004 is that of 2024, so what was said under the old law still helps to read the new one. The end of the second sentence, which kept the powers the law gives to other regulated professions, is not in the new art. 4.º, n.º 5.) | [Lei n.º 49/2004, of 24 August 2004, art. 3.º and art. 1.º, n.º 7](https://files.dre.pt/1s/2004/08/199a00/56565657.pdf), the official journal | No longer: replaced by Lei n.º 10/2024, art. 16.º |
| BS20 | "A consulta jurídica consiste no esclarecimento técnico sobre o direito aplicável a questões ou casos concretos nos quais avultem interesses pessoais legítimos ou direitos próprios lesados ou ameaçados de lesão." (Legal consultation is the technical clarifying of the law that applies to concrete questions or cases in which legitimate personal interests, or a person's own rights that are harmed or threatened, are at stake.) | [Lei n.º 34/2004, art. 14.º, n.º 1, as worded by Lei n.º 47/2007](https://files.dre.pt/1s/2007/08/16500/0579305810.pdf), the official journal | Yes, for legal aid. It defines the word for that law and not for Lei n.º 10/2024 |
| BS21 | "Os serviços profissionais que envolvam a prática de atos próprios de cada profissão e se destinem a terceiros, ainda que prestados em regime de subordinação jurídica, são exclusivamente assegurados por profissionais legalmente habilitados para praticar aqueles atos." "As associações públicas profissionais não podem, por qualquer meio, estabelecer atividades reservadas nem proceder à definição de atos próprios da profissão, para além dos que constem dos respetivos estatutos." (Services that involve a profession's own acts are given only by professionals the law allows to do them. A professional order may not, by any means, set up reserved activities or define its own acts beyond those in its statutes.) | [Lei n.º 2/2013, art. 30.º, n.º 2](https://pgdlisboa.pt/leis/lei_print_articulado.php?nid=1873&tabela=leis), the Lisbon prosecutor's office's copy, and [n.º 4 as worded by Lei n.º 12/2023](https://files.diariodarepublica.pt/1s/2023/03/06200/0000200013.pdf), the official journal | Yes |
| BS22 | "Considera-se publicidade, para efeitos do presente diploma, qualquer forma de comunicação feita por entidades de natureza pública ou privada, no âmbito de uma actividade comercial, industrial, artesanal ou liberal, com o objectivo directo ou indirecto de:" "a) Promover, com vista à sua comercialização ou alienação, quaisquer bens ou serviços" (Advertising is any form of communication, made in the course of a trade, industry, craft or profession, that aims directly or indirectly to promote any goods or services for sale.) | [Código da Publicidade, Decreto-Lei n.º 330/90, art. 3.º, n.º 1](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=390&tabela=leis), the Lisbon prosecutor's office's copy | Yes. It defines the word for that decree; the opinion of BS13 uses it for art. 12.º |
| BS23 | "Não é permitido o recurso à analogia para qualificar um facto como crime, […]" "Só é punível o facto praticado com dolo ou, nos casos especialmente previstos na lei, com negligência." "Quando a realização de um facto que preenche um tipo de crime for representada como consequência possível da conduta, há dolo se o agente actuar conformando-se com aquela realização." (An act may not be made a crime by analogy. Only intent is punished, unless the law names negligence. Whoever sees that the conduct may be the crime, and goes on accepting that, acts with intent.) | [Código Penal, arts. 1.º, n.º 3, 13.º and 14.º, n.º 3](https://pgdlisboa.pt/leis/lei_print_articulado.php?nid=109&tabela=leis), the Lisbon prosecutor's office's copy | Yes |
| BS28 | "É punido com pena de prisão até 1 ano ou com pena de multa até 120 dias, quem, em violação do disposto no artigo 4.º:" "Na mesma pena incorre quem praticar qualquer ato previsto no n.º 4 do artigo 4.º sem estar habilitado para o efeito." "Os atos praticados em violação dos artigos 4.º e 7.º a 9.º presumem-se culposos, para efeitos de responsabilidade civil" (The first and the last are parts of sentences. The crime reaches any act listed in art. 4.º, n.º 4, by somebody not allowed to do it: up to one year in prison, or a fine of up to 120 days. In a civil claim for damages, fault is presumed.) The fines for advertising are EUR 500 to 2,500 for a person and EUR 1,250 to 5,000 for a company; for repeat offenders EUR 5,000 to 12,500 and EUR 10,000 to 25,000. | [Lei n.º 10/2024, art. 11.º, n.os 1 and 2, art. 15.º, n.º 1, and art. 12.º, n.os 2 and 3](https://files.diariodarepublica.pt/1s/2024/01/01400/0011200117.pdf), the official journal | Yes |
| BS29 | "Cada dia de multa corresponde a uma quantia entre (euro) 5 e (euro) 500, que o tribunal fixa em função da situação económica e financeira do condenado e dos seus encargos pessoais." (Each day of fine is an amount between EUR 5 and EUR 500, which the court sets by the convicted person's economic and financial situation and personal expenses.) | [Código Penal, art. 47.º, n.º 2](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=109&tabela=leis), the Lisbon prosecutor's office's copy, which writes "(euro)" for the sign | Yes |

### The courts

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS4 | "Cremos, de qualquer modo, atidos a uma concepção e prática tradicionalmente aceites pela comunidade jurídica, que a actividade de consulta jurídica se encontra ligada a situações de aconselhamento no domínio da interpretação e aplicação da lei, bem como da sua subsunção concreta a factos expostos, enquanto que a procuradoria, […] constitui uma actividade de acompanhamento de processos, requerimentos e expedientes diversos, de carácter jurídico, junto de entidades públicas, […]" (Legal consultation is tied to situations of advising in the field of interpreting and applying the law, and of applying it concretely to the facts a person sets out; "procuradoria" is following files and requests before public bodies.) The court also quotes an earlier ruling of its own, under the statute before that of 1984, by which the ban covered "consultas, pareceres, minutas, respostas ... sobre questões de natureza civil, criminal, fiscal, administrativa" (consultations, opinions, drafts, answers on civil, criminal, tax or administrative questions), "Sendo, consequentemente, nulo, qualquer contrato de prestação de tais serviços por quem não estivesse legalmente habilitado." (and any contract for such services by somebody not allowed to give them was void). It says that this line "há-de manter-se no domínio de aplicação do actual Estatuto da Ordem dos Advogados" (is to be kept under the statute of 1984). | [Supremo Tribunal de Justiça, 30 January 2003, case 02B4367](https://juris.stj.pt/ecli/ECLI:PT:STJ:2003:02B4367.DF), the court's own database | The parties only. Decided under the lawyers' statute of 1984, before any law defined the term |
| BS5 | "Parece, assim, havermos que concluir que a actuação da autora, por intermédio do seu sócio gerente C, economista, no cumprimento da obrigação que assumira perante o réu, ora recorrente, não pode ser tida como exclusivamente praticável por advogado, mostrando-se, por isso (tendo também em conta o preceituado no art. 405º do C.Civil - princípio da liberdade contratual) perfeitamente válido o objecto do contrato celebrado." (What the company did, through an economist, cannot be held to be for lawyers only, so the contract is valid. The work was a person's income tax return with a paid report and opinion on it.) Its reason is about tax work: it "deixou se ser (se é que o era) privativo dos advogados, começando a ser objecto da actividade profissional de economistas, contabilistas, gestores, assessores fiscais ou revisores oficiais de contas" (it stopped being kept for lawyers, if it ever was, and became the work of economists, accountants, managers, tax advisers and auditors). But also: "Dado o exposto, parece indubitável a conclusão de que, in casu, a actividade da autora se não situa no âmbito da procuradoria, antes no da consulta, elaboração de pareceres e preenchimento de documentos, actividade no entanto que, se de natureza jurídica e exercida por quem não seja advogado (ou solicitador) é proibida por lei." (The company's work was consultation, opinions and filling in documents, which, if legal in nature and done by somebody who is not a lawyer or solicitador, is forbidden by law.) The test it used: the work would be forbidden "se as consultas e actividade complementar a que se dedica tivessem natureza prevalentemente jurídica, por isso exclusivamente reservada a advogados (ou solicitadores)." (if it were mainly legal in nature) | The same ruling | The same. And it is a second ground: the client's argument had already failed as an abuse of right |
| BS6 | "Por último, não colhe a observação da recorrente de que a responsabilidade que se está a pretender assacar ao 1º réu é uma responsabilidade que se enquadra, não na actividade dos TOC, mas na dos advogados e solicitadores habilitados à prática de actos jurídicos e à consulta jurídica - fiscal, reservada a estes profissionais nos termos da Lei n° 49/2004, de 24 de Agosto. Desde logo porque, como já expusemos, a actividade de consultadoria fiscal do TOC em relação ao seu cliente se insere na sua competência funcional, daí que “a ser verdadeira, provaria demais, impedindo os técnicos oficiais de contas de exercerem as suas funções”" (The court rejects the argument that tax advice by an accountant to a client is legal consultation kept for lawyers, first of all because it falls within an accountant's own competence: the argument would prove too much and keep accountants from their work.) | [Supremo Tribunal de Justiça, 21 June 2011, case 1065/06.7TBESP.P1.S1](https://juris.stj.pt/ecli/ECLI:PT:STJ:2011:1065.06.7TBESP.P1.S1.6B), the court's own database | The parties only. Decided under the law of 2004, and it rests on a competence this product does not have |
| BS7 | "Assim, ainda que não seja obrigatória a constituição de advogado, designadamente para a prática de ato isolado, existirá procuradoria ilícita no caso da prática reiterada de atos daquela natureza ou da sua prática com caráter remunerado, profissional." (Even where no lawyer is needed, for a single act for example, there is unlawful practice when acts of that nature are done repeatedly, or done for pay, as a profession.) | [Tribunal da Relação de Coimbra, 19 February 2020, case 78/18.0T9MGL.C1](https://jurisprudencia.csm.org.pt/ecli/ECLI:PT:TRC:2020:78.18.0T9MGL.C1/), the judicial council's database | The parties only, and it only sends the accused to trial. About acting for others in nationality files, not about consultation: of acts that need no lawyer it says "o agente pratica atos de representação de terceiros, fazendo dessa prática um exercício de natureza profissional". Under the law of 2004 |
| BS24 | "actividade que correspondia à que constava publicamente do site da própria 2ª Autora" (Part of a sentence. An estate agency's contracts and legal help were treated as unlawful practice although a lawyer did the work, and the court notes that this was the activity its own website announced.) The ruling cites an administrative judgment of 2007 by which drawing up contracts is a lawyer's act "mesmo que tal passe apenas pelo preenchimento dos espaços em branco de contratos já minutados e adquiridos numa papelaria" (even if it is no more than filling in the blanks of ready-made contracts bought at a stationer's). | [Tribunal da Relação de Lisboa, 8 April 2025, case 18190/21.7T8LSB.L1-7](https://jurisprudencia.csm.org.pt/ecli/ECLI:PT:TRL:2025:18190.21.7T8LSB.L1/), the judicial council's database | The parties only. A claim for damages; under the law of 2004, and about contracts, not consultation |

### The public prosecutor's council and the bar

None of these binds a court. The bar is one of the two orders that can file the complaint and ask for the fine (BS2), so
its reading shows where a complaint would come from.

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS8 | "Com efeito, enquanto esta última visa dar a conhecer o quadro geral do ordenamento normativo em vigor e, bem assim, dos direitos e deveres dos cidadãos, por forma a permitir-lhes que assumam, tanto quanto possível, um comportamento adequado e responsável, a consulta jurídica destina-se a proporcionar ao cidadão o conhecimento dos seus direitos e deveres face a um caso concreto." (Legal information makes the general rules known; legal consultation gives a citizen knowledge of their rights and duties in a concrete case.) Point c): in a consultation people "podem recolher informações sobre o «direito aplicável» a uma questão concreta em que estejam envolvidos interesses pessoais legítimos ou direitos próprios, lesados ou ameaçados de lesão" (The same summary also calls it consultation to learn which law applies to a concrete question that touches one's own interests or rights, harmed or threatened.) | [Conselho Consultivo da Procuradoria-Geral da República, opinion 85/1992, 20 April 1993, points a) and c) of its summary of legal aid law](https://www.ministeriopublico.pt/pareceres-pgr/8593) | No. Written about legal aid, before any law defined the term |
| BS9 | "Isto porque, a consulta jurídica, consiste na actividade de aconselhamento jurídico relativa a um caso concreto e interpretando e aplicando as normas jurídicas a esse mesmo caso concreto." "No caso da “informação jurídica” a resposta é sempre desligada da questão colocada tratando-se apenas, de forma geral, o instituto jurídico em causa e, caso assim seja, transmitindo meras orientações." "A segunda – a informação jurídica – não está já reservada a essas profissões." "Contudo, a fim de evitar confusão com o regime da consulta jurídica, sugere-se que a área da página da Internet em causa não tenha a denominação de “Consultório Jurídico”." (Consultation applies the rules to a concrete case. Information is always detached from the question asked and is not reserved. A company's web page may give it, free of charge and with a lawyer behind the answers in the case put ("por Advogado com a sua identificação ocultada"), if it does not judge the concrete case; and the opinion suggests that the page not be called a legal practice.) | [Ordem dos Advogados, Lisbon council, consultation 78/2005](https://www.oa.pt/cd/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=46450&idc=31890&idsc=42945&ida=44439), asked for in December 2005, under the law of 2004 | No |
| BS10 | "A distinção entre os dois conceitos não é pacífica, mas resulta necessariamente das características de abstração e generalidade da informação jurídica e do carácter concreto e individual da consulta jurídica." "Os serviços designados “apoio jurídico”, “encaminhamento jurídico” e “informação jurídica (prestada em contexto individual e a solicitação de terceiro)” integram-se no conceito de “consulta jurídica” e constituem ato próprio de advogados e solicitadores." (The line is disputed. Information is abstract and general, consultation concrete and individual. Legal information given in an individual context at another's request is consultation.) | [Ordem dos Advogados, a paper on the Porto council's page, 31 May 2021](https://www.oa.pt/cd/Conteudos/Artigos/detalhe_artigo.aspx?sidc=31690&idsc=161534), under the law of 2004 | No. A paper that argues for the profession, not an opinion on a case |
| BS11 | "Relativamente à questão de pagamento dos serviços, há que salientar que para a prática de crime de procuradoria ilícita não é condição sine qua non o pagamento pelos serviços, bastará que seja uma prática regular e continuada, no interesse de terceiros e no âmbito de actividade profissional." (Payment is not a condition of the crime. A regular and continued practice is enough, in the interest of others and as a professional activity.) | [Ordem dos Advogados, Coimbra council, opinion 23/PP/2018-C, 10 January 2019](https://www.oa.pt/ci/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=67376&idc=31890&idsc=116053&ida=157000), under the law of 2004 | No |
| BS12 | "A referência ao preço do serviço de consulta jurídica on-line, pelo qual é prestada resposta a questões jurídicas, com indicação do direito aplicável e das orientações jurisprudenciais, sem análise de documentação ou intervenção de advogado, constituí um elemento objectivo de informação de divulgação permitida." (Stating the price of an online consultation service is a piece of information a law firm may make public.) The questions "deverão ser colocados, e serão necessariamente respondidos, como meras questões de direito, eventualmente como hipóteses subsumíveis a questões de direito, sem que envolva a resposta opinião de mérito quanto a caso concreto" (are to be put and answered as mere points of law, without an opinion on a concrete case). For the opinion "o conteúdo da oferta não se distingue das rubricas radiofónicas ou televisivas, ou das colunas de jornais e revistas" (the offer does not differ from a radio or television feature or a newspaper column), and the opinion keeps the firm's own name for the service, "consulta jurídica on-line". | [Ordem dos Advogados, Conselho Superior, opinion 148/2008-CS/R](https://portal.oa.pt/comunicacao/revista-da-ordem-dos-advogados/?documento=827849785967), about law firms: the rapporteur's text of 5 October 2008, adopted by the first section in the ruling printed under it ("Acordam os membros da 1.ª Secção do Conselho Superior em perfilhar o parecer que antecede"), whose own day is not given | No |
| BS13 | "Importa ainda neste momento salientar que divulgar, promover e publicitar, designadamente, nas redes sociais, atos próprios de advogado, sem estar o seu agente autorizado a praticar tais atos, poderá consubstanciar a prática da contraordenação prevista e punida pelo artigo 12.º da Lei n.º 10/2024, de 19 de janeiro, […]" "Sendo certo que os serviços e consultoria anunciados respeitam à área médica, tais como as perícias e as peritagens, não se constatando a referência à possibilidade de prestação de qualquer serviço que contenda com os actos próprios dos advogados, exclusivos ou não, nomeadamente no que respeita à interpretação e aplicação de normas jurídicas ou ao exercício do mandato forense." "Não se estando perante actos próprios, exclusivos ou não, dos advogados fica prejudicada a questão relativa à publicidade dos mesmos." (Making a lawyer's acts known without being allowed to do them may be the offence of art. 12.º. The services announced here are medical, with no mention of interpreting and applying legal rules. Where there is no such act, the question of advertising it falls away.) The site also said "Partilhe connosco o seu caso: vamos analisar a probabilidade de sucesso do seu caso" (share your case with us, we will look at its chance of success), and the bar found no lawyer's act all the same, because the services were medical. | [Ordem dos Advogados, Coimbra council, opinion 8/PP/2025-C](https://www.oa.pt/cd/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=46432&idc=31890&idsc=116053&ida=168613), asked for by the consumer authority about a company's website, under the law of 2024 | No |
| BS18 | "se consistir num tratamento geral e teórico de determinados problemas jurídicos de fundo, incluindo os que sejam colocados pelo público, não apreciando casos particulares, mas apenas e somente dando informações ou orientações sobre o instituto jurídico que esteja em causa" (Part of a sentence on when an online question-and-answer service by lawyers is allowed: if it treats legal problems in general and in theory, the public's questions included, and looks at no particular case.) | [Ordem dos Advogados, General Council, opinion E-03/07, 25 May 2007, point 8](https://www.oa.pt/cd/Conteudos/Pareceres/detalhe_parecer.aspx?sidc=51457&idc=31890&idsc=158&ida=60683) | No. About lawyers' duties, not about the crime. On the price it says the opposite of BS12 |
| BS19 | "o parecer em matéria fiscal é um juízo opinativo para fundamentar uma resolução da administração tributária, que pressupõe a interpretação e aplicação de normas jurídicas, mediante solicitação de terceiro, constituindo, assim, consulta jurídica, reservada aos advogados e solicitadores, […]" (A tax opinion is a judgement that rests on interpreting and applying legal rules at another's request, so it is legal consultation.) The same page says of the words "contabilista" and "assuntos fiscais" in a firm's name that they "não contendem, só por si, com a lei dos actos próprios dos advogados e dos solicitadores, sendo necessário, perante cada caso concreto, apreciar o tipo de actos praticados" (do not by themselves conflict with the law; the acts done have to be looked at case by case). | [Ordem dos Advogados, General Council, opinion E-57/04, 7 December 2004, as quoted in a letter on the Porto council's page](http://www.oa.pt/cd/Conteudos/Artigos/detalhe_artigo.aspx?sidc=31690&idc=1&idsc=54531&ida=30048) | No. The Supreme Court later went the other way for accountants (BS6) |
| BS26 | An accountant's consultation has to keep to "questões não contendentes com a competência própria dos Advogados, identificada esta com o acompanhamento da situação jurídica do cidadão" (questions that do not touch the lawyers' own competence, which is following a citizen's legal situation). | [Ordem dos Advogados, opinion 2/PP/2016-G, the rapporteur's text of 9 January 2020](https://portal.oa.pt/wp-content/uploads/oa-pareceres/38f34fb6e9316bd866a9.pdf) | No. No vote is shown |

### What public bodies say of the reserve

They ask for change and change nothing by themselves.

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS25 | "the lack of clarity about the precise content of this reserved activity may lead to difficulties in areas such as the provision of online legal consultations and digital automation of legal documents by non-lawyers" (Part of a sentence, on the states that keep legal advice for lawyers, Portugal among them.) Five years later the Commission still asks that new services can be offered "without being hampered by an excessively broad scope of reserved activities". | [European Commission, COM(2016) 820](http://publications.europa.eu/resource/celex/52016DC0820) and [COM(2021) 385](http://publications.europa.eu/resource/celex/52021DC0385) | No. Recommendations |
| BS27 | "uma reavaliação das atividades reservadas de forma a fomentar uma maior abertura da prestação de serviços online" (a new look at the reserved activities, so that services online are opened further) | [Autoridade da Concorrência, April 2023, point 89](https://ordemdosarquitectos.org/backend/uploads/1_RELATORIO_DA_ADC_6cfdbae9ca.pdf), a copy on a professional order's site | No. An opinion on a bill |

### Germany: persuasive only, never a conclusion for Portugal

| Id | Passage | Source | Binds |
|---|---|---|---|
| BS14 | "Er hat es jedoch als unerheblich angesehen, mit welchen technischen Mitteln eine Rechtsdienstleistung erbracht wird" (Rn. 25: the lawmaker held it irrelevant by which technical means a legal service is given.) "Nach diesen Maßstäben umfasst die Tätigkeit der Beklagten nicht nur die Programmierung und die Bereitstellung der Software, sondern auch die Verwendung des Computerprogramms zur Generierung eines Rechtsdokuments." (Rn. 26: what the program does counts as the provider's own activity.) "Entscheidend ist, ob es sich um eine nicht fingierte, sondern wirkliche, sachverhaltsbezogene Rechtsfrage einer bestimmten ratsuchenden Person handelt" (Rn. 32: what decides is whether there is a real legal question of a certain person, tied to facts.) "Auch die Unterstützung beim Ausfüllen eines dem Kunden überlassenen, alle wesentlichen rechtlichen Gesichtspunkte vorgebenden Formulars in Form der Abfrage und Einfügung von tatsächlichen Sachverhaltsangaben stellt keine Rechtsdienstleistung in einem konkreten Fall dar" (Rn. 32: helping to fill in a form that fixes every legal point beforehand is no legal service in a concrete case.) "Die Generierung des Dokuments erfolgt nicht auf der Grundlage eines der Beklagten von einer bestimmten Person unterbreiteten konkreten Sachverhalts." (Rn. 33: the document is not built on a concrete case that a certain person put to the provider.) "Eine solche abstrakte Angelegenheit wird nicht dadurch zu einer konkreten Angelegenheit, dass der Nutzer des Rechtsdokumentengenerators durch die Beantwortung der vorgegebenen Fragen Angaben zu einem realen Sachverhalt macht." (Rn. 35: an abstract matter does not become a concrete one because the user types facts from real life.) | [Bundesgerichtshof, 9 September 2021, I ZR 113/20](https://www.bundesgerichtshof.de/SharedDocs/Entscheidungen/DE/Zivilsenate/I_ZS/2020/I_ZR_113-20.pdf?__blob=publicationFile&v=1), the court's own copy | No |
| BS15 | "Dabei wird sie nicht in einer konkreten Angelegenheit des Nutzers tätig." "Die über den üblichen Fall hinausgehenden individuellen Verhältnisse des Anwenders finden - ähnlich wie bei einem Formularhandbuch - bei der Erstellung des Vertragsdokuments keine Berücksichtigung." "Der Nutzer erwartet daher auch keine rechtliche Prüfung seines konkreten Falls." (The provider does not act in a concrete matter of the user. As in a book of forms, the user's own circumstances beyond the usual case are left out, so the user expects no legal examination of their case.) The German law it applies: "Rechtsdienstleistung ist jede Tätigkeit in konkreten fremden Angelegenheiten, sobald sie eine rechtliche Prüfung des Einzelfalls erfordert." (A legal service is any activity in another's concrete affairs that needs a legal examination of the individual case.) | [The same court's press release 171/2021](https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2021/2021171.html), official | No. The Portuguese definition has no such last condition |

### What others do, which measures the risk and defends nothing

O1.q4 is nearer to this product than BS16: a paid plan (EUR 25) in which the person enters a sale they are thinking of
("Indique uma venda que esteja a ponderar.") and sees "o que uma venda que esteja a ponderar alteraria no seu IRS"
([the page](https://tax-wizard.eu/pt/p/year-end-planner/pt), read again on 29 December 2026). It names the tax effect,
which this product would not.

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
| "aplicação de normas jurídicas", applying legal rules | The order of purchases and the 365 days come from a tax rule, and the rule is applied to the person's own purchases. BS4 speaks of applying the law concretely to the facts set out, and art. 7.º, n.º 8, pictures a consultation as being about a person's situation (BS1) | For consultation |
| "interpretação", interpreting | It is done once, before publication, for everyone, and nothing is interpreted for one person. The definition says "interpretação e aplicação", with "e" (and) | Against, weakly: whoever publishes a reading of a rule has interpreted it |
| "aconselhamento jurídico", legal advising | No conclusion on a right, a duty or a tax, and nothing said on what to do. But neither BS8 nor BS20 asks for a recommendation: learning one's rights and duties, or which law applies, in a concrete case is enough | Against, as long as the result stops at units and days. For, as soon as it says what follows in tax |
| "no interesse de terceiros", in the interest of others | It is made for the buyer | For consultation |
| "no âmbito de atividade profissional", as a professional activity | A product sold to many people at a price (BS7) | For consultation |

So much hangs on one word, "aconselhamento", if it asks for anything beyond applying the rules on request. The
definition says that the advising "consiste" (consists) in that, so it may not. That it does is this file's reading, and
no text that was read says so for a tool. For a narrow reading: a crime may not be widened by analogy (BS23).

**What speaks for a computation.** The rule is the same for everyone and is published. The result is a count of units
and days. The Supreme Court held a paid tax opinion by a company that was no law firm to be valid, because tax work had
become the work of other professions too (BS5), and refused to see an accountant's tax advice as a lawyer's reserved act
(BS6). Both went further than this product goes. The law of 2024 lists consultation among the acts "not expressly
reserved, for the purposes of art. 30.º of Lei n.º 2/2013" (H4.q3), and tax consultancy is not reserved to accountants
under the same limiting words (H4.q10). A professional order may not widen its own acts by an opinion (BS21), so the
bar's line in BS9, BS10, BS18 and BS19 is its view of the law and not the law. Germany's highest civil court looked at
software that builds a contract from standard clauses by the user's answers and found no concrete matter in it; it also
held that helping to fill in a form that fixes every legal point beforehand is no legal service in a concrete case
(BS14, BS15).

**What speaks for consultation.** The bar draws the line at the concrete and individual case (BS9, BS10, BS18), and this
product answers on one person's own purchases, not in general. Its own 2021 paper counts legal information in an
individual context as consultation (BS10), and for its General Council tax is no exception (BS19). For legal aid the law
itself asks for no more than clarifying the law that applies to a concrete question (BS20). The two Supreme Court
rulings are weaker than they look. BS5 is older than the definition, is a second ground, and says itself that work of a
legal nature by others is forbidden. BS6 rests on the accountant's own competence, which this product does not have, and
the sentence in the old law that kept other professions' powers is gone (BS3). "Not expressly reserved, for the purposes
of art. 30.º of Lei n.º 2/2013" (H4.q3) does not take the crime away: art. 11.º, n.º 2, reaches consultation by
reference, since it punishes any act listed in art. 4.º, n.º 4, and point d) there is "A consulta jurídica" (H4.q5,
BS28). The law opens contracts and debt collection to commercial companies (arts. 8.º, n.º 1 b), and 9.º, n.º 1) and
names no company for consultation (art. 7.º, n.º 1). That a machine does it is no answer either: the German court counted
what the software does as the provider's own activity (BS14). The German reason carries over only in part: that software
worked on no real case put to it and left the user's own circumstances out, and this product works on one person's real
purchases. And the German definition asks for "a legal examination of the individual case", which the Portuguese one does
not say. A Portuguese court cites a judgment that treats even filling in the blanks of a ready-made contract as a
lawyer's act (BS24).

**Where the two reads differ.** The first read said that art. 11.º reaches consultation "by name", that one word carries
the weight, and that the conditions above keep the thing on the side of a computation. The second read found none of the
three in the texts. The passages bear the second read out, and the file now says what they carry. On BS12 the first read
found no vote; the second found it printed under the opinion. The answer to question 1 is "open" on both reads.

**What the price changes.** Not the definition, which is silent on it. It supplies the professional activity, and it
makes a complaint more likely, since something is being sold in a field the two orders watch (BS17). To give the
feature away inside a product that sells something else would probably not take it out of a professional activity, and
one opinion says that payment is not needed (BS11). BS9 allows a free page only because the answer there stays general.
Whether the crime needs the professional activity at all is open. Art. 11.º, n.º 2, punishes any listed act done without
being allowed to (BS28) and does not repeat the condition, which art. 4.º, n.º 5, sets for "atos próprios". Under the old
law one court read it in (BS7).
It follows that a condition on what the result says is worth more than a decision to give it away.

### Question 2: the pricing page

The article needs three things: a lawyer's act, "exclusivos ou não" (exclusive or not); its "promoção, divulgação ou
publicidade" (promotion, making known or advertising); and somebody not allowed to do such acts. The law defines
advertising, and a page that offers a thing at a price falls within the definition (BS22). "Divulgação" asks for no sale:
the bar writes of the price of an online consultation as a thing made known (BS12). So on this reading a pricing page is
reached if the thing is a consultation, and a line such as "coming in May" is reached as well.

The one opinion found under the law of 2024 (BS13) shows how a case runs. The consumer authority sent the bar pictures
of a company's website and asked whether it advertised lawyers' acts. The bar read the site's words and the company's
purpose and looked for a mention of "interpreting and applying legal rules". It found none, and the question of
advertising fell away, although the site offered to look at one person's case. So such an offer is not enough by itself:
what counts is whether legal rules are interpreted and applied. That helps this product only while its page mentions none
either. The page could fail that test by its words alone, with a harmless tool behind it.

### What it would cost to be wrong

- **The crime**: up to one year in prison, or a fine of up to 120 days (BS28). The court sets each day between EUR 5 and
  EUR 500, by the person's means (BS29), so 120 days are EUR 600 to EUR 60,000. It needs a complaint, which either order
  can file (BS2), and the orders may join the case as assistants to the prosecutor (art. 11.º, n.º 5). It needs intent,
  and to go on while accepting that the act may be the crime counts as intent (BS23). So a written record that the risk
  was seen, this file included, would not help.
- **The fine for advertising**: EUR 500 to 2,500 for a person and EUR 1,250 to 5,000 for a company, more for a repeat
  offender (BS28), and whoever represents a company answers for it too (art. 12.º, n.º 4). The same page is also
  evidence that the act is offered as a profession (BS24 for a website read so).
- **Damages**: fault is presumed (BS28), and the two orders may sue as well (art. 15.º, n.º 2).

## Not established

| Not established | What the product does until then | What would settle it |
|---|---|---|
| Whether a paid computation by one published rule on one person's record is "aconselhamento jurídico". For the view that it is not: BS5, with its reason that tax work belongs to several professions, BS6, BS14. For the view that it is: BS4, BS8, BS9, BS10, BS19, BS20 | It is neither sold nor named on Pricing. The page names the document alone | A ruling under Lei n.º 10/2024, or an act that says where software stands. An opinion of the bar or a written answer of the consumer authority would measure the risk, not settle it |
| Whether naming it on Pricing is an offence of its own. It follows from the row above | The same | The same |
| Whether the free dates and ages in the record stand safer than the paid test. They rest on the same reading, that a date by one rule for everyone is not consultation, and not on being free | They stay as they are, under `docs/LEGAL.md` §2, line 4: a fact with its rule, never a verdict | The same |
| How often the two orders act against software, and whether they ever did in tax. BS17 gives totals only, and no case about a tax tool was found | Nothing rests on it | The orders' own list of cases |

## What was not found or not read

- **No Portuguese ruling or opinion on software** that computes on one person's data, in the Supreme Court's own database,
  the judicial council's database or the bar's pages, as far as a web search reaches them. This is "not found" and not
  "there is none".
- **dgsi.pt**, the main database of the courts, refuses automated reads. The rulings above came from the databases of the
  Supreme Court and the judicial council. Two rulings of the Supreme Court could not be fetched and are not used: 9
  October 2008, case 08B2809, which BS6 cites for the same point, and 17 April 2015, case 1/13.9YGLSB.S1. The
  administrative judgment that BS24 cites was not read either.
- **Opinions of the bar that could not be read**, because their pages no longer answer: 23/PP/2008-G, 21/PP/2009-G and
  13/PP/2019-G. Nothing here rests on them.
- **Later changes to Lei n.º 10/2024.** The Lisbon prosecutor's office, whose
  [copy of the law](https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3758&tabela=leis&ficha=1&pagina=1) is not
  official, says that the law has not been changed. A web search found none either. The official journal was not
  searched act by act.
- **The preparatory papers.** Only a copy of the government's bill,
  [Proposta de Lei n.º 96/XV/1.ª](https://ordemdosarquitectos.org/backend/uploads/4_PROPOSTA_DE_LEI_96_XV_1_dbb40fd080.pdf),
  was read, on the page of another professional order. It explains neither "consulta jurídica" nor "atividade
  profissional". It proposed to amend Lei n.º 49/2004, not to replace it, and would have kept these acts open to "pessoas
  não inscritas na Ordem, desde que legalmente autorizadas" (people outside the order whom the law allows), a clause the
  law does not have. The definition comes from the bill of 2004, Proposta de Lei n.º 123/IX, which was not read. Nor were
  the debates and the committee's papers on parlamento.pt.
- **Who may ask the bar for an opinion** is not settled by what was read. The consumer authority may (BS13), a
  [company was answered](https://portal.oa.pt/wp-content/uploads/oa-pareceres/cfbedb9adf5b03ec8c6a.pdf) in opinion
  9/PP/2022-G about an app that passes on lawyers' articles, and the page of BS19 declined a formal opinion because the
  person who asked was no lawyer.

**Two traps for a later reader.** In the ruling of BS4 and BS5, the sentences that call this company's contract void are
the losing side's arguments, set out in the ruling; search results give them as the court's words. In its own voice the
court says that such contracts in general are void, under the older statute, and that the line is to be kept (BS4). It
then holds that this company's tax work falls outside it. And a
[ruling of the Lisbon court of appeal of 19 October 2010](https://jurisprudencia.csm.org.pt/ecli/ECLI:PT:TRL:2010:3390.06.8TVLSB.L1/),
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

- `docs/research/legal-rework-2026-12.md` puts the strain on "a paid computation on one person's record". That stands.
  This read adds that the definition has no word on the price: the strain is on the one person's record and on what the
  result says, and the price adds the professional activity and a reason to complain.
- The same file holds that "a date worked out by one published rule, the same for everyone, from what a person typed" is
  not reached, and rests that on the words "aconselhamento" and "mediante solicitação de terceiro". The second does not
  carry it: a person who types an amount asks. The first has to carry it alone, if it is a hurdle of its own.
- `docs/LEGAL.md` §9 listed "the person types an amount" as a point against consultation; on this read it weighs for it.
  Its §2, line 4, said that Germany draws the same line; on this read the German line asks for a legal examination of the
  individual case, and the Portuguese text does not say so. Both sentences change in the same pull request.

## The second read

ADR-0062 asks that a second agent fetches each source again. All reads are of 29 December 2026. The second agent
compared every quote with its own fresh copy by a script; the last three rows say for themselves who read what. H4 and
O1 are passages of `docs/research/legal-rework-2026-12.md` that this file rests on.

### The verification table

| Ids | Claim | First read | Second read | Result |
|---|---|---|---|---|
| BS1 | A consultation arises from a person's situation | The official journal | The same | Found and read the same way. The reading stood unmarked in the gloss |
| BS2 | Who may complain, and who fines | The official journal | The same | Found and read the same way. That the orders may join the case and sue had not been told |
| BS3 | The definition of 2004 is that of 2024; a clause for other professions is gone | The official journal | The same | Found and read the same way |
| BS4 | Consultation is applying the law to stated facts | The court's database | The same | Found. The word "concreta" was lost in the gloss, and the court's own words on void contracts were left out |
| BS5 | A company's paid tax work was valid | The court's database | The same | Found. The reason, the test, the front of the second sentence, and that it is a second ground were left out |
| BS6 | An accountant's tax advice is not a lawyer's reserved act | The court's database | The same | Found. The sentence goes on |
| BS7 | Paid or repeated acting for others is unlawful practice | The judicial council's database | The same | Found and read the same way. It only sends to trial, and it is about acting for others |
| BS8 | Information is general, consultation concrete | The public prosecutor's page | The same | Found. Point c) was left out |
| BS9 | The bar's line, and a company's web page | The bar's page | The same | Found. That a lawyer stood behind the answers was left out, and "suggests" was told as "should" |
| BS10 | Information in an individual context is consultation | The bar's page | The same | Found and read the same way |
| BS11 | Payment is no condition of the crime | The bar's page | The same | Found and read the same way |
| BS12 | The price of an online consultation may be made known | The bar's page | The bar's review | Found and read otherwise: the vote that adopts it is printed under it |
| BS13 | The page's words are what is judged | The bar's page | The same | Found. The offer to look at one's case, and the legal definition of advertising, were left out |
| BS14 | A document generator is no legal service | A private copy | The court's own copy | Found. Rn. 26, 32 and 33 were left out |
| BS15 | The same, in the press release | The court's page | The same | Found. The sentence that gives the reason was left out |
| BS16 | A Portuguese company sells a crypto tax report | The company's page | The same | Found and read the same way |
| BS17 | How often the solicitadores' order acts | The bar's page | The same | Found and read the same way |
| H4.q1, H4.q2, H4.q4, H4.q5, H4.q6, H4.q7 | The definition, the condition, who may give it, the crime, the fine and the other paths | `docs/research/legal-rework-2026-12.md` | The official journal | Found and read the same way. The crime reaches consultation by reference, and the fine for a company had not been told |
| H4.q3, H4.q10 | Not expressly reserved | The same file | The official journal; the accountants' statute | Found. Both hold only for the purposes of art. 30.º of Lei n.º 2/2013, which had been left out |
| O1.q4 | A tool on this market sells a test of a planned sale | The same file | The company's page | Found and read the same way |
| The trap of 19 October 2010 | The Lisbon ruling decides nothing here | The judicial council's database | The same | Found and read the same way |
| BS18, BS19, BS20, BS21, BS22, BS23, BS24, BS25, BS26, BS27, BS28 | What the first read had left out or could not open | Named by the second agent, from its own copies | Fetched again and checked by the agent that made the corrections | Found |
| BS29 | What a day of fine is worth | The prosecutor's office's copy, by another agent, from a summary of the page and not word for word | The same page, word for word, by the agent that added the passage | Found and read the same way. The court looks at personal expenses as well as means |
| The government's bill, Proposta de Lei n.º 96/XV/1.ª (no id) | It would have kept these acts open to people outside the order whom the law allows | The copy on another professional order's page | The same copy, by the agent that added BS29 | Found and read the same way, in the bill's art. 51.º, as a new art. 1.º, n.º 9, of Lei n.º 49/2004. The law's text has no such clause |

### The corrections made after it

- The answer to question 1 counts two parts of the definition, and names the third as what a court, the council and the
  bar add to it.
- "The lack of a price does not take that condition away" rests on BS11 alone; BS9 says something else.
- The answer to question 2 asks about the thing and about the page's words, and rests "publicidade" on its legal
  definition (BS22). The article needs three things, not two.
- The conditions lower the risk; the file no longer says that they keep the thing on the side of a computation.
  Conditions 1 and 2 say what the bar's line is.
- "One word carries the weight" became a doubt: the definition may ask for no more than applying the rules on request.
- "By name" became "by reference" (H4.q5, BS28), and "not expressly reserved" carries its limiting words in both places.
- BS1, BS4, BS5, BS6, BS7, BS8, BS9, BS12, BS13, BS14 and BS15 were completed, as the table says. The address of BS12
  changed, and BS14 is cited from the court's own copy.
- E-03/07 and E-57/04 stood among the opinions that could not be read. Both were read (BS18, BS19), and the search result
  that stood in their place is gone.
- What it would cost to be wrong has its own heading, with the amounts for a company, the damages and the intent.
- An opinion of the bar or an answer of the consumer authority measures the risk and does not settle the question.
- The first trap told the court's own words as the losing side's; it now keeps the two apart.
- "What this corrects" quotes the earlier file's own words, and names the two sentences of `docs/LEGAL.md`.
- Added later the same day: what a day of fine is worth (BS29), with the sum for 120 days, and a row for the quote from
  the government's bill, which had none.
