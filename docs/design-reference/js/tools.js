/* The pages of the site that are tools: the calculator, What to keep, the guide, and the two answers to one question.
   Each is (c, page) => [] or a list of things to destroy. The frame round them: sitePageHTML in js/public.js.
   A page about tax speaks to nobody in particular: in Portuguese it never says "tu". The question at the foot is the one exception. */

const APP_DAY = '2027-04-01', RULE_READ = '2026-12-24';
const readOn = (c) => c.t(`Rule read on ${c.f.date(RULE_READ)}`, `Regra lida a ${c.f.date(RULE_READ)}`);
/** The way into a record, for the end of a tool. An iPhone keeps a record only for a page on its Home Screen, so there it starts with that. */
const startAt = (c) => (c.device === 'iphone' ? c.href('install') : c.href('first') + '?person=none');
/** The last line of each tool: where a reader goes next, with the other two in it. */
const nextHTML = (words) => `<p class="tool-next">${words}</p>`;
const to = (c, screen, words) => `<a href="${c.href(screen)}">${words}</a>`;
/** One question at the foot of the three tools, in Portuguese only (docs/PRODUCT.md, section 8). Two links and nothing else. */
const askedHTML = (c) => (c.lang === 'pt' ? `<section class="asked" aria-labelledby="h-asked"><h2 id="h-asked">Também tens ações ou ETFs?</h2><p><a class="btn is-plain" href="${c.href('answer', 'yes')}">Sim</a><a class="btn is-plain" href="${c.href('answer', 'no')}">Não</a></p></section>` : '');

/* ---------- a small calendar file, made on the device ---------- */
/** A button that saves one, and the line under it. Both things the line says hold its place from the start, so nothing below moves. */
const calendarFileHTML = (c, save, before, cls = '') => `<div class="calendar-file"><button type="button" class="btn${cls}" data-calendar-file>${save}</button><p class="quiet" role="status"><span>${before}</span><span>${c.t('File saved. Open it to add it to your calendar.', 'Ficheiro guardado. Abre-o para o juntares ao teu calendário.')}</span></p></div>`;
/** The day the app opens, for whoever would like to know it that day. In soon only; the landing page has it too. */
const openingDayHTML = (c) => calendarFileHTML(c, c.t('Add 1 April to a calendar', 'Pôr o 1 de abril no calendário'), c.t('A small file. No email.', 'Um ficheiro pequeno. Sem email.'), ' is-plain');
document.addEventListener('click', (e) => e.target.closest?.('[data-calendar-file]')?.closest('.calendar-file').classList.add('is-saved'));

