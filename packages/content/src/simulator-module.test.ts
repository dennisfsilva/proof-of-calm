import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Learn module `simulator` describes the screen it links to (docs/CONTENT-STYLE.md §5): the run's amount and result
// are in the plan's pay currency, EUR without a plan, converted at the ECB's rate (the screen's `simulator.fxLine`),
// and some coins' closes are Kraken's US dollar closes converted at the ECB's rate (`closes.usdLine`,
// packages/data/DATA-LICENSE.md). Each language names all three, each rate with its day as the screen's lines do
// (docs/CONTENT-STYLE.md §1 rule 1, the closes.usdLine rows of §9 and §10), and at both rates the carry the screen's
// `simulator.fxLine` states: a weekend or holiday uses the last rate before it. It no longer says the amount or the
// result is in euros, nor keeps a wording brand replaced (the bare "None", the German third source after "aus").

const FILES = [
  {
    language: 'en',
    path: '../learn/simulator.mdx',
    names: [
      "plan's currency",
      'US dollar close',
      "converted at the ECB's reference rate of that day; a weekend or holiday uses the last rate before it.",
      "converted at the ECB's reference rate of each day; a weekend or holiday uses the last rate before it.",
    ],
    never: ['monthly amount in euros', 'in the dataset, in euros', 'None is the price'],
  },
  {
    language: 'de',
    path: '../i18n/de/learn/simulator.mdx',
    names: [
      'Zahlungswährung Ihres Plans',
      'in US-Dollar mit dem Referenzkurs der EZB von diesem Tag umgerechnet; an einem Wochenende oder Feiertag gilt der letzte Referenzkurs davor.',
      'mit dem Referenzkurs der EZB vom jeweiligen Tag umgerechnet; an Wochenenden und Feiertagen gilt der letzte Referenzkurs davor.',
    ],
    never: ['Monatsbetrag in Euro', 'im Datensatz, in Euro', 'und denen von Bitstamp'],
  },
  {
    language: 'pt-PT',
    path: '../i18n/pt-PT/learn/simulator.mdx',
    names: [
      'moeda de pagamento do seu plano',
      'em dólares dos EUA',
      'convertido em euros à taxa de câmbio de referência do BCE desse dia; num fim de semana ou feriado, aplica-se a última taxa de câmbio publicada antes dele.',
      'convertido à taxa de câmbio de referência do BCE de cada dia; num fim de semana ou feriado, aplica-se a última taxa de câmbio publicada antes dele.',
    ],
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
    'names the plan’s currency, the US dollar closes and the ECB’s rate of each day with its weekend carry in $language',
    ({ path, names }) => {
      const body = bodyOf(path);
      for (const name of names) expect(body).toContain(name);
    },
  );

  it.each(FILES)('drops the euro amount and the replaced wordings in $language', ({ path, never }) => {
    const body = bodyOf(path);
    for (const phrase of never) expect(body).not.toContain(phrase);
  });
});
