# Whether the counts at the server need consent, 2026-12-29

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked or read it. Nothing
here is a rule. The open item this file reads for is in `docs/LEGAL.md` §9, "The counts at the server (L1)". This file is
dated and never edited; a later read is a new file.

It builds on two earlier reads and does not repeat them: `docs/research/legal-measurement-2026-12.md` (passages L1.q1 to
L1.q14) and `docs/research/legal-reads-2026-12.md` (R4.q12, R4.q13).

## What is counted

The server adds one to a number per page path and UTC day when a page is requested. It reads the method, the path and
the day and nothing else: no address, header, cookie or query. It adds nothing to the device. The one answer it changes
is the price page's, by the date alone (ADR-0063 decision 2). It also adds one when the public page's script asks for a
coin's closes. It keeps that a file was asked for, never which coin (ADR-0063 decision 1).

Two more are to come. The two links, Yes and No, that answer one question are to be counted from the first day of the
public site, planned for 28 February 2027 (ADR-0070 item 7). The app's request for the day's prices is to be counted
from the app's opening, planned for 1 April 2027 (ADR-0072 item 18 with its entries of 2026-12-28 and 2026-12-29). For
that one the server also looks at a file of its own: it counts only when the file it sends back already holds
yesterday's close.

## The questions

1. Is counting a request by its own path a "gaining of access" to information in the person's device, which needs consent
   (Directive 2002/58/EC, Art. 5(3); Lei n.º 41/2004, art. 5.º)? Read with the guidance of the Portuguese data protection
   authority (CNPD) on audience measurement, if there is any.
2. The app keeps the time of its last answered request, so as not to ask too often. May that time also decide what is
   counted?

## The answer

**The CNPD's guidance.** None was found on audience measurement, and none on counting at a server. The CNPD planned
guidelines on cookies for 2021 and was drafting them in June 2021 (CN4). Its report for 2023 says they were not approved
(CN5). Its list of guidelines, read today, has none on cookies. What exists is a one-page note of 25 June 2021. It
covers cookies that a website places on the device, and it says that cookies for analytics need consent (CN4). It does
not mention a count that uses no cookie.

**Question 1.** On our reading, no: counting a page request by its own path is not an access to the device, so it needs
no consent under this rule and the count does not have to stop. No Portuguese or EU text found says this in so many
words. Two German texts do (CN17, CN18). They bind nobody in Portugal, both are older than the EDPB's version 2.0, and
the German conference left its paragraph out of the version in force without giving a reason. Germany's federal
authority stands on both sides. It treats what a request carries from the device as an access that needs consent, unless
it serves only to show the page the person asked for (CN20). It also says that the device rule does not reach an
analysis that uses only what necessarily arrived in the server's logs (CN23). The less sure part is a request that a
script sends: the public page's for a coin's closes, which is counted today, and the app's for the day's prices, from
April. The two answer links are less sure as well.

**Question 2.** On our reading, no, not without consent. Storing the time and using it to ask less often serves what the
person asked for, on our reading; that step is open. Using it to choose between an address that is counted and one that
is not sends something worked out from the stored time to the server, only for our count. That is an access, and neither
exception covers it.

| What is counted | Is consent needed? | Grade | Main passages |
|---|---|---|---|
| Opens of a page, by its own path | No | Our own reading | CN7, CN10, CN12, CN17, CN18, CN23 against CN8, CN20 |
| Opens of the two answer pages, each a page of its own, with nothing added to the link | Leans to no | Open | CN10 on both sides, CN12, CN17 |
| The public page's requests for a coin's closes, sent by its script and counted without the coin | Leans to no | Open | CN1, CN7 against CN9, CN11 |
| The app's requests for prices, all at one address, each one counted | Leans to no | Open | CN1, CN7 against CN9, CN11 |
| The app's requests at one address, counted when the file sent back already holds yesterday's close | Leans to no | Open | CN1, CN7 against CN9, CN11 |
| Keeping the time of the last answered request, to ask less often | Leans to no | Open | CN1, CN2, CN11 |
| The app's requests at two addresses, where the kept time picks the one that is counted | Yes | Our own reading | CN7, CN9, CN11, CN19 |

## The evidence

All passages were read on 29 December 2026. CN1 to CN16 were read by one agent, fetched again by a second, and corrected
after that. CN17 to CN19 and CN21 were named by the second and fetched again by the agent that made the corrections.
That agent added CN20 and CN22, and a third fetched both again on the same day. The third named CN23, and a fourth
fetched it again before it was written here. Each quote is word for word, checked by a script against a saved copy. CN3,
CN14, CN16, CN21, CN22 but for its n.º 5, the last quote of CN15 and the second of CN19 are parts of sentences. Four
things were taken out of the copies before the check: the numbers of footnotes that stand against a word, the hyphens at
line ends, the numbers of lines, and the page foot with its footnotes where a sentence runs over a page. "In English"
and "Reading" are this file's own words, not the source's.

### The rule

**CN1. Directive 2002/58/EC, Art. 5(3), first two sentences, in force.** Consolidated text of 19 December 2009.
http://publications.europa.eu/resource/celex/02002L0058-20091219

> Member States shall ensure that the storing of information, or the gaining of access to information already stored, in
> the terminal equipment of a subscriber or user is only allowed on condition that the subscriber or user concerned has
> given his or her consent, having been provided with clear and comprehensive information, in accordance with Directive
> 95/46/EC, inter alia, about the purposes of the processing. This shall not prevent any technical storage or access for
> the sole purpose of carrying out the transmission of a communication over an electronic communications network, or as
> strictly necessary in order for the provider of an information society service explicitly requested by the subscriber or
> user to provide the service.

**CN2. Lei n.º 41/2004, art. 5.º, n.os 1 and 2, as republished by Lei n.º 46/2012.** Diário da República, 1.ª série,
n.º 167, 29 August 2012. https://files.diariodarepublica.pt/1s/2012/08/16700/0481304826.pdf

> 1 — O armazenamento de informações e a possibilidade de acesso à informação armazenada no equipamento terminal de um
> assinante ou utilizador apenas são permitidos se estes tiverem dado o seu consentimento prévio, com base em informações
> claras e completas nos termos da Lei de Proteção de Dados Pessoais, nomeadamente quanto aos objetivos do processamento.
> 2 — O disposto no presente artigo e no artigo anterior não impede o armazenamento técnico ou o acesso: a) Que tenha como
> única finalidade transmitir uma comunicação através de uma rede de comunicações eletrónicas; b) Estritamente necessário
> ao fornecedor para fornecer um serviço da sociedade de informação solicitado expressamente pelo assinante ou utilizador.

