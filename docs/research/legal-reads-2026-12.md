# The M3 legal reads, 2026-12-07

Research for product design under ADR-0062: not advice, and no lawyer or attorney was hired, asked
or read it. Three research agents read the primary sources on 2026-12-07, one part each: part a R1,
R2 and R7 (Directive (EU) 2024/2853, Directive 2005/29/EC, Directive 98/6/EC and the Portuguese
consumer acts), part b R3, R4 and R6 (the lawyers' and accountants' acts, the ePrivacy Directive and
the tax-figures door), part c R5, C1, C2 and R8 (MiCA, ESMA's texts and register, MiFID II and
Delegated Regulation 2017/565). An assembler agent merged the parts the same day, copying every quote
byte for byte by script from the parts' files; a second agent verifies each quoted source in the
pull request's verification table. The fix round the same day corrected what the second agents read
otherwise and added four quotes copied by script from their rows (R3.q17, R5.q16, R7.q16, R8.q15),
each marked as such, then aligned the answers and cautious defaults with the reviewers' findings
(R2's invitation to purchase treated as the cautious side, R3's door-line placement, R5's names read
alike against those read from a person's file, R8's condition and inference), changing no quote.
The questions R1 to R7 are `docs/ROADMAP.md` M3, Done when 2;
C1 and C2 are the carry-overs of the session "The legal reads"; R8 is `docs/LEGAL.md` §9's second
item of 2026-12-07, added by the orchestrator. Every claim names the quote it rests on; a step that
rests on no quote says "inference"; a question no quote settles is written as not established and
goes to `docs/LEGAL.md` §9 with the cautious default the product follows until a later read. This
file is dated and never edited; a later read is a new file.

## Sources

Every source was read on 2026-12-07. S1 to S23 are part a's labels; S24 to S33 label part b's
sources, which its quotes name by the act; S34 to S42 are part c's S1 to S9, renumbered here in its
source list and its prose, never inside a quoted passage.

