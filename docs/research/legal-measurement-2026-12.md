# The measurement record's legal reads, 2026-12-08

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked
or read it. One research agent read the primary sources below on 2026-12-08 for the two questions of
the measurement record (`docs/ROADMAP.md` M3, Done when 4): L1, whether a count made at the server on
a plain first-party request falls within Article 5(3) of Directive 2002/58/EC and art. 5.º of Lei
41/2004; L2, what the internet address the host receives with each counted request and with the
opt-in ping is in the owner's hands, and what the owner owes for it, the item that
`docs/research/legal-reads-2026-12.md` (the 2026-12-07 file) cut to this record in its "Not covered"
list. A second agent verifies each quoted source in the pull request's verification table. Every
claim names the quote it rests on; a step that rests on no quote says "inference"; a question no
quote settles is written as not established and goes to `docs/LEGAL.md` §9 with the cautious default
the product follows until a later read. The 2026-12-07 file's quotes are named by their ids (R4.q7,
R4.q12, R4.q13, R4.q20), not quoted again. This file is dated and never edited; a later read is a
new file.

What the record counts, as the session plan of 2026-12-08 describes it: per UTC day and with no
identifier, the GET loads of six fixed door pages and a price page (each says it is not built yet and
that the visit was counted), the loads of a fixed keep page that the Keep button links to, and the
requests for a coin's price file, a static file the page fetches anyway when a person types a
purchase. The count is made at the server, beside serving the page or file as built, and stored as
one counter increment per day in Upstash Redis (EU, Frankfurt). Nothing is stored on or read from the
device for it, no script and no cookie is added for it, and no internet address, user agent, referrer
or anything typed is stored. The opt-in monthly ping, built in M4, is one empty request a month from
an app whose person switched it on.

## Sources

