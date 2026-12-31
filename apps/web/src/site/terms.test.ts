import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteLanguageContext } from '../../lib/site-messages';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { legalValues, ownerValues } from './legal';
import { loadSiteData, renderSitePage } from './render';
import { TermsPage } from './terms';

// The Terms of use (docs/LEGAL.md §5) in both languages: what they say, in which order, and what they must not say yet.

const LANGUAGES = ['en', 'pt-PT'] as const;
type Language = (typeof LANGUAGES)[number];
const MESSAGES = { en: english, 'pt-PT': portuguese } as const;

const data = await loadSiteData('2026-12-30' as CalendarDate);
const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&lt;', '<');
const html = (language: Language) => {
  const page = unescaped(
    renderSitePage(language === 'en' ? 'terms' : 'pt/termos', { planner: [], site: [] }, data, language),
  );
  return page.slice(page.indexOf('<main'), page.indexOf('</main>'));
};
const PAGE = { en: html('en'), 'pt-PT': html('pt-PT') } as const;

/** Markup as the text a person reads: tags dropped, spaces joined. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const section = (language: Language, id: string) =>
  PAGE[language].match(new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>(.*?)</section>`))?.[1] ?? '';
const paragraphs = (language: Language, id: string) =>
  [...section(language, id).matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, inner = '']) => text(inner));
const hrefs = (markup: string) => [...markup.matchAll(/<a href="([^"]*)"/g)].map(([, href]) => href);

const SECTIONS = {
  en: [
    ['who', 'Who provides it'],
    ['what', 'What it is and is not'],
    ['age', 'Age'],
    ['countries', 'Where it is not available'],
    ['record', 'Your record'],
    ['use', 'Acceptable use'],
    ['prices', 'Prices'],
    ['risk', 'Risk'],
    ['changes', 'Cost, availability, and changes'],
    ['liability', 'Liability'],
    ['law', 'Law and disputes'],
    ['versions', 'The versions before the opening'],
  ],
  'pt-PT': [
    ['who', 'Quem o fornece'],
    ['what', 'O que é e o que não é'],
    ['age', 'Idade'],
    ['countries', 'Onde não está disponível'],
    ['record', 'O registo'],
    ['use', 'Utilização aceitável'],
    ['prices', 'Preços'],
    ['risk', 'Risco'],
    ['changes', 'Custo, disponibilidade e alterações'],
    ['liability', 'Responsabilidade'],
    ['law', 'Lei aplicável e litígios'],
    ['versions', 'As versões anteriores à abertura'],
  ],
} as const;

/**
 * The sections read whole, each paragraph in its place: how things stand before the app opens, that a price can be wrong
 * and nobody can trade at it, and what Contact will name before the first charge (docs/LEGAL.md §5).
 */
