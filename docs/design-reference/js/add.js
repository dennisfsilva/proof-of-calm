/* Add purchase: a page of its own on a phone, a panel beside the record on a desktop (formHTML in js/forms.js is the frame of every form). The form is the sentence that a purchase is, with its blanks still open:
   "I bought €250 of Bitcoin on 3 December 2026 at Trade Republic and got about 0.00460512 BTC". The strip stands above it, and the amount
   comes first and right under it, so that both are in sight above a phone's keyboard: as the amount is typed a new stripe opens and the
   others make room; an older date puts it in its place among them; on Save it fills with its colour, and the sentence is whole. */
const kindsHTML = (c, on) => `<div class="choice kinds" role="group" aria-label="${c.t('What to add', 'O que adicionar')}">${[['purchase', 'add'], ['sale', 'sale'], ['transfer', 'transfer']].map(([k, to]) => `<a class="kind" href="${c.href(to)}"${k === on ? ' aria-current="true"' : ''}>${c.w.kinds[k]}</a>`).join('')}</div>`;
const errorHTML = (k) => `<p class="error" id="e-${k}" role="alert"></p>`;
/* one blank: the word that leads to it, its label in small, the field */
const blankHTML = (k, word, label, more, field, cls = '', end = '') => `<div class="blank ${cls}"><span class="lead-in">${word}</span><div class="slot"><label for="${k}">${label}<span class="opt">${more ? `, ${more}` : ''}</span></label>${field}${end}</div></div>`;
const pickHTML = (id, list, on) => `<div class="input is-pick"><select id="${id}" name="${id}">${list.map(([v, n]) => `<option value="${v}"${v === on ? ' selected' : ''}>${n}</option>`).join('')}</select>${icon('down', 20, 2)}</div>`;
/* a figure and its sign stand together, as they are written: the field is as wide as what stands in it */
const hugIn = (form) => {
  for (const box of $$('.is-hug', form)) {
    const i = $('input', box), u = $('.unit', box), room = box.clientWidth - 30, wide = (n) => widthOf(i.value || i.placeholder, n, 'Besley', 650) + widthOf(u?.textContent ?? '', n, 'Besley', 650) + 8;
    /* the large figure gets smaller rather than leave its field */
    if (box.classList.contains('is-big')) { const w = wide(32); box.style.setProperty('--big', (w > room && room > 0 ? Math.max(17, Math.floor((32 * room) / w)) : 32) + 'px'); }
    const s = getComputedStyle(i);
    i.style.width = Math.ceil(widthOf(i.value || i.placeholder, parseFloat(s.fontSize), 'Besley', s.fontWeight) + 3) + 'px';
  }
};
/** The purchase that is being changed, as it stands in the record; none on Add. */
const editing = (c) => (c.screen === 'edit' ? c.lost ?? c.M.purchases.find((p) => p.id === c.arg) ?? c.M.purchases[0] : null);
const deleteHTML = (c, text) => `<div class="delete"><button type="button" class="link is-small" data-delete>${text}</button></div>`;

/* The first day with a close in packages/data/prices. The sample's own prices start later (POC.D.start). */
const FIRST_CLOSE = { BTC: '2013-09-10', ETH: '2015-08-07' };
/** Whoever cannot say what they paid is asked for the units: the sentence turns round, "I got 0.01 BTC of Bitcoin on … at …", and back. */
const costKnown = (row) => !row?.unknown;

