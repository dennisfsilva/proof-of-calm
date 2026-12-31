// An invented guide in both languages for the tests of the form, its reader and its gate: a made-up town that lends
// umbrellas, with every construct the form has. The town, its rules, its addresses and its passage numbers mean
// nothing. `~` stands for U+00A0, which nobody sees in an editor.
export const EN = 'packages/content/guides/portugal.en.md';
export const PT = 'packages/content/guides/portugal.pt-PT.md';

const joined = (source: string) => source.replaceAll('~', String.fromCodePoint(0xa0));

export const english = joined(`---
country: PT
lastReviewed: 2026-03-02
nextReviewDue: 2026-09-01
reviewedBy: owner
---

# Borrowing an umbrella in Exemplo

An umbrella kept for 365~days is yours, by [the umbrella rules, article~3](https://diariodarepublica.pt/umbrellas/3).
<!-- T1.q1, G1.q9 -->
<!-- look again: in spring, the rules for parasols (P5.q3) -->

We read every line on {date:lastReviewed}.
<!-- our own words on umbrellas -->

[The list of slips](/en/slips) says which papers a borrower keeps.
<!-- G1.q32, and our own words on umbrellas -->

This page describes a made-up town.
<!-- our own words -->

## How the days are counted <!-- #g-days -->

The rule is one sentence.
<!-- T1.q1 -->

> «Quem guarda o chapéu 365~dias […] fica com ele.»
<!-- T1.q1; the words of the rule, in Portuguese -->

### The handle <!-- #g-only, index -->

**Open** in the rules we read: whether the handle counts. See [the days](#g-days).
<!-- K.q1, VE -->

### The cover <!-- #g-cover -->

A cover that comes back later costs 2.5% of its price.
<!-- V1, T1.q1 -->

## An example <!-- #g-example -->

| Umbrella | Lent | Brought back |
| --- | --- | --- |
| Red | in May | in June, by [article~3](https://diariodarepublica.pt/umbrellas/3) |
| Blue |  | never |
<!-- our own example -->

## Sources <!-- #g-sources -->

All read on {date:lastReviewed}.

[The umbrella rules, article~3](https://diariodarepublica.pt/umbrellas/3)

---

Bring it back dry.
<!-- our own words on umbrellas -->
`);

export const portuguese = joined(`---
country: PT
lastReviewed: 2026-03-02
nextReviewDue: 2026-09-01
reviewedBy: owner
---

# Pedir um chapéu emprestado em Exemplo

Um chapéu guardado 365~dias é teu, segundo [as regras dos chapéus, artigo~3](https://diariodarepublica.pt/umbrellas/3).
<!-- T1.q1, G1.q9 -->
<!-- look again: in spring, the rules for parasols (P5.q3) -->

Lemos cada linha a {date:lastReviewed}.
<!-- our own words on umbrellas -->

[A lista dos talões](/pt/taloes) diz que papéis se guardam.
<!-- G1.q32, and our own words on umbrellas -->

Esta página descreve uma vila inventada.
<!-- our own words -->

## Como se contam os dias <!-- #g-days -->

A regra é uma frase.
<!-- T1.q1 -->

> «Quem guarda o chapéu 365~dias […] fica com ele.»
<!-- T1.q1; the words of the rule, in Portuguese -->

### O cabo <!-- #g-only, index -->

**Em aberto** nas regras que lemos: se o cabo conta. Vê [os dias](#g-days).
<!-- K.q1, VE -->

### A capa <!-- #g-cover -->

Uma capa que volta mais tarde custa 2,5% do preço.
<!-- V1, T1.q1 -->

## Um exemplo <!-- #g-example -->

| Chapéu | Emprestado | Devolvido |
| --- | --- | --- |
| Vermelho | em maio | em junho, segundo [o artigo~3](https://diariodarepublica.pt/umbrellas/3) |
| Azul |  | nunca |
<!-- our own example -->

## Fontes <!-- #g-sources -->

Todas lidas a {date:lastReviewed}.

[As regras dos chapéus, artigo~3](https://diariodarepublica.pt/umbrellas/3)

---

Devolve-o seco.
<!-- our own words on umbrellas -->
`);

/** `source` with one change; a change that finds nothing would leave a test proving nothing. */
export function changed(source: string, from: string, to: string): string {
  if (!source.includes(from)) throw new Error(`"${from}" is not in the invented guide`);
  return source.replace(from, () => to);
}
