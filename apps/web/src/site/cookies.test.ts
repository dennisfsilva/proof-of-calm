import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { loadSiteData, renderSitePage } from './render';

// Cookies (docs/LEGAL.md §5) in both languages: what the browser keeps, how opens are counted, why there is no banner and
// what the earlier version keeps. cookies-stores.test.ts ties the list to the code that stores.

const LANGUAGES = ['en', 'pt-PT'] as const;
type Language = (typeof LANGUAGES)[number];
const MESSAGES = { en: english, 'pt-PT': portuguese } as const;

const data = await loadSiteData('2026-12-30' as CalendarDate);
const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&lt;', '<');
const document = (language: Language) =>
  unescaped(renderSitePage(language === 'en' ? 'cookies' : 'pt/cookies', { planner: [], site: [] }, data, language));
const DOCUMENT = { en: document('en'), 'pt-PT': document('pt-PT') } as const;
const main = (html: string) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const PAGE = { en: main(DOCUMENT.en), 'pt-PT': main(DOCUMENT['pt-PT']) } as const;

/** Markup as the text a person reads: tags dropped, spaces joined. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const section = (language: Language, id: string) =>
  PAGE[language].match(new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>(.*?)</section>`))?.[1] ?? '';
/** A section's paragraphs and list items, in their order. */
const blocks = (language: Language, id: string) =>
  [...section(language, id).matchAll(/<(p|li)\b[^>]*>(.*?)<\/\1>/g)].map(([, tag, inner = '']) => [tag, text(inner)]);
const paragraphs = (language: Language, id: string) => blocks(language, id).map(([, words = '']) => words);
const sentences = (paragraph: string) => paragraph.split(/(?<=\.) (?=\p{Lu})/u);

const SECTIONS = {
  en: [
    ['keeps', 'What your browser keeps'],
    ['counted', 'How we count how often a page is opened'],
    ['banner', 'Why there is no banner'],
    ['versions', 'The versions before the opening'],
  ],
  'pt-PT': [
    ['keeps', 'O que o navegador guarda'],
    ['counted', 'Como se conta quantas vezes uma página é aberta'],
    ['banner', 'Porque não há um aviso de cookies'],
    ['versions', 'As versões anteriores à abertura'],
  ],
} as const;

const LEAD = {
  en: 'No advertising or analytics cookies, no third-party scripts, and no fingerprinting.',
  'pt-PT':
    'Sem cookies de publicidade ou análise, sem scripts de terceiros e sem recolher a impressão digital do dispositivo (fingerprinting).',
} as const;

