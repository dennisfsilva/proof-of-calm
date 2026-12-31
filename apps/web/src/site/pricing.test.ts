import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteLanguageContext } from '../../lib/site-messages';
import en from '../../messages/en.json';
import pt from '../../messages/pt-PT.json';
import { PageMain } from './page';
import { PricingPage } from './pricing';
import { YearDocument } from './year-document';

// Pricing before the app opens (docs/UX.md §3): what is free, what Plus holds, a sample of it, and four questions.

const LANGUAGES = ['en', 'pt-PT'] as const;
type Language = (typeof LANGUAGES)[number];

const page = (language: Language) =>
  renderToStaticMarkup(createElement(SiteLanguageContext, { value: language }, createElement(PricingPage)));
/** The page between its header and its foot. */
const main = (language: Language) => /<main.*<\/main>/s.exec(page(language))?.[0] ?? '';
const plain = (html: string) => html.replace(/<[^>]*>/g, '').replaceAll('\u00a0', ' ');
/** Every heading, paragraph, item, question and cell of the page, in its order. */
const lines = (html: string) =>
  [...html.matchAll(/<(h[1-3]|p|li|summary|th|td)\b[^>]*>(.*?)<\/\1>/gs)].map(([, , inner = '']) =>
    plain(inner).trim(),
  );

const OFFERS = {
  en: [
    'The record is free.',
    'All of it, for as long as you like. One day there may be one thing to buy, once.',
    'Free',
    '€0',
    'Every purchase, sale and transfer of your crypto',
    'A stripe for each purchase, how long you have held it, and the chart',
    'In Portugal, the day each purchase turns 365 days old',
    'Import from Kraken and Trade Republic',
    'Export and backup, always',
    'A month in short and a year in review',
    'The app opens on 1 April 2027.',
    'Plus',
    'about €39 once',
    'Any year of the record, as a document',
    'All the free things, of course',
    'Not on sale yet. Nothing here can be bought today.',
    'What is in Plus',
    'A year as a document',
    'What happened in one year, line by line, on clean pages: for a folder, a bank or an accountant. Units that are only an estimate are left out.',
  ],
  'pt-PT': [
    'O registo é grátis.',
    'Todo, e sem prazo. Um dia poderá haver uma só coisa para comprar, uma única vez.',
    'Grátis',
    '0 €',
    'Todas as compras, vendas e transferências de cripto',
    'Uma risca por compra, há quanto tempo a tens e o gráfico',
    'Em Portugal, o dia em que cada compra faz 365 dias',
    'Importação da Kraken e da Trade Republic',
    'Exportação e cópia de segurança, sempre',
    'O mês em resumo e o ano em revista',
    'A aplicação abre a 1 de abril de 2027.',
    'Plus',
    'cerca de 39 € uma única vez',
    'Qualquer ano do registo, em documento',
    'Tudo o que é grátis, claro',
    'Ainda não está à venda. Hoje não se pode comprar nada aqui.',
    'O que traz o Plus',
    'Um ano em documento',
    'O que aconteceu num ano, linha a linha, em páginas limpas: para uma pasta, um banco ou um contabilista. As unidades que são só uma estimativa ficam de fora.',
  ],
} as const;

const QUESTIONS = {
  en: [
    'Fair questions',
    'Why is it free, then?',
    'Because the record lives on your device, it costs us very little. We take no money from exchanges and show no advertising.',
    'And if I never buy Plus?',
    'Nothing changes. What is free stays free, and nothing that was typed in is ever locked away.',
    'Is it a subscrip\u00adtion?',
    'No. One payment, and it does not renew.',
    'How do two devices stay in step?',
    'At first they do not: a backup file carries the record from one to the other. Later there may be encrypted sync for a yearly fee, because that one costs money to run every year.',
  ],
  'pt-PT': [
    'É justo perguntar',
    'Porque é grátis, então?',
    'Como o registo vive no dispositivo de cada pessoa, custa-nos muito pouco. Não recebemos dinheiro de corretoras nem mostramos publicidade.',
    'E se eu nunca comprar o Plus?',
    'Nada muda. O que é grátis continua grátis, e o que foi escrito nunca fica bloqueado.',
    'É uma assinatura?',
    'Não. É um só pagamento, e não se renova.',
    'Dá para ter o registo em dois dispositi\u00advos?',
    'De início, só num de cada vez: um ficheiro de cópia leva-o de um para o outro. Mais tarde poderá haver sincronização cifrada por um valor anual, porque essa custa dinheiro todos os anos.',
  ],
} as const;

describe.each(LANGUAGES)('Pricing in %s', (language) => {
  it('says what is free, what Plus is and that it is not on sale, then the sample and the questions, in order', () => {
    const sheet = lines(renderToStaticMarkup(createElement(YearDocument, { language })));
    expect(sheet).toHaveLength(36);
    expect(lines(main(language))).toEqual([...OFFERS[language], ...sheet, ...QUESTIONS[language]]);
  });

  it('sells nothing: no button, no form, no field, no link, and nothing on what a sale would take', () => {
    const html = main(language);
    expect(html).not.toMatch(/<(button|form|input|select|a)\b|role="button"/);
    expect(plain(page(language))).not.toMatch(/before you sell|antes de vender/i);
  });

  it('names its one price in one place, with no word on tax, and its currency never leaves it', () => {
    const words = plain(main(language));
    expect(words.match(/39/g)).toHaveLength(1);
    expect(words).not.toMatch(/\bVAT\b|\bIVA\b/);
    expect(main(language)).toContain(language === 'en' ? '€39' : '39\u00a0€');
    // The words hold no sum of their own: the price is one constant, and the sheet is the sample's.
    const { pricing } = language === 'en' ? en : pt;
    expect(JSON.stringify(pricing)).not.toMatch(/39|€|\d[.,]\d/);
  });

  it('answers why it is free at once and keeps the other answers closed, without a script', () => {
    const folds = [...main(language).matchAll(/<details([^>]*)>/g)].map(([, attributes = '']) =>
      /\bopen\b/.test(attributes),
    );
    expect(folds).toEqual([true, false, false, false]);
  });

  it('marks itself as the page being read, and has the motto over its foot', () => {
    const marked = [...page(language).matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map(
      ([link]) => /href="([^"]*)"/.exec(link)?.[1],
    );
    const here = language === 'en' ? '/en/pricing' : '/pt/preco';
    expect(marked).toEqual([here, here]);
    expect(plain(page(language))).toContain('Proof of work. Proof of stake. Proof of calm.');
  });

  it('lets long words take a hyphen by the very rule of every other page', () => {
    const rule = (html: string) => /<main[^>]*class="([^"]*)"/.exec(html)?.[1]?.split(' ') ?? [];
    const asked = rule(renderToStaticMarkup(createElement(PageMain, { title: '', lead: '', children: '' }))).filter(
      (name) => /hyphen|container/.test(name),
    );
    expect(asked.length).toBeGreaterThan(3);
    expect(rule(page(language))).toEqual(expect.arrayContaining(asked));
  });
});