Every source was read on 2026-12-08. EUR-Lex refused automated reads that day: WebFetch of
https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02002L0058-20091219 returned an empty
page, and curl got HTTP 202 with an empty body. Each EU text was therefore read, as on 2026-12-07,
from the Publications Office's repository behind EUR-Lex, http://publications.europa.eu/resource/celex/<number>,
with curl `-L` and the headers `Accept: application/xhtml+xml` and `Accept-Language: eng`; the
address each answered from is named. The Court's own site was tried first for S6: curia.europa.eu's
address redirects to infocuria.curia.europa.eu, which served a page rendered by script with no
judgment text to curl or WebFetch, so the judgments were read from the same repository (EUR-Lex's
copy of the Court's text). Quotes are cut from the downloaded text with line breaks and runs of
spaces collapsed to one space; "[...]" marks an omission within the same paragraph or article,
including a footnote marker.

- S1. Directive 2002/58/EC, consolidated text 02002L0058 of 19 December 2009 (version 002.001), the
  documentation tool, not the Official Journal; Article 5(3) is worded by Directive 2009/136/EC (the
  consolidation's marker M2). http://publications.europa.eu/resource/celex/02002L0058-20091219,
  served as the cellar manifestation 6def8269-d337-4373-83c1-8c57678fc93f.0006.03/DOC_3. Later
  amendments: not searched again; S27 of the 2026-12-07 file found none after this consolidation.
- S2. EDPB, Guidelines 2/2023 on Technical Scope of Art. 5(3) of ePrivacy Directive, Version 2.0,
  adopted on 7 October 2024:
  https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf,
  curl, read as text (pdftotext). The regulator's reading, not the law.
- S3. Lei n.º 41/2004, de 18 de agosto, art. 5.º, as worded by article 2.º of Lei n.º 46/2012, de 29
  de agosto, and republished in its annex, Diário da República, 1.ª série, n.º 167, 29 August 2012:
  https://files.diariodarepublica.pt/1s/2012/08/16700/0481304826.pdf, curl, read as text. The Diário
  da República's consolidated-legislation page,
  https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2004-34529775, served a 2,346-byte page
  rendered by script with no text. Later amendments: the Procuradoria-Geral Regional de Lisboa's
  consolidated text, not the official journal,
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=707&tabela=leis&ficha=1&pagina=1&so_miolo=S,
  names its 3rd version, "a mais recente (Lei n.º 16/2022, de 16/08)", and annotates art. 5.º with
  Lei n.º 46/2012 as its only amending act; its art. 5.º reads as the journal's.
- S4. Regulation (EU) 2016/679 (GDPR), consolidated text 02016R0679 of 4 May 2016 (version 000.002),
  for the articles: http://publications.europa.eu/resource/celex/02016R0679-20160504, served as the
  cellar manifestation 5f2552c2-cc45-11e6-ad7c-01aa75ed71a1.0022.03/DOC_1.
- S5. Regulation (EU) 2016/679 as published in OJ L 119, 4 May 2016, for the recitals, which the
  consolidated text omits: http://publications.europa.eu/resource/celex/32016R0679, served as the
  cellar manifestation 3e485e15-11bd-11e6-ba9a-01aa75ed71a1.0006.03/DOC_1.
- S6. Court of Justice, judgment of 19 October 2016, Breyer, C-582/14, EU:C:2016:779, on Directive
  95/46/EC. Tried first: https://curia.europa.eu/juris/document/document.jsf?docid=184668&doclang=EN
  (no text, above). Read: http://publications.europa.eu/resource/celex/62014CJ0582, served as the
  cellar manifestation 9d0a1dc9-fa71-485d-834a-4de43bc4fd4f.0006.03/DOC_2.
- S7. Court of Justice, judgment of 4 September 2025, EDPS v SRB, C-413/23 P, on Regulation (EU)
  2018/1725, whose definition of personal data the Court reads through Breyer (L2.q20):
  http://publications.europa.eu/resource/celex/62023CJ0413, served as the cellar manifestation
  d6e237b2-896f-11f0-9af8-01aa75ed71a1.0001.05/DOC_1.

## L1

Question: is a count made at the server, on a plain first-party request (a navigation to a fixed
address the person chose, or a fetch of a file the page needs anyway), outside or within Article 5(3)
of Directive 2002/58/EC and art. 5.º of Lei 41/2004?

### Quotes

- L1.q1, S1, Art. 5(3), first sentence: "Member States shall ensure that the storing of information,
  or the gaining of access to information already stored, in the terminal equipment of a subscriber
  or user is only allowed on condition that the subscriber or user concerned has given his or her
  consent, having been provided with clear and comprehensive information, in accordance with
  Directive 95/46/EC, inter alia, about the purposes of the processing."
- L1.q2, S1, Art. 5(3), second sentence: "This shall not prevent any technical storage or access for
  the sole purpose of carrying out the transmission of a communication over an electronic
  communications network, or as strictly necessary in order for the provider of an information
  society service explicitly requested by the subscriber or user to provide the service."
- L1.q3, S3, art. 5.º n.º 1: "O armazenamento de informações e a possibilidade de acesso à
  informação armazenada no equipamento terminal de um assinante ou utilizador apenas são permitidos
  se estes tiverem dado o seu consentimento prévio, com base em informações claras e completas nos
  termos da Lei de Proteção de Dados Pessoais, nomeadamente quanto aos objetivos do processamento."
  (our rendering: storing information, and the possibility of access to information stored, in a
  subscriber's or user's terminal equipment are allowed only with their prior consent, based on clear
  and complete information, in particular on the purposes of the processing.)
- L1.q4, S3, art. 5.º n.º 2: "O disposto no presente artigo e no artigo anterior não impede o
  armazenamento técnico ou o acesso: a) Que tenha como única finalidade transmitir uma comunicação
  através de uma rede de comunicações eletrónicas; b) Estritamente necessário ao fornecedor para
  fornecer um serviço da sociedade de informação solicitado expressamente pelo assinante ou
  utilizador." (our rendering: this article and the previous one do not prevent technical storage or
  access a) whose sole purpose is to transmit a communication over an electronic communications
  network; b) strictly necessary for the provider to supply an information society service the
  subscriber or user expressly requested.)
- L1.q5, S2, paragraph 12: "In conclusion, the notion of information includes both non-personal data
  and personal data, regardless of how this data was stored and by whom, i.e. whether by an external
  entity (also including other entities than the one having access), by the user, by a manufacturer,
  or any other scenario."
- L1.q6, S2, paragraph 20: "This protection is guaranteed by the ePD to the terminal equipment
  associated to the user or subscriber, and it is not dependant on whether the user set up the means
  of access (for example if they initiated the electronic communication) or even on whether the user
  is aware of the said means of access)."
- L1.q7, S2, paragraph 32, first and second sentences: "Whenever an entity takes steps towards
  gaining access to information stored in the terminal equipment, Article 5(3) ePD would apply.
  Usually this entails the accessing entity to proactively send specific instructions to the terminal
  equipment in order to receive back the targeted information."
