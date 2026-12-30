/* The other sheets: a sale, a transfer, the plan, the calendar, the keys; what deleting asks; and the line that offers a way back.
   Each form is a sentence with its blanks open, as Add purchase is. */
const amt0 = (c, cents) => c.amt(c.f.money(cents, { round: cents % 100 === 0 }));
const placeName = (c, p) => c.w.place(p);
/** The place of a purchase may be left empty; its units are somewhere all the same, and can be sold and moved from there. */
const unsaid = (p) => !p || p === 'null';
/** Inside a sentence: at Kraken, at the hardware wallet · na Kraken, na carteira física. */
const atPlace = (c, p) => (unsaid(p) ? c.t('at a place not written down', 'num sítio por escrever') : p === 'Hardware wallet' ? c.t('on the hardware wallet', 'na carteira física') : c.t(`at ${p}`, `na ${p}`));
const toPlace = (c, p) => (p === 'Hardware wallet' ? c.t('to the hardware wallet', 'para a carteira física') : c.t(`to ${p}`, `para a ${p}`));
const fromPlace = (c, p) => (unsaid(p) ? c.t('from a place not written down', 'de um sítio por escrever') : p === 'Hardware wallet' ? c.t('from the hardware wallet', 'da carteira física') : c.t(`from ${p}`, `da ${p}`));
const rowById = (id) => POC.app.rows().find((r) => r.id === id);
const plainUnits = (c, u) => c.f.units(u, '');

/* ---------- one line at the foot of the window, with a way back. It stays until the second screen after it, or until it is put away ---------- */
function toast(text, undo) {
  $('.toast')?.remove();
  const el = document.createElement('div'), c = shown;
  el.className = 'toast';
  el.dataset.left = 2;
  el.innerHTML = `<p role="status"></p>${undo ? `<button type="button" class="link" data-undo>${c.t('Undo', 'Anular')}</button>` : ''}<button type="button" class="icon-btn" data-away aria-label="${c.w.close}">${icon('close', 20)}</button>`;
  document.body.append(el);
  $('p', el).textContent = text;
  $('[data-undo]', el)?.addEventListener('click', () => { undo(); el.remove(); POC.app.draw(); toast(c.t('Undone. Your record is as it was.', 'Anulado. O registo está como estava.')); });
  $('[data-away]', el).addEventListener('click', () => el.remove());
}
document.addEventListener('poc:drawn', (e) => { const el = $('.toast'); if (el && e.detail.includes('screen') && --el.dataset.left <= 0) el.remove(); });

/* ---------- deleting asks once, where the button stood, and says what will be gone ---------- */
function wireDelete(c, sheet, o) {
  const host = $('.delete', sheet);
  const ask = () => {
    host.innerHTML = `<div class="ask-delete" role="group" aria-label="${c.t('Delete', 'Apagar')}"><p>${o.say}</p><p class="error" role="alert"></p><div class="pair"><button type="button" class="btn is-small" data-yes>${c.t('Delete', 'Apagar')}</button><button type="button" class="btn is-plain is-small" data-no>${c.t('Keep it', 'Manter')}</button></div></div>`;
    $('[data-no]', host).focus();
    host.scrollIntoView({ block: 'end' });
  };
  const rest = host.innerHTML;
  host.addEventListener('click', (e) => {
    if (e.target.closest('[data-delete]')) ask();
    else if (e.target.closest('[data-no]')) { host.innerHTML = rest; $('button', host).focus(); }
    else if (e.target.closest('[data-yes]')) {
      const undo = POC.app.commit(({ gone }) => gone.add(o.id));
      if (!undo) { $('.error', host).textContent = usedBy(c, POC.app.rows().find((r) => r.id === o.id).type, POC.app.rows().filter((r) => r.id !== o.id)); host.scrollIntoView({ block: 'end' }); return; }
      toast(o.gone, undo);
      const back = c.trail?.findLast((x) => !['purchase', 'entry'].includes(x.screen)) ?? { screen: o.to, arg: '' };
      free = true;
      location.replace(c.M.held.length + c.M.sales.length > 1 ? c.href(back.screen, back.arg) : '#home');
    }
  });
}
/** The first sale or transfer that asks for more units than the record has there by then, and how many it lacks; none when it all adds up. */
function leftShort(rows) {
  const turn = { buy: 0, move: 1, sell: 2 }, all = [...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : turn[a.type] - turn[b.type]));
  const short = (r, i) => (r.type === 'buy' ? 0 : r.units + (r.fee ?? 0) - POC.heldAt(all.slice(0, i), r.coin, r.place, r.date)), at = all.findIndex((r, i) => short(r, i) > 0);
  return at < 0 ? null : { row: all[at], units: short(all[at], at) };
}
/** Why a row of this `type` cannot change: a later sale or transfer would be left short. `rows` is the record as it would be. */
function usedBy(c, type, rows) {
  const left = leftShort(rows);
  if (!left) return c.t('This does not add up with the rest of the record.', 'Isto não bate certo com o resto do registo.');
  const day = c.f.date(left.row.date), units = c.f.units(left.units, left.row.coin), that = left.row.type === 'sell' ? ['sale', 'a venda', 'essa venda'] : ['transfer', 'a transferência', 'essa transferência'], one = { buy: ['this purchase', 'esta compra'], sell: ['this sale', 'esta venda'], move: ['this transfer', 'esta transferência'] }[type], alike = type === left.row.type;
  return `${c.hidden ? c.t(`That would leave the ${that[0]} of ${day} short of units.`, `Assim, ${that[1]} de ${day} fica com menos unidades do que precisa.`) : c.t(`That would leave the ${that[0]} of ${day} short by ${units}.`, `Assim, ${that[1]} de ${day} fica com ${units} a menos do que precisa.`)} ${c.t(`Correct ${one[0]} or ${alike ? 'that one' : `that ${that[0]}`}, or add the purchase that is missing.`, `Corrige ${one[1]} ou ${alike ? 'a outra' : that[2]}, ou adiciona a compra que falta.`)}`;
}
/** More units than the record has there on that day: it is the record that is short, and not the exchange. */
function tooFew(c, kind, there, coin, place) {
  if (!there) return c.t(`Your record has nothing ${atPlace(c, place)} on that day. A purchase or a transfer is missing from it.`, `O teu registo não tem nada ${atPlace(c, place)} nesse dia. Falta nele uma compra ou uma transferência.`);
  const more = kind === 'sell' ? c.t('If you sold more, a purchase or a transfer is missing from it.', 'Se vendeste mais, falta nele uma compra ou uma transferência.') : c.t('If you moved more, a purchase or a transfer is missing from it.', 'Se passaste mais, falta nele uma compra ou uma transferência.');
  return `${c.hidden ? c.t('That is more than your record has there on that day.', 'É mais do que o teu registo lá tem nesse dia.') : c.t(`Your record has only ${c.f.units(there, coin)} ${atPlace(c, place)} on that day.`, `O teu registo só tem ${c.f.units(there, coin)} ${atPlace(c, place)} nesse dia.`)} ${more}`;
}

