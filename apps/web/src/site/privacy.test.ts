import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { COUNTED, DOOR_SLUGS, PRICE_PAGE, pageCounts } from '../../lib/counts/fields';
import { PAGES, type PageLanguage, pageLink } from '../../lib/site/pages';
import { SiteLanguageContext } from '../../lib/site-messages';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { ownerValues } from './legal';
import { PrivacyPage } from './privacy';
import { loadSiteData, renderSitePage } from './render';

// The Privacy notice (docs/LEGAL.md §5) in both languages. Each section is held whole: what the page says about privacy
// must be true and complete, so a change of one word is a change of this file as well.

const LANGUAGES = ['en', 'pt-PT'] as const;
type Language = (typeof LANGUAGES)[number];
type Owner = ReturnType<typeof ownerValues>;
const MESSAGES = { en: english, 'pt-PT': portuguese } as const;

const data = await loadSiteData('2026-12-30' as CalendarDate);
const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&lt;', '<');
const document = (language: Language) =>
  unescaped(
    renderSitePage(language === 'en' ? 'privacy' : 'pt/privacidade', { planner: [], site: [] }, data, language),
  );
const html = (language: Language) => {
  const page = document(language);
  return page.slice(page.indexOf('<main'), page.indexOf('</main>'));
};
const PAGE = { en: html('en'), 'pt-PT': html('pt-PT') } as const;

/** Markup as the text a person reads: tags dropped, spaces joined, a no-break space kept. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, '').replace(/[ \n]+/g, ' ');
const section = (language: Language, id: string) =>
  PAGE[language].match(new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>(.*?)</section>`))?.[1] ?? '';
const paragraphs = (language: Language, id: string) =>
  [...section(language, id).matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, inner = '']) => text(inner));
const items = (language: Language, id: string) =>
  [...section(language, id).matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, inner = '']) => text(inner));
const hrefs = (markup: string) => [...markup.matchAll(/<a href="([^"]*)"/g)].map(([, href]) => href);
/** The owner's values as the page has them: a value still to come is its mark. */
const filled = (words: string, owner: Owner) =>
  words.replace(/\{(\w+)\}/g, (_, field: string) => text(owner[field as keyof Owner]));

const SECTIONS = {
  en: [
    ['leaves', 'What leaves your device'],
    ['controller', 'Who is responsible'],
    ['device', 'What stays on your device'],
    ['counts', 'What is counted'],
    ['hosting', 'The host: Vercel'],
    ['mail', 'If you write'],
    ['rights', 'Your rights'],
    ['security', 'Security'],
    ['versions', 'The versions before the opening'],
  ],
  'pt-PT': [
    ['leaves', 'O que sai do dispositivo'],
    ['controller', 'Quem é o responsável'],
    ['device', 'O que fica no dispositivo'],
    ['counts', 'O que é contado'],
    ['hosting', 'O alojamento: Vercel'],
    ['mail', 'Os emails'],
    ['rights', 'Direitos sobre os dados'],
    ['security', 'Segurança'],
    ['versions', 'As versões anteriores à abertura'],
  ],
} as const;

