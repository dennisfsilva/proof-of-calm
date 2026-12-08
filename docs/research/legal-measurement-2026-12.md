# The measurement record's legal reads, 2026-12-08

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked
or read it. One research agent read the sources below on 2026-12-08 for the measurement record
(`docs/ROADMAP.md` M3, Done when 4): L1, whether a count made at the server on a plain first-party
request falls within Art. 5(3) of Directive 2002/58/EC and art. 5.º of Lei 41/2004; L2, what the
internet address the host receives is in the owner's hands, the item the "Not covered" list of
`docs/research/legal-reads-2026-12.md` cut to this record (its R4 quotes are named by id). A second
agent verifies each quoted source. A step on no quote says "inference"; what no quote settles goes
to `docs/LEGAL.md` §9 with a cautious default. Dated, never edited; a later read is a new file.

What is counted (the session plan of 2026-12-08): per UTC day, with no identifier, the GET loads of
six fixed door pages, a price page and a keep page the Keep button links to, and the requests for a
coin's price file, a static file the page fetches anyway; one counter increment a day in Upstash
Redis (EU, Frankfurt), made at the server beside the answer. Nothing is stored on or read from the
device for it, no script or cookie is added, and no address, header or anything typed is stored. The
opt-in monthly ping, built in M4, is one empty request a month.

## Sources

All read on 2026-12-08. EUR-Lex refused automated reads (WebFetch got an empty page, curl HTTP 202
with no body), so each EU text was read, as on 2026-12-07, from the Publications Office's repository
behind it, http://publications.europa.eu/resource/celex/<number>, with curl `-L` and the headers
`Accept: application/xhtml+xml` and `Accept-Language: eng`. For S6, the Court's address
https://curia.europa.eu/juris/document/document.jsf?docid=184668&doclang=EN redirected to a page
rendered by script with no text, so the judgments were read from that repository. Quotes are cut from
the download with whitespace collapsed; "[...]" marks an omission within the same paragraph.

- S1. Directive 2002/58/EC, consolidated text 02002L0058 of 19 December 2009 (002.001), Art. 5(3)
  worded by Directive 2009/136/EC: http://publications.europa.eu/resource/celex/02002L0058-20091219
- S2. EDPB, Guidelines 2/2023 on Technical Scope of Art. 5(3) of ePrivacy Directive, Version 2.0,
  adopted on 7 October 2024, the regulator's reading, not the law:
  https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf
- S3. Lei n.º 41/2004, art. 5.º, as worded by Lei n.º 46/2012 and republished in its annex, Diário da
  República, 1.ª série, n.º 167, 29 August 2012:
  https://files.diariodarepublica.pt/1s/2012/08/16700/0481304826.pdf. The journal's consolidated page
  (https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2004-34529775) served script only. A
  consolidation that is not the journal points to Lei n.º 16/2022 as the latest amendment and Lei
  46/2012 as art. 5.º's only one; Lei 16/2022 itself was not read:
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=707&tabela=leis&ficha=1&pagina=1&so_miolo=S
- S4. Regulation (EU) 2016/679 (GDPR), consolidated text 02016R0679 of 4 May 2016 (000.002):
  http://publications.europa.eu/resource/celex/02016R0679-20160504
- S5. The GDPR as published, OJ L 119, 4 May 2016, for the recitals:
  http://publications.europa.eu/resource/celex/32016R0679
- S6. Court of Justice, 19 October 2016, Breyer, C-582/14, EU:C:2016:779, on Directive 95/46/EC:
  http://publications.europa.eu/resource/celex/62014CJ0582
- S7. Court of Justice, 4 September 2025, EDPS v SRB, C-413/23 P, on Regulation (EU) 2018/1725, the
  institutions' counterpart of the GDPR: http://publications.europa.eu/resource/celex/62023CJ0413

## L1

Question: is a count made at the server, on a plain first-party request (a navigation to a fixed
address the person chose, or a fetch of a file the page needs anyway), outside or within Art. 5(3)
of Directive 2002/58/EC and art. 5.º of Lei 41/2004?

### Quotes

- L1.q1, S1, Art. 5(3), first sentence: "Member States shall ensure that the storing of information,
  or the gaining of access to information already stored, in the terminal equipment of a subscriber
  or user is only allowed on condition that the subscriber or user concerned has given his or her
  consent, having been provided with clear and comprehensive information [...]."
- L1.q2, S1, Art. 5(3), second sentence: "This shall not prevent any technical storage or access for
  the sole purpose of carrying out the transmission of a communication over an electronic
  communications network, or as strictly necessary in order for the provider of an information
  society service explicitly requested by the subscriber or user to provide the service."
