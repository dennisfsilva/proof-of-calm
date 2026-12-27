/* The words several screens share, in English and in European Portuguese ("tu").
   Names, plain facts and the law. The rule's sentences are used word for word; a screen writes its own headlines and
   warm lines beside these. Tax and law are said without "tu". Portuguese is written, not translated.
   Needs core.js first. In a screen: c.w.nav.home, c.w.heldFor(p.age), c.w.rule.plain */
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
    const days = (n) => f.count(n, lang) + nb + w(n === 1 ? 'day' : 'days', n === 1 ? 'dia' : 'dias');
    /** inside a sentence: 2 years and 334 days */
    const span = (a) => (a.years ? a.years + nb + w(a.years === 1 ? 'year' : 'years', a.years === 1 ? 'ano' : 'anos') + (a.rest ? w(' and ', ' e ') + days(a.rest) : '') : days(a.rest));
    const leap = (y, p) => w(`${y} ${p.past365 ? 'was' : 'is'} a leap year`, `${y} ${p.past365 ? 'foi' : 'é'} bissexto`);
    /** the same in years and months, as people say an age: 3 years and 11 months. d is the day the age was reached. */
    const lasted = (d, a) => f.time(P.addDays(d, -a.days), d, lang).replace(', ', w(' and ', ' e '));
    return {
      nav: { home: w('Home', 'Início'), holdings: w('Holdings', 'Ativos'), transactions: w('Transactions', 'Transações'), plan: w('Plan', 'Plano'), main: w('Main', 'Principal') },
      add: w('Add', 'Adicionar'),
      addPurchase: w('Add purchase', 'Adicionar compra'),
      kinds: { purchase: w('Purchase', 'Compra'), sale: w('Sale', 'Venda'), transfer: w('Transfer', 'Transferência') },
      settings: w('Settings', 'Definições'), help: w('Help', 'Ajuda'), about: w('About', 'Sobre'),
      hide: w('Hide amounts', 'Ocultar valores'), show: w('Show amounts', 'Mostrar valores'),
      back: w('Back', 'Voltar'), save: w('Save purchase', 'Guardar compra'), cancel: w('Cancel', 'Cancelar'), close: w('Close', 'Fechar'), edit: w('Edit', 'Editar'), done: w('Done', 'Concluído'),
      export: w('Export', 'Exportar'), backUp: w('Back up', 'Cópia de segurança'), restore: w('Restore a backup', 'Restaurar uma cópia'), import: w('Import a file', 'Importar um ficheiro'),
      invested: w('Invested', 'Investido'), value: w('Value', 'Valor'), difference: w('Difference', 'Diferença'), units: w('Units', 'Unidades'),
      amountPaid: w('Amount paid', 'Montante pago'), feesIn: w('Fees included.', 'Com comissões incluídas.'), price: w('Price', 'Preço'), average: w('Average price', 'Preço médio'),
      coin: w('Coin', 'Moeda'), dateBought: w('Date bought', 'Data da compra'), whereBought: w('Where you bought it', 'Onde compraste'), whereHeld: w('Where it is held', 'Onde está'), optional: w('optional', 'opcional'),
      bought: w('Bought', 'Compra'), sold: w('Sold', 'Venda'), moved: w('Moved', 'Transferência'), planTag: w('plan', 'plano'),
      table: w('Show as a table', 'Ver em tabela'),
      ranges: { '1m': '1M', '6m': '6M', '1y': w('1Y', '1A'), '3y': w('3Y', '3A'), '5y': w('5Y', '5A'), all: w('All', 'Tudo') },
      pace: { day: w('day by day', 'dia a dia'), week: w('week by week', 'semana a semana'), month: w('month by month', 'mês a mês') },
      theme: w('Theme', 'Tema'), themes: { auto: w('As the device', 'Como o dispositivo'), light: w('Day', 'Dia'), dark: w('Night', 'Noite') },
      language: w('Language', 'Idioma'), country: w('Country', 'País'), countries: { pt: 'Portugal', ie: w('Ireland', 'Irlanda') }, currency: w('Currency', 'Moeda de referência'),
      place: (name) => (!name || name === 'null' ? w('Not written down', 'Por escrever') : pt && name === 'Hardware wallet' ? 'Carteira física' : name),
      years, days, span,
      number: (n) => N[lang][n] ?? f.count(n, lang),
      purchases: (n) => f.count(n, lang) + nb + w(n === 1 ? 'purchase' : 'purchases', n === 1 ? 'compra' : 'compras'),

      /* ---- facts. Figures come in already formatted, so that c.amt() can wrap them. ---- */
      lessOrMore: (diff) => (diff < 0 ? w('less', 'a menos') : w('more', 'a mais')),
      worth: (invested, value, diff, cents) => w(`You invested ${invested}. It is worth ${value} today, ${diff} ${cents < 0 ? 'less' : 'more'}.`, `Investiste ${invested}. Hoje vale ${value}, ${diff} ${cents < 0 ? 'a menos' : 'a mais'}.`),
      closeOf: (d) => w(`At the close of ${date(d)}.`, `Ao fecho de ${date(d)}.`),
      since: (d) => w(`since ${f.month(d, 'en')} ${d.slice(0, 4)}`, `desde ${f.month(d, 'pt')} de ${d.slice(0, 4)}`),
      heldSince: (d) => w(`Held since ${date(d)}`, `Contigo desde ${date(d)}`),
      heldFor: (a) => (a.days === 0 ? w('Bought today.', 'Comprada hoje.') : w(`Held for ${span(a)}.`, `Está contigo há ${span(a)}.`)),
      /** On the day itself, one line. n is whole years. */
      yearsToday: (n) => w(`Held ${years(n)} today.`, `Faz hoje ${years(n)}.`),
      boughtOn: (units, d) => w(`You bought this ${units} on ${date(d)}.`, `Compraste estes ${units} a ${date(d)}.`),
      estimate: (units, d) => w(`About ${units}, at the close of ${date(d)}. Type over it with the figure on your confirmation.`, `Cerca de ${units}, ao fecho de ${date(d)}. Escreve por cima o valor da tua confirmação.`),
      saved: (units, paid, d) => w(`Saved. ${units} for ${paid}, bought ${date(d)}.`, `Guardado. ${units} por ${paid}, comprados a ${date(d)}.`),
      soldPart: (units, d, a) => w(`You sold ${units} of it on ${date(d)}, after ${lasted(d, a)}. The rest is still held.`, `Vendeste ${units} desta compra a ${date(d)}, ao fim de ${lasted(d, a)}. O resto continua contigo.`),
      soldAll: (d, a) => w(`Sold on ${date(d)}, after ${lasted(d, a)}.`, `Vendida a ${date(d)}, ao fim de ${lasted(d, a)}.`),
      buyDay: (amount, coin) => w(`Today is your buy day: ${amount} of ${coin}, as you planned. Bought it? Add the purchase.`, `Hoje é o teu dia de compra: ${amount} de ${coin}, como planeaste. Já compraste? Adiciona a compra.`),
      nothing: w('Nothing needs you today.', 'Hoje não há nada a fazer.'),
      empty: w('Nothing here yet. Your first purchase starts the record.', 'Ainda não há nada aqui. A tua primeira compra começa o registo.'),
      sample: w('Sample data, not yours.', 'Dados de exemplo, não são os teus.'),
      kept: w('Kept on this device. No account.', 'Guardado neste dispositivo. Sem conta.'),
      backedUp: w('Backed up today. Your record is safe even if this device is not.', 'Cópia de segurança feita hoje. O teu registo está a salvo, mesmo que este dispositivo não esteja.'),

      /* ---- the public page ---- */
      start: w('Start your record', 'Começar o registo'),
      startSmall: w('No account. Stays on this device. Free.', 'Sem conta. Fica neste dispositivo. Grátis.'),
      tryIt: w('See it with sample data', 'Ver com dados de exemplo'),
      freeRecord: w('The record itself is free.', 'O registo em si é grátis.'),
      plus: w('Later there will be one thing to buy, once: Plus, about €39.', 'Mais tarde haverá uma só coisa para comprar, uma única vez: o Plus, cerca de 39 €.'),
      reads: w('Import reads the export files of Kraken and Trade Republic today. Anything else you type in, one purchase at a time.', 'Hoje, Importar lê os ficheiros exportados da Kraken e da Trade Republic. O resto escreves tu, uma compra de cada vez.'),

      /* ---- Portugal only: never on a screen when c.rule is false ---- */
      /** says why the 365th day and the first birthday are not the same day, when a 29 February lies between them; else '' */
      leapNote: (p) => { const y = leapYear(p.day365); return y ? w(`A day before its first birthday: ${leap(y, p)}.`, `Um dia antes de fazer um ano: ${leap(y, p)}.`) : ''; },
      day365: (p) => {
        const end = '.';
        return (p.past365 ? w(`Reached 365 days on ${date(p.day365)}`, `Fez 365 dias a ${date(p.day365)}`) : w(`Reaches 365 days on ${date(p.day365)}`, `Faz 365 dias a ${date(p.day365)}`)) + end;
      },
      rule: {
        plain: w('In Portugal, gains on crypto held for 365 days or more are not taxed, and losses no longer count either.', 'Em Portugal, os ganhos com cripto guardada há 365 dias ou mais não são tributados, e as perdas também deixam de contar.'),
        more: w('Conditions and source', 'Condições e fonte'),
        full: w('Under article 10(22) of the Portuguese IRS Code (formerly 10(19)), gains and losses on crypto held for 365 days or more are excluded from tax, provided the other party to the sale is resident in the EU, the EEA or a country with a tax treaty. An excluded sale is still declared, in Anexo G1. Checked 24 December 2026.', 'Nos termos do artigo 10.º, n.º 22, do Código do IRS (anterior n.º 19), os ganhos e as perdas com criptoativos detidos por 365 dias ou mais ficam excluídos de tributação, desde que a contraparte seja residente na UE, no EEE ou num país com convenção. A venda excluída continua a ser declarada, no Anexo G1. Verificado a 24 de dezembro de 2026.'),
        order: w('A sale uses the oldest purchases first, separately at each exchange or wallet (IRS Code, art. 43).', 'Uma venda usa primeiro as compras mais antigas, em separado em cada corretora ou carteira (Código do IRS, art. 43.º).'),
      },
    };
  };
  P.words = { en: build('en'), pt: build('pt') };
})(typeof window === 'undefined' ? globalThis : window);
