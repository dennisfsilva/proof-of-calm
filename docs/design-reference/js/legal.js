/* The legal pages and the pages a person lands on by accident. Each is (c, page) => [] or a list of things to destroy.
   The frame round them: sitePageHTML in js/public.js. Their words: kit/legal-words.js. */
const LEGAL = POC.legalWords;
const LEGAL_PAGES = ['terms', 'privacy', 'risk', 'cookies', 'contact'];

/** A pair in this language, with its blanks and its links. */
function legalSay(c, pair) {
  return c.t(...pair)
    .replace(/\{(\w+)\}/g, (_, key) => `<span class="blank-name">[${c.t(...LEGAL.blanks[key])}]</span>`)
    .replace(/\[\[(\w+)\|(.+?)\]\]/g, (_, to, name) => `<a href="${c.href(to)}">${name}</a>`)
    .replace(/<<(.+?)\|(.+?)>>/g, (_, url, name) => `<a href="${url}" rel="noopener">${name}</a>`);
}
/** What is true in this state: { soon } and { open } hold for one of the two, anything else for both. */
const legalNow = (c, x) => (Array.isArray(x) || !(x.soon || x.open) ? x : x[c.app === 'soon' ? 'soon' : 'open']);

/** A table whose first column names the row; below 600 px it is one block a row (css/site.css). */
function legalTableHTML(c, { head, rows }) {
  const [first, ...more] = head.map((x) => c.t(...x));
  return `<table class="is-stack"><thead><tr>${[first, ...more].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => legalNow(c, r)).filter(Boolean).map(([name, ...cells]) => `<tr><th scope="row">${legalSay(c, name)}</th>${cells.map((x, i) => `<td data-th="${more[i]}">${legalSay(c, x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
/** The dated falls. A coin's name stands once, at its first row; a screen reader hears it at every row. */
function fallsHTML(c) {
  const { caption, head, rows, source } = LEGAL.risk.falls, day = (d) => `<span class="nw">${c.f.date(d, { short: true })}</span>`;
  return `<table class="falls"><caption class="vh">${c.t(...caption)}</caption><thead><tr>${head.map((x) => `<th scope="col">${c.t(...x)}</th>`).join('')}</tr></thead><tbody>${rows.map(([coin, high, low, fall], i) => {
    const again = rows[i - 1]?.[0] === coin;
    return `<tr${again ? ' class="is-again"' : ''}><th scope="row">${again ? `<span class="vh">${coin}</span>` : coin}</th><td><b>${c.f.pct(fall / 100, { digits: 0, sign: false })}</b></td><td>${day(high)}</td><td>${day(low)}</td></tr>`;
  }).join('')}</tbody></table><p class="sources">${c.t(...source)}</p>`;
}
/** One entry of a section's body. */
function legalBlockHTML(c, entry) {
  const x = legalNow(c, entry);
  if (!x) return '';
  if (Array.isArray(x)) return `<p>${legalSay(c, x)}</p>`;
  if (x.fixed) return `<p>${legalSay(c, LEGAL.fixed[x.fixed])}</p>`;
  if (x.list) return `<ul>${x.list.map((li) => `<li>${legalSay(c, li)}</li>`).join('')}</ul>`;
  if (x.table) return legalTableHTML(c, x.table);
  if (x.falls) return fallsHTML(c);
  if (x.links) return `<ul>${x.links.map(([url, name]) => `<li><a href="${url[c.lang] ?? url}" rel="noopener">${c.t(...name)}</a></li>`).join('')}</ul>`;
  if (x.checked) return `<p class="sources">${c.t(...LEGAL.risk.checked[x.many ? 1 : 0]).replace('{on}', c.f.date(x.checked))}</p>`;
  /* a field the owner leaves empty shows no line; one that brings its own words is not a blank */
  if (x.fields) return `<dl class="legal-fields">${x.fields.filter(([key, , says]) => says || LEGAL.blanks[key]).map(([key, name, says]) => `<div><dt>${c.t(...name)}</dt><dd>${legalSay(c, says ?? [`{${key}}`, `{${key}}`])}</dd></div>`).join('')}</dl>`;
  return '';
}
/** The five names in one order at one place on every legal page; the page being read is no link. */
const siblingsHTML = (c) => `<nav class="siblings" aria-label="${c.t(...LEGAL.siblings)}"><ul>${LEGAL_PAGES.map((to) => `<li>${to === c.screen ? `<span class="link is-here" aria-current="page">${c.t(...LEGAL.names[to])}</span>` : `<a class="link" href="${c.href(to)}">${c.t(...LEGAL.names[to])}</a>`}</li>`).join('')}</ul></nav>`;

/** c.screen says which one: terms, privacy, risk, cookies or contact. */
function legalPage(c, page) {
  const words = LEGAL[c.screen], sections = words.sections.filter((s) => !s.at || s.at === c.app), version = legalSay(c, LEGAL.version);
  /* somebody who comes to write is not met by a date, so on Contact it ends the page */
  const last = c.screen === 'contact';
  page.innerHTML = sitePageHTML(c, {
    cls: 'is-legal',
    title: c.t(...LEGAL.names[c.screen]),
    lead: legalSay(c, legalNow(c, words.lead)),
    date: last ? '' : version,
    index: words.index ? sections.map((s) => [s.id, c.t(...s.h)]) : null,
    body: `<div class="text">${sections.map((s) => `<section><h2 id="${s.id}">${c.t(...s.h)}</h2>${s.body.map((x) => legalBlockHTML(c, x)).join('')}</section>`).join('')}${last ? `<p class="sources legal-version">${version}</p>` : ''}</div>`,
    aside: siblingsHTML(c),
    asideFirst: true,
  });
  return [];
}

/** The ways on from a page that is not the one somebody wanted: a name, and what is there. */
const waysHTML = (c, list, label) => `<nav class="go-on" aria-label="${label}"><ul>${list.map(([to, name, what]) => `<li><a href="${c.href(to)}"><b>${c.t(...(name ?? LEGAL.names[to]))}</b><span>${c.t(...what)}</span></a></li>`).join('')}</ul></nav>`;
/** The foot of the two pages whose reader can follow no link to the rest of the site: the page is not for them, or there is no connection. */
const shortFootHTML = (c) => `<footer class="land-last"><p class="quiet">${c.t('Not an exchange, a wallet or an adviser. Crypto can lose almost all its value.', 'Não é uma corretora, uma carteira nem um consultor. A cripto pode perder quase todo o valor.')}</p></footer>`;
/** The top of the same two pages: the mark and the name, which lead nowhere. ways: what stands across from them. */
const shortTopHTML = (ways = '') => `<header class="land-top"><span class="brand">${mark(30)}Proof of Calm</span>${ways}</header>`;
/** The page shown in the United Kingdom has a header and a foot of its own: nothing on it leads to a tool, Pricing or the app (ADR-0029). */
const ukHTML = (c) => `<div class="site is-${c.lang} is-service">${shortTopHTML(`<nav aria-label="${c.t('Language', 'Idioma')}">${langHTML(c)}</nav>`)}
  <main class="site-main"><h1>${c.t(...LEGAL.uk.title)}</h1><p class="site-lead">${c.t(...LEGAL.uk.lead)}</p><div class="site-body">${waysHTML(c, LEGAL.uk.ways, c.t(...LEGAL.siblings))}</div></main>
  ${shortFootHTML(c)}</div>`;

/** c.screen says which one: uk, offline or notfound. */
function servicePage(c, page) {
  if (c.screen === 'uk') { page.innerHTML = ukHTML(c); return []; }
  const words = LEGAL[c.screen];
  const body = c.screen === 'notfound' ? waysHTML(c, words.ways, c.t('Where to go next', 'Por onde seguir')) : `<p class="service-go"><a class="btn" href="${c.href('home')}">${c.t(...words.app)}</a></p>`;
  const alone = c.screen === 'offline' ? { top: shortTopHTML(), foot: shortFootHTML(c) } : {};
  page.innerHTML = sitePageHTML(c, { cls: 'is-service', title: c.t(...words.title), lead: c.t(...words.lead), body, ...alone });
  return [];
}