/** Every section read whole, each paragraph and each item of the list in its place (docs/LEGAL.md §5). */
const WHOLE = {
  en: {
    keeps: [
      'The front page, which for now is the record page, keeps your purchases and the country you chose in its browser tab. The page “Keep this record” keeps a note of the last file it made with every purchase in it. The page “Holding rules by country” writes the country and the date you choose into its own address, which your browser’s history can keep. The other pages of this site store nothing of their own.',
      'There is one exception. Once you have opened the earlier version of the app, at /today, that version also keeps copies of pages you open on this site, and of files those pages use. As you go on using the site, it deletes pages older than 7 days and files older than 30. If you stop, they can stay until you clear this site’s data in your browser.',
      'As with any website, copies of its pages and pictures can stay in the browser’s cache for a while, so that they open faster the next time. The browser clears them by itself.',
    ],
    counted: [
      'Proof of Calm counts at its server how often some of its pages are opened, and how often the record page fetches a coin’s prices. Counting adds no script, cookie, or identifier to your browser. Each count is one number a day, with nothing about you.',
      'Privacy names every page and every number that is counted.',
    ],
    banner: ['There is no cookie banner, because the browser keeps nothing for tracking, advertising, or analytics.'],
    versions: [
      'Until the app opens, an earlier version of it is at /today. So that it works without a connection, it keeps what you type, your settings, prices, and its own files in the browser. The list below says what it keeps. Anything past its time is deleted as you go on using the app or the site. If you stop, or if no time is given, it can stay until you clear this site’s data in your browser.',
      "Your browser keeps your plan, your entries, and the prices fetched for your coins on this device, so the app works offline. It keeps the app's files, so the app opens offline. It keeps the pages you opened for up to 7 days and the latest price data for 24 hours, so they show offline. It keeps the date each copy was saved, so copies past their limit are cleared.",
      "Your browser also keeps your display settings (theme, reduced motion, chart range, the Log's view, and the language, where the app offers a choice), so they stay as you chose them. It keeps the dates of your last JSON backup and your last change, so the app can remind you to export a copy. It keeps the banners and lines you dismissed or that showed once, so they stay hidden. It keeps the date of your last annual review, so the next review shows when it is due.",
      "Your browser keeps a record of the entries you deleted on this device, so an import with Add missing entries only cannot bring them back. It keeps the plan and entries that Replace everything removed, in full and marked as deleted, so that import cannot bring the entries back either. These records stay until you choose Delete everything in Settings or clear this site's data in your browser.",
      'Your browser keeps any stored data that failed its check when read, set aside instead of deleted, so a failed check erases nothing. Delete everything in Settings clears this data too.',
      'Your browser keeps form drafts until the tab closes, so what you typed comes back when you return to the form. After an update, if part of the app fails to load, the tab keeps a short note until it closes, so it reloads only once.',
      "Your browser keeps your purchases on the public record page, typed or read from a file, and the country you chose, so reloading keeps both. It keeps when the last file with every purchase in it was made, so the record page can show that time. It also keeps a short digest of the record, to tell whether the record changed since. The record page's data stays until its tab closes, unless the browser reopens the tab with its data.",
    ],
  },
  'pt-PT': {
    keeps: [
      'A página inicial, que por agora é a página do registo, guarda as compras e o país escolhido no separador do navegador. A página «Conservar este registo» guarda uma nota sobre o último ficheiro que criou com todas as compras. A página «Holding rules by country», em inglês, escreve no próprio endereço o país e a data escolhidos, e esse endereço pode ficar no histórico do navegador. As outras páginas deste site não guardam dados próprios.',
      'Há uma exceção. Depois de aberta uma vez, a versão anterior da aplicação, em /today, guarda também cópias de páginas abertas neste site e de ficheiros que essas páginas usam. As páginas com mais de 7 dias e os ficheiros com mais de 30 são apagados à medida que o site continua a ser usado. Se deixar de ser usado, as cópias podem ficar até se apagarem os dados deste site no navegador.',
      'Como em qualquer site, cópias das páginas e das imagens podem ficar algum tempo na cache do navegador, para abrirem mais depressa da próxima vez. O próprio navegador apaga-as.',
    ],
    counted: [
      'O Proof of Calm conta, no servidor, quantas vezes algumas das suas páginas são abertas e quantas vezes a página do registo vai buscar os preços de uma moeda. A contagem não acrescenta nenhum script, cookie ou identificador ao navegador. Cada contagem é um número por dia, sem nada sobre quem abriu a página.',
      'A página Privacidade diz tudo o que é contado.',
    ],
    banner: ['Não há um aviso de cookies porque o navegador não guarda nada para rastreio, publicidade ou análise.'],
    versions: [
      'Até a aplicação abrir, há uma versão anterior em /today, em inglês. Para funcionar sem ligação, guarda no navegador o que lá se escreve, as definições, os preços e os ficheiros da própria aplicação. A lista abaixo diz o que guarda. O que passa do prazo é apagado à medida que a aplicação ou o site continuam a ser usados. Se deixarem de ser usados, ou se não houver prazo, pode ficar até se apagarem os dados deste site no navegador.',
      'O seu navegador conserva neste dispositivo o plano, os movimentos e os preços obtidos para as suas moedas, para que a aplicação funcione sem ligação. Conserva os ficheiros da aplicação, para que esta abra sem ligação. Conserva, durante 7 dias no máximo, as páginas que abriu e, durante 24 horas, os dados de preços mais recentes, para que apareçam sem ligação. Conserva a data em que cada cópia foi guardada, para que as cópias que passaram o prazo sejam apagadas.',
      'O seu navegador também conserva as definições de visualização (tema, animações reduzidas, intervalo do gráfico, a vista do Registo e o idioma, quando a aplicação permite escolhê-lo), para que fiquem como as escolheu. Conserva as datas da sua última cópia JSON e da sua última alteração, para que a aplicação possa mostrar um lembrete para exportar uma cópia. Conserva os banners e as linhas que dispensou ou que apareceram uma vez, para que continuem ocultos. Conserva a data da sua última revisão anual, para que a próxima revisão apareça quando chegar a altura.',
      'O seu navegador conserva uma lista dos movimentos que eliminou neste dispositivo, para que uma importação com «Add missing entries only» (adicionar só o que falta) não os possa trazer de volta. Conserva o plano e os movimentos que «Replace everything» (substituir tudo) removeu, completos e marcados como eliminados, para que essa importação também não possa trazer esses movimentos de volta. Estes dados ficam até escolher «Delete everything» (eliminar tudo) nas definições («Settings») ou apagar os dados deste site no navegador.',
      'O seu navegador conserva os dados guardados que falharam a verificação na leitura, postos de parte em vez de eliminados, para que essa falha não apague nada. «Delete everything», nas definições, também apaga estes dados.',
      'O seu navegador conserva os rascunhos dos formulários até o separador ser fechado, para que o que introduziu volte a aparecer quando regressar ao formulário. Após uma atualização, se parte da aplicação não carregar, o separador conserva uma nota curta até ser fechado, para só se recarregar uma vez.',
      'O navegador conserva as compras da página pública do registo, introduzidas ou lidas de um ficheiro, e o país escolhido, para que continuem após recarregar. Conserva a data e a hora em que foi criado o último ficheiro com todas as compras, para indicar essa data na página do registo. Conserva também um resumo curto do registo, para saber se este mudou desde então. Os dados da página do registo ficam até o respetivo separador ser fechado, salvo se o navegador reabrir o separador com os dados.',
    ],
  },
} as const;