In English: storing information, and the possibility of access to information stored, in a subscriber's or user's device
are allowed only with prior consent based on clear and complete information. Not prevented is technical storage or access
whose only purpose is to transmit a communication, or that is strictly necessary for the provider to supply a service the
subscriber or user expressly asked for.

Reading: "a possibilidade de acesso", the possibility of access, is wider in its words than the directive's "gaining of
access". Both speak of information stored in the device. The two exceptions are the directive's.

**CN3. Lei n.º 16/2022, art. 3.º, opening words.** Diário da República, 1.ª série, n.º 157, 16 August 2022.
https://files.diariodarepublica.pt/1s/2022/08/15700/0000200137.pdf

> Os artigos 7.º e 10.º da Lei n.º 41/2004, de 18 de agosto, passam a ter a seguinte redação:

In English: articles 7 and 10 of Lei n.º 41/2004 are given the following wording.

Reading: this act leaves art. 5.º alone, and no later change was found. The journal's own [list of
changes](https://diariodarepublica.pt/dr/analise-juridica/modificacoes/lei/41-2004-480710) names two acts, this one and
Lei n.º 46/2012. The journal's [consolidated
text](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2004-106523049) shows arts 5.º and 14.º as last changed
by Lei n.º 46/2012, in force since 30 August 2012. It says of itself that it has no legal value. Both pages open only in
a browser that runs their scripts.

**CN22. Lei n.º 41/2004, as republished in the same place as CN2: art. 14.º, n.º 1, opening words and point e)
(p. 4824), and n.º 5 (p. 4825); art. 13.º-F, n.º 1, last part (p. 4824); art. 15.º-C, parts of n.os 3 and 4 (p. 4825).**

> 1 — Constitui contraordenação punível com a coima mínima de € 1500 e máxima de € 25 000, quando praticada por pessoas
> singulares, e com coima mínima de € 5000 e máxima de € 5 000 000, quando praticada por pessoas coletivas:

> e) A inobservância das condições de armazenamento e acesso à informação previstas no artigo 5.º;

> 5 — A negligência e a tentativa são puníveis, sendo os limites mínimos e máximos da coima reduzidos a metade.

> devem notificar o infrator desse facto e dar-lhe a possibilidade de num prazo não inferior a 10 dias se pronunciar e,
> se for caso disso, pôr fim ao incumprimento.

> podendo o montante diário situar-se entre € 500 e € 100 000.

> não podendo ultrapassar o montante máximo de € 3 000 000 nem a duração máxima de 30 dias.

In English: not keeping to the conditions of article 5 for storing and accessing information is an administrative
offence, with a fine of EUR 1,500 to 25,000 for a person and EUR 5,000 to 5,000,000 for a legal person, such as a
company or an association. Negligence and attempt are punished too, with both limits halved. The authorities have to
notify the offender and give at least 10 days to answer and, where it applies, to stop. A daily payment can be set
between EUR 500 and 100,000, for at most 30 days and EUR 3,000,000.

Reading: this is an administrative offence and not a crime. Halved, the limits are EUR 750 to 12,500 for a person and
EUR 2,500 to 2,500,000 for a legal person. The CNPD opens the case and sets the fine, and it can give a reprimand
(art. 15.º, n.º 1). The notice does not rule out a fine, since it stands beside the other sanctions (art. 13.º-F, n.º 1,
opening words). The CNPD can order the offender to stop (art. 13.º-F, n.º 2), and the daily payment is for an order that
is not followed (art. 15.º-C, n.os 1 and 2). The republished text is of 2012, and the later act that was found leaves
these articles alone too (CN3).

### The Portuguese authority

**CN4. CNPD, "Nota informativa", Lisbon, 25 June 2021, point 2 whole and the last sentence of point 3.**
https://www.cnpd.pt/media/x2zdus50/nota-informativa-cnpd_cookies_20210625.pdf

> As organizações que detêm os websites são responsáveis por todos os cookies que permitem que sejam colocados no
> equipamento terminal do utilizador e têm, por isso, a obrigação de assegurar que são cumpridas todas as exigências
> legais, designadamente a informação aos utilizadores e a obtenção do seu consentimento quando tal se impõe, como é o
> caso de cookies para fins de analítica, nos termos do artigo 5.º da Lei 41/2004, de 18 de agosto, na sua última redação.

> Por isso, a CNPD decidiu inscrever no seu Plano de Atividades para 2021 o desenvolvimento de diretrizes específicas
> sobre a utilização de cookies, estando já a elaborar tais orientações, no sentido de as organizações alinharem as suas
> práticas com as exigências legais.

In English: organisations that hold websites answer for every cookie they allow to be placed on the user's device. They
have to inform users and obtain consent where it is due, "as is the case of cookies for analytics", under art. 5.º. So
the CNPD put specific guidelines on the use of cookies into its plan for 2021 and is already drafting them.

Reading: the CNPD sees no exemption for analytics once something is placed on the device. It says nothing on a count that
places nothing there.

**CN5. CNPD, "Relatório de Atividades 2023", p. 13.**
https://www.cnpd.pt/media/rxvfiafs/cndp_relatorioatividades_2023.pdf

> No âmbito das suas funções de orientação, algumas das tarefas planificadas ficaram por concretizar. Desde logo, a
> aprovação da Diretriz sobre cookies porquanto no Comité Europeu para a Proteção de Dados (CEPD) esteve em curso uma
> análise destes tratamentos de dados que culminou nas Guidelines 2/2023 on Technical Scope of Art. 5(3) of ePrivacy
> Directive, aprovadas somente em novembro de 2023 e colocadas em consulta pública, que apenas terminou em janeiro de
> 2024. Embora estas diretrizes não sejam vinculativas para as Autoridades Nacionais, considera-se relevante alguma
> harmonização no espaço europeu quanto ao respetivo regime jurídico.

In English: some planned guidance was not finished, first of all the approval of the guideline on cookies, because the
European Data Protection Board (EDPB) was working on its Guidelines 2/2023. These do not bind the national authorities,
but some harmonisation across Europe is considered relevant.

Reading: the CNPD waited for the EDPB's text, says that it does not bind the national authorities, and finds some
harmonisation relevant. It spoke of version 1, then in consultation. We give CN6 to CN10 the most weight for that
reason. That is our choice, not the CNPD's position.

### The European Data Protection Board, Guidelines 2/2023, version 2.0, 7 October 2024

They interpret Art. 5(3) and are not law. One address for CN6 to CN10:
https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf

**CN6. Paragraph 4, second sentence.**

> These Guidelines do not address the circumstances under which a processing operation may fall within the exemptions from
> the consent requirement provided for by the ePD, as these circumstances should be analysed on a case-by-case basis
> accounting for the relevant member state transposition(s), and guidance issued by national Competent Authorities.

**CN7. Paragraphs 32 and 33, whole.**

