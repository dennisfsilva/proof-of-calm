# Whether the counts at the server need consent, 2026-12-29

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked or read it. Nothing
here is a rule. The open item this file reads for is in `docs/LEGAL.md` §9, "The counts at the server (L1)". This file is
dated and never edited; a later read is a new file.

It builds on two earlier reads and does not repeat them: `docs/research/legal-measurement-2026-12.md` (passages L1.q1 to
L1.q14) and `docs/research/legal-reads-2026-12.md` (R4.q12, R4.q13).

## What is counted

The server adds one to a number per page path and UTC day when a page is requested. It reads the method, the path and
the day and nothing else: no address, header, cookie or query. It adds nothing to the device and changes no answer
(ADR-0063). From April the app's request for the day's prices is to be counted too, and so is each of the two links, Yes
and No, that answer one question (ADR-0070 item 7, ADR-0072 item 18 with its entry of 2026-12-28).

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
no consent under this rule and the count does not have to stop. No text found says this in so many words, and none found
says the opposite. The one part that is less sure is the app's own request for prices, which a script sends.

**Question 2.** On our reading, no, not without consent. Storing the time and using it to ask less often serves what the
person asked for. Using it to choose between an address that is counted and one that is not sends something worked out from
the stored time to the server, only for our count. That is an access, and neither exception covers it.

| What is counted | Is consent needed? | Grade | Main passages |
|---|---|---|---|
| Opens of a page, by its own path | No | Our own reading | CN7, CN10, CN12 |
| Opens of the two answer pages, each a page of its own, with nothing added to the link | No | Our own reading | CN10, CN12 |
| The app's requests for prices, all at one address, each one counted | Leans to no | Open | CN1, CN7 against CN9, CN11 |
| The app's requests at two addresses, where the kept time picks the one that is counted | Yes | Our own reading | CN7, CN9, CN11 |

## The evidence

All passages were read on 29 December 2026. Each quote is whole sentences, word for word, checked by a script against a
saved copy with only the white space normalised. Three things were taken out of the copies before the check: the numbers
of footnotes that stand against a word, the hyphens at line ends, and the page foot with its footnotes where a sentence
runs over a page. "In English" and "Reading" are this file's own words, not the source's.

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

**CN3. Lei n.º 16/2022, art. 3.º, opening sentence.** Diário da República, 1.ª série, n.º 157, 16 August 2022, read in a
facsimile on a regional government's site.
https://www.madeira.gov.pt//Portals/35/Users/116/72/372/lei%2016.2022.pdf

> Os artigos 7.º e 10.º da Lei n.º 41/2004, de 18 de agosto, passam a ter a seguinte redação:

In English: articles 7 and 10 of Lei n.º 41/2004 are given the following wording.

Reading: this is the latest act that the consolidated text at the Lisbon public prosecutor's office lists as changing
Lei n.º 41/2004, and it leaves art. 5.º alone. That list is a secondary source. No later change was found.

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

Reading: until the CNPD writes its own, it points at the EDPB's text. That is why CN6 to CN10 weigh most here.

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

Reading: "those mechanisms" are headers, caching and cookies. The count relies on none of them. But the path is a resource's
identifier, and the paragraph does not say what "tracking" one means. The words "can lead" leave it to the case.

**CN9. Paragraph 44, last sentence, and paragraph 53, whole.**

> The use of such information by an application would not constitute a ‘gaining of access to information already stored’ in
> the meaning of Article 5(3) ePD as long as the information does not leave the device, but when this information or any
> derivation of this information is accessed, Article 5(3) ePD would apply.

> If at any point and for example in the client-side code, the processed information is made available to a third-party, for
> example sent back over the network to a server, such an operation (instructed by the entity producing the client-side code
> distributed on the user terminal equipment) would constitute a ‘gaining of access to information already stored’. The
> fact that this information is being produced locally does not preclude the application of Article 5(3) ePD.

Reading: "such information" in paragraph 44 is information that a program or a browser stores or makes inside the device;
local storage is among its examples. The first sentence speaks of what stays there, the second of what is sent.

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
they are limited to the site's own totals, explained, and can be refused. That is about risk; it adds no exception. The
opinion speaks of cookies. We carry its rule on several purposes over to a time kept in the app's own storage.

**CN12. Persuasive only: the conference of the German data protection authorities (DSK), "Orientierungshilfe Digitale
Dienste", version 1.2, November 2024, paragraph 88, two sentences in a row, and paragraph 90, one sentence.**
https://www.datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf

