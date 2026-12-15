# The name read: the trade-mark registers, 2026-12-15

Research for product design under ADR-0062: not advice; no lawyer or attorney was hired, asked or
read it. One research agent read the registers on 2026-12-15 for M4's name read (N3, N4); a second
agent verifies each quoted source in the pull request's verification table. It reads again what
`docs/research/trademark-search.md` (2026-11-09) found in classes 9, 41 and 42 (`docs/LEGAL.md` §1
item 2; class 36 is out of scope). Every claim names its quote; a step on no quote says "inference";
what no quote settles is not established and listed for `docs/LEGAL.md` §9. Dated, never edited.

## Sources

Every source was read on 2026-12-15 by plain requests (no Origin, Referer, browser headers or
cookies) about 2 s apart per host. Each answer was saved outside the repository; a count or a list
"by script" ran over the saved answer of the source it names, and no quote carries it. How each
register was read:

- WIPO Madrid Monitor: each record page, `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.<number>`
  (GET, HTML). Quotes come from the page's text with tags removed and line breaks and runs of
  spaces collapsed to one space. Madrid Monitor's search was not run: its terms count "automated
  queries" as unfair use (S6). That term arguably also covers scripted GETs of record pages, which
  this read and the second fetch both made, one GET per record; a later read of Madrid records goes
  by hand. Madrid acts are dated by each entry's gazette date, with other dates named by field.
- INPI Portugal: the search page `https://servicosonline.inpi.pt/pesquisas/main/marcas.jsp?lang=PT`
  builds its form by script (ExtJS); its name search (MarcasNome.js) sends a POST to
  `https://servicosonline.inpi.pt/pesquisas/Controller` with the fields `cmd=PesquisaMarcasNome`,
  `lang=PT`, `nome` (the words), `nice` (classes, space-separated, empty for all), `start=0` and
  `limit` (the page sends 19; this read sent 200 to get every row in one answer). The detail sends
  `cmd=DetalheMarca`, `lang=PT` and `nord`, the row's internal number. The answers are JSON; quotes
  are cut from the saved answer byte for byte and shown in backticks. The search returns a record
  only when it holds every word given (inference from S9's rows, which hold both words with others
  between); its rows are national marks, EU trade marks and international registrations (S13).
- S1. Madrid Monitor, IR 1817193 (CALM), `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1817193`, HTML, read 2026-12-15.
- S2. Madrid Monitor, IR 1706522 (CALM HEALTH), `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1706522`, HTML, read 2026-12-15.
- S3. Madrid Monitor, IR 1665984 (PROOF), `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1665984`, HTML, read 2026-12-15.
- S4. Madrid Monitor, IR 1865300, `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1865300`, HTML, read 2026-12-15.
- S5. Madrid Monitor, IR 1927303, `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1927303`, HTML (an error page, which is intermittent: N3 Reading 9), read 2026-12-15.
- S6. Madrid Monitor's terms of use, `https://www3.wipo.int/madrid/monitor/en/terms.jsp`, HTML, read 2026-12-15.
- S7. INPI, `nome=proof of calm`, `nice` empty, JSON, read 2026-12-15.
- S8. INPI, `nome=proofofcalm`, `nice` empty, JSON, read 2026-12-15.
- S9. INPI, `nome=of calm`, `nice` empty, JSON, read 2026-12-15.
- S10. INPI, `nome=calm`, `nice=09 41 42`, JSON (27 rows), read 2026-12-15.
- S11. INPI, `nome=proof`, `nice=09 41 42`, JSON (146 rows), read 2026-12-15.
- S12. INPI, `nome=calma`, `nice=09 41 42`, JSON (17 rows), read 2026-12-15.
- S13. INPI, `nome=calm`, `nice` empty, JSON (223 rows), read 2026-12-15.
- S14. INPI detail of national mark 729896, `cmd=DetalheMarca`, `nord=8827101`, JSON, read 2026-12-15.
- S15. INPI detail of national mark 777334, `cmd=DetalheMarca`, `nord=9807679`, JSON, read 2026-12-15.
- S16. INPI, `nome=creditcalmer`, `nice` empty, JSON (1 row), read 2026-12-15 in the review's fix round.
- S17. INPI detail of EUTM 768481, `cmd=DetalheMarca`, `nord=2277964`, JSON (the failure below), read
  2026-12-15 in the review's fix round.