/** The table's column names, then its rows: what leaves the device, who receives it, and for how long. */
const TABLE = {
  en: [
    ['What', 'Who receives it', 'Kept for'],
    [
      'Each request for a page or a file, with your internet address and your browser’s name',
      'Vercel, the host',
      'Up to 1 day in its runtime logs',
    ],
    [
      'The opening of a page on the list below, a Yes or a No to the question about shares and ETFs, or a request for prices from the record page',
      'Proof of Calm, as one number a day',
      '24 months',
    ],
    [
      'A request for prices from the earlier version of the app: at most a coin and a currency',
      'Proof of Calm, which keeps no record of it',
      'Not kept, beyond the host’s logs above',
    ],
    ['A report, when your browser blocks something on a page', 'Proof of Calm, as one number a day', '24 months'],
    ['An email, if you write one', 'Proof of Calm and its mail host', '24 to 37 months'],
  ],
  'pt-PT': [
    ['O quê', 'Quem o recebe', 'Durante quanto tempo'],
    [
      'Cada pedido de uma página ou de um ficheiro, com o endereço IP e o nome do navegador',
      'A Vercel, que aloja o site',
      'Até 1 dia nos registos de execução',
    ],
    [
      'A abertura de uma das páginas da lista abaixo, um «Sim» ou um «Não» à pergunta sobre ações e ETFs, ou um pedido de preços da página do registo',
      'O Proof of Calm, como um número por dia',
      '24 meses',
    ],
    [
      'Um pedido de preços da versão anterior da aplicação: no máximo, uma moeda e uma divisa',
      'O Proof of Calm, que não o regista',
      'Não é conservado, além dos registos de quem aloja o site',
    ],
    [
      'Um relatório, quando o navegador bloqueia algo numa página',
      'O Proof of Calm, como um número por dia',
      '24 meses',
    ],
    ['Um email, se alguém o escrever', 'O Proof of Calm e o fornecedor de email', '24 a 37 meses'],
  ],
} as const;

/** Whether the table has the guide built, on load and after a test has set it. */
const hasGuide = () => pageLink('guide', 'pt-PT') !== null;

/** The paragraph on the question about shares and ETFs: where it stands, before the guide is built and after. */
const ASKS = {
  en: {
    alone:
      'On “What to keep” in Portuguese, one question asks whether you also hold shares or ETFs. Yes and No are links to two pages, /pt/acoes-e-etfs/sim and /pt/acoes-e-etfs/nao, and Proof of Calm counts how often each is opened.',
    withGuide:
      'On “What to keep” and in the guide to tax in Portugal, both in Portuguese, one question asks whether you also hold shares or ETFs. Yes and No are links to two pages, /pt/acoes-e-etfs/sim and /pt/acoes-e-etfs/nao, and Proof of Calm counts how often each is opened.',
  },
  'pt-PT': {
    alone:
      'Na página «O que guardar», em português, há uma pergunta: «Também tens ações ou ETFs?» O «Sim» e o «Não» são ligações para duas páginas, /pt/acoes-e-etfs/sim e /pt/acoes-e-etfs/nao, e o Proof of Calm conta quantas vezes cada uma é aberta.',
    withGuide:
      'Na página «O que guardar» e no guia do IRS, ambos em português, há uma pergunta: «Também tens ações ou ETFs?» O «Sim» e o «Não» são ligações para duas páginas, /pt/acoes-e-etfs/sim e /pt/acoes-e-etfs/nao, e o Proof of Calm conta quantas vezes cada uma é aberta.',
  },
} as const;
const asks = (language: Language) => ASKS[language][hasGuide() ? 'withGuide' : 'alone'];
const ASKED = { en: asks('en'), 'pt-PT': asks('pt-PT') };

