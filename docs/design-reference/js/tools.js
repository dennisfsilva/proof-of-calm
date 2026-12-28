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
function keepList(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-keep', title: c.t('What to keep', 'O que guardar') });
  return [];
}

/* ---------- the guide ---------- */
function guide(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-guide', title: c.t('How Portugal taxes crypto', 'Como a cripto paga IRS em Portugal') });
  return [];
}

/* ---------- the two answers ---------- */
/** c.arg says which answer it was: yes or no. */
function answerPage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-answer', title: c.t('Thank you', 'Obrigado') });
  return [];
}