const WHOLE = {
  en: {
    what: [
      'Proof of Calm is software for keeping a record of the crypto a person buys to hold.',
      'It is not an exchange, a broker, a wallet, or an adviser. It places no orders, holds no money or coins, and gives no financial, investment, or tax advice.',
      'The app is not open yet. Until it is, you can write down your purchases on the front page.',
    ],
    record: [
      'There is no account. The purchases you write down on the front page stay in their browser tab and are not sent to anyone. Closing the tab deletes them, unless the browser reopens it with its data. When the app opens, a record made in it stays on the device it was made on.',
      'Privacy says what reaches the server, and why.',
    ],
    prices: [
      'Proof of Calm uses one price a day for each coin: the daily close in euros. It is worked out from Kraken’s and Bitstamp’s public data, or it is Kraken’s own close where only Kraken has one. No one can trade at these closes.',
      'Where Kraken lists a coin in US dollars only, its close becomes euros at the European Central Bank’s reference rate.',
      'Any of these figures can be late, incomplete, or wrong.',
    ],
    law: [
      'Portuguese law applies. If you are a consumer living in another EU country, you keep the protection of that country’s consumer law.',
      'Before Proof of Calm charges for anything, Contact will name the alternative dispute resolution entities a consumer can use.',
    ],
    versions: [
      'Until the app opens, an earlier version of it is at /today.',
      'In that version, the latest prices and the price history of the last 365 days come from CoinGecko’s API, which is the property of CoinGecko. That version also uses the daily closes described under “Prices”.',
      'CoinGecko accepts no liability for any use of its API or its data, and bears no responsibility for any financial decision you make or its outcome.',
      'That version keeps a record and a plan on the device. Proof of Calm holds no copy of either. To have a copy of your own, export one in its Settings. Its prices too can be late, incomplete, or wrong.',
      'For now, the front page of this site is the record page. You type your purchases there, or import them from an exchange’s file, and it shows how long you have held each one. Where the units are missing, they are estimated from the close on the day of the purchase.',
      'Proof of Calm holds no copy of these purchases. To keep them, make a file on the page “Keep this record”. If a purchase still has no units, type them first, or the file leaves it out.',
    ],
  },
  'pt-PT': {
    what: [
      'O Proof of Calm é um software para manter o registo da cripto que se compra para guardar.',
      'Não é uma corretora, um intermediário financeiro, uma carteira nem um consultor. Não dá ordens de compra ou venda, não detém dinheiro nem moedas e não dá aconselhamento financeiro, de investimento nem fiscal.',
      'A aplicação ainda não abriu. Enquanto não abre, as compras podem ser escritas na página inicial.',
    ],
    record: [
      'Não há conta. As compras escritas na página inicial ficam no separador do navegador e não são enviadas a ninguém. Fechar o separador apaga-as, salvo se o navegador o reabrir com os dados. Quando a aplicação abrir, um registo feito nela fica no dispositivo onde foi feito.',
      'A página Privacidade diz o que chega ao servidor, e porquê.',
    ],
    prices: [
      'O Proof of Calm usa um preço por dia para cada moeda: o preço de fecho, em euros. É calculado com os dados públicos da Kraken e da Bitstamp, ou é o fecho da própria Kraken quando só ela o tem. Ninguém pode comprar nem vender a estes preços.',
      'Quando a Kraken só tem uma moeda em dólares, o preço de fecho passa a euros à taxa de referência do Banco Central Europeu.',
      'Qualquer um destes valores pode estar atrasado, incompleto ou errado.',
    ],
    law: [
      'Aplica-se a lei portuguesa. Um consumidor que viva noutro país da UE mantém a proteção da lei de defesa do consumidor desse país.',
      'Antes de o Proof of Calm cobrar o que quer que seja, a página Contacto vai indicar as entidades de resolução alternativa de litígios a que um consumidor pode recorrer.',
    ],
    versions: [
      'Até a aplicação abrir, há uma versão anterior em /today, em inglês.',
      'Na versão anterior da aplicação, os preços mais recentes e o histórico de preços dos últimos 365 dias vêm da API da CoinGecko, que é propriedade da CoinGecko. Essa versão usa também os preços de fecho diários descritos em «Preços».',
      'A CoinGecko não aceita responsabilidade alguma por qualquer utilização da sua API ou dos seus dados, e não é responsável por qualquer decisão financeira que se tome nem pelo respetivo resultado.',
      'Essa versão guarda um registo e um plano no dispositivo. O Proof of Calm não tem cópia de nenhum dos dois. Quem quiser ter uma pode exportá-la nas definições («Settings»). Também os preços dessa versão podem estar atrasados, incompletos ou errados.',
      'Por agora, a página inicial deste site é a página do registo. É lá que se escrevem as compras ou se importa o ficheiro de uma corretora. Cada compra mostra há quanto tempo foi feita. Quando faltam as unidades, são estimadas com o preço de fecho do dia da compra.',
      'O Proof of Calm não tem cópia destas compras. Para as conservar, pode criar-se um ficheiro na página «Conservar este registo». Uma compra que ainda não tenha unidades só entra no ficheiro depois de estas serem escritas.',
    ],
  },
} as const;

/** What the drawing says and is not true yet, or is not strictly true (docs/LEGAL.md §5). */
const NOT_YET = {
  en: [
    'What is free stays free',
    'a list of what to keep',
    'on trial',
    'two versions',
    'whoever knows',
    'nothing you type',
  ],
  'pt-PT': [
    'O que é grátis continua grátis',
    'uma lista do que guardar',
    'em teste',
    'duas versões',
    'quem souber o endereço',
    'nada do que se escreve',
  ],
} as const;