- L1.q3, S3, art. 5.º n.º 2: "O disposto no presente artigo e no artigo anterior não impede o
  armazenamento técnico ou o acesso: a) Que tenha como única finalidade transmitir uma comunicação
  através de uma rede de comunicações eletrónicas; b) Estritamente necessário ao fornecedor para
  fornecer um serviço da sociedade de informação solicitado expressamente pelo assinante ou
  utilizador." (our rendering: the same two exceptions as L1.q2.) N.º 1 reads as R4.q4.
- L1.q4, S2, paragraph 12: "In conclusion, the notion of information includes both non-personal data
  and personal data, regardless of how this data was stored and by whom [...]."
- L1.q5, S2, paragraph 20: "This protection is guaranteed by the ePD to the terminal equipment
  associated to the user or subscriber, and it is not dependant on whether the user set up the means
  of access (for example if they initiated the electronic communication) [...]."
- L1.q6, S2, paragraph 32: "Whenever an entity takes steps towards gaining access to information
  stored in the terminal equipment, Article 5(3) ePD would apply. Usually this entails the accessing
  entity to proactively send specific instructions to the terminal equipment in order to receive
  back the targeted information."
- L1.q7, S2, paragraph 33: "Additional examples would include JavaScript code, where the accessing
  entity instructs the browser of the user to send asynchronous requests with the targeted
  information. Such access clearly falls within the scope of Article 5(3) ePD, as the accessing
  entity explicitly instructs the terminal equipment to send the information."
- L1.q8, S2, paragraph 43: "In the same manner, the application protocol can include several
  mechanisms to provide context data (such as HTTP header including [...] user agent) [...]. Once
  again, relying on those mechanisms to collect information (for example in the context of
  fingerprinting [...] or the tracking of resource identifiers) can lead to the application of
  Article 5(3) ePD."
- L1.q9, S2, paragraph 47 (tracking pixels): "This pixel usually fulfils no purpose related to the
  requested content itself; its sole purpose is to automatically establish a communication by the
  client to the host of the pixel, which would otherwise not have occurred."
- L1.q10, S2, paragraph 49 (tracking links): "Tracking links can function in the same way, but the
  identifier is appended to the website address. When the Uniform Resource Locator [...] is visited
  by the user, the targeted website loads the requested resource but also collects an identifier
  which is not relevant in terms of resource identification."
- L1.q11, S2, paragraph 55 (tracking by IP address only): "Unless the entity can ensure that the IP
  address does not originate from the terminal equipment of a user or subscriber, it has to take all
  the steps pursuant to the Article 5(3) ePD."
- L1.q12, S2, footnote 28, to paragraph 54: "This is additional to and independent of the use and
  function of an IP address for the establishment and conveyance or transmission of underlying
  technical communications, or the fact that it may or may not be personal data".
- L1.q13, S2, paragraph 56: "While the present guidelines do not analyse the application of the
  exemptions to the obligation to collect consent provided by Article 5(3) ePD, it is important to
  once again recall that the applicability of this article does not systematically mean that consent
  needs to be collected."
- L1.q14, S2, paragraph 42: "[...] the fact that the receiving entity might not be the entity
  instructing the sending of information does not preclude the application of Article 5(3) ePD."

### Reading

1. Storing on, or gaining access to, the device needs informed consent (L1.q1; art. 5.º: R4.q4),
   except for transmitting a communication and for what is strictly necessary for a service the
   person explicitly requested (L1.q2, L1.q3). The terms are wide: any information, whoever stored it
   (L1.q4), even when the person started the communication (L1.q5).
2. The EDPB's access is "usually" steps that make the device send "the targeted information"
   (L1.q6), script included (L1.q7); its pixels and links add to an ordinary request a communication
   that "would otherwise not have occurred" (L1.q9) or an identifier "not relevant in terms of
   resource identification" (L1.q10). Headers, and "the tracking of resource identifiers", can come
   within when relied on "to collect information" (L1.q8), even if the receiver did not instruct the
   sending (L1.q14); tracking by the address alone takes Art. 5(3)'s steps unless the address is
   ensured not to originate from the device (L1.q11), whatever its use to carry the request (L1.q12).
3. The exceptions, which the EDPB does not analyse (L1.q13): answering the request is the
   transmission or the service asked for (L1.q2, L1.q3; inference); counting for the owner is
   neither, as first-party analytics were read on 2026-12-07 (R4.q12, R4.q13), so a count that is an
   access needs consent (inference).
4. The door, price and keep pages are navigations to fixed addresses with nothing appended; the
   request occurs without the count (L1.q9), the path counted is the resource's own identification
   (L1.q10), and the owner instructs the device to send nothing (L1.q6; inference); against that,
   the EDPB names "the tracking of resource identifiers" (L1.q8). The keep page's island reads the
   tab's storage on the device, outside while nothing read leaves it (R4.q7).