/** The two sentences of the page's own over 25 words, as they were approved. */
const LONGER = ['Once you have opened the earlier version of the app', 'As with any website, copies of its pages'];

/** What the drawing says and is not true yet, and what the earlier statement said and no longer does (docs/LEGAL.md §5). */
const ABSENT = {
  en: ['main pages', 'on trial', 'two versions', 'whoever knows', 'ePrivacy', 'PECR'],
  'pt-PT': ['páginas principais', 'em teste', 'duas versões', 'quem souber', 'privacidade e às comunicações', 'PECR'],
} as const;

describe.each(LANGUAGES)('Cookies in %s', (language) => {
  const page = PAGE[language];
  const reads = text(page);
  const { cookies, names } = MESSAGES[language].legal;

  it('has its sections in order under their headings and one h1, and no index', () => {
    const headings = [...page.matchAll(/<section[^>]*aria-labelledby="([^"]+)"[^>]*><h2[^>]*>(.*?)<\/h2>/g)];
    expect(headings.map(([, id, title = '']) => [id, text(title)])).toEqual(SECTIONS[language]);
    expect([...page.matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map(([, title]) => title)).toEqual([names.cookies]);
    // The one list of links is the five legal pages'; no link leads to a place on the page.
    expect(page.match(/<nav\b/g) ?? []).toHaveLength(1);
    expect(page).not.toContain('href="#');
  });

  it('opens with the lead, which is its description too, and gives the date of the version before the first section', () => {
    expect(reads).toContain(LEAD[language]);
    expect(DOCUMENT[language]).toContain(`<meta name="description" content="${LEAD[language]}">`);
    const version = page.search(language === 'en' ? /Version of/ : /Versão de/);
    expect(version).toBeGreaterThan(-1);
    expect(version).toBeLessThan(page.indexOf('<section'));
  });

  it('says every section whole and in order', () => {
    expect(Object.keys(WHOLE[language])).toEqual(SECTIONS[language].map(([id]) => id));
    for (const [id, whole] of Object.entries(WHOLE[language])) expect(paragraphs(language, id), id).toEqual(whole);
  });

  it('lists what the earlier version keeps, an item for each message, and the record page’s data under the list', () => {
    const { storesOffline, storesSettings, storesRecords, storesSync, storesTab, storesRecordPage } = cookies;
    const [, ...rest] = blocks(language, 'versions');
    expect(rest).toEqual([
      ...[storesOffline, storesSettings, storesRecords, storesSync, storesTab].map((message) => ['li', text(message)]),
      ['p', storesRecordPage],
    ]);
    expect(page.match(/<ul\b/g) ?? []).toHaveLength(2);
  });

  it('marks the names that stand on the screen in English as English on the Portuguese page', () => {
    const marked = [...page.matchAll(/<span lang="en">([^<]+)<\/span>/g)].map(([, name]) => name);
    const buttons = ['Add missing entries only', 'Replace everything', 'Delete everything', 'Delete everything'];
    expect(marked).toEqual(language === 'en' ? [] : ['Holding rules by country', ...buttons]);
  });

  it('says that the copies stay until the site is used again, and gives no most outside the list', () => {
    const [, exception = ''] = paragraphs(language, 'keeps');
    const [above = ''] = paragraphs(language, 'versions');
    if (language === 'en') {
      expect(exception).toMatch(
        /As you go on using the site, it deletes .*\. If you stop, they can stay until you clear/,
      );
      expect(above).toMatch(/is deleted as you go on using the app or the site\. If you stop, .* it can stay until/);
    } else {
      expect(exception).toMatch(
        /são apagados à medida que o site continua a ser usado\. Se deixar de ser usado, as cópias podem ficar até/,
      );
      expect(above).toMatch(
        /à medida que a aplicação ou o site continuam a ser usados\. Se deixarem .* pode ficar até/,
      );
    }
    for (const paragraph of [exception, above]) expect(paragraph).not.toMatch(/up to|at most|no máximo|até \d/i);
  });

  // The record page's session storage can outlive a closed tab when the browser restores it, as Privacy and Terms say.
  it('ends the record page’s data with its tab, unless the browser reopens the tab with its data', () => {
    const last = paragraphs(language, 'versions').at(-1) ?? '';
    const [end, bare] =
      language === 'en'
        ? [
            ', unless the browser reopens the tab with its data.',
            /until (that|its) tab closes(?!, unless the browser reopens the tab with its data)/,
          ]
        : [
            ', salvo se o navegador reabrir o separador com os dados.',
            /separador ser fechado(?!, salvo se o navegador reabrir o separador com os dados)/,
          ];
    expect(last.endsWith(end)).toBe(true);
    expect(last).not.toMatch(bare);
  });

  // LEGAL §9's L1 default: the statement says what is counted, never that the law exempts it.
  it('says how opens are counted, never that the law exempts it, and names no identifier but the one there is not', () => {
    const [counted = ''] = paragraphs(language, 'counted');
    expect(counted).not.toMatch(/exempt|consent|\blaw\b|does not count|isent|dispensa|\blei\b|não conta/i);
    expect(counted).not.toMatch(/request totals of its host|It keeps nothing about you\./);
    // Every row carries one fixed id until the sync, the same in every browser (ADR-0019 Readings, 2026-11-24).
    expect(reads.match(/identifi(?:er|cador)/gi) ?? []).toHaveLength(1);
    expect(counted).toMatch(/no script, cookie, or identifier|nenhum script, cookie ou identificador/);
  });

  // No write keeps a copy for the sync yet (ADR-0019 Readings, 2026-11-24).
  it('names no copy kept for a sync, and nothing that is not true yet', () => {
    expect(reads).not.toMatch(/a copy of each change|syncing between devices|the order you made them|sincroniza/i);
    for (const words of ABSENT[language]) expect(reads.toLowerCase()).not.toContain(words.toLowerCase());
  });

  it('links Privacy where it says what is counted, and neither the earlier version nor another site', () => {
    const linked = SECTIONS[language].flatMap(([id]) =>
      [...section(language, id).matchAll(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(([, href, label]) => [
        id,
        href,
        label,
      ]),
    );
    expect(linked).toEqual([
      language === 'en' ? ['counted', '/privacy', 'Privacy'] : ['counted', '/pt/privacidade', 'Privacidade'],
    ]);
    // ADR-0071 item 5: the earlier version's address is there to read, and leads nowhere.
    expect(reads).toContain('/today');
    expect(page).not.toMatch(/href="[^"]*\/today|href="https?:/);
  });

  it('keeps each paragraph to five sentences, and in English each sentence of its own to about 25 words', () => {
    for (const [id] of SECTIONS[language]) {
      for (const [at, paragraph] of paragraphs(language, id).entries()) {
        expect(sentences(paragraph).length, paragraph).toBeLessThanOrEqual(5);
        expect(paragraph).not.toContain(';');
        // The first four items of the list stand word for word as they were before the new look.
        if (language === 'pt-PT' || (id === 'versions' && at >= 1 && at <= 4)) continue;
        for (const sentence of sentences(paragraph).filter((said) => !LONGER.some((start) => said.startsWith(start))))
          expect(sentence.split(' ').length, sentence).toBeLessThanOrEqual(25);
      }
    }
  });
});

// Everything the earlier version keeps in the browser, each in a sentence that also says why (docs/LEGAL.md §5).
describe('the reason beside each thing kept', () => {
  it.each([
    ['your plan, your entries, and the prices fetched for your coins', 'so the app works offline'],
    ["the app's files", 'so the app opens offline'],
    ['the pages you opened for up to 7 days and the latest price data for 24 hours', 'so they show offline'],
    ['the date each copy was saved', 'so copies past their limit are cleared'],
    ['your display settings', 'so they stay as you chose them'],
    ['the dates of your last JSON backup and your last change', 'so the app can remind you to export a copy'],
    ['the banners and lines you dismissed or that showed once', 'so they stay hidden'],
    ['the date of your last annual review', 'so the next review shows when it is due'],
    ['the entries you deleted on this device', 'so an import with Add missing entries only cannot bring them back'],
    [
      'the plan and entries that Replace everything removed, in full and marked as deleted',
      'so that import cannot bring the entries back either',
    ],
    ['These records stay', "until you choose Delete everything in Settings or clear this site's data in your browser"],
    [
      'any stored data that failed its check when read',
      'set aside instead of deleted, so a failed check erases nothing',
    ],
    ['form drafts until the tab closes', 'so what you typed comes back when you return to the form'],
    ['the tab keeps a short note until it closes', 'so it reloads only once'],
    [
      'Your browser keeps your purchases on the public record page, typed or read from a file, and the country you chose',
      'so reloading keeps both',
    ],
    ['It keeps when the last file with every purchase in it was made', 'so the record page can show that time.'],
    // "the record", not "it", which means the browser before it (brand, #255).
    ['It also keeps a short digest of the record', 'to tell whether the record changed since.'],
    ["The record page's data stays until its tab closes", 'unless the browser reopens the tab with its data.'],
    ['There is no cookie banner', 'nothing for tracking, advertising, or analytics'],
  ])('names %s and why', (item, why) => {
    const said = SECTIONS.en.flatMap(([id]) => paragraphs('en', id)).flatMap(sentences);
    expect(said.find((sentence) => sentence.includes(item))).toContain(why);
  });

  it('names each display setting kept, and the language only where the app offers a choice', () => {
    const settings = paragraphs('en', 'versions')
      .flatMap(sentences)
      .find((sentence) => sentence.includes('display settings'));
    for (const setting of ['theme', 'reduced motion', 'chart range', "the Log's view"])
      expect(settings).toContain(setting);
    expect(settings).toContain('the language, where the app offers a choice');
  });
});

describe('Cookies in Portuguese', () => {
  it('names the product in the masculine and speaks to nobody outside the list, whose words are older', () => {
    const outside = text(
      PAGE['pt-PT'].replace(/<li>(?:(?!<li>).)*?<\/li>/g, (item) => (item.includes('<a ') ? item : ' ')),
    );
    expect(outside).toContain('O Proof of Calm conta');
    expect(outside).not.toContain('O seu navegador');
    expect(text(PAGE['pt-PT'])).not.toMatch(/(?<!\p{L})(?:[aà]|d?as?|n?a) Proof\sof\sCalm/iu);
    // The one possessive is the product's own: «algumas das suas páginas».
    expect(
      outside.replace('O Proof of Calm conta, no servidor, quantas vezes algumas das suas páginas', ''),
    ).not.toMatch(/(?<!\p{L})(?:você|lhe|tu|te|ti|teus?|tuas?|seus?|suas?)(?!\p{L})/iu);
  });
});
