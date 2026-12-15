# The name read: the trade-mark registers, 2026-12-15

Research for product design under ADR-0062: not advice; no lawyer or attorney was hired, asked or
read it. One research agent read the registers on 2026-12-15 for M4's name read (N3, N4); a second
agent verifies each quoted source in the pull request's verification table. It reads again what
`docs/research/trademark-search.md` (2026-11-09) found in classes 9, 41 and 42 (`docs/LEGAL.md` §1
item 2; class 36 is out of scope). Every claim names its quote; a step on no quote says "inference";
what no quote settles is not established and listed for `docs/LEGAL.md` §9. Dated, never edited.

## Sources

Every source was read on 2026-12-15 by plain requests (no Origin, Referer, browser headers or
cookies) about 2 s apart per host. How each register was read:

- WIPO Madrid Monitor: each record page, `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.<number>`
  (GET, HTML). Quotes come from the page's text with tags removed and line breaks and runs of
  spaces collapsed to one space. Madrid Monitor's search was not run: its terms count "automated
  queries" as unfair use (S6).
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
- S5. Madrid Monitor, IR 1927303, `https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1927303`, HTML (an error page), read 2026-12-15.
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
  `"reason":"Ligação à base de dados falhou:"` twice for EUTM 18267986, so INPI gives the EUTM rows'
  number, sign, date and classes and no status or owner.
- Madrid Monitor's search (S6), so no international registration filed since 2026-11-09 was looked for.

## N3: marks at EU level near "Proof of Calm" in classes 9, 41 and 42

