import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appTranslator } from '../../lib/app-messages';
import { APP_OPENS } from '../../lib/site/opening';
import { SiteLanguageContext } from '../../lib/site-messages';
import { HelpPage } from './help';
import { ownerValues } from './legal';
import { longDate } from './long-date';

// Help before the app opens (docs/UX.md §3): the nine questions with their answers, and where to write.

const LANGUAGES = ['en', 'pt-PT'] as const;
type Language = (typeof LANGUAGES)[number];

const page = (language: Language, owner = ownerValues(language)) =>
  renderToStaticMarkup(createElement(SiteLanguageContext, { value: language }, createElement(HelpPage, { owner })));
/** The page between its header and its foot. */
const main = (language: Language, owner?: ReturnType<typeof ownerValues>) =>
  /<main.*<\/main>/s.exec(page(language, owner))?.[0] ?? '';
const words = (html: string) => html.replace(/<[^>]*>/g, '');

/** Each group's heading, then its questions, each with its paragraphs. */
const QUESTIONS: Record<Language, readonly (readonly [string, readonly (readonly [string, ...string[]])[]])[]> = {
  en: [
    [
      'Writing things down',
      [
        [
          'I bought years ago. Do I need every purchase?',
          'Begin with the ones you remember. The day and what you paid are enough: the units are worked out from that day’s closing price and marked as an estimate until you type the real figure. If that day has no price, you type the units.',
          'If you bought at Kraken or Trade Republic, import their file instead.',
        ],
        [
          'What happens when I sell?',
          'A sale takes units from your purchases in the order set for your country. In Portugal that is the oldest first, at the place where you sold. Those stripes get narrower. When nothing is left of a purchase its stripe goes, and it stays in Transactions.',
        ],
        [
          'I moved coins to my own wallet.',
          'Add a transfer. The coins are still yours, and every purchase keeps its date.',
        ],
      ],
    ],
    [
      'What the figures are',
      [
        [
          'Which price is used?',
          'The last daily close, in the currency of your record. The figures move once a day, and there is nothing to refresh.',
        ],
        [
          'What does “invested” mean?',
          'What you paid, fees included, for the purchases you still hold. If you sold part of one, only the part you kept is counted.',
        ],
        [
          'Why do the stripes get darker?',
          'Each stripe is one purchase, and it takes a deeper shade for every year you hold it, up to eleven.',
        ],
      ],
    ],
    [
      'Keeping it safe',
      [
        [
          'Where is my record?',
          'On this device, and nowhere else. Make a backup now and then and keep the file somewhere else.',
        ],
        [
          'How do I get it onto my phone?',
          'With a backup file, in three steps: back up here, bring the file over, restore it there.',
        ],
        [
          'Can you recover it for me?',
          'No. It never reaches us, so there is nothing to recover. Only your backup can.',
        ],
      ],
    ],
  ],
  'pt-PT': [
    [
      'Escrever no registo',
      [
        [
          'Comprei há anos. Tenho de escrever todas as compras?',
          'Começa pelas compras de que te lembras. Bastam o dia e o que pagaste: as unidades são calculadas com o preço de fecho desse dia e ficam marcadas como estimativa até escreveres o número certo. Se esse dia não tiver preço, escreves tu as unidades.',
          'Se compraste na Kraken ou na Trade Republic, importa o ficheiro delas.',
        ],
        [
          'O que acontece quando vendo?',
          'Uma venda tira unidades das tuas compras pela ordem definida para o teu país. Em Portugal, saem primeiro as mais antigas, no sítio onde vendeste. Essas riscas ficam mais estreitas. Quando de uma compra já não sobra nada, a risca sai, e a compra continua nas Transações.',
        ],
        [
          'Passei moedas para a minha carteira.',
          'Adiciona uma transferência. As moedas continuam a ser tuas, e cada compra fica com a sua data.',
        ],
      ],
    ],
    [
      'O que são os números',
      [
        [
          'Que preço é usado?',
          'O último fecho diário, na divisa do teu registo. Os números mudam uma vez por dia, e não há nada para atualizar.',
        ],
        [
          'O que quer dizer «investido»?',
          'O que pagaste, com comissões, pelas compras que ainda tens. Se vendeste parte de uma, só conta a parte que ficou.',
        ],
        [
          'Porque é que as riscas escurecem?',
          'Cada risca é uma compra, e escurece um tom a cada ano que passa, até aos onze anos.',
        ],
      ],
    ],
    [
      'Guardá-lo bem',
      [
        [
          'Onde está o meu registo?',
          'Neste dispositivo, e em mais lado nenhum. Faz uma cópia de segurança de vez em quando e guarda o ficheiro noutro sítio.',
        ],
        [
          'Como o passo para o telemóvel?',
          'Com um ficheiro de cópia, em três passos: fazes a cópia aqui, levas o ficheiro e restauras lá o registo.',
        ],
        [
          'Podem recuperá-lo por mim?',
          'Não. Nunca chega até nós, por isso não há nada que se possa recuperar. Só a tua cópia o pode trazer de volta.',
        ],
      ],
    ],
  ],
};