/* ---------- a sale, and a transfer ---------- */
/** The coin of the page a form was opened from: a coin's own page, or one purchase. */
const coinHere = (c) => { const { screen, arg } = c.from ?? {}; return screen === 'coin' ? (c.M.coins.some((k) => k.coin === arg) ? arg : '') : screen === 'purchase' ? c.M.purchases.find((p) => p.id === arg)?.coin ?? '' : ''; };
const coinOut = (c) => (coinsHeld(c).includes(coinHere(c)) ? coinHere(c) : coinsHeld(c)[0]);
const placesOf = (c, coin) => { const all = [...new Set(c.M.held.filter((p) => p.coin === coin).flatMap((p) => p.places))]; return [...all.filter(Boolean), ...(all.some((p) => !p) ? [''] : [])]; };
const coinsHeld = (c) => c.M.coins.map((k) => k.coin);
const dateField = (c, value) => `<div class="input"><input type="date" id="date" name="date" value="${value}" min="${c.M.since}" max="${c.M.today}" aria-describedby="e-date"></div>`;
const unitsField = (c, id, value, coin, big = '') => `<label class="input ${big} is-hug" for="${id}"><input id="${id}" name="${id}" inputmode="decimal" autocomplete="off" placeholder="${c.t('0.00', '0,00')}" value="${value}" aria-describedby="e-${id}"><span class="unit" data-coin aria-hidden="true">${coin}</span></label>`;
const euroField = (c, id, value) => { const i = `<input id="${id}" name="${id}" inputmode="decimal" autocomplete="off" placeholder="${c.t('0.00', '0,00')}" value="${value}" aria-describedby="e-${id}">`, s = '<span class="unit" aria-hidden="true">€</span>'; return `<label class="input is-hug" for="${id}">${c.lang === 'pt' ? i + s : s + i}</label>`; };
const sheetTop = (c, title, back, act = '') => `<header class="sheet-top"><h1 class="title">${title}</h1>${act}<a class="icon-btn" href="${back}" data-close aria-label="${c.w.close}">${icon('close')}</a></header>`;
/* ---------- one frame for every form ----------
   What repeats stands at the same place on each of them, so that nothing but the words changes from one to the next: Close and the title;
   on Add, the switch between the three kinds; the strip with one line under it; the blanks in one order (how much, of what, when, where,
   and what came of it), each row as tall as the other; and Save at the foot of the page, whatever stands above it. tools/still.mjs measures it. */
const addTitle = (c, kind) => `${c.w.add}<span class="vh"> ${{ purchase: c.t('purchase', 'compra'), sale: c.t('sale', 'venda'), transfer: c.t('transfer', 'transferência') }[kind]}</span>`;
const dockHTML = (inner) => `<div class="dock">${inner}</div>`;
const formHTML = (c, o) => `${sheetTop(c, o.title, o.back, o.kind ? `<a class="top-act" href="${c.href('import')}">${c.w.import}</a>` : '')}${o.kind ? kindsHTML(c, o.kind) : ''}
  ${o.strip ? '<div class="strip-host is-shared"></div><div class="count" aria-live="polite"><p><b></b></p><p class="quiet"></p></div>' : ''}${o.lead ? `<p class="sheet-lead">${o.lead}</p>` : ''}
  <form class="form" novalidate><div class="blanks">${o.rows.join('')}</div>${o.note}${typeof o.jot === 'string' ? `<div class="jot" data-text="${o.jot.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></div>` : ''}${o.del ? deleteHTML(c, o.del) : ''}${o.more ?? ''}${dockHTML(o.dock || `<button class="btn" type="submit">${o.save}</button>`)}</form>`;
