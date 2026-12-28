/* The pages of the site that are tools: the calculator, What to keep, the guide, and the two answers to one question.
   Each is (c, page) => [] or a list of things to destroy. The frame round them: sitePageHTML in js/public.js.
   The calculator, What to keep and the question at the foot say "tu"; the guide explains the law and speaks to nobody in particular. */

const APP_DAY = '2027-04-01', RULE_READ = '2026-12-24';
/** The way into a record, for the end of a tool. An iPhone keeps a record only for a page on its Home Screen, so there it starts with that. */
const startAt = (c) => (c.device === 'iphone' ? c.href('install') : c.href('first') + '?person=none');
/** What articles 10 and 43 leave open about a swap; it stands in the list and in the guide. */
const daysBeforeSwap = (c) => c.t('Articles 10 and 43 do not say whether the days before the swap still count.', 'Os artigos 10.º e 43.º não dizem se os dias anteriores à troca continuam a contar.');
/** The last line of each tool: where a reader goes next, with the other two in it. */
const nextHTML = (words) => `<p class="tool-next">${words}</p>`;
const to = (c, screen, words) => `<a href="${c.href(screen)}">${words}</a>`;
/** One question at the foot of the three tools, in Portuguese only (docs/PRODUCT.md, section 8). What it is for, and two links. */
const askedHTML = (c) => (c.lang === 'pt' ? `<section class="asked" aria-labelledby="h-asked"><h2 id="h-asked">Também tens ações ou ETFs?</h2><p>Perguntamos para decidir se o registo há de aceitar também ações e ETFs. Contamos o sim ou o não, sem saber de quem é.</p><p class="asked-ways"><a class="btn is-plain" href="${c.href('answer', 'yes')}">Sim</a><a class="btn is-plain" href="${c.href('answer', 'no')}">Não</a></p></section>` : '');

/* ---------- a small calendar file, made on the device ---------- */
/** A button that saves one, and the line under it. Both things the line says hold its place from the start, so nothing below moves. */
const calendarFileHTML = (c, save, before, cls = '') => `<div class="calendar-file"><button type="button" class="btn${cls}" data-calendar-file>${save}</button><p class="quiet" role="status"><span>${before}</span><span>${c.t('File saved. Open it to add it to your calendar.', 'Ficheiro guardado. Abre-o para o juntares ao teu calendário.')}</span></p></div>`;
/** The day the app opens, for whoever would like to know it that day. In soon only; the landing page has it too. */
const openingDayHTML = (c) => calendarFileHTML(c, c.t('Add 1 April to a calendar', 'Pôr o 1 de abril no calendário'), c.t('A small file. No email.', 'Um ficheiro pequeno. Sem email.'), ' is-plain');
document.addEventListener('click', (e) => e.target.closest?.('[data-calendar-file]')?.closest('.calendar-file').classList.add('is-saved'));

