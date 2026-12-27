/* The frame round every screen, and the one function the kit calls after every change. */
let live = [];          // what must be taken down before the next drawing
let last = { screen: '', arg: '' };
let place = { screen: '', arg: '' }; // the page one is on; a form lies over it and is not a place of its own
let from = { screen: 'home', arg: '' };      // the page a form lies over
const trail = [];    // the pages one came through since the last item of the menu: Back is always the last of them
let section = null;  // the item of the menu that stays marked until another one is chosen
const kept = new Map(); // how far each screen was scrolled, for the way back
let backTo = null, shown = null, after = null; // and what moves once the next screen stands

const NAV = ['home', 'holdings', 'transactions', 'plan'];
const MARKED = [...NAV, 'settings', 'help', 'about'];
/** The items of the menu: on a desktop Settings, Help and About stand in it too, and on a phone they are pages with a way back. */
const inMenu = (s) => NAV.includes(s) || s === 'first' || (isWide() && MARKED.includes(s));
const DETAIL = ['purchase', 'chart', 'marks', 'settings', 'add', 'edit', 'sale', 'transfer', 'planedit', 'calendar', 'keys', 'coin', 'entry', 'import', 'export', 'backup', 'restore', 'move', 'help', 'about', 'month', 'year'];
/** Hides and shows the amounts. It stands in the corner of every page that has any, and nowhere else. */
const eyeHTML = (c) => { const word = c.hidden ? c.w.show : c.w.hide; return `<button type="button" class="icon-btn hide-btn" data-act="hide" aria-label="${word}">${icon(c.hidden ? 'shut' : 'eye')}<span class="words" aria-hidden="true" data-other="${c.hidden ? c.w.hide : c.w.show}">${word}</span></button>`; };
function frameHTML(c, main, { title = '', name: view = c.screen, at = c.screen, bar = true, behind = false, back = null, eye = true, act = null } = {}) {
  const now = (s) => (s === at ? ' aria-current="page"' : ''), home = c.empty ? 'first' : 'home', tag = behind ? 'p' : 'h1';
  const hide = eye && !c.empty ? eyeHTML(c) : '';
  const name = title ? `<${tag} class="title">${title}</${tag}>` : `<a class="brand" href="${c.href(home)}">${mark(28)}Proof of Calm</a>`;
  const sample = c.sample && !behind ? `<div class="sample-bar"><p><b>${c.w.sample}</b> <span>${c.t('Change anything you like.', 'Muda o que quiseres.')}</span></p><a class="link is-small" href="#first?person=none&amp;sample=">${c.t('Start your own', 'Começar o teu')}</a></div>` : '';
  const top = bar ? `<header class="top${title ? '' : ' is-bare'}">${back ? `<a class="icon-btn back-btn" href="${c.href(back.screen, back.arg)}" aria-label="${c.w.back}">${icon('back', 24, 2)}</a>` : ''}${name}${act ? `<a class="top-act" href="${act[0]}">${act[1]}</a>` : ''}${back ? '' : `<a class="icon-btn gear" href="${c.href('settings')}" aria-label="${c.w.settings}">${icon('gear')}</a>`}${hide}</header>` : '';
  const tab = (s) => `<a class="tab" href="${c.href(s === 'home' ? home : s)}"${now(s)}>${icon(s)}${c.w.nav[s]}</a>`;
  const nav = (s, label, drawn = s) => `<a class="nav" href="${c.href(s === 'home' ? home : s)}"${now(s)}>${icon(drawn, 22)}${label}</a>`;
  return `<div class="app${behind ? ' is-behind' : ''}" data-at="${at}" data-view="${view}"${behind ? ' inert aria-hidden="true"' : ''}>
    <aside class="side"><a class="brand" href="${c.href(home)}">${mark(30)}Proof of Calm</a>
      <nav aria-label="${c.w.nav.main}">${NAV.map((s) => nav(s, c.w.nav[s])).join('')}</nav>
      <a class="btn" href="${c.href('add')}">${icon('plus', 20, 2.2)}${c.w.add}</a>
      <div class="side-foot">${nav('settings', c.w.settings, 'gear')}${nav('help', c.w.help)}${nav('about', c.w.about)}<p class="side-kept">${c.w.kept}</p></div></aside>
    <div class="page">${sample}${top}<${behind ? 'div' : 'main'}>${main}</${behind ? 'div' : 'main'}></div>
    <nav class="tabs" aria-label="${c.w.nav.main}">${tab('home')}${tab('holdings')}<a class="tab is-add" href="${c.href('add')}"><span class="plate">${icon('plus', 22, 2.4)}</span>${c.w.add}</a>${tab('transactions')}${tab('plan')}</nav>
  </div>`;
}