> Whenever an entity takes steps towards gaining access to information stored in the terminal equipment, Article 5(3) ePD
> would apply. Usually this entails the accessing entity to proactively send specific instructions to the terminal
> equipment in order to receive back the targeted information. For example, this is the case for cookies, where the
> accessing entity instructs the terminal equipment to proactively send information on each subsequent Hypertext Transfer
> Protocol (‘HTTP’) call.

> That is equally the case when the accessing entity distributes software on the terminal equipment of the user that is
> stored and will then proactively call an Application Programming Interface (‘API’) endpoint over the network. Additional
> examples would include JavaScript code, where the accessing entity instructs the browser of the user to send
> asynchronous requests with the targeted information. Such access clearly falls within the scope of Article 5(3) ePD, as
> the accessing entity explicitly instructs the terminal equipment to send the information.

**CN8. Paragraph 43, whole.**

> In the same manner, the application protocol can include several mechanisms to provide context data (such as HTTP header
> including ‘accept’ field or user agent), caching mechanism (such as ETag) or other functionalities (cookies being one of
> them, or HSTS). Once again, relying on those mechanisms to collect information (for example in the context of
> fingerprinting or the tracking of resource identifiers) can lead to the application of Article 5(3) ePD.

Reading: "those mechanisms" are headers, caching and "other functionalities (cookies being one of them, or HSTS)", so the
list is open by its own words. The count relies on none of those it names. But the path is a resource's identifier, and
the paragraph does not say what "tracking" one means. The words "can lead" leave it to the case.

**CN9. Paragraph 44, last sentence, and paragraph 53, whole.**

> The use of such information by an application would not constitute a ‘gaining of access to information already stored’ in
> the meaning of Article 5(3) ePD as long as the information does not leave the device, but when this information or any
> derivation of this information is accessed, Article 5(3) ePD would apply.

> If at any point and for example in the client-side code, the processed information is made available to a third-party, for
> example sent back over the network to a server, such an operation (instructed by the entity producing the client-side code
> distributed on the user terminal equipment) would constitute a ‘gaining of access to information already stored’. The
> fact that this information is being produced locally does not preclude the application of Article 5(3) ePD.

Reading: "such information" in paragraph 44 is information that a program or a browser stores or makes inside the device;
local storage is among its examples. The sentence from paragraph 44 speaks of both: the use is free while the information
stays in the device, and the rule applies once it "or any derivation of this information" is accessed. Paragraph 53 says
that sending it back to a server is such an access.

**CN10. Paragraph 47, second to fourth sentences; paragraph 49, first two sentences; paragraphs 50, last two sentences,
and 51, whole.**

> This pixel usually fulfils no purpose related to the requested content itself; its sole purpose is to automatically
> establish a communication by the client to the host of the pixel, which would otherwise not have occurred. This is however
> not systematic and tracking pixels can also be created by adding additional information to hyperlink loading images that
> are relevant to the content displayed to the user. Establishment of the communication transmits various information to the
> host of the pixel, depending on the specific use case.

> Tracking links can function in the same way, but the identifier is appended to the website address. When the Uniform
> Resource Locator (‘URL’) is visited by the user, the targeted website loads the requested resource but also collects an
> identifier which is not relevant in terms of resource identification.

> That distribution to the user’s terminal equipment does constitute storage, at the very least through the caching
> mechanism of the client-side software. As such, Article 5(3) ePD is applicable, even if this storage is not permanent.

> The addition of tracking information to URLs or images (pixels) sent to the user constitutes an instruction to the
> terminal equipment to send back the targeted information (the specified identifier). In the case of dynamically
> constructed tracking pixels, it is the distribution of the applicative logic (usually a JavaScript code) that constitutes
> the instruction. As a consequence, it can be considered that the collection of identifiers provided through such tracking
> mechanisms constitutes a ‘gaining of access’ in the meaning of Article 5(3) ePD, thus it applies to that step as well.

Reading: what brings a link or a pixel inside is the thing added to it, an identifier that the page does not need to be
found. An address that only names its own page has nothing added.

### The exceptions, and audience measurement

**CN11. Article 29 Working Party, Opinion 04/2012 (WP 194), 7 June 2012, section 2.4, first sentence, and section 4.3,
three sentences in a row and the one on a later change of the law.** Guidance of the EDPB's predecessor.
https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2012/wp194_en.pdf

> While it is possible to use a cookie for several purposes, such a cookie may only be exempted from consent if all the
> distinct purposes for which the cookie is used are individually exempted from consent.

> While they are often considered as a “strictly necessary” tool for website operators, they are not strictly necessary to
> provide a functionality explicitly requested by the user (or subscriber). In fact, the user can access all the
> functionalities provided by the website when such cookies are disabled. As a consequence, these cookies do not fall under
> the exemption defined in CRITERION A or B.

> In this regard, should article 5.3 of the Directive 2002/58/EC be re-visited in the future, the European legislator might
> appropriately add a third exemption criterion to consent for cookies that are strictly limited to first party anonymized
> and aggregated statistical purposes.

Reading: "they" are a site's own analytics. The same section says that these are not likely to create a privacy risk when
they are limited to the site's own totals, explained, can be refused, and come with "comprehensive anonymization
mechanisms". That is about risk; it adds no exception.

