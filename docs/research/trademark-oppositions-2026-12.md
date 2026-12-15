# The CALM mark owner's oppositions, and what an EU opposition has to show, 2026-12-15

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked or read it. One research agent read the registers and the law on 2026-12-15 for the name read at M4's start, two questions: N1, the oppositions of Calm.com, Inc., owner of the CALM marks found on 2026-11-09 (`docs/research/trademark-search.md`, Results 2), at the EUIPO and at the US Trademark Trial and Appeal Board (`docs/research/direction-review-2026-12.md` §3.8); N2, what an opposition to an EU trade mark has to show. Every quote was copied by script from the saved page and found again by a script search in that download, white space collapsed; " … " marks an omission within one provision; "inference" marks a step no quote carries; "data" marks a count or fact copied by script from the saved pages it names, without a quote. Whether PROOF OF CALM is confusingly similar to a CALM mark is not decided here and stays not established (ADR-0062). This file is dated and never edited; a later read is a new file.

## Sources

All read on 2026-12-15 by plain GET (curl), about 2 s apart per host.

- S1. Regulation (EU) 2017/1001 on the European Union trade mark, "Consolidated TEXT: 32017R1001 — EN — 01.12.2025" (the documentation tool, not the Official Journal), which names one amending act, Regulation (EU) 2023/2411. http://publications.europa.eu/resource/celex/02017R1001-20251201 (XHTML, with `Accept: application/xhtml+xml` and `Accept-Language: eng`; `Accept` alone gave HTTP 400). The SPARQL endpoint of S9 listed no later consolidation.
- S2. The same Regulation as published, OJ L 154, 16.6.2017: http://publications.europa.eu/resource/celex/32017R1001 (XHTML, same headers). Every S1 quote below is also in S2 word for word, so the 2023 amendment changed none of them.
- S3, S4. EUIPO Trade mark guidelines, Edition 2026 (in force 2026-07-01), Part C: S3 Section 2, Chapter 7 Global assessment, 1 Introduction, https://guidelines.euipo.europa.eu/2319054/1983183/trade-mark-guidelines/1-introduction; S4 Section 5 (Article 8(5) EUTMR), 3 Conditions of Application, https://guidelines.euipo.europa.eu/2319054/2045553/trade-mark-guidelines/3-conditions-of-application. The pages need JavaScript; their text was read as JSON from the API they call, https://guidelines.euipo.europa.eu/api/page/2319054/1983183 and `.../2045553` (HTTP 200).
- S5. TTABVUE, search by party "Calm.com", all statuses, HTML, three pages (`&page=2`, `&page=3`): https://ttabvue.uspto.gov/ttabvue/v?qt=adv&procstatus=All&pn=Calm.com ("Results as of 12/14/2026", US Eastern time).
- S6. TTABVUE, each proceeding S5 lists, https://ttabvue.uspto.gov/ttabvue/v?pno=NUMBER&pty=TYPE (TYPE OPP, CAN or EXT, as S5 links it), HTML: the marks, their status and the history entries.
- S7. USPTO TSDR, each target's status page, https://tsdr.uspto.gov/statusview/snSERIAL (HTML, HTTP 200; TSDR's API, which needs a key, was not used): goods, services and classes.
- S8. WIPO Madrid Monitor, IR 1706522 CALM HEALTH (holder Calm.com, Inc.): https://www3.wipo.int/madrid/monitor/en/showData.jsp?ID=ROM.1706522 (HTML). On the second fetch (2026-12-15) a first GET served an error page with HTTP 200 and one retry served the record (the second fetch's reading, not saved, so not established by quote): a Madrid Monitor error page does not show that a record is absent. The fix round did not fetch it again; its facts below come from the page saved on the first read.
- S9. The Publications Office's SPARQL endpoint, https://publications.europa.eu/webapi/rdf/sparql: titles of case-law documents (CELEX starting `62`) holding "EUIPO" and matching "calm.com" or "calm com" returned no row. A search, not a quote.