- L1.q8, S2, paragraph 33, second and third sentences: "Additional examples would include JavaScript
  code, where the accessing entity instructs the browser of the user to send asynchronous requests
  with the targeted information. Such access clearly falls within the scope of Article 5(3) ePD, as
  the accessing entity explicitly instructs the terminal equipment to send the information."
- L1.q9, S2, paragraph 42, third and fourth sentences: "As outlined above, the fact that the
  receiving entity might not be the entity instructing the sending of information does not preclude
  the application of Article 5(3) ePD. This might concern routing identifiers such as the MAC or IP
  address of the terminal equipment, but also session identifiers (SSRC, Websocket identifier), or
  authentication tokens."
- L1.q10, S2, paragraph 43: "In the same manner, the application protocol can include several
  mechanisms to provide context data (such as HTTP header including [...] user agent) [...]. Once
  again, relying on those mechanisms to collect information [...] can lead to the application of
  Article 5(3) ePD."
- L1.q11, S2, paragraph 56, first sentence: "While the present guidelines do not analyse the
  application of the exemptions to the obligation to collect consent provided by Article 5(3) ePD, it
  is important to once again recall that the applicability of this article does not systematically
  mean that consent needs to be collected."
- L1.q12, S2, paragraph 47, second sentence (tracking pixels): "This pixel usually fulfils no purpose
  related to the requested content itself; its sole purpose is to automatically establish a
  communication by the client to the host of the pixel, which would otherwise not have occurred."
- L1.q13, S2, paragraph 49, first and second sentences (tracking links): "Tracking links can function
  in the same way, but the identifier is appended to the website address. When the Uniform Resource
  Locator [...] is visited by the user, the targeted website loads the requested resource but also
  collects an identifier which is not relevant in terms of resource identification."
- L1.q14, S2, paragraph 51, first sentence: "The addition of tracking information to URLs or images
  (pixels) sent to the user constitutes an instruction to the terminal equipment to send back the
  targeted information (the specified identifier)."
- L1.q15, S2, paragraph 54, first sentence (tracking based on IP only): "Some providers are developing
  solutions that only rely on the collection of one component, namely the IP address, in order to
  track the navigation [...] of the user, in some case across multiple domains."
- L1.q16, S2, paragraph 55, last sentence: "Unless the entity can ensure that the IP address does not
  originate from the terminal equipment of a user or subscriber, it has to take all the steps
  pursuant to the Article 5(3) ePD."
- L1.q17, S2, footnote 28, to paragraph 54: "This is additional to and independent of the use and
  function of an IP address for the establishment and conveyance or transmission of underlying
  technical communications, or the fact that it may or may not be personal data".

### Reading

1. Storing information in, or gaining access to information already stored in, the terminal
   equipment needs consent after clear and comprehensive information, with two exceptions the same
   paragraph sets: storage or access for the sole purpose of transmitting a communication, and
   storage or access strictly necessary for a service the person explicitly requested (L1.q1, L1.q2).
   Art. 5.º of Lei 41/2004 says the same, with "consentimento prévio", and sets the same two
   exceptions (L1.q3, L1.q4); it stands as Lei 46/2012 worded it (S3).
2. The terms are wide. "Information" covers non-personal data, whoever stored it (L1.q5), and the
   protection does not depend on whether the person initiated the communication (L1.q6). That the
   person chose the address, or typed the purchase that made the page fetch the file, does not by
   itself take a request outside Art. 5(3) (L1.q6; the application is inference).
3. "Gaining access", in the EDPB's reading, is an entity taking steps towards it, usually by
   instructing the device "to receive back the targeted information" (L1.q7); script that makes the
   browser send requests "with the targeted information" is within (L1.q8). Its URL and pixel cases
   turn on what is added to an ordinary request: a pixel with no purpose for the requested content,
   making a communication that "would otherwise not have occurred" (L1.q12); a link with an
   identifier "not relevant in terms of resource identification" (L1.q13); tracking information
   added to a URL, which is the instruction (L1.q14).
4. Information the device sends as part of every request: the IP address and other routing
   identifiers (L1.q9) and context headers such as the user agent (L1.q10). Relying on them "to
   collect information" "can lead to" Art. 5(3) (L1.q10); tracking by the IP address alone can fall
   within it (L1.q15), and an entity that cannot ensure the address does not come from the device
   "has to take all the steps" of Art. 5(3) (L1.q16). That reading is "additional to and independent
   of" the address's use to carry the communication (L1.q17).