const openPurchase = (id) => { carryFrom(id); POC.app.go('purchase', id); };
/** The stripe, or the band of a row, that is about to become the field of its purchase. */
function carryFrom(id) {
  if (!smooth()) return;
  const row = $(`main [data-purchase="${id}"] .band`), strip = stripNow();
  if (row?.getClientRects().length) row.style.viewTransitionName = 'field';
  else strip?.carry(id);
}

/** The browser's own bar takes the ground of the page, or the shade of the purchase that is open; the tab says which screen it is. */
const dress = () => {
  const field = $('main .one .field'), h = $('main .title') ?? $('.page .title');
  const colour = field ? getComputedStyle(field).backgroundColor : getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
  for (const m of $$('meta[name="theme-color"]')) m.content = colour;
  document.title = (h ? h.textContent + ' · ' : '') + 'Proof of Calm';
};
const paint = (c) => {
  const page = $('#page'), was = last;
  after = byHand(was, c);
  shown = c;
  live.forEach((x) => x?.destroy?.());
  live = [];
  backTo = null;
  if (c.changed.includes('screen')) {
    if (was.screen) kept.set(was.screen, scrollY);
    /* back from a detail a page stands where it was left; after a save Home opens at its top */
    if (DETAIL.includes(was.screen) && [trail.at(-1), isSheet(was.screen) && from].some((x) => x && x.screen === c.screen) && !own.arrived) backTo = kept.get(c.screen) ?? null;
    if (was.screen && !isSheet(was.screen) && was.screen !== c.screen) from = was;
    if (!isSheet(c.screen)) {
      const before = trail.at(-1);
      if (inMenu(c.screen)) trail.length = 0;
      else if (before?.screen === c.screen && before.arg === c.arg) trail.pop();
      else if (place.screen && place.screen !== c.screen && !['install', 'strip'].includes(place.screen)) trail.push(place);
      section = inMenu(c.screen) ? c.screen : section ?? markOf({ section: null }, c.screen);
    }
  }
  last = { screen: c.screen, arg: c.arg };
  if (!isSheet(c.screen)) place = last;
  Object.assign(c, { empty: c.M.empty, from, trail, section });
  live = [].concat(draw(c, page) ?? []);
  clean = typed();
  if (!isSheet(c.screen)) drafts.clear(); else if (turning) { const given = turning.given; wake(c, turning); if (given) clean = typed(); }
  dress();
  /* on the way back the field shrinks into the stripe or the row it came from */
  if (was.screen === 'purchase' && c.screen !== 'purchase' && !isSheet(c.screen)) { carryFrom(was.arg); setTimeout(() => $$('main .band').forEach((b) => (b.style.viewTransitionName = '')), 700); }
};
history.scrollRestoration = 'manual';

/* ---------- what was typed is not lost without a question ---------- */
/* the Close link, the shade beside a panel, Escape and the browser's own Back all come through here; Save and Delete do not */
let clean = null, free = false;
const typed = () => { free = false; const form = $('.sheet form'); return form && JSON.stringify([...form.elements].filter((x) => x.name).map((x) => [x.name, x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value])); };
const unsaved = () => { if (free) return false; const now = $('.sheet form') && typed(); return !!now && (now !== clean || [...drafts.values()].some((d) => d.changed)); };
/* Purchase, Sale and Transfer are one page with three faces. Turning to another asks nothing and loses nothing: what was typed waits on its
   own face, and the coin and the day go along. Nor is it a step of its own on the way back. */