/* ---------- a note, on every entry: a quiet link after the last blank, and a blank of its own once it is asked for ---------- */
function mountJot(c, form) {
  const host = $('.jot', form);
  /* what was typed on this face waits in drafts while another one is up (js/main.js) */
  const kept = host.dataset.text, text = c.state === 'note' && !kept ? c.t('Order 4821, by card', 'Paga com cartão') : drafts.get(c.screen)?.values.note || kept;
  const open = () => {
    host.classList.add('blanks');
    host.innerHTML = blankHTML('note', '', c.t('Note', 'Nota'), c.w.optional, '<div class="input"><input id="note" autocomplete="off" maxlength="200"></div>');
    const field = $('input', host);
    field.value = text;
    /* an empty field that was only opened is not a change, so it has no name until something stands in it */
    const name = () => { if (field.value || kept) field.name = 'note'; else field.removeAttribute('name'); };
    field.addEventListener('input', name);
    name();
    return field;
  };
  if (text) { open(); return; }
  host.innerHTML = `<button type="button" class="link is-small">${c.t('Add a note', 'Adicionar uma nota')}</button>`;
  $('button', host).addEventListener('click', () => { const field = open(); field.focus(); field.scrollIntoView({ block: 'nearest' }); });
}
const jotOf = (form) => form.elements.note?.value.trim() || undefined;
/* ---------- no room left in the browser: said above Save, which stays, and said again when it is tried again ---------- */
function mountFull(c, form) {
  if (c.state !== 'full') return;
  const line = document.createElement('p'), say = () => (line.textContent = c.t('Not saved: this device has no room left. What you typed is still here, and so is your record. Delete some photos or files, then save again. Do not clear the browser’s data: your record is kept there.', 'Não ficou guardado: já não há espaço neste dispositivo. O que escreveste continua aqui, e o teu registo também. Apaga fotografias ou ficheiros e guarda outra vez. Não limpes os dados do navegador: é lá que está o teu registo.'));
  line.className = 'dock-say';
  line.setAttribute('role', 'alert');
  $('.dock', form).prepend(line);
  say();
  form.addEventListener('submit', (e) => { e.preventDefault(); e.stopImmediatePropagation(); line.textContent = ''; setTimeout(say, 120); }, true);
}
/** The strip of a form is as tall as the window leaves room for. Without years under it, it takes their room too, so the blanks stay where they are. */
const formStripH = (bare) => within(innerHeight - 780, 52, 84) + (bare ? 31 : 0);
/** Once saved, the strip has more room, and the same after a purchase, a sale and a transfer. */
const savedStripH = () => within(innerHeight - 684, 84, 160);
function formStrip(c, sheet, list, height = formStripH) {
  let bare = list.length < 10;
  const strip = mountStrip($('.strip-host', sheet), { c, list, height: () => height(bare), labels: 19, typing: true, hollow: HOLLOW(c) });
  /* while the stripes are few they carry their words, and nothing stands below them, however large the amount that is being typed */
  if (bare && list.length && !strip.said) { bare = false; strip.draw(); } else if (bare) strip.bare();
  return strip;
}
/* ---------- after Save: the same places again. Undo at the top, the next step where Save was, another one above it ---------- */
function savedTop(c, sheet, undo) {
  const top = $('.sheet-top', sheet), b = document.createElement('button');
  sheet.classList.add('is-saved');
  drafts.clear();
  $('.title', top).textContent = c.t('Saved', 'Guardado');
  $('.top-act', top)?.remove();
  $('.kinds', sheet)?.remove();
  $('.count', sheet)?.remove();
  Object.assign(b, { type: 'button', className: 'top-act', textContent: c.t('Undo', 'Anular') });
  b.dataset.back = '';
  b.addEventListener('click', () => { undo(); own.arrived = null; $('[data-close]', sheet).click(); toast(c.t('Undone. Your record is as it was.', 'Anulado. O registo está como estava.')); });
  $('.title', top).after(b);
}
const savedWays = (c, href, label) => dockHTML(`<button type="button" class="btn is-plain" data-again>${c.t('Add another', 'Adicionar outra')}</button><a class="btn" href="${href}">${label}</a>`);
function wireSaved(done) {
  $('[data-again]', done).addEventListener('click', () => { POC.app.draw(); scrollTo(0, 0); $('.kinds [aria-current]')?.focus({ preventScroll: true }); });
  $('.dock a.btn', done).focus({ preventScroll: true });
}
const nothingToMove = (c, kind) => `${kindsHTML(c, kind)}<div class="form"><p class="nothing-say">${!c.M.empty ? (kind === 'sale' ? c.t('There is nothing left to sell in this record. If a purchase is missing, add it first.', 'Já não há nada para vender neste registo. Se falta uma compra, adiciona-a primeiro.') : c.t('There is nothing left to move in this record. If a purchase is missing, add it first.', 'Já não há nada para transferir neste registo. Se falta uma compra, adiciona-a primeiro.')) : kind === 'sale' ? c.t('There is nothing to sell in this record yet. A purchase comes first.', 'Este registo ainda não tem nada que se possa vender. Primeiro, uma compra.') : c.t('There is nothing to move in this record yet. A purchase comes first.', 'Este registo ainda não tem nada para transferir. Primeiro, uma compra.')}</p>${dockHTML(`<a class="btn" href="${c.href('add')}">${c.t('Add a purchase', 'Adicionar uma compra')}</a>`)}</div>`;

