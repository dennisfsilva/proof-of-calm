import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { PAGES, type PageLanguage, type PageName } from '../../lib/site/pages';
import { SiteLanguageContext } from '../../lib/site-messages';
import { AboutPage } from './about';
import { ownerValues } from './legal';
import { TermsPage } from './terms';

// About before the app opens (docs/UX.md §3): who makes it, what it is not, and what leaves the device, whole.

const LANGUAGES = ['en', 'pt-PT'] as const;

const WAS = new Map(PAGES.map((page) => [page.name, page.built]));
const build = (name: PageName, built: readonly PageLanguage[]) => {
  for (const page of PAGES) if (page.name === name) (page as { built: readonly PageLanguage[] }).built = built;
};
afterEach(() => {
  for (const [name, built] of WAS) build(name, built);
});

const page = (language: PageLanguage, owner?: ReturnType<typeof ownerValues>) =>
  renderToStaticMarkup(
    createElement(SiteLanguageContext, { value: language }, createElement(AboutPage, owner && { owner })),
  );
/** The page between its header and its foot. */
const main = (html: string) => /<main.*<\/main>/s.exec(html)?.[0] ?? '';
const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('\u{a0}', ' ');
/** Each section under its heading: what each of its paragraphs says. */
const sections = (html: string) =>
  [...main(html).matchAll(/<section[^>]*>(.*?)<\/section>/gs)].map(([, inner = '']) => [
    words(/<h2.*?<\/h2>/s.exec(inner)?.[0] ?? ''),
    [...inner.matchAll(/<p\b[^>]*>(.*?)<\/p>/gs)].map(([, said = '']) => words(said)),
  ]);
const said = (html: string) => sections(html).flat(2).join(' ');

/** The second paragraph of "What leaves this device" while the question stands on one page, and on two. */
const ANSWERS = {
  en: [
    'The answers to one question about shares and ETFs, at the end of a page in Portuguese, are counted in the same way.',
    'The answers to one question about shares and ETFs, at the end of two pages in Portuguese, are counted in the same way.',
  ],
  'pt-PT': [
    'As respostas a uma pergunta sobre ações e ETFs, no fim de uma página em português, são contadas da mesma maneira.',
    'As respostas a uma pergunta sobre ações e ETFs, no fim de duas páginas em português, são contadas da mesma maneira.',
  ],
} as const;
const COUNTED = {
  en: 'And we count how often some pages of the site are opened, without cookies and without knowing who you are.',
  'pt-PT': 'E contamos quantas vezes são abertas algumas páginas do site, sem cookies e sem saber quem és.',
} as const;

const owner = (language: PageLanguage) => ({
  ...ownerValues(language),
  firstName: 'Maria',
  email: 'hello@example.test',
});

const WHOLE = {
  en: {
    title: 'About Proof of Calm',
    lead: 'A private record of the crypto you bought: what you paid, what it is worth, and how long you have held it. The app opens on 1 April 2027.',
    sections: [
      ['Who makes it', ['I’m Maria, and I make Proof of Calm by myself.', 'hello@example.test']],
      [
        'What it is not',
        [
          'An exchange, a wallet or an adviser. It holds no coins, places no orders, and never tells you whether to buy or sell.',
        ],
      ],
      [
        'The risk',
        [
          'Crypto can lose almost all its value, and stay there. Nobody pays you back if it does, and a tidy record does not change that.',
        ],
      ],
      [
        'Tax',
        [
          'The record will count the days and show the rule. It will not fill in a tax return. An accountant can, and the export will be made for one.',
        ],
      ],
      [
        'What leaves this device',
        [
          'When the app opens, your record stays in your browser and is not sent to us. The app will ask our server for the prices of your coins, and never say how much you have or when you bought. For now, this site still has an older page for recording purchases, and it asks for prices in the same way. As with any website, the company that hosts it sees your IP address.',
          `${COUNTED.en} ${ANSWERS.en[0]}`,
          'The privacy notice has the full list.',
        ],
      ],
      [
        'Whose prices',
        [
          'Proof of Calm uses one price a day for each coin: the daily close in euros. It is worked out from Kraken’s and Bitstamp’s public data, or it is Kraken’s own close where only Kraken has one. Where Kraken lists a coin in US dollars only, its close becomes euros at the European Central Bank’s reference rate.',
        ],
      ],
    ],
  },
  'pt-PT': {
    title: 'Sobre o Proof of Calm',
    lead: 'Um registo privado da cripto que compraste: quanto pagaste, quanto vale e há quanto tempo a tens. A aplicação abre a 1 de abril de 2027.',
    sections: [
      ['Quem o faz', ['Sou Maria. O Proof of Calm é feito só por mim.', 'hello@example.test']],
      [
        'O que não é',
        [
          'Uma corretora, uma carteira ou um consultor. Não guarda moedas, não compra nem vende por ti, e nunca te diz se o deves fazer.',
        ],
      ],
      [
        'O risco',
        [
          'A cripto pode perder quase todo o valor, e não voltar a subir. Se isso acontecer, ninguém devolve o dinheiro, e ter o registo em ordem não muda nada.',
        ],
      ],
      [
        'Impostos',
        [
          'O registo vai contar os dias e mostrar a regra. Não vai preencher a declaração. Um contabilista pode fazê-lo, e a exportação vai ser feita a pensar nele.',
        ],
      ],
      [
        'O que sai deste dispositivo',
        [
          'Quando a aplicação abrir, o teu registo fica no teu navegador e não nos é enviado. A aplicação vai pedir ao nosso servidor os preços das tuas moedas, e nunca lhe dirá quanto tens nem quando compraste. Por agora, este site ainda tem uma página mais antiga para registar compras, que pede os preços da mesma maneira. Como em qualquer site, a empresa que o aloja vê o teu endereço IP.',
          `${COUNTED['pt-PT']} ${ANSWERS['pt-PT'][0]}`,
          'O aviso de privacidade tem a lista completa.',
        ],
      ],
      [
        'De quem são os preços',
        [
          'O Proof of Calm usa um preço por dia para cada moeda: o preço de fecho, em euros. É calculado com os dados públicos da Kraken e da Bitstamp, ou é o fecho da própria Kraken quando só ela o tem. Quando a Kraken só tem uma moeda em dólares, o preço de fecho passa a euros à taxa de referência do Banco Central Europeu.',
        ],
      ],
    ],
  },
} as const;