/* ---------- the calculator ---------- */
const FIRST_DAY = '2009-01-03';
/** How we count (docs/DOMAIN.md, section 8). Both examples were checked with addDays of packages/core. The heading says "we": no text that was read owns this way of counting. */
const countHead = (c) => c.t('How we count the days', 'Como contamos os dias');
const countHTML = (c) => {
  const d = c.f.date;
  return `<p>${c.t('We count the day after the purchase as day 1, and every day of the calendar after it, weekends and holidays too.', 'Contamos o dia a seguir à compra como dia 1, e todos os dias do calendário a partir daí, fins de semana e feriados incluídos.')} ${c.t(`Bought on ${d('2026-03-01')}, a purchase turns 365 days old on ${d('2027-03-01')}.`, `Uma compra de ${d('2026-03-01')} faz 365 dias a ${d('2027-03-01')}.`)}</p>
    <p>${c.t('With a 29 February in between, a purchase turns 365 days old one day before its first birthday:', 'Com um 29 de fevereiro pelo meio, a compra faz 365 dias um dia antes do primeiro aniversário:')} ${c.t(`one of ${d('2024-01-03')} did so on ${d('2025-01-02')}.`, `a de ${d('2024-01-03')} fez 365 dias a ${d('2025-01-02')}.`)}</p>`;
};
/** The purchase an address stands for, on whatever day it is opened. */
function sampleDay(arg, today) {
  const plain = (d) => { while (POC.addYears(d, 1) !== POC.addDays(d, 365)) d = POC.addMonths(d, -1); return d; };
  return { young: () => POC.addDays(today, -100), past: () => plain(POC.addMonths(today, -35)), ahead: () => POC.addDays(today, 60), leap: () => '2024-01-03' }[arg]?.() ?? '';
}
/** What one date gets: its field, its next birthday where that is another day, and the days that are still to come. The day that was typed stands in the box above and is not said again, unless it is still ahead. */
function answerOf(c, d, today) {
  const day = POC.addDays(d, 365), age = d < today ? POC.age(d, today) : { years: 0, rest: 0, days: 0 }, next = POC.addYears(d, d > today ? 1 : age.years + 1);
  const year = day.slice(0, 4), head = c.f.date(day).slice(0, c.t(-5, -8)), foot = c.t(year, 'de ' + year), leap = c.w.leapNote({ date: d, day365: day, past365: day <= today });
  const lead = day < today ? c.t('Turned 365 days old on', 'Fez 365 dias a') : day === today ? c.t('Turns 365 days old today', 'Faz 365 dias hoje') : c.t('Turns 365 days old on', 'Faz 365 dias a');
  const bought = d > today ? c.t(`If you buy on ${c.f.date(d)}.`, `Se comprares a ${c.f.date(d)}.`) : d === today ? c.t('You bought it today.', 'Compraste hoje.') : c.t(`You bought it ${c.f.time(d, today)} ago.`, `Compraste há ${c.f.time(d, today)}.`);
  const more = leap || (day >= today && POC.addYears(d, 1) === day ? c.t('It is its first birthday too.', 'É também o primeiro aniversário.') : '');
  const left = [...new Set([day, next])].filter((x) => x > today);
  const save = left.length > 1 ? c.t('Add both days to a calendar', 'Pôr os dois dias no calendário') : left[0] === day ? c.t('Add the day to a calendar', 'Pôr o dia no calendário') : c.t('Add the birthday to a calendar', 'Pôr o aniversário no calendário');
  return { age, html: `<div class="field ${tone(age.years)}"><div class="field-in"><p class="lead">${lead}</p><p class="turn-day" style="--n:${head.length}"><span>${head}</span> <span>${foot}</span></p><p class="under">${bought}</p>${more ? `<p class="under is-more">${more}</p>` : ''}</div>${age.years ? '<div class="ruler"></div>' : ''}</div>
    ${next === day ? '' : facts([[age.years ? c.t('Next birthday', 'Próximo aniversário') : c.t('First birthday', 'Primeiro aniversário'), `${c.f.date(next)}<small>${c.w.years(age.years + 1)}</small>`]])}
    <div class="calc-do">${c.app === 'soon' ? calendarFileHTML(c, save, c.t('Your calendar will remember it for you.', 'O calendário lembra-se por ti.'), day > today ? '' : ' is-plain') : `<a class="btn" href="${startAt(c)}">${c.t('Start a record with this purchase', 'Começar um registo com esta compra')}</a><p class="quiet">${c.w.startSmall}</p>`}</div>` };
}
function calculator(c, page) {
  const today = latest(c), end = POC.addYears(today, 1), start = sampleDay(c.arg, today);
  /* the rule stands first, in its approved words (docs/LEGAL.md §4), and nowhere else on the page; its fold names the day it was checked */
  page.innerHTML = sitePageHTML(c, { cls: 'is-calculator', title: c.t('When does crypto turn 365 days old?', 'Quando é que a cripto faz 365 dias?'), lead: c.w.rule.plain,
    body: `<div class="rule calc-rule"><details><summary>${icon('down', 20)}${c.w.rule.more}</summary>${c.w.rule.full.map((x) => `<p>${x}</p>`).join('')}</details></div>
      <div class="calc-ask"><div class="field-row"><label for="bought">${c.t('The day you bought', 'O dia em que compraste')}</label><div class="input"><input type="date" id="bought" min="${FIRST_DAY}" max="${end}" value="${start}" aria-describedby="e-bought"></div></div><p class="quiet">${c.t('The date stays on this device. It is not sent.', 'A data fica neste dispositivo. Não é enviada.')}</p></div>
      <div class="calc-out" aria-live="polite"></div>
      <section class="calc-count text" aria-labelledby="h-count"><h2 id="h-count">${countHead(c)}</h2>${countHTML(c)}<p>${c.t('Portugal’s IRS Code says “365 days or more”. The texts we read do not say whether the day of purchase itself counts.', 'O Código do IRS diz «igual ou superior a 365 dias». Os textos que lemos não dizem se o próprio dia da compra conta.')}</p></section>
      <div class="calc-end">${c.app === 'soon' ? `<p class="tool-soon">${c.t(`The app opens on ${c.f.date(APP_DAY)}. It will keep these days for you, purchase by purchase.`, `A aplicação abre a ${c.f.date(APP_DAY)}. Vai guardar estes dias por ti, compra a compra.`)}</p>${openingDayHTML(c)}` : ''}
      ${nextHTML(c.t(`And when you sell? That is in ${to(c, 'guide', 'the guide to tax in Portugal')}. To prepare the tax return, there is the list ${to(c, 'keep', 'What to keep')}.`, `E quando vendes? Isso está no ${to(c, 'guide', 'guia do IRS')}. Para preparar a declaração, há a lista ${to(c, 'keep', 'O que guardar')}.`))}</div>${askedHTML(c)}` });
  const input = $('#bought', page), out = $('.calc-out', page), opening = $('.calc-end [data-calendar-file]', page);
  let edge = null, told = null, typing = 0;
  const tell = () => {
    clearTimeout(typing);
    const d = isDay(input.value) ? input.value : '';
    if (d === told) return;
    told = d;
    edge?.destroy();
    edge = null;
    const no = !d ? '' : d < FIRST_DAY ? c.t(`Bitcoin did not exist yet. It began on ${c.f.date(FIRST_DAY)}.`, `A Bitcoin ainda não existia. Começou a ${c.f.date(FIRST_DAY)}.`) : d > end ? c.t(`A day up to ${c.f.date(end)} can be answered here.`, `Aqui cabem dias até ${c.f.date(end)}.`) : '';
    input.setAttribute('aria-invalid', !!no);
    /* under an answer the useful button is the answer's own, so the opening day steps back to a link */
    opening?.setAttribute('class', !d || no ? 'btn is-plain' : 'link');
    if (!d || no) {
      out.innerHTML = `<p class="calc-none" id="e-bought">${no || c.t('Pick the day, and the answer appears here.', 'Escolhe o dia, e a resposta aparece aqui.')}</p>`;
      return;
    }
    const a = answerOf(c, d, today), notches = (out.innerHTML = a.html, $('.ruler', out));
    if (notches) edge = ruler(notches, a.age);
  };
  tell();
  /* between two digits a typed date is for a moment empty, or in the year 2, 20 and 201: that is no answer yet */
  let digit = false;
  input.addEventListener('keydown', (e) => { digit = /^\d$/.test(e.key); });
  const heard = () => { clearTimeout(typing); if (digit && !(isDay(input.value) && input.value >= '1000')) typing = setTimeout(tell, 900); else tell(); };
  input.addEventListener('input', heard);
  input.addEventListener('change', heard);
  input.addEventListener('blur', tell);
  inWords(c, input);
  return [{ destroy: () => { clearTimeout(typing); edge?.destroy(); } }];
}