/** Every paragraph, in its place. The owner's values stand as `{field}`. */
const WHOLE = {
  en: {
    leaves: [
      'Proof of Calm’s own code, which runs the counts, the app, and these pages, keeps no internet address. The host, Vercel, receives your internet address with each request, to answer it and to secure the site.',
      'Proof of Calm never sells or shares anything about you for advertising.',
    ],
    controller: [
      '{name}, {legalForm}, {address}, is the controller of the personal data this notice describes. Write to {privacyEmail} about your data.',
    ],
    device: [
      'For now, the front page is the record page. The purchases you write down there stay in their browser tab and are not sent to anyone.',
      'Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange’s API key or login, or for coins or money to buy them.',
      'What the browser itself keeps, and why, is on the page Cookies.',
    ],
    counts: [
      'Proof of Calm counts how often these pages are opened:',
      'It also counts the record page’s requests for price files under /data/p/. They all go into one number, and the count never records which coin was asked for.',
      ASKED.en,
      'Every count is one number a day, kept for 24 months. It is made without cookies. Of the request it reads the method and the path, and nothing else: no internet address, no header, no cookie, and nothing about you. It notes the day in UTC.',
      'Counting a page adds nothing to your browser or to the request, and a page is the same whether it is counted or not. The numbers show which pages are of use, and help decide what to build next.',
      'When your browser blocks something on a page under the site’s security rules, it sends a report. Proof of Calm keeps only a daily count of the rule and the blocked source, with no page, internet address, or browser name.',
    ],
    hosting: [
      'Vercel Inc., in the United States, hosts the site and the server, whose API runs in Frankfurt. It receives each request your browser sends, with its internet address and browser name, to answer it and to secure the site. Its runtime logs, which record some of these requests, are kept for up to 1 day.',
      'Its network serves the pages and the price files from a location near you. The counts also run on that network, not only in Frankfurt.',
      'Vercel reads the country of each request, so visitors in the United Kingdom see the page that says Proof of Calm is not available there.',
      'Data reaches Vercel in the United States under the EU-U.S. Data Privacy Framework and the EU’s standard contractual clauses. The legal basis is Proof of Calm’s legitimate interest in serving the site and protecting it from abuse (GDPR art. 6(1)(f)).',
      'Anything else Vercel keeps is in Vercel’s privacy notice.',
    ],
    mail: [
      'The mail host keeps your email address and your messages, so that a later question can be answered (GDPR art. 6(1)(b) and (f)). It is {mailHost}.',
      'Proof of Calm deletes them in January of the third year after the year of the last message: after a last message in 2027, in January 2030. That is 24 to 37 months later.',
    ],
    rights: [
      'You can ask for access to your data, its correction or erasure, a restriction of its use, or a copy to take elsewhere. You can also object to its use. Write to {privacyEmail}; you get an answer within one month.',
      'Proof of Calm makes no automated decision about you and builds no profile of you.',
      'You can complain to the Portuguese data protection authority, the CNPD, or to the authority where you live.',
    ],
    security: [
      'Pages and requests travel over HTTPS, and the site loads no third-party script. Proof of Calm’s own storage holds only prices and the daily counts above.',
    ],
    versions: [
      'Until the app opens, an earlier version of it is at /today. What is typed into it stays in the browser and is not sent.',
      'This version asks Proof of Calm for prices. A request names at most a coin and a currency. It carries no identifier that Proof of Calm sets, and none of the entries: no amount, units, date, or row of a file. The earlier version also fetches the tax rules of the country you chose, and that request names the country.',
      'In the earlier version, the latest prices and the price history of the last 365 days come from CoinGecko. Only Proof of Calm’s server asks CoinGecko for them, so CoinGecko receives nothing about you.',
      'On the record page, the purchases, typed or read from a file, and the country you chose stay in the page’s browser tab until you close it, unless the browser reopens the tab with its data. A file is read on this device and never sent. For each coin, the page asks this site for one file of daily closes, such as /data/p/BTC-EUR.json. That request names the coin, and nothing else about your purchases: no amount, units, or date.',
      'In the earlier version of the app, you export or delete the plan and the entries in its Settings. On the record page, the Remove button deletes a purchase, and the page “Keep this record” makes a file of the purchases that have their units.',
      'What the earlier version and the record page keep in the browser is on the page Cookies.',
    ],
  },
  'pt-PT': {
    leaves: [
      'O código do próprio Proof of Calm, que faz funcionar as contagens, a aplicação e estas páginas, não conserva nenhum endereço IP. A Vercel, que aloja o site, recebe o endereço IP em cada pedido, para lhe responder e para proteger o site.',
      'O Proof of Calm nunca vende nem partilha dados de ninguém para fins de publicidade.',
    ],
    controller: [
      '{name}, {legalForm}, {address}, é o responsável pelo tratamento dos dados pessoais descritos neste aviso. O endereço para falar destes dados é {privacyEmail}.',
    ],
    device: [
      'Por agora, a página inicial é a página do registo. As compras que lá se escrevem ficam no separador do navegador e não são enviadas a ninguém.',
      'O Proof of Calm nunca oferece um investimento e nunca pede a frase de recuperação, uma chave privada, a chave de API ou os dados de acesso de uma corretora, nem moedas, nem dinheiro para as comprar.',
      'O que o próprio navegador guarda, e porquê, está na página Cookies.',
    ],
    counts: [
      'O Proof of Calm conta quantas vezes estas páginas são abertas:',
      'Conta também os pedidos de ficheiros de preços que a página do registo faz, em /data/p/. Somam-se todos num só número, e a contagem nunca regista que moeda foi pedida.',
      ASKED['pt-PT'],
      'Cada contagem é um número por dia, conservado durante 24 meses. É feita sem cookies. Do pedido lê o método e o caminho, e mais nada: nenhum endereço IP, nenhum cabeçalho, nenhum cookie e nada sobre quem o fez. Regista o dia em UTC.',
      'Contar uma página não acrescenta nada ao navegador nem ao pedido, e uma página é igual, seja contada ou não. Os números mostram que páginas são úteis e ajudam a decidir o que fazer a seguir.',
      'Quando o navegador bloqueia algo numa página ao abrigo das regras de segurança do site, envia um relatório. O Proof of Calm conserva apenas uma contagem diária da regra e da origem bloqueada, sem página, endereço IP nem nome do navegador.',
    ],
    hosting: [
      'A Vercel Inc., nos Estados Unidos, aloja o site e o servidor, cuja API é executada em Frankfurt. Recebe cada pedido que o navegador envia, com o endereço IP e o nome do navegador, para lhe responder e para proteger o site. Os registos de execução, que abrangem alguns destes pedidos, são conservados durante 1 dia, no máximo.',
      'A rede da Vercel serve as páginas e os ficheiros de preços a partir de um local próximo. As contagens também correm nessa rede, não só em Frankfurt.',
      'A Vercel lê o país de cada pedido, para que quem está no Reino Unido veja a página que diz que o Proof of Calm não está disponível lá.',
      'Os dados chegam à Vercel, nos Estados Unidos, ao abrigo do Quadro de Privacidade de Dados UE-EUA e das cláusulas contratuais-tipo da UE. O fundamento jurídico é o interesse legítimo do Proof of Calm em disponibilizar o site e em protegê-lo contra abusos (art.\u00a06.º, n.º\u00a01, alínea\u00a0f), do RGPD).',
      'Tudo o resto que a Vercel conserva está no aviso de privacidade da Vercel, em inglês.',
    ],
    mail: [
      'O fornecedor de email conserva o endereço e as mensagens, para que se possa responder a uma pergunta posterior (art.\u00a06.º, n.º\u00a01, alíneas\u00a0b) e\u00a0f), do RGPD). É {mailHost}.',
      'O Proof of Calm apaga-os em janeiro do terceiro ano após o ano da última mensagem: se a última for de 2027, em janeiro de 2030. São 24 a 37 meses depois.',
    ],
    rights: [
      'Qualquer pessoa pode pedir o acesso aos seus dados, a retificação ou o apagamento, a limitação do tratamento ou uma cópia para levar para outro lado. Também pode opor-se ao tratamento. O pedido faz-se para {privacyEmail}, e a resposta chega no prazo de um mês.',
      'O Proof of Calm não toma decisões automatizadas sobre ninguém e não cria perfis.',
      'É possível apresentar reclamação à autoridade de controlo portuguesa, a CNPD, ou à autoridade do local de residência.',
    ],
    security: [
      'As páginas e os pedidos circulam por HTTPS, e o site não carrega nenhum script de terceiros. O armazenamento próprio do Proof of Calm contém apenas preços e as contagens diárias descritas acima.',
    ],
    versions: [
      'Até a aplicação abrir, há uma versão anterior em /today, em inglês. O que lá se escreve fica no navegador e não é enviado.',
      'Esta versão pede preços ao Proof of Calm. Cada pedido indica, no máximo, uma moeda e uma divisa. Não leva nenhum identificador definido pelo Proof of Calm nem nenhum dos movimentos: nenhum montante, nenhuma unidade, nenhuma data, nenhuma linha de um ficheiro. A versão anterior vai buscar também as regras fiscais do país escolhido, e esse pedido indica o país.',
      'Na versão anterior, os preços mais recentes e o histórico de preços dos últimos 365 dias vêm da CoinGecko. Só o servidor do Proof of Calm lhos pede, por isso a CoinGecko não recebe nada sobre quem usa a aplicação.',
      'Na página do registo, as compras, escritas ou lidas de um ficheiro, e o país escolhido ficam no separador da página até ele ser fechado, salvo se o navegador o reabrir com os dados. Um ficheiro é lido neste dispositivo e nunca é enviado. Para cada moeda, a página pede a este site um ficheiro com os preços de fecho diários, como /data/p/BTC-EUR.json. Esse pedido diz qual é a moeda, e mais nada sobre as compras: nem o montante, nem as unidades, nem a data.',
      'Na versão anterior da aplicação, o plano e os movimentos exportam-se ou apagam-se nas definições («Settings»). Na página do registo, o botão «Remover» apaga uma compra, e a página «Conservar este registo» cria um ficheiro com as compras que têm unidades.',
      'O que a versão anterior e a página do registo guardam no navegador está na página Cookies.',
    ],
  },
} as const;

