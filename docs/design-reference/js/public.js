/* The public pages beside the first screen: what the landing page still needed, and Pricing.
   In Portuguese the pricing page speaks to nobody in particular. */
const langHTML = (c) => (c.lang === 'pt' ? '<button type="button" class="link is-small lang" data-act="lang:en" lang="en">English</button>' : '<button type="button" class="link is-small lang" data-act="lang:pt" lang="pt">Português</button>');
const landTopHTML = (c, at = '') => `<header class="land-top"><a class="brand" href="${c.href('landing')}">${mark(30)}Proof of Calm</a><nav aria-label="${c.t('This site', 'Este site')}"><a class="link is-small" href="${c.href('pricing')}"${at === 'pricing' ? ' aria-current="page"' : ''}>${c.t('Pricing', 'Preço')}</a><a class="link is-small is-help" href="${c.href('help')}">${c.w.help}</a>${langHTML(c)}</nav></header>`;
/** The two pages of the site that work without a record, by the names links give them. */
const toolsOf = (c) => [['keep', c.t('What to keep', 'O que guardar')], ['guide', c.t('The guide to tax in Portugal', 'O guia do IRS')]];
/** The motto stands above the foot of the landing page, Pricing and About only. The two tools stand in the foot of the pages that were drawn after the approval, and of every page while there is no app to open; there Risk has a link of its own, since it has a page of its own. */
const landFootHTML = (c, { motto = true, tools = c.app === 'soon' } = {}) => { const apart = tools || c.app === 'soon', more = `<nav aria-label="${c.t('More pages', 'Mais páginas')}"><a class="link" href="${c.href('pricing')}">${c.t('Pricing', 'Preço')}</a><a class="link" href="${c.href('help')}">${c.w.help}</a><a class="link" href="${c.href('about')}">${apart ? c.t('About', 'Sobre') : c.t('About and risk', 'Sobre e risco')}</a>${apart ? `<a class="link" href="${c.href('risk')}">${c.t('Risk', 'Risco')}</a>` : ''}<a class="link" href="${c.href('contact')}">${c.t('Contact', 'Contacto')}</a><a class="link" href="${c.href('privacy')}">${c.t('Privacy', 'Privacidade')}</a>${langHTML(c)}</nav>`;
  return `<footer class="land-last"><div class="last-in"><div>${motto ? `<p class="motto" lang="en">Proof of work. <span class="nw">Proof of stake.</span> <span class="nw">Proof of calm.</span></p>` : ''}<p class="quiet">${c.t('Not an exchange, a wallet or an adviser. Crypto can lose almost all its value.', 'Não é uma corretora, uma carteira nem um consultor. A cripto pode perder quase todo o valor.')}</p></div>
  ${tools ? `<div class="last-ways"><nav class="is-tools" aria-label="${c.t('For the tax return', 'Para o IRS')}">${toolsOf(c).map(([to, name]) => `<a class="link" href="${c.href(to)}">${name}</a>`).join('')}</nav>${more}</div>` : more}</div></footer>`; };

/* ---------- the frame of every page of the site but the landing page and Pricing ---------- */
/** The index of a long page: [[id, heading], ...]. The headings carry these ids. It is closed on a phone; on a computer it stands open beside the text. */
const siteIndexHTML = (c, list) => `<details class="site-index"${isWide() ? ' open' : ''}><summary><span>${c.t('On this page', 'Nesta página')}</span>${icon('down', 20)}</summary><nav aria-label="${c.t('On this page', 'Nesta página')}"><ol>${list.map(([id, name]) => `<li><a href="#${id}" data-to="${id}">${name}</a></li>`).join('')}</ol></nav></details>`;
/**
 * The whole page as a string. title, lead and date are words; body and aside are HTML; everything but the title may be left out.
 * index: [[id, heading], ...] for a long page. motto: true on About only (docs/UX.md §3). Long text in body or aside stands in <div class="text"> (its type: css/site.css).
 * top and foot: only where the usual ones do not fit. cls names the page for its own styles. asideFirst: true puts the aside before the index and the body, for the eye on a phone and for the keyboard everywhere.
 */