Not read: EUIPO eSearch plus, https://euipo.europa.eu/eSearch/ (connection reset); EUIPO's case-law database, https://euipo.europa.eu/eSearchCLW/ (its data API reset a plain request, so no search ran); TMview's detail API for EUTM 013876941 (HTTP 403, `{"error":"Forbidden"}`; no further TMview request); WIPO's Global Brand Database (a proof-of-work captcha on 2026-11-09; not tried).

## N1. Calm.com's oppositions

### Quotes

- N1.q1, S5, summary: "Number of results: 55"
- N1.q2, S6 91268892 (against SCHOOL OF CALM), entry 4: "NOTICE OF DEFAULT"
- N1.q3, S6 91268892, entry 5: "BD DECISION: OPP SUSTAINED"
- N1.q4, S7 88946962 (SCHOOL OF CALM), class 041: "Meditation training; Education services, namely, providing on-line courses in the field of meditation"
- N1.q5, S7 97423372 (THE ART OF CALM), class 041: "Educational services, namely, providing on-line live and pre-recorded classes, seminars, and workshops in the field of personal improvement and development of life skills"
- N1.q6, S7 97423372, Status: "Registered. The registration date is used to determine when post-registration maintenance documents are due."
- N1.q7, S7 99475053 (CALM IMPACT), class 009: "Downloadable software in the nature of a mobile application for providing coaching and educational services"
- N1.q8, S6 91310561 (against CALM IMPACT), entry 4: "W/DRAW OF APPLICATION"
- N1.q9, S6 91310561, entry 5: "BD DECISION: OPP DISMISSED W/O PREJ"
- N1.q10, S7 97400730 (CALM HUMBLE AND PATIENT), class 009: "Downloadable computer application software for mobile phones, namely, software for displaying wellness and personal improvement information"
- N1.q11, S7 98382353 (CALLM), class 042: "Providing temporary use of non-downloadable computer software for operating voice recognition"
- N1.q12, S7 98832734 (LITTLE CALM CORNER), Status: "An opposition after publication is pending at the Trademark Trial and Appeal Board."
- N1.q13, S8, the EU's second entry: "Statement of grant of protection made under Rule 18ter(1), EM : 15.06.2023, 2023/22 Gaz"
- N1.q14, S8, class 42: "Software as a service (SAAS) services featuring software for"
- N1.q15, S6 91298608 (against CALM MUSIC GURU), entry 17: "BD DECISION: OPP DISMISSED W/ PREJ"
- N1.q16, S6 91298608, entry 16: "MOT TO AMEND APPLICATION"
- N1.q17, S6 91298608, entry 5: "ANSWER"
- N1.q18, S6 91298608, entries 7, 10, 12 and 14: "P MOT TO SUSP W/ CONSENT PEND SETTL NEGOTIATIONS"
- N1.q19, S7 99445622 (ROOM FOR CALM), class 009: "Downloadable embroidery design patterns"
- N1.q20, S7 99575562 (CALMCONNECT), class 041: "Providing online non-downloadable videos in the field of learning and education"
- N1.q21, S8, the EU's first entry: "Ex Officio examination completed but opposition or observations by third parties still possible, under Rule 18bis(1), EM : 23.02.2023, 2023/6 Gaz"
- N1.q22, S8, the same entry: "EM 450 Publication number and date 2023/6 Gaz, 23.02.2023 Opposition end date 10.05.2023"

### The 55 proceedings, one row per target application

Copied by script from S5 to S7, newest first. Opp. opposition, Canc. petition to cancel, Ext. request for more time to oppose; each with its filing year and the Board's decision entry without "BD DECISION:". Status: the target's status on S6. Notes: Calm.com defends (else it is the plaintiff or asks for time); of-shape, for-shape ("<word> of calm", "<word> for calm"); S (software or an application in class 9 or 42 on S7); E (education, courses, classes or training in class 41 on S7). Defendants' names are left out: some are natural persons.