The opinion speaks of cookies. We carry its rule on several purposes over to a time kept in the app's own storage. Two
other authorities take the same step in their own words, both persuasive only. The German conference speaks first of
storing or reading "eine Information in einer Endeinrichtung", and then says of a cookie that it is exempt only if the
conditions are met "für jeden einzelnen Zweck" (CN12's paper, paragraph 86). The French authority says it of any
"traceur", a word that takes in "le « local storage »" (CN13's text, paragraphs 13 and 48): "l’utilisation d’un même
traceur pour plusieurs finalités, dont certaines n’entrent pas dans le cadre de ces exemptions, nécessite de recueillir
préalablement le consentement des personnes concernées" (one tracker for several purposes, some of them not exempt, needs
consent first).

**CN12. Persuasive only: the conference of the German data protection authorities (DSK), "Orientierungshilfe Digitale
Dienste", version 1.2, November 2024, paragraph 88, three sentences in a row, and paragraph 90, one sentence.**
https://www.datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf

> Übertragen auf den Webseitenkontext entsprechen Einschaltquoten einer reinen Zählung, wie häufig eine Webseite aufgerufen
> wird (page impression). Dafür reicht es aus, bei jedem Abruf einer Seite den Zähler für diese Seite um Eins zu erhöhen,
> auf der Basis von Logfiles ohne personenbezogene Daten die Zahl der jeweiligen Seitenabrufe zu ermitteln oder ein
> einfaches Zählpixel (des direkt aufgerufenen digitalen Dienstes) auf der Webseite zu implementieren, durch das keine
> weiteren Nutzerdaten erfasst werden. Angebote von Drittdienstleistern zur Reichweitenmessung auf Webseiten oder in Apps
> verarbeiten allerdings regelmäßig (teils sehr weitgehende) Informationen über Nutzende und stellen auf Basis dieser
> Informationen deutlich mehr Auswertungsergebnisse zur Verfügung.

> Selbst die einfache Messung von Besucherzahlen ist daher nicht per se als Bestandteil des Basisdienstes einzustufen,
> sondern abhängig vom jeweils konkret verfolgten Zweck.

In English: carried over to websites, viewing figures correspond to a pure count of how often a page is opened. For that
it is enough to add one to the counter of a page each time it is requested, to work the number out from log files without
personal data, or to use a simple counting pixel of the service itself that collects no further data. Third parties'
services for measuring reach regularly process more about people and give more results. But even a simple measurement of
visitor numbers is not by itself part of the basic service; it depends on the purpose.

Reading: the first quote describes a counter like ours. The paper does not say there that it is outside the rule, and
paragraph 89 says a statement on consent is possible only for an exactly defined set-up and purpose. The second quote
bears on the exception, not on whether there is an access. Versions 1.0 and 1.1 of this paper described the same counter
and also said that what a request necessarily sends is no access (CN17). Version 1.2 keeps the first and not the second.

**CN13. Persuasive only: the French authority (CNIL), Délibération n° 2020-091 of 17 September 2020, guidelines on cookies,
paragraph 50, last sentence, and paragraph 51, whole.**
https://www.cnil.fr/sites/default/files/atoms/files/lignes_directrices_de_la_cnil_sur_les_cookies_et_autres_traceurs.pdf

> En conséquence, la Commission considère que les traceurs dont la finalité se limite à la mesure de l’audience du site ou
> de l’application, pour répondre à différents besoins (mesure des performances, détection de problèmes de navigation,
> optimisation des performances techniques ou de l’ergonomie, estimation de la puissance des serveurs nécessaires, analyse
> des contenus consultés, etc.) sont strictement nécessaires au fonctionnement et aux opérations d’administration courante
> d’un site web ou d’une application et ne sont donc pas soumis, en application de l’article 82 de la loi « Informatique et
> Libertés », à l’obligation légale de recueil préalable du consentement de l’internaute.

> Afin de se limiter à ce qui est strictement nécessaire à la fourniture du service, la Commission souligne que ces
> traceurs doivent avoir une finalité strictement limitée à la seule mesure de l’audience sur le site ou l’application pour
> le compte exclusif de l’éditeur. Ces traceurs ne doivent notamment pas permettre le suivi global de la navigation de la
> personne utilisant différentes applications ou naviguant sur différents sites web. De même, ces traceurs doivent
> uniquement servir à produire des données statistiques anonymes, et les données à caractère personnel collectées ne peuvent
> être recoupées avec d’autres traitements ni transmises à des tiers, ces différentes opérations n’étant pas non plus
> nécessaires au fonctionnement du service.

In English: trackers used only to measure the audience of the site or app are strictly necessary for its running, so they
need no prior consent under French law. They must serve only that, for the publisher alone, follow nobody across sites or
apps, and produce only anonymous statistics, with nothing matched or passed on.

Reading: France exempts what the CNPD's note does not (CN4). It shows that the two authorities differ. It does not move
the answer for Portugal.

### What a plain request is, in other authorities' words: persuasive only

**CN17. The German conference (DSK), "Orientierungshilfe Telemedien 2021", version 1.1, December 2022, paragraph 21, two
sentences in a row. No longer in force: CN12 replaced it.**
https://www.datenschutzkonferenz-online.de/media/oh/20221130_OH_Telemedien_2021_Version_1_1.pdf

> Ein Zugriff setzt eine gezielte und nicht durch die Endnutzer:innen veranlasste Übermittlung der Browser-Informationen
> voraus. Werden ausschließlich Informationen, wie Browser- oder Header-Informationen, verarbeitet, die zwangsläufig oder
> aufgrund von (Browser-)Einstellungen des Endgerätes beim Aufruf eines Telemediendienstes übermittelt werden, ist dies
> nicht als „Zugriff auf Informationen, die bereits in der Endeinrichtung gespeichert sind“, zu werten.

In English: an access needs a targeted sending of browser information that the user did not cause. If only information is
processed that is sent necessarily, or by the device's own settings, when a service is opened, that is not an "access to
information already stored in the device".

Reading: its list of such information holds "die Adresse der aufgerufenen Website (URL)", the address of the page opened.
The same words stand in version 1.0 of 20 December 2021. The next paragraph calls it an access when a script actively
reads such things.

**CN18. The data protection authority of Baden-Württemberg, "FAQ zu Cookies und Tracking", version 2.0.1, March 2022,
A 3.1 a), one sentence and three in a row.** The page says that a revised version is being written.
https://www.baden-wuerttemberg.datenschutz.de/faq-zu-cookies-und-tracking-2/

> Unter § 25 TTDSG fällt nur ein „Zugriff“ auf Informationen, wenn dieser zielgerichtet erfolgt.

> Der Server hat (anders als bei einem Cookie) keine Informationen als Wiedererkennungsmerkmal des Nutzenden auf dessen
> Endgerät gespeichert und er greift auch nicht auf Informationen „zu“ (oder initiiert einen Zugriff). Die Informationen
> wurden ohne Zutun des Anbieters des Telemediendienstes an ihn gesandt. Dieses Vorgehen wird demnach nicht vom § 25 TTDSG
> erfasst.

In English: only a targeted access falls under the German rule. The server has stored nothing to know the person again
and does not reach for information. The information was sent without the provider doing anything, so the rule does not
cover it.

**CN20. Germany's federal authority (BfDI), the page on the analysis of log files, three sentences in a row, two in a
row and one.** The page has no date. Its wording was changed after 7 February 2026, the day of the Internet Archive's
copy, and it cites the EDPB's revised guidelines. So it is later than version 2.0 of these, unlike CN17 and CN18.
https://www.bfdi.bund.de/DE/Buerger/Inhalte/Telemedien/LogFile_Analyse.html

> Diese Übermittlung von auf den Endeinrichtungen der Nutzenden befindlichen Daten ist nur dann nicht als
> einwilligungsbedürftiger Zugriff i.S.d. § 25 Abs. 1 TDDDG zu werten, wenn die Übermittlung ausschließlich der Darstellung
> des ausdrücklich von den jeweiligen Nutzenden gewünschten digitalen Dienstes (der Webseite) i. S. d. § 25 Abs. 2 Nr. 2
> TDDDG dient. Ruft die nutzende Person eine Webseite auf und der Anbieter des digitalen Dienstes liefert nur den
> angeforderten Basisdienst aus, sind diese Datenübermittlungen ohne die vorherige Erhebung einer Einwilligung möglich.
> Die überarbeiteten Leitlinien des EDSA zu Art. 5 Abs. 3 ePrivacy-RL sehen hierzu ebenfalls keine Erhebung der
> Einwilligung vor.

