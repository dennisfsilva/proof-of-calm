/* The words several screens share, in English and in European Portuguese ("tu").
   Names, plain facts and the law. The rule's sentences are used word for word; a screen writes its own headlines and
   warm lines beside these. Tax and law are said without "tu". Portuguese is written, not translated.
   Needs core.js first. In a screen: c.w.nav.home, c.w.day365(p), c.w.rule.plain */
(function (root) {
  'use strict';
  const P = root.POC;
  const f = P.f;
  const N = { en: ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], pt: ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'] };

  /** the year whose 29 February lies between a purchase and its 365th day, or 0 */
  const leapYear = (day365) => {
    const from = P.addDays(day365, -365);
    if (P.addYears(from, 1) === day365) return 0;
    return [+from.slice(0, 4), +day365.slice(0, 4)].find((y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) && from <= y + '-02-29' && y + '-02-29' <= day365) || 0;
  };

  const build = (lang) => {
    const pt = lang === 'pt';
    const w = (en, por) => (pt ? por : en);
    const date = (d) => f.date(d, lang);
    const nb = '\u00a0';
    /** one year · two years · um ano · dois anos */
    const years = (n) => (N[lang][n] ?? f.count(n, lang)) + ' ' + w(n === 1 ? 'year' : 'years', n === 1 ? 'ano' : 'anos');
    const leap = (y, p) => w(`${y} ${p.past365 ? 'was' : 'is'} a leap year`, `${y} ${p.past365 ? 'foi' : 'é'} bissexto`);
    /** the same in years and months, as people say an age: 3 years and 11 months. d is the day the age was reached. */
    const lasted = (d, a) => f.time(P.addDays(d, -a.days), d, lang).replace(', ', w(' and ', ' e '));
    return {
      nav: { home: w('Home', 'Início'), holdings: w('Holdings', 'Ativos'), transactions: w('Transactions', 'Transações'), plan: w('Plan', 'Plano'), main: w('Main', 'Principal') },
      add: w('Add', 'Adicionar'),
      kinds: { purchase: w('Purchase', 'Compra'), sale: w('Sale', 'Venda'), transfer: w('Transfer', 'Transferência') },
      settings: w('Settings', 'Definições'), help: w('Help', 'Ajuda'), about: w('About', 'Sobre'),
      hide: w('Hide amounts', 'Ocultar valores'), show: w('Show amounts', 'Mostrar valores'),
      back: w('Back', 'Voltar'), save: w('Save purchase', 'Guardar compra'), cancel: w('Cancel', 'Cancelar'), close: w('Close', 'Fechar'), edit: w('Edit', 'Editar'),
      export: w('Export', 'Exportar'), backUp: w('Back up', 'Cópia de segurança'), restore: w('Restore a backup', 'Restaurar uma cópia'), import: w('Import a file', 'Importar um ficheiro'),
      invested: w('Invested', 'Investido'), value: w('Value', 'Valor'), units: w('Units', 'Unidades'),
      amountPaid: w('Amount paid', 'Montante pago'), average: w('Average price', 'Preço médio'),
      coin: w('Coin', 'Moeda'), dateBought: w('Date bought', 'Data da compra'), whereBought: w('Where you bought it', 'Onde compraste'), optional: w('optional', 'opcional'),
      bought: w('Bought', 'Compra'), sold: w('Sold', 'Venda'), moved: w('Moved', 'Transferência'),
      table: w('Show as a table', 'Ver em tabela'),
      ranges: { '1m': '1M', '6m': '6M', '1y': w('1Y', '1A'), '3y': w('3Y', '3A'), '5y': w('5Y', '5A'), all: w('All', 'Tudo') },
      pace: { day: w('day by day', 'dia a dia'), week: w('week by week', 'semana a semana'), month: w('month by month', 'mês a mês') },
      theme: w('Theme', 'Tema'), themes: { auto: w('As the device', 'Como o dispositivo'), light: w('Day', 'Dia'), dark: w('Night', 'Noite') },
      language: w('Language', 'Idioma'), country: w('Country', 'País'), countries: { pt: 'Portugal', es: w('Spain', 'Espanha'), fr: w('France', 'França'), de: w('Germany', 'Alemanha'), ie: w('Ireland', 'Irlanda'), it: w('Italy', 'Itália'), nl: w('the Netherlands', 'Países Baixos'), us: w('the United States', 'Estados Unidos'), xx: w('Another country', 'Outro país'), none: w('None chosen', 'Por escolher') },
      /* "in Portugal", "of Portugal": Portuguese gives most countries an article */
      inCountry: { pt: w('in Portugal', 'em Portugal'), es: w('in Spain', 'em Espanha'), fr: w('in France', 'em França'), de: w('in Germany', 'na Alemanha'), ie: w('in Ireland', 'na Irlanda'), it: w('in Italy', 'em Itália'), nl: w('in the Netherlands', 'nos Países Baixos'), us: w('in the United States', 'nos Estados Unidos') },
      ofCountry: { pt: w('for Portugal', 'de Portugal'), es: w('for Spain', 'de Espanha'), fr: w('for France', 'de França'), de: w('for Germany', 'da Alemanha'), ie: w('for Ireland', 'da Irlanda'), it: w('for Italy', 'de Itália'), nl: w('for the Netherlands', 'dos Países Baixos'), us: w('for the United States', 'dos Estados Unidos') },
      place: (name) => (!name || name === 'null' ? w('Not written down', 'Por escrever') : pt && name === 'Hardware wallet' ? 'Carteira física' : name),
      years,
      number: (n) => N[lang][n] ?? f.count(n, lang),
      purchases: (n) => f.count(n, lang) + nb + w(n === 1 ? 'purchase' : 'purchases', n === 1 ? 'compra' : 'compras'),

      /* ---- facts. Figures come in already formatted, so that c.amt() can wrap them. ---- */
      lessOrMore: (diff) => (diff < 0 ? w('less', 'a menos') : w('more', 'a mais')),
      closeOf: (d) => w(`At the close of ${date(d)}.`, `Ao fecho de ${date(d)}.`),
      since: (d) => w(`since ${f.month(d, 'en')} ${d.slice(0, 4)}`, `desde ${f.month(d, 'pt')} de ${d.slice(0, 4)}`),
      soldPart: (units, d, a) => w(`You sold ${units} of it on ${date(d)}, after ${lasted(d, a)}. The rest is still held.`, `Vendeste ${units} desta compra a ${date(d)}, ao fim de ${lasted(d, a)}. O resto continua contigo.`),
      buyDay: (amount, coin) => w(`Today is your buy day: ${amount} of ${coin}, as you planned. Bought it? Add the purchase.`, `Hoje é o teu dia de compra: ${amount} de ${coin}, como planeaste. Se já compraste, adiciona a compra.`),
      empty: w('Nothing here yet. Your first purchase starts the record.', 'Ainda não há nada aqui. A tua primeira compra começa o registo.'),
      sample: w('Sample data, not yours.', 'Dados de exemplo, não são os teus.'),
      kept: w('Kept on this device. No account.', 'Guardado neste dispositivo. Sem conta.'),

      /* ---- the public page ---- */
      start: w('Start your record', 'Registar a primeira compra'),
      startSmall: w('No account. Stays on this device. Free.', 'Sem conta. Fica neste dispositivo. Grátis.'),
      tryIt: w('See it with sample data', 'Ver com dados de exemplo'),
      freeRecord: w('The record itself is free.', 'O registo em si é grátis.'),
      plus: w('Later there may be one thing to buy, once: Plus, about €39.', 'Mais tarde poderá haver uma só coisa para comprar, uma única vez: o Plus, cerca de 39 €.'),
      reads: w('For now, the files you can export from Kraken and Trade Republic. The rest you type in: what you paid and the day are enough to begin.', 'Por agora, os ficheiros que a Kraken e a Trade Republic te deixam exportar. O resto escreves tu: para começar, basta o que pagaste e o dia.'),

      /* ---- Portugal only: never on a screen when c.rule is false ---- */
      /** says why the 365th day comes a day before the purchase is a year old, when a 29 February lies between; else '' */
      leapNote: (p) => { const y = leapYear(p.day365); return y ? w(`A day before a full year: ${leap(y, p)}.`, `Um dia antes de fazer um ano: ${leap(y, p)}.`) : ''; },
      day365: (p) => {
        const end = '.';
        return (p.past365 ? w(`Turned 365 days old on ${date(p.day365)}`, `Fez 365 dias a ${date(p.day365)}`) : w(`Turns 365 days old on ${date(p.day365)}`, `Faz 365 dias a ${date(p.day365)}`)) + end;
      },
      rule: {
        plain: w('In Portugal, under some conditions, a gain on crypto held for 365 days or more is not taxed, and a loss on it cannot be deducted.', 'Em Portugal, com algumas condições, os ganhos com cripto guardada há 365 dias ou mais não pagam IRS, e as perdas também não se podem abater.'),
        more: w('Conditions and source', 'Condições e fonte'),
        full: w([
          'Under article 10(22) of the Portuguese IRS Code (formerly 10(19)), gains and losses on crypto held for 365 days or more are excluded from tax, provided both sides of the sale are tax residents of the EU, the EEA or a country with which Portugal has a tax treaty or an agreement to exchange tax information (no. 24).',
          'A sale that this rule leaves untaxed is still declared, in Anexo G1. One line of its instructions says “more than 365 days”; its table and the Code say “365 or more”.',
          'Tokens that are securities, and unique, non-fungible tokens, are outside the rule (nos.\u00a01\u00a0and\u00a021). Losing tax residence in Portugal is treated as a sale (no. 25).',
          'A sale takes the oldest purchases first, separately at each exchange (article 43). Articles 10 and 43 do not mention a wallet of your own, nor say whether the days before a swap of one coin for another still count. The record treats a wallet like an exchange, and a swap as a sale and a new purchase, so its days start again.',
          'Checked 31 December 2026.',
        ], [
          'Nos termos do artigo 10.º, n.º 22, do Código do IRS (anterior n.º 19), os ganhos e as perdas com criptoativos detidos por 365 dias ou mais ficam excluídos de tributação, desde que as duas partes da venda sejam residentes fiscais na UE, no EEE ou num país com o qual Portugal tenha convenção fiscal ou acordo de troca de informações fiscais (n.º 24).',
          'Uma venda que esta regra deixa sem IRS também se declara, no Anexo G1. Uma linha das instruções do anexo diz «superior a 365 dias»; o quadro e o Código dizem 365 dias ou mais.',
          'Os criptoativos que sejam valores mobiliários, e os que sejam únicos e não fungíveis, ficam fora da regra (n.ºs\u00a01\u00a0e\u00a021). Perder a residência fiscal em Portugal é equiparado a uma venda (n.º 25).',
          'Numa venda saem primeiro as compras mais antigas, em separado em cada corretora (artigo 43.º). Os artigos 10.º e 43.º não falam de carteiras próprias, nem dizem se contam os dias anteriores à troca de uma moeda por outra. O registo trata uma carteira como uma corretora, e uma troca como uma venda e uma nova compra: os dias recomeçam.',
          'Verificado a 31 de dezembro de 2026.',
        ]),
      },
    };
  };
  P.words = { en: build('en'), pt: build('pt') };
})(typeof window === 'undefined' ? globalThis : window);