| # | Target mark (US serial) | Classes | Proceedings | Status | Notes |
| - | - | - | - | - | - |
| 1 | CALM IMPACT (99475053) | 9, 41 | Opp. 91310561 (2026): OPP DISMISSED W/O PREJ; Ext. 99475053 (2026) | ABANDONED - AFTER INTER-PARTES DECISION | S, E |
| 2 | CALMCONNECT (99575562) | 41 | Ext. 99575562 (2026) | REQUEST FOR EXTENSION OF TIME TO FILE OPPOSITION | E |
| 3 | ROOM FOR CALM (99445622) | 9, 26 | Ext. 99445622 (2026) | REGISTERED | for-shape |
| 4 | CALM SOUL WELLNESS (99269522) | 16, 25, 44 | Ext. 99269522 (2026) | NOTICE OF ALLOWANCE - ISSUED |  |
| 5 | LITTLE CALM CORNER (98832734) | 9, 41, 44 | Opp. 91302447 (2025); Ext. 98832734 (2025) | OPPOSITION PENDING | E |
| 6 | CALMMM (98735940) | 41 | Opp. 91301133 (2025): OPP SUSTAINED; Ext. 98735940 (2025) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 7 | HELLO CALM (98780354) | 41, 44 | Ext. 98780354 (2025) | REGISTERED | E |
| 8 | DAILY CALM (87203580) | 9, 16, 35, 41 | Canc. 92089131 (2025): CAN DENIED W/O PREJ | CANCELLATION TERMINATED - SEE TTAB RECORDS | Calm.com defends, S, E |
| 9 | CALM AVENUE (98873955) | 35 | Ext. 98873955 (2025) | ABANDONED - EXPRESS AFTER PUB |  |
| 10 | CALM & COOL SCHOOL (98492910) | 41 | Ext. 98492910 (2025) | REGISTERED | E |
| 11 | THE CALM CODE (98726850) | 41 | Ext. 98726850 (2025) | ABANDONED - EXPRESS AFTER PUB | E |
| 12 | CALM MUSIC GURU (98246115) | 9 | Opp. 91298608 (2025): OPP DISMISSED W/ PREJ; Ext. 98246115 (2025) | REGISTERED |  |
| 13 | VIRTUALLY CALM (98480721) | 44 | Opp. 91298513 (2025): OPP SUSTAINED; Ext. 98480721 (2025) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 14 | EVERCALM (98529101) | 41, 44 | Ext. 98529101 (2025) | REGISTERED |  |
| 15 | CALLM (98382353) | 42 | Ext. 98382353 (2025) | REGISTERED | S |
| 16 | CALM PATH PSYCHOLOGICAL SERVICES, INC. (98466734) | 44 | Ext. 98466734 (2024) | REGISTERED |  |
| 17 | CALMLORIE (98161491) | 41 | Opp. 91295122 (2024): OPP SUSTAINED; Ext. 98161491 (2024) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 18 | CALMDOJO (98077501) | 27, 28 | Ext. 98077501 (2024) | ABANDONED - NO STATEMENT OF USE FILED |  |
| 19 | CALMCHANGE (97837702) | 16, 41 | Opp. 91292633 (2024): OPP DISMISSED W/O PREJ; Ext. 97837702 (2024) | ABANDONED - AFTER INTER-PARTES DECISION | E |
| 20 | THE CALM METHOD (97842633) | 41 | Opp. 91291501 (2024): OPP SUSTAINED; Ext. 97842633 (2024) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 21 | CALM HUMBLE AND PATIENT (97400730) | 9 | Opp. 91287903 (2023): OPP SUSTAINED; Ext. 97400730 (2023) | ABANDONED - AFTER INTER-PARTES DECISION | S |
| 22 | ORGANIZED CALM (97317304) | 9 | Opp. 91285335 (2023): OPP SUSTAINED; Ext. 97317304 (2023) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 23 | THE ART OF CALM (97423372) | 41 | Ext. 97423372 (2023) | REGISTERED | of-shape, E |
| 24 | CALM AND STRONG (90576187) | 41 | Ext. 90576187 (2023) | REGISTERED | E |
| 25 | CALM CLUB LDN (88495685) | 16, 21, 28, 35 | Opp. 91282030 (2022): OPP DISMISSED W/O PREJ; Ext. 88495685 (2022) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 26 | CALM (88121296) | 29 | Ext. 88121296 (2022) | REGISTERED |  |
| 27 | CALM CREATING AWARENESS LIVING MINDFULLY (86583930) | 41 | Ext. 86583930 (2022) | REGISTERED | E |
| 28 | CALM+ (90574099) | 5 | Ext. 90574099 (2022) | REGISTERED |  |
| 29 | CALMERRY (90448083) | 44 | Ext. 90448083 (2022) | REGISTERED |  |
| 30 | CALMKIDDO (88138966) | 28, 41 | Canc. 92077473 (2021): CAN GRANTED | CANCELLED - SECTION 7 | E |
| 31 | SCHOOL OF CALM (88946962) | 41 | Opp. 91268892 (2021): OPP SUSTAINED; Ext. 88946962 (2021) | ABANDONED - AFTER INTER-PARTES DECISION | of-shape, E |
| 32 | CALM IT DOWN (90120923) | 9, 41 | Ext. 90120923 (2021) | REGISTERED |  |
| 33 | CALMA RECORDS (88949985) | 41 | Ext. 88949985 (2020) | REGISTERED | E |
| 34 | TAKE A DEEP BREATH (75878056) | 41 | Canc. 92073190 (2020): CAN DENIED W/PREJ | CANCELLATION TERMINATED - SEE TTAB RECORDS | E |
| 35 | KALM KIDS (88523957) | 35 | Ext. 88523957 (2019) | ABANDONED - EXPRESS AFTER PUB |  |
| 36 | CALMPREHENSION (88379002) | 9 | Opp. 91252595 (2019): OPP DISMISSED W/O PREJ; Ext. 88379002 (2019) | ABANDONED - AFTER INTER-PARTES DECISION |  |
| 37 | CALMIST (88136680) | 35, 41, 44 | Opp. 91249078 (2019): OPP SUSTAINED; Ext. 88136680 (2019) | ABANDONED - AFTER INTER-PARTES DECISION | E |
| 38 | CALM (86574900) | 9, 16, 35, 41 | Opp. 91230939 (2016): DISMISSED W/ PREJ; Ext. 86574900 (2016) | ABANDONED - NO STATEMENT OF USE FILED | Calm.com defends, E |
| 39 | CALM (86574823) | 9, 16, 35, 41 | Opp. 91230791 (2016): DISMISSED W/ PREJ; Ext. 86574823 (2016) | REGISTERED | Calm.com defends, E |

