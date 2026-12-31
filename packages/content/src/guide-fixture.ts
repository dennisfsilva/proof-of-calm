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

/** One line, or the few it needs, for each construct of GitHub's Markdown that a guide's form refuses. */
export const CONSTRUCTS: readonly (readonly [name: string, markdown: string])[] = [
  ['a heading of signs', '# More'],
  ['a heading with closing signs', '## More ## <!-- #g-more -->'],
  ['a heading of six', '###### More'],
  ['a heading underlined with =', 'More\n==='],
  ['a heading underlined with -', 'More\n---'],
  ['a rule of four -', '----'],
  ['a rule of - and spaces', '- - -'],
  ['a rule of *', '***'],
  ['a rule of _', '___'],
  ['a list with -', '- More'],
  ['a list with +', '+ More'],
  ['a list with *', '* More'],
  ['a list with 1.', '1. More'],
  ['a list with 1)', '1) More'],
  ['an empty item', '-'],
  ['an empty numbered item', '1.'],
  ['a task box', '- [x] More'],
  ['indented code', '    More'],
  ['code after a tab', '\tMore'],
  ['fenced code', '```\nMore\n```'],
  ['fenced code with ~', '~~~\nMore\n~~~'],
  ['a quotation', '> More'],
  ['a quotation in a quotation', '> > «More»'],
  ['an alert', '> [!NOTE]\n> More'],
  ['an HTML block', '<div>More</div>'],
  ['HTML in a line', 'More <b>words</b>'],
  ['a comment in a line', 'More <!-- words --> here'],
  ['an instruction', '<?more words?>'],
  ['a declaration', '<!MORE words>'],
  ['a named entity', 'More &amp; more'],
  ['a numbered entity', 'More &#35; more'],
  ['a hexadecimal entity', 'More &#x23; more'],
  ['a backslash before a sign', 'More\\! words'],
  ['a backslash at the end', 'More\\\nwords'],
  ['two spaces at the end', 'More  \nwords'],
  ['spaces at the end', 'More  '],
  ['emphasis with *', 'More *words*'],
  ['emphasis with _', 'More _words_'],
  ['strong with **', 'More **words**'],
  ['strong with __', 'More __words__'],
  ['strikethrough with ~~', 'More ~~words~~'],
  ['strikethrough with ~', 'More ~words~'],
  ['code', 'More `words`'],
  ['an image', 'More ![words](/en)'],
  ['an image by a name', 'More ![words][en]\n\n[en]: /en'],
  ['a link with a title', '[More](/en "words")'],
  ['a link in < >', '[More](</en>)'],
  ['a link to nothing', '[More]()'],
  ['a link by a name', '[More][en]\n\n[en]: /en'],
  ['a link by its own name', '[More][]\n\n[More]: /en'],
  ['a short link', '[More]\n\n[More]: /en'],
  ['a definition', '[more]: /en'],
  ['a link in a link', '[More [words](/en)](/pt)'],
  ['an address in < >', '<https://example.org>'],
  ['a bare https address', 'More https://example.org'],
  ['a bare http address', 'More http://example.org'],
  ['a bare www address', 'More www.example.org'],
  ['a mail address', 'More town@example.org'],
  ['a mail address in < >', '<town@example.org>'],
  ['a mail address with its scheme', 'More mailto:town@example.org'],
  ['a chat address', 'More xmpp:town@example.org'],
  ['a mention', 'More @octocat'],
  ['an issue', 'More #1'],
  ['a footnote', 'More[^1]\n\n[^1]: words'],
  ['an emoji by name', 'More :umbrella:'],
  ['an emoji by number', 'More :100:'],
  ['a formula', 'More $x$'],
  ['a formula block', '$$x$$'],
  ['a formula in code', 'More $`x`$'],
  ['a table by its bars', 'More | words\n--- | ---\none | two'],
  ['a line break inside a paragraph', 'More\nwords'],
];