function saleHTML(c, back) {
  const row = c.arg ? rowById(c.arg) : null, sale = c.w.kinds.sale;
  if (!row && !c.M.held.length) return sheetTop(c, addTitle(c, 'sale'), back) + nothingToMove(c, 'sale');
  const coin = row?.coin ?? coinOut(c), place = row ? row.place ?? '' : placesOf(c, coin)[0];
  return formHTML(c, {
    title: row ? c.t('Edit sale', 'Editar venda') : addTitle(c, 'sale'), back, kind: row ? '' : 'sale', strip: true,
    rows: [
      blankHTML('sold', c.t('I sold', 'Vendi'), c.w.units, '', unitsField(c, 'sold', row ? plainUnits(c, row.units) : '', coin, 'is-big'), 'is-amount', errorHTML('sold')),
      blankHTML('coin', c.t('of', 'de'), c.w.coin, '', pickHTML('coin', (row ? [row.coin] : coinsHeld(c)).map((k) => [k, POC.name[k]]), coin)),
      blankHTML('date', c.t('on', 'a'), c.t('Date sold', 'Data da venda'), '', dateField(c, row?.date ?? c.M.today), '', errorHTML('date')),
      blankHTML('place', c.t('at', 'na'), c.t('Where you sold it', 'Onde vendeste'), '', pickHTML('place', [...new Set([place, ...placesOf(c, coin)])].map((p) => [p, placeName(c, p)]), place)),
      blankHTML('got', c.t('and got', 'e recebi'), c.t('Amount received', 'Montante recebido'), c.t('after fees', 'já sem comissões'), euroField(c, 'got', row ? c.f.money(row.cents).replace(/[€\s]/g, '') : ''), '', errorHTML('got')),
    ],
    note: '<p class="note is-from"></p>', jot: row?.note ?? '', save: row ? c.t('Save changes', 'Guardar alterações') : c.t('Save sale', 'Guardar venda'), del: row && c.t('Delete this sale', 'Apagar esta venda'),
  });
}
function transferHTML(c, back) {
  const row = c.arg ? rowById(c.arg) : null, title = row ? c.t('Edit transfer', 'Editar transferência') : addTitle(c, 'transfer');
  if (!row && !c.M.held.length) return sheetTop(c, title, back) + nothingToMove(c, 'transfer');
  const coin = row?.coin ?? coinOut(c), place = row ? row.place ?? '' : placesOf(c, coin).find((p) => p && p !== 'Hardware wallet') ?? placesOf(c, coin).at(-1);
  return formHTML(c, {
    title, back, kind: row ? '' : 'transfer', strip: true,
    rows: [
      blankHTML('sold', c.t('I moved', 'Passei'), c.t('Units that arrived', 'Unidades que chegaram'), '', unitsField(c, 'sold', row ? plainUnits(c, row.units) : '', coin, 'is-big'), 'is-amount', errorHTML('sold')),
      blankHTML('coin', c.t('of', 'de'), c.w.coin, '', pickHTML('coin', (row ? [row.coin] : coinsHeld(c)).map((k) => [k, POC.name[k]]), coin)),
      blankHTML('date', c.t('on', 'a'), c.t('Date moved', 'Data da transferência'), '', dateField(c, row?.date ?? c.M.today), '', errorHTML('date')),
      blankHTML('place', c.t('from', 'da'), c.t('Where it was', 'Onde estava'), '', pickHTML('place', [...new Set([place, ...placesOf(c, coin)])].map((p) => [p, placeName(c, p)]), place)),
      blankHTML('to', c.t('to', 'para a'), c.t('Where it is now', 'Onde está agora'), '', `<div class="input"><input id="to" name="to" list="tos" autocomplete="off" value="${placeName(c, row?.to ?? 'Hardware wallet')}" aria-describedby="e-to"></div><datalist id="tos">${['Hardware wallet', 'Kraken', 'Trade Republic'].map((x) => `<option value="${placeName(c, x)}">`).join('')}</datalist>`, '', errorHTML('to')),
      blankHTML('fee', c.t('and paid', 'e paguei'), c.t('Network fee', 'Taxa de rede'), c.w.optional, unitsField(c, 'fee', row?.fee ? plainUnits(c, row.fee) : '', coin), 'is-fee', errorHTML('fee')),
    ],
    note: `<p class="note">${c.t('A transfer is not a sale. Every purchase keeps its date.', 'Uma transferência não é uma venda. Cada compra fica com a sua data.')}</p>`, jot: row?.note ?? '',
    save: row ? c.t('Save changes', 'Guardar alterações') : c.t('Save transfer', 'Guardar transferência'), del: row && c.t('Delete this transfer', 'Apagar esta transferência'),
  });
}