/** The list of counted pages, between the first and the second paragraph of its section. */
const LIST = {
  en: [
    'the new front page, /en and /pt, counted separately in each language',
    'the page “Pricing”, /en/pricing and /pt/preco, counted separately in each language',
    'the page “What to keep”, /en/what-to-keep and /pt/o-que-guardar-para-o-irs, counted separately in each language',
    'the six “Not built yet” pages, each about something that does not exist yet, under /en/door/ and /pt/door/',
    'the old price page, /en/price and /pt/price',
    'the page “Keep this record”, /en/keep and /pt/keep',
  ],
  'pt-PT': [
    'a nova página inicial, /en e /pt, contada em separado em cada língua',
    'a página «Preço», /en/pricing e /pt/preco, contada em separado em cada língua',
    'a página «O que guardar», /en/what-to-keep e /pt/o-que-guardar-para-o-irs, contada em separado em cada língua',
    'as 6 páginas «Ainda por desenvolver», cada uma sobre algo que ainda não existe, em /en/door/ e /pt/door/',
    'a antiga página de preços, /en/price e /pt/price',
    'a página «Conservar este registo», /en/keep e /pt/keep',
  ],
} as const;

/** The guide's own line, fourth in the list once it is built. */
const GUIDE_LINE = {
  en: 'the guide to tax in Portugal, /en/crypto-tax-portugal and /pt/irs-cripto, counted separately in each language',
  'pt-PT': 'o guia do IRS, /en/crypto-tax-portugal e /pt/irs-cripto, contado em separado em cada língua',
} as const;
const list = (language: Language) => {
  const [landing, pricing, keep, ...earlier] = LIST[language];
  return [landing, pricing, keep, ...(hasGuide() ? [GUIDE_LINE[language]] : []), ...earlier];
};