/* ---------- the calculator ---------- */
const FIRST_DAY = '2009-01-03';
/** How the days are counted (docs/DOMAIN.md, section 8). Both examples were checked with addDays of packages/core. */
const countHTML = (c) => {
  const d = c.f.date;
  return `<p>${c.t('The day after the purchase is day 1, and every day of the calendar counts, weekends and holidays too.', 'O dia a seguir à compra é o dia 1, e contam todos os dias do calendário, fins de semana e feriados incluídos.')} ${c.t(`Bought on ${d('2026-03-01')}, a purchase turns 365 days old on ${d('2027-03-01')}.`, `Uma compra de ${d('2026-03-01')} faz 365 dias a ${d('2027-03-01')}.`)}</p>
    <p>${c.t('When a 29 February falls in between, that day comes one day before the first birthday:', 'Quando há um 29 de fevereiro pelo meio, esse dia chega um dia antes do primeiro aniversário:')} ${c.t(`a purchase of ${d('2024-01-03')} turned 365 days old on ${d('2025-01-02')}.`, `uma compra de ${d('2024-01-03')} fez 365 dias a ${d('2025-01-02')}.`)}</p>
    <p>${c.t('The Code says “365 days or more”. How the day of purchase itself counts, no text we read says.', 'O Código diz «igual ou superior a 365 dias». Como se conta o próprio dia da compra, nenhum texto que lemos o diz.')}</p>`;
};
/** The purchase an address stands for, on whatever day it is opened. */
function sampleDay(arg, today) {
  const plain = (d) => { while (POC.addYears(d, 1) !== POC.addDays(d, 365)) d = POC.addMonths(d, -1); return d; };
  return { young: () => POC.addDays(today, -100), past: () => plain(POC.addMonths(today, -35)), ahead: () => POC.addDays(today, 60), leap: () => '2024-01-03' }[arg]?.() ?? '';
}
/** What one date gets: its field, its next birthday, and the days that are still to come. */
function answerOf(c, d, today) {
  const day = POC.addDays(d, 365), age = d < today ? POC.age(d, today) : { years: 0, rest: 0, days: 0 }, next = POC.addYears(d, d > today ? 1 : age.years + 1), on = c.f.date(d);
  const year = day.slice(0, 4), head = c.f.date(day).slice(0, c.t(-5, -8)), foot = c.t(year, 'de ' + year), leap = c.w.leapNote({ date: d, day365: day, past365: day <= today });
  const lead = day < today ? c.t('Turned 365 days old on', 'Fez 365 dias a') : day === today ? c.t('Turns 365 days old today', 'Faz 365 dias hoje') : c.t('Turns 365 days old on', 'Faz 365 dias a');
  const bought = d > today ? c.t(`If it is bought on ${on}`, `Se for comprada a ${on}`) : d === today ? c.t(`Bought today, ${on}`, `Comprada hoje, ${on}`) : c.t(`Bought ${c.f.time(d, today)} ago, on ${on}`, `Comprada há ${c.f.time(d, today)}, a ${on}`);
  const left = [...new Set([day, next])].filter((x) => x > today);
  const save = left.length > 1 ? c.t('Add both days to a calendar', 'Guardar os dois dias no calendário') : left[0] === day ? c.t('Add the day to a calendar', 'Guardar o dia no calendário') : c.t('Add the birthday to a calendar', 'Guardar o aniversário no calendário');
  return { age, html: `<div class="field ${tone(age.years)}"><div class="field-in"><p class="lead">${lead}</p><p class="turn-day" style="--n:${head.length}"><span>${head}</span> <span>${foot}</span></p><p class="under">${bought}.</p>${leap ? `<p class="under is-leap">${leap}</p>` : ''}</div><div class="ruler"></div></div>
    ${facts([[age.years ? c.t('Next birthday', 'Próximo aniversário') : c.t('First birthday', 'Primeiro aniversário'), `${c.f.date(next)}<small>${c.w.years(age.years + 1)}</small>`]])}
    <div class="calc-do">${c.app === 'soon' ? `<button type="button" class="btn" data-days>${save}</button>` : `<a class="btn" href="${startAt(c)}">${c.t('Start a record with this purchase', 'Começar um registo com esta compra')}</a>`}<p class="quiet" role="status">${c.app === 'soon' ? '' : c.w.startSmall}</p></div>` };
}
function calculator(c, page) {
  const today = latest(c), end = POC.addYears(today, 1), start = sampleDay(c.arg, today);
  page.innerHTML = sitePageHTML(c, { cls: 'is-calculator', title: c.t('When does crypto turn 365 days old?', 'Quando é que a cripto faz 365 dias?'), lead: c.t('The day it was bought is all it takes.', 'Para o saber, basta o dia da compra.'), date: readOn(c),
    body: `<div class="calc-ask"><div class="field-row"><label for="bought">${c.t('Day of the purchase', 'Dia da compra')}</label><div class="input"><input type="date" id="bought" min="${FIRST_DAY}" max="${end}" value="${start}" aria-describedby="e-bought"></div></div><p class="quiet">${c.t('The date stays on this page. It is not sent.', 'A data fica nesta página. Não é enviada.')}</p></div>
      <div class="calc-main"><div class="calc-out" aria-live="polite"></div>${ruleHTML(c)}</div>
      <section class="calc-count text" aria-labelledby="h-count"><h2 id="h-count">${c.t('How the days are counted', 'Como se contam os dias')}</h2>${countHTML(c)}</section>
      <div class="calc-end">${c.app === 'soon' ? `<p class="tool-soon">${c.t(`The app opens on ${c.f.date(APP_DAY)}. It keeps these days for every purchase.`, `A aplicação abre a ${c.f.date(APP_DAY)}. Guarda estes dias para cada compra.`)}</p>` : ''}
      ${nextHTML(c.t(`For the rest of the tax return: ${to(c, 'keep', 'what to keep')} from each exchange, and ${to(c, 'guide', 'the guide to tax in Portugal')}.`, `Para o resto da declaração: ${to(c, 'keep', 'o que guardar')} de cada corretora, e ${to(c, 'guide', 'o guia do IRS')}.`))}</div>${askedHTML(c)}` });
  const input = $('#bought', page), out = $('.calc-out', page);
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
    if (!d || no) {
      out.innerHTML = `<p class="calc-none" id="e-bought">${no || c.t('Here stands the day the purchase turns 365 days old.', 'Aqui fica o dia em que a compra faz 365 dias.')}</p>${facts([[c.t('Next birthday', 'Próximo aniversário'), '<span aria-hidden="true">–</span>', 'is-none']])}`;
      return;
    }
    const a = answerOf(c, d, today);
    out.innerHTML = a.html;
    edge = ruler($('.ruler', out), a.age);
  };
  /* the place is as tall as the tallest answer from the start, so nothing under it moves when one comes */
  const hold = () => {
    const probe = document.createElement('div');
    probe.className = 'calc-out is-probe';
    probe.style.width = out.clientWidth + 'px';
    out.after(probe);
    const tall = ['2023-09-30', '2024-01-03', POC.addDays(today, 60), input.value].filter(isDay).map((d) => { probe.innerHTML = answerOf(c, d, today).html; return [probe.offsetHeight, $('.field', probe).offsetHeight]; });
    probe.remove();
    out.style.minHeight = Math.max(...tall.map((x) => x[0])) + 'px';
    out.style.setProperty('--field', Math.max(...tall.map((x) => x[1])) + 'px');
  };
  tell();
  hold();
  const wide = onResize(out, hold);
  document.fonts.ready.then(() => out.isConnected && hold());
  /* between two digits a typed date is for a moment empty, or in the year 2, 20 and 201: that is no answer yet */
  let digit = false;
  input.addEventListener('keydown', (e) => { digit = /^\d$/.test(e.key); });
  const heard = () => { clearTimeout(typing); if (digit && !(isDay(input.value) && input.value >= '1000')) typing = setTimeout(tell, 900); else tell(); };
  input.addEventListener('input', heard);
  input.addEventListener('change', heard);
  input.addEventListener('blur', tell);
  inWords(c, input);
  out.addEventListener('click', (e) => { if (e.target.closest('[data-days]')) $('.calc-do .quiet', out).textContent = c.t('It is in your downloads. Opening it adds it to the calendar.', 'Está nos ficheiros descarregados. Ao abrir, passa para o calendário.'); });
  return [{ destroy: () => { clearTimeout(typing); wide(); edge?.destroy(); } }];
}