Not read on 2026-12-15, so every claim that needs them is not established:

- EUIPO eSearch plus, `https://euipo.europa.eu/eSearch/`, and its record data: no answer in 30 s.
- EUIPO's portal, `https://euipo.europa.eu/ohimportal/en/`: HTTP 301 to `https://www.euipo.europa.eu/`,
  which answered HTTP 403 ("The request could not be satisfied"). No EUIPO decision was read, so no
  opposition decision either.
- TMview, `https://www.tmdn.org/tmview/`: the page needs JavaScript and was rendered once in
  Playwright's Chromium for the search "proof of calm"; its API answered "Request Rejected" to the
  rendered page, a refusal, so TMview was not used again.
- WIPO Global Brand Database: a proof-of-work captcha (the planner's GET of 2026-12-14); not tried.
- INPI's detail of an EU trade mark: `cmd=DetalheMarca` with the row's `nord` answered
  `"reason":"Ligação à base de dados falhou:"` twice for EUTM 18267986 and once for EUTM 768481
  (S17), so INPI gives the EUTM rows'
  number, sign, date and classes and no status or owner.
- Madrid Monitor's search (S6), so no international registration filed since 2026-11-09 was looked for.

## N3: marks at EU level near "Proof of Calm" in classes 9, 41 and 42

Question (#872): EU-level marks near the name in 9, 41 and 42; earlier marks read again; new ones.

### Quotes

- N3.q1, S7, the search's answer: `{"success":true,"totalCount":0,"items":[]}`
- N3.q2, S8, the search's answer: `{"success":true,"totalCount":0,"items":[]}`
- N3.q3, S9, the rows: `"sinal":"LOUM BEAUTY OF CALM","data_pedido":"19-12-2019","clas_nice":"03 05 35"` and `"sinal":"THE POWER OF CALM","data_pedido":"30-04-2025","clas_nice":"03 05 18 25 29 30 32 33"`
- N3.q4, S10, rows: `"nume_proc":"13876941","sinal":"CALM","data_pedido":"25-03-2015","clas_nice":"09 16 35 41"` and `"nume_proc":"13876974","sinal":"CALM","data_pedido":"25-03-2015","clas_nice":"09 16 35 41"`
- N3.q5, S10, a row: `"nume_proc":"9674706","sinal":"CALM","data_pedido":"20-01-2011","clas_nice":"09 35 38 41 42 45"`
- N3.q6, S10, a row: `"nume_proc":"18267986","sinal":"CALM","data_pedido":"06-07-2020","clas_nice":"09 42"`
- N3.q7, S10, rows: `"nume_proc":"19331475","sinal":"INNER CALM","data_pedido":"16-03-2026","clas_nice":"09 16 41 44"`, `"nume_proc":"19401691","sinal":"CALM WHALE","data_pedido":"28-07-2026","clas_nice":"09 25 41"` and `"nume_proc":"19172193","sinal":"BEYOND CALM","data_pedido":"14-04-2025","clas_nice":"09 16 41 42 44"`
- N3.q8, S11, a row: `"nume_proc":"19370556","sinal":"PROOF","data_pedido":"22-05-2020","clas_nice":"09 36"`
- N3.q9, S11, a row: `"nume_proc":"19295648","sinal":"PROOF OF ASSET","data_pedido":"22-12-2025","clas_nice":"09 36 41 42"`
- N3.q10, S11, rows: `"nume_proc":"19448648","sinal":"TALKING PROOF","data_pedido":"11-11-2026","clas_nice":"09 41"` and `"nume_proc":"19428682","sinal":"VERACAPT PROOF OF REAL CAPTURE","data_pedido":"28-09-2026","clas_nice":"09 42"`
- N3.q11, S12, a row: `"nume_proc":"19090527","sinal":"CALMA","data_pedido":"13-10-2024","clas_nice":"09 16 41 42 44"`
- N3.q12, S1, the record's head: "1817193- CALM Trademark Holder Registration Date Expiration Date Nice classes CALM Rasa Technologies Inc. 05.04.2024 05.04.2034 09"
- N3.q13, S1, the transaction history: "Opposition end date 28.02.2025 Total provisional refusal of protection, EM : 08.05.2025, 2025/17 Gaz"
- N3.q14, S1, the transaction history: "Limitation, CA, EM, GB : 05.03.2026, 2026/8 Gaz"
- N3.q15, S1, the limitation's list, its end: "of chatbots for simulating conversations; all the foregoing not related to the transportation or to the automotive industry."
- N3.q16, S2, the record's head: "1706522- CALM HEALTH Trademark Holder Registration Date Expiration Date Nice classes CALM HEALTH Calm.com, Inc. 16.06.2022 16.06.2032 09, 41, 42, 44"
- N3.q17, S2, the transaction history: "Statement of grant of protection made under Rule 18ter(1), EM : 15.06.2023, 2023/22 Gaz"
- N3.q18, S3, the record's head: "1665984- PROOF Trademark Holder Registration Date Expiration Date Nice classes PROOF PROOF Holdings, Inc. 28.02.2022 28.02.2032 41, 42"
- N3.q19, S3, field 511, class 42: "Providing on-line non-downloadable software for use in the field of art."
- N3.q20, S3, the transaction history: "Statement of grant of protection made under Rule 18ter(1), EM : 17.11.2022, 2022/44 Gaz"
- N3.q21, S4, the record's head: "1865300- COUNTERPARTY AGREEMENT LANGUAGE MODEL (CALM) Trademark Holder Registration Date Expiration Date Nice classes COUNTERPARTY AGREEMENT LANGUAGE MODEL (CALM) Likezero Limited 19.02.2025 19.02.2035 09, 35, 36, 37, 38, 42, 45"
- N3.q22, S4, the transaction history: "Statement indicating the goods and services for which protection of the mark is granted under Rule 18ter(2)(ii), EM : 29.01.2026, 2026/3 Gaz"
- N3.q23, S5, the page: "An error occurred trying to retrieve your document. This may be due to the status of the document changing, or an error in the number specified."
- N3.q24, S6, §6(a): "the User shall not undertake the following unfair use: (i) more than 10 search related actions per minute from an IP address; and (ii) automated queries."
- N3.q25, S10, a row: `"moda":"marca da união europeia","nume_proc":"768481","sinal":"CALM","data_pedido":"12-03-1998","clas_nice":"09","nord":2277964,"proc_moda":"18","tipo_sinal":"V"`
- N3.q26, S10, rows: `"nume_proc":"1685759","sinal":"CALM DOT","data_pedido":"01-06-2000","clas_nice":"09 38 42"`, `"nume_proc":"1685213","sinal":"WE PUT THE CALM IN DOT COM","data_pedido":"01-06-2000","clas_nice":"09 38 42"`, `"nume_proc":"13576863","sinal":"CALM SECURED","data_pedido":"16-12-2014","clas_nice":"09 42 44"`, `"nume_proc":"16501322","sinal":"PLANMECA CALM","data_pedido":"23-03-2017","clas_nice":"09"`, `"nume_proc":"19204820","sinal":"CALM ICU","data_pedido":"19-06-2025","clas_nice":"35 42"` and `"nume_proc":"10284446","sinal":"KEEP CALM AND CARRY ON","data_pedido":"22-09-2011","clas_nice":"09 14"`
- N3.q27, S10, a row: `"nume_proc":"19180031","sinal":"CALM SEA","data_pedido":"29-04-2025","clas_nice":"35 36 42"`
- N3.q28, S10, N3.q6's row on: `"nume_proc":"18267986","sinal":"CALM","data_pedido":"06-07-2020","clas_nice":"09 42","nord":7451172,"proc_moda":"18","tipo_sinal":"V"`
- N3.q29, S16, the search's row: `"nume_proc":"13358833","sinal":"CREDITCALMER","data_pedido":"14-10-2014","clas_nice":"36 41 42 45"`
- N3.q30, S11, rows: `"nume_proc":"18279430","sinal":"PROOF OF MINE","data_pedido":"29-07-2020","clas_nice":"09 36 42"`, `"nume_proc":"18279967","sinal":"PROOF OF MINE","data_pedido":"29-07-2020","clas_nice":"09 36 42"`, `"nume_proc":"18281372","sinal":"PROOF OF MINE","data_pedido":"01-08-2020","clas_nice":"09 36 42"` and `"nume_proc":"18246103","sinal":"PROOF OF TASTE","data_pedido":"28-05-2020","clas_nice":"09 36 41 42"`
- N3.q31, S11, rows: `"nume_proc":"18955855","sinal":"POK PROOF OF KNOWLEDGE","data_pedido":"24-11-2023","clas_nice":"09 41"`, `"nume_proc":"18854136","sinal":"PROOF OF WORDS","data_pedido":"27-03-2023","clas_nice":"09 41"` and `"nume_proc":"19022456","sinal":"PROOF OF TALK","data_pedido":"03-05-2024","clas_nice":"09 35 41"`
- N3.q32, S11, a row: `"nume_proc":"729896","sinal":"PROOF OF ATTENDANCE PROTOCOL","data_pedido":"07-08-2024","clas_nice":"42","nord":8827101,"proc_moda":"05","tipo_sinal":"V"`
- N3.q33, S14, the same record's detail: `"nume_proc":"729896","tipo_sinal":"VERBAL"`
- N3.q34, S12, a row: `"nume_proc":"777334","sinal":"O TEU LUGAR DE CALMA","data_pedido":"21-09-2026","clas_nice":"09 16 41","nord":9807679,"proc_moda":"05","tipo_sinal":"V"`
- N3.q35, S15, the same record's detail: `"nume_proc":"777334","tipo_sinal":"VERBAL"`
- N3.q36, S9, the count and the remaining row: `{"success":true,"totalCount":3,` and `"nume_proc":"18210859","sinal":"HOUSE OF NIRVANA RELAX CALM DOWN YOUR MIND, SMILE INSIDE AND BE HAPPY","data_pedido":"13-03-2020","clas_nice":"30 32"`
- N3.q37, S1, field 511: "NCL(12-2024) 09 Downloadable large language model (LLM) artificial intelligence software application"
- N3.q38, S1, the EU refusal's entry: "450 Publication number and date 2025/17 Gaz, 08.05.2025 580 Date of notification 25.04.2025 Date of receipt by the International Bureau 15.04.2025"
- N3.q39, S1, the limitation's entry, its end: "no guardan relación con el transporte o la industria automotriz. 580 Date of recording in the International Register 01.10.2025"
- N3.q40, S2, the EU grant's entry: "450 Publication number and date 2023/22 Gaz, 15.06.2023 Date of receipt by the International Bureau 26.05.2023"
- N3.q41, S3, the EU grant's entry: "450 Publication number and date 2022/44 Gaz, 17.11.2022 Date of receipt by the International Bureau 03.11.2022"
- N3.q42, S3, field 511, class 41: "41 Arranging and conducting of conferences, seminars, workshops, and symposia, online and in person, in the field of art; providing entertainment featuring podcasts in the field of art."
- N3.q43, S4, the EU entry of N3.q22: "Goods and services for which protection of the mark is granted 09 Computer software platform for legal risk analysis, contract data and reporting;" and "42 Software as a service and computer programming in relation to comparing contractual terms;"
- N3.q44, S11, a row: `"nume_proc":"19463446","sinal":"PROOF-BASED PRICING","data_pedido":"11-12-2026","clas_nice":"35 41"`
- N3.q45, S12, a row: `"nume_proc":"19460401","sinal":"CALMA VILLAS BY CLOUD5BCN","data_pedido":"04-12-2026","clas_nice":"35 36 41 43"`

### Reading

1. No EU trade mark or international registration designating Portugal in INPI's index holds the
   words "proof of calm" or "proofofcalm" (N3.q1, N3.q2), and none in classes 9, 41 or 42 holds "of"
   and "calm" (S9's three rows are in classes 3, 5, 18, 25, 29, 30, 32, 33 and 35: N3.q3, N3.q36;
   N3.q36 gives the count). INPI's index of EUTMs is not EUIPO's register; that the two
   hold the same marks is inference, not read.
2. The 2026-11-09 search's marks in 9, 41 and 42 are still rows in INPI's index, with the classes
   that file gives where it gives them: the CALM EUTMs of Calm.com (013876941, 013876974; N3.q4) and
   Axiell (009674706; N3.q5), Calm Sea 019180031 (N3.q27; INPI's date 29-04-2025 is the row's
   `data_pedido`, where that file read "registered 2025-04-29"), CREDITCALMER 013358833 (N3.q29),
   Proof of Mine (three rows) and Proof of Taste (N3.q30), POK PROOF OF KNOWLEDGE, PROOF OF WORDS
   and PROOF OF TALK (N3.q31). The owners named here are that file's; status and renewal were not
   read (EUIPO and TMview refused or did not answer). PROOF OF ACT: Reading 9.
3. Two EUTM rows the 2026-11-09 search did not name hold the word CALM alone in class 9: EUTM 768481,
   dated 1998-03-12, class 9 (N3.q25), and EUTM 18267986, dated 2020-07-06, classes 9 and 42 (N3.q6).
   Both rows' `tipo_sinal` is "V" (N3.q25, N3.q28), and "V" in a row stands for "VERBAL" in the same
   record's detail (N3.q32 with N3.q33, N3.q34 with N3.q35), so both are word marks (inference: the
   pairs are national records; no EUTM detail was read). Their owners and status were not read:
   INPI's detail failed for both (for 768481, S17; for 18267986, the Not read list's INPI entry).
   That 9 and 42 are the classes of the product's app and web app is this file's statement, not a
   register fact.
