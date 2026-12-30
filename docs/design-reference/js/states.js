/* The bar at the top, and the pages that stand in place of the app when it cannot open a record. Which one is drawn: c.state. */

/* ---------- the bar: one at most, the most urgent, and never over a form ---------- */
/* An empty record is said to be empty by the first visit, so an entry that could not be read is told there too. */
const COUNTED = ['home', 'first', 'holdings', 'coin', 'chart', 'transactions', 'month', 'year', 'marks', 'plan', 'export'];
const unreadOf = (c) => (!COUNTED.includes(c.screen) ? 0 : c.state === 'aside' ? 3 : c.state === 'aside1' ? 1 : 0);
/** What the bar says: [the fact, the quiet sentence, the link or button at its end], or null. */
function barOf(c) {
  const n = unreadOf(c), one = n === 1, out = c.screen === 'export', link = (screen, word) => `<a class="link is-small" href="${c.href(screen)}">${word}</a>`;
  if (n) return [
    one ? c.t(`1 entry could not be read, so it is ${out ? 'not in this file' : 'not counted here'}.`, `Não foi possível ler 1 movimento, por isso não ${out ? 'está neste ficheiro' : 'conta aqui'}.`)
      : c.t(`${c.f.count(n)} entries could not be read, so they are ${out ? 'not in this file' : 'not counted here'}.`, `Não foi possível ler ${c.f.count(n)} movimentos, por isso não ${out ? 'estão neste ficheiro' : 'contam aqui'}.`),
    one ? c.t('It has not been deleted. A backup that has it can bring it back.', 'Não foi apagado. Uma cópia de segurança que o tenha pode trazê-lo de volta.') : c.t('They have not been deleted. A backup that has them can bring them back.', 'Não foram apagados. Uma cópia de segurança que os tenha pode trazê-los de volta.'),
    link('restore', c.w.restore)];
  if (c.state === 'ready') return [c.t('A new version is ready.', 'Há uma versão nova.'), '', `<button type="button" class="link is-small" data-act="state:">${reload(c)}</button>`];
  if (c.state === 'trial') return [c.t('Test version.', 'Versão de teste.'), c.t('What you type here does not carry over to the final one.', 'O que escreves aqui não passa para a versão final.'), link('backup', c.t('Back up', 'Fazer uma cópia'))];
  return null;
}
const reload = (c) => c.t('Reload', 'Recarregar');
function barHTML(c, { behind = false } = {}) {
  if (behind) return '';
  const told = barOf(c);
  if (told) return `<div class="sample-bar is-told${unreadOf(c) ? ' is-unread' : ''}"><p role="status"><b>${told[0]}</b>${told[1] ? ` <span>${told[1]}</span>` : ''}</p>${told[2]}</div>`;
  return c.sample ? `<div class="sample-bar"><p><b>${c.w.sample}</b> <span>${c.t('Change anything you like.', 'Muda o que quiseres.')}</span></p><a class="link is-small" href="#first?person=none&amp;sample=">${c.t('Start your own', 'Começar o teu')}</a></div>` : '';
}

/* ---------- a page in place of the app ---------- */
/** The brand and nothing else round it: there is no record to go to, so there is no menu. */
const aloneHTML = (c, at, main) => `<div class="app is-alone" data-at="${at}"><div class="page"><header class="top"><span class="brand">${mark(28)}Proof of Calm</span></header><main>${main}</main></div></div>`;
const HALTS = {
  newer: (c) => [
    c.t('A newer version saved this record.', 'Este registo foi guardado por uma versão mais recente.'),
    c.t('This page is an older one and cannot read it, so it has changed nothing. Reload to get the newer one.', 'Esta página é mais antiga e não o consegue ler, por isso não mexeu em nada. Recarrega para teres a mais recente.'),
    reload(c),
    c.t('If this comes back, close every tab of Proof of Calm and open it again.', 'Se isto voltar a aparecer, fecha todos os separadores do Proof of Calm e abre-o de novo.'),
  ],
  shut: (c) => [
    c.t('Your record could not be opened.', 'Não foi possível abrir o teu registo.'),
    c.t('The browser did not give access to it. Proof of Calm changed nothing and deleted nothing, and it saves nothing until the record opens.', 'O navegador não deu acesso ao registo. O Proof of Calm não mudou nem apagou nada, e não guarda nada enquanto o registo não abrir.'),
    c.t('Try again', 'Tentar outra vez'),
    c.t('If it stays like this, close the browser and open it again. Do not clear its data: your record is kept there. If you have a backup, it opens on any device.', 'Se continuar assim, fecha o navegador e volta a abri-lo. Não limpes os dados dele: é lá que está o teu registo. Se tens uma cópia de segurança, ela abre-se em qualquer dispositivo.'),
  ],
};
const haltHTML = ([said, why, act, else_]) => `<div class="halt"><h1 class="say-first">${said}</h1><p class="lead-p">${why}</p><button type="button" class="btn" data-act="state:">${act}</button><p class="quiet">${else_}</p></div>`;