/* ---------- What to keep ---------- */
/** The list: [heading, [[what, why], ...]]. The reasons are facts of docs/JURISDICTIONS.md §7.6 and packages/content/jurisdictions/pt.json; each group names its own. */
const keepGroups = (c) => [
  /* lotRuleText (oldest first, separately at each platform); reporting (Anexo G Quadro 18A asks for the country of the counterparty);
     who that is on an order book: "Not established", docs/research/legal-rework-2026-12.md, row 16 */
  [c.t('From each exchange', 'De cada corretora'), [
    [c.t('The whole history, from the first day', 'O histórico completo, desde o primeiro dia'), c.t('A sale takes the oldest purchases first, so the early years count too.', 'Uma venda leva primeiro as compras mais antigas: os primeiros anos também contam.')],
    [c.t('As a CSV file, if there is one', 'Em ficheiro CSV, se houver'), c.t('A program can read it. A PDF or a screenshot has to be copied by hand.', 'Um programa consegue lê-lo. Um PDF ou uma captura de ecrã têm de ser copiados à mão.')],
    [c.t('Also from exchanges no longer used', 'Também das corretoras que já não se usam'), c.t('And before an account is closed: afterwards there may be no way in.', 'E antes de fechar uma conta: depois pode não haver como entrar.')],
    [c.t('The name and country of the company behind it', 'O nome e o país da empresa'), c.t('The tax return asks for the country of the other side of a sale. No text we read says who that is on an exchange.', 'A declaração pede o país da outra parte numa venda. Nenhum texto que lemos diz quem é essa parte numa corretora.')],
  ]],
  /* holdingRuleText; allowances (fees); lotRuleText */
  [c.t('For each purchase', 'De cada compra'), [
    [c.t('The day', 'O dia'), c.t('The 365 days are counted from it.', 'É a partir dele que se contam os 365 dias.')],
    [c.t('What was paid, in euros', 'O que foi pago, em euros'), c.t('A gain or a loss is measured against it.', 'É com esse valor que se calcula o ganho ou a perda.')],
    [c.t('The fee', 'A comissão'), c.t('It can be deducted when it was necessary and really paid.', 'Pode abater-se quando foi necessária e efetivamente suportada.')],
    [c.t('The units', 'As unidades'), c.t('A sale may take only part of a purchase.', 'Uma venda pode levar só uma parte da compra.')],
    [c.t('The exchange or the wallet', 'A corretora ou a carteira'), c.t('At each exchange the oldest go first, separately from the others.', 'Em cada corretora saem primeiro as mais antigas, em separado das outras.')],
  ]],
  /* holdingRuleConditions (an exempt sale is declared, Anexo G1); card.taxableEvents, spending */
  [c.t('For each sale', 'De cada venda'), [
    [c.t('The day, the euros received, the fee, the units, and the place', 'O dia, os euros recebidos, a comissão, as unidades e o sítio'), c.t('Also after 365 days: a sale that is not taxed is still declared, in Anexo\u00a0G1.', 'Também depois dos 365 dias: uma venda que não paga IRS declara-se na mesma, no Anexo\u00a0G1.')],
    [c.t('Whatever was paid for with crypto', 'O que foi pago com cripto'), c.t('Paying with crypto is taxed like a sale. Keep the day and the value in euros.', 'Pagar com cripto conta como uma venda. Guardar o dia e o valor em euros.')],
  ]],
  /* card.taxableEvents, own-wallet-transfer */
  [c.t('For each transfer to a wallet or another exchange', 'De cada transferência para uma carteira ou outra corretora'), [
    [c.t('The day, the units, and from where to where', 'O dia, as unidades, de onde e para onde'), c.t('Between places of the same person it is not a sale. Without a note, it looks like one.', 'Entre sítios da mesma pessoa não é uma venda. Sem registo, parece uma.')],
    [c.t('The network fee', 'A taxa de rede'), c.t('It is often paid in coins, so fewer arrive than left.', 'Muitas vezes paga-se em moedas: chegam menos do que saíram.')],
  ]],
  /* card.taxableEvents, crypto-to-crypto; holdingRuleConditions (the days before a swap are unsettled) */
  [c.t('For each swap of one coin for another', 'De cada troca de uma moeda por outra'), [
    [c.t('What went out and what came in, with the units', 'O que saiu e o que entrou, com as unidades'), c.t('As a rule no tax is due that day: the coin received takes over the cost of the one given.', 'Em regra não se paga IRS nesse dia: a moeda recebida fica com o custo da que foi entregue.')],
    [c.t('The day and the value in euros', 'O dia e o valor em euros'), c.t('The law does not say whether the days before the swap still count.', 'A lei não diz se os dias anteriores à troca continuam a contar.')],
  ]],
  /* card.taxableEvents, staking-or-airdrop */
  [c.t('For coins that were not bought', 'De moedas que não foram compradas'), [
    [c.t('The day, the units, the value in euros, and where they came from', 'O dia, as unidades, o valor em euros e a origem'), c.t('Staking, rewards, and gifts have rules of their own.', 'Staking, recompensas e ofertas têm regras próprias.')],
  ]],
];
function keepList(c, page) {
  const row = ([what, why], id) => `<li><label class="tickrow" for="${id}"><input type="checkbox" id="${id}" autocomplete="off"><span class="tick-box">${icon('check', 18, 2.6)}</span><span><b>${what}</b><span class="quiet">${why}</span></span></label></li>`;
  const ends = c.app === 'open'
    ? `<p class="tool-soon">${c.t('With the files saved, a record can begin with them.', 'Com os ficheiros guardados, o registo pode começar por eles.')}</p><p class="keep-go"><a class="btn" href="${c.href('import')}">${c.t('Import a file', 'Importar um ficheiro')}</a><a class="btn is-plain" href="${c.href('add')}">${c.t('Add a purchase', 'Adicionar uma compra')}</a></p>`
    : `<p class="tool-soon">${c.t(`The app opens on ${c.f.date(APP_DAY)}. It will read the files that Kraken and Trade Republic export. From anywhere else, the day and what was paid are enough to begin.`, `A aplicação abre a ${c.f.date(APP_DAY)}. Vai ler os ficheiros que a Kraken e a Trade Republic exportam. Dos outros sítios, bastam o dia e o que foi pago para começar.`)}</p>`;
  page.innerHTML = sitePageHTML(c, { cls: 'is-keep', title: c.t('What to keep for crypto tax', 'O que guardar para o IRS da cripto'), date: readOn(c),
    lead: c.t('First, a file with the whole history from each exchange. Most of the rest of this list is already in it.', 'Primeiro, um ficheiro com o histórico completo de cada corretora. Quase tudo o resto desta lista já vem nele.'),
    body: `${keepGroups(c).map(([name, rows], i) => `<section class="keep-group" aria-labelledby="k-${i}"><h2 id="k-${i}">${name}</h2><ul class="ticks">${rows.map((r, j) => row(r, `k-${i}-${j}`)).join('')}</ul></section>`).join('')}
      <p class="keep-note quiet">${c.t('The ticks are not saved: they last until this page is closed. The list also prints, on two sheets.', 'As marcas não ficam guardadas: duram até esta página ser fechada. A lista também se imprime, em duas folhas.')}</p>
      <div class="keep-end">${ends}${nextHTML(c.t(`${to(c, 'calculator', 'The calculator')} tells the day each purchase turns 365 days old, and ${to(c, 'guide', 'the guide')} what is taxed and what is declared.`, `${to(c, 'calculator', 'A calculadora')} diz o dia em que cada compra faz 365 dias, e ${to(c, 'guide', 'o guia')} o que paga IRS e o que se declara.`))}</div>${askedHTML(c)}` });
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
/** The one section written whole. The rule in its approved words is c.w.rule (docs/LEGAL.md §4); its last paragraph on the sale loses the sentence about our own record. */
function days365HTML(c) {
  const [conditions, declared, outside, order] = c.w.rule.full, s = sourcesOf(c), h = (en, pt) => `<h3>${c.t(en, pt)}</h3>`, a = (i, words) => `<a href="${s[i][0]}">${words}</a>`;
  return `<p>${c.w.rule.plain}</p>
    <blockquote lang="pt-PT">«São excluídos os ganhos obtidos, bem como as perdas incorridas, […] detidos por um período igual ou superior a 365 dias.»</blockquote>
    <p>${c.t(`${a(0, 'IRS Code, article 10(22)')}: gains, and losses too, are left out when the crypto was held for 365 days or more.`, `${a(0, 'Código do IRS, artigo 10.º, n.º\u00a022')}.`)}</p>
    ${h('The conditions', 'As condições')}<p>${conditions}</p><p>${outside}</p>
    ${h('A sale that is not taxed is still declared', 'Uma venda sem IRS também se declara')}<p>${declared}</p>
    ${h('How the days are counted', 'Como se contam os dias')}${countHTML(c)}
    <p>${c.t(`For any other day, there is ${to(c, 'calculator', 'the 365-day calculator')}.`, `Para qualquer outro dia, há ${to(c, 'calculator', 'a calculadora dos 365 dias')}.`)}</p>
    ${h('Purchases from before 2023', 'Compras anteriores a 2023')}<p>${c.t(`The rule began on ${c.f.date('2023-01-01')}, and the time held before that day counts (${a(4, 'ruling 29052')}).`, `A regra começou a ${c.f.date('2023-01-01')}, e o tempo de detenção anterior a esse dia também conta (${a(4, 'informação vinculativa 29052')}).`)}</p>
    ${h('Several purchases, one sale', 'Várias compras, uma venda')}<p>${order.split(/ (?=The record treats|O registo trata)/)[0]}</p>
    ${h('A swap just before the sale', 'Uma troca mesmo antes da venda')}<p>${c.t(`On ${c.f.date('2025-10-31')} the tax authority answered one taxpayer: a coin held for 365 days or more, swapped into USDC and sold for euros at once, stays outside the tax (${a(5, 'ruling 28969')}). It answers that case, and no other.`, `A ${c.f.date('2025-10-31')} a Autoridade Tributária respondeu a um contribuinte: uma moeda detida por 365 dias ou mais, trocada por USDC e logo vendida em euros, continua excluída de tributação (${a(5, 'informação vinculativa 28969')}). Responde a esse caso, e a mais nenhum.`)}</p>`;
}
/** Every heading of the finished guide, in the order a reader needs them: [id, heading, its text, or in square brackets what it will answer]. */
const guideParts = (c) => {
  const later = (en, pt) => `<p><span class="blank-name">[${c.t('To be written in February, with its sources', 'A escrever em fevereiro, com as fontes')}: ${c.t(en, pt)}]</span></p>`;
  return [
    ['g-days', c.t('The 365 days', 'Os 365 dias'), days365HTML(c)],
    ['g-rate', c.t('What is taxed, and at what rate', 'O que paga IRS, e a que taxa'), later('gains before 365 days, the 28% rate, and the choice to add them to other income', 'os ganhos antes dos 365 dias, a taxa de 28 % e a opção pelo englobamento')],
    ['g-sale', c.t('What counts as a sale', 'O que conta como venda'), later('selling for euros, paying with crypto, and moving coins between one’s own places', 'vender por euros, pagar com cripto e transferir entre sítios próprios')],
    ['g-swap', c.t('Swapping one coin for another', 'Trocar uma moeda por outra'), later('why the tax waits, and what happens to the cost and to the days', 'porque é que o imposto fica para depois, e o que acontece ao custo e aos dias')],
    ['g-order', c.t('Which purchases a sale takes', 'Que compras saem numa venda'), later('the oldest first, at each exchange, with an example', 'as mais antigas primeiro, em cada corretora, com um exemplo')],
    ['g-loss', c.t('Losses', 'Perdas'), later('against which gains they count, and for how many years', 'a que ganhos se abatem, e durante quantos anos')],
    ['g-form', c.t('What is declared, and in which annex', 'O que se declara, e em que anexo'), later('Anexo\u00a0G, Anexo\u00a0G1 and Anexo\u00a0J, and the days of the filing season', 'Anexo\u00a0G, Anexo\u00a0G1 e Anexo\u00a0J, e os dias da entrega')],
    ['g-other', c.t('Staking, rewards, and gifts', 'Staking, recompensas e ofertas'), later('coins that were not bought', 'as moedas que não foram compradas')],
    ['g-move', c.t('Moving abroad', 'Ir viver para fora'), later('what losing tax residence in Portugal does', 'o que faz a perda da residência fiscal em Portugal')],
    ['g-open', c.t('What the law does not say', 'O que a lei não diz'), later('the open questions, each with what was read', 'as perguntas em aberto, cada uma com o que se leu')],
    ['g-from', c.t('Sources', 'Fontes'), `<ul class="sources">${sourcesOf(c).map(([url, name]) => `<li><a href="${url}">${name}</a></li>`).join('')}</ul><p>${c.t(`All read on ${c.f.date(RULE_READ)}, on the site of the tax authority, in Portuguese.`, `Todas lidas a ${c.f.date(RULE_READ)}, no Portal das Finanças.`)}</p>`],
  ];
};
function guide(c, page) {
  const parts = guideParts(c);
  page.innerHTML = sitePageHTML(c, { cls: 'is-guide', title: c.t('Is crypto taxed in Portugal?', 'A cripto paga IRS em Portugal?'), date: readOn(c), index: parts.map(([id, name]) => [id, name]),
    lead: c.t('Yes, when it is sold at a gain before it turns 365 days old. From then on the gain is not taxed, with conditions.', 'Sim, quando é vendida com ganho antes de fazer 365 dias. A partir daí o ganho não paga IRS, com condições.'),
    body: `<div class="text"><p>${c.t('This is general information about the law, not an answer to anybody’s own case. That question is for a certified accountant (contabilista certificado) or the tax authority (Autoridade Tributária e Aduaneira).', 'Isto é informação geral sobre a lei, não a resposta a um caso concreto. Essa pergunta é para um contabilista certificado ou para a Autoridade Tributária e Aduaneira.')}</p>
      ${parts.map(([id, name, text]) => `<section aria-labelledby="${id}"><h2 id="${id}">${name}</h2>${text}</section>`).join('')}</div>
      <div class="guide-end">${nextHTML(c.t(`Before the tax return: ${to(c, 'keep', 'what to keep')} from each exchange, and ${to(c, 'calculator', 'the calculator')} for the day of each purchase.`, `Antes da declaração: ${to(c, 'keep', 'o que guardar')} de cada corretora, e ${to(c, 'calculator', 'a calculadora')} para o dia de cada compra.`))}</div>${askedHTML(c)}` });
  return [];
}

/* ---------- the two answers ---------- */
/** c.arg says which answer it was: yes or no. The question stands on the Portuguese pages only, so its answers are Portuguese whatever the site speaks. */
function answerPage(c, page) {
  const p = { ...c, lang: 'pt', t: (_, pt) => pt, w: POC.words.pt };
  page.innerHTML = sitePageHTML(p, { cls: 'is-answer', title: 'Obrigado', lead: `Contámos um ${c.arg === 'no' ? 'não' : 'sim'}, sem saber de quem é. Ajuda a decidir se o registo passa um dia a aceitar também ações e ETFs.`,
    body: `<nav class="answer-back" aria-label="Voltar">${toolsOf(p).map(([screen, name]) => `<a href="${c.href(screen)}"><span>${name}</span>${icon('next', 18)}</a>`).join('')}</nav>` });
  page.firstElementChild.lang = 'pt-PT';
  return [];
}