/** Both forms: what is there on that day, what is missing, the strip as it will be, and Save. */
function mountOut(c, sheet) {
  const kind = c.screen === 'sale' ? 'sell' : 'move', form = $('form', sheet), row = c.arg ? rowById(c.arg) : null;
  if (!form) return [];
  let done = false;
  const el = (n) => form.elements[n], strip = formStrip(c, sheet, stripesOf(c.M), (bare) => (done ? savedStripH() : formStripH(bare)));
  if (c.hidden && row) for (const k of ['sold', 'got', 'fee']) if (el(k)) el(k).value = '';
  let tried = false;
  /* the sample sells once, so the sale that came after it is made up here, for this screen alone */
  const later = c.state === 'needs' && row ? { id: 'later', type: 'sell', date: '2026-02-10', coin: row.coin, place: row.place, units: 20000000, cents: 0 } : null;
  const others = () => [...POC.app.rows().filter((r) => r.id !== row?.id), ...(later ? [later] : [])];
  const draft = () => {
    const errors = {}, coin = el('coin').value, place = el('place').value || null, date = el('date').value, units = POC.app.toUnits(el('sold').value), day = isDay(date) && date <= c.M.today && date >= c.M.since;
    const there = day ? POC.heldAt(others(), coin, place, date) : 0, fee = el('fee')?.value.trim() ? POC.app.toUnits(el('fee').value) : 0, got = el('got') ? POC.app.toCents(el('got').value) : null;
    if (!isDay(date)) errors.date = c.t('Choose the day.', 'Escolhe o dia.');
    else if (date > c.M.today) errors.date = c.t('That day has not come yet.', 'Esse dia ainda não chegou.');
    else if (date < c.M.since) errors.date = c.t(`Your record begins on ${c.f.date(c.M.since)}.`, `O teu registo começa a ${c.f.date(c.M.since)}.`);
    if (!units) errors.sold = c.t('Type the units, for example 0.0025.', 'Escreve as unidades, por exemplo 0,0025.');
    else if (day && units + (fee || 0) > there) errors.sold = tooFew(c, kind, there, coin, place);
    if (fee === null) errors.fee = c.t('Type the fee in units, or leave it empty.', 'Escreve a taxa em unidades, ou deixa em branco.');
    if (el('got') && !(got > 0)) errors.got = c.t('Type what you received, for example 100.', 'Escreve quanto recebeste, por exemplo 100.');
    let to = el('to')?.value.trim() ?? null;
    if (to !== null) { if (/^(hardware wallet|carteira física)$/i.test(to)) to = 'Hardware wallet'; if (!to) errors.to = c.t('Say where it is now.', 'Diz onde está agora.'); else if (to === place) errors.to = c.t('That is where it already was.', 'Era aí que já estava.'); }
    const facts = { type: kind, date, coin, place, units, ...(kind === 'sell' ? { cents: got } : { to, fee: fee || 0 }), note: jotOf(form) };
    const change = ({ list, patch }) => { if (row) patch[row.id] = { ...patch[row.id], ...facts }; else list.push({ id: kind[0] + 'x' + (POC.app.saved().length + 1), isNew: true, ...facts }); };
    /* the picture needs no amount of money: a sale without its price already makes the stripes narrower */
    const next = units && !errors.date && !errors.sold && !errors.fee ? POC.app.attempt(({ list, patch }) => (later && list.push(later), change({ list, patch })) ?? (kind === 'sell' && !got && (row ? (patch[row.id].cents = 0) : (list.at(-1).cents = 0)))) : null;
    if (units && !errors.date && !errors.sold && !errors.fee && !next) errors.sold = usedBy(c, facts.type, [...others(), { ...facts, id: row?.id }]);
    return { ok: !Object.keys(errors).length, errors, coin, place, date, units, there, change, next, day };
  };
  const show = () => {
    const d = draft();
    for (const e of $$('.error[id]', form)) { const k = e.id.slice(2); e.textContent = tried || (k === 'sold' && d.units) ? d.errors[k] ?? '' : ''; el(k)?.setAttribute('aria-invalid', !!e.textContent); }
    for (const e of $$('[data-coin]', form)) e.textContent = d.coin;
    /* one line under the strip, at the place where Add counts the purchases: what there is to take from */
    const then = d.date === c.M.today ? '' : c.t(' on that day', ' nesse dia');
    $('.count b', sheet).innerHTML = !d.day ? '' : d.there ? `${c.amt(c.f.units(d.there, d.coin))} ${atPlace(c, d.place)}${then}` : c.t(`Nothing ${atPlace(c, d.place)} on that day`, `Nada ${atPlace(c, d.place)} nesse dia`);
    $('.count .quiet', sheet).innerHTML = d.day && d.there ? `<button type="button" class="link is-small is-in" data-all>${c.t('All of it', 'Tudo')}</button>` : '';
    const from = $('.is-from', form);
    if (from) { const s = d.next?.sales.find((x) => x.date === d.date && x.coin === d.coin && x.units === d.units); from.textContent = s ? (s.parts.length === 1 ? c.t('It comes out of one purchase, the oldest there.', 'Sai de uma compra, a mais antiga que lá está.') : c.t(`It comes out of ${s.parts.length} purchases, the oldest there first.`, `Sai de ${s.parts.length} compras, a começar pela mais antiga que lá está.`)) : c.t('A sale takes the oldest purchases there first.', 'Numa venda saem primeiro as compras mais antigas que lá estão.'); }
    /* a sale makes the stripes it takes from narrower; a transfer changes none of them, so the ones that move stand up */
    if (kind === 'sell') strip.set(stripesOf(d.next && !d.next.empty ? d.next : c.M));
    else { const m = d.next?.moves.find((x) => x.date === d.date && x.coin === d.coin && x.units === d.units), on = new Set(m?.from.map((x) => x.p.id)); strip.set(stripesOf(c.M).map((x) => ({ ...x, up: on.has(x.id) || !!x.p.group?.some((p) => on.has(p.id)) }))); }
    hugIn(form);
    return d;
  };
  form.addEventListener('input', (e) => {
    if (e.target.name === 'coin') { const list = placesOf(c, e.target.value); el('place').innerHTML = list.map((p) => `<option value="${p}">${placeName(c, p)}</option>`).join(''); }
    show();
  });
  $('.count', sheet).addEventListener('click', (e) => { if (e.target.closest('[data-all]')) { const d = draft(), fee = el('fee')?.value.trim() ? POC.app.toUnits(el('fee').value) || 0 : 0; el('sold').value = plainUnits(c, Math.max(0, d.there - fee)); show(); el('sold').focus(); } });
  mountJot(c, form);
  mountFull(c, form);
  if (c.state === 'few' && !row) {
    /* the day after the second purchase there: more than the place held by then, and less than somebody would guess */
    const coin = el('coin').value, place = el('place').value || null, there = c.M.purchases.filter((p) => p.coin === coin && p.boughtAt === place), day = POC.addDays(there[Math.min(1, there.length - 1)].date, 1);
    el('date').value = day;
    el('sold').value = c.f.units((Math.floor(POC.heldAt(others(), coin, place, day) / 1e6) + 1) * 1e6, '');
  }
  if (later) el('sold').value = c.f.units(later.units, '');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    tried = true;
    const d = show();
    if (!d.ok) { el(Object.keys(d.errors)[0])?.focus(); return; }
    const before = c.M, back = POC.app.commit(d.change), now = POC.app.model(), open = own.loose.get(c.person), answers = back && open && !row && d.coin === open.coin && d.date === open.date && d.units === open.units;
    if (!back) return;
    if (answers) own.loose.delete(c.person);
    const undo = () => { back(); if (answers) own.loose.set(c.person, open); };
    if (row) { toast(c.t('Changes saved.', 'Alterações guardadas.'), undo); POC.app.go('entry', row.id); return; }
    done = true;
    toastless(c, sheet, kind, now, before, undo);
    strip.set(stripesOf(now));
  });
  inWords(c, $('#date', sheet));
  document.fonts.ready.then(() => form.isConnected && hugIn(form));
  if (row) wireDelete(c, sheet, { id: row.id, say: kind === 'sell' ? c.t('The purchases it came from get their units back.', 'As compras de onde saiu ficam outra vez com essas unidades.') : c.t('The units go back to where they were.', 'As unidades voltam para onde estavam.'), gone: kind === 'sell' ? c.t('Sale deleted.', 'Venda apagada.') : c.t('Transfer deleted.', 'Transferência apagada.'), to: 'transactions' });
  show();
  return strip;
}
/** After Save the same sentence, whole; for a sale, which purchases it came from. */
function toastless(c, sheet, kind, now, before, undo) {
  const id = POC.app.saved().at(-1).id, b = (x) => `<b>${x}</b>`, done = document.createElement('div');
  const s = kind === 'sell' ? now.sales.find((x) => x.id === id) : now.moves.find((x) => x.id === id), day = c.f.date(s.date), units = c.amt(c.f.units(s.units, s.coin));
  const say = kind === 'sell' ? c.t([`You sold ${b(units)}`, `on ${b(day)}`, `${atPlace(c, s.place)}`, `and got ${b(amt0(c, s.cents))}.`], [`Vendeste ${b(units)}`, `a ${b(day)}`, `${atPlace(c, s.place)}`, `e recebeste ${b(amt0(c, s.cents))}.`]) : c.t([`You moved ${b(units)}`, `on ${b(day)}`, `${fromPlace(c, s.place)}`, `${toPlace(c, s.to)}.`], [`Passaste ${b(units)}`, `a ${b(day)}`, `${fromPlace(c, s.place)}`, `${toPlace(c, s.to)}.`]);
  savedTop(c, sheet, undo);
  done.className = 'saved';
  done.innerHTML = `<p class="saved-say" role="status">${say.map((x) => `<span>${x}</span>`).join(' ')}</p>
    <p class="saved-warm">${kind === 'sell' ? (now.empty || !now.held.length ? c.t('Nothing is left to hold. Everything stays written down.', 'Já não tens nada, mas fica tudo escrito.') : c.t('Stripes get narrower with a sale. They never lose a shade.', 'Com uma venda as riscas ficam mais estreitas. Nunca perdem tom.')) : c.t('The strip stays as it was.', 'A faixa fica como estava.')}</p>
    ${kind === 'sell' ? partsHTML(c, s) : ''}
    ${savedWays(c, c.href('entry', id), kind === 'sell' ? c.t('See this sale', 'Ver esta venda') : c.t('See this transfer', 'Ver esta transferência'))}`;
  $('form', sheet).replaceWith(done);
  wireSaved(done);
}
/** Which purchases a sale came from, how long each had been held on that day, and how much of each. */
function partsHTML(c, s, max = 6) {
  const list = s.parts, far = Math.max(1, ...list.map((x) => exactYears(POC.age(x.p.date, s.date))));
  const li = (x) => { const a = POC.age(x.p.date, s.date); return `<li><a class="row" href="${c.href('purchase', x.p.id)}"><span class="row-band">${bandHTML(a, (isSmall() ? 60 : 84) / far)}</span><span class="row-age">${Cap(c.f.time(x.p.date, s.date))}</span><span class="row-date">${c.t('bought', 'de')} ${c.f.date(x.p.date, { short: true })}</span><span class="row-paid t">${c.amt(c.f.units(x.units, s.coin))}</span>${opens}</a></li>`; };
  return `<section class="came-from"><h2>${c.t('Where it came from', 'De onde saiu')}</h2><ul class="rows">${list.slice(0, list.length === max + 1 ? max + 1 : max).map(li).join('')}</ul>${list.length > max + 1 ? `<details><summary>${icon('down', 20)}${c.t(`${list.length - max} more`, `Mais ${list.length - max}`)}</summary><ul class="rows">${list.slice(max).map(li).join('')}</ul></details>` : ''}</section>`;
}