function addHTML(c, back) {
  const { M } = c, row = editing(c), gone = !!row && c.state === 'gone', early = !row && c.state === 'early', on = row ? '' : coinHere(c), last = row ?? M.purchases.findLast((p) => !on || p.coin === on) ?? M.purchases.at(-1), plan = row || (on && M.plan?.coin !== on) ? null : M.plan;
  const places = [...new Set(M.purchases.map((p) => p.boughtAt).filter(Boolean))], pre = last ? { coin: on || (plan?.coin ?? last.coin), amount: row?.paid === 0 ? '0' : (c.hidden && !row) || (!plan && !last.paid) ? '' : c.f.money(plan ? plan.euros * 100 : last.paid).replace(/[€\s]/g, ''), place: plan?.place ?? last.boughtAt ?? '' } : { coin: 'BTC', amount: '', place: '' };
  /* the sale of Ether before there was a market for it: the usual purchase that is older than its coin's first close */
  if (early) Object.assign(pre, { coin: 'ETH', date: '2014-08-12', place: 'ethereum.org' });
  /* nobody forgets what they paid today: what was paid is forgotten of an old purchase */
  if (!row && c.state === 'nocost') Object.assign(pre, { date: '2017-03-12', place: '' });
  const sign = '<span class="unit" aria-hidden="true">€</span>';
  const error = errorHTML, blank = blankHTML;
  const amount = `<input id="amount" name="amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="${c.t('0.00', '0,00')}" value="${pre.amount}" aria-describedby="e-amount">`;
  return formHTML(c, {
    title: row ? c.t('Edit purchase', 'Editar compra') : addTitle(c, 'purchase'), back: gone ? c.href('holdings') : back, kind: row ? '' : 'purchase', strip: true,
    rows: [
      blank('amount', c.t('I bought', 'Comprei'), c.w.amountPaid, c.t('fees included', 'comissões incluídas'), `<label class="input is-big is-hug" for="amount">${c.lang === 'pt' ? amount + sign : sign + amount}</label>`, 'is-amount', error('amount') + `<input type="hidden" name="unknown" value="${c.state === 'nocost' || !costKnown(row) ? 1 : ''}"><p class="turn-round"><button type="button" class="link is-small is-in" data-turn></button></p>`),
      blank('coin-pick', c.t('of', 'de'), c.w.coin, '', coinField(c, pre.coin)),
      blank('date', c.t('on', 'a'), c.w.dateBought, '', `<div class="input"><input type="date" id="date" name="date" value="${row?.date ?? pre.date ?? M.today}" min="${early ? '2009-01-03' : POC.D.start}" max="${M.today}" aria-describedby="e-date"></div>`, '', error('date')),
      blank('place', c.t('at', 'na'), c.w.whereBought, c.w.optional, `<div class="input"><input id="place" name="place" list="places" autocomplete="off" value="${pre.place}"></div><datalist id="places">${[...new Set([...places, 'Kraken', 'Trade Republic'])].filter((x) => x !== 'Hardware wallet').map((x) => `<option value="${x}">`).join('')}</datalist>`),
      blank('units', '', c.w.units, c.t('estimated', 'estimadas'), `<label class="input is-hug" for="units"><input id="units" name="units" inputmode="decimal" autocomplete="off" placeholder="${c.t('0.00000000', '0,00000000')}"${row && !row.estimate ? ` value="${c.f.units(row.units, '')}"` : ''} aria-describedby="e-units n-units"><span class="unit" data-coin aria-hidden="true"></span></label>`, 'is-units', error('units')),
    ],
    note: '<p class="note" id="n-units"></p>', save: row ? c.t('Save changes', 'Guardar alterações') : c.w.save, jot: gone ? null : row?.note ?? '', dock: gone && goneHTML(c), del: row && !gone && c.t('Delete this purchase', 'Apagar esta compra'),
  });
}