/* ---------- What to keep ---------- */
/** The day everything on the list but the 365-day rule was checked (docs/JURISDICTIONS.md §7.6). */
const LIST_READ = '2026-11-05';
/** The list: [heading, [[what, why], ...]]. The reasons are facts of docs/JURISDICTIONS.md §7.6 and packages/content/jurisdictions/pt.json; each group names its own. */
const keepGroups = (c) => [
  /* lotRuleText (oldest first, separately at each platform); reporting (Anexo G Quadro 18A asks for the country of the counterparty) */
  [c.t('From each exchange', 'De cada corretora'), [
    [c.t('The whole history, from the first day', 'O histórico completo, desde o primeiro dia'), c.t('A sale takes the oldest purchases first, so the early years count too.', 'Numa venda saem primeiro as compras mais antigas: os primeiros anos também contam.')],
    [c.t('As a CSV file, if there is one', 'Em ficheiro CSV, se houver'), c.t('A program can read it. A PDF or a screenshot has to be copied by hand.', 'Um programa consegue lê-lo. Um PDF ou uma captura de ecrã têm de ser copiados à mão.')],
    [c.t('Also from exchanges you no longer use', 'Também das corretoras que já não usas'), c.t('And before you close an account: afterwards there may be no way in.', 'E antes de fechares uma conta: depois pode não haver como entrar.')],
    [c.t('The name and country of the company behind it', 'O nome e o país da empresa'), c.t('The tax return asks for the country of the other side of a sale.', 'A declaração pede o país da outra parte numa venda.')],
  ]],
  /* holdingRuleText; allowances (fees); lotRuleText */
  [c.t('For each purchase', 'De cada compra'), [
    [c.t('The day', 'O dia'), c.t('The 365 days are counted from it.', 'É a partir dele que se contam os 365 dias.')],
    [c.t('What you paid, in euros', 'O que pagaste, em euros'), c.t('A gain or a loss is measured against it.', 'É com esse valor que se calcula o ganho ou a perda.')],
    [c.t('The fee', 'A comissão'), c.t('It can be deducted if it was necessary and was really paid.', 'Pode abater-se, se foi necessária e se foi mesmo paga.')],
    [c.t('The units', 'As unidades'), c.t('A sale may take only part of a purchase.', 'Uma venda pode levar só uma parte da compra.')],
    [c.t('The exchange or the wallet', 'A corretora ou a carteira'), c.t('Each exchange counts on its own: the oldest there go first.', 'Cada corretora conta à parte: saem primeiro as mais antigas que lá estão.')],
  ]],
  /* holdingRuleConditions (an exempt sale is declared, Anexo G1); card.taxableEvents, spending */
  [c.t('For each sale', 'De cada venda'), [
    [c.t('The day, the euros you received, the fee, the units, and the place', 'O dia, os euros que recebeste, a comissão, as unidades e o sítio'), c.t('Also after 365 days: a sale that is not taxed is still declared, in Anexo\u00a0G1.', 'Também depois dos 365 dias: uma venda que não paga IRS declara-se na mesma, no Anexo\u00a0G1.')],
    [c.t('Whatever you paid for with crypto', 'O que pagaste com cripto'), c.t('Paying with crypto is taxed like a sale. Keep the day and the value in euros.', 'Pagar com cripto conta como uma venda. Guarda o dia e o valor em euros.')],
  ]],
  /* card.taxableEvents, own-wallet-transfer */
  [c.t('For each transfer to a wallet or another exchange', 'De cada transferência para uma carteira ou outra corretora'), [
    [c.t('The day, the units, and from where to where', 'O dia, as unidades, de onde e para onde'), c.t('Moving coins between your own places is not selling. Without a note, it can look like it.', 'Passar moedas entre sítios teus não é vender. Sem uma nota, pode parecer.')],
    [c.t('The network fee', 'A taxa de rede'), c.t('It is often paid in coins, so fewer arrive than left.', 'Muitas vezes paga-se em moedas: chegam menos do que saíram.')],
  ]],
  /* card.taxableEvents, crypto-to-crypto; holdingRuleConditions (the days before a swap are unsettled) */
  [c.t('For each swap of one coin for another', 'De cada troca de uma moeda por outra'), [
    [c.t('What went out and what came in, with the units', 'O que saiu e o que entrou, com as unidades'), c.t('As a rule no tax is due that day: the coin received takes over the cost of the one given.', 'Em regra não se paga IRS nesse dia: a moeda recebida fica com o custo da que foi entregue.')],
    [c.t('The day and the value in euros', 'O dia e o valor em euros'), daysBeforeSwap(c)],
  ]],
  /* card.taxableEvents, staking-or-airdrop */
  [c.t('For coins you did not buy', 'De moedas que não compraste'), [
    [c.t('The day, the units, the value in euros, and where they came from', 'O dia, as unidades, o valor em euros e a origem'), c.t('Staking, rewards, and gifts have rules of their own.', 'Staking, recompensas e ofertas têm regras próprias.')],
  ]],
];
/** Where the file is: the steps the import screen gives (howHTML in js/keep.js), one heading level lower, and one line for every other exchange. */
const fileStepsHTML = (c) => howHTML(c).replaceAll('h2', 'h3').replace('</dl>', `</dl><p>${c.t('At another exchange, look for “history”, “statements” or “export”.', 'Noutra corretora, procura por «histórico», «extrato» ou «exportar».')}</p>`);
function keepList(c, page) {
  const row = ([what, why], id) => `<li><label class="tickrow" for="${id}"><input type="checkbox" id="${id}" autocomplete="off"><span class="tick-box">${icon('check', 18, 2.6)}</span><span><b>${what}</b><span class="quiet">${why}</span></span></label>${id === 'k-0-0' ? fileStepsHTML(c) : ''}</li>`;
  const ends = c.app === 'open'
    ? `<p class="tool-soon">${c.t('The app reads the files from Kraken and Trade Republic. For what you bought elsewhere, the day and what you paid are enough to begin.', 'A aplicação lê os ficheiros da Kraken e da Trade Republic. Do que compraste noutros sítios, para começar, bastam o dia e o que pagaste.')}</p><p class="keep-go"><a class="btn" href="${c.href('import')}">${c.t('Import a file', 'Importar um ficheiro')}</a><a class="btn is-plain" href="${c.href('add')}">${c.t('Add a purchase', 'Adicionar uma compra')}</a></p>`
    : `<p class="tool-soon">${c.t(`The app opens on ${c.f.date(APP_DAY)}. It will read the files from Kraken and Trade Republic. For what you bought elsewhere, the day and what you paid are enough to begin.`, `A aplicação abre a ${c.f.date(APP_DAY)}. Vai ler os ficheiros da Kraken e da Trade Republic. Do que compraste noutros sítios, para começar, bastam o dia e o que pagaste.`)}</p>${openingDayHTML(c)}`;
  page.innerHTML = sitePageHTML(c, { cls: 'is-keep', title: c.t('What to keep for crypto tax', 'O que guardar da cripto para o IRS'),
    lead: `${c.t('First, one file with the full history from each exchange. It may already hold much of the rest: the list is there to see what is missing.', 'Primeiro, um ficheiro com o histórico completo de cada corretora. Pode já trazer boa parte do resto: a lista serve para ver o que falta.')} <span class="keep-warm">${c.t('It is a chore once. After that you only add the latest year.', 'Dá trabalho uma vez. Depois é só juntar mais um ano.')}</span>`,
    date: c.t(`The 365-day rule was checked on ${c.f.date(RULE_READ)}, the other tax rules on ${c.f.date(LIST_READ)}.`, `A regra dos 365 dias foi verificada a ${c.f.date(RULE_READ)}, as outras regras do IRS a ${c.f.date(LIST_READ)}.`),
    body: `<div class="keep-first"><p>${c.t('The ticks go when you close the page. To keep the list, print it: two sheets.', 'As marcas desaparecem quando fechas a página. Para ficares com a lista, imprime-a: são duas folhas.')}</p><button type="button" class="btn is-plain" data-print>${c.t('Print the list', 'Imprimir a lista')}</button></div>
      ${keepGroups(c).map(([name, rows], i) => `<section class="keep-group" aria-labelledby="k-${i}"><h2 id="k-${i}">${name}</h2><ul class="ticks">${rows.map((r, j) => row(r, `k-${i}-${j}`)).join('')}</ul></section>`).join('')}
      <div class="keep-end">${ends}${nextHTML(c.t(`${to(c, 'calculator', 'The calculator')} tells you the day each purchase turns 365 days old, and ${to(c, 'guide', 'the guide')} what is taxed and what is declared.`, `${to(c, 'calculator', 'A calculadora')} diz-te o dia em que cada compra faz 365 dias, e ${to(c, 'guide', 'o guia')} o que paga IRS e o que se declara.`))}</div>${askedHTML(c)}` });
  $('[data-print]', page).addEventListener('click', () => window.print());
  return [];
}