/** What the drawing says and is not true, or no longer is: the front page is the record page, in each language. */
const NOT_TRUE = {
  en: ['main page', 'in each language', 'two versions', 'whoever knows', 'on trial', 'nothing you type'],
  'pt-PT': [
    'página principal',
    'em cada língua',
    'em cada idioma',
    'duas versões',
    'quem souber',
    'em teste',
    'nada do que se escreve',
  ],
} as const;

/** The concrete paths a pattern matches: each alternative of a group, and a coin for a character class. */
const expandPath = (path: string): string[] => {
  const group = /\(([^()]*)\)/.exec(path);
  if (!group) return [path];
  return (group[1] ?? '').split('|').flatMap((choice) => expandPath(path.replace(group[0], choice)));
};

const examplePaths = (pattern: RegExp) => {
  const source = pattern.source.replace(/^\^|\$$/g, '').replace(/\[[^\]]*\]\+/g, 'BTC');
  const paths = expandPath(source.replace(/\\(.)/g, '$1'));
  for (const path of paths) expect(pattern.test(path), `${pattern.source} ${path}`).toBe(true);
  return paths;
};

/** The paths a text names. */
const pathsIn = (words: string) => words.match(/(?<![\w/])\/[a-z]+(?:\/[\w-]+(?:\.[a-z]+)?)*\/?/g) ?? [];