function mountAdd(c, sheet) {
  const row = editing(c), M0 = row ? POC.app.attempt(({ gone }) => gone.add(row.id)) ?? c.M : c.M, form = $('form', sheet), n = M0.purchases.length, base = stripesOf(M0).filter((s) => s.id !== row?.id);
  let done = false, now = null;
  const strip = formStrip(c, sheet, base, (bare) => (done ? savedStripH() : formStripH(bare)));
  if (row && c.state === 'gone') { restGone(c, sheet, row, n); return strip; }
  const cost = form.elements.unknown, turn = $('.turn-round', form), whole = { amount: $('.is-amount', form), units: $('.is-units', form) };
  /* the first blank is the one that is asked for: what was paid, or what was received */
  const turnRound = () => {
    const known = !cost.value, units = $('#units', form), blanks = $('.blanks', form);
    whole.amount.hidden = !known;
    whole.units.classList.toggle('is-amount', !known);
    $('.input', whole.units).classList.toggle('is-big', !known);
    if (known) blanks.append(whole.units); else blanks.prepend(whole.units);
    $('.slot', known ? whole.amount : whole.units).append(turn);
    $('button', turn).textContent = known ? c.t('I don’t know what I paid', 'Não sei quanto paguei') : c.t('I know what I paid', 'Sei quanto paguei');
    units.placeholder = known ? c.t('0.00000000', '0,00000000') : c.t('0.00', '0,00');
    /* an estimate comes from the money, and goes with it */
    if (!known && now?.estimate) units.value = '';
  };
  /* a cost of nothing is an answer: coins that came as a bonus or a present. No close can say how many there were, so the units are asked for */
  const nothing = () => !cost.value && POC.app.toCents($('#amount', form).value) === 0;
  form.addEventListener('input', (e) => { if (e.target.name === 'amount' && nothing() && now?.estimate) $('#units', form).value = ''; });
  turnRound();
  cost.addEventListener('input', () => { turnRound(); $('#units', form).dispatchEvent(new Event('input', { bubbles: true })); });
  turn.addEventListener('click', () => { cost.value = cost.value ? '' : 1; cost.dispatchEvent(new Event('input', { bubbles: true })); $(cost.value ? '#units' : '#amount', form).focus(); });
  /* where the purchase being typed would stand, and in which shade */
  const withDraft = (d) => {
    if (d.cents === null || d.errors.date || d.errors.amount) return base;
    const s = { id: 'draft', coin: d.coin, date: d.date, year: +d.date.slice(0, 4), cost: d.cents, said: d.cents, years: POC.age(d.date, M0.today).years, outline: true, min: 10 };
    const at = base.findIndex((x) => x.date > d.date);
    return at < 0 ? [...base, s] : [...base.slice(0, at), s, ...base.slice(at)];
  };
  /* a figure and its sign stand together, as they are written: the field is as wide as what stands in it */
  const hug = () => hugIn(form);
  document.fonts.ready.then(() => form.isConnected && hug());
  let tried = false;
  const tell = (d) => {
    const free = nothing();
    if (free) Object.assign(d, { unknown: false, cents: 0 });
    const asked = !d.errors.date && d.date < POC.D.start, about = d.estimate && !asked && !d.unknown && !free;
    now = d;
    for (const k of ['amount', 'date', 'units']) { const e = $('#e-' + k, sheet), box = $('#' + k, sheet); e.textContent = tried ? d.errors[k] ?? '' : ''; box.setAttribute('aria-invalid', !!(tried && d.errors[k])); }
    $('[data-coin]', sheet).textContent = d.coin;
    const [b, q] = [$('.count b', sheet), $('.count .quiet', sheet)];
    b.textContent = row ? c.w.purchases(c.M.purchases.length) : n ? `${c.f.count(n)} → ${c.w.purchases(n + 1)}` : c.t('Your first purchase', 'A tua primeira compra');
    q.textContent = d.errors.date ? '' : d.date === M0.today ? c.t('bought today', 'comprada hoje') : c.t(`held for ${c.f.time(d.date)}`, `há ${c.f.time(d.date)}`);
    /* an estimate says so in the sentence itself, until the exact figure is typed over it */
    $('.is-units .lead-in', sheet).textContent = d.unknown ? c.t('I got', 'Recebi') : about ? c.t('and got about', 'e recebi cerca de') : c.t('and got', 'e recebi');
    $('.is-units .opt', sheet).textContent = about ? c.t(', estimated', ', estimadas') : '';
    $('#n-units', sheet).textContent = d.unknown ? c.t('It counts in what you hold, and adds nothing to Invested.', 'Conta no que tens e não soma nada ao Investido.')
      : asked ? c.t(`There is no price for that day: the oldest one is of ${c.f.date(firstClose(d))}. Type the units from your confirmation.`, `Não há preço para esse dia: o mais antigo é de ${c.f.date(firstClose(d))}. Escreve as unidades que vêm na confirmação da compra.`)
      : free ? (d.units ? c.t('As on your confirmation.', 'Como na tua confirmação.') : tried ? '' : d.errors.units)
      : !d.units ? c.t('Worked out from that day’s close. You can type over it.', 'Calculadas com o fecho desse dia. Podes escrever por cima.') : d.estimate ? `${c.w.closeOf(d.priceDay)} ${c.t('Type over it with the figure on your confirmation.', 'Escreve por cima as unidades que vêm na confirmação da compra.')}` : c.t('As on your confirmation. Clear it to estimate from the close.', 'Como na tua confirmação. Apaga para estimar pelo fecho.');
    hug();
  };
  inWords(c, $('#date', sheet));
  let first = true;
  const sum = row && (costKnown(row) ? c.t(`${c.amt(c.f.money(row.paid))} of ${POC.name[row.coin]}`, `${c.amt(c.f.money(row.paid))} de ${POC.name[row.coin]}`) : c.amt(c.f.units(row.units, row.coin)));
  if (row) wireDelete(c, sheet, { id: row.id, say: c.t(`${sum}, bought ${c.f.date(row.date)}, leaves your record.`, `${sum}, a compra de ${c.f.date(row.date)}, sai do teu registo.`), gone: c.t('Purchase deleted.', 'Compra apagada.'), to: 'holdings' });
  mountJot(c, form);
  mountFull(c, form);
  POC.app.adder(form, {
    row,
    early: c.state === 'early',
    closes: c.state === 'older' ? pricedOf(c).asOf : '',
    unknown: () => !!cost.value || nothing(),
    stuck(d) { tried = true; $('#e-units', sheet).textContent = row ? usedBy(c, 'buy', POC.app.rows().map((r) => (r.id === row.id ? { ...r, date: d.date, coin: d.coin, units: d.units, place: d.place || null } : r))) : ''; },
    change(d, name) { if (done) return; tell(d); if (first || ['amount', 'date', 'coin', 'unknown', ''].includes(name)) strip.follow(withDraft(d), first ? 420 : 240); first = false; },
    refused(d) { if (done) return; tried = true; tell(d); },
    saved(p, before, now, undo) {
      if (nothing()) { POC.app.commit(({ patch }) => (patch[p.id] = { ...patch[p.id], cents: 0, unknown: false })); now = POC.app.model(); p = now.purchases.find((x) => x.id === p.id); }
      if (row) { toast(c.t('Changes saved.', 'Alterações guardadas.'), undo); POC.app.go('purchase', p.id); return; }
      own.arrived = p.id;
      done = true;
      const show = () => { savedHTML(c, sheet, p, now, undo); strip.fill(stripesOf(now).map((s) => (s.id === p.id ? { ...s, min: 7 } : s)), p.id); };
      if (smooth()) document.startViewTransition(show).ready.catch(() => {});
      else { const before = strip.host.offsetHeight; show(); settle(strip.host, before); }
    },
  });
  /* on a phone the key at the corner puts the keyboard away; it must not save before the date has been chosen */
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input') && matchMedia('(pointer: coarse)').matches) { e.preventDefault(); e.target.blur(); } });
  /* what stands in a figure's field gives way to the first key: it is chosen as a whole once the tap has placed its caret, or by the
     first key itself when that is quicker, and never after a key, or the next digit would take the place of the first */
  let entered = null;
  const choose = () => { entered?.select(); entered = null; };
  form.addEventListener('focusin', (e) => { entered = ['amount', 'units'].includes(e.target.name) && e.target.value ? e.target : null; if (entered) setTimeout(choose, 0); });
  form.addEventListener('keydown', (e) => { if (e.target === entered) choose(); });
  return [strip, mountCoins(c, form, coinsHeld(c))];
}