> Anders sieht dies aus, wenn die Übermittlungen gerade nicht dazu dienen und technisch notwendig sind, um den von
> Nutzenden ausdrücklich gewünschten digitalen Dienst zu erbringen. Dies ist beispielsweise der Fall beim Einsatz von
> Analysetools oder Zählpixeln.

> Bei weiteren Verarbeitungen der Daten aus den Logfiles, wie beispielsweise die Verarbeitung zum Zwecke „Optimierung der
> Webseite“ liegt regelmäßig eine Veränderung des Zwecks vor.

In English: what a request carries from the device is an access that needs consent, unless it serves only to show the
page the person expressly asked for (§ 25(2) no. 2 TDDDG, the German form of the second exception in CN1). If the
provider delivers only that page, no consent is needed, and the EDPB's revised guidelines ask for none either. It is
different where the sending does not serve that and is not technically necessary for it, as with analysis tools or
counting pixels. To process the log files further, for example to improve the site, is regularly a change of purpose.

Reading: this cuts both ways. Against us: it treats a request as an access and lets it pass by the exception, and it
puts analysis tools and counting pixels outside that exception, so they need consent. For us: no such tool or pixel is
used here, a page's request goes out only to show the page, and the later use of what arrived is treated as a new
purpose under the rules on personal data, not as a new access to the device. The same authority says that last point
outright in CN23.

**CN23. The same authority (BfDI), the page on the analysis tool Matomo, one sentence and two in a row.** The page has
no date. The last sentence is not in the Internet Archive's copy of 26 August 2025, so it is newer than that.
https://www.bfdi.bund.de/DE/Fachthemen/Inhalte/Telemedien/Matomo.html

> Diese Daten waren zuvor in der Endeinrichtung vorgehalten, so dass deren Übertragung an den Webserver im Regelfall als
> Zugriff im Sinne des § 25 Abs. 1 TDDDG zu werten ist.

> Es liegt demnach eine Lösung vor, welche ohne die oben dargestellten, zusätzlichen Speicherungen in der und Zugriffe
> auf die Endeinrichtung Analysen ermöglicht. Der Anwendungsbereich des TDDDG ist bei ausschließlicher Nutzung der
> notwendigerweise angefallenen Daten aus den Serverlogs entsprechend nicht eröffnet.

In English: these data, the internet address and what the header holds among them, were in the device before, so sending
them to the web server is as a rule an access. But there is a way to analyse without the further storing and accesses
described above: where only the data that necessarily arrived in the server's logs is used, the TDDDG, the German act
with the device rule, does not apply.

Reading: of the texts read, this is the closest to our count, and it is for us. The first sending is an access that the
exception covers, and the later use of what arrived is a matter for the rules on personal data alone. It has limits. It
speaks of data that arise only to supply the website, and the same page says that sending data in order to use an
analysis tool is not covered by the exception. So it does not help a request that is sent only to be counted. It is
addressed to the bodies this authority supervises, and it binds nobody here.

**CN21. The French authority (CNIL), recommendation on tracking pixels in e-mails, 12 March 2026, p. 3, part of a
sentence.** https://www.cnil.fr/sites/default/files/2026-04/recommandation-pixels_de_suivi.pdf

> leur collecte, par le serveur hébergeant l’image, constitue une opération de lecture sur le terminal de l’utilisateur

In English: their collection by the server that holds the image is a reading on the user's device.

Reading: "their" is what the request for the pixel carries, the pixel's identifier and the internet address among it. It
is said of a pixel put into an e-mail, not of a page a person opens.

### What is proposed in the European Union, and is not law

**CN14. European Commission, proposal COM(2025) 837 of 19 November 2025, new Article 88a(3) of the GDPR, opening words and
point (c); and Article 5, point 2, the sentence added to Directive 2002/58/EC, Art. 5(3).**
https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52025PC0837

> Storing of personal data, or gaining of access to personal data already stored, in the terminal equipment of a natural
> person without consent, and subsequent processing, shall be lawful to the extent it is necessary for any of the
> following:

> creating aggregated information about the usage of an online service to measure the audience of such a service, where it
> is carried out by the controller of that online service solely for its own use;

> This paragraph shall not apply if the subscriber or user is a natural person, and the information stored or accessed
> constitutes or leads to the processing of personal data.

Reading: the exception is for personal data. What is not personal data stays under today's rule, CN1.

**CN15. Council of the European Union, mandate for negotiations, document 14756/26 of 22 October 2026: recital 44d, first
three sentences (p. 46), and the new second subparagraph of Directive 2002/58/EC, Art. 5(3), opening words and the first
part of point c) (p. 156 and 157).** https://data.consilium.europa.eu/doc/document/ST-14756-2026-INIT/en/pdf

> In order to improve their services, providers of online services should be able to gain information about the use of their
> service on an aggregated level without analysing individual subscriber or user behaviour. To enable this, measuring the
> audience of an online service by creating anonymous aggregated information about the usage of an online service, where it
> is carried out by the provider of that online service, or by a provider acting on their behalf should not require consent.
> The aggregated data used for such measurement should not relate to a specific data subject and should therefore be
> anonymous.

> Storing of information, or gaining of access to information already stored, in the terminal equipment of a subscriber or
> user without consent, and subsequent processing of personal data for the same purpose, shall be lawful to the extent it
> is solely related to and strictly necessary for the following purposes:

> Creating anonymous aggregated information about the usage of an online service to measure the audience of that service,
> provided that it is carried out by the provider of the service requested by the subscriber or user, or by a third party on
> behalf of that provider

Reading: the Council would write the exception into Directive 2002/58/EC itself and not into the GDPR. Point c) goes on
with a condition that the data is not "processed for another purpose, shared with third parties or combined with data from
third parties". In the copy's text, struck words are mixed into that part, and the pages were not checked by eye. A
Portuguese act would still be needed: "Member States shall adopt and publish, by [24 months after the adoption of this
Regulation] the laws, regulations and administrative provisions necessary to comply with Article 5(3)" (p. 158). The
Commission's Article 88a would apply by itself, six months after the regulation enters into force (its paragraph 5).

**CN19. EDPB and European Data Protection Supervisor, Joint Opinion 2/2026 on that proposal, 10 February 2026, footnote
103, last sentence (p. 30), and paragraph 97, part of point i.** Not binding.
https://www.edpb.europa.eu/system/files/2026-02/edpb_edps_jointopinion_202602_digitalomnibus_en.pdf