### Reading

- S5 lists 55 proceedings naming Calm.com, Inc. (N1.q1), not §3.8's 53; this read cannot say how that count was made. Data (S5, by script): Calm.com is plaintiff or asks for time in 50 (14 oppositions, 2 petitions to cancel, 34 requests for time) and defends its CALM and DAILY CALM in 5.
- Its 14 oppositions, data from S6's history entries (by script): 8 sustained, 4 after a notice of default (quoted example: N1.q2, N1.q3) and 4 after the applicant withdrew (data only, no quote); 4 dismissed without prejudice after the applicant withdrew (quoted example: N1.q8, N1.q9); 1, 91298608 against CALM MUSIC GURU, dismissed with prejudice (N1.q15) after an answer (N1.q17), four consented suspensions pending settlement negotiations (N1.q18) and a motion to amend the application (N1.q16), the mark then registered (table, row 12); 1 pending (N1.q12). Inference from the history entries: none reached a decision on the merits, so no Board view of confusion with CALM exists in them; no decision PDF was read.
- Data (the table, by script from S5 to S7): of the 20 targets with a request for time only, 14 registered, among them THE ART OF CALM in class 41 education (N1.q5, N1.q6) and CALLM in class 42 software (N1.q11).
- "<word> of calm": SCHOOL OF CALM (class 41 meditation courses, N1.q4), opposed in 2021, the opposition sustained after default (N1.q2, N1.q3) and the application abandoned (table, row 31); THE ART OF CALM (class 41), time asked in 2023 and no opposition listed (data, S5), registered (N1.q5, N1.q6). ROOM FOR CALM (classes 9 and 26, among them embroidery patterns, N1.q19) registered after a request for time (table, row 3).
- Software or education in 9, 41 or 42 in 2026: CALM IMPACT (a coaching app, N1.q7), opposed, then withdrawn by its applicant (N1.q8, N1.q9); CALMCONNECT (class 41 videos, N1.q20), time asked (table, row 2). Earlier: CALM HUMBLE AND PATIENT (a wellness app, N1.q10), opposed, the opposition sustained after the applicant withdrew and the application abandoned (data, S6 91287903; table, row 21).
- CALM HEALTH holds protection in the EU (N1.q13) with class 42 software services (N1.q14). Its record has two EU entries, data by script from S8's saved page: a Rule 18bis(1) notice published 23.02.2023 that opposition was still possible, with "Opposition end date 10.05.2023" (N1.q21, N1.q22), and the Rule 18ter(1) statement of grant, gazette 2023/22 of 15.06.2023 (N1.q13). The record shows no refusal for the EU (data: besides these two and the designation itself, no entry of the record names EM). Inference, carried by no quote: an EUIPO opposition would appear in the Madrid record as an EM entry, a provisional refusal, so none was filed.
- At the EUIPO: not established. The registers did not answer (Sources, Not read). S9 found no court case naming Calm.com, which is no proof that none exists.