How EU acts were read: `https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:<number>` and
the ELI form `https://eur-lex.europa.eu/eli/dir/2024/2853/oj/eng` both answered HTTP 202 with an
empty body on 2026-12-07 (EUR-Lex's bot check), so each EU act was read from the Publications
Office's repository behind EUR-Lex, `http://publications.europa.eu/resource/celex/<number>`, with
`Accept: application/xhtml+xml` (curl `-L`), which serves the same Official Journal document
(the orchestrator's fallback of 2026-12-07). The second agents' fetch the same day got HTTP 400
from the CELEX form with that header alone and the XHTML once `Accept-Language: eng` stood beside
it; the cellar addresses named below answered with `Accept` alone. Portuguese acts: diariodarepublica.pt renders by script
and served no text to curl or WebFetch, so they were first read from the consolidated texts of the
Procuradoria-Geral Regional de Lisboa (PGDL), "consolidated by the Procuradoria-Geral Regional de
Lisboa, not the official journal", each with the version and last amendment the PGDL names (S3, S4,
S8, S10 to S12). A second pass the same day reached the Diário da República's own PDFs: the old
address `https://dre.pt/application/conteudo/<id>` redirects (curl `-L`) to the act's PDF on
files.diariodarepublica.pt, and the PDF addresses that web searches pointed to were fetched directly
(S13 to S21). Each Portuguese quote names the official text that holds its wording: the original act
where no later act rewords the article, otherwise the amending act. pdftotext gave the text of every
PDF but S13, a 1989 scan, whose three pages were read by eye from images rendered by script. The
Código do IVA was read on the tax authority's portal (S22, S23).

Each quote of R5, C1 and R8 (sources S34 to S42) is cut from the downloaded text by a script, byte for byte, with line breaks and
runs of spaces collapsed to one space; " … " marks an omission within the same article.

- S1. Directive (EU) 2024/2853 of 23 October 2024 on liability for defective products and repealing
  Council Directive 85/374/EEC, OJ L, 2024/2853, 18.11.2024 (ELI
  http://data.europa.eu/eli/dir/2024/2853/oj), the original act (not amended).
  http://publications.europa.eu/resource/celex/32024L2853 (XHTML, English), read 2026-12-07.
- S2. National transposition measures notified for Directive (EU) 2024/2853: the Publications
  Office's SPARQL endpoint, https://publications.europa.eu/webapi/rdf/sparql, query for every work
  whose CELEX number starts `72024L2853` (the numbers EUR-Lex gives to national measures), run
  2026-12-07. It returned 19 measures (Hungary, Lithuania, Croatia, Germany, Slovakia, Italy) and
  none whose number holds `PRT`.
- S3. Decreto-Lei n.º 383/89, de 6 de novembro (responsabilidade decorrente de produtos defeituosos),
  consolidated by the Procuradoria-Geral Regional de Lisboa, not the official journal: its 2nd
  version, "a mais recente", with the one amendment it names, DL n.º 131/2001, de 24/04.
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=729&tabela=leis, read 2026-12-07.
- S4. Decreto-Lei n.º 84/2021, de 18 de outubro (direitos do consumidor na compra e venda de bens,
  conteúdos e serviços digitais), consolidated by the Procuradoria-Geral Regional de Lisboa, not the
  official journal: "O diploma ainda não sofreu alterações" (no amendment named).
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3471&tabela=leis, read 2026-12-07.
- S5. Directive 2005/29/EC (unfair commercial practices), the consolidated text "Consolidated TEXT:
  32005L0029 — EN — 28.05.2022" (the documentation tool, not the Official Journal), read with S6 for
  the later amendment.
  http://publications.europa.eu/resource/celex/02005L0029-20220528 (XHTML, English), read
  2026-12-07. A later consolidation, `02005L0029-20240326`, answered HTTP 404 the same day.
- S6. Directive (EU) 2024/825 of 28 February 2024 (empowering consumers for the green transition),
  OJ L, 2024/825, 6.3.2024, the amendment of S5 after its consolidation date. Its Article 1 amends
  S5's Article 2 (adds point (ca) and points (o) to (w)), Article 6(1)(b), Article 6(2), Article 7
  (adds paragraph 7) and Annex I (adds points 2a, 4a to 4c, 10a and 23d to 23j); it does not change
  any provision of S5 quoted below (read of its Article 1, 2026-12-07).
  http://publications.europa.eu/resource/celex/32024L0825 (XHTML, English), read 2026-12-07.
- S7. Commission Notice, Guidance on the interpretation and application of Directive 2005/29/EC,
  OJ C 526, 29.12.2021, p. 1 (2021/C 526/01), the regulator's text, not the law.
  http://publications.europa.eu/resource/celex/52021XC1229%2805%29 (XHTML, English), read
  2026-12-07.
- S8. Decreto-Lei n.º 57/2008, de 26 de março (práticas comerciais desleais), consolidated by the
  Procuradoria-Geral Regional de Lisboa, not the official journal: its 5th version, "a mais recente",
  from Lei n.º 10/2023, de 03/03, after DL n.º 205/2015, DL n.º 9/2021 and DL n.º 109-G/2021.
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=1067&tabela=leis, read 2026-12-07.
- S9. Directive 98/6/EC (indication of the prices of products offered to consumers), the
  consolidated text "Consolidated TEXT: 31998L0006 — EN — 28.05.2022", amended by Directive (EU)
  2019/2161 (its M1); a later consolidation, `01998L0006-20240101`, answered HTTP 404 on 2026-12-07.
  http://publications.europa.eu/resource/celex/01998L0006-20220528 (XHTML, English), read
  2026-12-07.
- S10. Decreto-Lei n.º 162/99, de 13 de maio, whose annex republishes Decreto-Lei n.º 138/90, de 26
  de abril (indicação de preços), consolidated by the Procuradoria-Geral Regional de Lisboa, not the
  official journal. DL 138/90 as republished in 1999; its later amendments are named in S11 and
  S19.
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=177&tabela=leis, read 2026-12-07.
- S11. Decreto-Lei n.º 109-G/2021, de 10 de dezembro, which amends DL 138/90 for the third time,
  consolidated by the Procuradoria-Geral Regional de Lisboa, not the official journal.
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3539&tabela=leis, read 2026-12-07.
- S12. Decreto-Lei n.º 9/2021, de 29 de janeiro (regime jurídico das contraordenações económicas),
  which amends DL 138/90 for the second time, consolidated by the Procuradoria-Geral Regional de
  Lisboa, not the official journal.
  https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3420&tabela=leis, read 2026-12-07.
- S13. Decreto-Lei n.º 383/89, de 6 de novembro, the official publication: Diário da República, I
  série, n.º 255, 6 November 1989, pp. 4880 to 4882 (a scan; read by eye).
  https://files.diariodarepublica.pt/1s/1989/11/25500/48804882.pdf (from
  https://dre.pt/application/conteudo/550177), read 2026-12-07.
- S14. Decreto-Lei n.º 131/2001, de 24 de abril, the official publication: Diário da República, I
  série-A, n.º 96, 24 April 2001, p. 2337. Its Article 1 rewords articles 8.º and 9.º of DL 383/89
  and no other; its Article 2 revokes art. 3.º n.º 2 and art. 8.º n.º 2 (the second agent's read of
  2026-12-07; no quote here rests on either). https://files.diariodarepublica.pt/1s/2001/04/096a00/23372337.pdf (from
  https://dre.pt/application/conteudo/165044), read 2026-12-07.
- S15. Decreto-Lei n.º 84/2021, de 18 de outubro, the official publication: Diário da República, 1.ª
  série, n.º 202, 18 October 2021, pp. 4 to 29.
  https://files.diariodarepublica.pt/1s/2021/10/20200/0000400029.pdf, read 2026-12-07.
- S16. Decreto-Lei n.º 57/2008, de 26 de março, the official publication: Diário da República, 1.ª
  série, n.º 60, 26 March 2008, pp. 1747 to 1754.
  https://files.diariodarepublica.pt/1s/2008/03/06000/0174701754.pdf, read 2026-12-07.
- S17. Decreto-Lei n.º 205/2015, de 23 de setembro, the official publication: Diário da República, 1.ª
  série, n.º 186, 23 September 2015, pp. 8439 to 8441. It rewords articles 1.º, 7.º, 8.º and 21.º
  of DL 57/2008; in article 7.º only paragraph 3, in article 8.º point (e) among others.
  https://files.diariodarepublica.pt/1s/2015/09/18600/0843908441.pdf, read 2026-12-07.
- S18. Decreto-Lei n.º 109-G/2021, de 10 de dezembro, the official publication: Diário da República,
  1.ª série, n.º 238, 1.º suplemento, 10 December 2021, pp. 21-(2) to 21-(52). Its Article 3 rewords
  articles 1.º, 2.º, 4.º and 10.º of DL 138/90; its Article 5 rewords articles 3.º, 7.º, 8.º, 9.º, 10.º, 14.º
  and 19.º of DL 57/2008, and in those it marks as unchanged ("[…]") every point quoted below from
  S16 and S17. https://files.diariodarepublica.pt/1s/2021/12/23801/0000200052.pdf, read 2026-12-07.
- S19. Lei n.º 10/2023, de 3 de março, the official publication: Diário da República, 1.ª série, n.º
  45, 3 March 2023, pp. 11 to 39. It is the fourth amendment of DL 138/90 (article 11.º only) and the
  fourth of DL 57/2008 (article 21.º only).
  https://files.diariodarepublica.pt/1s/2023/03/04500/0001100039.pdf (from
  https://dre.pt/application/conteudo/208124552), read 2026-12-07.
- S20. Decreto-Lei n.º 162/99, de 13 de maio, the official publication, whose annex republishes DL
  138/90: Diário da República, I série-A, n.º 111, 13 May 1999, pp. 2543 to 2548. Its article 1.º
  holds the wording of DL 138/90 art. 6.º n.º 1 that R7.q8 quotes, "o preço total"; the annex's
  republication of that paragraph reads "o preço expresso", without "total".
  https://files.diariodarepublica.pt/1s/1999/05/111a00/25432548.pdf, read 2026-12-07.
- S21. Decreto-Lei n.º 9/2021, de 29 de janeiro, the official publication: Diário da República, 1.ª
  série, n.º 20, 29 January 2021, pp. 4 to 206. It rewords articles 11.º, 12.º and 13.º of DL 138/90
  and article 21.º of DL 57/2008.
  https://files.diariodarepublica.pt/1s/2021/01/02000/0000400206.pdf, read 2026-12-07.
- S22. Código do IVA, article 53.º (âmbito de aplicação no território nacional), on the Autoridade
  Tributária e Aduaneira's portal, in the wording of Decreto-Lei n.º 35/2025, de 24 de março, the
  last of the four amending acts the page lists.
  https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/artigo-53-o-do-civa.aspx
  (curl, 2026-12-07; the page address was taken from the code's index,
  https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/codigo-do-iva-indice.aspx).
- S23. Código do IVA, article 57.º, on the same portal, a consolidated text that marks the article
  "(Redação do Decreto-Lei n.º 35/2025, de 24 de março)".
  https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/iva57.aspx
  (curl, 2026-12-07).
- S24. Lei n.º 10/2024, de 19 de janeiro, Regime Jurídico dos Atos de Advogados e Solicitadores, as
  published in the Diário da República, 1.ª série, n.º 14, 19 January 2024, pp. 112 to 117: the
  journal's PDF, https://files.diariodarepublica.pt/1s/2024/01/01400/0011200117.pdf, downloaded with
  curl and read as text. Amendments: the consolidated text of the Procuradoria-Geral Regional de
  Lisboa, a public prosecutor's database and not the official journal, marks it "(versão
  actualizada) O diploma ainda não sofreu alterações"
  (https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3758&tabela=leis&ficha=1&pagina=1&so_miolo=S,
  curl). No amending act was found.
- S25. Lei n.º 68/2023, de 7 de dezembro, Alteração ao Estatuto da Ordem dos Contabilistas Certificados,
  as published in the Diário da República, 1.ª série, n.º 236, 7 December 2023, pp. 30 to 55: the
  journal's PDF, https://files.diariodarepublica.pt/1s/2023/12/23600/0003000055.pdf, curl, read as
  text. It amends the Estatuto (Decreto-Lei n.º 452/99) and words its art. 10 n.º 1 in full.
  Amendments after it: the Procuradoria-Geral Regional de Lisboa's consolidated Decreto-Lei n.º
  452/99, not the official journal, lists Lei n.º 68/2023 as its latest amendment
  (https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=743&tabela=leis&ficha=1&pagina=1&so_miolo=S,
  curl).
- S26. Código do IRS, art. 10.º, as consolidated by the Autoridade Tributária e Aduaneira on its portal
  (no consolidation date shown; the latest wording the page names for the article is Decreto-Lei n.º
  97/2026, de 20 de maio):
  https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs10.aspx,
  curl.
- S27. Directive 2002/58/EC (the ePrivacy Directive), consolidated text 02002L0058 of 19 December 2009
  (version 002.001), the latest consolidation: EUR-Lex refused both
  https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02002L0058-20091219 and the ELI form
  https://eur-lex.europa.eu/eli/dir/2002/58/oj/eng (HTTP 202, empty body), so it was read from the
  Publications Office's repository behind EUR-Lex,
  http://publications.europa.eu/resource/celex/02002L0058-20091219 (curl `-L`, `Accept:
  application/xhtml+xml`; served as the cellar manifestation
  6def8269-d337-4373-83c1-8c57678fc93f.0006.03/DOC_3, English). Later amendments: the Publications
  Office's SPARQL endpoint (https://publications.europa.eu/webapi/rdf/sparql) lists the consolidations
  02002L0058-20060503 and 02002L0058-20091219 only, and as amending acts 32006L0024 and 32009L0136
  only, so none after the consolidation's date was found.
- S28. Lei n.º 41/2004, de 18 de agosto, art. 5.º, as worded and republished by Lei n.º 46/2012, de 29 de
  agosto, in the Diário da República, 1.ª série, n.º 167, 29 August 2012, pp. 4813 to 4826: the
  journal's PDF, https://files.diariodarepublica.pt/1s/2012/08/16700/0481304826.pdf, curl, read as
  text (article 2 of Lei 46/2012 amends art. 5.º; its annex republishes the act). Later amendments:
  the Procuradoria-Geral Regional de Lisboa's consolidated text, not the official journal
  (https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=707&tabela=leis&ficha=1&pagina=1&so_miolo=S,
  curl), is the 3rd version, last amended by Lei n.º 16/2022, de 16 de agosto, and annotates art. 5.º
  with Lei n.º 46/2012 as its only amending act; its art. 5.º reads as the journal's.
- S29. Lei n.º 16/2022, de 16 de agosto, Lei das Comunicações Eletrónicas, the last amendment the
  consolidation above names, as published in the Diário da República, 1.ª série, n.º 157, 16 August
  2022, pp. 2 to 137: the journal's PDF,
  https://files.diariodarepublica.pt/1s/2022/08/15700/0000200137.pdf (found by checking candidate
  journal file addresses, HTTP HEAD), curl, read as text. Its art. 3.º amends arts. 7.º and 10.º of
  Lei 41/2004 only (R4.q17), and its art. 11.º, the repeal article, names no part of Lei 41/2004, so
  art. 5.º stands as Lei 46/2012 worded it.
- S30. Regulation (EU) 2016/679 (GDPR), for the consent to which the ePrivacy Directive's definition
  leads (R4.q3), and for that reason only; the ping's other GDPR side, the internet address at the
  host, stays cut to the measurement record (`docs/ROADMAP.md` M3). EUR-Lex refused both
  https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02016R0679-20160504 and
  https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng (HTTP 202, empty body), so both texts below were
  read from the Publications Office's repository (curl `-L`, `Accept: application/xhtml+xml`,
  `Accept-Language: eng`): the articles from the consolidated text 02016R0679 of 4 May 2016 (version
  000.002, corrected by the corrigendum in OJ L 127, 23 May 2018, p. 2),
  http://publications.europa.eu/resource/celex/02016R0679-20160504 (served as the cellar
  manifestation 5f2552c2-cc45-11e6-ad7c-01aa75ed71a1.0022.03/DOC_1); recital 32, which the
  consolidated text omits, from the act as published in OJ L 119, 4 May 2016, p. 1,
  http://publications.europa.eu/resource/celex/32016R0679 (cellar
  3e485e15-11bd-11e6-ba9a-01aa75ed71a1.0006.03/DOC_1). Later changes: the Publications Office's
  SPARQL endpoint lists the one consolidation 02016R0679-20160504 and three corrigenda; of these only
  32016R0679R(02), the one the consolidation contains, has an English version (the 2016 and 2021
  corrigenda correct other languages), so none after the consolidation's date bears on the English
  text quoted.
- S31. EDPB, Guidelines 2/2023 on Technical Scope of Art. 5(3) of ePrivacy Directive, Version 2.0, adopted
  on 7 October 2024:
  https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf,
  curl, read as text.
- S32. Article 29 Data Protection Working Party, Opinion 04/2012 on Cookie Consent Exemption (WP 194),
  adopted on 7 June 2012:
  https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2012/wp194_en.pdf,
  curl, read as text.
- S33. For R6, this repository's own texts at main's b2395271e, read on 2026-12-07: `docs/LEGAL.md` §6
  question 14, `docs/ADR/0061-replan-from-m3.md` decision 1, `docs/ADR/0014-country-adaptation.md`
  Decision, `docs/research/tax-result-question.md` §6 and `docs/ROADMAP.md` M3. They are the
  product's rules, not law; R6 reads them against R3's quotes of Lei 10/2024 and the OCC Estatuto.
- S34. ESMA, Questions and Answers ESMA_QA_2882, "Perimeter of advice under MiCA compared to MiFID
  II", ESMA Answer of 18-06-2026, status "Answer Published".
  https://www.esma.europa.eu/publications-data/questions-answers/2882 · read 2026-12-07, the page
  downloaded with curl.
- S35. Regulation (EU) 2023/1114 on markets in crypto-assets (MiCA), OJ L 150, 9.6.2023, p. 40, as
  consolidated: "02023R1114 — EN — 09.01.2024 — 001.003", amended by Regulation (EU) 2023/2869 (M1)
  and corrected by the corrigendum OJ L 90275, 2.5.2024 (C1). EUR-Lex refused the fetch on
  2026-12-07 in both forms, HTTP 202 with an empty body:
  https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1114 and
  https://eur-lex.europa.eu/eli/reg/2023/1114/oj/eng (also the consolidated CELEX
  02023R1114-20240109). Read from the Publications Office's repository behind EUR-Lex,
  http://publications.europa.eu/resource/celex/02023R1114-20240109 with `Accept:
  application/xhtml+xml`, which resolved to
  http://publications.europa.eu/resource/cellar/92d9c8a8-b47a-11ee-b164-01aa75ed71a1.0006.02/DOC_2 ·
  read 2026-12-07 with curl. Later amendments: the Publications Office's SPARQL endpoint
  (https://publications.europa.eu/webapi/rdf/sparql), queried on 2026-12-07, lists two
  consolidations, 02023R1114-20230609 and 02023R1114-20240109, and one amending act, 32023R2869; no
  amendment after 2024-01-09 was found. The consolidated text carries no recitals; none is quoted.
- S36. ESMA, Guidelines on situations in which a third-country firm is deemed to solicit clients
  established or situated in the EU and the supervision practices to detect and prevent
  circumvention of the reverse solicitation exemption under MiCA, ESMA35-1872330276-2030, dated
  26/02/2025.
  https://www.esma.europa.eu/sites/default/files/2025-02/ESMA35-1872330276-2030_Guidelines_on_reverse_solicitation_under_MiCA.pdf
  · read 2026-12-07, the PDF downloaded with curl and its text extracted with pdftotext (a word
  split by a hyphen at a line end is joined).
- S37. ESMA, the page "Markets in Crypto-Assets Regulation (MiCA)", section "Interim MiCA
  Register".
  https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica
  · read 2026-12-07 with curl. ESMA's Databases and Registers page
  (https://www.esma.europa.eu/publications-and-data/databases-and-registers) names the same
  "Interim MiCA Register" as its MiCA entry on that day.
- S38. ESMA's interim MiCA register, the file of authorised crypto-asset service providers,
  https://www.esma.europa.eu/sites/default/files/2024-12/CASPS.csv, served on 2026-12-07 with
  `Last-Modified: Thu, 03 Dec 2026 17:07:16 GMT` · read 2026-12-07 with curl. A script counted 423
  records, 420 distinct legal names, 205 records whose home Member State or host Member States
  include PT, and 3 records with a withdrawal date.
- S39. ESMA's description of the interim register's fields,
  https://www.esma.europa.eu/sites/default/files/2024-12/Description_of_the_fields_in_the_interim_MiCA_register.csv
  · read 2026-12-07 with curl.
- S40. Commission Delegated Regulation (EU) 2017/565, OJ L 87, 31.3.2017, p. 1, as consolidated:
  "02017R0565 — EN — 02.08.2022 — 005.001", amended by Delegated Regulations (EU) 2017/2294,
  2019/1011, 2021/527, 2021/1253 and 2021/1254. EUR-Lex refused the fetch on 2026-12-07 in both
  forms, HTTP 202 with an empty body:
  https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32017R0565 and
  https://eur-lex.europa.eu/eli/reg_del/2017/565/oj/eng. Read from the Publications Office's
  repository, http://publications.europa.eu/resource/celex/02017R0565-20220802 with `Accept:
  application/xhtml+xml`, which resolved to
  http://publications.europa.eu/resource/cellar/b472d2e1-0777-11ed-acce-01aa75ed71a1.0006.02/DOC_1 ·
  read 2026-12-07 with curl. The SPARQL query above lists consolidations up to 02017R0565-20220802
  and no amending act after 2021/1254.
- S41. Directive 2014/65/EU on markets in financial instruments (MiFID II), OJ L 173, 12.6.2014,
  p. 349, as consolidated: "02014L0065 — EN — 06.06.2026 — 014.001", its last listed amendment
  Directive (EU) 2024/2811 (M13). EUR-Lex refused the fetch on 2026-12-07 in both forms, HTTP 202
  with an empty body:
  https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32014L0065 and
  https://eur-lex.europa.eu/eli/dir/2014/65/oj/eng. Read from the Publications Office's repository,
  http://publications.europa.eu/resource/celex/02014L0065-20260606 with `Accept:
  application/xhtml+xml`, which resolved to
  http://publications.europa.eu/resource/cellar/bcfbf409-0d96-11f1-8870-01aa75ed71a1.0001.03/DOC_1 ·
  read 2026-12-07 with curl. A SPARQL query on the same endpoint on 2026-12-07 lists
  consolidations up to 02014L0065-20260606 and no amending act dated 2025-01-01 or later.
- S42. Regulation (EU) No 1095/2010 establishing a European Supervisory Authority (European
  Securities and Markets Authority), OJ L 331, 15.12.2010, p. 84, as consolidated: "02010R1095 — EN
  — 10.11.2025 — 007.001", its last listed amendment Regulation (EU) 2025/2088 (M8); Art. 16b was
  inserted by Regulation (EU) 2019/2175 (M3). EUR-Lex refused the fetch on 2026-12-07 in both
  forms, HTTP 202 with an empty body:
  https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32010R1095 and
  https://eur-lex.europa.eu/eli/reg/2010/1095/oj/eng. Read from the Publications Office's
  repository, http://publications.europa.eu/resource/celex/02010R1095-20251110 with `Accept:
  application/xhtml+xml`, which resolved to
  http://publications.europa.eu/resource/cellar/df88eb9a-ca42-11f0-8da2-01aa75ed71a1.0006.02/DOC_1 ·
  read 2026-12-07 with curl. The same SPARQL query lists consolidations up to 02010R1095-20251110
  and, among amending acts dated 2025-01-01 or later, only 32025R2088, which the consolidation
  lists.

Not read:

- The Diário da República's consolidated texts (its "legislação consolidada" pages):
  https://diariodarepublica.pt/dr/detalhe/decreto-lei/131-2001-165044 and the act pages answered HTTP
  200 with a 2,346-byte script shell and no text (curl, 2026-12-07). The official PDFs of the
  original and amending acts (S13 to S21) were read instead, with the PGDL texts (S3, S4, S8, S10 to
  S12) for the current wording; where the two differed, the quote takes the official wording (R1.q20,
  R7.q9, R7.q10).
- The original 1990 publication of DL 138/90: not fetched, since S20 republishes the whole act in
  1999 and S18, S19 and S21 name every later amendment.
- A Portuguese act transposing Directive (EU) 2024/2853: the Diário da República's search,
  https://diariodarepublica.pt/dr/pesquisa/-/search/basic?q=2024%2F2853, returned an empty page to
  WebFetch (2026-12-07). S2 is the search that answered. Two web searches on 2026-12-07 found
  law-firm notes only, the latest dated 26 November 2026 and saying no adopted or published measure
  was found; they point and carry nothing.
- A Portuguese act transposing Directive (EU) 2024/825: S8 names none; no other search was run.
- An amendment of DL 138/90 or DL 57/2008 after Lei n.º 10/2023 (S19): S8's PGDL version ends with
  that act; no later act was searched for.
- Decreto-Lei n.º 35/2025, de 24 de março, in the Diário da República: not fetched; S22 is the tax
  authority's own text of the code in its wording. The first address tried for S22,
  https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/iva53.aspx,
  answered HTTP 404 (curl, 2026-12-07); the index gave the address that answered.
- The Código do IVA's place-of-supply rules (article 6.º) and Directive 2006/112/EC's rules on the
  place of supply of electronic services to consumers in other member states; the Código da
  Publicidade's definition of advertising (Decreto-Lei n.º 330/90, article 3.º: its 1990
  publication answered at https://files.diariodarepublica.pt/1s/1990/10/24500/43534357.pdf, from
  https://dre.pt/application/conteudo/565417, but the code has been amended many times since and no
  consolidation was reached, since the PGDL's index serves its list by script, so the 1990 wording
  was not read as the law in force); Directive 2011/83/EU.
- https://diariodarepublica.pt/dr/detalhe/lei/10-2024-837135330: the page renders by script; curl
  returned a 2,346-byte shell and WebFetch an empty page. The journal's PDF above was read instead.
- A text of the Ordem dos Advogados, a court or the Direção-Geral do Consumidor on whether software
  that applies a published rule to a person's own dates is "consulta jurídica": three web searches
  (2026-12-07) found none. They found only the Ordem dos Advogados' legislative proposal on the
  reserved-acts law (https://portal.oa.pt/media/144268/proposta-de-alteracao-legislativa-da-lei-atos-proprios.pdf),
  a position paper that is not law and was not read, and Brazilian texts on Brazil's statute, which
  do not bear on Portugal's.
- The GDPR's side of the ping other than consent (the internet address at the host): cut from these
  reads to the measurement record (`docs/ROADMAP.md` M3; the session plan, Product lens).
- The EDPB's guidelines on consent under the GDPR: not fetched; R4 rests on the Regulation's own
  words.
- The Portuguese "Lei de Proteção de Dados Pessoais" to which art. 5.º n.º 1 of Lei 41/2004 refers
  (R4.q4), and the act that replaced it: not read, so how that reference now reads in Portuguese law
  is not traced; R4 reads consent through the Directive (R4.q3, R4.q18).
- Portugal's transposition of Directive 2014/65/EU: not searched. S41 is a directive, so R8's step on
  "investment firm" quotes the Union definition only; the Portuguese text that applies it is not
  established here.

## Answers

Every answer is partly established; the open half of each is in `docs/LEGAL.md` §9 under "Read on
2026-12-07 under ADR-0062", with its cautious default. The sessions are named by their titles in
`docs/ROADMAP.md` M3.

| Id | Question | Answer | `docs/LEGAL.md` | The session that waits |
| --- | --- | --- | --- | --- |
| R1 | What a free tool that keeps a record on the device and in a file owes for lost data | Software is a product and free supply can be in scope (R1.q1 to R1.q3); destroyed data is compensable damage, with no automatic material loss where a back-up exists (R1.q8, R1.q9); no term may limit or exclude the liability (R1.q12, R1.q19). Open: whether the free page is supplied in the course of a commercial activity; whether a lost record is a defect | §4 and §5 kept; §9 | The page: Keep, trust and Portuguese; the Terms before the first share |
| R2 | Whether a counted price offer for a product not yet built is lawful | It is treated as an invitation to purchase, the cautious side, since an offer needs no way to buy to be one (R2.q3, R2.q13); as one it is lawful only if it says plainly that the app is not built and cannot be bought (R2.q6, R2.q7, R2.q10); three prices in turn are not bait and switch (R2.q11, inference). Open: whether a not-built offer is an invitation to purchase at all (R7); whether "not built yet" may stand only on the page after the click | §3 item 6; §9 | The counted doors and the price page |
| R3 | Whether the holding-date lines for Portugal are information and touch no reserved act | Lei 10/2024 governs and revoked Lei 49/2004 (R3.q1 to R3.q3); the lines perform no act exclusive to lawyers, solicitors or accountants (R3.q5, R3.q14). Open: whether a computed holding-status date is "consulta jurídica" (R3.q9) | §4 kept; §9 | The page: typed purchases |
| R4 | What the opt-in ping needs under Art. 5(3) and Lei 41/2004 | The ping falls under both even when it identifies no one and needs prior consent after clear information, with the GDPR's qualities of consent (R4.q1, R4.q4, R4.q18 to R4.q22). Open: whether and how a consent must be demonstrable (R4.q20) | §9 | The measurement record; M4 |
| R5 | Whether a public page may name venues outside the app's import | A venue's name shown alike to every reader, with no further indications, is no recommendation in ESMA's non-binding reading (R5.q3, R5.q4, R5.q13). Open: the other-assets door; what "further indications" covers | §3 item 4, §6 Q4; §9 | The page: files; the counted doors and the price page; the landing |
| R6 | Whether the tax-figures door and its page stay clear of a tax result | The label and a page that says only that it is not built and that the visit was counted do not say that Proof of Calm computes a tax result (R6.q1, R6.q4, R6.q6 to R6.q8). Open: whether a reader takes the label as a computed result | §6 Q14; §9 | The counted doors and the price page |
| R7 | Whether the price offer must show its price with VAT | An invitation to purchase and Portuguese advertising show the total price with taxes (R7.q1, R7.q3, R7.q8); under CIVA art. 53 the seller charges no VAT (R7.q14, R7.q15). Open: whether a not-built offer is either; what VAT the total holds | §7 item 1 kept; §9 | The counted doors and the price page |
| R8 | The door line in place of the past-performance sentence, the export line and the dates' not-advice lines | MiCA's rules bind offerors, persons seeking admission to trading and crypto-asset service providers (R8.q1 to R8.q6); Delegated Regulation 2017/565 by its own words binds investment firms (R8.q7, R8.q8, R8.q10), and whom its Art. 1 adds to that chapter is not established (R8 Reading 4); on the Union definition Proof of Calm is none of these (R8.q11 to R8.q15, inference). Open: R2.q8's misleading-omission test and R3.q9 | §9 | The page: typed purchases; the page: Keep, trust and Portuguese; the landing |
| C1 | The rule that picks the "my exchange is" list's members | ESMA's register is public and holds the venues the page reads and Bitpanda (C1.q1, C1.q2, C1.q7 to C1.q11). Open: the rule itself, a product decision bounded by R5.q3 | §9 | The counted doors and the price page |
| C2 | Whether a record line's venue read from a file rests on the 2026-11-13 own-data decision | It rests on it, named by the clause it covered, "showing back a venue the person logged", with its conditions in place; that the line is no recommendation is inference (R5.q1) | §6 Q4; §9 | The page: files |

## R1

Question: "what a free tool that keeps a record on the device and in a file owes for lost data under
Directive (EU) 2024/2853 and Portugal's law" (`docs/ROADMAP.md` M3, Done when 2; ADR-0062, Context).

### Quotes

- R1.q1, S1 Art. 4(1): "‘product’ means all movables, even if integrated into, or inter-connected
  with, another movable or an immovable; it includes electricity, digital manufacturing files, raw
  materials and software;"
- R1.q2, S1 Art. 4(7): "‘making available on the market’ means any supply of a product for
  distribution, consumption or use on the Union market in the course of a commercial activity,
  whether in return for payment or free of charge;"
- R1.q3, S1 recital 26: "This Directive should apply to products placed on the market or, where
  relevant, put into service in the course of a commercial activity, whether in return for payment
  or free of charge, for example products supplied in the context of a sponsoring campaign ...
  since that mode of supply nonetheless has an economic or business character."
- R1.q4, S1 Art. 2(2): "This Directive does not apply to free and open-source software that is
  developed or supplied outside the course of a commercial activity."
- R1.q5, S1 recital 14: "Such software is subject to licences that allow anyone the freedom to run,
  copy, distribute, study, change and improve the software."
- R1.q6, S1 recital 14: "However, where software is supplied in exchange for a price, or for personal
  data used other than exclusively for improving the security, compatibility or interoperability of
  the software, and is therefore supplied in the course of a commercial activity, this Directive
  should apply."
- R1.q7, S1 Art. 2(1): "This Directive shall apply to products placed on the market or put into
  service after 9 December 2026."
- R1.q8, S1 Art. 6(1): "The right to compensation pursuant to Article 5 shall apply in respect of only
  the following types of damage: ... (c) destruction or corruption of data that are not used for
  professional purposes."
- R1.q9, S1 recital 20: "Destruction or corruption of data does not automatically result in a material
  loss if the victim is able to retrieve the data at no cost, such as where a back-up of the data
  exists or the data can be downloaded again, or an economic operator restores or recreates
  temporarily unavailable data, for example in a virtual environment."
- R1.q10, S1 Art. 7(1): "A product shall be considered defective where it does not provide the safety
  that a person is entitled to expect or that is required under Union or national law."
- R1.q11, S1 Art. 7(2): "In assessing the defectiveness of a product, all circumstances shall be taken
  into account, including: (a) the presentation and the characteristics of the product, including
  its labelling, design, technical features, composition and packaging and the instructions for its
  assembly, installation, use and maintenance;"
- R1.q12, S1 Art. 15: "Member States shall ensure that the liability of an economic operator pursuant
  to this Directive is not, in relation to the injured person, limited or excluded by a contractual
  provision or by national law."
- R1.q13, S1 Art. 3: "Member States shall not maintain or introduce, in their national law,
  provisions diverging from those laid down in this Directive, including more stringent or less
  stringent provisions, to achieve a different level of protection for consumers and other natural
  persons, unless otherwise provided for in this Directive."
- R1.q14, S1 Art. 21: "Directive 85/374/EEC is repealed with effect from 9 December 2026. However, it
  shall continue to apply with regard to products placed on the market or put into service before
  that date."
- R1.q15, S1 Art. 22(1): "Member States shall bring into force the laws, regulations and
  administrative provisions necessary to comply with this Directive by 9 December 2026."
- R1.q16, S3 art. 3.º n.º 1 (official wording: S13, p. 4881): "Entende-se por produto qualquer coisa móvel, ainda que incorporada
  noutra coisa móvel ou imóvel." (our rendering: "A product is any movable thing, even if
  incorporated into another movable or immovable thing.")
- R1.q17, S3 art. 8.º (official wording: S14, its article 1.º): "São ressarcíveis os danos resultantes de morte ou lesão pessoal e os danos em
  coisa diversa do produto defeituoso, desde que seja normalmente destinada ao uso ou consumo privado
  e o lesado lhe tenha dado principalmente este destino." (our rendering: "Compensable are damage
  resulting from death or personal injury and damage to a thing other than the defective product,
  provided it is normally intended for private use or consumption and the injured person has mainly
  used it so.")
- R1.q18, S3 art. 5.º (official wording: S13, p. 4881): "O produtor não é responsável se provar: ... c) Que não fabricou o produto para
  venda ou qualquer outra forma de distribuição com um objectivo económico, nem o produziu ou
  distribuiu no âmbito da sua actividade profissional;" (our rendering: "The producer is not liable
  if it proves: ... c) that it did not make the product for sale or any other form of distribution
  with an economic purpose, nor produce or distribute it in the course of its professional
  activity;")
- R1.q19, S3 art. 10.º (official wording: S13, p. 4882): "Não pode ser excluída ou limitada a responsabilidade perante o lesado,
  tendo-se por não escritas as estipulações em contrário." (our rendering: "Liability towards the
  injured person cannot be excluded or limited; terms to the contrary are treated as not written.")
- R1.q20, S15 art. 3.º n.º 3 (the official wording; S4, the PGDL's text, writes capítulo with a lower
  case ii): "O presente decreto-lei, com exceção do disposto no capítulo II, é
  igualmente aplicável aos contratos de fornecimento de conteúdos ou serviços digitais em que: a) O
  profissional forneça ou se comprometa a fornecer conteúdos ou serviços digitais ao consumidor e o
  consumidor pague ou se comprometa a pagar o respetivo preço;" (our rendering: "This decree-law,
  except chapter II, also applies to contracts for the supply of digital content or services in
  which: a) the trader supplies or undertakes to supply digital content or services to the consumer
  and the consumer pays or undertakes to pay its price;")
- R1.q21, S4 art. 3.º n.º 3 (official wording: S15): "b) O profissional forneça ou se comprometa a fornecer conteúdos ou
  serviços digitais ao consumidor e o consumidor faculte ou se comprometa a facultar dados pessoais
  ao profissional, exceto quando os dados pessoais se destinarem ao tratamento exclusivo pelo
  profissional para o fornecimento dos conteúdos ou serviços digitais em conformidade com o presente
  decreto-lei ..." (our rendering: "b) the trader supplies or undertakes to supply digital content
  or services to the consumer and the consumer provides or undertakes to provide personal data to
  the trader, except where the personal data are processed by the trader exclusively to supply the
  digital content or services in accordance with this decree-law ...")

### Reading

1. Software is a product under the new directive (R1.q1), so an app that keeps a record on the
   device is one.
2. Being free does not take it out of scope: supply "free of charge" in the course of a commercial
   activity is making available on the market (R1.q2), and free supply is in scope when it "has an
   economic or business character" (R1.q3).
3. The free and open-source exclusion (R1.q4) covers software under licences that let anyone run,
   copy, distribute, study, change and improve it (R1.q5). The repository's `package.json` says
   `"license": "UNLICENSED"`, so Proof of Calm is not such software; inference from R1.q5 and that
   fact. Recital 14 also brings in software supplied for a price (R1.q6); the price page's offer is
   a step towards a price, so whether today's free page is already supplied "in the course of a
   commercial activity" is the open point below.
4. The directive applies to products placed on the market after 9 December 2026 (R1.q7); the old
   directive keeps applying to products placed before that day (R1.q14). A version first made
   available after that day is a product under the new text; whether each later version is a new
   placing is not read here (inference that it is open).
5. "Destruction or corruption of data that are not used for professional purposes" is damage that
   gives a right to compensation (R1.q8). A person's own record of purchases is such data when it is
   kept for private purposes (inference from R1.q8).
6. Data the person can retrieve at no cost, "such as where a back-up of the data exists", does not
   automatically give a material loss (R1.q9). The record file a person keeps is such a back-up
   (inference from R1.q9).
7. Liability needs a defect: a product that "does not provide the safety that a person is entitled
   to expect" (R1.q10), judged with "the presentation" of the product and "the instructions for
   its ... use" among the circumstances (R1.q11). Whether a fault that loses the record is a lack of
   "safety" is not settled by these texts (inference that it is open); what the page says about the
   file is part of the presentation that is weighed (R1.q11).
8. No term in the Terms can limit or exclude this liability towards the injured person (R1.q12).
9. Portugal must transpose by 9 December 2026 (R1.q15), and may not diverge from the directive in
   either direction (R1.q13), so the Portuguese act, when it exists, says what R1.q1 to R1.q12 say
   (inference from R1.q13). On 2026-12-07 no Portuguese measure was notified (S2), and two web
   searches found none in the Diário da República (Not read).
10. Today Portugal's law is DL 383/89. Its product is a movable thing (R1.q16), and the damage it
    compensates is death, personal injury and damage to another thing for private use (R1.q17); it
    names no data. Its art. 9.º, in S14's wording, limits what it pays for damage to things; that
    limit is not quoted here (not established). Whether a destroyed file is damage to a "coisa" under it is not read here
    (inference that it is open). The producer is not liable if it proves the product was not made
    for distribution with an economic purpose nor in its professional activity (R1.q18), and its
    liability cannot be excluded or limited by a term (R1.q19).
11. DL 84/2021's conformity rules reach digital content supplied for a price (R1.q20) or for
    personal data beyond what supplying the content needs (R1.q21; the quote's "..." leaves out the
    paragraph's second exception, data the trader needs to meet its own legal requirements). The page as planned takes no
    price and keeps the record on the device (`docs/ROADMAP.md` M3), so the free page falls outside
    it until something is paid or personal data is taken for another purpose (inference from R1.q20
    and R1.q21 and the roadmap's description).

### Answer

Partly established. Established: software is a product (R1.q1); free supply can be in scope
(R1.q2, R1.q3); destroyed private data is compensable damage (R1.q8), with no automatic material
loss where a back-up exists (R1.q9); liability cannot be limited or excluded by a term, under the
new directive (R1.q12) and under DL 383/89 (R1.q19); the new rules reach products placed after
9 December 2026 (R1.q7, R1.q14). Not established: whether the free page is supplied in the course of
a commercial activity; whether losing the record is a defect in the directive's sense of safety; how
Portugal's transposing act words it, since none was found; whether DL 383/89 reaches data at all.

### Open for LEGAL §9

- Is the free record page supplied "in the course of a commercial activity"? For: free supply is in
  scope where it "has an economic or business character" (R1.q3), and the page carries a counted
  price offer (ADR-0060 item 4). Against: the directive does not reach free and open-source software
  "developed or supplied outside the course of a commercial activity" (R1.q4), and DL 383/89 frees a producer who did not make the
  product "para venda ou qualquer outra forma de distribuição com um objectivo económico" (R1.q18).
  Cautious default: treat the page and the app as in scope from 9 December 2026; the Terms do not
  limit or exclude liability for a lost record (R1.q12, R1.q19), and the page presents the file as
  the person's back-up (R1.q9, R1.q11).
- Is a fault that loses the record a "defect"? For: the damage list names "destruction or
  corruption of data" (R1.q8). Against: a defect is a lack of "the safety that a person is entitled
  to expect" (R1.q10). Cautious default: as the item above; the file is offered at the moments the
  record changes, so the person can keep a current back-up (R1.q9).

### Consequence

- `docs/LEGAL.md` §4, "The record file holds no text, as the JSON backup holds none": kept. Nothing
  read requires text in the file; the file is the back-up that R1.q9 names, and the presentation of
  the product is weighed (R1.q11), so what the page says about the file is part of the assessment,
  not a text inside the file (inference).
- `docs/LEGAL.md` §4, the door line's "writes down your purchases on this device": kept; it is part
  of the presentation R1.q11 weighs and promises nothing about keeping data beyond the device
  (inference).
- `docs/LEGAL.md` §5, the Terms row's "liability within the law, consumer rights unaffected": kept,
  and R1.q12 and R1.q19 say why it cannot be wider: the Terms' liability paragraph may not limit or
  exclude product liability towards the injured person.

### The session that waits

Keep's flow and its bar, and the trust block's "the file that outlives the app" (`docs/ROADMAP.md`
M3, "The page: Keep, trust and Portuguese"); the Terms' liability paragraph (#255, before the first
share).

## R2

Question: "whether a counted price offer for a product not yet built is lawful under Directive
2005/29/EC and Portugal's Decreto-Lei 57/2008" (`docs/ROADMAP.md` M3, Done when 2). The offer as
planned: a price page that is "a plain link to a page at a fixed address that says it is not built
yet and that the visit was counted", whose offer "alternates by week between the three offers of
ADR-0060 item 4" (`docs/ROADMAP.md` M3, Done when 11): a EUR 29 yearly pass with a free core, the
whole app paid after 60 days at EUR 29 to 79 a year, and EUR 79 once.

### Quotes

- R2.q1, S5 Art. 2(b): "‘trader’ means any natural or legal person who, in commercial practices
  covered by this Directive, is acting for purposes relating to his trade, business, craft or
  profession and anyone acting in the name of or on behalf of a trader;"
- R2.q2, S5 Art. 2(d): "‘business-to-consumer commercial practices’ (hereinafter also referred to as
  commercial practices) means any act, omission, course of conduct or representation, commercial
  communication including advertising and marketing, by a trader, directly connected with the
  promotion, sale or supply of a product to consumers;"
- R2.q3, S5 Art. 2(i): "‘invitation to purchase’ means a commercial communication which indicates
  characteristics of the product and the price in a way appropriate to the means of the commercial
  communication used and thereby enables the consumer to make a purchase;"
- R2.q4, S5 Art. 2(k): "‘transactional decision’ means any decision taken by a consumer concerning
  whether, how and on what terms to purchase, make payment in whole or in part for, retain or dispose
  of a product or to exercise a contractual right in relation to the product, whether the consumer
  decides to act or to refrain from acting;"
- R2.q5, S5 Art. 5(1): "Unfair commercial practices shall be prohibited."
- R2.q6, S5 Art. 6(1): "A commercial practice shall be regarded as misleading if it ... in any way,
  including overall presentation, deceives or is likely to deceive the average consumer ... in
  relation to one or more of the following elements, and in either case causes or is likely to cause
  him to take a transactional decision that he would not have taken otherwise:"
- R2.q7, S5 Art. 6(1)(a): "the existence or nature of the product;"
- R2.q8, S5 Art. 7(1): "A commercial practice shall be regarded as misleading if, in its factual
  context, taking account of all its features and circumstances and the limitations of the
  communication medium, it omits material information that the average consumer needs, according to
  the context, to take an informed transactional decision ..."
- R2.q9, S5 Art. 7(4): "In the case of an invitation to purchase, the following information shall be
  regarded as material, if not already apparent from the context:"
- R2.q10, S5 Annex I, title and point 5: "COMMERCIAL PRACTICES WHICH ARE IN ALL CIRCUMSTANCES
  CONSIDERED UNFAIR ... Making an invitation to purchase products at a specified price without
  disclosing the existence of any reasonable grounds the trader may have for believing that he will
  not be able to offer for supply ... those products or equivalent products at that price ... (bait
  advertising)."
- R2.q11, S5 Annex I point 6: "Making an invitation to purchase products at a specified price and
  then: ... refusing to take orders for it or deliver it within a reasonable time; ... with the
  intention of promoting a different product (bait and switch)"
- R2.q12, S6 Art. 4(1): "By 27 March 2026, Member States shall adopt and publish the measures
  necessary to comply with this Directive. ... They shall apply those measures from 27 September
  2026."
- R2.q13, S7 §2.9.5: "does not require the commercial communication to provide the consumer with a
  mechanism to actually purchase (e.g. a phone number or a coupon). It means that the information
  given in the product marketing must be sufficient to enable the consumer to take the decision as
  to whether to purchase a specific product for a specific price."
- R2.q14, S7 §2.9.5: "The UCPD leaves traders the choice as to whether to include the price in their
  commercial communications. A commercial communication or advertisement that includes an exhaustive
  description of a product or service’s nature, characteristics and benefits but not its price
  cannot be considered an ‘invitation to purchase’ within the meaning of Article 2(i) of the UCPD."
- R2.q15, S7 §2.4: "Many pre-purchase decisions could be considered transactional decisions. ... A
  decision to click through a website as a result of a commercial offer."
- R2.q16, S7 §2.9.5: "Commercial practices where traders advertise prices that do not exist could
  also be in breach of points 5 and 6 of Annex I to the UCPD, as they may be considered instances of
  bait advertising (point 5) or bait and switch (point 6)."
- R2.q17, S8 art. 3.º(b) (official wording: S16; unchanged in S18): "«Profissional» qualquer pessoa singular ou colectiva que, no que respeita
  às práticas comerciais abrangidas pelo presente decreto-lei, actue no âmbito da sua actividade
  comercial, industrial, artesanal ou profissional" (our rendering: a professional is any natural or
  legal person who, in the commercial practices this decree-law covers, acts within their
  commercial, industrial, craft or professional activity)
- R2.q18, S8 art. 3.º(c) (official wording: S18, its article 5.º): "«Produto» qualquer bem ou serviço, incluindo bens imóveis, conteúdos e
  serviços digitais, bem como direitos e obrigações;" (our rendering: a product is any good or
  service, including immovable property, digital content and services, and rights and obligations)
- R2.q19, S8 art. 3.º(i) (official wording: S16; unchanged in S18): "«Convite a contratar» uma comunicação comercial que indica as
  características e o preço do produto de uma forma adequada aos meios utilizados pela comunicação
  comercial, permitindo assim que o consumidor efectue uma aquisição;" (our rendering: an invitation
  to contract is a commercial communication that states the product's characteristics and price in a
  way suited to the means used, so enabling the consumer to make a purchase)
- R2.q20, S8 art. 7.º(1) (official wording: S16; unchanged in S17 and S18): "É enganosa a prática comercial que contenha informações falsas ou que,
  mesmo sendo factualmente correctas, por qualquer razão, nomeadamente a sua apresentação geral,
  induza ou seja susceptível de induzir em erro o consumidor em relação a um ou mais dos elementos a
  seguir enumerados ..." (our rendering: a commercial practice is misleading if it contains false
  information or, even if factually correct, for any reason, including its overall presentation,
  misleads or is likely to mislead the consumer as to one or more of the elements listed)
- R2.q21, S8 art. 7.º(1)(a) (official wording: S16; unchanged in S17 and S18): "A existência ou a natureza do bem ou serviço;" (our rendering: the
  existence or nature of the good or service)
- R2.q22, S8 art. 8.º and its point (e) (official wording: the opening words S16, point (e) S17; unchanged in S18): "São consideradas enganosas, em qualquer circunstância, as
  seguintes práticas comerciais: ... Propor a aquisição de bens ou serviços a um determinado preço sem
  revelar a existência de quaisquer motivos razoáveis que o profissional possa ter para acreditar que
  não pode, ele próprio, fornecer ... os bens ou serviços em questão ou equivalentes, àquele preço"
  (our rendering: the following are misleading in all circumstances: offering goods or services at a
  given price without revealing any reasonable grounds the professional may have for believing that
  he cannot himself supply them, or equivalents, at that price)
- R2.q23, S8 art. 10.º (official wording: S16; unchanged in S18): "No caso de proposta contratual ou de convite a contratar, são consideradas
  substanciais para efeitos do artigo anterior, se não se puderem depreender do contexto, as
  informações seguintes:" (our rendering: in a contractual proposal or an invitation to contract, the
  following information is material for the previous article, if it cannot be inferred from the
  context)

### Reading

1. The maker who shows a price for the app is acting for purposes relating to a trade or business
   (R2.q1, R2.q17): the offer exists to learn what the app could sell for (ADR-0060 item 4). The price
   button and its page are then a commercial practice, a representation "directly connected with the
   promotion, sale or supply of a product" (R2.q2); an app is a product under the Portuguese act
   (R2.q18). Inference from R2.q1, R2.q2 and R2.q17, with the offer's purpose as the fact.
2. An offer that names the app and a price is an invitation to purchase if it gives the
   characteristics and the price (R2.q3, R2.q19); it needs no way to buy (R2.q13), only enough to
   decide "whether to purchase a specific product for a specific price" (R2.q13). A button with "EUR
   29 a year" and what the pass gives is enough for that decision (inference from R2.q13). An offer
   without a price would not be one (R2.q14), so the price is what brings in Article 7(4) and
   Annex I's points 5 and 6.
3. Opening the price page is a transactional decision: decisions before a purchase count, among them
   "a decision to click through a website as a result of a commercial offer" (R2.q15), and the
   definition covers any decision "whether ... to purchase" (R2.q4). The counted click is that
   decision (inference from R2.q15).
4. A practice that deceives "in any way, including overall presentation" as to "the existence or
   nature of the product" and so causes a decision is misleading (R2.q6, R2.q7; R2.q20, R2.q21), and
   unfair practices are prohibited (R2.q5). A price offer for an app that does not exist yet, read
   without a word that it does not exist, deceives as to its existence; the click it causes is the
   decision (inference from R2.q6, R2.q7 and step 3).
5. An invitation to purchase at a specified price that does not disclose the trader's grounds for
   believing he cannot supply the product at that price is unfair "in all circumstances" (R2.q10,
   R2.q22). The guidance names advertising "prices that do not exist" as possible bait (R2.q16). The
   maker knows the app is not built, so an offer that hides it matches point 5 without any further
   test; an offer that discloses it does not, since point 5's element is "without disclosing"
   (inference from R2.q10's wording).
6. Bait and switch needs "the intention of promoting a different product" (R2.q11). The three weekly
   offers are three prices of the same app and no other product is promoted, so point 6 is not met
   (inference from R2.q11 and ADR-0060 item 4).
7. Where the disclosure stands: the decision is the click (step 3), and a practice is judged on its
   "overall presentation" (R2.q6) and in its factual context (R2.q8), with information material "if
   not already apparent from the context" (R2.q9, R2.q23). A disclosure only on the page after the
   click comes after the decision it should inform; a disclosure on the offer itself comes before it
   (inference). Whether the page after the click is enough is open below.
8. Directive (EU) 2024/825 applies from 27 September 2026 (R2.q12) and changes none of the
   provisions quoted here (S6); the PGDL's text of DL 57/2008 names no amendment after Lei n.º
   10/2023 (S8), so a Portuguese act transposing it was not found (Not read).

### Answer

Partly established. Established: the price offer is a commercial practice of a trader (R2.q1,
R2.q2); an offer with a price and the product's characteristics needs no way to buy to be an
invitation to purchase (R2.q3, R2.q13, R2.q19); clicking it is a transactional decision (R2.q15); a
practice that deceives as to a product's existence is misleading (R2.q6, R2.q7, R2.q20, R2.q21); an
invitation at a price that hides the trader's grounds for believing he cannot supply it is unfair
in all circumstances (R2.q10, R2.q22). The price offer is treated as an invitation to purchase, the
cautious side; as one, a counted price offer is lawful only if it says plainly that the app is not
built yet and cannot be bought; offering three prices of the same app in turn is not bait and
switch (R2.q11, inference). Not established: whether an offer that says the app is not built and
cannot be bought is an invitation to purchase at all (R7, Reading step 5); whether the statement
may stand only on the page after the click, or must stand on the offer itself.

### Open for LEGAL §9

- Must "not built yet" stand on the offer itself, before the click? For the offer: the click is a
  transactional decision (R2.q15), point 5 turns on "disclosing" in the invitation (R2.q10, R2.q22),
  and the practice is judged on its "overall presentation" (R2.q6). For the page after the click
  being enough: information is material only "if not already apparent from the context" (R2.q9,
  R2.q23), the click spends nothing and the page states the fact at once (`docs/ROADMAP.md` M3, Done
  when 11). The next text to read is Directive 2005/29/EC Art. 7(2), not read here. Cautious default: the offer carries "not built yet" next to its price, in the same
  element, and the page behind it says again that the app is not built, that nothing can be bought
  and that the visit was counted.

### Consequence

- `docs/LEGAL.md` §3 item 6, "The page's door ... is a counted interest: a plain link to a page that
  says it is not built yet": kept, and the same reading reaches the price page, with one addition
  for it: the price offer itself says the app is not built yet (the cautious default above), because
  it carries a price and so is treated as an invitation to purchase (R2.q3, R2.q13; whether it is one
  stays open, R7) where the other doors are not (R2.q14). It stands as a §9 item in `docs/LEGAL.md`, with the cautious default above.
- The three weekly offers of ADR-0060 item 4: kept; nothing read forbids showing different prices of
  the same app in different weeks when each states that the app is not built (inference from steps 5
  and 6). Each offer states its price with VAT: R7.

### The session that waits

The counted doors and the price page (`docs/ROADMAP.md` M3, "The counted doors and the price page",
Done when 11): the price offer's words and the price page's text; counsel reads both.

## R3

Question: "whether the page's holding-date lines for Portugal are information and touch no reserved
act, the lawyers' acts included" (`docs/ROADMAP.md` M3, Done when 2; ADR-0062 Context: "the
accountants' statute was read on 2026-12-07, the lawyers' acts were not"). The meaning sentence is not
worded yet, so this read takes the computed-from line and the holding-status date (`docs/LEGAL.md`
§4, The public record page).

### Quotes

- R3.q1, Lei 10/2024, art. 1.º: "A presente lei estabelece o regime jurídico dos atos de advogados e
  solicitadores." (our rendering: This law sets the legal regime of the acts of lawyers and
  solicitors.)
- R3.q2, Lei 10/2024, art. 16.º: "É revogada a Lei n.º 49/2004, de 24 de agosto, que define o sentido
  e o alcance dos atos próprios dos advogados e dos solicitadores e tipifica o crime de procuradoria
  ilícita." (our rendering: Lei 49/2004 of 24 August, which defines the meaning and reach of the acts
  proper to lawyers and solicitors and makes unlawful practice a crime, is revoked.)
- R3.q3, Lei 10/2024, art. 17.º: "A presente lei entra em vigor no dia 1 de janeiro de 2024." (our
  rendering: This law enters into force on 1 January 2024.)
- R3.q4, Lei 10/2024, art. 4.º n.º 1: "Sem prejuízo do disposto na presente lei, apenas os
  licenciados em Direito com inscrição em vigor na Ordem dos Advogados e os solicitadores inscritos
  na Ordem dos Solicitadores e dos Agentes de Execução podem praticar os atos próprios dos advogados
  e dos solicitadores." (our rendering: Without prejudice to this law, only law graduates registered
  with the Bar and solicitors registered with their order may perform the acts proper to lawyers and
  solicitors.)
- R3.q5, Lei 10/2024, art. 4.º n.º 2 and n.º 3: "… constitui ato próprio exclusivo dos advogados e dos
  solicitadores o exercício do mandato forense." and "São atos próprios exclusivos dos advogados: a)
  Os que resultem do exercício do direito dos cidadãos de se fazer acompanhar por advogado perante
  qualquer autoridade; b) Aqueles em que o arguido deva ser assistido por defensor …" (our rendering:
  court representation is exclusive to lawyers and solicitors; exclusive to lawyers are accompanying
  a citizen before an authority and defending an accused person.)
- R3.q6, Lei 10/2024, art. 4.º n.º 4: "Os advogados e os solicitadores têm ainda competência para
  exercer as seguintes atividades: [...] d) A consulta jurídica." (our rendering: Lawyers and
  solicitors are also competent to carry out the following activities: [...] d) legal consultation.)
- R3.q7, Lei 10/2024, art. 4.º n.º 5: "Os atos previstos nos números anteriores apenas consubstanciam
  atos próprios dos advogados e dos solicitadores se forem exercidos no interesse de terceiros e no
  âmbito de atividade profissional." (our rendering: The acts in the preceding paragraphs are acts
  proper to lawyers and solicitors only if carried out in the interest of third parties and within a
  professional activity.)
- R3.q8, Lei 10/2024, art. 4.º n.º 8: "Os atos referidos no n.º 4 não são atos expressamente
  reservados pela lei aos advogados e solicitadores para efeitos do artigo 30.º da Lei n.º 2/2013, de
  10 de janeiro" (our rendering: The acts in paragraph 4 are not acts the law expressly reserves to
  lawyers and solicitors for the purposes of art. 30 of Lei 2/2013.)
- R3.q9, Lei 10/2024, art. 6.º n.º 1: "Considera-se consulta jurídica a atividade de aconselhamento
  jurídico que consiste na interpretação e aplicação de normas jurídicas mediante solicitação de
  terceiro." (our rendering: Legal consultation is the activity of legal advice that consists in
  interpreting and applying legal rules at a third party's request.)
- R3.q10, Lei 10/2024, art. 6.º n.º 2: "A prestação de informações genéricas pelas entidades da
  administração direta ou indireta do Estado, [...] sobre matérias incluídas no âmbito das respetivas
  atribuições e competências, não constitui consulta jurídica." (our rendering: Generic information
  given by the State's direct or indirect administration [and the other public bodies the paragraph
  lists] on matters within their remit is not legal consultation.)
- R3.q11, Lei 10/2024, art. 7.º n.º 1: "Sem prejuízo do estabelecido no artigo 4.º, podem ainda
  exercer a atividade de consulta jurídica: a) Os notários e agentes de execução; b) Os licenciados
  em Direito." (our rendering: Besides art. 4, legal consultation may also be carried out by notaries
  and enforcement agents, and by law graduates.)
- R3.q12, Lei 10/2024, art. 11.º n.º 1 and n.º 2: "É punido com pena de prisão até 1 ano ou com pena
  de multa até 120 dias, quem, em violação do disposto no artigo 4.º: a) Praticar atos próprios
  exclusivos dos advogados e dos solicitadores; [...] 2 — Na mesma pena incorre quem praticar qualquer
  ato previsto no n.º 4 do artigo 4.º sem estar habilitado para o efeito." (our rendering: Up to 1 year
  in prison or a fine of up to 120 days for whoever, against art. 4, performs the acts exclusive to
  lawyers and solicitors; the same penalty for whoever performs any act of art. 4 n.º 4 without being
  qualified to.)
- R3.q13, Lei 10/2024, art. 12.º n.º 1: "Constitui contraordenação a promoção, divulgação ou
  publicidade de atos próprios, exclusivos ou não, dos advogados ou dos solicitadores, quando efetuada
  por pessoas, singulares ou coletivas, não autorizadas a praticar os mesmos." (our rendering:
  Promoting, publicising or advertising acts proper to lawyers or solicitors, exclusive or not, by
  persons not authorised to perform them, is an administrative offence.)
- R3.q14, Estatuto da Ordem dos Contabilistas Certificados, art. 10.º n.º 1, as worded by Lei
  68/2023: "A inscrição na Ordem permite o exercício, em exclusivo, dos seguintes atos próprios: a)
  (Revogada.) b) Assumir a responsabilidade pela regularidade técnica, na área contabilística,
  incluindo a assinatura das demonstrações financeiras e das declarações fiscais que tenham por base
  informação contabilística, das entidades, públicas ou privadas, que possuam ou que devam possuir
  contabilidade organizada …" (our rendering: Registration with the Order allows, exclusively, these
  acts: a) revoked; b) taking responsibility for technical accounting regularity, including signing
  the financial statements and the tax returns based on accounting information, of entities, public
  or private, that keep or must keep organised accounts.) Item c) reads "(Revogada.)".
- R3.q15, the same Estatuto, art. 10.º n.º 5, as worded by Lei 68/2023: "Os atos referidos no n.º 2
  não são atos expressamente reservados pela lei aos contabilistas certificados para efeitos do
  artigo 30.º da Lei n.º 2/2013, de 10 de janeiro." (our rendering: The acts in paragraph 2 are not
  acts the law expressly reserves to certified accountants for the purposes of art. 30 of Lei 2/2013.)
- R3.q16, Código do IRS, art. 10.º n.º 22 (formerly n.º 19, wording of Decreto-Lei n.º 97/2026, de 20
  de maio): "São excluídos os ganhos obtidos, bem como as perdas incorridas, resultantes das operações
  previstas na alínea k) do n.º 1 relativas a criptoativos detidos por um período igual ou superior a
  365 dias." (our rendering: Gains obtained and losses incurred from the operations of n.º 1 (k) on
  crypto-assets held for 365 days or more are excluded.)
- R3.q17, Código do IRS, art. 10.º n.º 24 (formerly n.º 21, wording of Decreto-Lei n.º 97/2026, de 20
  de maio), S26, read 2026-12-07 (passage from verifier v3's row; fetched again in the fix round's check): "O disposto nos n.os 19 e 20 não se aplica aos rendimentos auferidos por sujeitos passivos ou devidos por qualquer pessoa ou entidade quando uns ou outros não forem residentes para efeitos fiscais noutro Estado-Membro da União Europeia ou do Espaço Económico Europeu ou noutro Estado ou jurisdição com o qual esteja em vigor convenção para evitar a dupla tributação internacional, acordo bilateral ou multilateral que preveja a troca de informações para fins fiscais." (our rendering: what n.os 19 and 20
  provide does not apply to income earned by taxable persons, or owed by any person or entity, when
  either is not resident for tax purposes in another member state of the European Union or the
  European Economic Area, or in another state or jurisdiction with which a convention to avoid
  international double taxation, or a bilateral or multilateral agreement providing for the exchange
  of information for tax purposes, is in force.) The portal still writes "n.os 19 e 20", the numbers
  before Decreto-Lei n.º 97/2026 renumbered them; it marks n.º 22 "(anterior nº19)".

### Reading

1. Lei 10/2024 is the act that governs the acts of lawyers and solicitors, in force since 1 January
   2024, and it revoked Lei 49/2004 (R3.q1, R3.q2, R3.q3). The pointer in
   `docs/research/revenue-ceiling-2026-12.md` holds.
2. The acts exclusive to lawyers and solicitors are court representation, accompanying a citizen
   before an authority and defending an accused person (R3.q5). A line on a page that shows a date
   computed from a person's own purchase dates is none of these (inference from the acts' words).
3. Legal consultation is a competence of lawyers and solicitors listed apart from the exclusive acts
   (R3.q6) and is not an act "expressamente reservado" for art. 30 of Lei 2/2013 (R3.q8; that article
   was not read). Yet the act punishes whoever performs an act of art. 4 n.º 4, legal consultation
   among them, "sem estar habilitado para o efeito" (R3.q12), and art. 7 lists who else may give it
   (R3.q11). So legal consultation by an unqualified person is within the crime's words whatever the
   label of n.º 8 (R3.q8, R3.q12).
4. Legal consultation is "aconselhamento jurídico" that consists in "interpretação e aplicação de
   normas jurídicas mediante solicitação de terceiro" (R3.q9). The computed-from line says the page
   computed the date "under" the rule (`docs/LEGAL.md` §4), and the holding-status date is the day a
   purchase reaches 365 days held under CIRS art. 10 n.º 22 (R3.q16), an exclusion the same
   article's n.º 24 withholds where the person earning the income, or the one owing it, is not
   resident for tax purposes in another EU or EEA member state or in a state or jurisdiction with a
   tax convention or an information-exchange agreement in force (R3.q17; the portal still names
   n.os 19 and 20, the numbers before the renumbering). How the page's date for Portugal treats that
   exception is `docs/JURISDICTIONS.md`'s question, not this read's. For the reading that this is
   application of a legal rule at a person's request: the definition's verbs, "interpretação e
   aplicação", and the person's own dates entered by the person (R3.q9; the match is inference). For
   the reading that it is information: the definition requires "aconselhamento", and the page states
   a published rule and counts days, giving no view on what the person should do (R3.q9; the match is
   inference). The act's one carve-out for "informações genéricas" names public bodies only (R3.q10);
   whether that implies no carve-out for anyone else, or only confirms that general information is
   not advice, the text does not say.
5. A further condition: the acts are acts proper to lawyers and solicitors only "no interesse de
   terceiros e no âmbito de atividade profissional" (R3.q7). The act does not define "professional
   activity", so whether a free page that the owner may later charge for is one stays open
   (inference: no definition was found in arts. 1 to 17).
6. Promoting or advertising an act proper to lawyers, exclusive or not, by an unauthorised person is
   an administrative offence (R3.q13). A label or line that offered legal or tax consultation would
   fall under it (inference from the words); the door line says the page "gives no financial or tax
   advice" (`docs/LEGAL.md` §4), which offers none.
7. The accountants' exclusive act is taking responsibility for and signing the accounts and tax
   returns of entities that keep or must keep organised accounts (R3.q14); the competences of its n.º
   2 are not reserved (R3.q15). The page signs no return and takes no responsibility for anyone's
   accounts (inference from the act's verbs), so it does not reach this act. The 2026-12-07 read's
   quote of art. 10 n.º 1 ("em exclusivo"; "que possuam ou que devam possuir contabilidade
   organizada", `docs/research/revenue-ceiling-2026-12.md` §3) matches the official wording of Lei
   68/2023 (R3.q14).

### Answer

Partly. Established: Lei 10/2024 governs the lawyers' and solicitors' acts and revoked Lei 49/2004
(R3.q1 to R3.q3); the page's lines perform none of the acts exclusive to lawyers and solicitors
(R3.q5) and none of the accountants' (R3.q14). Not established: whether a line that computes a
person's holding-status date under CIRS art. 10 n.º 22 from the person's own dates is "consulta
jurídica" (R3.q9), which an unqualified person may not give (R3.q12); no text of the Bar, a court or
the Direção-Geral do Consumidor on the point was found (Not read).

### Open for LEGAL §9

- The question: is the computed holding-status date, with the computed-from line that names the rule,
  "interpretação e aplicação de normas jurídicas mediante solicitação de terceiro" (R3.q9)?
- For "information": the definition's "aconselhamento jurídico" (R3.q9), and the condition "no
  interesse de terceiros e no âmbito de atividade profissional" (R3.q7).
- Against: the same definition's "interpretação e aplicação de normas jurídicas" (R3.q9); the
  carve-out for "informações genéricas" names only public bodies (R3.q10); and the crime reaches any
  act of art. 4 n.º 4 done "sem estar habilitado" (R3.q12).
- Cautious default: the lines stay as `docs/LEGAL.md` §4 words them, with the door line's "it gives
  no financial or tax advice" once, under the headline, on the same page as the dates and before the
  first of them (a same-screen rule would need, on a page that scrolls, the repeat `docs/LEGAL.md`
  §6 Q7 forbids); the page applies the rule only to dates the
  person entered, states the rule with its citation, and never answers a question the person writes
  about their situation nor words a line as what the person owes, may claim or should do; nothing on
  the page or its doors promotes legal or tax consultation (R3.q13). The question stays open until a
  later read quotes the Bar's, a court's or the Direção-Geral do Consumidor's reading of art. 6 n.º 1.

### Consequence

- `docs/LEGAL.md` §4, "The computed-from line, `Computed from your dates under {rule}; rule reviewed
  on {date}.`": no quote corrects it; it is kept under the §9 item above.
- `docs/LEGAL.md` §4, the door line's "it gives no financial or tax advice": kept; with R3.q9 open it
  carries the not-advice weight on the page (inference).
- ADR-0062 Context's "the lawyers' acts were not" read: now read (R3.q1 to R3.q13).

### The session that waits

The page: typed purchases (`docs/ROADMAP.md` M3; Portugal's dates and their meaning sentence).

## R4

Question: "what the opt-in ping needs under the ePrivacy Directive's Article 5(3) and Portugal's Lei
41/2004" (`docs/ROADMAP.md` M3, Done when 2; ADR-0061 decision 3: "The opt-in anonymous monthly ping:
yes. M3's measurement record designs it [...] M4 builds it, off until the person switches it on").
The ping is not designed yet; this read takes it as a request that code on the person's device sends
once a month after the person switches it on, with that choice kept in the browser's storage.

### Quotes

- R4.q1, Directive 2002/58/EC (consolidated 2009-12-19), Art. 5(3), first sentence: "Member States
  shall ensure that the storing of information, or the gaining of access to information already
  stored, in the terminal equipment of a subscriber or user is only allowed on condition that the
  subscriber or user concerned has given his or her consent, having been provided with clear and
  comprehensive information, [...] about the purposes of the processing."
- R4.q2, the same, Art. 5(3), second sentence: "This shall not prevent any technical storage or
  access for the sole purpose of carrying out the transmission of a communication over an electronic
  communications network, or as strictly necessary in order for the provider of an information
  society service explicitly requested by the subscriber or user to provide the service."
- R4.q3, the same, Art. 2, second subparagraph, point (f): "‘consent’ by a user or subscriber
  corresponds to the data subject's consent in Directive 95/46/EC;"
- R4.q4, Lei 41/2004, art. 5.º n.º 1, as worded by Lei 46/2012: "O armazenamento de informações e a
  possibilidade de acesso à informação armazenada no equipamento terminal de um assinante ou
  utilizador apenas são permitidos se estes tiverem dado o seu consentimento prévio, com base em
  informações claras e completas nos termos da Lei de Proteção de Dados Pessoais, nomeadamente quanto
  aos objetivos do processamento." (our rendering: Storing information, and the possibility of access
  to information stored, in a subscriber's or user's terminal equipment are allowed only if they have
  given their prior consent, based on clear and complete information under the Personal Data
  Protection Law, in particular on the purposes of the processing.)
- R4.q5, Lei 41/2004, art. 5.º n.º 2, as worded by Lei 46/2012: "O disposto no presente artigo e no
  artigo anterior não impede o armazenamento técnico ou o acesso: a) Que tenha como única finalidade
  transmitir uma comunicação através de uma rede de comunicações eletrónicas; b) Estritamente
  necessário ao fornecedor para fornecer um serviço da sociedade de informação solicitado
  expressamente pelo assinante ou utilizador." (our rendering: This article and the previous one do
  not prevent technical storage or access a) whose sole purpose is to transmit a communication over
  an electronic communications network; b) strictly necessary for the provider to supply an
  information society service the subscriber or user expressly requested.)
- R4.q6, EDPB Guidelines 2/2023 v2.0, paragraph 33: "That is equally the case when the accessing
  entity distributes software on the terminal equipment of the user that is stored and will then
  proactively call an Application Programming Interface (‘API’) endpoint over the network. Additional
  examples would include JavaScript code, where the accessing entity instructs the browser of the user
  to send asynchronous requests with the targeted information."
- R4.q7, EDPB Guidelines 2/2023 v2.0, paragraph 44: "The use of such information by an application
  would not constitute a ‘gaining of access to information already stored’ in the meaning of Article
  5(3) ePD as long as the information does not leave the device, but when this information or any
  derivation of this information is accessed, Article 5(3) ePD would apply."
- R4.q8, EDPB Guidelines 2/2023 v2.0, paragraph 37: "The ePD does not place any upper or lower limit
  on the length of time that information must persist on a storage medium to be counted as stored,
  nor is there an upper or lower limit on the amount of information to be stored."
- R4.q9, EDPB Guidelines 2/2023 v2.0, paragraph 9: "the definition of the term ‘information’ should
  not be limited to the property of being related to an identified or identifiable natural person."
- R4.q10, EDPB Guidelines 2/2023 v2.0, paragraph 40: "they do not analyse the application of the
  exemptions to the obligation to collect consent provided by Article 5(3) ePD. [...] it would have to
  be assessed if a consent is needed or whether an exemption under
  Article 5(3) ePD could apply."
- R4.q11, WP29 Opinion 04/2012, section 2.2: "1) A cookie is necessary to provide a specific
  functionality to the user (or subscriber): if cookies are disabled, the functionality will not be
  available. 2) This functionality has been explicitly requested by the user (or subscriber), as part
  of an information society service."
- R4.q12, WP29 Opinion 04/2012, section 4.3 (first party analytics): "they are not strictly necessary
  to provide a functionality explicitly requested by the user (or subscriber). In fact, the user can
  access all the functionalities provided by the website when such cookies are disabled. As a
  consequence, these cookies do not fall under the exemption defined in CRITERION A or B."
- R4.q13, WP29 Opinion 04/2012, section 5 (conclusion): "first party analytics cookies are not exempt
  from consent but pose limited privacy risks, provided reasonable safeguards are in place, including
  adequate information, the ability to opt-out easily and comprehensive anonymisation mechanisms."
- R4.q14, WP29 Opinion 04/2012, section 3.2 (authentication cookies): "The commonly seen method of
  using a checkbox and a simple information note such as “remember me (uses cookies)” next to the
  submit form would be an appropriate means of gaining consent therefore negating the need to apply an
  exemption in this case."
- R4.q15, WP29 Opinion 04/2012, section 3.6 (UI customization cookies): "As such only session (or
  short term) cookies storing such information are exempted under CRITERION B. The addition of
  additional information in a prominent location (e.g. “uses cookies” written next to the flag) would
  constitute sufficient information for valid consent to remember the user’s preference for a longer
  duration …"
- R4.q16, WP29 Opinion 04/2012, its front page: "It is an independent European advisory body on data
  protection and privacy."
- R4.q17, Lei 16/2022, art. 3.º, opening words: "Os artigos 7.º e 10.º da Lei n.º 41/2004, de 18 de
  agosto, passam a ter a seguinte redação:" (our rendering: Articles 7 and 10 of Lei 41/2004, of 18
  August, are worded as follows:)
- R4.q18, Regulation (EU) 2016/679 (consolidated 2016-05-04), Art. 94(2), first sentence:
  "References to the repealed Directive shall be construed as references to this Regulation."
- R4.q19, the same, Art. 4, point (11): "‘consent’ of the data subject means any freely given,
  specific, informed and unambiguous indication of the data subject's wishes by which he or she, by a
  statement or by a clear affirmative action, signifies agreement to the processing of personal data
  relating to him or her;"
- R4.q20, the same, Art. 7(1): "Where processing is based on consent, the controller shall be able to
  demonstrate that the data subject has consented to processing of his or her personal data."
- R4.q21, the same, Art. 7(3): "The data subject shall have the right to withdraw his or her consent
  at any time. [...] Prior to giving consent, the data subject shall be informed thereof. It shall be
  as easy to withdraw as to give consent."
- R4.q22, Regulation (EU) 2016/679 as published (OJ L 119, 4.5.2016), recital 32: "This could include
  ticking a box when visiting an internet website, choosing technical settings for information
  society services or another statement or conduct which clearly indicates in this context the data
  subject's acceptance of the proposed processing of his or her personal data. Silence, pre-ticked
  boxes or inactivity should not therefore constitute consent."
- R4.q23, the same, recital 32, last sentence: "If the data subject's consent is to be given following
  a request by electronic means, the request must be clear, concise and not unnecessarily disruptive
  to the use of the service for which it is provided."

### Reading

1. Storing information in, or gaining access to information stored in, a user's terminal equipment
   needs the user's consent after clear and comprehensive information about the purposes, unless the
   storage or access is for the sole purpose of transmitting a communication or strictly necessary
   for a service the user explicitly requested (R4.q1, R4.q2). Portugal's art. 5.º says the same and
   asks for "consentimento prévio" (R4.q4, R4.q5).
2. A ping that code on the device sends to a server is, in the EDPB's reading, a "gaining of access":
   software or JavaScript that instructs the browser to send requests with the targeted information
   (R4.q6). Information the app uses inside the device is not accessed "as long as the information
   does not leave the device", and is once it or "any derivation" of it is sent (R4.q7). So the record
   the page keeps on the device is outside Art. 5(3) while it stays there, and a ping that carries
   anything derived from it, a count of purchases for example, is within it (R4.q7; the example is
   inference).
3. "Anonymous" does not take the ping outside Art. 5(3): the "information" need not relate to an
   identifiable person (R4.q9), and storage counts whatever its length or size (R4.q8), so a stored
   "ping on" choice or a last-sent month is storage (R4.q8; the two examples are inference).
4. Whether consent is needed or an exemption applies is assessed case by case; the EDPB's guidelines
   do not analyse the exemptions (R4.q10). WP29's reading of the second exemption has two tests: the
   storage is necessary for a functionality, and the user explicitly requested that functionality
   (R4.q11). Measurement for the site's owner is not such a functionality: first party analytics
   "do not fall under the exemption" (R4.q12) and "are not exempt from consent" (R4.q13). A monthly
   ping that counts use for the owner is measurement of this kind (inference), so it needs the
   person's prior consent after clear and comprehensive information about its purposes (R4.q1,
   R4.q4).
5. The form of that consent: WP29 read a checkbox with "a simple information note" next to it as "an
   appropriate means of gaining consent" for a persistent login cookie (R4.q14), and information "in a
   prominent location" next to a control as "sufficient information for valid consent" to remember a
   preference beyond the session (R4.q15). An off-by-default switch with a note at the switch that
   names what is sent, how often and why fits these examples (inference). WP29 is an advisory body
   (R4.q16): its opinion reads the Directive and binds no one.
6. The Directive's "consent" is the data subject's consent in Directive 95/46/EC (R4.q3), and a
   reference to that repealed Directive is read as a reference to the GDPR (R4.q18). The GDPR's
   consent is a freely given, specific, informed and unambiguous indication, given by a statement or
   a clear affirmative action (R4.q19); the person may withdraw it at any time, is told so before
   giving it, and withdrawing is as easy as giving (R4.q21). Ticking a box or choosing technical
   settings can be consent, and silence, pre-ticked boxes or inactivity cannot (R4.q22); a request
   made by electronic means is clear, concise and not unnecessarily disruptive (R4.q23). A switch
   that starts off and that the person turns on, with a note at the switch, is a choice of technical
   settings of the kind R4.q22 names, and a switch shown already on is a pre-ticked box (R4.q22; both
   matches are inference).
7. R4.q19's and R4.q20's words speak of "personal data relating to him or her", which a ping that
   identifies no one may not carry. That Art. 5(3)'s consent still takes R4.q19's and R4.q21's
   qualities rests on R4.q3's "corresponds to" (inference). Whether the owner must be able to
   demonstrate the consent (R4.q20) for such a ping, and how without identifying the person, is not
   established by this read.
8. Keeping the person's choice "ping on" in the browser: a stored preference the person explicitly set
   (R4.q15) is the case WP29 reads as covered by information at the control (R4.q15). The same switch
   and note therefore cover the stored choice (inference), and turning the switch off is the
   withdrawal R4.q21 requires to be as easy as giving (inference).
9. Art. 5.º of Lei 41/2004 has not changed since Lei 46/2012 worded it: Lei 16/2022, the last
   amendment the consolidation names, amends its arts. 7.º and 10.º only (R4.q17).

### Answer

Partly. Established: a monthly ping sent by code on the person's device, and any information it
stores there, fall within Art. 5(3) and art. 5.º of Lei 41/2004 whether or not the information is
personal data (R4.q1, R4.q4, R4.q6 to R4.q9); measurement for the owner meets neither exemption in
WP29's reading (R4.q11 to R4.q13), so the ping needs the person's prior consent after clear and
comprehensive information about its purposes (R4.q1, R4.q4); a switch with a note beside it is the
form WP29 accepted for comparable cases (R4.q14, R4.q15). That consent is the GDPR's: freely given,
specific, informed and unambiguous, by a clear affirmative act, never silence or a pre-ticked box,
withdrawable at any time as easily as it was given, with the person told so before giving it (R4.q3,
R4.q18, R4.q19, R4.q21, R4.q22). Art. 5.º stands as Lei 46/2012 worded it (R4.q17). Not established:
whether and how the owner must be able to demonstrate a consent for a ping that identifies no one
(R4.q20; step 7), how art. 5.º's reference to the Portuguese data protection law reads today (Not
read), and anything about the internet address the host receives (cut).

### Open for LEGAL §9

- The question: must the owner be able to demonstrate the person's consent to a ping that carries
  nothing identifying the person, and how (R4.q20)?
- For "no record of consent is needed": R4.q20 binds processing "based on consent" of "his or her
  personal data" (R4.q20), and R4.q19 defines consent by reference to personal data (R4.q19).
- Against: R4.q3 makes Art. 5(3)'s consent correspond to the data subject's consent, which R4.q18
  reads as the GDPR's, and the GDPR asks the controller to be able to demonstrate it (R4.q20); WP29's
  examples were cookies on websites, and WP29 is advisory (R4.q14 to R4.q16).
- Cautious default for the measurement record and M4's build: the ping is off until the person switches
  it on; the switch is not pre-set (R4.q22), and a note beside it says what is sent, how often, to
  whom and why, and that switching it off at any time stops it, before anything is stored or sent
  (R4.q1, R4.q4, R4.q21); switching it off is one action at the same place and removes the stored
  choice (R4.q21; the form is inference); the request is short and does not stand in the way of the
  page (R4.q23); nothing derived from the record leaves the device before consent (R4.q7); the
  measurement record says how a consent is shown without identifying the person, and reads the
  internet address at the host.

### Consequence

- None of the rules written by "The rules of the copy" (`docs/ROADMAP.md` M3) is corrected. The
  outcome is a §9 item handed to the measurement record (§5's Cookie-free row changes there, not
  here).
- `docs/BENCHMARK.md` §2's ePrivacy row, "No consent for storage strictly necessary for a service the
  user requested [...] applicability does not mean consent is needed": consistent with R4.q2, R4.q10
  and R4.q11 to R4.q13; for a measurement ping the exemption does not apply (R4.q12, R4.q13).

### The session that waits

The measurement record (`docs/ROADMAP.md` M3), which designs the ping; M4, which builds it.

## R5

**Question.** "whether a public page may name venues outside the app's import (`docs/LEGAL.md` §6
Q4's carve-out, read here instead of before charging, since the page names them before the first
share)" (`docs/ROADMAP.md` M3, Done when 2; `docs/LEGAL.md` §9, the first item open since
2026-12-07).

**Quotes.**

- **R5.q1** (S34, ESMA Answer, the tests): "Does the service that is being offered constitute a recommendation? … Is the recommendation presented as suitable or based on a consideration of the person’s circumstances? Is the recommendation issued otherwise than exclusively to the public?"
- **R5.q2** (S34, ESMA Answer, the paragraph after the tests): "introductory services consisting of the recommendation of a crypto-asset service to a potential investor (with or without recommending a specific crypto-asset service provider), even if not made in relation to specific transactions in crypto-assets, may be regarded as advice on crypto-assets for the purpose of MiCA, depending on the circumstances surrounding the recommendation."
- **R5.q3** (S34, ESMA Answer, last paragraph): "To the contrary, providing solely a reference to a CASP (without further indications) equally accessible to all potential investors should not constitute a recommendation and should therefore not be regarded as advice on crypto-assets for the purpose of MiCA."
- **R5.q4** (S35, MiCA Art. 3(1), point (24)): "‘providing advice on crypto-assets’ means offering, giving or agreeing to give personalised recommendations to a client, either at the client’s request or on the initiative of the crypto-asset service provider providing the advice, in respect of one or more transactions relating to crypto-assets, or the use of crypto-asset services;"
- **R5.q5** (S35, MiCA Art. 3(1), point (16), opening words and point (h)): "‘crypto-asset service’ means any of the following services and activities relating to any crypto-asset: … (h) providing advice on crypto-assets;"
- **R5.q6** (S35, MiCA Art. 59(1), opening words and point (a)): "A person shall not provide crypto-asset services, within the Union, unless that person is: (a) a legal person or other undertaking that has been authorised as crypto-asset service provider in accordance with Article 63; or"
- **R5.q7** (S35, MiCA Art. 2(1)): "This Regulation applies to natural and legal persons and certain other undertakings that are engaged in the issuance, offer to the public and admission to trading of crypto-assets or that provide services related to crypto-assets in the Union."
- **R5.q8** (S36, Guideline 1, paragraph 17, first sentence): "Educational materials, trainings, and industry events that are purely educational or focused on sharing knowledge about underlying technologies or innovations of the industry should not be considered solicitation."
- **R5.q9** (S36, Guideline 1, paragraph 17, second sentence, opening words): "Educational materials, trainings, and industry events would be considered as having the effect to directly or indirectly promote the third-country firm or its crypto-asset services or activities when, for example, the audience is directed to the third-country firm's website,"
- **R5.q10** (S36, Guideline 2, paragraph 20, second sentence): "Indications that a person is acting on behalf of a third country firm may include, for example, the direction of the audience to the third-country firm's website, the provision of the means of access to the services offered by the third-country firm, the offering of promotional deals or the displaying of the third-country firm's logo."
- **R5.q11** (S36, Guideline 2, paragraph 21, first sentence): "Own initiative reviews (i.e., as long as they are not performed on behalf of) of a third-country firm's crypto-asset services or activities, on the other hand, should not be regarded as solicitation by or on behalf of the third-country firm."
- **R5.q12** (S35, MiCA Art. 61(1), second subparagraph): "Without prejudice to intragroup relationships, where a third‐country firm, including through an entity acting on its behalf … solicits clients or prospective clients in the Union, regardless of the means of communication used for the solicitation, promotion or advertising in the Union, it shall not be deemed to be a service provided on the client’s own exclusive initiative."
- **R5.q13** (S42, Art. 16b(2), first sentence): "Answers by the Authority to questions as referred to in paragraph 1 shall be non-binding."
- **R5.q14** (S42, Art. 16b(1), first subparagraph, two parts): "Without prejudice to paragraph 5 of this Article, questions relating to the practical application or implementation of the provisions of legislative acts referred to in Article 1(2), … may be submitted by any natural or legal person, including competent authorities and Union institutions and bodies, to the Authority"
- **R5.q15** (S42, Art. 1(2), opening words and the reference to MiCA): "The Authority shall act within the powers conferred by this Regulation and within the scope of … Regulation (EU) 2023/1114 of the European Parliament and of the Council"
- **R5.q16** (S34, ESMA Answer, the two tests R5.q1 leaves out: the one its " … " covers and the one after its end; read 2026-12-07; passage from verifier v4's row; fetched again in the fix round's check): "Is the recommendation in relation to one or more transactions relating to crypto-assets OR the use of crypto-asset services?" and "Is the recommendation made to a person in his capacity as an investor or potential investor or as an agent for an investor or potential investor?"

**Reading.**

1. MiCA reaches persons that issue, offer to the public or seek admission to trading of
   crypto-assets, or that provide services related to them (R5.q7). The services are a closed list
   with advice among them (R5.q5), and providing one in the Union needs an authorisation (R5.q6).
2. A page that names a venue can come under MiCA through advice and through none of the other
   listed services, since it holds, exchanges, executes, places, transmits, manages and transfers
   nothing (inference: R5.q5 quotes only the list's opening words and point (h)).
3. Advice is "personalised recommendations" to a client on transactions "or the use of
   crypto-asset services" (R5.q4). ESMA reads this as reaching the recommendation of a crypto-asset
   service, with or without a named provider and with no transaction named (R5.q2).
4. Among ESMA's five tests, three ask whether there is a recommendation, whether it is presented as
   suitable or based on the person's circumstances, and whether it is issued otherwise than
   exclusively to the public (R5.q1); the other two ask whether it relates to transactions in
   crypto-assets or to the use of crypto-asset services, and whether it is made to a person as an
   investor or potential investor or as an agent for one (R5.q16).
5. ESMA takes out of recommendation, and so out of advice, "solely a reference to a CASP (without
   further indications) equally accessible to all potential investors" (R5.q3). A venue's name that
   every reader of the page sees alike, with nothing added, is that case (R5.q3; matching the page's
   wording to "solely a reference" is inference).
6. No text read defines "further indications", and MiCA's definitions article defines no
   "recommendation" (the consolidated S35 searched on 2026-12-07 for a definition; "client" is
   defined, "recommendation" is not). ESMA's guidelines on solicitation, written for third-country
   firms that solicit clients in the Union (R5.q12), name as signs of promotion directing the
   audience to the firm's website, giving the means of access to its services, promotional deals and
   showing its logo (R5.q9, R5.q10; R5.q9 quotes the opening words of paragraph 17, which names
   further signs), and keep purely educational material and own-initiative reviews
   outside solicitation (R5.q8, R5.q11). They are written for solicitation under Art. 61, not for
   advice under Art. 3(1)(24), so they point to what "further indications" may cover without
   defining it (inference).
7. §6 Q4's conditions on the page (no link to the venue, no logo, status word, comparison or reason
   to use it) leave out each sign ESMA names in R5.q9 and R5.q10 (inference from those two quotes).
8. The four places of §6 Q4, read against R5.q3:
   - the file reader's names beside "Read a file" are the same for every reader: within R5.q3; the
     read's own lines name the file the person chose, which is the person's own data (C2);
   - the Bitpanda door is the same for every reader and links only to Proof of Calm's own page:
     within R5.q3 (that a link to Proof of Calm's own page is not "the direction of the audience to
     the third-country firm's website" of R5.q10 is inference);
   - the other-assets door, shown only for a Trade Republic file, is not "equally accessible to all
     potential investors" (R5.q3), and whether naming Trade Republic there is "based on a
     consideration of the person’s circumstances" (R5.q1) no text read settles;
   - the "my exchange is" list, fixed and the same for every reader, is within R5.q3 if its members
     carry no further indications; the rule that picks them is C1.
9. S34 is an answer under ESMA's questions-and-answers tool: questions on the practical application
   of the acts in ESMA's scope may be put to it (R5.q14), MiCA is among those acts (R5.q15), and
   ESMA's answers "shall be non-binding" (R5.q13). S34 is headed "ESMA Answer" (S34, read 2026-12-07).
   So R5.q1 to R5.q3 are the supervisor's published reading of Art. 3(1)(24), not a rule that binds
   a court or a national authority; the Regulation's own words are R5.q4's "personalised
   recommendations", and a name every reader of a page sees alike is not personalised (inference
   from R5.q4; no text read defines "personalised").

**Answer.** Partly established. Established: a venue's name shown alike to every reader of a public
page, with no further indications, is not a recommendation in ESMA's reading and so not advice on
crypto-assets (R5.q3, R5.q4); that reading is non-binding (R5.q13 to R5.q15), and it stands beside
the Regulation's own word "personalised" (R5.q4), which the read takes as pointing the same way
(inference). Not established: what "further indications" covers (no text read defines it), and the
other-assets door, which names a venue only for a person whose file it read.

**Open for LEGAL §9.**

- The other-assets door. For naming the venue there: it names the file the person's own data came
  from (C2), and ESMA's examples of promotion (R5.q10) are all absent; where the other assets are
  financial instruments, MiFID II's investment advice is a recommendation "in respect of one or
  more transactions relating to financial instruments" (R8.q13), and a venue's name recommends no
  transaction (inference). Against: R5.q3 covers a
  reference "equally accessible to all potential investors", which a door shown only for a Trade
  Republic file is not, and R5.q1 asks whether a recommendation is "based on a consideration of the
  person’s circumstances". Cautious default: the door names no venue (it speaks of the person's
  file), until a later read settles it.
- What "further indications" covers. For §6 Q4's conditions being enough: R5.q3's "(without further
  indications)" and ESMA's own list of signs of promotion (R5.q10). Against: no text lists the
  indications, R5.q2 leaves advice "depending on the circumstances surrounding the
  recommendation", and ESMA's reading is itself non-binding (R5.q13). Cautious default: beside a venue's name, nothing: no link to the venue, no logo,
  status word, comparison, reason to use it or promotional deal, as §6 Q4 writes it.

**Consequence.** `docs/LEGAL.md` §3 item 4, "A venue is named only within §6 Q4's carve-out ...
that widening is not established until the M3 legal reads (§9)": the read supports the widening for
what every reader sees alike, the file reader's names beside "Read a file", the Bitpanda door and
the list (C1 for its rule), under R5.q3 with §6 Q4's conditions; the venue the file reader names
back from the person's own file rests on C2 (Reading 8), and the other-assets door stays open. §6
Q4, "On the public record page the same conditions, with "unlinked" read as "linked only to Proof
of Calm's own page, never to the venue", widen it to four places, not established until the M3
legal reads (§9)": kept for the names every reader sees alike; for the other-assets door the
cautious default above. §9's first item of 2026-12-07 moves to settled for those names and stays
open for the other-assets door, "further indications" and the venue named back from the person's
own file (C2).

**Waits.** The page: files (the file reader that names Kraken and Trade Republic); the counted doors
and the price page (the Bitpanda, other-assets and "my exchange is" doors); the landing (the first
share, which waits on §9's defaults, not on this read).

## R6

Question: "whether the tax-figures door and its page stay clear of saying that Proof of Calm computes
a tax result (§6 Q14)" (`docs/ROADMAP.md` M3, Done when 2; ADR-0061 decision 1). No new act is read:
the step reads the product's own rules against R3's quotes; the question whether announcing a
product not yet built misleads is R2's (R2.q6, R2.q7).

### Quotes

- R6.q1, ADR-0061 decision 1, the door's label: "the year's figures for my tax return"
- R6.q2, ADR-0061 decision 1: "Each is a plain link to a page at a fixed address that says it is not
  built yet, counted like the others, asking for nothing."
- R6.q3, ADR-0061 decision 1: "Neither is built without a new decision: a tax figure supersedes
  ADR-0014's" [...] "for the country concerned, after a legal read under ADR-0062"
- R6.q4, `docs/ROADMAP.md` M3, Done when 11: "each a plain link to a page at a fixed address that says
  it is not built yet and that the visit was counted."
- R6.q5, ADR-0014, Decision: "The app never computes a tax bill in v1; it flags holding status per lot
  and offers a tax-year export aligned to the country's tax year."
- R6.q6, `docs/LEGAL.md` §6 question 14: "Does any sentence, line, cell or figure compute a tax result
  from the person's own figures, or say that Proof of Calm computes one …"
- R6.q7, the same: "A tax result is a taxable gain or loss; a cost a tax method sets (a fraction of
  total cost, a net cost, a pool's or an average cost under a lot rule); a test against an allowance
  or a money threshold; a tax rate applied to the person's figures; a deemed return; or tax due, saved
  or refunded."
- R6.q8, the same, among what may stand: "amounts, fees and units as logged, their sums and counts"
- R6.q9, the same section: "A finding on 1 to 5, 12 or 14 is a perimeter breach and blocks the merge"
- R6.q10, `docs/research/tax-result-question.md` §6, refused if anyone builds them: "a gain or loss
  column;" and "a country's allowance printed beside the person's total."

R3.q9 (consulta jurídica), R3.q12 (the offence), R3.q13 (promotion of lawyers' acts, exclusive or
not) and R3.q14 (the accountants' exclusive acts) are read here as quoted in R3.

### Reading

1. The label names "figures" for the person's tax return (R6.q1); it does not name a gain, a loss, a
   cost under a lot rule, an allowance test or tax due, which are what question 14 calls a tax result
   (R6.q7). The year's sums of the person's logged amounts may stand (R6.q8). So the label, read word
   by word, does not say that Proof of Calm computes a tax result (R6.q6, R6.q7, R6.q8).
2. The label is still a promise of something "for my tax return" (R6.q1), and a reader can take "the
   figures" for a tax return as the gain to declare (inference): Portugal's return asks per sale for
   the acquisition and realisation values, and which purchase a sale took is a lot rule's cost, a tax
   result under R6.q7 (inference; the return's annex and the lot rule were not read here). Whether a
   reader takes the label so is not established by any text read.
3. The page behind the door says only that it is not built yet and that the visit was counted, and
   asks for nothing (R6.q2, R6.q4). A page with only those words computes nothing and says nothing
   about what would be computed, so it stays clear of question 14 (R6.q4, R6.q6). Any sentence added
   to it that describes what the figures would be is a question 14 sentence and, if it names a tax
   result, a perimeter breach (R6.q7, R6.q9).
4. Building tax figures needs a new decision superseding ADR-0014 for the country and a legal read
   first (R6.q3, R6.q5); the door's page cannot describe a product that no decision allows yet
   without describing something the rules forbid today (R6.q3, R6.q10; inference).
5. The reserved acts: preparing a figure is not giving legal advice at a person's request on the
   person's case, unless the page interprets and applies tax rules to that case (R3.q9; inference, as
   R3 left consulta jurídica partly open); the accountants' exclusive signing of returns concerns
   entities with organised accounts (R3.q14), which a private person's own return is not (inference).
   Promoting lawyers' acts, exclusive or not, by an unauthorised person is an offence (R3.q13): a
   door or page worded as telling the person what to declare, or how their tax works, would promote
   such an act (inference); "the year's figures for my tax return" does not (inference).
6. Whether showing a door to a product not yet built is a misleading practice: rests on R2, which
   reads a practice that deceives as to a product's existence as misleading (R2.q6, R2.q7); the
   door names no price, so it is no invitation to purchase (R2.q3, R2.q14), and its page says it is
   not built yet (R6.q4).

### Answer

Partly. Established against the product's rules: the label (R6.q1) and a page that says only that it
is not built yet and that the visit was counted (R6.q2, R6.q4) do not say that Proof of Calm computes
a tax result (R6.q6 to R6.q8). Not established: whether a reader takes "figures for my tax return" as
a computed gain (step 2, inference only). Whether announcing a product not yet built is lawful rests
on R2: a practice that deceives as to the product's existence is misleading (R2.q6, R2.q7), and the
page says the product is not built yet (R6.q4).

### Open for LEGAL §9

- The question: does the label "the year's figures for my tax return" lead a reader to expect a
  computed tax result, which question 14 forbids the product to say it computes (R6.q6)?
- For the label as it stands: it names figures only (R6.q1), and the year's sums of the person's
  logged amounts may stand (R6.q8).
- Against: it ties the figures to a tax return (R6.q1), and a sale's cost under a lot rule is a tax
  result (R6.q7); promoting lawyers' acts, exclusive or not, is an offence for the unauthorised
  (R3.q13).
- Cautious default for the counted doors and the price page: the label stays as ADR-0061 words it; its page holds only that it
  is not built yet and that the visit was counted (R6.q4), with no word on what the figures would be,
  no gain, loss, rate, allowance or amount due, no promise of a date, and nothing that tells the
  person what to declare or how their tax works (R6.q7, R3.q13); if the page must say more, it says
  "your own logged amounts for the year, added up; no tax worked out" or nothing (inference).

### Consequence

- The rules written by "The rules of the copy" are kept: question 14 already covers the door and its page (R6.q6, R6.q9). The
  sentence on door labels proposed for §6 question 14: "A door's label and its not-built page name
  only figures the person logged, never a tax result, and describe nothing that no decision allows
  yet (ADR-0061 decision 1)."
- ADR-0014's "never computes a tax bill in v1" (R6.q5) is kept; nothing here supersedes it.

### The session that waits

The counted doors and the price page ("Q14 on the tax-figures door", `docs/ROADMAP.md` M3).

## R7

Question: "whether the price offer must show its price with VAT" (`docs/ROADMAP.md` M3, Done when
2). The offer is R2's: three offers of the same app in turn, each a price for an app not built yet.

### Quotes

- R7.q1, S5 Art. 7(4)(c): "the price inclusive of taxes, or where the nature of the product means
  that the price cannot reasonably be calculated in advance, the manner in which the price is
  calculated,"
- R7.q2, S7 §2.9.5: "Article 7(4)(c) requires traders to state the total (or final) price in an
  invitation to purchase. This must include all applicable taxes (e.g. VAT) and charges. The final
  price must include applicable charges and taxes which are unavoidable and foreseeable when the
  offer is published."
- R7.q3, S8 art. 10.º(c) (official wording: S16; unchanged in S18): "O preço, incluindo impostos e taxas, ou quando, devido à natureza do bem
  ou serviço, o preço não puder ser razoavelmente calculado de forma antecipada, o modo como o preço
  é calculado," (our rendering: the price, including taxes and charges, or, where the nature of the
  good or service means the price cannot reasonably be calculated in advance, how the price is
  calculated)
- R7.q4, S9 Art. 1: "The purpose of this Directive is to stipulate indication of the selling price
  and the price per unit of measurement of products offered by traders to consumers in order to
  improve consumer information and to facilitate comparison of prices."
- R7.q5, S9 Art. 2(a): "selling price shall mean the final price for a unit of the product, or a
  given quantity of the product, including VAT and all other taxes;"
- R7.q6, S9 Art. 3(2): "Member States may decide not to apply paragraph 1 to: ... products supplied
  in the course of the provision of a service,"
- R7.q7, S10 annex, DL 138/90 art. 1.º(5) (official wording: S20, the annex): "O preço de venda e o preço por unidade de medida, seja
  qual for o suporte utilizado para os indicar, referem-se ao preço total expresso em moeda com curso
  legal em Portugal, devendo incluir todos os impostos, taxas e outros encargos que nele sejam
  repercutidos," (our rendering: the selling price and the unit price, whatever the medium that
  shows them, are the total price in Portugal's legal tender and must include every tax, charge and
  other cost passed on in it)
- R7.q8, S10 annex, DL 138/90 art. 6.º(1) (official wording: S20, its article 1.º, which rewords article 6.º; S20's annex drops "total"): "A publicidade, sempre que mencione preços de bens ou
  serviços, deve respeitar as regras referidas no presente diploma e indicar de forma clara e
  perfeitamente visível o preço total expresso em moeda com curso legal em Portugal, incluindo taxas
  e impostos." (our rendering: advertising that mentions prices of goods or services must follow
  this decree-law's rules and show, clearly and visibly, the total price in Portugal's legal tender,
  taxes and charges included)
- R7.q9, S18 art. 1.º(d) (S11 repeats each act's name and writes n.os): "À terceira alteração ao
  Decreto-Lei n.º 138/90, de 26 de abril, alterado pelos Decretos-Leis n.ºs 162/99, de 13 de maio, e
  9/2021, de 29 de janeiro," (our rendering: [this decree-law makes] the third amendment of DL
  138/90, amended by DL 162/99 and DL 9/2021)
- R7.q10, S18 art. 3.º (S11 writes the last part as 6 - (Anterior n.º 5.)): "Os artigos 1.º, 2.º, 4.º
  e 10.º do Decreto-Lei n.º 138/90, de 26 de abril, na sua redação atual, passam a ter a seguinte
  redação: ... 6 - [Anterior n.º 5]." (our rendering: articles 1, 2, 4 and 10 of DL 138/90 are
  reworded; the new paragraph 6 of article 1 is the former paragraph 5)
- R7.q11, S12, the amending article (official wording: S21): "Os artigos 11.º, 12.º e 13.º do Decreto-Lei n.º 138/90, de 26
  de abril, na sua redação atual, passam a ter a seguinte redação:" (our rendering: articles 11, 12
  and 13 of DL 138/90 are reworded)
- R7.q12, S19 art. 1.º(c): "Procede à quarta alteração ao Decreto-Lei n.º 138/90, de 26 de abril,
  alterado pelos Decretos-Leis n.os 162/99, de 13 de maio, 9/2021, de 29 de janeiro, e 109-G/2021,
  de 10 de dezembro," (our rendering: [this law] makes the fourth amendment of DL 138/90, amended by
  DL 162/99, DL 9/2021 and DL 109-G/2021)
- R7.q13, S19 art. 3.º: "O artigo 11.º do Decreto-Lei n.º 138/90, de 26 de abril, na sua redação
  atual, passa a ter a seguinte redação:" (our rendering: article 11 of DL 138/90 is reworded)
- R7.q14, S22 art. 53.º n.º 1: "Beneficiam da isenção do imposto os sujeitos passivos com sede ou
  domicílio em território nacional que, não praticando operações de exportação ou atividades
  conexas, não tenham atingido, no ano civil anterior, um volume de negócios anual em território
  nacional superior a 15 000 €." (our rendering: taxable persons established or domiciled in Portugal
  who do not export or carry on related activities and whose yearly turnover in Portugal did not
  exceed EUR 15,000 in the previous calendar year are exempt from the tax)
- R7.q16, S22 art. 53.º n.º 5, read 2026-12-07 (passage from verifier v2's row; fetched again in the fix round's check): "No caso de sujeitos passivos que iniciem a sua atividade, o volume de negócios referido na alínea a) do artigo 52.º-A a tomar em consideração é o estimado pelo sujeito passivo para o ano civil corrente." (our rendering: for taxable
  persons that start their activity, the turnover referred to in article 52.º-A(a) that is taken
  into account is the one the taxable person estimates for the current calendar year; article
  52.º-A was not read)
- R7.q15, S23 art. 57.º n.º 2: "As faturas emitidas pelos sujeitos passivos referidos no número
  anterior no exercício da sua atividade devem sempre conter a menção 'IVA - regime de isenção'."
  (our rendering: invoices issued by the taxable persons referred to in the previous paragraph in the
  course of their activity must always carry the words "IVA - regime de isenção", VAT exemption
  scheme)

### Reading

1. If the offer is an invitation to purchase (R2's reading, steps 1 and 2: R2.q3, R2.q13), its price
   is material information that must include taxes (R7.q1, R7.q3), and the guidance names VAT and
   asks for the total price (R7.q2). Missing it is a misleading omission (R2.q8).
2. In Portugal, advertising that mentions prices of goods or services must show the total price with
   taxes (R7.q8; "total" stands in S20's article 1.º and in S10, not in S20's annex, and every text
   includes the taxes), and a selling price must include every tax passed on in it (R7.q7). Article 6.º is
   not among the articles the three later acts reword (R7.q9 to R7.q13: articles 1.º, 2.º, 4.º and
   10.º, then 11.º to 13.º, then 11.º), and the 1999 paragraph 5 of article 1.º stands unchanged as
   paragraph 6 (R7.q10); no act after the fourth amendment (R7.q12) was searched for (Not read).
   Whether a price button on a web page is
   "publicidade" is not read here (the Código da Publicidade, Not read); the offer promotes the app,
   which is what advertising does (inference).
3. Directive 98/6/EC's selling price includes VAT and all other taxes (R7.q5), for "products offered
   by traders to consumers" (R7.q4); a member state may decide not to apply the price indication to
   "products supplied in the course of the provision of a service" (R7.q6), that is, products handed
   over while a service is provided, not services as such. Whether
   an app's yearly pass is a "product" under it is not settled by these texts (inference that it is
   open); R7.q1, R7.q3 and R7.q8 reach services and digital content anyway (R2.q18).
4. The VAT due depends on the seller's status. A seller established in Portugal that does not export
   and whose turnover in Portugal stayed at or under EUR 15,000 in the previous calendar year is
   exempt (R7.q14), a seller that starts its activity counting the turnover it estimates for the
   current calendar year (R7.q16; this step is inference (art. 52.º-A, to which n.º 5 refers, was
   not read)), and its invoices say "IVA - regime de isenção" (R7.q15). Such a seller charges no
   VAT, so a price said to include VAT would state a tax that is not in it (inference). For an
   electronic service sold to a person in another member state, where the VAT is due was not read
   (Directive 2006/112/EC and the code's article 6.º, Not read). The rule read here is about the
   figure shown: the total the person would pay, taxes included (R7.q1, R7.q2, R7.q8). An exempt
   seller's price has no VAT in it, and that price is the total (inference).
5. Against the rule applying at all: a price offer that says plainly the app is not built and cannot
   be bought may not let a person "take the decision as to whether to purchase" (R2.q13), so it may
   not be an invitation to purchase; R7.q8 needs only an advertisement that mentions a price
   (inference that it still applies in Portugal).

### Answer

Partly established. Established: an invitation to purchase states its price with taxes included
(R7.q1, R7.q3), VAT named (R7.q2); advertising in Portugal that mentions a price shows the total
price with taxes, clearly and visibly (R7.q8), a rule the four amendments left unchanged (R7.q9 to
R7.q13); a seller under the small-business exemption charges no VAT (R7.q14, R7.q15). Not
established: whether a not-built offer is an invitation to purchase or advertising at all (step 5;
Código da Publicidade not read); whether the price would carry VAT, which waits on the VAT status
that `docs/LEGAL.md` §7 item 1 leaves to before charging, and, for buyers in other member states,
on the place-of-supply rules (not read).

### Open for LEGAL §9

- Does a price offer for an app not built yet have to show its price with VAT? For: an invitation to
  purchase states "the price inclusive of taxes" (R7.q1, R7.q3), and Portuguese advertising that
  mentions a price shows "o preço total ... incluindo taxas e impostos" (R7.q8). Against: an offer
  that says the app cannot be bought may not enable a decision to purchase (R2.q13). Cautious
  default: each of the three offers shows one total price in euros, the final price a person in
  Portugal would pay, and no price before VAT.
- What VAT is in that total? Under the exemption, none (R7.q14, R7.q15); under the normal regime,
  Portuguese VAT for a buyer in Portugal; for a buyer in another member state, not read (Directive
  2006/112/EC; the code's article 6.º). Cautious default: while the VAT status is open (`docs/LEGAL.md`
  §7 item 1), the offer says neither "VAT included" nor "no VAT", calls its figure the final price,
  and does not change it by the buyer's country while nothing is sold; once the status is decided,
  the words follow it ("IVA - regime de isenção" under the exemption, R7.q15, is the invoice's
  wording; what the offer itself says then is a later read).

### Consequence

- `docs/LEGAL.md` §7 item 1, "Legal entity: open activity as an ENI": kept; its "VAT status (art. 53
  CIVA exemption or the normal regime) decided" stays before charging. The price page does not wait
  for it, since the offer shows a final price in euros with no words about VAT (the cautious
  default); the offer's VAT words wait for it. The exemption's threshold, EUR 15,000 of turnover in
  Portugal in the previous calendar year (R7.q14), is the figure that decision starts from; for a
  seller that starts its activity as the owner's ENI would, the turnover it estimates for the current
  calendar year (R7.q16) is a figure that decision may start from (inference; art. 52.º-A not read).
- The price page's three offers (R2's Consequence): each states its price as one final total in
  euros, taxes included if any are due (R7.q1, R7.q8), with no price before VAT.

### The session that waits

The counted doors and the price page (`docs/ROADMAP.md` M3, "The counted doors and the price page",
Done when 11): the offers' figures and the words that call each the final price; counsel reads
them.

## R8

**Question.** "The door line in place of the past-performance sentence under the page's chart and of
the export line beside Keep, and, beside the dates, in place of the date line's "general
information, not advice" and the under-review line's, and of the "not tax advice" of the app's line
"Computed from your dates, not tax advice" (§4, The public record page); the M3 legal reads settle
them together" (`docs/LEGAL.md` §9, the second item open since 2026-12-07; not named in issue #766,
added to part c by the orchestrator on 2026-12-07).

**Quotes.** R5.q5 to R5.q7 (R5), and:

- **R8.q1** (S35, MiCA Art. 6(5), opening words and point (a)): "The crypto-asset white paper shall contain a clear and unambiguous statement that: … the crypto-asset may lose its value in part or in full;"
- **R8.q2** (S35, MiCA Art. 4(1), opening words and point (b)): "A person shall not make an offer to the public of a crypto-asset other than an asset-referenced token or e-money token in the Union unless that person: … has drawn up a crypto-asset white paper in respect of that crypto-asset in accordance with Article 6;"
- **R8.q3** (S35, MiCA Art. 3(1), point (12)): "‘offer to the public’ means a communication to persons in any form, and by any means, presenting sufficient information on the terms of the offer and the crypto-assets to be offered so as to enable prospective holders to decide whether to purchase those crypto-assets;"
- **R8.q4** (S35, MiCA Art. 3(1), point (13)): "‘offeror’ means a natural or legal person, or other undertaking, or the issuer, who offers crypto-assets to the public;"
- **R8.q5** (S35, MiCA Art. 7(1), opening words): "Any marketing communications relating to an offer to the public of a crypto-asset other than an asset-referenced token or e-money token, or to the admission to trading of such crypto-asset, shall comply with all of the following requirements:"
- **R8.q6** (S35, MiCA Art. 66(3), first subparagraph): "Crypto-asset service providers shall warn clients of the risks associated with transactions in crypto-assets."
- **R8.q7** (S40, Art. 44(1)): "Investment firms shall ensure that all information they address to, or disseminate in such a way that it is likely to be received by, retail or professional clients or potential retail or professional clients, including marketing communications, satisfies the conditions laid down in paragraphs 2 to 8."
- **R8.q8** (S40, Art. 44(4), opening words and point (d)): "Where the information contains an indication of past performance of a financial instrument, a financial index or an investment service, investment firms shall ensure that the following conditions are satisfied: … the information contains a prominent warning that the figures refer to the past and that past performance is not a reliable indicator of future results;"
- **R8.q9** (S35, MiCA Art. 2(4), opening words and point (a)): "This Regulation does not apply to crypto-assets that qualify as one or more of the following: … (a) financial instruments;"
- **R8.q10** (S40, the title): "supplementing Directive 2014/65/EU of the European Parliament and of the Council as regards organisational requirements and operating conditions for investment firms"
- **R8.q11** (S41, MiFID II Art. 4(1), point (1), first subparagraph): "‘investment firm’ means any legal person whose regular occupation or business is the provision of one or more investment services to third parties and/or the performance of one or more investment activities on a professional basis."
- **R8.q12** (S41, MiFID II Art. 4(1), point (2)): "‘investment services and activities’ means any of the services and activities listed in Section A of Annex I relating to any of the instruments listed in Section C of Annex I."
- **R8.q13** (S41, MiFID II Art. 4(1), point (4)): "‘investment advice’ means the provision of personal recommendations to a client, either upon its request or at the initiative of the investment firm, in respect of one or more transactions relating to financial instruments;"
- **R8.q14** (S41, MiFID II Annex I, Section A, its heading and nine items, items (6) and (7) cut short): "Investment services and activities (1) Reception and transmission of orders in relation to one or more financial instruments; (2) Execution of orders on behalf of clients; (3) Dealing on own account; (4) Portfolio management; (5) Investment advice; (6) Underwriting of financial instruments … (7) Placing of financial instruments … (8) Operation of an MTF; (9) Operation of an OTF."
- **R8.q15** (S41, MiFID II Art. 4(1), point (1), the point's continuation after R8.q11, two parts; read 2026-12-07; passage from verifier v4's row; fetched again in the fix round's check): "Member States may include in the definition of investment firms undertakings which are not legal persons, provided that: ..." and "However, where a natural person provides services involving the holding of third party funds or transferable securities, that person may be considered to be an investment firm ... only if ... that person complies with the following conditions"

**Reading.**

1. MiCA's statement that a crypto-asset "may lose its value in part or in full" is a rule on the
   content of the crypto-asset white paper (R8.q1), which a person drafts before making an offer to
   the public (R8.q2). An offer to the public is a communication on the terms of an offer and the
   crypto-assets offered, and the offeror is the person who offers them (R8.q3, R8.q4).
2. Art. 7's requirements bind marketing communications relating to an offer to the public or to an
   admission to trading (R8.q5). Art. 66(3)'s risk warning binds crypto-asset service providers
   (R8.q6).
3. A page that offers no crypto-asset, seeks no admission to trading and provides none of the
   listed services (R5, steps 1 and 2) is bound by none of R8.q1, R8.q5 and R8.q6 (inference from
   R8.q2 to R8.q6 and R5.q5 to R5.q7; the facts about the page are the product's, not a source's).
4. The past-performance warning of Delegated Regulation 2017/565 binds investment firms in the
   information they address or disseminate (R8.q7, R8.q8; whom the Regulation's Art. 1 adds to the
   scope of the chapter that holds Art. 44 is not quoted here, not established), under a Regulation on the operating
   conditions for investment firms (R8.q10). It covers past performance "of a financial instrument,
   a financial index or an investment service" (R8.q8), and MiCA does not apply to crypto-assets that
   qualify as financial instruments (R8.q9), so a crypto-asset within MiCA is none of the three
   (inference).
5. On the Union definition an investment firm is a legal person whose regular occupation or business
   is providing investment services to third parties or performing investment activities (R8.q11).
   Including an undertaking that is not a legal person is an option each Member State may take
   ("Member States may include"), and a natural person "may be considered" one only on conditions,
   which the natural-person sentence sets for a natural person who holds third-party funds or
   transferable securities (R8.q15); the Portuguese transposition is not read. Investment
   services and activities are those of Annex I Section A relating to the instruments of Section C
   (R8.q12), and Section A lists nine: reception and transmission of orders, execution of orders,
   dealing on own account, portfolio management, investment advice, underwriting and placing, and
   operating an MTF or an OTF (R8.q14). Investment advice is "personal recommendations" on
   "transactions relating to financial instruments" (R8.q13).
6. A page that records a person's own purchases, names venues alike to every reader and takes,
   passes or carries out no order performs none of the nine (inference: the facts about the page are
   the product's, not a source's). On the Union definition, then, Proof of Calm is not an investment
   firm, and R8.q7's rule does not bind it (inference from R8.q7 and R8.q11 to R8.q15). The
   Portuguese text that transposes the definition is not read (Not read).
7. The door line's "Crypto can lose all its value" (`docs/LEGAL.md` §4, citing MiCA art. 6(5)) and
   R8.q1's "may lose its value in part or in full" say the same of the whole loss (inference).
8. Whether the chart without a past-performance sentence, or Keep without an export line, omits
   information the average consumer needs under Directive 2005/29/EC Art. 7(1): rests on R2
   (R2.q8, R2.q9).
9. The "not advice" of the date line and the under-review line, and the "not tax advice" beside the
   dates: rests on R3 (R3.q9, R3.q10, R3.q12, R3.q13). The export line beside Keep as a matter of
   lost data: rests on R1 (R1.q9, R1.q11).

**Answer.** Partly established. Established: MiCA Art. 6(5), Art. 7(1) and Art. 66(3) by their own
words bind offerors, persons seeking admission to trading and crypto-asset service providers (R8.q1
to R8.q6), and Delegated Regulation 2017/565 Art. 44(4)(d) by its own words binds investment firms
(Art. 44(1)'s "Investment firms shall ensure", R8.q7, and Art. 44(4)'s "investment firms shall
ensure", R8.q8; R8.q10); whom its Art. 1 adds to the chapter that holds Art. 44 is not established
(Reading 4); none requires a past-performance sentence or a risk line of a page that is none of
these. An investment firm is defined by the nine services of MiFID II's Annex I Section A on financial
instruments (R8.q11 to R8.q15); that the page performs none of them, and so that Proof of Calm is
not an investment firm, is inference from the product's facts, on the Union definition only (the
Portuguese transposition is not read). The consumer-law, reserved-act and lost-data sides, joined
from R2, R3 and R1 of this file: R2 quotes no rule that names a past-performance sentence, and
whether its absence omits "material information that the average consumer needs" (R2.q8) is not
established; R3 leaves the computed dates open (R3.q9), and its cautious default keeps the door
line's "it gives no financial or tax advice" on the same page as the dates, before the first of
them; R1 reads no automatic
material loss where a back-up exists (R1.q9) and leaves open whether a lost record is a defect
(R1.q10), and nothing in R1 requires an export line beside Keep (inference).

**Open for LEGAL §9.** For the door line in those places: the four rules read bind others (R8.q1,
R8.q5, R8.q6, R8.q7; R8.q11 to R8.q15 for who is an investment firm), and `docs/BENCHMARK.md` §2 concluded "nothing in MiCA, BaFin's test or CMVM
practice requires a risk warning from a non-CASP". Against: Directive 2005/29/EC Art. 7(1) on
misleading omissions (R2.q8), and the reserved-act and tax sides (R3.q9, R3.q12). Cautious default,
R2, R3 and R1 joined: §9's second item's default, with R3's condition that the door line's "it gives
no financial or tax advice" stands on the same page as the dates, before the first of them:
the data line under the chart with no past-performance sentence, no export line, the door line once
under the headline; while R2.q8 is open, the page is not shared unless (a) the chart's data line
carries the past-performance sentence of `docs/LEGAL.md` §4's row for the first view of historic
data as its second sentence, in the same element and with no link of its own (the door line keeps
the Risk link), and (b) a page form of §4's export row stands beside Keep, without the row's "not
advice", which the door line says: "Proof of Calm writes this file from your own entries; check its
figures before any tax or financial use."; neither line is a repeat under `docs/LEGAL.md` §6 Q7 or
Q9 while this condition holds. A later read under ADR-0062 that settles R2.q8 lifts it.

**Consequence.** `docs/LEGAL.md` §4, "The first view of past values on the chart: the data line
"[Source] closes, [first date] to [last date]." stays under the figure ... with no past-performance
sentence": no MiCA or 2017/565 rule read requires the sentence of a page that is none of the
persons they bind, and on the Union definition the page is none of them (R8.q1 to R8.q8; R8.q11 to
R8.q15, inference; whom 2017/565's Art. 1 adds to the chapter that holds Art. 44 is not established,
Reading 4); the rule stands or falls
with R2.q8's test, which no quote settles. §4, "The record file holds no text, as the JSON backup
holds none": no source of R8 bears on it; R1's Consequence keeps it. §3 item 6, "On the public record page the door line carries the
past-performance line's weight": kept on the MiCA and 2017/565 side. §9's second item of
2026-12-07: its MiCA and 2017/565 side is read; it stays open for R2.q8's test and R3.q9's question.

**Waits.** The page: typed purchases (the chart's data line); the page: Keep, trust and Portuguese
(Keep); the landing (the first share).

## C1

**Question.** "The rule that picks the "my exchange is" list's members (§6 Q4). The members follow a
stated rule that does not depend on Proof of Calm's preference" (`docs/LEGAL.md` §9, the third item
open since 2026-12-07; issue #766, carry-over C1).

**Quotes.** R5.q3 and R5.q6 (R5), and:

- **C1.q1** (S35, MiCA Art. 109(1), opening words, point (d) and second subparagraph): "ESMA shall establish a register of: … (d) crypto-asset service providers. ESMA’s register shall be publicly available on its website and shall be updated on a regular basis."
- **C1.q2** (S35, MiCA Art. 109(5), opening words and point (e)): "As regards crypto-asset service providers, the register shall contain the following information: … the list of host Member States in which the crypto-asset service provider intends to provide crypto-asset services;"
- **C1.q3** (S35, MiCA Art. 143(3), first subparagraph): "Crypto-asset service providers that provided their services in accordance with applicable law before 30 December 2024, may continue to do so until 1 July 2026 or until they are granted or refused an authorisation pursuant to Article 63, whichever is sooner."
- **C1.q4** (S35, MiCA Art. 60(1)): "A credit institution may provide crypto-asset services if it notifies the information referred to in paragraph 7 to the competent authority of its home Member State at least 40 working days before providing those services for the first time."
- **C1.q5** (S37, About Interim MiCA Register, second paragraph): "To meet the legal deadline, ESMA has prepared an interim MiCA register which will be updated and (re)published at regular intervals. The interim MiCA register will be available on this MiCA webpage (and on the Databases and Registers webpage ) as a collection of csv files until mid-2026 when it will be formally integrated into ESMA’s IT systems."
- **C1.q6** (S37, Update frequency): "Please note that ESMA will publish the latest version of the register on weekly intervals. As such, information that may be reported to ESMA by competent authorities or listed in a national register will not be immediately displayed."
- **C1.q7** (S39, the row for the field `ac_legal_basis` of the CASPS file): "Specification of the authorisation or notification regime under which the CASP is providing MiCA services (i.e., either Article 63 or Article 60 or both)"
- **C1.q8** (S39, the row for the field `ac_serviceCode_cou` of the CASPS file): "Member States where CASP intends to provide crypto-asset service the record refers to"
- **C1.q9** (S38, the record of Trade Republic Bank GmbH, first fields): "Federal Financial Supervisory Authority (BaFin),DE,Trade Republic Bank GmbH"
- **C1.q10** (S38, the record of Payward Europe Solutions Limited, first fields): "Central Bank of Ireland (CBI),IE,Payward Europe Solutions Limited,254900641D8KNHUZYX24,IE,Kraken Digital Asset Exchange"
- **C1.q11** (S38, the record of Bitpanda GmbH, first fields): "Austrian Financial Market Authority (FMA),AT,Bitpanda GmbH,5493007WZ7IFULIL8G21,AT,Bitpanda,"
- **C1.q12** (S39, the row for the field `ac_authorisationEndDate` of the CASPS file): "Date of the withdrawal of the crypto-asset service provider (where applicable)"

**Reading.**

1. A person provides crypto-asset services in the Union only as an authorised crypto-asset service
   provider or as one of the financial entities of Art. 60 (R5.q6); a credit institution does so on
   a notification (C1.q4).
2. The transitional regime for providers already active ended at the latest on 1 July 2026
   (C1.q3), so on 2026-12-07 a provider serving the Union under MiCA is authorised or notified
   (inference from C1.q3 and R5.q6; a Member State could shorten the period, C1.q3 is quoted for its
   first subparagraph only).
3. ESMA keeps a public register of crypto-asset service providers, updated on a regular basis
   (C1.q1), which names each provider's host Member States (C1.q2). ESMA publishes it as an interim
   set of CSV files, weekly, behind the national registers (C1.q5, C1.q6). The page still calls it
   interim on 2026-12-07, past the "mid-2026" it gives (C1.q5), and the file was last changed on
   2026-12-03 (S38).
4. The file holds Art. 63 authorisations and Art. 60 notifications alike (C1.q7), the Member States
   where each provider intends to provide the service (C1.q8), and a withdrawal date where one
   applies (C1.q12). Trade Republic Bank GmbH (C1.q9), Payward Europe Solutions Limited under the
   name Kraken Digital Asset Exchange (C1.q10) and Bitpanda GmbH (C1.q11) are in it.
5. A rule drawn from the register, such as every record whose host Member States include the
   reader's country on a stated day's file, is set by the authorities' entries and not by Proof of
   Calm's choice (inference from C1.q1, C1.q2 and C1.q8). On 2026-12-07 such a rule gives 205
   records for Portugal (S38, the script's count by substring; one record separates its host codes
   with " I " in place of the pipe, so a strict split on the pipe gives 204), so a short list needs a further rule, which no
   text read gives (inference).
6. A rule tied to the files the page reads (Kraken, Trade Republic) follows Proof of Calm's own
   feature. No text read says whether a list picked that way is a reference "without further
   indications" (R5.q3) or a selection that ESMA would read as one (not established).
7. No text read sets the rule for a list of venues: MiCA gives the register (C1.q1) and ESMA's
   answer gives the condition the list must meet, a reference equally accessible to all with no
   further indications (R5.q3).

**Answer.** Partly established. Established: ESMA's register is public, holds authorised and
notified providers with their host Member States, and holds the venues whose files the page reads
and Bitpanda (C1.q1, C1.q2, C1.q7 to C1.q11). Not established: which rule picks the list's members;
no text read gives one, so it is a product decision bounded by R5.q3.

**Open for LEGAL §9.** Which rule. For a rule from the register: the register is the authorities'
list, public and kept by ESMA (C1.q1), with each provider's host Member States (C1.q2, C1.q8).
For a rule from the files the page reads: the list then names only what the page itself reads
(C1.q9, C1.q10); against it, R5.q3 clears only "solely a reference to a CASP (without further
indications)", and no text read says whether picking by Proof of Calm's own feature adds one.
Cautious default: the list is not built until its rule is recorded; when it is, each member is in
ESMA's register on a stated day's file, with no withdrawal date (C1.q12), and the list carries the
day it was checked.

**Consequence.** `docs/LEGAL.md` §6 Q4, "and the "my exchange is" list, fixed, alphabetical, never
free text, its members chosen by a stated rule that does not depend on Proof of Calm's preference
(which rule is open in §9; the list is not built until its rule is recorded)": kept, its last clause
reworded in this branch (F6) from the earlier "before the read"; the rule stays open in
§9's third item with the register's terms quoted (C1.q1, C1.q2, C1.q7, C1.q8, C1.q12).

**Waits.** The counted doors and the price page (the "my exchange is" list).

## C2

**Question.** "Whether a record line's venue read from a file rests on the 2026-11-13 own-data
decision, or is a §9 item with the cautious default" (issue #766, carry-over C2), on `docs/LEGAL.md`
§6 Q4's "and the venue a record line carries when the person's own file or entry names it, shown
under the app's own-data conditions, unlinked (decided 2026-11-13 ...".

**Quotes.** No new source: R5.q1, R5.q3, R5.q4 and R5.q10 (R5).

**Reading.**

1. Advice on crypto-assets needs a recommendation (R5.q4), and ESMA's first test asks whether there
   is one (R5.q1).
2. A record line that shows the venue the person's own file or entry names reports where that
   person bought; it puts no venue forward to anyone (inference: no text read defines
   "recommendation").
3. With no recommendation, ESMA's further tests, "based on a consideration of the person’s
   circumstances" among them, do not arise (R5.q1, R5.q16, read in their order; inference).
4. The 2026-11-13 decision covered the app's clause "showing back a venue the person logged, which
   is their own data" (`docs/LEGAL.md` §6 Q4). The record line on the page is the same act on
   another surface: R5.q1, R5.q3 and R5.q4 draw no line between an app and a page (inference).
5. The app's conditions, unlinked, with no logo, status word, comparison or reason to use it, leave
   out each sign of promotion ESMA names (R5.q10; inference, as in R5's step 7).

**Answer.** Partly established. The record line's venue can rest on the 2026-11-13 own-data decision,
named by the clause it covered ("showing back a venue the person logged"), with its conditions
written in place; the step that a record line is no recommendation is inference, since no text read
defines "recommendation".

**Open for LEGAL §9.** For resting on the own-data decision: ESMA's first test needs a
recommendation (R5.q1), and the line recommends nothing (inference). Against: R5.q1's "based on a
consideration of the person’s circumstances", since the line is drawn from the person's own file,
and no text read defines "recommendation". Cautious default: the venue shows only in the person's
own record line, as the file or entry names it, unlinked, with no logo, status word, comparison or
reason to use it.

**Consequence.** `docs/LEGAL.md` §6 Q4, "and the venue a record line carries when the person's own
file or entry names it, shown under the app's own-data conditions, unlinked (decided 2026-11-13":
kept, with the conditions stated in place (unlinked, with no logo, status word, comparison or reason
to use it) instead of by reference to the app's clause, and the decision named by the clause it
covered.

**Waits.** The page: files (the file reader).

## Not established

Each point below rests on no quoted passage; `docs/LEGAL.md` §9 holds it with its cautious default.

- R1: whether the free page is supplied in the course of a commercial activity (R1.q3 against
  R1.q4 and R1.q18); whether a fault that loses the record is a defect (R1.q8 against R1.q10); how
  Portugal's transposing act words the directive, since none was found (S2); whether DL 383/89
  reaches data.
- R2: whether "not built yet" may stand only on the page after the click, or must stand on the offer
  (R2.q6, R2.q10, R2.q15 against R2.q9, R2.q23).
- R3: whether a computed holding-status date, with the line that names its rule, is "consulta
  jurídica" (R3.q9); no text of the Bar, a court or the Direção-Geral do Consumidor was found.
- R4: whether and how a consent to a ping that identifies no one must be demonstrable (R4.q20); how
  art. 5.º's reference to the Portuguese data protection law reads today; the internet address at
  the host (cut, below).
- R5: what "further indications" covers (R5.q3); the other-assets door, which names a venue only for
  a person whose file the page read (R5.q1, R5.q3).
- R6: whether a reader takes "the year's figures for my tax return" as a computed tax result
  (R6.q1, R6.q6, R6.q7).
- R7: whether an offer for an app not built yet is an invitation to purchase or advertising at all
  (R2.q13; the Código da Publicidade not read); what VAT the total holds, which waits on
  `docs/LEGAL.md` §7 item 1 and, for buyers in other member states, on the place-of-supply rules
  (not read).
- R8: whether a chart without a past-performance sentence, or Keep without an export line, omits
  material information under R2.q8's test; Portugal's transposition of MiFID II's "investment firm"
  (not read).
- C1: the rule that picks the list's members; no text read gives one (C1.q12, R5.q3).
- C2: what "recommendation" covers; no text read defines it (R5.q1).

## Not covered

Cut from these reads by the session plan's Product lens, each by the rule that holds it:

- The line on Germany's Steuerberatungsgesetz § 2(2): ADR-0061 decision 4.
- The paid terms (Directive 2011/83/EU art. 6, Directive (EU) 2019/770 art. 19), the alternative
  dispute resolution notice and the complaints book: `docs/LEGAL.md` §7 item 9, before M5 charges.
- The name's read and the CALM mark: `docs/ROADMAP.md` M4, its first session.
- A tax figure for any country: ADR-0061 decision 1.
- The ping's GDPR side other than consent, the internet address at the host: the measurement record
  (`docs/ROADMAP.md` M3, "The measurement record").
- Vercel Hobby's terms on commercial use: ADR-0061's Disagreement.
- A separate unfair-practices read of the six door pages: they show no price, so R2's reading of the
  price offer decides them a fortiori (R2.q3, R2.q14).