const drafts = new Map();
let turning = null;
function turn(a) {
  const form = $('.sheet form'), now = form && Object.fromEntries([...form.elements].filter((x) => x.name).map((x) => [x.name, x.value]));
  if (form) drafts.set(shown.screen, { values: now, changed: typed() !== clean });
  turning = { coin: now?.coin, date: now?.date };
  free = true;
  location.replace(a.getAttribute('href'));
}
function wake(c, along) {
  const form = $('.sheet form'), values = drafts.get(c.screen)?.values ?? along;
  drafts.delete(c.screen);
  turning = null;
  for (const [k, v] of Object.entries(values)) {
    const x = form?.elements[k];
    if (!x || v === undefined || x.value === v || (x.options && ![...x.options].some((o) => o.value === v))) continue;
    x.value = v;
    x.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const at = scrollY;
  document.addEventListener('poc:drawn', () => { $('.kinds [aria-current]')?.focus({ preventScroll: true }); scrollTo(0, at); }, { once: true });
}
function askFirst(leave) {
  if ($('dialog.ask[open]')) return;
  const c = shown, box = document.createElement('dialog'), back = document.activeElement;
  box.className = 'ask';
  box.setAttribute('aria-labelledby', 'h-ask');
  box.innerHTML = `<h2 id="h-ask">${c.screen === 'edit' || c.arg || c.screen === 'planedit' ? c.t('Discard your changes?', 'Descartar as alterações?') : c.t('Discard what you typed?', 'Descartar o que escreveste?')}</h2><p>${c.t('Nothing has been saved yet.', 'Ainda não foi guardado.')}</p><div class="ask-do"><button type="button" class="btn" data-stay autofocus>${c.t('Keep editing', 'Continuar')}</button><button type="button" class="btn is-plain" data-leave>${c.t('Discard', 'Descartar')}</button></div>`;
  let go = false;
  box.addEventListener('click', (e) => { if (e.target.closest('[data-leave]')) go = true; if (e.target === box || e.target.closest('button')) box.close(); });
  box.addEventListener('close', () => { box.remove(); if (go) { free = true; leave(); } else back?.focus?.({ preventScroll: true }); });
  document.body.append(box);
  box.showModal();
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('.sheet a[href^="#"], a.scrim');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (a.matches('.kind')) { e.preventDefault(); e.stopImmediatePropagation(); if (!a.hasAttribute('aria-current')) turn(a); return; }
  if (!unsaved()) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  askFirst(() => (location.hash = a.getAttribute('href')));
}, true);
/** The address has already changed when Back was pressed: the form's own is put back while the question stands. */
POC.app.hold = () => {
  if (!unsaved()) return false;
  history.pushState(null, '', '#' + shown.screen + (shown.arg ? '/' + encodeURIComponent(shown.arg) : ''));
  askFirst(() => history.back());
  return true;
};
document.addEventListener('poc:drawn', () => { if (backTo !== null) scrollTo(0, backTo); backTo = null; const move = after; after = null; move?.(); });
POC.app.start(paint, { transition: (changed, next) => smooth() && changed.includes('screen') && !(isSheet(next.screen) && isSheet(last.screen)) });

/** For this version's own switches, which the kit does not know. */
const repaint = (key) => {
  const y = scrollY, now = () => { paint({ ...shown, changed: [] }); scrollTo(0, y); $(key)?.focus({ preventScroll: true }); };
  if (smooth()) document.startViewTransition(now).ready.catch(() => {}); else now();
};
document.addEventListener('click', (e) => {
  const at = (s) => e.target.closest?.(s), a = at('a[data-open]'), mon = at('a[data-month]'), here = at('.app a[href]'), b = at('[data-own],[data-country],[data-order]');
  if (a) carryFrom(a.dataset.open);
  if (mon) { e.preventDefault(); return openMonth(mon.dataset.month); }
  /* a number of purchases leads to those purchases, and not to the top of the page they are on */
  if (at('a[data-list]')) { e.preventDefault(); if ($('main #h-list')) return toList($('main')); own.toList = true; return POC.app.go('holdings'); }
  /* what the file already says about a sale is filled in; only what was received is missing */
  if (at('a[data-sold]')) { const x = own.loose.get(shown.person); if (x) turning = { given: true, coin: x.coin, date: x.date, place: x.place, sold: plainUnits(shown, x.units) }; }
  /* the tab one is on already leads to the top of its page */
  if (here && !shown.arg && here.getAttribute('href') === '#' + shown.screen && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); }
  if (!b) return;
  if ('order' in b.dataset) { own.order = own.order === 'old' ? 'new' : 'old'; own.open.delete(shown.person + '/holdings'); return repaint('[data-order]'); }
  if (b.dataset.own) { const k = b.dataset.own; own[k] = !own[k]; return repaint(`[data-own="${k}"]`); }
  own.countryOk = b.dataset.country === 'ok';
  repaint('.country button');
});
/* which years stand open is remembered for the way back */
document.addEventListener('toggle', (e) => {
  if (shown && e.target.dataset?.year && e.target.closest('main')) own.open.set(`${shown.person}/${shown.screen}`, $$('main details[data-year][open]').map((d) => +d.dataset.year));
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('dialog[open]') && shown && isSheet(shown.screen)) { e.preventDefault(); $('.sheet [data-close]')?.click(); } }); // the same press would close the question it opens
document.addEventListener('touchstart', () => {}, { passive: true }); // Safari shows a press only where somebody listens