> No such exceptions are provided under Article 5(3) ePrivacy Directive.

> the processing of personal data under the GDPR and EUDPR might be able to rely on an exception to consent (pursuant to
> Article 88a (3) GDPR), while consent would be necessary under the ePrivacy Directive for the processing of non-personal
> data

Reading: "such exceptions" are the two the proposal would add, for audience measurement and for security. So today's rule
has no exception for a service's own audience figures. The second quote says what CN14's added sentence does to
information that is not personal data.

**CN16. European Parliament, Legislative Observatory, procedure 2025/0360(COD), the line "Status".**
https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360(COD)

> Awaiting committee decision

Reading: on 29 December 2026 the proposal was not adopted. The committees responsible (ITRE and LIBE) had not decided. Two
others, JURI and IMCO, had given their opinions in November 2026. So today's rule is CN1 and CN2, and the exception for a
service's own audience figures is a proposal by one institution and the opening position of another.

## Where the texts end and this file begins

Everything in this section is our own reading.

### Question 1

**For "no access".**

- The rule is about information stored in the device (CN1, CN2). For a page's count nothing is stored there and nothing is
  read there.
- An access usually means that somebody instructs the device to send something back (CN7). The count gives no instruction.
  The person opens the page, the browser asks for it, and the request is the same with the count or without it.
- The pixel's request "would otherwise not have occurred", and the tracked link carries something "not relevant in terms of
  resource identification" (CN10). A page's own path is only what is needed to find the page.
- The German authorities describe adding one to a page's counter as the plain form of counting, and set it apart from
  tools that collect more about people (CN12). Two of them say that what a request necessarily sends is no access (CN17,
  CN18). A third says that the device rule does not reach an analysis that uses only what necessarily arrived in the
  server's logs (CN23).

**Against.**

- The EDPB names "the tracking of resource identifiers" as something that can lead to the rule (CN8), and a path is one.
  Read with its sentence, this is about headers, caching and other functions of the protocol. That last group is open, so
  the text does not stop at the ones it names. For the narrow reading: the footnote at "ETag" calls it "an identifier that
  allows to do conditional request based on the validity of the cached client data" (footnote 25), so "resource
  identifiers" may mean ETags. That is our inference.
- That the person opens the page, and that the count sends no instruction, does not settle it. The protection "is not
  dependant on whether the user set up the means of access (for example if they initiated the electronic communication)"
  (paragraph 20, L1.q5). And "the fact that the receiving entity might not be the entity instructing the sending of
  information does not preclude the application of Article 5(3) ePD" (paragraph 42, L1.q14). CN8 goes on from there with
  "In the same manner".
- "Stored information" is wide: "information already existing on the terminal equipment, regardless of the source or nature
  of this information" (paragraph 39).
- One authority treats what any request carries as an access that passes only by the exception (CN20, CN23), although it
  is for us on the later use of what arrived (CN23). Another calls the collecting of what a pixel's request carries a
  reading on the device (CN21). Neither speaks of a page's own path.
- If the count were an access, no exception would save it. Counting for the owner is not what the visitor asked for (CN11),
  today's rule has no exception for a service's own audience figures (CN19), and the CNPD is strict on analytics (CN4). So
  all of it rests on the first step.
- The EDPB says that a link sent to the device is stored there, if only in the cache (CN10). Read widely, that covers every
  page. We read it with its paragraph: it is said of tracking links and pixels.

**Where the two reads differ.** The first read graded the two answer links as the opens of any page, and the keeping of
the time as strictly necessary. The second read graded both open. The passages carry the second read, and the table above
follows it. On the opens of a page both reads agree: our own reading, and no more.

**The two answer links.** The person chooses one and opens a page. Its path names that page and nothing is appended, so it
carries no "identifier which is not relevant in terms of resource identification" (CN10). Two things go against it. The
page exists only to be counted, so the third point above does not hold here: this is a communication "which would
otherwise not have occurred" (CN10). And "the fact that information is being entered by the user would not preclude the
application of Article 5(3) ePD with regards to storage, as this information is stored temporarily on the terminal
equipment before being collected" (paragraph 62). For it: the person sends the answer by a click, not "automatically"
(CN10). If it were an access, the second exception could cover it where the words beside the links say that the answer is
counted. WP 194 exempts cookies for a person's input as "clearly needed to provide an information service explicitly
requested by the user" and "tied to a user’s action (such as clicking on a button or filling a form)" (section 3.1);
carrying that over is our inference. All of this holds only while nothing more is appended to the link, no script sends
the answer, and the device keeps no note of it.

**The requests a script sends, for a coin's closes and for the day's prices.** These are open, and here are both sides. A
script sends them, which is the EDPB's form of an instruction (CN7), and the server that receives need not be the one
that instructs (paragraph 42). Whether the app's request is sent depends on what the device already holds. For the
prices themselves the request is strictly necessary for a service the person asked for, on our reading (CN1, CN2).
Against counting it: information used for two purposes is exempt only if both are (CN11), and that a request came at all
tells the server a little about what the device holds (CN9). For counting it: the request goes out for the prices alone,
at the same address and at the same moment as it would without a count. Nothing further is taken from the device, and
the number is made at the server from what arrived. CN23 is on this side too, if fetching the prices is part of
supplying the service; that step is ours. We find the second side stronger. No text read decides it.

Until it is settled, the default of `docs/LEGAL.md` §9 fits: count by the method, the path and the UTC day and nothing
else of the request, tell of the count in the privacy notice, and never say that the law exempts it. The app's part is
not built yet. The public page's part runs until that page goes, which is planned for 28 February 2027, so it is the
owner's to weigh now.

### Question 2

**Why the time may be kept, and why that is open.** It limits how often the app asks. WP 194 has two tests for the second
exception: "A cookie is necessary to provide a specific functionality to the user (or subscriber): if cookies are
disabled, the functionality will not be available", and the user has explicitly requested that functionality (section 2.2,
R4.q11). It asks what is strictly necessary "from the point of view of the user, not the service provider" (section 5).
Without the time the prices would still come; the app would only ask more often. We read the limit as part of fetching
the prices, but no text read settles it.

**Why it should not decide what is counted.**

1. The time is information stored in the device (CN1). The EDPB lets an app use it freely "as long as the information does
   not leave the device" (CN9).
2. With two addresses, the choice of the address tells the server whether this device has already had an answer today. That
   is "any derivation of this information" (CN9), and our own script sends it (CN7). No identifier is needed for that: the
   rule covers any information (L1.q4).
3. The prices do not need this choice. Both addresses can give the same file, and the second one exists only so that the
   count stays at one per device and day. So the purpose of this use is the count alone.