/* ---------- the plan: a reminder the person sets, and nothing else ---------- */
function planeditHTML(c, back) {
  const p = c.M.plan, coin = p?.coin ?? 'BTC';
  return formHTML(c, {
    title: p ? c.t('Change the plan', 'Mudar o plano') : c.t('Set a buy day', 'Escolher um dia de compra'), back, lead: c.t('A reminder for yourself, on the day you pick.', 'Um lembrete para ti, no dia que escolheres.'),
    rows: [
      blankHTML('euros', c.t('I buy', 'Compro'), c.t('Amount', 'Montante'), '', euroField(c, 'euros', p && !c.hidden ? String(p.euros) : '').replace('is-hug', 'is-big is-hug'), 'is-amount', errorHTML('euros')),
      blankHTML('coin', c.t('of', 'de'), c.w.coin, '', pickHTML('coin', ['BTC', 'ETH'].map((k) => [k, POC.name[k]]), coin)),
      blankHTML('day', c.t('on the', 'no dia'), c.t('Day of the month', 'Dia do mês'), '', pickHTML('day', Array.from({ length: 28 }, (_, i) => [i + 1, c.t(c.f.nth(i + 1), String(i + 1))]), p?.day ?? Math.min(28, +c.M.today.slice(8)))),
      blankHTML('place', c.t('at', 'na'), c.t('Where', 'Onde'), c.w.optional, `<div class="input"><input id="place" name="place" autocomplete="off" value="${p?.place ?? ''}"></div>`),
    ],
    note: `<p class="note">${c.t('Days stop at the 28th, so that every month has one.', 'Os dias vão até 28, para que todos os meses o tenham.')}</p>`, save: c.t('Save plan', 'Guardar plano'),
    more: p ? `<div class="delete"><button type="button" class="link is-small" data-stop>${c.t('Remove the plan', 'Retirar o plano')}</button></div>` : '',
  });
}
function mountPlan(c, sheet) {
  const form = $('form', sheet), el = (n) => form.elements[n];
  form.addEventListener('input', () => hugIn(form));
  document.fonts.ready.then(() => form.isConnected && hugIn(form));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const cents = POC.app.toCents(el('euros').value);
    if (!(cents > 0)) { $('#e-euros', form).textContent = c.t('Type the amount, for example 100.', 'Escreve o montante, por exemplo 100.'); el('euros').setAttribute('aria-invalid', true); el('euros').focus(); return; }
    const undo = POC.app.setPlan({ coin: el('coin').value, euros: cents / 100, day: +el('day').value, place: el('place').value.trim() });
    toast(c.t('Plan saved.', 'Plano guardado.'), undo);
    POC.app.go('plan');
  });
  $('[data-stop]', form)?.addEventListener('click', () => { toast(c.t('Plan removed. Your purchases stay.', 'Plano retirado. As tuas compras ficam.'), POC.app.setPlan(null)); POC.app.go('plan'); });
  return [];
}