> Übertragen auf den Webseitenkontext entsprechen Einschaltquoten einer reinen Zählung, wie häufig eine Webseite aufgerufen
> wird (page impression). Dafür reicht es aus, bei jedem Abruf einer Seite den Zähler für diese Seite um Eins zu erhöhen,
> auf der Basis von Logfiles ohne personenbezogene Daten die Zahl der jeweiligen Seitenabrufe zu ermitteln oder ein
> einfaches Zählpixel (des direkt aufgerufenen digitalen Dienstes) auf der Webseite zu implementieren, durch das keine
> weiteren Nutzerdaten erfasst werden.

> Selbst die einfache Messung von Besucherzahlen ist daher nicht per se als Bestandteil des Basisdienstes einzustufen,
> sondern abhängig vom jeweils konkret verfolgten Zweck.

In English: carried over to websites, viewing figures correspond to a pure count of how often a page is opened. For that
it is enough to add one to the counter of a page each time it is requested, to work the number out from log files without
personal data, or to use a simple counting pixel of the service itself that collects no further data. But even a simple
measurement of visitor numbers is not by itself part of the basic service; it depends on the purpose.

Reading: the first quote describes a counter like ours. The paper does not say there that it is outside the rule, and
paragraph 89 says a statement on consent is possible only for an exactly defined set-up and purpose. The second quote
bears on the exception, not on whether there is an access.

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

### What is proposed in the European Union, and is not law

**CN14. European Commission, proposal COM(2025) 837 of 19 November 2025, new Article 88a(3) of the GDPR, opening words and
point (c).** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52025PC0837

> Storing of personal data, or gaining of access to personal data already stored, in the terminal equipment of a natural
> person without consent, and subsequent processing, shall be lawful to the extent it is necessary for any of the
> following:

> creating aggregated information about the usage of an online service to measure the audience of such a service, where it
> is carried out by the controller of that online service solely for its own use;

**CN15. Council of the European Union, mandate for negotiations, document 14756/26 of 22 October 2026, recital 44d, first
two sentences (p. 46).** https://data.consilium.europa.eu/doc/document/ST-14756-2026-INIT/en/pdf

> In order to improve their services, providers of online services should be able to gain information about the use of their
> service on an aggregated level without analysing individual subscriber or user behaviour. To enable this, measuring the
> audience of an online service by creating anonymous aggregated information about the usage of an online service, where it
> is carried out by the provider of that online service, or by a provider acting on their behalf should not require consent.

Reading: the Council would write the exception into Directive 2002/58/EC itself (p. 156 and 157) and not into the GDPR.

**CN16. European Parliament, Legislative Observatory, procedure 2025/0360(COD), the line "Status".**
https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360(COD)

> Awaiting committee decision

Reading: on 29 December 2026 the proposal was not adopted. The Parliament's committees had not voted. So today's rule is
CN1 and CN2, and the exception for a service's own audience figures is a proposal by one institution and the opening
position of another.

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
- The German authorities describe adding one to a page's counter as the plain form of counting, and set it apart from tools
  that collect more about people (CN12).

**Against.**

- The EDPB names "the tracking of resource identifiers" as something that can lead to the rule (CN8), and a path is one. Read
  with its sentence, this is about headers, caching and cookies. The text does not say that it is only about those.
- If the count were an access, no exception would save it. Counting for the owner is not what the visitor asked for (CN11),
  and the CNPD is strict on analytics (CN4). So all of it rests on the first step.
- The EDPB says that a link sent to the device is stored there, if only in the cache (CN10). Read widely, that covers every
  page. We read it with its paragraph: it is said of tracking links and pixels.

**The two answer links.** The person chooses one and opens a page. Its path says which page it is, and the page behind it
is one of its own. That the path also tells an answer does not make it an addition to the address in the sense of CN10.
This holds only while nothing more is appended to the link, no script sends the answer, and the device keeps no note of it.

**The app's request for prices.** This one is open, and here are both sides. The app's script sends it, which is the EDPB's
form of an instruction (CN7), and whether it is sent depends on what the device already holds. For the prices themselves
that is strictly necessary for a service the person asked for (CN1, CN2). Against counting it: information used for two
purposes is exempt only if both are (CN11), and that a request came at all tells the server a little about what the device
holds (CN9). For counting it: the request goes out for the prices alone, at the same address and at the same moment as it
would without a count. Nothing further is taken from the device, and the number is made at the server from what arrived.
We find the second side stronger. No text read decides it.

Until it is settled, the default of `docs/LEGAL.md` §9 fits: count by the method, the path and the UTC day and nothing
else, tell of the count in the privacy notice, and never say that the law exempts it. This part is not built yet and
starts in April at the earliest, so the owner can weigh it first.

### Question 2