4. Counting for the owner is not an exempt purpose (CN11, CN4), and a stored thing with two purposes needs both to be
   exempt (CN11). Today's rule has no exception for it either (CN19). If the time is needed anyway, that answers for
   keeping it. It does not answer for this second use.

**What speaks for allowing it.** The time is there in any case, what is sent is one yes or no about a day, nobody can be
recognised by it, and the result is a total. France would probably exempt it (CN13). The Council's text would too, if it
becomes law and on its conditions (CN15). The Commission's would not, by its words: its exception is for personal data
(CN14), and what is not personal data stays under today's rule, as the EDPB and the Supervisor point out (CN19). The EDPB's
guidelines do not address the exceptions; they are to be judged case by case, with the national law and the national
authority's guidance (CN6). None of this is Portuguese law today.

**What would avoid the question.** These are choices for the session that builds the request, not findings:

- One address for every request, and the server counts one only when the file it sends back already holds yesterday's
  close. This is the default since 29 December 2026 (ADR-0072, corrections of that day), and that it avoids the question
  is our own reading. The app asks when it is opened and its newest close is older than yesterday's, at most once an
  hour, and it stops for that day (UTC) once it has yesterday's close. The server knows from its own file and the day
  whether to count, and it reads nothing more of the request than the method and the path. The device does exactly what
  it does when every request is counted; only the server's choice differs. So what is left is the open part of question
  1, as in the next choice.
  The number is then devices: each counts once a day at most, but for rare cases such as an answer lost on the way, a
  second browser, deleted data or a wrong clock. It misses a device that was opened only before yesterday's close was
  out, and every open of a day on which it never came. A day on which it came after 12:00 UTC, or not at all, is left
  out of the average (`docs/PRODUCT.md` §8). It holds on three conditions: the app asks only as the prices need, never
  so that the count comes out right; the app and the server test for the same close on the same day; and the privacy
  notice says that the number stands for devices.
  The strongest objection: the number means devices only because each one keeps a close and stops asking, so every
  counted request says that this device did not have yesterday's close until then, and an authority that looks at the
  purpose could see in the kept close a mark for "counted today", and in this choice the two addresses moved to the
  server (CN8, CN9, CN11).
- One address for every request, and each request counted. The number is then requests and not devices: an app that is
  opened before the morning's closes are published asks more than once that day (ADR-0072 item 18). It can be read as a
  trend, as the page opens are. What is left is the open part of question 1.
- No count of the app's requests.
- Consent asked first, and the two addresses only for those who gave it.

### What it would cost to be wrong

If a count were an access without consent, it would be an administrative offence and not a crime: EUR 1,500 to 25,000
for a person and EUR 5,000 to 5,000,000 for a legal person, with both limits halved for negligence (CN22). Whether a
count that goes on after its risk was weighed in writing would still be negligence is open. The CNPD would have to send
a notice first, with at least 10 days to answer and to stop, and that does not rule out a fine. It could also order that
the count stops, and then the figures end. If an order is not followed, a daily payment of EUR 500 to 100,000 can come
on top, for at most 30 days and EUR 3,000,000 (CN22).

No case was found in which the CNPD, or another authority read here, fined a site for counting requests at its own
server by their path. That none was found is not proof that there is none.

## Not established

- **Guidance of the CNPD on audience measurement: not found.** Searched on 29 December 2026 at https://www.cnpd.pt: the page
  of guidance and recommendations and its list of guidelines (1/2018, 1/2019, 2/2019, 1/2022 and 1/2023, none on cookies);
  the history of decisions, filtered to guidelines, 2019 to 2026; the site search for "cookies", "audiência" (no result)
  and "testemunhos de conexão"; the plans of 2021 to 2027, of 2024 to 2026 and of 2027 to 2029; the reports for 2019 to
  2025; and a news item of 13 November 2025 on a talk about cookies. The plan for 2024 is a scan, and its pages 6 to 14,
  with the list of actions, were read as pictures.