const firstClose = (d) => (d.date < FIRST_CLOSE[d.coin] ? FIRST_CLOSE[d.coin] : POC.D.start);

/* ---------- the purchase was deleted in another tab while it was open in this one ----------
   The record behind the form is the one without it, and so is what Close goes back to. What needed its units had to go before it. */
document.addEventListener('DOMContentLoaded', () => {
  const sheetOver = window.drawSheet;
  window.drawSheet = (c, page) => {
    const lost = c.screen === 'edit' && c.state === 'gone' && editing(c), ids = lost ? [lost.id] : [], rest = () => POC.app.rows().filter((r) => !ids.includes(r.id));
    if (!lost) return sheetOver(c, page);
    for (let left = leftShort(rest()); left; left = leftShort(rest())) ids.push(left.row.id);
    const take = ({ gone }) => ids.forEach((id) => gone.add(id)), M = POC.app.attempt(take);
    const parts = sheetOver({ ...c, M, lost, empty: M.empty, from: c.from.screen in VIEWS && c.from.screen !== 'purchase' ? c.from : { screen: 'holdings', arg: '' } }, page);
    for (const a of $$('[data-close]', page)) a.addEventListener('click', () => POC.app.commit(take));
    return parts;
  };
});
const goneHTML = (c) => `<p class="dock-say">${c.t('This purchase was deleted in another tab. What you see here is no longer in your record.', 'Esta compra foi apagada noutro separador. O que vês aqui já não está no teu registo.')}</p><div class="pair"><button type="button" class="btn is-plain" data-add-again>${c.t('Add it again', 'Adicionar outra vez')}</button><a class="btn" href="${c.href('holdings')}" data-close>${c.w.close}</a></div>`;
/** What was in it can still be read, and copied out of; nothing in it can be changed. Added again, it goes back as it stands here. */
function restGone(c, sheet, row, n) {
  const form = $('form', sheet);
  form.classList.add('is-resting');
  for (const x of $$('.blanks input, .blanks button', form)) if (x.type === 'text') x.readOnly = true; else x.disabled = true;
  $('.turn-round', form).remove();
  $('[data-coin]', form).textContent = row.coin;
  $('.is-units .lead-in', form).textContent = c.t('and got', 'e recebi');
  $('.is-units .opt', form).textContent = '';
  $('#units', form).value = c.f.units(row.units, '');
  $('.count b', sheet).textContent = c.w.purchases(n);
  $('.dock-say', form).setAttribute('role', 'status');
  $('[data-add-again]', form).addEventListener('click', () => POC.app.go('purchase', row.id));
  inWords(c, $('#date', form));
  document.fonts.ready.then(() => form.isConnected && hugIn(form));
}