function sitePageHTML(c, { cls = '', title, lead = '', date = '', index = null, body = '', aside = '', asideFirst = false, motto = false, top = landTopHTML(c), foot = landFootHTML(c, { motto, tools: true }) }) {
  const beside = aside ? `<aside class="site-aside">${aside}</aside>` : '';
  return `<div class="site is-${c.lang}${cls ? ' ' + cls : ''}">${top}<main class="site-main"><h1>${title}</h1>${lead ? `<p class="site-lead">${lead}</p>` : ''}${date ? `<p class="site-date">${date}</p>` : ''}
    ${asideFirst ? beside : ''}${index ? siteIndexHTML(c, index) : ''}<div class="site-body">${body}</div>${asideFirst ? '' : beside}</main>${foot}</div>`;
}
/* the address of this mock-up is the screen, so a link to a place on the page moves there by hand. A link to a field names in data-top what comes to the top with it, and a link to a place on another page names it in data-then. */
document.addEventListener('click', (e) => {
  const then = e.target.closest?.('a[data-then]')?.dataset.then;
  if (then && !e.ctrlKey && !e.metaKey && !e.shiftKey) document.addEventListener('poc:drawn', () => document.getElementById(then)?.scrollIntoView(), { once: true });
  const a = e.target.closest?.('a[data-to]'), to = a && document.getElementById(a.dataset.to);
  if (!to) return;
  e.preventDefault();
  if (to.tabIndex < 0) to.setAttribute('tabindex', '-1');
  to.focus({ preventScroll: true });
  (document.getElementById(a.dataset.top) ?? to).scrollIntoView({ behavior: still() ? 'auto' : 'smooth' });
});
/* the app's one-letter shortcuts are not for the pages of the site, as they were never for the landing page */
{ let keys = own.keys; Object.defineProperty(own, 'keys', { get: () => keys && shown?.app !== 'soon' && !POC.app.PUBLIC.includes(shown?.screen), set: (v) => { keys = v; } }); }

/* ---------- while there is no app to open (app=soon, until 31 March 2027) ---------- */
/** The day the app opens. The wink about 1 April stands once on the whole site, on the first screen; everywhere else stands only this. */
const opensHTML = (c) => c.t(`The app opens on <span class="nw">${c.f.date('2027-04-01')}.</span>`, `A aplicação abre a <span class="nw">${c.f.date('2027-04-01')}.</span>`);
const soonEndHTML = (c) => `<section class="land-end is-soon"><p class="end-say">${c.t('Your record starts <br>with one purchase.', 'O teu registo começa <br>com uma compra.')}</p><div class="end-in"><p class="end-when">${opensHTML(c)}</p>${openingDayHTML(c)}<h2>${c.t('What already works', 'O que já funciona')}</h2><ul class="end-ways">${toolsOf(c).map(([to, name], i) => `<li><a class="link" href="${c.href(to)}">${name}</a><p>${[
  c.t('The files and dates from each exchange, before you need them, as a list you can tick.', 'Os ficheiros e as datas de cada corretora, antes que façam falta, numa lista para ires marcando.'),
  c.t('How Portugal taxes crypto, with the sources.', 'Como a cripto paga IRS em Portugal, com as fontes.')][i]}</p></li>`).join('')}</ul></div></section>`;

const privateHTML = (c) => c.app === 'soon' ? `<section class="land-private" aria-labelledby="h-private"><h2 id="h-private">${c.t('It stays with you', 'Fica contigo')}</h2><div class="private-in"><p class="big-p">${c.t('Your record will stay in your browser. <br>It will not be sent to us.', 'O teu registo vai ficar no teu navegador. <br>Não nos vai ser enviado.')}</p>
    <ul class="travels"><li><b>${c.t('What leaves this device', 'O que sai deste dispositivo')}</b><p>${leavesHTML(c)}</p></li>
      <li><b>${c.t('What that will ask of you', 'O que isso te vai pedir')}</b><p>${c.t('A backup now and then. We will have no copy, so we could never give yours back.', 'Uma cópia de segurança de vez em quando. Não vamos ter nenhuma, por isso nunca te poderíamos devolver a tua.')}</p></li></ul></div></section>` : `<section class="land-private" aria-labelledby="h-private"><h2 id="h-private">${c.t('It stays with you', 'Fica contigo')}</h2><div class="private-in"><p class="big-p">${c.t('Your record stays in this browser and is never sent to us.', 'O teu registo fica neste navegador e nunca nos é enviado.')}</p>
    <ul class="travels"><li><b>${c.t('What leaves this device', 'O que sai deste dispositivo')}</b><p>${leavesHTML(c)}</p></li>
      <li><b>${c.t('What that asks of you', 'O que isso te pede')}</b><p>${c.t('A backup now and then. We have no copy, so we could never give yours back.', 'Uma cópia de segurança de vez em quando. Não temos nenhuma, por isso nunca te poderíamos devolver a tua.')}</p></li></ul></div></section>`;