/* ---------- dates for the person's own calendar ---------- */
function calendarHTML(c, back) {
  /* the days of a rule are the country's own, and none while it is checked again: its sentence stands there instead */
  const { M } = c, year = byYear(c), left = hasRule(c) ? M.held.filter((p) => !ruleOver(c, p)) : [], young = isDated(c) ? left : [], again = left.length && !young.length ? lawHTML(c) : '';
  const box = (id, on, name, say) => `<li><label class="tickrow"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><span class="tick-box">${icon('check', 18, 2.6)}</span><span><b>${name}</b><span class="quiet">${say}</span></span></label></li>`;
  const list = [
    M.plan && box('c-plan', true, c.t('Your buy day', 'O teu dia de compra'), c.t(`On the ${c.f.nth(M.plan.day)} of every month`, `No dia ${M.plan.day} de cada mês`)),
    young.length && box('c-365', !M.plan || c.state === 'entry', year ? c.t('The day a purchase turns more than a year old', 'O dia em que uma compra passa a ter mais de um ano') : c.t('The day a purchase turns 365 days old', `O dia em que uma compra faz ${nw('365 dias')}`), c.t(`${c.w.purchases(young.length)} younger than that, one date each`, `${c.w.purchases(young.length)} com ${year ? 'um ano ou menos' : 'menos de 365 dias'}, uma data para cada`)),
  ].filter(Boolean);
  const all = c.state === 'entry', next = young.reduce((a, p) => (a && ruleDay(c, a) <= ruleDay(c, p) ? a : p), null), Y = YEAR_RULES[c.country], rule = Y ? [c.t(...Y.plain), Y.full[c.lang][0], c.t(`Checked ${c.f.date(Y.checked)}.`, `Verificado a ${c.f.date(Y.checked)}.`)] : [c.w.rule.plain, c.w.rule.full[0], c.w.rule.full.at(-1)];
  /* the file before it is saved: what each tick writes, as a calendar shows it; never an amount, units or a goal */
  const inIt = [
    M.plan && ['c-plan', true, nextBuyDay(M), c.t(`Buy day: ${POC.name[M.plan.coin]}`, `Dia de compra: ${POC.name[M.plan.coin]}`), c.t('All day, every month', 'Todo o dia, todos os meses'), [c.t('Set by you in Proof of Calm. Nothing is bought for you.', 'Foste tu que marcaste este dia no Proof of Calm. Nada se compra sozinho.')]],
    next && ['c-365', all || !M.plan, ruleDay(c, next), c.t(`${POC.name[next.coin]} of ${c.f.date(next.date)}: ${year ? 'more than a year' : '365 days'}`, `${POC.name[next.coin]} de ${c.f.date(next.date)}: ${year ? 'mais de um ano' : nw('365 dias')}`), c.t('All day', 'Todo o dia'), rule],
  ].filter(Boolean);
  const seen = inIt.length ? `<details class="fold in-cal"${all ? ' open' : ''}><summary><b>${c.t('What it writes there', 'O que lá fica escrito')}</b>${icon('down', 20)}</summary><ul>${inIt.map(([id, on, day, name, when, text]) => `<li data-for="${id}"${on ? '' : ' hidden'}><p class="cal-day"><b>${+day.slice(8)}</b><span>${c.f.date(day, { short: true, noYear: true }).replace(/^\d+\s*/, '')}</span></p><div><b>${name}</b><p class="quiet">${when}</p>${text.map((x) => `<p>${x}</p>`).join('')}</div></li>`).join('')}</ul></details>` : '';
  return `${sheetTop(c, c.t('Add to calendar', 'Adicionar ao calendário'), back)}
    ${list.length ? `<p class="sheet-lead">${c.t('You get one file. Open it, and your calendar does the reminding.', 'Recebes um ficheiro. Abre-o, e quem te lembra é o teu calendário.')}</p>
    <form class="stack" novalidate><ul class="ticks">${list.join('')}</ul>${again}${seen}
      <p class="note">${c.t('Calendars are often kept online. So the file has the coin and the date, and no amount.', 'Muitos calendários ficam guardados na internet. Por isso o ficheiro leva a moeda e a data, e nenhum montante.')}</p>
      <div class="dock"><button class="btn" type="submit">${c.t('Get the file', 'Obter o ficheiro')}</button></div></form>` : `<div class="nothing">${isDated(c) && M.empty ? `<p>${c.t('There are no dates yet. They come with your first purchase.', 'Ainda não há datas. Chegam com a tua primeira compra.')}</p>` : `<p>${c.t('No dates to add for now.', 'Por agora, não há datas para o calendário.')}</p>${again}<a class="btn is-plain" href="${c.href('planedit')}">${c.t('Set a buy day', 'Escolher um dia de compra')}</a>`}</div>`}`;
}
function mountCalendar(c, sheet) {
  $('form', sheet)?.addEventListener('change', (e) => { const li = $(`[data-for="${e.target.id}"]`, sheet); if (li) li.hidden = !e.target.checked; });
  $('form', sheet)?.addEventListener('submit', (e) => { e.preventDefault(); toast(c.t('The file is in your downloads. Open it, and your calendar takes over.', 'O ficheiro foi descarregado. Abre-o, e o calendário trata do resto.')); $('[data-close]', sheet).click(); });
  return [];
}