/** One page did not arrive, and the app round it did: the frame, the menu and the page's title stay where they are. */
function unloadedHTML(c, name) {
  const V = VIEWS[name], title = V.title?.(c) || (name === 'purchase' ? c.w.kinds.purchase : ''), home = title ? '' : `<h1 class="vh">${c.w.nav.home}</h1>`;
  return frameHTML(c, `${home}<div class="nothing"><p class="nothing-say">${c.t('This page did not load. The app may have been updated since you opened it. Your record has not changed.', 'Esta página não carregou. A aplicação pode ter sido atualizada desde que a abriste. O teu registo não mudou.')}</p><button type="button" class="btn" data-act="state:">${reload(c)}</button></div>`, { title, name, at: markOf(c, name), back: backOf(c, name), eye: false });
}

/** A browser that would lose the record says so before anything can be typed: nothing to add or import, and no menu that leads there. */
const refusedHTML = (c) => aloneHTML(c, 'first', `<div class="first is-refused">
    <div class="say is-empty"><h1 class="say-first">${c.t('This browser will not keep your record.', 'Este navegador não vai guardar o teu registo.')}</h1></div>
    <div class="begin"><p class="lead-p">${c.t('In a private window, or with storage turned off, what you type is gone when the page closes. Open Proof of Calm in an ordinary window. If you already have a record, look for it there: this one cannot show it.', 'Numa janela privada, ou com o armazenamento desligado, o que escreves perde-se quando a página fecha. Abre o Proof of Calm numa janela normal. Se já tens um registo, procura-o lá: esta não o consegue mostrar.')}</p>
    <div class="ways"><a class="btn" href="#home?person=steady&amp;day=ordinary&amp;sample=1">${c.w.tryIt}</a></div></div>
    ${pictureHTML(c)}
  </div>`);

/** Draws the page that stands in place of the one that was asked for, and gives back what is mounted in it, or null when there is none.
    The pages of the site need no record. */
function standIn(c, page) {
  if (POC.app.PUBLIC.includes(c.screen) || c.screen === 'strip') return null;
  const name = viewOf(c);
  if (HALTS[c.state]) page.innerHTML = aloneHTML(c, c.state, haltHTML(HALTS[c.state](c)));
  else if (c.state === 'unloaded' && VIEWS[name]) page.innerHTML = unloadedHTML(c, name);
  else if (c.state === 'refused' && name === 'first') {
    page.innerHTML = refusedHTML(c);
    return [mountPictureOf(c, page)];
  } else return null;
  return [];
}

/* ---------- the country, when the device suggests none ---------- */
/** The countries whose rule somebody has checked. The United Kingdom is not one of them: the app is not offered there (docs/LEGAL.md). */
const COUNTRIES = ['pt', 'es', 'fr', 'de', 'ie', 'it', 'nl', 'us'];
const CURRENCIES = (c) => ({ EUR: 'Euro', USD: c.t('US dollar', 'Dólar americano'), GBP: c.t('Pound sterling', 'Libra esterlina'), CHF: c.t('Swiss franc', 'Franco suíço') });
Object.assign(own, { listed: false, abroad: false, currency: '' });
/** The first visit asks when nothing is suggested, and again when somebody who chose from the list wants another. */
const asksCountry = (c) => c.country === 'none' || (!own.countryOk && (own.listed || c.country === 'xx'));
/** The eight countries and "Another country", which opens the question of the currency. `on` is the one that is chosen already. */
const countriesHTML = (c, { tag = 'h2', on = '' } = {}) => {
  const open = own.abroad || on === 'xx', pressed = (x) => (on ? ` aria-pressed="${x}"` : '');
  return `<div class="which"><${tag} class="which-q" id="q-country">${c.t('Which country are you in?', 'Em que país estás?')}</${tag}><p class="quiet">${c.t('It sets the currency and the tax rule you see.', 'Define em que moeda vês os valores, e a regra fiscal que aparece.')}</p>
    <div class="which-list" role="group" aria-labelledby="q-country">${COUNTRIES.map((k) => `<button type="button" class="btn is-plain is-small" data-choose="${k}"${pressed(k === on)}>${Cap(c.w.countries[k])}</button>`).join('')}<button type="button" class="btn is-plain is-small" data-choose="xx" aria-expanded="${open}">${c.w.countries.xx}</button></div>
    ${open ? `<p class="which-q" id="q-money">${c.t('And your currency?', 'E a tua moeda?')}</p><div class="which-list" role="group" aria-labelledby="q-money">${Object.entries(CURRENCIES(c)).map(([k, n]) => `<button type="button" class="btn is-plain is-small" data-money="${k}"${pressed(k === own.currency)}>${n}</button>`).join('')}</div>` : ''}</div>`;
};
/* choosing from the list is the confirmation: nobody is asked twice */
const chosen = (country, currency = '') => {
  Object.assign(own, { countryOk: true, listed: true, abroad: country === 'xx', currency });
  if (!POC.app.set({ country }).length) repaint('[data-country="ask"]');
  $('.country [data-country="ask"]')?.focus({ preventScroll: true });
};
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-choose],[data-money]');
  if (!b) return;
  if (b.dataset.money) chosen('xx', b.dataset.money);
  else if (b.dataset.choose !== 'xx') chosen(b.dataset.choose);
  else { own.abroad = !own.abroad; repaint('[data-choose="xx"]'); }
});
