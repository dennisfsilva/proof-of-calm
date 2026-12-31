# Portugal's 365-day rule, read again on 2026-12-31

Research for product design under ADR-0062: not advice, and no lawyer or tax adviser was hired, asked or read it.
Nothing here is a rule. The rule stands in `docs/LEGAL.md` §4 in the words the owner approved; this file says what a
third reading of its sources found before the guide "Is crypto taxed in Portugal?" is built on it. It is dated and never
edited; a later read is a new file.

**Dates.** T1.q1 to T1.q16 (`docs/research/legal-rework-2026-12.md`) were read by one agent on 2026-12-24 and by another
on 2026-12-24 or 2026-12-27; T1.q15 and the part of T1.q14 on who receives the reports had one reader until this day. On
2026-12-31, between 07:30 and 07:48 GMT, an agent with no part in the first two readings fetched every source again. A
script compared each quote with the text, the same characters in the same order. R1 to R4 below were read that day by two
agents, each of whom fetched the source. The last column gives what the second one found.

## Result

- **T1.q1 to T1.q16:** 16 found and read the same way, none otherwise, none missing.
- **The approved words** in `docs/LEGAL.md` §4 stand on 2026-12-31 in every sentence but one, on Anexo G1 (below).
- **Nothing newer touches the rule.** The tax authority's pages of articles 10 and 43 of the IRS Code name
  Decreto-Lei n.º 97/2026, of 20 May, as their last change. Its
  [list of new laws](https://info.portaldasfinancas.gov.pt/pt/atualidades/legislativa/Paginas/default.aspx) has 75
  entries after it, up to 30 December 2026, and by their titles none changes these articles.
- **The budget law for 2027 was not published** at 08:15 GMT on 2026-12-31: Diário da República n.º 251, of 30 December,
  and its three supplements do not have it, and n.º 252 was not out. The text as voted (T1.q13) leaves article 10, n.os 19
  to 26, as they are and does not touch articles 43, 57, 58, 58-A, 60 and 72. Look again when it is out.

## The one sentence that says too much

"Its instructions say “more than 365 days”; the Code says “365 or more”." Anexo G1 names the 365 days four times. Three
say "superior ou igual a 365 dias": the heading of its table 7, the opening of its instructions, and the heading of
table 7 in them. Only the line below that last heading says "por um período superior a 365 dias"
([Anexo G1, pp. 2, 3 and 6](https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/modelos_formularios/irs/Documents/Mod_3_anexo_G1.pdf);
T1.q10, and G1.q9 and G9.q11 in `docs/research/legal-guide-pt-irs-2026-12.md`).

Words that hold, for the owner with the guide: "One line of its instructions says “more than 365 days”; its table and the
Code say “365 or more”." «Uma linha das instruções do anexo diz «superior a 365 dias»; o quadro e o Código dizem 365 dias
ou mais.» Until the owner has seen them, the approved sentence stays where it stands: `docs/LEGAL.md` §4,
`docs/design-reference/kit/words.js` and a story in `packages/ui/src/components/fold.stories.tsx`.

## Passages this reading adds

| id | what it says | quote | source | second read |
|---|---|---|---|---|
| R1 | An automatic return that somebody left alone counts as handed in, unless they were exempt from filing | "A declaração de rendimentos provisória de sujeito passivo não dispensado da entrega de declaração nos termos do artigo anterior, converte-se em declaração entregue pelo sujeito passivo nos termos legais quando, no fim do prazo a que se refere o n.º 1 do artigo 60.º, não se tenha verificado a confirmação nem a entrega de qualquer declaração de rendimentos" | [IRS Code, article 58.º-A, n.º 3](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs58A.aspx) | same way; Lei n.º 42/2016, which added the article, has the same words, so it serves for earlier years too |
| R2 | For the years from 2024 on, the automatic return does not exist for whoever holds certain assets in a place on the low-tax list | "O disposto no presente artigo não abrange os sujeitos passivos que detenham ativos a que se refere o n.º 7 do artigo 57.º" | the same article, n.º 12, with [Decreto-Lei n.º 13/2025, article 3.º](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Decreto_Lei_13_2025.pdf) | same way; whether coins at an exchange in such a place are among these assets is **not said**: the nearest of the nine kinds in article 57.º, n.º 7, is c), "Valores detidos em contas de depósito ou de títulos em entidades com sede ou domicílio nessas jurisdições ou em sucursais aí situadas" |
| R3 | In case of doubt, and unless a special rule says otherwise, a term set by law is counted without the day of the event it starts from | "Na contagem de qualquer prazo não se inclui o dia, nem a hora, se o prazo for de horas, em que ocorrer o evento a partir do qual o prazo começa a correr" | [Civil Code, article 279.º b), with article 296.º](https://www.pgdlisboa.pt/leis/lei_print_articulado.php?tabela=leis&artigo_id=&nid=775&nversao=&tabela=leis) | otherwise at first: the two conditions were missing, and stand here now. That a holding time is such a term is a **reading**; neither article speaks of one |
| R4 | The rule holds from 1 January 2023, and the time held before that day counts | "o período de detenção dos criptoativos adquiridos antes da data da entrada em vigor da presente lei é considerado para efeitos de contagem do período de detenção referido naquele artigo" | [Lei n.º 24-D/2022, articles 220.º and 284.º](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Lei_24_D_2022.pdf) | same way; article 220.º points to "n.º 18 do artigo 10.º", where that law has the 365 days in n.º 19, and the authority's leaflet of December 2025 (p. 8) reads it with n.º 19 |

## Three things to know beside the rule

- **How the days are counted.** R3 speaks for the product's own way: the day after the purchase is day 1. If a holding
  time is such a term, letter e) of the same article comes with it: "O prazo que termine em domingo ou dia feriado
  transfere-se para o primeiro dia útil". The point stays open, and the count is called ours and not the law's.
- **Whether the 365th day must be over before the sale** is said nowhere. In the case that ruling 28969 accepts, the swap
  comes on "DD/MM/AAAA + 365" and the sale one day later (point 4). The same ruling writes "há mais de 365 dias" in its
  point 13 and "igual ou superior a 365 dias" in its answer, point 14 (T1.q16).
- **Article 10, n.º 24, still points at "n.os 19 e 20"**, the numbers from before 2026, so by its letter it now names other
  paragraphs. That it means today's n.os 22 and 23 (T1.q3) is our **reading**, the careful one.