/* ---------- keys, for a desktop ---------- */
const KEYS = (c) => [['1 – 4', c.t('Home, Holdings, Transactions, Plan', 'Início, Ativos, Transações, Plano')], ['A', c.w.add], ['/', c.t('Search transactions', 'Procurar nas transações')], ['H', c.t('Hide or show amounts', 'Ocultar ou mostrar valores')], ['J  K', c.t('The next older or newer purchase', 'A compra anterior ou a seguinte')], ['← →', c.t('Along the strip or the chart', 'Percorrer a faixa ou o gráfico')], ['Esc', c.t('Close', 'Fechar')], ['?', c.t('This list', 'Esta lista')]];
const keysHTML = (c, back) => `${sheetTop(c, c.t('Keyboard shortcuts', 'Atalhos de teclado'), back)}<dl class="keys">${KEYS(c).map(([k, v]) => `<div><dt>${k.split('  ').map((x) => `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="sheet-lead quiet">${c.t('You can turn them off in Settings.', 'Podes desligá-los nas Definições.')}</p>`;
document.addEventListener('keydown', (e) => {
  if (!own.keys || !shown || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea') || shown.screen === 'landing' || shown.screen === 'pricing') return;
  const k = e.key.toLowerCase(), to = (s) => { e.preventDefault(); POC.app.go(s); };
  if (isSheet(shown.screen)) return;
  if ('1234'.includes(k)) to(NAV[+k - 1]);
  else if (k === 'a') to('add');
  else if (k === 'h') POC.app.set({ hide: shown.hidden ? '' : '1' });
  else if (k === '?') to('keys');
  else if (k === '/') { to('transactions'); setTimeout(() => $('#find')?.focus(), 60); }
  else if ((k === 'j' || k === 'k') && shown.screen === 'purchase') { const list = shown.M.purchases, i = list.findIndex((p) => p.id === oneOf(shown).id) + (k === 'j' ? -1 : 1); if (list[i]) POC.app.go('purchase', list[i].id); }
});

const SHEETS = { add: [addHTML, mountAdd], edit: [addHTML, mountAdd], sale: [saleHTML, mountOut], transfer: [transferHTML, mountOut], planedit: [planeditHTML, mountPlan], calendar: [calendarHTML, mountCalendar], keys: [keysHTML, () => []] };