/* ---------- the guide ---------- */
/** What was read for it on RULE_READ: docs/research/legal-rework-2026-12.md, topic 1. */
const AT = 'https://info.portaldasfinancas.gov.pt/pt/';
const sourcesOf = (c) => [
  [AT + 'informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs10.aspx', c.t('IRS Code (CIRS), article 10: what is a gain, and what is left out', 'Código do IRS, artigo 10.º: o que é uma mais-valia e o que fica de fora')],
  [AT + 'informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs43.aspx', c.t('IRS Code, article 43: which purchases a sale takes', 'Código do IRS, artigo 43.º: que compras saem numa venda')],
  [AT + 'informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs72.aspx', c.t('IRS Code, article 72: the rate', 'Código do IRS, artigo 72.º: a taxa')],
  [AT + 'apoio_contribuinte/modelos_formularios/irs/Documents/Mod_3_anexo_G1.pdf', c.t('Modelo\u00a03, Anexo\u00a0G1, with its instructions', 'Modelo\u00a03, Anexo\u00a0G1, com as instruções')],
  [AT + 'informacao_fiscal/informacoes_vinculativas/rendimento/cirs/Documents/PIV_29052.pdf', c.t(`Ruling 29052, ${c.f.date('2025-12-04')}`, `Informação vinculativa 29052, ${c.f.date('2025-12-04')}`)],
  [AT + 'informacao_fiscal/informacoes_vinculativas/rendimento/cirs/Documents/PIV_28969.pdf', c.t(`Ruling 28969, ${c.f.date('2025-10-31')}`, `Informação vinculativa 28969, ${c.f.date('2025-10-31')}`)],
];
/** Every heading of the finished guide, in the order a reader needs them: [id, heading, its text, the questions under it as [id, heading, text]].
    Each subject stands once. What is written stands first; in square brackets, what February still adds. The rule in its approved words is
    c.w.rule (docs/LEGAL.md §4), of which each paragraph goes to the section it belongs to; what our own record does with it stays out. */
