/* The pieces several screens share: the sentence that says where you stand, the line under the strip, rows, coins, dates, the table by year. */
const fig = (c, key, cents) => `<span data-figure="${key}">${c.amt(c.f.money(cents))}</span>`;
const chars = (html) => html.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').length;
/** A record is a month old on the same day of the next month, or on that month's last day: begun on 31 January, on 28 February. */
const chartFrom = (M) => POC.addMonths(M.since, 1);
const isYoung = (M) => M.today < chartFrom(M);

/* ---------- the first weeks: a few days of prices make no chart. The calendar of these days stands in its place, each purchase on its own day ---------- */
const ym = (d) => d.slice(0, 7);
/** December 2026; January and February 2026; December 2026 and January 2027. */
function monthsOf(c, M) {
  const a = M.since, b = M.today, y = (d) => c.t(' ', ' de ') + d.slice(0, 4);
  if (ym(a) === ym(b)) return c.f.month(b) + y(b);
  const and = ym(POC.addMonths(ym(a) + '-01', 1)) === ym(b) ? c.t(' and ', ' e ') : c.t(' to ', ' a ');
  return c.f.month(a) + (a.slice(0, 4) === b.slice(0, 4) ? '' : y(a)) + and + c.f.month(b) + y(b);
}
/** The weeks from the first purchase to the end of this one: one row at first, and a row more each Monday. "flat": to look at, nothing in it opens. */
function monthHTML(c, M, flat) {
  const one = ym(M.since) === ym(M.today), col = (d) => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const start = M.since, last = M.today, cells = [];
  for (let d = POC.addDays(start, -col(start)), end = POC.addDays(last, 6 - col(last)); d <= end; d = POC.addDays(d, 1)) {
    if (one && ym(d) !== ym(M.today)) { cells.push('<span></span>'); continue; }
    const ps = M.held.filter((p) => p.date === d), n = +d.slice(8), now = d === M.today;
    const face = n + (!one && (!cells.length || n === 1) ? `<small>${c.f.month(d, true)}</small>` : ''), cls = [ps.length && 'is-bought', now && 'is-now', d > M.today && 'is-later'].filter(Boolean).join(' ');
    const what = ps.map((p) => (p.unknown ? c.plain(c.f.about(p.units, p.coin)) : `${c.plain(c.f.money(p.paid))} ${c.t('of', 'de')} ${POC.name[p.coin]}`)).join(', '), today = now ? c.t(', today', ', hoje') : '';
    if (ps.length && !flat) cells.push(`<a class="${cls}" href="${ps.length > 1 ? c.href('holdings') : c.href('purchase', ps[0].id)}"${ps.length > 1 ? '' : ` data-open="${ps[0].id}"`} data-purchase="${ps[0].id}" aria-label="${c.f.date(d, { noYear: true })}${today}: ${what}">${face}</a>`);
    else if (ps.length || now) cells.push(`<span class="${cls}"${ps.length ? ` data-day="${ps[0].id}"` : ''}>${face}<span class="vh">${today}${what && ': ' + what}</span></span>`);
    else cells.push(`<span${cls ? ` class="${cls}"` : ''} aria-hidden="true">${face}</span>`);
  }
  const names = c.t(['M', 'T', 'W', 'T', 'F', 'S', 'S'], ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']);
  return `<div class="month-of">${names.map((x) => `<span class="wd" aria-hidden="true">${x}</span>`).join('')}${cells.join('')}</div>`;
}
/** The day of the stripe that a finger is on steps forward with it. */
const lightDay = (root, p) => { for (const e of $$('.month-of .is-bought', root)) e.classList.toggle('is-up', !!p && (e.dataset.purchase ?? e.dataset.day) === p.id); };
/** A phrase that a line never breaks. */
const nw = (text) => `<span class="nw">${text}</span>`;
/* ---------- hiding the amounts moves nothing: a sentence keeps the room it needs with them and without them ---------- */
const MASK = '<span class="amt" data-hidden></span>';
/** The same words in the other state. Where the figure would stand there is only room for one, so that no figure is left in the page. */
const roomOf = (x) => [...x.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ')].reduce((n, z) => n + (/[.,\s\u00a0\u202f]/.test(z) ? 0.35 : /[A-Z]/.test(z) ? 1.05 : 0.97), 0).toFixed(1);
const otherWay = (c) => (c.hidden ? { ...c, hidden: false, amt: (x = '') => `<span class="amt is-room" style="width:${roomOf(x)}ch"></span>` } : { ...c, hidden: true, amt: (x = '') => (/BTC|ETH/.test(x) ? MASK.replace('amt"', 'amt is-units"') : MASK) });
const held = (c, make) => `<span class="held"><span>${make(c)}</span><span class="held-other" aria-hidden="true">${make(otherWay(c))}</span></span>`;
/** The arrow at the end of every row that opens something. */
const opens = `<span class="row-go">${icon('next', 18, 2)}</span>`;
/** The range one has chosen goes along from Home to a coin and to the large chart; a record too short for it shows all of itself. */
const rangeOn = (M) => (rangesOf(M).includes(own.range) ? own.range : 'all');
const keepRange = (M) => ({ range: rangeOn(M), onRange: (k) => { own.range = k; } });
/** since January 2024: the month and its year stay together. */
const sinceOf = (c, d) => c.w.since(d).replace(/^(\S+) (.+)$/, (all, a, b) => `${a} ${nw(b)}`);

/* ---------- prices that are late, or that are missing: the record is read as far as they go, and what needs no price stands as it always does ---------- */
/** late: the newest close is days old. unpriced: no price has ever arrived. without: the coins that have none, and counted: the rest, alone. */
function pricedOf(c) {
  const { M } = c;
  if (c.state === 'older' && !M.empty) return { ...POC.app.modelWith({ asOf: POC.addDays(M.today, -7) }), late: true };
  if (c.state === 'noprices') return { ...M, unpriced: true };
  if (c.state === 'missing' && M.coins.length > 1) return { ...M, without: ['ETH'], counted: { ...POC.app.coinModel('BTC'), only: null } };
  return M;
}
/** A day of this year goes without its year. */
const dayOf = (c, M, d) => c.f.date(d, { noYear: d.slice(0, 4) === M.today.slice(0, 4) });

/* ---------- where you stand: a few words, one figure, one sentence. A finger turns them into another day, or into one purchase ---------- */
/** How much less or more, the one thing in a sentence that is bold. */
const differ = (c, diff, pct, hook = '') => `<b class="nw"><span${hook}>${c.amt(c.f.money(Math.abs(diff)))}</span> ${c.w.lessOrMore(diff)}</b> (${c.f.pct(pct, { sign: true })})`;
/** The sentence after the figure. `en` holds its verb and what follows the amount, `pt` the same; hidden amounts say no direction either. */
function clause(c, { diff, pct, put, en: [verb, tail], pt: [verbo, resto], past = false, rest = false, hook = '' }) {
  if (c.hidden) return c.t(`You ${verb} ${put}${tail}.`, `${Cap(verbo)} ${put}${resto}.`);
  const than = c.t(`the ${put} you ${verb}${tail}.`, `os ${put} que ${verbo}${resto}.`);
  if (rest) return `${c.t(past ? 'The rest was worth' : 'The rest is worth', past ? 'O resto valia' : 'O resto vale')} ${diff ? `${differ(c, diff, pct, hook)} ${c.t('than', 'do que')}` : c.t('exactly', 'exatamente')} ${than}`;
  return diff ? c.t(`${differ(c, diff, pct, hook)} than ${than}`, `${past ? 'Eram' : 'São'} ${differ(c, diff, pct, hook)} do que ${than}`) : `${c.t('Exactly', 'Exatamente')}${hook ? `<span${hook} class="vh"> ${c.f.money(0)}</span>` : ''} ${than}`;
}
/** Units whose cost nobody knows are in the value and in no amount beside it, so the sentence names them first and compares only the rest. */
const unknownSaid = (c, units, sep = c.t(' and ', ' e ')) => Object.keys(units).filter((k) => units[k]).map((k) => c.amt(c.f.about(units[k], k))).join(sep);
const costUnknown = (c, units) => c.t(`The cost of ${unknownSaid(c, units)} is not known.`, `Não se sabe quanto custaram ${unknownSaid(c, units)}.`);
/** Everything was sold: the words of the sale that sold the last of it. */
function standingSold(c, M) {
  const n = M.sales.length, to = `<a href="${c.href('transactions')}">${c.w.nav.transactions}</a>`, sold = n ? c.t(` and ${n === 1 ? '1 sale' : `${c.f.count(n)} sales`}`, ` e ${n === 1 ? '1 venda' : `${c.f.count(n)} vendas`}`) : '';
  return { a: c.t('Nothing is left to hold.', 'Já não tens cripto.'), v: c.t('Everything stays written down.', 'Fica tudo escrito.'), words: true, b: c.t(`${c.w.purchases(M.purchases.length)}${sold} ${sinceOf(c, M.since)}, all in ${to}.`, `${c.w.purchases(M.purchases.length)}${sold} ${sinceOf(c, M.since)}, tudo em ${to}.`) };
}
function standing(c, whole, flat) {
  if (!whole.held.length) return standingSold(c, whole);
  const M = whole.counted ?? whole, n = M.held.length, made = M.purchases.length, [p] = M.purchases, since = isYoung(M) ? '' : ' ' + sinceOf(c, M.since);
  const link = (text) => (flat ? text : `<a href="${M.only ? c.href('coin', M.only) : c.href('holdings')}" data-list>${text}</a>`), when = p.age.days ? ' ' + nw(c.t(`on ${c.f.date(p.date)}`, `a ${c.f.date(p.date)}`)) : c.t(' today', ' hoje');
  const known = n - M.unknownCount, blank = M.unknownCount ? costUnknown(c, M.unknownUnits) : '';
  const words = blank ? { en: ['have invested', known ? ` over ${link(c.w.purchases(known))}` : ''], pt: ['investiste', known ? ` em ${link(c.w.purchases(known))}` : ''] }
    : made === 1 ? { en: ['invested', when], pt: ['investiste', when] }
    : n === made ? { en: ['have invested', ` over ${link(c.w.purchases(n))}${since}`], pt: ['investiste', ` em ${link(c.w.purchases(n))}${since}`] }
    /* whole purchases were sold: the amount is that of the ones still here */
    : { en: ['have invested', ` in the ${link(n === 1 ? 'one purchase' : c.w.purchases(n))} you still hold, of ${c.f.count(made)} made${since}`], pt: ['investiste', ` ${n === 1 ? link('na única compra') : `nas ${link(c.w.purchases(n))}`} que ainda tens, das ${c.f.count(made)} feitas${since}`] };
  if (M.unpriced) return {
    a: c.t(`You ${words.en[0]}`, 'Investiste'),
    v: fig(c, 'invested', M.invested),
    b: [known && `${c.t(...[words.en, words.pt].map((x) => x[1].trim()))}.`, blank, M.only && c.state !== 'noprices' ? coinWaits(c, M.only, M) : waits(c, M)].filter(Boolean).join(' '),
  };
  const it = whole.without ? c.t(`Without ${POC.name[whole.without[0]]}, your crypto`, `Sem ${oCoin(whole.without[0])}, a tua cripto`) : M.only ? c.t(`Your ${POC.name[M.only]}`, M.only === 'BTC' ? 'A tua Bitcoin' : 'O teu Ether') : made === 1 ? c.t('Your first purchase', 'A tua primeira compra') : c.t('Your crypto', 'A tua cripto');
  return {
    /* the longest day of the year still keeps this to one line at 320 px, so nothing under it moves */
    a: M.late ? c.t(`Value at the close of ${nw(dayOf(c, M, M.asOf))}`, `Valor ao fecho de ${nw(dayOf(c, M, M.asOf))}`) : `${it} ${c.t('is worth', 'vale')}`,
    v: fig(c, 'value', M.value),
    b: [blank, known && clause(c, { diff: M.diff, pct: M.pct, put: fig(c, 'invested', M.invested), hook: ' data-figure="diff"', rest: !!blank, ...words }), whole.without && leftOut(c, whole.without[0]), M.late && newerWait(c)].filter(Boolean).join(' '),
  };
}

/** Any day before today, with what had been bought and not yet sold by then. */
function thatDay(c, M, s) {
  const here = (x) => !x.sold || x.sold > s.date, by = M.purchases.filter((p) => p.date <= s.date), then = by.filter((p) => p.usedUp > s.date || p.parts.some(here)), n = then.length;
  const a = c.t(`On ${c.f.date(s.date)} it was worth`, `A ${c.f.date(s.date)} valia`), v = c.amt(c.f.money(s.value));
  if (!n) return { a, v, b: c.t('Nothing was held that day.', 'Nesse dia já não tinhas cripto.') };
  const odd = then.filter((p) => p.unknown);
  if (odd.length) {
    const units = {}, k = n - odd.length;
    for (const p of odd) units[p.coin] = (units[p.coin] ?? 0) + p.parts.filter(here).reduce((m, x) => m + x.units, 0);
    const diff = s.value - s.invested - Object.keys(units).reduce((m, q) => m + POC.cents(units[q], POC.close(q, s.date)), 0);
    return { a, v, b: costUnknown(c, units) + (k ? ' ' + clause(c, { diff, pct: s.invested ? diff / s.invested : 0, put: c.amt(c.f.money(s.invested)), past: true, rest: true, en: ['had invested', ` over ${c.w.purchases(k)}`], pt: ['tinhas investido', ` em ${c.w.purchases(k)}`] }) : '') };
  }
  const words = M.purchases.length === 1 ? { en: ['had invested', ''], pt: ['tinhas investido', ''] }
    : by.length === 1 ? { en: ['had invested', ' with one purchase'], pt: ['tinhas investido', ' numa compra'] }
    : n === by.length ? { en: ['had invested', ` over ${c.w.purchases(n)}`], pt: ['tinhas investido', ` em ${c.w.purchases(n)}`] }
    : { en: ['had invested', ` in the ${c.w.purchases(n)} you still held`], pt: ['tinhas investido', ` nas ${c.w.purchases(n)} que ainda tinhas`] };
  const diff = s.value - s.invested;
  return { a, v, b: clause(c, { diff, pct: s.invested ? diff / s.invested : 0, put: c.amt(c.f.money(s.invested)), past: true, ...words }) };
}
const thisOne = (c, p) => (p.group ? {
  a: c.t(`${Cap(c.f.month(p.date))} ${p.date.slice(0, 4)}, held for`, `${Cap(c.f.month(p.date))} de ${p.date.slice(0, 4)}, contigo há`),
  v: c.f.time(p.date), age: true,
  b: c.t(`${c.w.purchases(p.group.length)}, ${c.amt(c.f.money(p.cost))} in all.`, `${c.w.purchases(p.group.length)}, ${c.amt(c.f.money(p.cost))} ao todo.`),
} : {
  a: p.age.days ? c.t(`${POC.name[p.coin]}, held for`, `${POC.name[p.coin]}, contigo há`) : c.t(`${POC.name[p.coin]}, bought`, `${POC.name[p.coin]}, comprada`),
  v: c.f.time(p.date), age: true,
  b: c.t(`Bought ${c.f.date(p.date)} for ${c.amt(c.f.money(p.paid))}.`, `Comprada a ${c.f.date(p.date)} por ${c.amt(c.f.money(p.paid))}.`) + (p.soldUnits ? c.t(' Part of it was sold.', ' Uma parte foi vendida.') : ''),
});
const sayHTML = (s) => `<p class="say-a">${s.a}</p><p class="say-v${s.age ? ' is-age' : ''}${s.words ? ' is-words' : ''}" style="--n:${chars(s.v)}"><span>${s.v}</span></p><p class="say-b tells">${s.b}</p>`;
/** Room for the longest sentence that a finger can bring up, with the amounts and without them, so that nothing below it ever moves: one of every length is tried. */
function roomIn(say, c, M, flat, days) {
  const kinds = new Map(), add = (html) => { const wide = html.replace(/>[^<]+/g, (x) => x.replace(/\d/g, '8')).replace(/^[^<]+/, (x) => x.replace(/\d/g, '8')); kinds.set(wide.replace(/<[^>]+>/g, '').replace(/[a-zç]+/gi, (x) => x.length), wide); };
  const P = M.counted ?? M, both = [c, otherWay(c)];
  if (days) P.series.forEach((s, i) => { if (i % 5 === 0 || i > P.series.length - 40 || s === P.high) both.forEach((x) => add(thatDay(x, P, s).b)); });
  M.held.forEach((p) => p.cost && both.forEach((x) => add(thisOne(x, p).b)));
  const probe = document.createElement('div');
  probe.className = 'say-b tells is-probe';
  probe.innerHTML = [standing(c, M, true).b, standing(otherWay(c), M, true).b, ...kinds.values()].map((x) => `<p>${x.replace(/ data-figure="\w+"/g, '')}</p>`).join('');
  say.append(probe);
  say.style.setProperty('--room', Math.max(...[...probe.children].map((x) => x.offsetHeight)) + 'px');
  probe.remove();
}
/* the same, for ears */
const dayAloud = (c, s) => `${c.f.date(s.date)}. ${c.w.invested} ${c.plain(c.f.money(s.invested))}. ${c.w.value} ${c.plain(c.f.money(s.value))}.`;
const oneAloud = (c, p) => p.group ? `${c.f.month(p.date)} ${p.date.slice(0, 4)}. ${c.w.purchases(p.group.length)}. ${c.f.time(p.date)}. ${c.plain(c.f.money(p.cost))}.` : `${POC.name[p.coin]}. ${c.f.time(p.date)}. ${c.t('Bought', 'Comprada a')} ${c.f.date(p.date)}, ${c.plain(c.f.money(p.paid))}.`;

/** The same words for another record than the one that is open: a sample has its own today. */
const of = (c, M) => (M === c.M ? c : { ...c, M, f: { ...c.f, time: (from, to) => c.f.time(from, to ?? M.today) } });

/* ---------- under the strip: how old the purchases are, and what the strip is ---------- */
/** Every purchase ever made, and how many of them are left once some were sold: 205 purchases since November 2015, 182 still held. */
const countOf = (c, M) => {
  const made = `${c.w.purchases(M.purchases.length)} ${nw(isYoung(M) ? c.t('since', 'desde') + ' ' + c.f.date(M.since) : c.w.since(M.since))}`, left = c.f.count(M.held.length);
  return M.held.length === M.purchases.length ? `${made}.` : `<span class="nw">${made},</span> <span class="nw">${c.t(`${left} still held.`, `${left} ainda contigo.`)}</span>`;
};
/** Numbers in words, for purchases: in Portuguese a purchase is a she. */
const count = (c, n) => (c.lang === 'pt' ? { 1: 'uma', 2: 'duas' }[n] : 0) || c.w.number(n);
/** How long the purchases have been held, one sentence that stands there every day. Its second half needs some, and not all, to be a year old. */
function ageLine(c, M) {
  const { held: all } = M, [first] = all;
  if (!first) return '';
  const age = c.f.time(first.date, M.today), one = all.length === 1, grown = all.filter((p) => p.age.years > 0).length;
  const oldest = first.date === M.today ? (one ? c.t('Your purchase is from today.', 'A tua compra é de hoje.') : c.t('All of them are from today.', 'São todas de hoje.'))
    : one ? c.t(`Your purchase is ${age} old.`, `A tua compra tem ${age}.`) : c.t(`The oldest purchase is ${age} old.`, `A compra mais antiga tem ${age}.`);
  const some = grown > 1 && grown < all.length ? c.t(` ${nw(`${c.f.count(grown)} of the ${c.f.count(all.length)}`)} are at least a year old.`, ` ${nw(`${c.f.count(grown)} das ${c.f.count(all.length)}`)} já fizeram um ano.`) : '';
  return `<p class="is-day">${oldest}${some}</p>`;
}
const keyHTML = (c, flat) => `<p class="key">${c.M.held.length > CROWD ? c.t('A stripe for each month: wider for more money, deeper for longer held.', 'Uma risca por mês: mais dinheiro, mais larga; mais tempo, mais escura.') : c.t('A stripe for each purchase: wider for more money, deeper for longer held.', 'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.')}${flat ? '' : ` <a href="${c.href('marks')}">${c.t('What the colours say', 'O que dizem as cores')}</a>`}</p>`;
/** The line keeps the height it has at rest, whatever a finger puts into it. */
const holdLine = (line) => { const now = () => { line.style.minHeight = ''; line.style.minHeight = line.offsetHeight + 'px'; }; now(); document.fonts.ready.then(() => line.isConnected && !line.querySelector(':scope > .link') && now()); };
/** The purchases that have no stripe, because nothing is known to be paid for them, and those whose stripe would be thinner than a dot. */
function unseenLine(c, M, small) {
  const all = M.held.length, none = M.held.filter((p) => !p.cost), n = none.length, blank = none.filter((p) => p.unknown).length;
  const said = !n ? '' : c.t(`${n === all ? (n === 1 ? 'It is' : 'They are') : `${c.f.count(n)} of the ${c.f.count(all)} ${n === 1 ? 'is' : 'are'}`} not on the strip: `, `${n === all ? (n === 1 ? 'Não aparece' : 'Não aparecem') : `${c.f.count(n)} das ${c.f.count(all)} ${n === 1 ? 'não aparece' : 'não aparecem'}`} na faixa: `)
    + (!blank ? c.t(`nothing was paid for ${n === 1 ? 'it' : 'them'}.`, `não pagaste nada por ${n === 1 ? 'ela' : 'elas'}.`) : blank === n ? c.t('the record does not say how much was paid.', `o registo não diz quanto ${n === 1 ? 'custou' : 'custaram'}.`) : c.t('nothing was paid for them, or the record does not say how much.', 'não pagaste nada por elas, ou o registo não diz quanto.'));
  const thin = small ? c.t(`${c.w.purchases(small)} ${small === 1 ? 'is' : 'are'} too small beside the others to be seen.`, `${c.w.purchases(small)} ${small === 1 ? 'é demasiado pequena, ao lado das outras, para se ver.' : 'são demasiado pequenas, ao lado das outras, para se verem.'}`) : '';
  return said || thin ? `<p class="key is-unseen">${[said, thin].filter(Boolean).join(' ')}</p>` : '';
}
const openLine = (c, p) => p.group ? `<a class="link" href="${c.href('holdings')}" data-month="${p.date.slice(0, 7)}">${c.t(`Open ${c.f.month(p.date)} ${p.date.slice(0, 4)}`, `Abrir ${c.f.month(p.date)} de ${p.date.slice(0, 4)}`)}</a>` : `<a class="link" href="${c.href('purchase', p.id)}" data-open="${p.id}">${c.t('Open this purchase', 'Abrir esta compra')}</a>`;

/* ---------- a purchase as a row: a band as long as it has been held, its age, its date, what was paid ---------- */
const exactYears = (a) => a.years + a.rest / 365.25;
/** The same ruler as on the purchase's own page: a cut from below for every whole year, deeper at five and ten. */
const bandHTML = (age, perYear, { h = 14 } = {}) => {
  const w = Math.max(2, snap(exactYears(age) * perYear)), thin = perYear < 12 ? 1 : 1.5;
  let cut = '';
  for (let n = 1; n <= age.years; n++) { const x = snap(n * perYear), deep = n % 5 ? 0.38 : 0.7; if (x < w - 1) cut += `M${n2(x - thin)} ${h}v${n2(-h * deep)}h${thin}V${h}Z`; }
  return `<span class="band ${tone(age.years)}" style="width:${n2(w)}px;height:${h}px"><svg width="${n2(w)}" height="${h}" viewBox="0 0 ${n2(w)} ${h}" aria-hidden="true"><rect width="${n2(w)}" height="${h}"/><path d="${cut}"/></svg></span>`;
};
function rowHTML(c, p, perYear) {
  const later = c.rule && !p.past365 ? `<span class="row-365"><span class="row-l">${c.t('365 days:', '365 dias:')} </span>${c.f.date(p.day365, { short: true })}</span>` : '';
  return `<li><a class="row${p.isNew ? ' is-new' : ''}" href="${c.href('purchase', p.id)}" data-purchase="${p.id}" data-open="${p.id}">
    <span class="row-band">${bandHTML(p.age, perYear)}</span>
    <span class="row-age">${Cap(c.f.time(p.date))}</span><span class="row-date">${c.f.date(p.date, { short: true })}</span>${later}
    ${p.unknown ? `<span class="row-paid is-unsaid">${costText(c)}</span>` : `<span class="row-paid t">${c.amt(c.f.money(p.cost))}</span>`}<span class="row-units t">${c.amt(c.f.units(p.heldUnits, p.coin))}</span>${opens}</a></li>`;
}

/** A day that exists, written as a date field hands it over. A browser without date fields hands over whatever stands there. */
const isDay = (s) => { const t = Date.parse(s + 'T00:00Z'); return /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(s); };
/**
 * A date field says its day in words, as everything else here does. The browser's own field, with its 03/12/2026, stays underneath
 * for the tap, the wheel, the keys and for ears, and is seen while a keyboard is at work in it.
 */
function inWords(c, input, short = false) {
  const say = document.createElement('span');
  say.className = 'in-words';
  say.setAttribute('aria-hidden', 'true');
  input.after(say);
  const tell = () => { const d = isDay(input.value) && input.value; say.textContent = d ? c.f.date(d, { short }) : ''; if (say.scrollWidth > say.clientWidth + 1) say.textContent = c.f.date(d, { short: true }); };
  for (const kind of ['input', 'change', 'blur']) input.addEventListener(kind, tell);
  tell();
  document.fonts.ready.then(() => input.isConnected && tell());
}

/* ---------- coins ---------- */
/** A day ahead and what it brings; the whole row opens it. */
const aheadHTML = (c, day, text, href, id = '') => `<li><a class="ahead" href="${href}"${id ? ` data-open="${id}"` : ''}><b class="nw">${day}</b><span>${text}</span>${icon('next', 20, 2)}</a></li>`;
/** What a coin is worth, or in a quiet word that it has no price; when none has, the sentence above has said so once for all of them. */
const coinValue = (c, M, k) => (M.unpriced ? '' : M.without?.includes(k.coin) ? `<span class="coin-value is-unsaid">${noPriceText(c)}</span>` : `<span class="coin-value t">${c.amt(c.f.money(k.value))}</span>`);
const coinsHTML = (c, M) => (!M.coins.length ? '' : `<section class="coins" aria-labelledby="h-coins"><h2 id="h-coins">${c.t('What you hold', 'O que tens')}</h2>
  <ul>${M.coins.map((k) => `<li><a class="coin" href="${c.href('coin', k.coin)}"><span class="coin-name">${POC.name[k.coin]}</span>${coinValue(c, M, k)}<span class="coin-units t">${c.amt(c.f.units(k.units, k.coin))}</span>${icon('next', 20, 2)}</a></li>`).join('')}</ul>
  <p class="quiet">${c.t('The units only move when you do.', 'As unidades só mudam quando lhes mexes.')}</p></section>`);

/* ---------- what is due ---------- */
const planAmount = (c, M) => c.amt(c.f.money(M.plan.euros * 100, { round: true }));
function dueHTML(c, M) {
  const lines = [];
  if (M.plan?.due) {
    const all = c.w.buyDay(planAmount(c, M), POC.name[M.plan.coin]), ask = c.t('Bought it?', 'Se já compraste,'), cut = all.lastIndexOf(c.t('Add the purchase.', 'adiciona a compra.'));
    lines.push(`<p>${all.slice(0, cut).replace(ask, nw(ask))}<a class="ask" href="${c.href('add')}">${all.slice(cut)}</a></p>`);
  }
  /* no change is invented: its day and its sentence are blanks that can be seen, as on the site's pages */
  const of = c.w.ofCountry[c.country], blank = (x) => `<span class="blank-name">[${x}]</span>`;
  if (c.state === 'rulechange' && of) lines.push(`<p>${c.t(`The tax rule ${of} changed on ${blank('day')}: ${blank('one sentence from the country’s profile')}.`, `A regra fiscal ${of} mudou a ${blank('dia')}: ${blank('uma frase do perfil do país')}.`)}${hasRule(c) ? c.t(' The dates here already follow it.', ' As datas aqui já a seguem.') : ''} <button type="button" class="link is-small" data-act="state:">${c.w.close}</button></p>`);
  return lines.length ? `<section class="due">${lines.join('')}</section>` : '';
}
const nextBuyDay = (M) => { let d = M.today.slice(0, 8) + String(M.plan.day).padStart(2, '0'); if (d <= M.today) d = POC.addMonths(d, 1); return d; };
function datesHTML(c, M) {
  if (!M.plan) return '';
  const d = nextBuyDay(M);
  return `<section class="dates" aria-labelledby="h-dates"><h2 id="h-dates">${c.t('Next buy day', 'Próximo dia de compra')}</h2><ul>${aheadHTML(c, c.f.date(d, { short: true, noYear: d.slice(0, 4) === M.today.slice(0, 4) }), c.t(`${planAmount(c, M)} ${nw(`of ${POC.name[M.plan.coin]}.`)}`, `${planAmount(c, M)} ${nw(`de ${POC.name[M.plan.coin]}.`)}`), c.href('plan'), '')}</ul><a class="link is-small" href="${c.href('calendar')}">${c.t('Add to calendar', 'Adicionar ao calendário')}</a></section>`;
}

/* ---------- by year of purchase: for a long record the better picture ---------- */
/** Every year of which something is held, one without a cost too: only so do the rows add up to the headline. */
const yearsHeld = (M) => M.years.filter((y) => y.stillHeld);
function yearsHTML(c, M, { id = '' } = {}) {
  const list = yearsHeld(M), now = M.late ? c.w.value : c.t('Value today', 'Valor hoje');
  if (!list.length) return '';
  const cells = (put, value) => `<td data-th="${c.w.invested}">${put}</td><td data-th="${now}">${c.amt(c.f.money(value))}</td>`;
  const row = (y) => { const p = M.held.find((q) => q.year === y.year); return `<tr><th scope="row"><i class="${tone(p.age.years)}"></i>${y.year}</th>${cells(y.unknownCount === y.stillHeld ? unsaidHTML(c.t('not known', 'não se sabe')) : c.amt(c.f.money(y.cost)), y.value)}</tr>`; };
  return `<div class="years-in"><table class="years t" data-table${id ? ` id="${id}"` : ''}><caption class="vh">${M.late ? c.t('Invested and value, by the year of purchase', 'Investido e valor, por ano de compra') : c.t('Invested and value today, by the year of purchase', 'Investido e valor de hoje, por ano de compra')}</caption>
    <thead><tr><th scope="col">${c.t('Year', 'Ano')}</th><th scope="col">${c.w.invested}</th><th scope="col">${now}</th></tr></thead>
    <tbody>${list.map(row).join('')}</tbody><tfoot><tr><th scope="row">${c.t('All', 'Tudo')}</th>${cells(M.invested || !M.unknownCount ? c.amt(c.f.money(M.invested)) : unsaidHTML(c.t('not known', 'não se sabe')), M.value)}</tr></tfoot></table>${M.unknownCount && M.unknownCount < M.held.length ? `<p class="quiet years-note">${unknownInYears(c, M)}</p>` : ''}</div>`;
}
/** The last row sets a value that counts units of unknown cost beside an amount that cannot. */
function unknownInYears(c, M) {
  const u = unknownSaid(c, M.unknownUnits), v = c.amt(c.f.money(M.coins.reduce((n, k) => n + Math.round((k.unknownUnits / 1e8) * k.price * 100), 0)));
  return M.late ? c.t(`The value includes ${u} of unknown cost, worth ${v}. Invested does not.`, `O valor inclui ${u} de custo desconhecido, que valem ${v}. O Investido não.`)
    : c.t(`The value includes ${u} of unknown cost, worth ${v} today. Invested does not.`, `O valor inclui ${u} de custo desconhecido, que valem hoje ${v}. O Investido não.`);
}

/* ---------- the chart with its ranges ---------- */
const rangesHTML = (c, M, on = 'all') => { const list = rangesOf(M); return list.length > 1 ? `<div class="choice ranges" role="group" aria-label="${c.t('How far back', 'Desde quando')}">${list.map((k) => `<button type="button" data-range="${k}" aria-pressed="${k === on}">${c.w.ranges[k]}</button>`).join('')}</div>` : ''; };

/**
 * Where you stand, the strip and the chart, wired to one another. Home, the first visit's sample and the landing page
 * all use this one. `root` holds .say, .strip-host, .line and (after the first month) .chart-host with .ranges.
 */
function mountPicture(c0, M, root, o = {}) {
  const c = of(c0, M), flat = !!o.sample, P = M.counted ?? M;
  const say = $('.say', root), line = $('.line', root), at = $('.strip-host', root), where = $('.chart-host', root), parts = [];
  /* at rest the line under the strip says how old the purchases are and explains the strip; without a strip only the age is left of it. A sample keeps the approved words */
  const under = () => { if (line) line.innerHTML = ageLine(c, M) + (at ? (flat ? '' : unseenLine(c, M, strip?.small ?? 0)) + keyHTML(c, flat) : ''); };
  const rest = () => { say.innerHTML = sayHTML(standing(c, M, flat)); under(); };
  const fit = () => { roomIn(say, c, M, flat, !!where); if (line) holdLine(line); };
  let strip = null, chart = null;
  rest();
  fit();
  document.fonts.ready.then(() => say.isConnected && fit());
  if (at) {
    strip = mountStrip(at, { c, list: stripesOf(M), height: o.stripHeight ?? (() => (isWide() ? within(innerHeight * 0.155, 124, 180) : 106)), labels: o.labels ?? (isWide() ? 23 : 21), raise: o.raise,
      follow: { label: c.t('Your purchases, oldest first', 'As tuas compras, da mais antiga à mais recente'), link: line, say: (p) => oneAloud(c, p),
        show: (p) => { chart?.clear(); lightDay(root, p); say.innerHTML = sayHTML(thisOne(c, p)); if (line && !flat) line.innerHTML = openLine(c, p); },
        rest: () => { lightDay(root, null); rest(); }, open: flat ? null : (p) => (p.group ? openMonth(p.date.slice(0, 7)) : openPurchase(p.id)) } });
    parts.push(strip);
    /* only the strip knows which stripes are too thin to be drawn */
    if (strip.small) { under(); if (line) holdLine(line); }
  }
  parts.push({ destroy: onResize(say, () => { chart?.clear(); strip?.clear(); under(); fit(); }) });
  if (where) {
    /* the landing page says it once, in its own section; the example on the first visit has no other place for it */
    if (!flat || root.closest('.sample')) where.closest('section').insertAdjacentHTML('beforeend', creditHTML(c, M));
    chart = mountChart(where, { c, M: P, height: o.chartHeight ?? (() => 206), range: o.range, big: o.big, events: o.events,
      follow: { label: c.t('What your purchases have been worth, over time', 'Quanto têm valido as tuas compras, ao longo do tempo'), say: (s) => dayAloud(c, s),
        show: (s) => { say.innerHTML = sayHTML(thatDay(c, P, s)); strip?.veil(s.date); },
        rest: () => { strip?.veil(null); rest(); } } });
    parts.push(chart);
    for (const b of $$('[data-range]', root)) b.addEventListener('click', () => { for (const x of $$('[data-range]', root)) x.setAttribute('aria-pressed', x === b); chart.range(b.dataset.range); o.onRange?.(b.dataset.range); });
  }
  return { strip, chart, rest, destroy: () => parts.forEach((p) => p.destroy()) };
}