describe('Help', () => {
  it.each(LANGUAGES)(
    'has the nine questions in their groups, each with its whole answer, all closed (%s)',
    (language) => {
      const html = main(language);
      const groups = [...html.matchAll(/<section[^>]*>(.*?)<\/section>/gs)].flatMap(([, group = '']) => {
        const folds = [...group.matchAll(/<details[^>]*>(.*?)<\/details>/gs)].map(([, fold = '']) =>
          [/<summary.*?<\/summary>/s, /<p.*<\/p>/s].flatMap((part) =>
            (part.exec(fold)?.[0] ?? '').split('</p>').filter(Boolean).map(words),
          ),
        );
        return folds.length === 0 ? [] : [[words(/<h2.*?<\/h2>/s.exec(group)?.[0] ?? ''), folds]];
      });
      expect(groups).toEqual(QUESTIONS[language]);
      expect(html).not.toMatch(/<details[^>]* open/);
    },
  );

  it.each(LANGUAGES)('links nothing in an answer, and shows no mark of the app’s links (%s)', (language) => {
    const folds = main(language).match(/<details.*?<\/details>/gs) ?? [];
    expect(folds).toHaveLength(9);
    for (const fold of folds) {
      expect(fold).not.toContain('<a');
      expect(words(fold)).not.toMatch(/[<>{}]|&lt;/);
    }
  });

  it('names the day the app opens under the title, kept on one line', () => {
    expect(APP_OPENS).toBe('2027-04-01');
    for (const [language, before, date] of [
      ['en', 'How the record will work when the app opens on ', '1 April 2027'],
      ['pt-PT', 'Como vai funcionar o registo quando a aplicação abrir, a ', '1 de abril de 2027'],
    ] as const) {
      expect(longDate(language)(APP_OPENS).replaceAll('\u00a0', ' ')).toBe(date);
      const lead = /<\/h1><p[^>]*>(.*?)<\/p>/s.exec(main(language))?.[1] ?? '';
      expect(words(lead)).toBe(`${before}${date}.`);
      expect(lead).toMatch(new RegExp(`<span class="[^"]*\\binline-block\\b[^"]*">${date}\\.</span>$`));
    }
  });

  it.each([
    [
      'en',
      'Something else?',
      'Write to ',
      '. A person reads it. What we cannot do is answer questions about your own taxes.',
    ],
    [
      'pt-PT',
      'Outra coisa?',
      'Escreve para ',
      '. Quem lê é uma pessoa. O que não podemos fazer é responder a perguntas sobre os teus impostos.',
    ],
  ] as const)(
    'ends on where to write: the owner’s mark as words, the real address as a link (%s)',
    (language, title, before, after) => {
      const owner = ownerValues(language);
      const end = (html: string) => html.slice(html.indexOf(title));
      const mark = { ...owner, email: '[Owner: the e-mail]' };
      expect(words(end(main(language, mark)))).toBe(`${title}${before}[Owner: the e-mail]${after}`);
      expect(main(language, mark)).not.toContain('<a');
      const filled = main(language, { ...owner, email: 'hello@example.test' });
      expect(words(end(filled))).toBe(`${title}${before}hello@example.test${after}`);
      // A hyphen at the end of a line would read as part of the address.
      expect(filled.match(/<a [^>]*>/g)).toEqual([
        expect.stringMatching(/^<a href="mailto:hello@example\.test" class="hyphens-none">$/),
      ]);
      // What the page itself reads, with nothing passed in.
      expect(words(end(main(language)))).toContain(owner.email);
    },
  );

  // No text on income tax that we read says that a transfer is not a sale (docs/LEGAL.md §9).
  it.each(LANGUAGES)('says no word of a sale in the answer on moved coins (%s)', (language) => {
    const answer = appTranslator('help', language).raw('groups.writing.moved.a1');
    expect(JSON.stringify(answer)).not.toMatch(/\b(?:sale|sell|sold|selling|vend\p{L}*)/iu);
  });

  it.each(LANGUAGES)('marks Help in the header and the foot as the page being read (%s)', (language) => {
    const html = page(language);
    const here = language === 'en' ? '/en/help' : '/pt/ajuda';
    const links = html.match(/<a [^>]*aria-current="page"[^>]*>/g) ?? [];
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toContain(`href="${here}"`);
  });
});