const makerHTML = (c) => `<section class="land-maker" aria-labelledby="h-maker"><h2 id="h-maker">${c.t('Who makes it', 'Quem o faz')}</h2><div><p class="big-p">${c.t('Proof of Calm is made by one person.', 'O Proof of Calm é feito por uma só pessoa.')}</p><p>${c.app === 'soon' ? c.t('No investors, no advertisers and no token, so nobody needs you to open it more often.', 'Sem investidores, sem anunciantes e sem token, por isso ninguém precisa que o abras mais vezes.') : c.t('No investors and no advertisers, so nobody needs you to open it more often.', 'Sem investidores nem anunciantes, por isso ninguém precisa que o abras mais vezes.')}</p><p><a class="link" href="${c.href('about')}">${c.t('Who that is', 'Quem é essa pessoa')}</a></p></div></section>`;
const mailHTML = (c) => `<section class="land-mail" aria-labelledby="h-mail"><div><h2 id="h-mail">${c.t('Two emails a year', 'Dois emails por ano')}</h2><p>${c.t('What is new, and nothing else. Leave whenever you like.', 'O que há de novo, e mais nada. Sais quando quiseres.')}</p></div><form class="mail-form" novalidate><label for="mail">${c.t('Your email', 'O teu email')}</label><div class="mail-row"><div class="input"><input type="email" id="mail" autocomplete="email" aria-describedby="e-mail"></div><button class="btn" type="submit">${c.t('Sign up', 'Inscrever')}</button></div><p class="error" id="e-mail" role="alert"></p></form></section>`;
const endHTML = (c) => `<section class="land-end"><p class="end-say">${c.t('Your record starts <br>with one purchase.', 'O teu registo começa <br>com uma compra.')}</p><div class="end-in"><div class="land-go">${startHTML(c)}<p class="quiet">${c.w.startSmall}</p></div></div></section>`;
function mountPublic(c, page) {
  $('.mail-form', page)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#mail', page).value.trim(), ok = /^\S+@\S+\.\S+$/.test(v);
    $('#e-mail', page).textContent = ok ? '' : c.t('Type an address, like name@example.com.', 'Escreve um endereço, como nome@exemplo.pt.');
    $('#mail', page).setAttribute('aria-invalid', !ok);
    if (ok) $('.mail-form', page).innerHTML = `<p class="mail-done" role="status">${icon('check', 22, 2.2)}<span>${c.t('Now confirm it from the message we send you. (In this mock-up nothing is sent.)', 'Agora confirma na mensagem que te enviamos. (Nesta maquete nada é enviado.)')}</span></p>`;
    else $('#mail', page).focus();
  });
}