Question (#872): EU-level marks near the name in 9, 41 and 42; earlier marks read again; new ones.

### Quotes

- N3.q1, S7, the search's answer: `{"success":true,"totalCount":0,"items":[]}`
- N3.q2, S8, the search's answer: `{"success":true,"totalCount":0,"items":[]}`
- N3.q3, S9, the rows: `"sinal":"LOUM BEAUTY OF CALM","data_pedido":"19-12-2019","clas_nice":"03 05 35"`
  and `"sinal":"THE POWER OF CALM","data_pedido":"30-04-2025","clas_nice":"03 05 18 25 29 30 32 33"`
- N3.q4, S10, rows: `"nume_proc":"13876941","sinal":"CALM","data_pedido":"25-03-2015","clas_nice":"09 16 35 41"`
  and `"nume_proc":"13876974","sinal":"CALM","data_pedido":"25-03-2015","clas_nice":"09 16 35 41"`
- N3.q5, S10, a row: `"nume_proc":"9674706","sinal":"CALM","data_pedido":"20-01-2011","clas_nice":"09 35 38 41 42 45"`
- N3.q6, S10, a row: `"nume_proc":"18267986","sinal":"CALM","data_pedido":"06-07-2020","clas_nice":"09 42"`
- N3.q7, S10, rows: `"nume_proc":"19331475","sinal":"INNER CALM","data_pedido":"16-03-2026","clas_nice":"09 16 41 44"`,
  `"nume_proc":"19401691","sinal":"CALM WHALE","data_pedido":"28-07-2026","clas_nice":"09 25 41"` and
  `"nume_proc":"19172193","sinal":"BEYOND CALM","data_pedido":"14-04-2025","clas_nice":"09 16 41 42 44"`
- N3.q8, S11, a row: `"nume_proc":"19370556","sinal":"PROOF","data_pedido":"22-05-2020","clas_nice":"09 36"`
- N3.q9, S11, a row: `"nume_proc":"19295648","sinal":"PROOF OF ASSET","data_pedido":"22-12-2025","clas_nice":"09 36 41 42"`
- N3.q10, S11, rows: `"nume_proc":"19448648","sinal":"TALKING PROOF","data_pedido":"11-11-2026","clas_nice":"09 41"`
  and `"nume_proc":"19428682","sinal":"VERACAPT PROOF OF REAL CAPTURE","data_pedido":"28-09-2026","clas_nice":"09 42"`
- N3.q11, S12, a row: `"nume_proc":"19090527","sinal":"CALMA","data_pedido":"13-10-2024","clas_nice":"09 16 41 42 44"`
- N3.q12, S1, the record's head: "1817193- CALM Trademark Holder Registration Date Expiration Date
  Nice classes CALM Rasa Technologies Inc. 05.04.2024 05.04.2034 09"
- N3.q13, S1, the transaction history: "Opposition end date 28.02.2025 Total provisional refusal of
  protection, EM : 08.05.2025, 2025/17 Gaz"
- N3.q14, S1, the transaction history: "Limitation, CA, EM, GB : 05.03.2026, 2026/8 Gaz"
- N3.q15, S1, the limitation's list, its end: "of chatbots for simulating conversations; all the
  foregoing not related to the transportation or to the automotive industry."
- N3.q16, S2, the record's head: "1706522- CALM HEALTH Trademark Holder Registration Date Expiration
  Date Nice classes CALM HEALTH Calm.com, Inc. 16.06.2022 16.06.2032 09, 41, 42, 44"
- N3.q17, S2, the transaction history: "Statement of grant of protection made under Rule 18ter(1),
  EM : 15.06.2023, 2023/22 Gaz"
- N3.q18, S3, the record's head: "1665984- PROOF Trademark Holder Registration Date Expiration Date
  Nice classes PROOF PROOF Holdings, Inc. 28.02.2022 28.02.2032 41, 42"
- N3.q19, S3, field 511, class 42: "Providing on-line non-downloadable software for use in the field
  of art."
- N3.q20, S3, the transaction history: "Statement of grant of protection made under Rule 18ter(1),
  EM : 17.11.2022, 2022/44 Gaz"
- N3.q21, S4, the record's head: "1865300- COUNTERPARTY AGREEMENT LANGUAGE MODEL (CALM) Trademark
  Holder Registration Date Expiration Date Nice classes COUNTERPARTY AGREEMENT LANGUAGE MODEL (CALM)
  Likezero Limited 19.02.2025 19.02.2035 09, 35, 36, 37, 38, 42, 45"
- N3.q22, S4, the transaction history: "Statement indicating the goods and services for which
  protection of the mark is granted under Rule 18ter(2)(ii), EM : 29.01.2026, 2026/3 Gaz"
- N3.q23, S5, the page: "An error occurred trying to retrieve your document. This may be due to the
  status of the document changing, or an error in the number specified."
- N3.q24, S6, §6(a): "the User shall not undertake the following unfair use: (i) more than 10 search
  related actions per minute from an IP address; and (ii) automated queries."

### Reading

1. No EU trade mark or international registration designating Portugal in INPI's index holds the
   words "proof of calm" or "proofofcalm" (N3.q1, N3.q2), and none in classes 9, 41 or 42 holds "of"
   and "calm" (N3.q3; S9's three rows are in classes 3, 5, 18, 25, 29, 30, 32, 33 and 35). INPI's index of EUTMs
   is not EUIPO's register; that the two hold the same marks is inference, not read.
2. The 2026-11-09 search's CALM marks of Calm.com (EUTMs 013876941 and 013876974) and Axiell
   (009674706) are still rows in INPI's index with the same classes (N3.q4, N3.q5). Their owners,
   status and renewal were not read (EUIPO and TMview refused or did not answer).
3. An EUTM row the 2026-11-09 search did not name: the sign CALM, number 18267986, dated 2020-07-06,
   classes 9 and 42 (N3.q6), the classes of the product's app and web app. Its owner, mark type and
   status were not read: INPI's detail of it failed. It is the nearest row found in both classes.
4. Other CALM rows in 9, 41 or 42 are wellness-type compounds (N3.q7) and CALMA, Spanish and
   Portuguese for calm, in 9, 41 and 42 (N3.q11). Among the 27 CALM rows in these classes, none
   holds a word for record, ledger, crypto, bitcoin or hold (S10, read row by row; inference from the
   list).
5. PROOF and "PROOF OF": EUTM application 019370556 is a row in classes 9 and 36 (N3.q8); INPI gives
   its date as 22-05-2020, where the 2026-11-09 search read "received 2026-05-26"; which is right,
   and its status, were not read. Proof of Asset 019295648 is a row in 9, 36, 41 and 42 (N3.q9).
   Among the 146 PROOF rows in 9, 41 and 42, none pairs PROOF with a word for calm, peace, zen,
   serenity or quiet (S11, read row by row; inference from the list).
6. Filed since 2026-11-09, in INPI's index: TALKING PROOF, 2026-11-11, classes 9 and 41 (N3.q10);
   no CALM row in these classes is dated after 2026-11-09 (S10). VERACAPT PROOF OF REAL CAPTURE,
   2026-09-28, classes 9 and 42 (N3.q10), predates the earlier search and was not named by it.
7. Rasa's CALM, IR 1817193, class 9 only, large-language-model software (N3.q12): its EU designation
   got a total provisional refusal on 2025-05-08, after an opposition period that ended 2025-02-28
   (N3.q13); the goods were limited on 2026-03-05 for the EU among others (N3.q14) to goods "not
   related to the transportation or to the automotive industry" (N3.q15). The record read shows no
   later EU event. That the refusal came from an opposition, who opposed, and whether the limitation
   ended it, are not established: no EUIPO decision was read.
8. Calm.com's CALM HEALTH, IR 1706522, classes 9, 41, 42 and 44 (N3.q16), is protected in the EU
   since the statement of grant of 2023-06-15 (N3.q17). PROOF Holdings' PROOF, IR 1665984, classes
   41 and 42 (N3.q18), is protected in the EU since 2022-11-17 (N3.q20) for goods and services "in
   the field of art" (N3.q19). Likezero's COUNTERPARTY AGREEMENT LANGUAGE MODEL (CALM), IR 1865300,
   holds classes 9 and 42 (N3.q21) and has an EU statement of the goods granted (N3.q22); which
   goods were granted was not read.
9. PROOF OF ACT, IR 1927303: the register gave an error page (N3.q23), so the record was not read.
10. International registrations designating the EU filed since 2026-11-09: not searched. Madrid
    Monitor's terms rule out automated queries (N3.q24) and TMview refused.

### Answer

Partly established. Established: no record in INPI's index holds "proof of calm" or "proofofcalm"
(N3.q1, N3.q2), and none in classes 9, 41 or 42 holds "of calm" (N3.q3); the earlier CALM EUTMs are
still indexed (N3.q4, N3.q5); a word-type CALM row in 9 and 42 (EUTM 18267986) was not named before
(N3.q6); TALKING PROOF was filed since (N3.q10); CALM HEALTH and PROOF (IRs) stand granted in the EU
(N3.q17, N3.q20); Rasa's CALM carries a total provisional refusal and a later limitation for the EU
(N3.q13 to N3.q15). Not established: any EUTM's owner or status; the outcome of the opposition to
Rasa's CALM; PROOF OF ACT; international registrations designating the EU filed since 2026-11-09.

## N4: INPI Portugal's national records, and Madrid records outside the EU

Question (#872): INPI's national records and Madrid records outside the EU, same terms and classes.

### Quotes

- N4.q1, S10, the answer's count: `{"success":true,"totalCount":27,` (a script counted the rows'
  `moda`: 27 EU trade marks, no national mark, no international registration).
- N4.q2, S13, a national row: `"moda":"marca nacional","nume_proc":"746678","sinal":"CALM","data_pedido":"23-05-2025","clas_nice":"20 37"`
- N4.q3, S11, a national row: `"moda":"marca nacional","nume_proc":"729896","sinal":"PROOF OF ATTENDANCE PROTOCOL","data_pedido":"07-08-2024","clas_nice":"42"`
- N4.q4, S14, the detail: `"fase_actual":"REGISTO CONCEDIDO","dt_ini_fase_actual":"26-11-2024"` and
  `"nome":"POAP INC"`
- N4.q5, S12, a national row: `"moda":"marca nacional","nume_proc":"777334","sinal":"O TEU LUGAR DE CALMA","data_pedido":"21-09-2026","clas_nice":"09 16 41"`
- N4.q6, S15, the detail: `"fase_actual":"PEDIDO-ESTUDO EM CURSO","dt_ini_fase_actual":"07-12-2026"`
  and `"nome":"PORTO EDITORA, LDA."`
- N4.q7, S1, field 832: "Designation(s) under the Madrid Protocol CA - EM - GB - JE"
- N4.q8, S2, field 832: "Designation(s) under the Madrid Protocol AU - BR - CA - CH - CN - CO - EM -
  GB - IN - JE - JP - KR - MX - NO - NZ"
- N4.q9, S3, field 832: "Designation(s) under the Madrid Protocol AU - CA - CH - CN - EM - GB - IN -
  JE - JP - KR - RU - TR"
- N4.q10, S4, field 832: "Designation(s) under the Madrid Protocol EM - US"

### Reading

1. No national Portuguese mark holds "proof of calm" or "proofofcalm" (N3.q1, N3.q2: the index holds
   national rows, N4.q2), and no national mark holding CALM is in classes 9, 41 or 42 (N4.q1). The 33
   national CALM rows are in other classes, such as CALM 746678 in 20 and 37 (N4.q2).
2. Of the four national PROOF rows in 9, 41 and 42, one is "PROOF OF": PROOF OF ATTENDANCE PROTOCOL,
   class 42 (N4.q3), registered for POAP INC since 2024-11-26 (N4.q4). The other three (BULLET
   PROOF, IMPACT PROOF and MED PROOF, in 35 or 41) hold no "of" and no word for calm (S11).
3. CALMA, Portuguese for calm, in national rows of 9, 41 or 42: O TEU LUGAR DE CALMA, Porto Editora,
   classes 9, 16 and 41, an application under examination since 2026-12-07 (N4.q5, N4.q6), and nine
   more in 41 or 42 whose signs name a café, architects, interiors, weddings, a cultural space,
   education, pilates and meditation (S12); none holds a word for record, ledger, crypto or hold.
   Their holders are not named here.
4. Madrid records outside the EU: the read records reach Canada, the UK and Jersey (Rasa's CALM,
   N4.q7), fourteen parties besides the EU for CALM HEALTH (N4.q8), eleven for PROOF (N4.q9) and the
   US for IR 1865300 (N4.q10). Their status in those parties was not read, and no other Madrid record
   was searched for (N3.q24).

### Answer

Partly established. Established: no national Portuguese record of "proof of calm" or "proofofcalm",
and no national CALM in classes 9, 41 or 42 (N3.q1, N3.q2, N4.q1); a granted national PROOF OF
ATTENDANCE PROTOCOL in class 42 (N4.q3, N4.q4); a pending national O TEU LUGAR DE CALMA in 9 and 41
(N4.q5, N4.q6); the non-EU parties the read IRs designate (N4.q7 to N4.q10). Not established: Madrid
records outside the EU beyond the four read.

## Open for LEGAL §9

- Is EUTM 18267986, CALM in classes 9 and 42, a live earlier mark? For: it is an EUTM row in 9 and
  42 (N3.q6). Against: nothing read gives its status or owner; INPI's detail failed and EUIPO
  answered 403. Cautious default: treat it as a live word mark CALM in 9 and 42 until EUIPO's record
  is read.
- What did the EU opposition to Rasa's CALM (IR 1817193) decide? For a live mark: the EU designation
  was limited on 2026-03-05 (N3.q14, N3.q15). Against: it carries a total provisional refusal for the
  EU (N3.q13) and no later EU event (S1). Cautious default: treat it as a possible earlier CALM in
  class 9.
- Are the Calm.com and Axiell CALM EUTMs still registered, and with which owners? For: still indexed
  with the same classes (N3.q4, N3.q5). Against: no status was read. Cautious default: treat them as
  live, as the 2026-11-09 search did.
- Madrid records outside the EU, and IRs designating the EU since 2026-11-09, were not searched
  (N3.q24). Cautious default: none is assumed absent; a search by hand in Madrid Monitor before the
  filing is the owner's step.
- Whether any of these marks is "confusingly similar" to Proof of Calm is a judgment no register
  states; no read here settles it.

## What this read cannot show

- EUIPO's own register: every EUTM status, owner, mark type, opposition and decision.
- Whether INPI's index holds every EUTM, or dead ones too; its rows carry no status.
- Records filed but not yet published, and figurative marks whose words are not indexed.
- Unregistered use, company names and domain names.