const guideParts = (c) => {
  const later = (en, pt) => `<p><span class="blank-name">[${c.t('To be written in February, with its sources', 'A escrever em fevereiro, com as fontes')}: ${c.t(en, pt)}]</span></p>`;
  const s = sourcesOf(c), a = (i, words) => `<a href="${s[i][0]}">${words}</a>`, h = (words) => `<h3>${words}</h3>`;
  const [, declared, outside, order] = c.w.rule.full, [securities, leaving] = outside.split(/ (?=Losing tax|Perder a residência)/), [oldest] = order.split(/ (?=Articles 10|Os artigos 10)/);
  const days = `<p>${c.w.rule.plain}</p>
    <blockquote lang="pt-PT">«São excluídos os ganhos obtidos, bem como as perdas incorridas, […] detidos por um período igual ou superior a 365 dias.»</blockquote>
    <p>${c.t(`${a(0, 'IRS Code, article 10(22)')}: gains, and losses too, are left out when the crypto was held for 365 days or more.`, `${a(0, 'Código do IRS, artigo 10.º, n.º\u00a022')}.`)}</p>
    ${h(c.t('The conditions', 'As condições'))}<p>${c.t('The rule holds when seller and buyer are both tax residents of the EU, the EEA or a country that has a tax treaty or an agreement to exchange tax information with Portugal (article\u00a010(22) and\u00a0(24)). On an exchange, the texts we read do not say who the other side is.', 'A regra vale quando quem vende e quem compra são residentes fiscais na UE, no EEE ou num país com convenção fiscal ou acordo de troca de informações fiscais com Portugal (artigo\u00a010.º, n.ºs\u00a022\u00a0e\u00a024). Numa corretora, os textos que lemos não dizem quem é a outra parte.')}</p><p>${securities}</p>
    ${h(countHead(c))}${countHTML(c)}
    <p>${c.t(`For any other day, there is ${to(c, 'calculator', 'the 365-day calculator')}.`, `Para qualquer outro dia, há ${to(c, 'calculator', 'a calculadora dos 365 dias')}.`)}</p>
    ${h(c.t('Purchases from before 2023', 'Compras anteriores a 2023'))}<p>${c.t(`The rule began on ${c.f.date('2023-01-01')}, and the time held before that day counts (${a(4, 'ruling 29052')}).`, `A regra começou a ${c.f.date('2023-01-01')}, e o tempo em que a cripto já estava guardada antes desse dia também conta (${a(4, 'informação vinculativa 29052')}).`)}</p>`;
  const swap = `<p>${daysBeforeSwap(c)}</p>
    <p>${c.t(`On ${c.f.date('2025-10-31')} the tax authority answered one taxpayer: a coin held for 365 days or more, swapped into USDC and sold for euros at once, stays outside the tax (${a(5, 'ruling 28969')}). It answers that case, and no other.`, `A ${c.f.date('2025-10-31')} a Autoridade Tributária respondeu a um contribuinte: uma moeda detida por 365 dias ou mais, trocada por USDC e logo vendida em euros, continua excluída de tributação (${a(5, 'informação vinculativa 28969')}). Responde a esse caso, e a mais nenhum.`)}</p>`;
  return [
    ['g-days', c.t('The 365 days', 'Os 365 dias'), days],
    ['g-form', c.t('What is declared, and where', 'O que se declara, e onde'), `<p>${declared.replace('Anexo G1', 'Anexo\u00a0G1')}</p>${later('Anexo\u00a0G, Anexo\u00a0G1 and Anexo\u00a0J, and the days of the filing season', 'Anexo\u00a0G, Anexo\u00a0G1 e Anexo\u00a0J, e os dias da entrega')}`, [
      ['g-only', c.t('I only bought and never sold', 'Só comprei, nunca vendi'), later('whether anything is declared in a year without a sale', 'se há alguma coisa a declarar num ano sem vendas')],
      ['g-never', c.t('I have never declared', 'Nunca declarei'), later('how an earlier year is put right, and until when', 'como se corrige um ano anterior, e até quando')]]],
    ['g-rate', c.t('What is taxed, and at what rate', 'O que paga IRS, e a que taxa'), later('gains before 365 days, the 28% rate, and the choice to add them to other income', 'os ganhos antes dos 365 dias, a taxa de 28 % e a opção pelo englobamento')],
    ['g-sale', c.t('What counts as a sale', 'O que conta como venda'), later('selling for euros, paying with crypto, and moving coins between one’s own places', 'vender por euros, pagar com cripto e transferir entre sítios próprios')],
    ['g-swap', c.t('Swapping one coin for another', 'Trocar uma moeda por outra'), swap + later('why the tax waits, and what happens to the cost', 'porque é que o imposto fica para depois, e o que acontece ao custo')],
    ['g-order', c.t('Which purchases a sale takes', 'Que compras saem numa venda'), `<p>${oldest} ${c.t('Articles 10 and 43 do not mention a wallet of your own.', 'Os artigos 10.º e 43.º não falam de carteiras próprias.')}</p>${later('an example with two exchanges', 'um exemplo com duas corretoras')}`],
    ['g-loss', c.t('Losses', 'Perdas'), later('against which gains they count, and for how many years', 'a que ganhos se abatem, e durante quantos anos')],
    ['g-other', c.t('Staking, rewards, and gifts', 'Staking, recompensas e ofertas'), later('coins that were not bought', 'as moedas que não foram compradas')],
    ['g-move', c.t('Moving abroad', 'Ir viver para fora'), `<p>${leaving.replace(/\(no\.\s25\)/, '(article\u00a010(25))').replace(/\(n\.º\s25\)/, '(artigo\u00a010.º, n.º\u00a025)')}</p>${later('on which day, at what value, and what is declared', 'em que dia, por que valor, e o que se declara')}`],
    ['g-open', c.t('What the texts we read do not say', 'O que os textos que lemos não dizem'), `<p>${c.t('Whether the day of purchase itself counts among the 365 days. We count from the day after.', 'Se o próprio dia da compra conta para os 365 dias. Contamos a partir do dia seguinte.')}</p>${later('the other open questions, each with what was read', 'as outras perguntas em aberto, cada uma com o que se leu')}`],
    ['g-from', c.t('Sources', 'Fontes'), `<ul class="sources">${s.map(([url, name]) => `<li><a href="${url}">${name}</a></li>`).join('')}</ul><p>${c.t(`All read on ${c.f.date(RULE_READ)}, on the site of the tax authority, in Portuguese.`, `Todas lidas a ${c.f.date(RULE_READ)}, no Portal das Finanças.`)}</p>`],
  ];
};
function guide(c, page) {
  const parts = guideParts(c);
  page.innerHTML = sitePageHTML(c, { cls: 'is-guide', title: c.t('Is crypto taxed in Portugal?', 'A cripto paga IRS em Portugal?'), index: parts.flatMap(([id, name, , under = []]) => [[id, name], ...under]),
    date: c.t(`Rule checked on ${c.f.date(RULE_READ)}`, `Regra verificada a ${c.f.date(RULE_READ)}`),
    lead: c.t('Yes, when it is sold at a gain before it turns 365 days old. From then on the gain is not taxed, with conditions.', 'Sim, quando é vendida com ganho antes de fazer 365 dias. A partir daí o ganho não paga IRS, com condições.'),
    body: `<div class="text"><p>${c.t('This explains the law in general. Your own case is for a certified accountant (contabilista certificado) or the tax authority (Autoridade Tributária e Aduaneira).', 'Isto explica a lei em geral. Um caso concreto é com um contabilista certificado ou com a Autoridade Tributária e Aduaneira.')}</p>
      ${parts.map(([id, name, text, under = []]) => `<section aria-labelledby="${id}"><h2 id="${id}">${name}</h2>${text}${under.map(([i, q, t]) => `<h3 id="${i}">${q}</h3>${t}`).join('')}</section>`).join('')}</div>
      <div class="guide-end">${nextHTML(c.t(`Before the tax return: ${to(c, 'keep', 'what to keep')} from each exchange, and ${to(c, 'calculator', 'the calculator')} for the day of each purchase.`, `Antes da declaração: ${to(c, 'keep', 'o que guardar')} de cada corretora, e ${to(c, 'calculator', 'a calculadora')} para o dia de cada compra.`))}</div>${askedHTML(c)}` });
  return [];
}

/* ---------- the two answers ---------- */
/** c.arg says which answer it was: yes or no. The question stands on the Portuguese pages only, so its answers are Portuguese whatever the site speaks. */
function answerPage(c, page) {
  const p = { ...c, lang: 'pt', t: (_, pt) => pt, w: POC.words.pt };
  page.innerHTML = sitePageHTML(p, { cls: 'is-answer', title: 'Obrigado', lead: `${c.arg === 'no' ? 'Contámos um não, sem saber de quem é. Um não também conta.' : 'Contámos um sim, sem saber de quem é. <span class="nw">Ajuda-nos</span> a decidir.'}`,
    body: `<a class="btn is-plain" href="${c.href('landing')}">Ver o que é o registo</a>` });
  page.firstElementChild.lang = 'pt-PT';
  return [];
}