4. Other CALM rows in 9, 41 or 42 (S10's 27 rows, listed by script from its saved answer). The rows
   give only signs and classes; sorting them by kind is this file's reading of the signs, not a
   register fact. Read so, some are wellness-type compounds (N3.q7), and some are not: CALM DOT
   and WE PUT THE CALM IN DOT COM in 9, 38 and 42, CALM SECURED in 9, 42 and 44, PLANMECA CALM in 9,
   CALM ICU in 35 and 42, KEEP CALM AND CARRY ON in 9 and 14 (N3.q26), and CALM SEA in 35, 36 and
   42 (N3.q27). Neither group is exhaustive: S10 also holds, for example, KEEP CALM & WEAR SHIELD
   KCWS in 9 and 10, CALM & DRAMA in 20 and 42 and YUYO CALM in 3, 5 and 42 (listed by script).
   CALMA (this file's gloss: Spanish and Portuguese for calm, not a register fact) holds rows in 9,
   41 and 42 (N3.q11), among them CALMA VILLAS BY CLOUD5BCN, filed 2026-12-04, in 35, 36, 41 and 43
   (N3.q45).
   Among S10's 27 rows, none holds a word for record, ledger, crypto, bitcoin or hold (the same
   listing, read row by row; inference from the list).
5. PROOF and "PROOF OF": PROOF 019370556 (an EUTM application in the 2026-11-09 file) is a row in
   classes 9 and 36 (N3.q8); INPI gives its date as 22-05-2020, where the 2026-11-09 search read
   "received 2026-05-26"; which is right, and its status, were not read. Proof of Asset 019295648 is
   a row in 9, 36, 41 and 42 (N3.q9).
   Among the 146 PROOF rows in 9, 41 and 42, none pairs PROOF with a word for calm, peace, zen,
   serenity or quiet (S11, read row by row; inference from the list).
6. Filed since 2026-11-09, in INPI's index in classes 9, 41 or 42 (S10 to S12): TALKING PROOF,
   2026-11-11, classes 9 and 41 (N3.q10), PROOF-BASED PRICING, 2026-12-11, classes 35 and 41
   (N3.q44), and CALMA VILLAS BY CLOUD5BCN, 2026-12-04 (N3.q45; Reading 4); no CALM row in these
   classes is dated after 2026-11-09 (S10's dates, checked by script). VERACAPT PROOF OF REAL
   CAPTURE, 2026-09-28, classes 9 and 42 (N3.q10), predates the earlier search and was not named by
   it.
7. Rasa's CALM, IR 1817193, class 9 only (N3.q12), large language model software (field 511,
   N3.q37). Dates are as each entry gives them: an EU entry's "Opposition end date 28.02.2025", then
   a total provisional refusal for the EU, gazette date 08.05.2025 (N3.q13), received by the IB
   15.04.2025 (field 580, N3.q38); a limitation for CA, EM and GB, gazette date 05.03.2026 (N3.q14),
   recorded in the International Register 01.10.2025 (field 580, N3.q39), to goods "not related to
   the transportation or to the automotive industry" (N3.q15). No later EU entry (S1's entries,
   listed by script). The refusal's ground is not in the page's text, so the ground, whether an
   opposition caused it, and its outcome are not established: no EUIPO decision was read.