- **It has been asked for.** A trade association's
  [contribution to the consultation](https://www.cnpd.pt/media/gu1nyjdy/amd_contributos_consulta-publica-cnpd.pdf) on the
  plan for 2027 to 2029 asks for guidance that tells apart "finalidades estritamente necessárias, medição agregada de
  audiência, analíticas próprias, publicidade personalizada" (point 4.2 (b), p. 7: strictly necessary purposes, aggregated
  audience measurement, a site's own analytics, personalised advertising). The CNPD's
  [report on the consultation](https://www.cnpd.pt/media/rvhfkpsj/cnpd_relat%C3%B3rio-da-consulta-p%C3%BAblica-do-plano-trienio_2027_2029.pdf),
  approved on 13 July 2026, lists the request, "orientações sobre cookies, pixels, analíticas, publicidade comportamental e
  tecnologias de rastreamento" (p. 13), and decides to "Incorporar, a todo o tempo, as sugestões enviadas pela AMD
  nomeadamente as referências ao desenvolvimento de Guias práticos, orientações, templates e outros instrumentos
  orientadores" (p. 16: to take in the association's suggestions at any time, practical guides among them). It gives no
  day, and the plans for 2027 and for 2027 to 2029 do not name cookies.
- **Not read:** the CNPD's report on the consultation about its plan for 2024 to 2026, a scan without text.
- "CNPD" is also the short name of Luxembourg's authority. Pages that tell of a CNPD exemption for analytics mean that
  one: its [page on
  cookies](https://cnpd.public.lu/fr/dossiers-thematiques/cookies0/cookies/principes-applicables.html) says that
  consent is needed for statistics, "Oui, sauf exceptions", and that some analytics cookies may be exempt on conditions.
- **Portuguese rulings: not established.** Four databases at www.dgsi.pt (the Supreme Court, the courts of appeal of Lisbon
  and Porto, the southern administrative court) refused the request with an "Access Denied" page. The search portal of the
  judiciary's council gave no results without running its scripts. A web search found no ruling on this question.
- **The EU's own courts:** no ruling on a count at the server was found. Neither this search nor the one of the earlier
  read was exhaustive.
- **Every act since 2022, one by one: not read.** That arts 5.º and 14.º of Lei n.º 41/2004 stand as they were
  republished in 2012 rests on the journal's list of changes and on its consolidated text, which has no legal value
  (CN3).
- **The Council's pages** (CN15) were read as text and not by eye.
- Whether the counts touch the GDPR was not asked here.

## What would change the answer

- A guideline or a decision of the CNPD on audience measurement, or its answer to a written question. The EDPB asks that the
  national authority's guidance be taken into account when an exemption is judged (CN6). The CNPD said in July 2026 that it
  takes in suggestions for practical guidance, so its list wants a new look before each opening.
- A ruling of a Portuguese court or of the Court of Justice on what "gaining of access" means for a plain request.
- The adoption of the proposal in the Council's form, with its exception for a service's own audience figures, and then the
  Portuguese act that brings it in (CN15). That would probably allow question 2 as well, on the conditions then in force.
  The places to look are the procedure file (CN16), the Official Journal and the Diário da República.
- A change in what the count reads. A header, a query, a cookie, anything added to a link, or a script that sends a request
  only to be counted takes the count out of this reading.

If a later read puts the count inside the rule, the count stops (`docs/LEGAL.md` §9).

## What this adds to earlier reads

- `docs/research/legal-measurement-2026-12.md` named the CNPD's guidance on audience measurement as the next text to read.
  There is none to read. The same file left open whether counting a request by its own path alone is an access. This file
  answers with a reading, not with a text that settles it.
- Paragraph 53 (CN9) is new and decides question 2 together with paragraph 44, which the earlier reads hold as R4.q7.
  Paragraphs 50 and 51 (CN10) give the EDPB's finding on pixels and links, which
  `docs/research/legal-measurement-2026-12.md` listed as not established. They bear on question 1.

## The second read

ADR-0062 asks that a second agent fetches each source again. All reads are of 29 December 2026. The second agent
compared every quote with its own fresh copy by a script. CN20 and CN22 had their second read later that day, by another
agent and in the same way, and CN23 came out of it. The quotes without an id had theirs last, and their rows, at the end
of the table, say by whom.

### The verification table

| Ids | Claim | First read | Second read | Result |
|---|---|---|---|---|
| CN1 | The rule in force and its two exceptions | The Publications Office | The same | Found and read the same way |
| CN2 | The Portuguese rule | The official journal | The same | Found and read the same way |
| CN3 | The latest act that changed the Portuguese law leaves art. 5.º alone | A facsimile on a regional government's site | The official journal, the same file | Found and read the same way. The address is now the journal's |
| CN4 | The CNPD asks for consent for analytics cookies and was drafting guidelines | The CNPD's note | The same | Found and read the same way |
| CN5 | The guideline on cookies was not approved | The CNPD's report | The same | Found and read otherwise: the CNPD does not point at the EDPB's text in place of its own |
| CN6 | The EDPB leaves the exceptions to the national rule and authority | The EDPB's guidelines | The same | Found and read otherwise: they do not address the exceptions, and guidance is one thing to take into account |
| CN7 | An access usually means instructions, and a script counts as one | The same | The same | Found and read the same way |
| CN8 | Tracking of resource identifiers can lead to the rule | The same | The same | Found and read otherwise: the list of mechanisms is open |
| CN9 | What a device derives and sends back is an access | The same | The same | Found and read otherwise: paragraph 44 itself has both halves |
| CN10 | An added identifier brings a link or a pixel inside | The same | The same | Found and read the same way. "Would otherwise not have occurred" goes against the two answer pages |
| CN11 | Several purposes each need an exemption; a site's own analytics has none | The Working Party's opinion | The same | Found. The two tests of section 2.2 and the point of view of the user in section 5 were left out |
| CN12 | A plain counter adds one per page | The German conference's paper | The same, and its versions 1.0 and 1.1 | Found. The sentence on third parties, and what the older versions said, were left out |
| CN13 | France exempts a publisher's own audience figures | The CNIL's guidelines | The same | Found and read the same way |
| CN14 | The Commission would exempt a service's own audience figures | The Publications Office | The same | Found. The sentence that keeps it to personal data was left out, and it changes what the proposal would allow |
| CN15 | The Council would exempt them in the directive | The Council's document | The same | Found. The operative words, and that a Portuguese act is needed, were left out |
| CN16 | The proposal is not adopted | The Parliament's file | The same | Found and read otherwise: two committees had given opinions |
| CN17, CN18, CN19, CN21 | What a request necessarily sends; no such exception today; a pixel in an e-mail | Named by the second agent, from its own copies | Fetched again and checked by the agent that made the corrections | Found |
| CN20 | A request is an access that passes only by the exception | By the agent that made the corrections | The same page, by a third agent. The error 403 that had stopped the second did not come back | Found and read the same way. The English left out half of the test, and what the same authority says of server logs was missing (CN23) |
| CN22 | What a breach of art. 5.º costs | By the agent that made the corrections, in the text of CN2 | The same, and the journal's consolidated text, by the third agent | Found and read the same way. The halved limits, the notice and the daily payment were left out |
| CN23 | An analysis that uses only what necessarily arrived in the server's logs is outside the device rule | Named by the third agent, from its own copy | Fetched again and checked by a fourth, which wrote it here | Found and read the same way. The page's sentence that the sending itself is as a rule an access was added |
| The trade association's contribution (no id) | It asks for guidance that tells audience measurement apart from other purposes | The copy on the CNPD's site | The same, by the reviewer of this file's branch | Found |
| The CNPD's report on the consultation, 13 July 2026 (no id) | It lists the request and takes in the suggestions | The CNPD's site | The same, by the reviewer of this file's branch | Found, both quotes |
| The page of Luxembourg's authority (no id) | Consent for statistics, with exceptions | The authority's site | The same page, last updated on 20 October 2021, by the agent that added these rows | Found and read the same way |
| Quotes in the running text from the sources of CN6 to CN13, CN15 and CN17 that stand under no id | What the paragraph around each says | The copies those ids were read from | Fresh copies, compared by a script by the agent that added these rows | Found |

### The corrections made after it

- "No text found says this in so many words, and none found says the opposite" was wrong. Two German texts say it (CN17,
  CN18), and one leans the other way (CN20).
- The public page's requests for a coin's closes are counted today and had been left out. They stand as open beside the
  app's.
- The two answer links went from our own reading to open, with both sides.
- Keeping the time went from our own reading to open, with the tests of WP 194.
- "Changes no answer" was wrong: the price page's answer changes, by the date alone.
- The two links start with the public site and not in April.
- Four points were added under "Against" in question 1: paragraphs 20 and 42, paragraph 39, the two authorities (CN20,
  CN21), and that today's rule has no such exception (CN19).
- The readings of CN5, CN8, CN9 and CN16 were rewritten, and CN11, CN12, CN14 and CN15 were completed.
- The Commission's text would not allow question 2, by its words; the Council's would, and only after a Portuguese act.
- What it would cost to be wrong has its own heading, with the fine (CN22).
- What the CNPD said in July 2026 about guidance it was asked for is told with its words.
- "What this adds" credits paragraph 44 to the earlier read that holds it.
- After the second read of CN20 and CN22: the federal authority stands on both sides (CN20, CN23); the English of CN20
  has the whole test; the cost has the halved limits, the notice and the daily payment (CN22); and the journal's own
  consolidated text was read, so CN3 no longer rests on a secondary source.
- The quotes that stand under no id had no row in the table. They were looked up again and have one now.