5. The exceptions: the EDPB does not analyse them, and applicability "does not systematically mean"
   consent (L1.q11). Answering the request, with the address and headers the answer needs, is
   carrying out the transmission or strictly necessary for the page or file the person asked for
   (L1.q2, L1.q4; inference). Counting for the owner is neither: the 2026-12-07 file read first-party
   analytics as outside the second exception (R4.q12, R4.q13), so a count that is an access needs
   consent (inference).
6. Applied to the door pages, the price page and the keep page: each is a navigation to a fixed
   address with nothing appended, no script and no pixel, and the response is the page asked for, so
   the request is not one that "would otherwise not have occurred" (L1.q12; inference). The count
   uses the request's own path, which is the resource's identification, not an identifier beside it
   (L1.q13; inference). Unlike every case the EDPB reads as access (L1.q7, L1.q8, L1.q12 to L1.q14),
   the owner sends no instruction to return anything beyond the request the person made (inference).
   The keep page's island reads the tab's own storage on the device, which stays outside Art. 5(3)
   while nothing it reads leaves the device (R4.q7).
7. Applied to the price file: the page's script fetches it (L1.q8's form), and the coin in its path
   is derived from what the person typed, a "derivation" that leaves the device (R4.q7). The fetch is
   what the page needs to show the line the person asked for, the second exception (L1.q2;
   inference). The count adds nothing to it if it notes only that a page fetch happened; counting the
   coin would collect the derivation for the owner's purpose (inference).
8. Headers read only to decide whether to count (a user agent for crawlers, `Sec-Purpose` for a
   prefetch, the `Referer` to tell the page's fetch from the app's) are L1.q10's context data used for
   a purpose other than the answer. Whether a read that stores nothing and only decides is "relying on
   those mechanisms to collect information" (L1.q10) is not settled by any text read.

### Answer

Partly. Established: Art. 5(3) and art. 5.º cover any information, personal or not, whoever stored
it and whoever started the communication (L1.q1, L1.q3, L1.q5, L1.q6); answering a request is covered
by the exceptions for transmission and for the service the person asked for (L1.q2, L1.q4;
inference); counting is not, so a count that is an access needs prior consent (R4.q12, R4.q13;
inference); the EDPB reads as access the cases where an instruction, a script, a pixel or an appended
identifier makes the device send something beyond the request (L1.q7, L1.q8, L1.q12 to L1.q14), and
headers or the IP address when relied on to collect information (L1.q9, L1.q10, L1.q15, L1.q16). Not
established: whether counting a request by its own path, with nothing appended and nothing else read,
is a gaining of access; no text read says so either way, and the EDPB does not analyse the exceptions
(L1.q11). Not read: the guidance of Portugal's authority (the Comissão Nacional de Proteção de
Dados) on audience measurement, the next text to read.

### Open for LEGAL §9

- The question: is a count made at the server, by the request's own path, a gaining of access under
  Art. 5(3) and art. 5.º?
- For outside: the EDPB's cases of access all add something to the request or instruct the device
  to send targeted information (L1.q7, L1.q8, L1.q12 to L1.q14); the path is the resource's
  identification (L1.q13); the request would occur without the count (L1.q12).
- For within: "information" is any, whoever stored it (L1.q5); the protection holds even when the
  person initiated the communication (L1.q6); relying on what the request carries to collect
  information "can lead to" Art. 5(3) (L1.q10), and the address's use for transmission does not
  answer the question (L1.q17).
- Cautious default: the count reads only the request's method and path, the facts that choose the
  answer anyway, and the UTC day; it never reads or keeps the address, a header (user agent,
  `Sec-Purpose`, `Referer`, cookie), the query string or the coin; no script, cookie, storage, link
  decoration or extra request is added for it; the page or file served is the same counted or not;
  the page fetch of a price file is told apart by a path only the page uses, never by a header; the
  door pages say the visit was counted and the Privacy text says what is counted; the count can be
  switched off at the server, and is, if a later read puts such a count within Art. 5(3).

### Consequence

- The measurement design (`docs/ROADMAP.md` M3, "The measurement record") follows the default: its
  crawler, prefetch and `Referer` filters wait for a later read, and the counts it reports carry
  crawlers and prefetches as an overcount, stated as the error's direction.
- `docs/LEGAL.md` §9 holds the question with this default.