8. CALM HEALTH, IR 1706522, classes 9, 41, 42 and 44, registration date 16.06.2022 (N3.q16): an EU
   statement of grant, gazette date 15.06.2023 (N3.q17), received by the IB 26.05.2023 (N3.q40).
   PROOF, IR 1665984, classes 41 and 42, registration date 28.02.2022 (N3.q18): an EU statement of
   grant, gazette date 17.11.2022 (N3.q20), received by the IB 03.11.2022 (N3.q41), for goods and
   services "in the field of art" in both classes (N3.q19, N3.q42). From which day either is
   protected in the EU is not in the records (inference only). IR 1865300 holds classes 9, 35, 36,
   37, 38, 42 and 45 (N3.q21); its EU statement under Rule 18ter(2)(ii) (N3.q22) lists the goods and
   services granted, from class 9's legal-risk software to class 42's (N3.q43), under the headings
   09, 35, 36, 37, 38, 42 and 45 (listed by script).
9. PROOF OF ACT, IR 1927303 (the sign is the 2026-11-09 file's): the page was an error page
   (N3.q23). The second fetch (V2, 2026-12-15) got the same page first for IRs 1817193 and 1706522,
   then their records, so it is intermittent and does not show that the record is absent (not
   established by quote). The record was not read.
10. International registrations designating the EU filed since 2026-11-09: not searched. Madrid
    Monitor's terms rule out automated queries (N3.q24) and TMview refused.

### Answer

Partly established. Established: no record in INPI's index holds "proof of calm" or "proofofcalm"
(N3.q1, N3.q2), and none in classes 9, 41 or 42 holds "of calm" (N3.q3, N3.q36); the earlier marks
in 9, 41 and 42 are still indexed (N3.q4, N3.q5, N3.q27, N3.q29 to N3.q31); two CALM rows with
`tipo_sinal` "V" were not named before, EUTM 768481 in 9 and EUTM 18267986 in 9 and 42 (N3.q25,
N3.q6, N3.q28); other CALM rows in 9, 41 or 42 hold the signs and classes of N3.q7 and N3.q26
(sorting them by kind is this file's reading: Reading 4); of the rows in 9, 41 or 42, TALKING PROOF,
PROOF-BASED PRICING and CALMA VILLAS BY CLOUD5BCN were filed since (N3.q10, N3.q44, N3.q45); EU
statements of grant for CALM HEALTH and PROOF (N3.q17, N3.q20, N3.q40, N3.q41) and of the goods
granted for IR 1865300 (N3.q22, N3.q43); for Rasa's CALM, a total provisional refusal for the EU
and a limitation recorded 01.10.2025 (N3.q13 to N3.q15, N3.q38, N3.q39). Not established:
any EUTM's owner or status; the ground and outcome of the EU refusal of Rasa's CALM; PROOF OF ACT;
international registrations designating the EU filed since 2026-11-09.

## N4: INPI Portugal's national records, and Madrid records outside the EU

Question (#872): INPI's national records and Madrid records outside the EU, same terms and classes.

### Quotes

- N4.q1, S10, the answer's count: `{"success":true,"totalCount":27,` (each row carries a `moda` field, as N3.q25 shows; a script counted it over S10's saved answer: 27 EU trade marks, no national mark, no international registration).
- N4.q2, S13, a national row: `"moda":"marca nacional","nume_proc":"746678","sinal":"CALM","data_pedido":"23-05-2025","clas_nice":"20 37"`
- N4.q3, S11, a national row: `"moda":"marca nacional","nume_proc":"729896","sinal":"PROOF OF ATTENDANCE PROTOCOL","data_pedido":"07-08-2024","clas_nice":"42"`
- N4.q4, S14, the detail: `"fase_actual":"REGISTO CONCEDIDO","dt_ini_fase_actual":"26-11-2024"` and `"nome":"POAP INC"`
- N4.q5, S12, a national row: `"moda":"marca nacional","nume_proc":"777334","sinal":"O TEU LUGAR DE CALMA","data_pedido":"21-09-2026","clas_nice":"09 16 41"`
- N4.q6, S15, the detail: `"fase_actual":"PEDIDO-ESTUDO EM CURSO","dt_ini_fase_actual":"07-12-2026"` and `"nome":"PORTO EDITORA, LDA."`
- N4.q7, S1, field 832: "Designation(s) under the Madrid Protocol CA - EM - GB - JE"
- N4.q8, S2, field 832: "Designation(s) under the Madrid Protocol AU - BR - CA - CH - CN - CO - EM - GB - IN - JE - JP - KR - MX - NO - NZ"
- N4.q9, S3, field 832: "Designation(s) under the Madrid Protocol AU - CA - CH - CN - EM - GB - IN - JE - JP - KR - RU - TR"
- N4.q10, S4, field 832: "Designation(s) under the Madrid Protocol EM - US"
- N4.q11, S11, national rows: `"moda":"marca nacional","nume_proc":"338883","sinal":"BULLET PROOF","data_pedido":"03-08-1999","clas_nice":"41"`, `"moda":"marca nacional","nume_proc":"764515","sinal":"IMPACT PROOF","data_pedido":"15-03-2026","clas_nice":"35 41"` and `"moda":"marca nacional","nume_proc":"720224","sinal":"MED PROOF","data_pedido":"21-02-2024","clas_nice":"41"`

### Reading

1. No national Portuguese mark holds "proof of calm" or "proofofcalm" (N3.q1, N3.q2: the index holds
   national rows, N4.q2), and no national mark holding CALM is in classes 9, 41 or 42 (N4.q1, by
   script). S13's 223 rows are 186 EU, 33 national and 4 international (a script's count of `moda`
   over S13's saved answer); national CALM rows lie in other classes, such as CALM 746678 in 20 and
   37 (N4.q2).
2. S11 holds four national PROOF rows in 9, 41 and 42 (a script's count over its saved answer;
   N4.q3, N4.q11). One is "PROOF OF": PROOF OF ATTENDANCE PROTOCOL, class 42 (N4.q3), registered for
   POAP INC since 2024-11-26 (N4.q4). The other three, BULLET PROOF in 41, IMPACT PROOF in 35 and 41
   and MED PROOF in 41, hold no "of" and no word for calm (N4.q11).
3. CALMA in national rows of 9, 41 or 42: O TEU LUGAR DE CALMA, Porto Editora, classes 9, 16 and
   41, an application under examination since 2026-12-07 (N4.q5, N4.q6), and nine more in 41 or 42
   (S12, listed by script) whose signs name a café, architects, a mindset, interiors, weddings, a
   cultural space, education, pilates and meditation; none holds a word for record, ledger, crypto
   or hold. Their holders are not named here.
4. Madrid records outside the EU: the read records reach Canada, the UK and Jersey (Rasa's CALM,
   N4.q7), fourteen parties besides the EU for CALM HEALTH (N4.q8), eleven for PROOF (N4.q9) and the
   US for IR 1865300 (N4.q10). Their status in those parties was not read, and no other Madrid record
   was searched for (N3.q24).

### Answer

Partly established. Established: no record of "proof of calm" or "proofofcalm" in INPI's index,
national rows included (N3.q1, N3.q2, N4.q2); a granted national PROOF OF ATTENDANCE PROTOCOL in
class 42 (N4.q3, N4.q4); a pending national O TEU LUGAR DE CALMA in 9 and 41 (N4.q5, N4.q6); the
non-EU parties the read IRs designate (N4.q7 to N4.q10). By script only, no quote: no national CALM
row in 9, 41 or 42 (N4.q1's note). Not established: Madrid records outside the EU beyond the four
read.

## Open for LEGAL §9

- Is EUTM 18267986, CALM in classes 9 and 42, a live earlier mark? For: it is an EUTM row in 9 and
  42 (N3.q6). Against: nothing read gives its status or owner; INPI's detail failed and EUIPO
  answered 403. Cautious default: treat it as a live word mark CALM in 9 and 42 until EUIPO's record
  is read; "word" is Reading 3's inference from its row's `tipo_sinal` "V" (N3.q28).
- Is EUTM 768481, CALM in class 9, filed 1998-03-12, a live earlier mark? For: it is an EUTM row in
  9 with `tipo_sinal` "V" (N3.q25), word by Reading 3's inference. Against: nothing read gives its
  status or owner; INPI's detail failed (S17). Status unknown. Cautious default: treat it as a live
  word mark CALM in 9, as for 18267986, until EUIPO's record is read.
- On what ground was Rasa's CALM (IR 1817193) refused for the EU, and with what outcome? For a live
  mark: a limitation for the EU, recorded 01.10.2025, gazette date 05.03.2026 (N3.q14, N3.q15,
  N3.q39). Against: a total provisional refusal for the EU, gazette date 08.05.2025 (N3.q13,
  N3.q38), and no later EU entry (S1). Cautious default: treat it as a possible earlier CALM in
  class 9.
- Are the Calm.com and Axiell CALM EUTMs still registered, and with which owners? For: still indexed
  with the same classes (N3.q4, N3.q5). Against: no status was read. Cautious default: treat them as
  live, as the 2026-11-09 search did.
- Madrid records outside the EU, and IRs designating the EU since 2026-11-09, were not searched
  (N3.q24). Cautious default: none is assumed absent; a search by hand in Madrid Monitor before the
  filing is the owner's step.
- Whether any mark this read found is "confusingly similar" to Proof of Calm is a judgment no
  register states; no read here settles it, and confusion is not decided. Cautious default: treat
  every mark this read found in classes 9, 41 or 42 as a possible conflict, so the filing and the
  identity work assume the name clear of none of them. Among them, not a closed list: Calm.com's and
  Axiell's CALM EUTMs (N3.q4, N3.q5); EUTMs 768481 and 18267986 (N3.q25, N3.q6); Rasa's CALM, IR
  1817193 (N3.q12); CALM HEALTH, IR 1706522 (N3.q17, N3.q40); Likezero's COUNTERPARTY AGREEMENT
  LANGUAGE MODEL (CALM), IR 1865300 (N3.q22, N3.q43); PROOF 019370556 (N3.q8); Proof of Asset
  019295648 (N3.q9); PROOF, IR 1665984 (N3.q18, N3.q20); and the PROOF OF rows (N3.q30, N3.q31).

## What this read cannot show

- EUIPO's own register: every EUTM status, owner, mark type, opposition and decision.
- Whether INPI's index holds every EUTM, or dead ones too; its rows carry no status.
- Records filed but not yet published, and figurative marks whose words are not indexed.
- Unregistered use, company names and domain names.
