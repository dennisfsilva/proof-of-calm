import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Learn module `simulator` describes the screen it links to (docs/CONTENT-STYLE.md §5): the run's amount and result
// are in the plan's pay currency, EUR without a plan, converted at the ECB's rate (the screen's `simulator.fxLine`),
// and some coins' closes are Kraken's US dollar closes converted at the ECB's rate (`closes.usdLine`,
// packages/data/DATA-LICENSE.md). Each language names all three and no longer says the amount or the result is in euros.

const FILES = [
  {
    language: 'en',
    path: '../learn/simulator.mdx',
    names: ["plan's currency", 'US dollar close', "ECB's rate"],
    never: ['monthly amount in euros', 'in the dataset, in euros'],
  },
  {
    language: 'de',
    path: '../i18n/de/learn/simulator.mdx',
    names: ['Zahlungswährung Ihres Plans', 'in US-Dollar', 'Referenzkurs der EZB'],
    never: ['Monatsbetrag in Euro', 'im Datensatz, in Euro'],
  },
  {
    language: 'pt-PT',
    path: '../i18n/pt-PT/learn/simulator.mdx',
    names: ['moeda de pagamento do seu plano', 'em dólares dos EUA', 'referência do BCE'],
    never: ['montante mensal em euros', 'conjunto de dados, em euros'],
  },
] as const;

/** The module's body with each line break read as a space, as the page joins a wrapped paragraph. */
const bodyOf = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')
    .split(/^---$/mu)
    .slice(2)
    .join('---')
    .replaceAll(/\s+/gu, ' ');

describe('the simulator module against its screen', () => {
  it.each(FILES)(
    'names the plan’s currency, the US dollar closes and the ECB’s rate in $language',
    ({ path, names }) => {
      const body = bodyOf(path);
      for (const name of names) expect(body).toContain(name);
    },
  );

  it.each(FILES)('no longer says the amount or the result is in euros in $language', ({ path, never }) => {
    const body = bodyOf(path);
    for (const phrase of never) expect(body).not.toContain(phrase);
  });
});