5. The price file is fetched by the page's script (L1.q7's form) at a path derived from what the
   person typed, which leaves the device (R4.q7); the fetch is the service asked for (L1.q2;
   inference). Counting that a fetch happened adds nothing; counting the coin would collect the
   derivation (inference). Whether headers read only to decide whether to count (user agent,
   `Sec-Purpose`, `Referer`) are "relying on those mechanisms" (L1.q8) no text read settles.

### Answer

Partly. Established: any information on any request is covered (L1.q1, L1.q4, L1.q5); answering
falls in the exceptions, counting does not (L1.q2, L1.q3, R4.q12, R4.q13; inference); a script
that instructs the device brings a request within (L1.q6, L1.q7); a header or other protocol
mechanism relied on to collect information can bring it within (L1.q8, L1.q14), and an address
can, unless it is ensured not to originate from the device (L1.q11). Not established: whether
counting a request by its own path, reading nothing else, is an access (L1.q13); the EDPB's finding
on pixels and links, which L1.q9 and L1.q10 only describe. Next to read: the Comissão Nacional de
Proteção de Dados's (CNPD) guidance on audience measurement.

### Open for LEGAL §9

- For outside: most EDPB cases of access ("Usually", L1.q6) add to the request or instruct the
  device, and the path identifies the resource (L1.q7, L1.q9, L1.q10). For within: any information,
  whoever started the communication (L1.q4, L1.q5) or instructed the sending (L1.q14); relying on
  what a request carries, "the tracking of resource identifiers" included, "can lead to" it (L1.q8).
- Cautious default: the count reads the method, the path and the UTC day, nothing else: no address,
  header, cookie, query string or coin; nothing is added to the device or the request, and the answer
  is the same counted or not; the page's price-file fetch is told apart by a path only the page uses;
  the door pages say the visit was counted and the Privacy text says what is counted; the count stops
  if a later read puts it within Art. 5(3).

### Consequence

The measurement design follows the default: filters by user agent, prefetch or `Referer` wait for a
later read, so its counts include crawlers and prefetches. `docs/LEGAL.md` §9 holds the question.

## L2

Question: is the internet address the host (Vercel) receives with each counted request and with the
ping personal data in the owner's hands, when the owner keeps no address, and what does the owner owe?

### Quotes

- L2.q1, S4, Art. 4(1): "‘personal data’ means any information relating to an identified or
  identifiable natural person (‘data subject’); an identifiable natural person is one who can be
  identified, directly or indirectly, in particular by reference to an identifier such as [...] an
  online identifier [...]"
- L2.q2, S5, recital 30: "Natural persons may be associated with online identifiers provided by their
  devices, applications, tools and protocols, such as internet protocol addresses, cookie identifiers
  or other identifiers such as radio frequency identification tags."
- L2.q3, S5, recital 26, third sentence: "To determine whether a natural person is identifiable,
  account should be taken of all the means reasonably likely to be used, such as singling out,
  either by the controller or by another person to identify the natural person directly or
  indirectly."
- L2.q4, S6, paragraph 46: "[...] that would not be the case if the identification of the data
  subject was prohibited by law or practically impossible on account of the fact that it requires a disproportionate effort in
  terms of time, cost and man-power, so that the risk of identification appears in reality to be
  insignificant."
- L2.q5, S6, ruling, point 1: "[...] a dynamic IP address registered by an online media services
  provider when a person accesses a website that the provider makes accessible to the public
  constitutes personal data within the meaning of that provision, in relation to that provider, where
  the latter has the legal means which enable it to identify the data subject with additional data
  which the internet service provider has about that person."
- L2.q6, S7, paragraph 84: "[...] data which are in themselves impersonal may become ‘personal’ in
  nature where the controller puts them at the disposal of other persons who have means reasonably
  likely to enable the data subject to be identified. It is apparent, in particular, from the latter
  judgment that – where those data are put at their disposal – those data are personal data both for
  those persons and, indirectly, for the controller."
- L2.q7, S7, paragraph 111: "Accordingly, it must be held that, for the purposes of applying the
  obligation to provide information laid down in Article 15(1)(d) of Regulation 2018/1725, the
  identifiable nature of the data subject must be assessed at the time of collection of the data and
  from the point of view of the controller."
- L2.q8, S4, Art. 4(8): "‘processor’ means a natural or legal person, public authority, agency or
  other body which processes personal data on behalf of the controller;"
- L2.q9, S4, Art. 28(3), opening: "Processing by a processor shall be governed by a contract or
  other legal act under Union or Member State law, that is binding on the processor with regard to
  the controller and that sets out the subject-matter and duration of the processing [...]"
- L2.q10, S4, Art. 6(1)(f): "processing is necessary for the purposes of the legitimate interests
  pursued by the controller or by a third party, except where such interests are overridden by the
  interests or fundamental rights and freedoms of the data subject which require protection of
  personal data, in particular where the data subject is a child."