/**
 * The counted paths the text does not name: a path is named when the text holds it, or holds a folder it sits in
 * (`/en/door/` names each of its pages).
 */
const unnamedPaths = (patterns: readonly RegExp[], words: string) => {
  const named = pathsIn(words);
  const isNamed = (path: string) =>
    named.some((name) => name === path || (name.endsWith('/') && path.startsWith(name)));
  return patterns.flatMap(examplePaths).filter((path) => !isNamed(path));
};

const rendered = (language: Language, owner: Partial<Owner>) =>
  unescaped(
    renderToStaticMarkup(
      createElement(
        SiteLanguageContext,
        { value: language },
        createElement(PrivacyPage, { owner: { ...ownerValues(language), ...owner } }),
      ),
    ),
  );

describe.each(LANGUAGES)('Privacy in %s', (language) => {
  const page = PAGE[language];

  it('has its sections in order under their headings', () => {
    const headings = [...page.matchAll(/<section[^>]*aria-labelledby="([^"]+)"[^>]*><h2[^>]*>(.*?)<\/h2>/g)];
    expect(headings.map(([, id, title = '']) => [id, text(title)])).toEqual(SECTIONS[language]);
    expect(page.match(/<h1/g) ?? []).toHaveLength(1);
  });

  it('names its sections in its index, each by a link to it', () => {
    // The index is written twice, for a phone and for a computer (on-this-page.tsx).
    const once = SECTIONS[language].map(([id]) => `#${id}`);
    expect(hrefs(page).filter((href) => href?.startsWith('#'))).toEqual([...once, ...once]);
  });

  it('opens with a table of everything that leaves the device, under the title of its section', () => {
    const leaves = section(language, 'leaves');
    expect(leaves.match(/<table/g)).toHaveLength(1);
    expect(leaves.indexOf('<table')).toBeLessThan(leaves.indexOf('<p'));
    expect(text(leaves.match(/<caption[^>]*>(.*?)<\/caption>/)?.[1] ?? '')).toBe(SECTIONS[language][0][1]);
    // A cell's own column name, written for a narrow window, is no part of its words (facts-table.test.ts).
    const rows = [
      ...leaves.replace(/<span aria-hidden="true"[^>]*>.*?<\/span>/g, '').matchAll(/<tr[^>]*>(.*?)<\/tr>/g),
    ];
    const cells = rows.map(([, row = '']) =>
      [...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell = '']) => text(cell)),
    );
    expect(cells).toEqual(TABLE[language]);
  });

  it('says every paragraph whole and in order, with the owner’s values as they are', () => {
    const owner = ownerValues(language);
    expect(Object.keys(WHOLE[language])).toEqual(SECTIONS[language].map(([id]) => id));
    for (const [id, whole] of Object.entries(WHOLE[language])) {
      expect(paragraphs(language, id), id).toEqual(whole.map((words: string) => filled(words, owner)));
    }
  });

  it('describes itself in search by its lead', () => {
    const { lead } = MESSAGES[language].legal.privacy;
    expect(document(language)).toContain(`<meta name="description" content="${lead}"`);
    expect(text(page)).toContain(lead);
  });

  it('says the sentences it shares with other pages word for word', () => {
    const { risk, versions } = MESSAGES[language].legal;
    expect(paragraphs(language, 'device')[1]).toBe(risk.scams.p1.replaceAll('{product}', 'Proof of Calm'));
    expect(paragraphs(language, 'versions')[0]?.startsWith(`${versions.earlier} `)).toBe(true);
  });

  // ADR-0063 decision 1 and LEGAL §9's L1 default.
  it('names every path that is counted, and no other as counted', () => {
    const counts = section(language, 'counts');
    expect(items(language, 'counts')).toEqual(list(language));
    expect(counts.indexOf('</p>')).toBeLessThan(counts.indexOf('<ul'));
    // A table that counts more (a new language, a new row, a wider price page) fails here until the text names it. The
    // widened copy proves that the check fails then.
    const table = [...COUNTED.map(({ pattern }) => pattern), PRICE_PAGE];
    const words = text(counts.replaceAll('</li>', ' '));
    expect(unnamedPaths(table, words)).toEqual([]);
    expect(unnamedPaths([...table, /^\/en\/record$/, /^\/(en|pt|de)\/price$/, /^\/de\/keep$/], words)).toEqual([
      '/en/record',
      '/de/price',
      '/de/keep',
    ]);
    const counted = table.flatMap(examplePaths);
    const named = pathsIn(words);
    expect(named).toHaveLength(hasGuide() ? 17 : 15);
    for (const name of named) {
      const covered = name.endsWith('/') ? counted.some((path) => path.startsWith(name)) : counted.includes(name);
      expect(covered, name).toBe(true);
    }
    // The text counts the pages about what does not exist yet, and the table has no kind of count beyond the five.
    expect(DOOR_SLUGS).toHaveLength(6);
    const fields = new Set(COUNTED.map(({ field }) => field.split(':')[0]));
    expect([...fields].sort()).toEqual(['answer', 'door', 'keep', 'page', 'prices']);
  });

  it('names CoinGecko for the earlier version of the app alone', () => {
    for (const [id] of SECTIONS[language]) {
      const words = text(section(language, id));
      if (id === 'versions') expect(words).toContain('CoinGecko');
      else expect(words, id).not.toContain('CoinGecko');
    }
  });

  it('claims nothing untrue, and never that it collects nothing', () => {
    // The landing page, Pricing, What to keep and the guide are counted by language, and each line says so; every other count joins the two.
    const byLanguage = [...LIST[language].slice(0, 3), GUIDE_LINE[language]];
    const words = byLanguage.reduce((rest, line) => rest.replace(line, ''), text(page));
    for (const claim of NOT_TRUE[language]) expect(words.toLowerCase()).not.toContain(claim.toLowerCase());
    expect(words).not.toMatch(
      /collects? (nothing|only)|no personal data about you is|keeps? nothing at all|não recolhe (nada|quaisquer|nenhuns)|server sees only/i,
    );
    // Closing the tab deletes the purchases unless the browser reopens it with its data; clearing the site's data is
    // not said to, since no primary source says so of an open tab.
    expect(words).not.toMatch(/closing the tab erases them|clearing the site.s data|limpar os dados do site/i);
    // The price files have a path of their own; the folder of the build is not one a page asks for.
    expect(words).not.toContain('/data/prices/');
    expect(words).not.toMatch(/Supabase|Sentry|Resend/);
  });

  it('names no period for the mail host’s own logs, which is the owner’s to state', () => {
    expect(MESSAGES[language].legal.privacy.mail.p1).not.toMatch(/\d+[ \u00a0](hours?|days?|horas?|dias?)\b/);
  });

  it('links each page it sends a person to, and never the earlier version', () => {
    const [cookies, keep] = language === 'en' ? ['/cookies', '/en/keep'] : ['/pt/cookies', '/pt/keep'];
    const linked = SECTIONS[language].flatMap(([id]) => hrefs(section(language, id)).map((href) => [id, href]));
    expect(linked.filter(([, href]) => !href?.startsWith('mailto:'))).toEqual([
      ['device', cookies],
      ['hosting', 'https://vercel.com/legal/privacy-policy'],
      ['versions', keep],
      ['versions', cookies],
    ]);
    // ADR-0071 item 5: the earlier version's address is there to read, and leads nowhere.
    expect(text(section(language, 'versions'))).toContain('/today');
    expect(page).not.toMatch(/href="[^"]*\/today/);
    const notice = section(language, 'hosting').match(/<a [^>]*href="https:[^>]*>/)?.[0];
    expect(notice).toContain('target="_blank"');
    expect(notice).toContain('rel="noopener noreferrer"');
  });

  it('links both addresses once the owner has filled them in, and never a mark', () => {
    const privacyEmail = 'privacy@example.test';
    const links = [...rendered(language, { privacyEmail }).matchAll(/<a href="mailto:([^"]*)"[^>]*>(.*?)<\/a>/g)];
    expect(links.map(([, to, label]) => [to, label])).toEqual([
      [privacyEmail, privacyEmail],
      [privacyEmail, privacyEmail],
    ]);
    expect(rendered(language, { privacyEmail: '[Owner: a@b.test]' })).not.toContain('mailto:');
  });

  it('writes a filled owner file into its sentences', () => {
    const owner = {
      name: 'Ana Exemplo',
      legalForm: 'sole trader',
      address: 'Rua do Exemplo 1',
      privacyEmail: 'privacy@example.test',
      mailHost: 'Example Mail',
    };
    const html = rendered(language, owner);
    const words = text(html.slice(html.indexOf('<section')));
    for (const line of [WHOLE[language].controller[0], WHOLE[language].mail[0], WHOLE[language].rights[0]]) {
      expect(words).toContain(filled(line, { ...ownerValues(language), ...owner }));
    }
    expect(words).not.toContain('[Owner:');
    // The day of the version, over the sections, is every legal page’s own (legal-page.test.ts).
  });

  it('keeps each paragraph to five sentences, with one semicolon in all', () => {
    for (const [id] of SECTIONS[language]) {
      for (const paragraph of paragraphs(language, id)) {
        expect(paragraph.split(/(?<=\.) (?=\p{Lu})/u).length, paragraph).toBeLessThanOrEqual(5);
        // The settled words have one semicolon, before the answer's month; the owner's words on the mail host have theirs.
        const own = paragraph.replace(text(ownerValues(language).mailHost), '');
        expect(own.split(';').length - 1, own).toBe(own.includes('within one month') ? 1 : 0);
      }
    }
  });
});