### Answer

At the US Board, Calm.com opposes or asks for time against marks built on CALM, in classes 5 to 44 by the table's data, including "<word> of calm" (N1.q2 to N1.q6) and software and education in 9, 41 and 42 (N1.q7 to N1.q11, N1.q20). Of its 13 oppositions that ended, 12 ended after a notice of default or the applicant's withdrawal (data, S6; quoted examples N1.q2, N1.q3, N1.q8, N1.q9). One, 91298608 against CALM MUSIC GURU, ran its course otherwise: an answer (N1.q17), four consented suspensions pending settlement negotiations (N1.q18), a motion to amend the application (N1.q16), then dismissal with prejudice (N1.q15), and the mark registered (table, row 12). Inference from the history entries, with no decision PDF read: none of the 14 ended in a decision on the merits. THE ART OF CALM registered (N1.q6) and CALLM is registered (table, row 15) after Calm.com asked for time, and S5 lists no opposition against either (data). Its oppositions at the EUIPO are not established.

## N2. What an EU opposition has to show

### Quotes

S1, each also in S2:

- N2.q1, Art. 8(1), opening words: "Upon opposition by the proprietor of an earlier trade mark, the trade mark applied for shall not be registered:"
- N2.q2, Art. 8(1)(a): "if it is identical with the earlier trade mark and the goods or services for which registration is applied for are identical with the goods or services for which the earlier trade mark is protected;"
- N2.q3, Art. 8(1)(b): "if, because of its identity with, or similarity to, the earlier trade mark and the identity or similarity of the goods or services covered by the trade marks there exists a likelihood of confusion on the part of the public in the territory in which the earlier trade mark is protected; the likelihood of confusion includes the likelihood of association with the earlier trade mark."
- N2.q4, Art. 8(5): "Upon opposition by the proprietor of a registered earlier trade mark within the meaning of paragraph 2, the trade mark applied for shall not be registered where it is identical with, or similar to, an earlier trade mark, irrespective of whether the goods or services for which it is applied are identical with, similar to or not similar to those for which the earlier trade mark is registered, where, in the case of an earlier EU trade mark, the trade mark has a reputation in the Union or, in the case of an earlier national trade mark, the trade mark has a reputation in the Member State concerned, and where the use without due cause of the trade mark applied for would take unfair advantage of, or be detrimental to, the distinctive character or the repute of the earlier trade mark."
- N2.q5, Art. 46(1), opening words and point (a): "Within a period of three months following the publication of an EU trade mark application, notice of opposition to registration of the trade mark may be given on the grounds that it may not be registered under Article 8: … by the proprietors of earlier trade marks referred to in Article 8(2) as well as licensees authorised by the proprietors of those trade marks, in respect of Article 8(1) and (5);"
- N2.q6, Art. 47(2): "If the applicant so requests, the proprietor of an earlier EU trade mark who has given notice of opposition shall furnish proof that, during the five-year period preceding the date of filing or the date of priority of the EU trade mark application, the earlier EU trade mark has been put to genuine use in the Union in connection with the goods or services in respect of which it is registered and which he cites as justification for his opposition, or that there are proper reasons for non-use, provided that the earlier EU trade mark has at that date been registered for not less than five years. In the absence of proof to this effect, the opposition shall be rejected. If the earlier EU trade mark has been used in relation to only part of the goods or services for which it is registered it shall, for the purposes of the examination of the opposition, be deemed to be registered in respect only of that part of the goods or services."
- N2.q7, Art. 47(3): "Paragraph 2 shall apply to earlier national trade marks referred to in Article 8(2)(a), by substituting use in the Member State in which the earlier national trade mark is protected for use in the Union."
- N2.q8, Art. 47(5): "If examination of the opposition reveals that the trade mark may not be registered in respect of some or all of the goods or services for which the EU trade mark application has been made, the application shall be refused in respect of those goods or services. Otherwise the opposition shall be rejected."
- N2.q9, Art. 58(1)(a): "if, within a continuous period of five years, the trade mark has not been put to genuine use in the Union in connection with the goods or services in respect of which it is registered, and there are no proper reasons for non-use; however, no person may claim that the proprietor's rights in an EU trade mark should be revoked where, during the interval between expiry of the five-year period and filing of the application or counterclaim, genuine use of the trade mark has been started or resumed;"
- N2.q15, Art. 58(1)(a), its last clause: "the commencement or resumption of use within a period of three months preceding the filing of the application or counterclaim which began at the earliest on expiry of the continuous period of five years of non-use shall, however, be disregarded where preparations for the commencement or resumption occur only after the proprietor becomes aware that the application or counterclaim may be filed;"
- N2.q10, Art. 49(1): "The applicant may at any time withdraw his EU trade mark application or restrict the list of goods or services contained therein."
- N2.q16, Art. 203: "For the purposes of applying Article 18(1), Article 47(2), Article 58(1)(a) and Article 64(2), the date of publication pursuant to Article 190(2) shall take the place of the date of registration for the purpose of establishing the date as from which the mark which is the subject of an international registration designating the Union shall be put to genuine use in the Union."
- N2.q17, Art. 190(2): "If no refusal of protection of an international registration designating the Union has been notified in accordance with Article 5(1) and (2) of the Madrid Protocol or if any such refusal has been withdrawn, the Office shall publish this fact, together with the number of the international registration and, where applicable, the date of publication of such registration in the Gazette published by the International Bureau."
- N2.q18, Art. 46(2): "Notice of opposition to registration of the trade mark may also be given, subject to the conditions laid down in paragraph 1, in the event of the publication of an amended application in accordance with the second sentence of Article 49(2)."
- N2.q11, S3: "A likelihood of confusion (including a likelihood of association) exists if there is a risk that the public might believe that the goods or services in question, under the assumption that they bear the marks in question, come from the same undertaking or, as the case may be, from economically linked undertakings."
- N2.q12, S3: "likelihood of confusion must be appreciated globally, taking into account all the factors relevant to the circumstances of the case"
- N2.q13, S4, of Article 8(5)'s conditions: "These conditions are cumulative and failure to satisfy any one of them is sufficient to render that provision inapplicable"
- N2.q14, S4, the fourth condition: "such use must be without due cause"