describe.each(LANGUAGES)('About in %s', (language) => {
  it('says who makes it, what it is not and what leaves the device, whole and in order, with the maker first', () => {
    build('guide', []);
    const html = page(language, owner(language));
    expect(words(/<h1.*?<\/h1>/s.exec(html)?.[0] ?? '')).toBe(WHOLE[language].title);
    expect(words(/<\/h1><p[^>]*>(.*?)<\/p>/s.exec(html)?.[1] ?? '')).toBe(WHOLE[language].lead);
    expect(sections(html)).toEqual(WHOLE[language].sections);
  });

  it('names one page with the question about shares while the guide is not built, and two once it is', () => {
    build('guide', []);
    expect(said(page(language))).toContain(ANSWERS[language][0]);
    build('guide', ['pt-PT']);
    expect(said(page(language))).toContain(ANSWERS[language][1]);
    expect(said(page(language))).not.toContain(ANSWERS[language][0]);
  });

  it('says nothing about the question while its two answers are not built', () => {
    for (const name of ['answer-yes', 'answer-no'] as const) build(name, []);
    const html = page(language);
    expect(sections(html)[4]?.[1]).toEqual([
      WHOLE[language].sections[4][1][0],
      COUNTED[language],
      WHOLE[language].sections[4][1][2],
    ]);
  });

  it('shows the owner’s first name and address with no mark left once they are filled in, and marks until then', () => {
    const filled = page(language, owner(language));
    expect(filled).not.toContain('[Owner:');
    // A hyphen at the end of a line would read as part of the address.
    expect(filled).toMatch(/<a href="mailto:hello@example\.test" class="hyphens-none [^"]*">hello@example\.test<\/a>/);
    const marked = page(language, {
      ...ownerValues(language),
      firstName: '[Owner: first name]',
      email: '[Owner: the e-mail]',
    });
    expect(said(marked)).toMatch(/\[Owner: first name\].*\[Owner: the e-mail\]/);
    expect(marked).not.toContain('mailto:');
    // What the page itself reads, with nothing passed in.
    for (const value of [ownerValues(language).firstName, ownerValues(language).email])
      expect(said(page(language))).toContain(value);
  });

  it('gives a first name only, never the name of the legal pages', () => {
    const html = page(language, { ...owner(language), name: 'Maria Exemplo da Silva', address: 'Rua Exemplo 1' });
    expect(html).not.toMatch(/Exemplo/);
  });

  // The old record page asks for the price file of a coin somebody enters (docs/LEGAL.md §4).
  it('never says that nothing typed on the site is sent', () => {
    expect(said(page(language))).not.toMatch(/nothing you type|nada do que escreves/i);
  });

  it('says whose prices these are in three sentences of Terms, letter by letter', () => {
    const terms = words(
      main(renderToStaticMarkup(createElement(SiteLanguageContext, { value: language }, createElement(TermsPage, {})))),
    );
    const [paragraph = ''] = WHOLE[language].sections[5][1];
    const sentences = paragraph.split(/(?<=\.) /);
    expect(sentences).toHaveLength(3);
    for (const sentence of sentences) expect(terms).toContain(sentence);
    expect(sections(page(language))[5]).toEqual(WHOLE[language].sections[5]);
  });

  it('leads to Terms, Risk and Privacy, says the motto and is marked as the page being read', () => {
    const html = page(language);
    // The committed owner file holds a mark or an address, and only an address is a link.
    const links = (html: string) => [...main(html).matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href);
    const ways = language === 'en' ? ['/terms', '/risk', '/privacy'] : ['/pt/termos', '/pt/risco', '/pt/privacidade'];
    expect(links(page(language, { ...owner(language), email: '[Owner: contact e-mail]' }))).toEqual(ways);
    expect(links(page(language, owner(language)))).toEqual(['mailto:hello@example.test', ...ways]);
    expect(words(/<p lang="en"[^>]*>(.*?)<\/p>/s.exec(html)?.[1] ?? '')).toBe(
      'Proof of work. Proof of stake. Proof of calm.',
    );
    const [here, ...others] = html.match(/<a [^>]*aria-current="page"[^>]*>/g) ?? [];
    expect(here).toContain(`href="${language === 'en' ? '/en/about' : '/pt/sobre'}"`);
    expect(others).toEqual([]);
  });
});