describe('what Privacy says is counted follows the table of pages', () => {
  const guide = PAGES.find(({ name }) => name === 'guide') as { built: readonly PageLanguage[] };
  const WAS = guide.built;
  const fields = new Set<string>(pageCounts(PAGES).map(({ field }) => field));
  const earlier = COUNTED.filter(({ field }) => !fields.has(field));
  afterEach(() => {
    guide.built = WAS;
  });

  it.each([
    { state: 'without the guide', built: [], named: 15 },
    { state: 'with the guide', built: ['en', 'pt-PT'], named: 17 },
  ] as const)('$state, in both languages', ({ built, named }) => {
    guide.built = built;
    for (const language of LANGUAGES) {
      const counts =
        rendered(language, {}).match(/<section[^>]*aria-labelledby="counts"[^>]*>(.*?)<\/section>/)?.[1] ?? '';
      const lines = [...counts.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, line = '']) => text(line));
      expect(lines).toEqual(list(language));
      const said = [...counts.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, words = '']) => text(words));
      expect(said[2]).toBe(asks(language));
      const words = text(counts.replaceAll('</li>', ' '));
      expect(pathsIn(words)).toHaveLength(named);
      const table = [...earlier, ...pageCounts(PAGES)].map(({ pattern }) => pattern);
      expect(unnamedPaths([...table, PRICE_PAGE], words)).toEqual([]);
    }
  });
});

describe('Privacy in Portuguese', () => {
  it('names the product in the masculine and speaks to nobody', () => {
    const page = text(PAGE['pt-PT']);
    expect(page).toContain('O Proof of Calm conta quantas vezes');
    expect(page).not.toMatch(/(?<!\p{L})(?:[aà]|d?as?|n?a) Proof\sof\sCalm/iu);
    // "lhe" and "seus" stand here for a request and for whoever asks about data, never for the reader.
    expect(page).not.toMatch(/(?<!\p{L})(?:você|tu|te|ti|teus?|tuas?|sua|suas)(?!\p{L})/iu);
    expect(page.match(/(?<!\p{L})(?:lhes?|seus?)(?!\p{L}) \p{L}+/giu)).toEqual([
      'lhe responder',
      'lhe responder',
      'seus dados',
    ]);
  });
});
