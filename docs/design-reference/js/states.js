/* The bar at the top, and the pages that stand in place of the app when it cannot open a record. Which one is drawn: c.state. */

/* ---------- the bar: one at most, the most urgent, and never over a form ---------- */
/* An empty record is said to be empty by the first visit, so an entry that could not be read is told there too. */
const COUNTED = ['home', 'first', 'holdings', 'transactions'];
const unreadOf = (c) => (!COUNTED.includes(c.screen) ? 0 : c.state === 'aside' ? 3 : c.state === 'aside1' ? 1 : 0);
/** What the bar says: [the fact, the quiet sentence, the link or button at its end], or null. */
function barOf(c) {
  const n = unreadOf(c), link = (screen, word) => `<a class="link is-small" href="${c.href(screen)}">${word}</a>`;
  if (n) return [n === 1 ? c.t('1 entry could not be read.', 'Não foi possível ler 1 movimento.') : c.t(`${c.f.count(n)} entries could not be read.`, `Não foi possível ler ${c.f.count(n)} movimentos.`), n === 1 ? c.t('It is kept, and not counted here.', 'Está guardado, mas não conta aqui.') : c.t('They are kept, and not counted here.', 'Estão guardados, mas não contam aqui.'), link('restore', c.w.restore)];
  if (c.state === 'ready') return [c.t('A new version is ready.', 'Há uma versão nova.'), '', `<button type="button" class="link is-small" data-act="state:">${reload(c)}</button>`];
  if (c.state === 'trial') return [c.t('Being tested.', 'Em testes.'), c.t('What you type here may not stay.', 'O que escreveres aqui pode não ficar.'), link('backup', c.t('Back up', 'Fazer uma cópia'))];
  return null;
}
const reload = (c) => c.t('Reload', 'Recarregar');
function barHTML(c, { behind = false } = {}) {
  if (behind) return '';
  const told = barOf(c);
  if (told) return `<div class="sample-bar is-told"><p role="status"><b>${told[0]}</b>${told[1] ? ` <span>${told[1]}</span>` : ''}</p>${told[2]}</div>`;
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
    c.t('The browser did not hand it over. Nothing was changed, and nothing is written until it opens.', 'O navegador não o entregou. Nada foi alterado, e nada se escreve enquanto não abrir.'),
    c.t('Try again', 'Tentar outra vez'),
    c.t('If it stays like this, restart the browser. A backup opens on any device.', 'Se continuar assim, reinicia o navegador. Uma cópia de segurança abre-se em qualquer dispositivo.'),
  ],
};
const haltHTML = ([said, why, act, else_]) => `<div class="halt"><h1 class="say-first">${said}</h1><p class="lead-p">${why}</p><button type="button" class="btn" data-act="state:">${act}</button><p class="quiet">${else_}</p></div>`;

/** One page did not arrive, and the app round it did: the frame, the menu and the page's title stay where they are. */
function unloadedHTML(c, name) {
  const V = VIEWS[name], title = V.title?.(c) || (name === 'purchase' ? c.w.kinds.purchase : ''), home = title ? '' : `<h1 class="vh">${c.w.nav.home}</h1>`;
  return frameHTML(c, `${home}<div class="nothing"><p class="nothing-say">${c.t('This page did not load. It may have changed since you opened the app.', 'Esta página não carregou. Pode ter mudado desde que abriste a aplicação.')}</p><button type="button" class="btn" data-act="state:">${reload(c)}</button></div>`, { title, name, at: markOf(c, name), back: backOf(c, name), eye: false });
}

/** Draws the page that stands in place of the one that was asked for, and says whether it did. The pages of the site need no record. */
function standIn(c, page) {
  if (POC.app.PUBLIC.includes(c.screen) || c.screen === 'strip') return false;
  const name = viewOf(c);
  if (HALTS[c.state]) page.innerHTML = aloneHTML(c, c.state, haltHTML(HALTS[c.state](c)));
  else if (c.state === 'unloaded' && VIEWS[name]) page.innerHTML = unloadedHTML(c, name);
  else return false;
  return true;
}