describe.each(LANGUAGES)('Terms in %s', (language) => {
  const page = PAGE[language];

  it('has its sections in order under their headings, and none on an account or on Plus', () => {
    const headings = [...page.matchAll(/<section[^>]*aria-labelledby="([^"]+)"[^>]*><h2[^>]*>(.*?)<\/h2>/g)];
    expect(headings.map(([, id, title = '']) => [id, text(title).replaceAll('\u00ad', '')])).toEqual(
      SECTIONS[language],
    );
    expect(page.match(/<h1/g) ?? []).toHaveLength(1);
    expect(text(page)).not.toMatch(
      /\bPlus\b|passkey|sign-in code|subscription|withdrawal form|refund|\btips?\b|subscrição|reembolso|gorjeta/i,
    );
  });

  it('names its sections in its index, each by a link to it', () => {
    // The index is written twice, for a phone and for a computer (on-this-page.tsx).
    const once = SECTIONS[language].map(([id]) => `#${id}`);
    expect(hrefs(page).filter((href) => href?.startsWith('#'))).toEqual([...once, ...once]);
  });

  it('says the two fixed sentences of the Risk page word for word', () => {
    const { product } = legalValues();
    const { status, scams } = MESSAGES[language].legal.risk;
    const [, second, third] = paragraphs(language, 'risk');
    expect([second, third]).toEqual([status.p1, scams.p1].map((message) => message.replaceAll('{product}', product)));
  });

  it('says that closing the tab deletes the purchases where it says that they stay in it', () => {
    const [first = ''] = paragraphs(language, 'record');
    expect(first).toMatch(language === 'en' ? /browser tab.*Closing the tab deletes/ : /separador.*Fechar o separador/);
  });

  it('says what is there before the app opens, what its prices are and which law applies, whole and in order', () => {
    for (const [id, whole] of Object.entries(WHOLE[language])) expect(paragraphs(language, id), id).toEqual(whole);
  });

  it('says nothing that is not true yet, and promises nothing about later', () => {
    for (const words of NOT_YET[language]) expect(text(page).toLowerCase()).not.toContain(words.toLowerCase());
    const changes = paragraphs(language, 'changes');
    expect(changes).toHaveLength(2);
    // ADR-0060 item 9 publishes no "free forever": nothing is for sale, never that nothing can be bought.
    expect(changes[0]).toBe(
      language === 'en'
        ? 'Proof of Calm costs nothing to use, and nothing in it is for sale.'
        : 'Usar o Proof of Calm não custa nada, e nada nele está à venda.',
    );
    expect(text(page)).not.toMatch(
      /later carry a charge|free forever|always free|stays free|no further|stays that way|can be bought|grátis para sempre|sempre grátis/i,
    );
  });

  it('links each page it sends a person to, and never the earlier version or a publisher', () => {
    const [contact, privacy, risk, front, keep] =
      language === 'en'
        ? ['/contact', '/privacy', '/risk', '/', '/en/keep']
        : ['/pt/contacto', '/pt/privacidade', '/pt/risco', '/pt/record', '/pt/keep'];
    // The address for illegal content is a link once the owner has filled it in: the test on that address holds it.
    const linked = SECTIONS[language].flatMap(([id]) =>
      hrefs(section(language, id))
        .filter((href) => !href?.startsWith('mailto:'))
        .map((href) => [id, href]),
    );
    expect(linked).toEqual([
      ['who', contact],
      ['what', front],
      ['record', privacy],
      ['risk', risk],
      ['law', contact],
      ['versions', keep],
    ]);
    // ADR-0071 item 5: the earlier version's address is there to read, and leads nowhere.
    expect(text(section(language, 'versions'))).toContain('/today');
    expect(page).not.toMatch(/href="[^"]*\/today/);
    // The publishers are named as the figures' source, unlinked (docs/LEGAL.md §6 Q4).
    expect(text(section(language, 'prices'))).toMatch(
      /Kraken.*Bitstamp.*(European Central Bank|Banco Central Europeu)/,
    );
    expect(page).not.toMatch(/href="https?:/);
  });

  it('neither limits nor excludes liability, for a lost record or for anything else', () => {
    // CoinGecko's own exclusion, which its terms §7 require, is CoinGecko's, not Proof of Calm's.
    const all = SECTIONS[language].flatMap(([id]) => paragraphs(language, id));
    const own = all.filter((paragraph) => !/^(?:A )?CoinGecko (?:accepts|não aceita) /.test(paragraph));
    expect(all.length - own.length).toBe(1);
    expect(own.join(' ')).not.toMatch(
      /liab\p{L}* for (a |any )?(lost|loss)|not (be )?(liable|responsible)|no liability|exclud|at your own risk|cannot restore|não (?:é|será) responsável|não (?:aceita|assume) responsabilidade|exclu[ií]|por conta e risco/iu,
    );
    expect(paragraphs(language, 'liability')).toEqual([
      language === 'en'
        ? 'Proof of Calm is liable under the law that applies to these terms. Nothing in these terms limits your rights as a consumer.'
        : 'O Proof of Calm responde de acordo com a lei aplicável a estes termos. Nada nestes termos limita os direitos de um consumidor.',
    ]);
  });

  it('names who provides it, by the owner’s own values', () => {
    const { name, legalForm, address } = ownerValues(language);
    const [first = ''] = paragraphs(language, 'who');
    const verb = language === 'en' ? 'provides Proof of Calm.' : 'fornece o Proof of Calm.';
    expect(first.startsWith(text(`${name}, ${legalForm}, ${address}, ${verb}`))).toBe(true);
  });

  it('links the address for illegal content once the owner has filled it in, and never a mark', () => {
    const rendered = (dsaEmail: string) =>
      renderToStaticMarkup(
        createElement(
          SiteLanguageContext,
          { value: language },
          createElement(TermsPage, { owner: { ...ownerValues(language), dsaEmail } }),
        ),
      );
    const links = [...rendered('dsa@example.test').matchAll(/<a href="mailto:([^"]*)"[^>]*>(.*?)<\/a>/g)];
    expect(links.map(([, to, label]) => [to, label])).toEqual([['dsa@example.test', 'dsa@example.test']]);
    expect(rendered('[Owner: a@b.test]')).not.toContain('mailto:');
  });

  it('keeps each paragraph to five sentences, and in English each sentence of its own to about 25 words', () => {
    for (const id of ['what', 'record', 'prices', 'changes', 'versions']) {
      for (const paragraph of paragraphs(language, id)) {
        const sentences = paragraph.split(/(?<=\.) (?=\p{Lu})/u);
        expect(sentences.length, paragraph).toBeLessThanOrEqual(5);
        expect(paragraph).not.toContain(';');
        if (language === 'pt-PT' || paragraph.startsWith('CoinGecko accepts')) continue;
        for (const sentence of sentences) expect(sentence.split(' ').length, sentence).toBeLessThanOrEqual(25);
      }
    }
  });
});

describe('Terms in Portuguese', () => {
  it('names the product in the masculine and speaks to nobody', () => {
    const page = text(PAGE['pt-PT']);
    expect(page).toContain('O Proof of Calm é um software');
    expect(page).not.toMatch(/(?<!\p{L})(?:[aà]|d?as?|n?a) Proof\sof\sCalm/iu);
    expect(page).not.toMatch(/(?<!\p{L})(?:você|lhe|tu|te|ti|teus?|tuas?|seu dinheiro|suas moedas)(?!\p{L})/iu);
  });

  it('marks the syllable where the two words too long for a small screen with large text may break, and no other', () => {
    const broken = (language: Language) => PAGE[language].match(/[\p{L}\u00ad]*\u00ad[\p{L}\u00ad]*/gu) ?? [];
    // Each stands in its heading and in the index, which reads the same title.
    expect(new Set(broken('pt-PT'))).toEqual(new Set(['Responsa\u00adbilidade', 'disponi\u00adbilidade']));
    expect(broken('en')).toEqual([]);
  });
});