- L2.q11, S4, Art. 5(1)(c): "adequate, relevant and limited to what is necessary in relation to the
  purposes for which they are processed (‘data minimisation’);"
- L2.q12, S4, Art. 11(1): "If the purposes for which a controller processes personal data do not or
  do no longer require the identification of a data subject by the controller, the controller shall
  not be obliged to maintain, acquire or process additional information in order to identify the
  data subject for the sole purpose of complying with this Regulation."
- L2.q13, S4, Art. 11(2), first sentence: "Where, in cases referred to in paragraph 1 of this
  Article, the controller is able to demonstrate that it is not in a position to identify the data
  subject, the controller shall inform the data subject accordingly, if possible."
- L2.q14, S4, Art. 13(1), opening and points (c) to (e): "Where personal data relating to a data
  subject are collected from the data subject, the controller shall, at the time when personal data
  are obtained, provide the data subject with all of the following information: [...] the purposes
  of the processing for which the personal data are intended as well as the legal basis for the
  processing; [...] where the processing is based on point (f) of Article 6(1), the legitimate
  interests pursued by the controller or by a third party; [...] the recipients or categories of
  recipients of the personal data, if any;"
- L2.q15, S4, Art. 13(2)(a): "the period for which the personal data will be stored, or if that is
  not possible, the criteria used to determine that period;"

### Reading

1. The address is an online identifier (L2.q1, L2.q2); identifiability takes in the means reasonably
   likely to be used by the controller or another person (L2.q3). An address a website provider
   registers is personal data for it where it has legal means to identify the person with the access
   provider's data (L2.q5), not where that is prohibited or practically impossible (L2.q4).
2. The owner registers no address: the host receives it to answer, and the count and the owner's
   code read none (the design). Judged at collection from the controller's view, the test L2.q7 sets
   for Art. 15(1)(d) of Regulation 2018/1725, that points to "not personal data for the owner" (for
   the GDPR, inference); against it, data the controller puts at the disposal of one who can
   identify are personal "indirectly, for the controller" (L2.q6). Whether the owner puts the
   address at the host's disposal, when the host receives it first, is open; the host's logs were
   not read.
3. If it is personal data, the owner is the controller and the host its processor (L2.q8;
   inference), under a contract (L2.q9) not read in Vercel's terms; the basis is the legitimate
   interest in serving what the person asked for and securing the site (L2.q10; the interest is
   inference), minimised by a count that keeps no address (L2.q11; inference). The owner need not
   acquire anything to identify anyone (L2.q12) and says it cannot (L2.q13). The ping is the same
   case, and L2.q12 is a point for R4's "no record" side against R4.q20 (inference).

### Answer

Partly. Established: an internet address is an online identifier (L2.q1, L2.q2), personal data for a
website provider that registers it with legal means to identify (L2.q5), not where that is prohibited
or practically impossible (L2.q4), and indirectly personal for a controller that puts it at the
disposal of one who can identify (L2.q6); for Art. 15(1)(d) of Regulation 2018/1725, identifiability
is judged from the controller's view (L2.q7). Not established: whether that test carries over to the
GDPR, and whether an address that only passes through the host is personal data in the owner's hands.

### Open for LEGAL §9

- For "not": the owner registers no address and has no means to identify (L2.q4, L2.q5), judged as
  L2.q7 does for Art. 15(1)(d) of Regulation 2018/1725 (for the GDPR, inference). For "personal
  data": an online identifier (L2.q2) whose identifiability counts another person's means (L2.q3),
  and data the controller puts at the disposal of one who can identify are personal for it
  indirectly (L2.q6); whether the owner does so with the host is open.
- Cautious default: treat the address as personal data the host processes for the owner (L2.q8)
  under the legitimate interest in serving and securing the site (L2.q10); the count and the owner's
  code never read or keep it (L2.q11); the owner confirms a processor contract with the host (L2.q9)
  before the first share; the Privacy text says what L2.q13 to L2.q15 name.

### Consequence

The Privacy text, rewritten in "The counted doors and the price page" (`docs/ROADMAP.md` M3), says:
that the host, named, receives the internet address with every request, counted ones and the ping
included; the purpose (serving and securing the site) and the legitimate interest as basis
(L2.q14); the host as recipient and its retention (L2.q14, L2.q15); where the host processes it and
any transfer outside the EU, after reading its terms; that the counts keep no address, header or
identifier; and that the owner cannot link a request to a person (L2.q13).

## Not established and not covered

Not established: L1, a count by path alone; L2, the address in the owner's hands (both in §9). Not
read: the CNPD's guidance; Vercel's and Upstash's terms; recital 49; C-319/22 (only through L2.q6).
Not covered: how the ping's consent is shown without identifying anyone, which §9's R4 item leaves
to the measurement record; beyond L2.q12's point (inference) it stays with the measurement design.