/** After Save the same sentence, whole. */
function savedHTML(c, sheet, p, now, undo) {
  const one = now.held.length === 1, b = (x) => `<b>${x}</b>`, place = p.boughtAt ? c.w.place(p.boughtAt) : '', about = p.estimate, known = costKnown(p);
  const what = [known && b(c.amt(c.f.money(p.paid, { round: p.paid % 100 === 0 }))), b(POC.name[p.coin]), b(c.f.date(p.date)), b(c.amt(c.f.units(p.units, p.coin)))];
  /* it breaks between what, when and where, and not inside them */
  const say = [!known ? c.t(`You got ${what[3]}`, `Recebeste ${what[3]}`) : c.t(`You bought ${what[0]} of ${what[1]}`, `Compraste ${what[0]} de ${what[1]}`), c.t(`on ${what[2]}`, `a ${what[2]}`) + (known || place ? '' : '.'), place && c.t(`at ${place}`, `na ${place}`) + (known ? '' : '.'), known && c.t(`and got ${about ? 'about ' : ''}`, `e recebeste ${about ? 'cerca de ' : ''}`) + (c.lang === 'pt' ? `</span> <span>${what[3]}.` : `${what[3]}.`)].filter(Boolean).map((x) => `<span>${x}</span>`).join(' ');
  savedTop(c, sheet, undo);
  const done = document.createElement('div');
  done.className = 'saved';
  done.innerHTML = `<p class="saved-say" role="status">${say}</p>
    <p class="saved-warm">${one ? '<span class="nw">' + c.t('One stripe, all yours.', 'Uma risca, toda tua.') + '</span>' + (p.age.years ? ' <span class="nw">' + c.t(`It is ${c.f.time(p.date)} old.`, `Já tem ${c.f.time(p.date)}.`) + '</span>' : '') : countOf(c, now)}</p>
    ${one ? keepAskHTML(c) : ''}
    ${one ? savedWays(c, '#home', c.t('See it on Home', 'Ver no Início')) : savedWays(c, c.href('purchase', p.id), c.t('See this purchase', 'Ver esta compra'))}`;
  $('form', sheet).replaceWith(done);
  if (one) wireKeepAsk(c, done);
  wireSaved(done);
}
