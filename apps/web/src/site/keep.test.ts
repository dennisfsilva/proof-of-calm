import { loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { afterEach, describe, expect, it } from 'vitest';
import { PAGES, type PageLanguage, type PageName, type PageRow, pageLink } from '../../lib/site/pages';
import { calendarFiles, loadSiteData, renderSitePage } from './render';

// The page "What to keep" (docs/UX.md §12) in both languages. Its words are held whole: each is a tax fact or a promise
// the page makes, so a change of one word is a change of this file as well.

const LANGUAGES = ['en', 'pt-PT'] as const satisfies readonly PageLanguage[];
const FILE = { en: 'en/what-to-keep', 'pt-PT': 'pt/o-que-guardar-para-o-irs' } as const;
const data = await loadSiteData('2026-12-31' as CalendarDate);
const document = (language: PageLanguage) =>
  renderSitePage(FILE[language], { planner: [], site: [] }, data).replaceAll('&#x27;', "'");
const main = (language: PageLanguage) => /<main.*?<\/main>/s.exec(document(language))?.[0] ?? '';
const NBSP = String.fromCharCode(0xa0);
const text = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, '')
    .replaceAll(NBSP, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Each group's heading, then its rows: what to keep, and why. */
const GROUPS = {
  en: [
    [
      'From each exchange',
      [
        'The whole history, from the first day',
        'A sale takes the oldest purchases first, so the early years count too.',
      ],
      ['As a CSV file, if there is one', 'A program can read it. A PDF or a screenshot has to be copied by hand.'],
      ['Also from exchanges you no longer use', 'And before you close an account: afterwards there may be no way in.'],
      ['The name and country of the company behind it', 'The tax return asks for that country.'],
    ],
    [
      'For each purchase',
      ['The day', 'The 365 days are counted from it.'],
      ['What you paid, in euros', 'A gain or a loss is measured against it.'],
      ['The fee', 'It can be deducted if it was necessary and was really paid.'],
      ['The units', 'A sale may take only part of a purchase.'],
      ['The exchange or the wallet', 'Each exchange counts on its own: the oldest there go first.'],
    ],
    [
      'For each sale',
      [
        'The day, the euros you received, the fee, the units, and the place',
        'Also after 365 days: a sale that is not taxed is still declared, in Anexo G1.',
      ],
      [
        'Whatever you paid for with crypto',
        'Paying with crypto counts as a sale. Keep the day and the value in euros.',
      ],
    ],
    [
      'For each transfer to a wallet or another exchange',
      [
        'The day, the units, and from where to where',
        'The coins are still yours. Without a note, the transfer can look like a sale.',
      ],
      ['The network fee', 'It is often paid in coins, so fewer arrive than left.'],
    ],
    [
      'For each swap of one coin for another',
      [
        'What went out and what came in, with the units',
        'As a rule no income tax is due that day: the coin received takes over the cost of the one given.',
      ],
      [
        'The day and the value in euros',
        'Articles 10 and 43 of the Portuguese IRS Code do not say whether the days before the swap still count.',
      ],
    ],
    [
      'For coins you did not buy',
      [
        'The day, the units, the value in euros, and where they came from',
        'Staking, rewards, and gifts have rules of their own.',
      ],
    ],
  ],
  'pt-PT': [
    [
      'De cada corretora',
      [
        'O histórico completo, desde o primeiro dia',
        'Numa venda saem primeiro as compras mais antigas: os primeiros anos também contam.',
      ],
      [
        'Em ficheiro CSV, se houver',
        'Um programa consegue lê-lo. Um PDF ou uma captura de ecrã têm de ser copiados à mão.',
      ],
      ['Também das corretoras que já não usas', 'E antes de fechares uma conta: depois pode não haver como entrar.'],
      ['O nome e o país da empresa', 'A declaração pede esse país.'],
    ],
    [
      'De cada compra',
      ['O dia', 'É a partir dele que se contam os 365 dias.'],
      ['O que pagaste, em euros', 'É com esse valor que se calcula o ganho ou a perda.'],
      ['A comissão', 'Pode abater-se, se foi necessária e se foi mesmo paga.'],
      ['As unidades', 'Uma venda pode levar só uma parte da compra.'],
      ['A corretora ou a carteira', 'Cada corretora conta à parte: saem primeiro as mais antigas que lá estão.'],
    ],
    [
      'De cada venda',
      [
        'O dia, os euros que recebeste, a comissão, as unidades e o sítio',
        'Também depois dos 365 dias: uma venda que não paga IRS declara-se na mesma, no Anexo G1.',
      ],
      ['O que pagaste com cripto', 'Pagar com cripto conta como uma venda. Guarda o dia e o valor em euros.'],
    ],
    [
      'De cada transferência para uma carteira ou outra corretora',
      [
        'O dia, as unidades, de onde e para onde',
        'As moedas continuam a ser tuas. Sem uma nota, a transferência pode parecer uma venda.',
      ],
      ['A taxa de rede', 'Muitas vezes paga-se em moedas: chegam menos do que saíram.'],
    ],
    [
      'De cada troca de uma moeda por outra',
      [
        'O que saiu e o que entrou, com as unidades',
        'Em regra não se paga IRS nesse dia: a moeda recebida fica com o custo da que foi entregue.',
      ],
      [
        'O dia e o valor em euros',
        'Os artigos 10.º e 43.º do Código do IRS não dizem se os dias anteriores à troca continuam a contar.',
      ],
    ],
    [
      'De moedas que não compraste',
      ['O dia, as unidades, o valor em euros e a origem', 'Staking, recompensas e ofertas têm regras próprias.'],
    ],
  ],
} as const;

const WORDS = {
  en: {
    title: 'What to keep for crypto tax',
    description:
      'What to ask each crypto exchange for, and what to write down for every purchase, sale, and transfer, before you file your tax return in Portugal.',
    lead: 'First, one file with the full history from each exchange. It may already hold much of the rest: the list is there to see what is missing. It is a chore once. After that you only add the latest year.',
    checked: 'The Portuguese tax rules behind this list were checked on 5 November 2026.',
    ticks: 'The ticks go when you close the page. To keep the list, print it: two sheets.',
    print: 'Print the list',
    steps: [
      'Where to find it',
      'Kraken',
      'On the website: Documents, then a new export of the Ledger, as CSV. It can take from a few minutes to a week.',
      'Trade Republic',
      'In the app: Statements, Transaction export.',
      'In both, set the start date to the day you opened the account, or earlier.',
      'At another exchange, look for “history”, “statements” or “export”.',
    ],
    app: 'The app opens on 1 April 2027. It will read the files from Kraken and Trade Republic. For what you bought elsewhere, the day and what you paid are enough to begin.',
    calendar: 'Add 1 April to a calendar',
    file: 'A small file. Open it to add the day to your calendar. No email.',
    guide: 'What is taxed and what is declared is in the guide to tax in Portugal.',
  },
  'pt-PT': {
    title: 'O que guardar da cripto para o IRS',
    description:
      'O que pedir a cada corretora de cripto e o que anotar de cada compra, de cada venda e de cada transferência, antes de entregar a declaração de IRS.',
    lead: 'Primeiro, um ficheiro com o histórico completo de cada corretora. Pode já trazer boa parte do resto: a lista serve para ver o que falta. Dá trabalho uma vez. Depois é só juntar mais um ano.',
    checked: 'As regras do IRS em que esta lista se baseia foram verificadas a 5 de novembro de 2026.',
    ticks: 'As marcas desaparecem quando fechas a página. Para ficares com a lista, imprime-a: são duas folhas.',
    print: 'Imprimir a lista',
    steps: [
      'Onde o encontrar',
      'Kraken',
      'No site: Documentos, depois uma nova exportação do Livro-razão (em inglês, Ledger), em CSV. Pode demorar de uns minutos a uma semana.',
      'Trade Republic',
      'Na aplicação: Extratos, Exportação de transações (em inglês, Statements e Transaction export).',
      'Nas duas, muda a data de início para o dia em que abriste a conta, ou antes.',
      'Noutra corretora, procura por «histórico», «extrato» ou «exportar».',
    ],
    app: 'A aplicação abre a 1 de abril de 2027. Vai ler os ficheiros da Kraken e da Trade Republic. Do que compraste noutros sítios, para começar, bastam o dia e o que pagaste.',
    calendar: 'Pôr o 1 de abril no calendário',
    file: 'Um ficheiro pequeno. Abre-o para pôr o dia no calendário. Sem email.',
    guide: 'O que paga IRS e o que se declara está no guia do IRS.',
  },
} as const;

const WAS = new Map(PAGES.map((page) => [page.name, page.built]));
const build = (name: PageName, built: readonly PageLanguage[]) => {
  for (const page of PAGES) if (page.name === name) (page as { built: PageRow['built'] }).built = built;
};
afterEach(() => {
  for (const [name, built] of WAS) build(name, built);
});

describe('the calendar files', () => {
  const EVENT = {
    en: [
      'Proof of Calm opens',
      'You saved this day from the website of Proof of Calm, a private record of the crypto you buy. The app opens today. The record is free and needs no account.',
      'https://proofofcalm.com/',
    ],
    'pt-PT': [
      'Abertura do Proof of Calm',
      'Guardaste este dia a partir do site do Proof of Calm, um registo privado da cripto que compras. A aplicação abre hoje. O registo é grátis e não precisa de conta.',
      'https://proofofcalm.com/pt/record',
    ],
  } as const;

  it.each([0, 1])('says the approved words in the file of language %i, then the address', (index) => {
    const lines = (calendarFiles()[index]?.text ?? '').replaceAll('\r\n ', '').replaceAll('\\,', ',').split('\r\n');
    const [title, words, address] = EVENT[LANGUAGES[index] ?? 'en'];
    expect(lines).toContain(`SUMMARY:${title}`);
    expect(lines).toContain(`DESCRIPTION:${words}\\n${address}`);
  });
});

const LABEL = /<label.*?<\/label>/gs;
/** The words of the part of a row that one of its checkbox's two aria attributes names. */
const part = (label: string, attribute: 'labelledby' | 'describedby') => {
  const id = new RegExp(`aria-${attribute}="([^"]+)"`).exec(label)?.[1];
  return text(new RegExp(`id="${id}"[^>]*>(.*?)</span>`, 's').exec(label)?.[1] ?? '');
};

describe.each(LANGUAGES)('What to keep in %s', (language) => {
  const page = main(language);
  const words = WORDS[language];

  it('has its six groups, each a region under its heading with a list of rows to tick', () => {
    // The question under the Portuguese page is a region too, and no group (question.test.ts).
    const [list = ''] = page.split('<section aria-labelledby="shares"');
    const sections = [...list.matchAll(/<section aria-labelledby="([^"]+)"[^>]*><h2 id="([^"]+)".*?<\/section>/gs)];
    const found = sections.map(([section, region, heading]) => {
      expect(region).toBe(heading);
      expect(section.match(/<ul role="list"/g)).toHaveLength(1);
      const labels = section.match(LABEL) ?? [];
      expect(section.match(/<li/g)).toHaveLength(labels.length);
      const rows = labels.map((label) => [part(label, 'labelledby'), part(label, 'describedby')]);
      return [text(/<h2.*?<\/h2>/s.exec(section)?.[0] ?? ''), ...rows];
    });
    expect(found).toEqual(GROUPS[language]);
    expect(page.match(/type="checkbox"/g)).toHaveLength(16);
    expect(page.match(/autoComplete="off"/gi)).toHaveLength(16);
  });

  it('says its title, its lead, the day the rules were checked and what becomes of the ticks, in that order', () => {
    const said = text(page);
    const { title, lead, checked, ticks, print, app, calendar, file } = words;
    const order = [title, lead, checked, ticks, print, GROUPS[language][0][0], app, calendar, file];
    const places = order.map((sentence) => said.indexOf(sentence));
    expect(places).not.toContain(-1);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    expect(document(language)).toContain(`<title>${words.title} · Proof of Calm</title>`);
    expect(document(language)).toContain(`<meta name="description" content="${words.description}">`);
  });

  it('prints the day of the Portuguese profile’s last review', async () => {
    expect((await loadProfile('PT'))?.status.lastReviewed).toBe('2026-11-05');
    const later = { ...data, reviewed: '2027-01-08' as CalendarDate };
    const html = text(renderSitePage(FILE[language], { planner: [], site: [] }, later));
    expect(html).toContain(language === 'en' ? '8 January 2027' : '8 de janeiro de 2027');
    expect(html).not.toContain(words.checked);
  });

  it('gives the steps to the file under the first row, outside what a press ticks', () => {
    const first = /<li.*?<\/li>/s.exec(page)?.[0] ?? '';
    const steps = first.replace(LABEL, '');
    const parts = [...steps.matchAll(/<(h3|dt|dd|p)\b[^>]*>(.*?)<\/\1>/gs)].map(([, , inner = '']) => text(inner));
    expect(parts).toEqual(words.steps);
    expect(page.match(/<h3/g)).toHaveLength(1);
    // The English names inside a Portuguese sentence are read out in English.
    const english = [...steps.matchAll(/<span lang="en">(.*?)<\/span>/g)].map(([, name]) => name);
    expect(english).toEqual(language === 'en' ? [] : ['Ledger', 'Statements', 'Transaction export']);
  });

  it('leads to the guide only once the guide is built', () => {
    build('guide', []);
    expect(text(main(language))).not.toContain(words.guide);
    build('guide', ['en', 'pt-PT']);
    const whole = main(language);
    const guide = { en: '/en/crypto-tax-portugal', 'pt-PT': '/pt/irs-cripto' }[language];
    expect(text(whole)).toContain(words.guide);
    expect(whole).toContain(`<a href="${guide}"`);
  });

  it('has one button, which prints, and which stands unseen and out of reach until the island is there', () => {
    const [button = '', ...others] = page.match(/<button.*?<\/button>/gs) ?? [];
    expect(others).toEqual([]);
    expect(text(button)).toBe(words.print);
    expect(button).toContain('type="button"');
    expect(button).toContain('data-print="true"');
    expect(button).toMatch(/class="[^"]*(?<![:\w-])invisible\b[^"]*data-ready:visible/);
  });

  it('leads to the file of the day the app opens, in its own language and by a plain link', () => {
    const file = { en: '/1-april-2027.ics', 'pt-PT': '/1-de-abril-de-2027.ics' }[language];
    const links = (page.match(/<a\b[^>]*>/g) ?? []).filter((link) => link.includes(`href="${file}"`));
    expect(links).toHaveLength(1);
    expect(links[0]).not.toMatch(/ (download|target|rel)\b/);
  });

  it('keeps a verb and its pronoun on one line in the words on printing and on the calendar', () => {
    const kept = [...page.matchAll(/<span class="whitespace-nowrap">(.*?)<\/span>/g)].map(([, word]) => word);
    expect(kept).toEqual({ en: ['print it', 'Open it'], 'pt-PT': ['imprime-a', 'Abre-o'] }[language]);
  });

  it('boots the print island once the build gives it, and no script without it', () => {
    expect(document(language)).not.toContain('<script');
    const entry = '/assets/islands/print-ABCDEFGH.js';
    const entries = { 'holding-date': '', record: '', keep: '', print: entry };
    const html = renderSitePage(
      FILE[language],
      { planner: [], site: [] },
      { ...data, islands: { boot: 'BOOT', entries } },
    );
    expect(html.match(/<script.*?<\/script>/gs)).toEqual([`<script data-entry="${entry}">BOOT</script>`]);
  });

  it('asks for nothing: no form, script in the page itself or link to another site, and no style the CSP would refuse', () => {
    expect(page).not.toMatch(/<(form|script)\b/);
    // The calendar file, the guide once it is built, and under the Portuguese page the two answers to the question
    // (question.test.ts).
    const guide = pageLink('guide', language) ?? [];
    const links = [...page.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(([, href]) => href);
    expect(links).toEqual(
      {
        en: ['/1-april-2027.ics', guide].flat(),
        'pt-PT': ['/1-de-abril-de-2027.ics', guide, '/pt/acoes-e-etfs/sim', '/pt/acoes-e-etfs/nao'].flat(),
      }[language],
    );
    expect(document(language)).not.toMatch(/ style="/);
  });
});