### Reading

- Art. 8(1)(b): the opponent shows identical or similar signs, identical or similar goods or services, and from both a likelihood of confusion where its mark is protected (N2.q1, N2.q3), read globally (N2.q11, N2.q12). The article's other ground, 8(1)(a), needs identical signs and goods (N2.q2); inference: PROOF OF CALM is not CALM, so it does not apply.
- Art. 8(5), the exception to the goods' similarity, open to the proprietor of a registered earlier mark (N2.q4): a sign identical with or similar to the earlier mark; the earlier mark's reputation, in the Union for an EU mark or in the Member State concerned for a national mark; use without due cause; and use that would take unfair advantage of, or be detrimental to, the distinctive character or the repute of the earlier mark, whatever the goods (N2.q4, N2.q14); the conditions are cumulative (N2.q13).
- The opposition runs three months from publication (N2.q5), and may also follow the publication of an amended application (N2.q18). On the applicant's request the opponent proves genuine use in the Union in the five years before the application's filing date or date of priority, for the goods it relies on, or proper reasons for non-use, but only for a mark then registered five years or more; without proof the opposition fails, and partial use counts for that part (N2.q6; national marks, N2.q7). A refusal may cover some goods only (N2.q8); the applicant may restrict its list at any time (N2.q10). Revocation for non-use is a separate route: use started or resumed after the five years and before the application saves the mark (N2.q9), except use in the three months before the application that began at the earliest when the five years of non-use expired, where the preparations came only after the proprietor became aware that the application may be filed (N2.q15).
- The Calm.com EUTMs' registration dates were not read here (Sources, Not read); `docs/research/trademark-search.md` records them as renewed to 2035, unchecked by this read. CALM HEALTH's EU statement of grant is in gazette 2023/22 of 15.06.2023 (N1.q13). For an international registration designating the Union, Art. 47(2)'s condition that the earlier mark be registered for not less than five years counts from the EUIPO's publication under Art. 190(2), not from registration (N2.q16, N2.q17); the five years of use to be proved still run back from the opposed application's filing or priority date (N2.q6). The Madrid record does not show the date of that publication and the EUIPO's register was not read. The record's EU statement of grant was received by the International Bureau on 26.05.2023 and published in gazette 2023/22 of 15.06.2023 (data, S8). Inference only, if the EUIPO's publication came no earlier than the receipt of 26.05.2023 (the gazette's 15.06.2023 gives the same answer): proof of use could not be asked of CALM HEALTH in an opposition to an application filed or with priority before 2028.

### Answer

An EU opposition on the CALM marks must show, under Art. 8(1)(b), identical or similar signs, identical or similar goods or services and from both a likelihood of confusion, appreciated globally (N2.q3, N2.q12). Or, under Art. 8(5) and whatever the goods, four conditions, which are cumulative (N2.q13): a sign identical with or similar to a registered earlier mark; that mark's reputation, in the Union for an EU mark or in the Member State concerned for a national one; use of the mark applied for without due cause (N2.q14); and use that "would take unfair advantage of, or be detrimental to, the distinctive character or the repute of the earlier trade mark" (N2.q4). Against an earlier EU mark registered five years or more at the application's filing or priority date, the applicant can make the opponent prove that the earlier mark "has been put to genuine use in the Union in connection with the goods or services in respect of which it is registered and which he cites as justification for his opposition, or that there are proper reasons for non-use", in the five years before that filing or priority date; "In the absence of proof to this effect, the opposition shall be rejected" (N2.q6). For an international registration designating the Union, the five years of registration count from the EUIPO's publication under Art. 190(2) (N2.q16), while the five years of use still run back from the application's filing or priority date (N2.q6). Whether PROOF OF CALM meets that test is not established.

## Open for LEGAL §9

- Calm.com's EUIPO oppositions: not established. Cautious default: the filing waits for a read of the EUIPO register (eSearch plus or TMview, by hand), or the owner files knowing it was not read.
- Likelihood of confusion with the CALM marks in classes 9, 41 and 42: not established. One side: Calm.com opposed SCHOOL OF CALM for "Meditation training; Education services, namely, providing on-line courses in the field of meditation" (N1.q4), ending "BD DECISION: OPP SUSTAINED" (N1.q3). The other: THE ART OF CALM, class 41, reads "Registered. The registration date is used to determine when post-registration maintenance documents are due." (N1.q6) after only a request for time. The EU test asks whether "there exists a likelihood of confusion on the part of the public" (N2.q3), appreciated "globally" (N2.q12). Cautious default: the name is not used in a way that leans on calm as meditation or wellness.
- Proof of use as a defence: rests on the Calm.com EUTMs' registration dates, not read here.

## What this read cannot show

- Oppositions at the EUIPO or at national offices: those registers did not answer.
- Settlements, letters or coexistence agreements that never reached a register.
- How the Board, the EUIPO or a court would read PROOF OF CALM. Inference from the history entries, as in N1's Reading: none of the 14 oppositions reached a decision on the merits. The three petitions to cancel, CALMKIDDO (92077473, CAN GRANTED, the mark CANCELLED - SECTION 7), TAKE A DEEP BREATH (92073190, CAN DENIED W/PREJ) and DAILY CALM (92089131, CAN DENIED W/O PREJ), ended as the table shows (data); how they were decided is not established, since this read did not read their histories or decisions. US law is not the EU test. S7's goods are current lists, which may have been amended.