**Why the time may be kept.** It limits how often the app asks. That is part of fetching prices, which the person asked
for, so we read it as strictly necessary (CN1, CN2).

**Why it should not decide what is counted.**

1. The time is information stored in the device (CN1). The EDPB lets an app use it freely "as long as the information does
   not leave the device" (CN9).
2. With two addresses, the choice of the address tells the server whether this device has already had an answer today. That
   is "any derivation of this information" (CN9), and our own script sends it (CN7). No identifier is needed for that: the
   rule covers any information (L1.q4).
3. The prices do not need this choice. Both addresses can give the same file, and the second one exists only so that the
   count stays at one per device and day. So the purpose of this use is the count alone.
4. Counting for the owner is not an exempt purpose (CN11, CN4), and a stored thing with two purposes needs both to be
   exempt (CN11). That the time is needed anyway answers for keeping it. It does not answer for this second use.

**What speaks for allowing it.** The time is there in any case, what is sent is one yes or no about a day, nobody can be
recognised by it, and the result is a total. France would probably exempt it (CN13), and the exception proposed in the
European Union would too, if it becomes law (CN14, CN15). The EDPB does not judge the exceptions and leaves them to the
national authorities (CN6). None of this is Portuguese law today.

**What would avoid the question.** These are choices for the session that builds the request, not findings:

- One address for every request, and each request counted. The number is then requests and not devices: an app that is
  opened before the morning's closes are published asks more than once that day (ADR-0072 item 18). It can be read as a
  trend, as the page opens are. What is left is the open part of question 1.
- No count of the app's requests.
- Consent asked first, and the two addresses only for those who gave it.

## Not established

- **Guidance of the CNPD on audience measurement: not found.** Searched on 29 December 2026 at https://www.cnpd.pt: the page
  of guidance and recommendations and its list of guidelines (1/2018, 1/2019, 2/2019, 1/2022 and 1/2023, none on cookies);
  the history of decisions, filtered to guidelines, 2019 to 2026; the site search for "cookies", "audiência" (no result)
  and "testemunhos de conexão"; the plans of 2021 to 2027, of 2024 to 2026 and of 2027 to 2029; the reports for 2019 to
  2025; and a news item of 13 November 2025 on a talk about cookies. The plan for 2024 is a scan, and its pages 6 to 14,
  with the list of actions, were read as pictures. A trade association's contribution to the consultation
  on the plan for 2027 to 2029 still asks the CNPD for guidance that sets aggregated audience measurement apart from other
  uses. That is a secondary sign that there is none.
- **Not read:** the CNPD's report on the consultation about its plan for 2024 to 2026, a scan without text.
- "CNPD" is also the short name of Luxembourg's authority. Pages that tell of a CNPD exemption for analytics mean that one.
- **Portuguese rulings: not established.** Four databases at www.dgsi.pt (the Supreme Court, the courts of appeal of Lisbon
  and Porto, the southern administrative court) refused the request with an "Access Denied" page. The search portal of the
  judiciary's council gave no results without running its scripts. A web search found no ruling on this question.
- **The EU's own courts:** no ruling on a count at the server was found. Neither this search nor the one of the earlier
  read was exhaustive.
- **Lei n.º 41/2004 as in force today.** The journal's own consolidated text could not be read, since its page runs on
  scripts. That art. 5.º has stood unchanged since 2012 rests on CN2, CN3 and a secondary consolidated text.
- Whether the counts touch the GDPR was not asked here.

## What would change the answer

- A guideline or a decision of the CNPD on audience measurement, or its answer to a written question. Under CN6 this
  weighs most.
- A ruling of a Portuguese court or of the Court of Justice on what "gaining of access" means for a plain request.
- The adoption of the proposal with its exception for a service's own audience figures. That would probably allow question 2
  as well, on the conditions then in force. The place to look is the procedure file (CN16) and then the Official Journal.
- A change in what the count reads. A header, a query, a cookie, anything added to a link, or a script that sends a request
  only to be counted takes the count out of this reading.

If a later read puts the count inside the rule, the count stops (`docs/LEGAL.md` §9).

## What this adds to earlier reads

- `docs/research/legal-measurement-2026-12.md` named the CNPD's guidance on audience measurement as the next text to read.
  There is none to read. The same file left open whether counting a request by its own path alone is an access. This file
  answers with a reading, not with a text that settles it.
- Paragraphs 44, 51 and 53 of the EDPB's guidelines (CN9, CN10) decide question 2. The earlier list of passages on
  measurement does not hold them.

## The second read

ADR-0062 asks that a second agent fetches each source again. The second reader fills this table.

| Ids | Claim | First read | Second read | Result |
|---|---|---|---|---|