/* ---------- Pricing ---------- */
/** What a sale of a tenth of the sample's bitcoin would use, read off the sample itself. */
function wouldSell(M) {
  const place = 'Trade Republic', old = M.held.filter((p) => p.coin === 'BTC' && p.places.includes(place)), units = Math.round(old.slice(0, 4).reduce((n, p) => n + p.heldUnits, 0) / 1e6 + 0.4) * 1e6, N = POC.run([...M.rows, { type: 'sell', id: 'would', date: M.today, coin: 'BTC', units, cents: 0, place }], M.today);
  return { units, place, parts: N.sales.at(-1).parts };
}
function pricingHTML(c) {
  const soon = c.app === 'soon';
  const M = POC.model('steady', 'ordinary'), L = POC.model('long', 'ordinary'), w = wouldSell(L), turned = w.parts.filter((x) => POC.age(x.p.date, M.today).days >= 365).length, y = +M.today.slice(0, 4) - 1;
  const cs = of({ ...c, amt: (x) => `<span class="amt">${x}</span>` }, M), of25 = M.rows.filter((r) => r.date.startsWith(String(y))), bought = of25.filter((r) => r.type === 'buy').length, sold = of25.filter((r) => r.type === 'sell').length, items = (list) => `<ul class="has">${list.map((x) => `<li>${icon('check', 20, 2.4)}<span>${x}</span></li>`).join('')}</ul>`;
  /* before there is an app this is what a visitor asks first, so there it stands first, and open */
  const why = [c.t('Why is it free, then?', 'Porque é grátis, então?'), c.t('Because the record lives on your device, it costs us very little. We take no money from exchanges and show no advertising.', 'Como o registo vive no dispositivo de cada pessoa, custa-nos muito pouco. Não recebemos dinheiro de corretoras nem mostramos publicidade.')];
  return `<div class="land is-price is-${c.lang}">${landTopHTML(c, 'pricing')}<main>
    <section class="price-first"><h1>${c.t('The record is free.', 'O registo é grátis.')}</h1><p class="land-lead">${c.t('All of it, for as long as you like. One day there may be one thing to buy, once.', 'Todo, e sem prazo. Um dia poderá haver uma só coisa para comprar, uma única vez.')}</p></section>
    <section class="offers${soon ? ' is-soon' : ''}"><div class="offer"><h2>${c.t('Free', 'Grátis')}</h2><p class="price t">${c.t('€0', '0 €')}</p>${items(c.t(['Every purchase, sale and transfer', 'The strip, the chart and how long everything has been held', c.rule ? 'In Portugal, the day each purchase turns 365 days old' : 'A plan with your own buy day', 'Import from Kraken and Trade Republic', 'Export and backup, always', 'A month in short and a year in review'], ['Todas as compras, vendas e transferências', 'A faixa, o gráfico e há quanto tempo está tudo guardado', c.rule ? 'Em Portugal, o dia em que cada compra faz 365 dias' : 'Um plano com dia de compra à escolha', 'Importação da Kraken e da Trade Republic', 'Exportação e cópia de segurança, sempre', 'O mês em resumo e o ano em revista']))}${soon ? `<p class="opens">${opensHTML(c)}</p>` : startHTML(c)}</div>
      <div class="offer is-plus"><h2>Plus</h2><p class="price t">${c.t('about €39', 'cerca de 39 €')}<small>${c.t('once', 'uma única vez')}</small></p>${items(soon ? c.t(['Any year of the record, as a document', 'All the free things, of course'], ['Qualquer ano do registo, em documento', 'Tudo o que é grátis, claro']) : c.t(['Before you sell: which purchases a sale would take, and how old each one is. At first in Portugal only', 'A year of your record as a document', 'All the free things, of course'], ['Antes de vender: de que compras sairia uma venda, e a idade de cada uma. De início, só em Portugal', 'Um ano do registo em documento', 'Tudo o que é grátis, claro']))}<p class="not-yet">${c.t('Not on sale yet. Nothing here can be bought today.', 'Ainda não está à venda. Hoje não se pode comprar nada aqui.')}</p></div></section>

    <section class="specimens" aria-labelledby="h-plus"><h2 id="h-plus">${c.t('What is in Plus', 'O que traz o Plus')}</h2>
      ${soon ? '' : `<div class="specimen"><div><h3>${c.t('Before you sell', 'Antes de vender')}</h3><p>${c.t('Type an amount and see which purchases it would come out of, and how long each has been held.', 'Basta escrever uma quantidade para ver de que compras sairia, e a idade de cada uma.')}</p></div>
        <div class="sheet-like"><p class="demo-tag">${c.w.sample}</p><p class="tells">${c.t(`A sale of <b class="nw">${c.f.units(w.units, 'BTC', 2)}</b> at ${w.place} would take <b>${c.w.purchases(w.parts.length)}</b>, the oldest there first.`, `Uma venda de <b class="nw">${c.f.units(w.units, 'BTC', 2)}</b> na ${w.place} sairia de <b>${c.w.purchases(w.parts.length)}</b>, a começar pela mais antiga.`)}</p>
          <ul class="rows">${w.parts.slice(0, 4).map((x) => { const a = POC.age(x.p.date, M.today); return `<li><div class="row"><span class="row-band">${bandHTML(a, 84 / 11)}</span><span class="row-age">${Cap(c.f.time(x.p.date, M.today))}</span><span class="row-date">${c.f.date(x.p.date, { short: true })}</span><span class="row-paid t">${c.f.units(x.units, 'BTC')}</span></div></li>`; }).join('')}</ul>${w.parts.length > 4 ? `<p class="quiet">${c.t(`and ${w.parts.length - 4} more`, `e mais ${w.parts.length - 4}`)}</p>` : ''}
          ${c.rule ? ruleHTML(c, turned === w.parts.length ? c.t(`All ${c.w.purchases(turned)} have turned 365 days old.`, `As ${c.w.purchases(turned)} já fizeram 365 dias.`) : c.t(`${turned} of the ${c.w.purchases(w.parts.length)} have turned 365 days old.`, `${turned} das ${c.w.purchases(w.parts.length)} já fizeram 365 dias.`)) : ''}</div></div>`}
      <div class="specimen"><div><h3>${c.t('A year as a document', 'Um ano em documento')}</h3><p>${c.t('What happened in one year, line by line, on clean pages: for a folder, a bank or an accountant. Units that are only an estimate are left out.', 'O que aconteceu num ano, linha a linha, em páginas limpas: para uma pasta, um banco ou um contabilista. As unidades que são só uma estimativa ficam de fora.')}</p></div>
        <div class="doc"><p class="demo-tag">${c.w.sample}</p><p class="doc-h">${c.t(`Crypto record of\u00a0${y}`, `Registo de cripto de\u00a0${y}`)}</p><p class="quiet">${c.t(`${c.w.purchases(bought)} and ${sold}\u00a0${sold === 1 ? 'sale' : 'sales'}, 1\u00a0January to 31\u00a0December`, `${c.w.purchases(bought)} e ${sold}\u00a0${sold === 1 ? 'venda' : 'vendas'}, de\u00a01\u00a0de\u00a0janeiro a 31\u00a0de\u00a0dezembro`)}</p><table class="t"><thead><tr>${c.t(['Date', 'Type', 'Units', 'EUR'], ['Data', 'Tipo', 'Unidades', 'EUR']).map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${of25.slice(0, 7).map((r) => `<tr><td>${c.t(c.f.date(r.date, { short: true }), r.date.split('-').reverse().join('/'))}</td><td>${{ buy: cs.w.bought, sell: cs.w.sold, move: cs.w.moved }[r.type]}</td><td>${c.f.units(r.units, r.coin, 6)}</td><td>${r.cents ? c.f.money(r.cents).replace(/[€\s]/g, '') : ''}</td></tr>`).join('')}</tbody></table><p class="doc-f">Proof of Calm · ${c.t('Page 1 of 2', 'Página 1 de 2')}</p></div></div></section>

    <section class="price-ask" aria-labelledby="h-ask"><h2 id="h-ask">${c.t('Fair questions', 'É justo perguntar')}</h2><div>${[
      ...(soon ? [why] : []),
      [c.t('And if I never buy Plus?', 'E se eu nunca comprar o Plus?'), c.t('Nothing changes. What is free stays free, and nothing that was typed in is ever locked away.', 'Nada muda. O que é grátis continua grátis, e o que foi escrito nunca fica bloqueado.')],
      [c.t('Is it a subscription?', 'É uma assinatura?'), c.t('No. One payment, and it does not renew.', 'Não. É um só pagamento, e não se renova.')],
      [c.t('How do two devices stay in step?', 'Dá para ter o registo em dois dispositivos?'), soon ? c.t('At first, with a backup file. Later there may be encrypted sync for a yearly fee, because that one costs money to run every year.', 'De início, com um ficheiro de cópia. Mais tarde poderá haver sincronização cifrada por um valor anual, porque essa custa dinheiro todos os anos.') : c.t('Today, with a backup file. Later there may be encrypted sync for a yearly fee, because that one costs money to run every year.', 'Hoje, com um ficheiro de cópia. Mais tarde poderá haver sincronização cifrada por um valor anual, porque essa custa dinheiro todos os anos.')],
      ...(soon ? [] : [why]),
    ].map(([q, a]) => foldHTML(q, [a], q === why[0] && soon)).join('')}</div></section></main>${landFootHTML(c)}</div>`;
}
