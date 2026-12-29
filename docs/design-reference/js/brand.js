/* The mark outside the pages: in one colour, cut to a shape as an icon, and the picture a link shows.
   Each page is (c, page) => [] or a list of things to destroy. Both are for the owner's eye and are no part of the site.
   The measures in MARK_ICONS are for tools/icons/mark.ts, and LINK_PICTURES for the script that will make the pictures of the links. */

/* ---------- the icons: every measure a later session copies ---------- */
/** Each stripe is [x, width], the oldest first. `box` is the side of the square they are measured on. */
const MARK_ICONS = {
  /** The mark in colour, as base.js draws it: favicon.svg, icon-192, icon-512. The ground shows between the stripes. */
  plain: { box: 32, corner: 7.4, stripes: [[0, 10.4], [11.6, 7.4], [20.2, 5.6], [27, 5]] },
  /** One ink. The widths say the age: 6, 3, 2 and 2 parts of 16 with one part between them, so that at 16, 32, 48, 96 and 192 px
      every edge falls on a whole pixel. The ground between the stripes is wider than in the coloured mark, because it does alone what
      the shades do there. */
  mono: { box: 32, corner: 7.4, stripes: [[0, 12], [14, 6], [22, 4], [28, 4]] },
  /** The same at 24 px, on whole pixels of its own. */
  mono24: { box: 24, corner: 5.55, stripes: [[0, 8], [10, 4], [16, 3], [21, 3]] },
  /** icon-maskable: no corners of its own, and the first and last stripe run on to the edge. All four stand inside the central 80 %
      (x from 51 to 461), so a phone may cut any shape and all four are left. */
  maskable: { box: 512, corner: 0, stripes: [[0, 177], [194, 104], [315, 79], [411, 101]] },
  /** apple-touch-icon: the proportions of `plain` on an opaque square. The phone rounds it. */
  apple: { box: 180, corner: 0, stripes: [[0, 58], [65, 42], [114, 31], [152, 28]] },
  /** icon-monochrome: `mono` in the middle of an empty square, this share of its side, so that it stands whole inside the central 80 %. */
  monoShare: 0.52,
};
/** An icon as SVG. `ink`: one colour for all four; without it they take the four colours of the mark by day, with white between them.
    The white is drawn only there, a little under the stripes, so no white line shows around a cut on a dark ground. */
const iconSVG = (m, size, { ink = '', cls = '' } = {}) => {
  const id = 'ic' + ++ids, b = m.box, body = m.stripes.map(([x, w], i) => `<rect x="${x}" width="${w}" height="${b}" fill="${ink || `var(--day-i${i + 1})`}"/>`).join('');
  const gaps = ink ? '' : m.stripes.slice(1).map(([x], i) => { const from = m.stripes[i][0] + m.stripes[i][1] - b / 100; return `<rect x="${n2(from)}" width="${n2(x + b / 100 - from)}" height="${b}" fill="#fff"/>`; }).join('');
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 ${b} ${b}" width="${size}" height="${size}" aria-hidden="true">${m.corner ? `<clipPath id="${id}"><rect width="${b}" height="${b}" rx="${m.corner}"/></clipPath>` : ''}<g${m.corner ? ` clip-path="url(#${id})"` : ''}>${gaps}${body}</g></svg>`;
};
const monoSVG = (size, ink = 'currentColor') => iconSVG(size === 24 ? MARK_ICONS.mono24 : MARK_ICONS.mono, size, { ink });

/** The four shapes Android phones cut, on a square of 100. */
const PHONE_CUTS = {
  circle: 'M50 0A50 50 0 0 1 50 100A50 50 0 0 1 50 0Z',
  square: 'M18 0H82A18 18 0 0 1 100 18V82A18 18 0 0 1 82 100H18A18 18 0 0 1 0 82V18A18 18 0 0 1 18 0Z',
  squircle: (() => { const p = []; for (let i = 0; i < 96; i++) { const t = (i / 96) * 2 * Math.PI, s = (v) => Math.sign(v) * Math.abs(v) ** 0.46; p.push(`${n2(50 + 50 * s(Math.cos(t)))} ${n2(50 + 50 * s(Math.sin(t)))}`); } return `M${p.join('L')}Z`; })(),
  drop: 'M50 0A50 50 0 0 1 100 50V88A12 12 0 0 1 88 100H50A50 50 0 0 1 50 0Z',
};
/** A picture of 100 by 100 cut to a shape. */
const cutHTML = (shape, size, inner, ground = 'none') => { const id = 'cu' + ++ids; return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><clipPath id="${id}"><path d="${PHONE_CUTS[shape]}"/></clipPath><g clip-path="url(#${id})"><rect width="100" height="100" fill="${ground}"/>${inner}</g></svg>`; };
const maskableIn = () => iconSVG(MARK_ICONS.maskable, 100);
const themedIn = (ink) => { const s = MARK_ICONS.monoShare * 100; return `<g transform="translate(${50 - s / 2} ${50 - s / 2})">${monoSVG(s, ink)}</g>`; };

function iconsPage(c, page) {
  const sizes = [192, 96, 48, 32, 24, 16];
  const ladder = (night) => `<figure class="ink-panel${night ? ' is-night' : ''}"><div class="ladder">${sizes.map((s) => `<span>${monoSVG(s)}<small>${s}</small></span>`).join('')}</div></figure>`;
  /* a phone's own colours for a themed icon: [ground, ink]. They are the phone's and not ours */
  const themed = [['#d7e3f8', '#1f3a5f'], ['#dbe7cf', '#2f4423'], ['#23364d', '#c5dcff'], ['#4a2c22', '#ffdbcc']];
  const words = { plain: c.t('Uncut', 'Sem corte'), circle: c.t('Circle', 'Círculo'), square: c.t('Square', 'Quadrado'), squircle: c.t('Squircle', 'Arredondado'), drop: c.t('Drop', 'Gota') };
  const wall = (night) => `<figure class="phone-wall${night ? ' is-night' : ''}"><ul>${Object.keys(words).map((k) => `<li>${k === 'plain' ? iconSVG(MARK_ICONS.plain, 56) : cutHTML(k, 56, maskableIn())}<span>${words[k]}</span></li>`).join('')}</ul></figure>`;
  const grey = '<li><i></i></li>', phone = (night) => `<figure class="phone-wall is-phone${night ? ' is-night' : ''}"><ul>${grey.repeat(5)}<li>${iconSVG(MARK_ICONS.apple, 60, { cls: 'is-apple' })}<span>Proof of Calm</span></li>${grey.repeat(2)}</ul></figure>`;
  const part = (id, title, say, body) => `<section class="show" aria-labelledby="h-${id}"><div class="show-say"><h2 id="h-${id}">${title}</h2><p>${say}</p></div><div class="show-in">${body}</div></section>`;
  page.innerHTML = sitePageHTML(c, { cls: 'is-icons', title: c.t('The icons', 'Os ícones'),
    lead: c.t('One mark, for the places that take away its colours or its corners.', 'Um só símbolo, para os sítios que lhe tiram as cores ou os cantos.'),
    date: c.t('A page to review. It is not part of the site.', 'Uma página para rever. Não faz parte do site.'),
    body: part('ink', c.t('In one colour', 'Numa só cor'), c.t('With one ink the widths tell the age: the oldest is the widest. The space between them is wider here than in colour, so four stripes stay four at 16 pixels.', 'Com uma só tinta, é a largura que diz a idade: a mais antiga é a mais larga. O espaço entre elas é maior do que a cores, para que a 16 píxeis continuem a ser quatro.'), `<div class="bleed">${ladder(false)}${ladder(true)}</div>`)
      + part('use', c.t('Where one colour is all there is', 'Onde só há uma cor'), c.t('Android’s themed icons, a pinned tab in a browser, and paper.', 'Os ícones temáticos do Android, um separador fixo no navegador e o papel.'), `<div class="uses"><figure class="themed"><div>${themed.map(([g, i]) => cutHTML('circle', 64, themedIn(i), g)).join('')}</div><figcaption>${c.t('Themed icon', 'Ícone temático')}</figcaption></figure>
        <figure class="pinned"><div><i class="is-on">${monoSVG(16)}</i><i><b></b></i><i><b></b></i><i class="is-wide"><b></b><u></u></i></div><figcaption>${c.t('Pinned tab', 'Separador fixo')}</figcaption></figure>
        <figure class="stamped"><div>${monoSVG(48)}<span>Proof of Calm</span></div><figcaption>${c.t('Printed in black', 'Impresso a preto')}</figcaption></figure></div>`)
      + part('cut', c.t('Cut to a shape', 'Cortado pelo telemóvel'), c.t('An Android phone cuts the icon to its own shape. The stripes run to the edge, so there is no frame to cut into, and all four are left in every one.', 'Um telemóvel Android corta o ícone à sua maneira. As riscas vão até à margem, por isso não há moldura para cortar, e em todos os cortes ficam as quatro.'), `<div class="bleed">${wall(false)}${wall(true)}</div>`)
      + part('apple', c.t('On an iPhone', 'Num iPhone'), c.t('A full square. The phone rounds it.', 'Um quadrado cheio. É o telemóvel que o arredonda.'), `<div class="bleed is-two">${phone(false)}${phone(true)}</div>`) });
  return [];
}

/* ---------- the picture a link shows ---------- */
/**
 * 1200 × 630, one stripe of a real strip opened as it opens in the app, with the sentence in it. The opened stripe stands in the middle 630,
 * so an app that cuts the picture to a square cuts stripes away and no word.
 * who: the sample record; id: the purchase that opens; open: its width; wide: the width the strip is laid out at. A strip wider than the
 * picture is moved so that the opened stripe stands in the middle.
 * To make the files: open #share?lang=en and #share?lang=pt by day, wait for the fonts, give the .og in .og-host[data-file] a --k of 1
 * and its host a width of 1200 px, and take it.
 */
const LINK_PICTURES = {
  site: { file: 'og', who: 'long', id: 'p130', open: 600, wide: 1200, year: 7, notches: true, say: ['Your crypto,<br>purchase by<br>purchase.', 'A tua cripto,<br>compra a<br>compra.'], size: [80, 84],
    alt: ['Your crypto, purchase by purchase. The headline stands in one open stripe, among eleven years of purchases, dark at the left and light at the right.', 'A tua cripto, compra a compra. O título está numa risca aberta, no meio de onze anos de compras, escuras à esquerda e claras à direita.'], title: ['Proof of Calm', 'Proof of Calm'],
    what: ['A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it.', 'Um registo privado da cripto que compras: quanto pagaste, quanto vale e há quanto tempo a tens.'] },
  /* laid out wider than the picture, so that the day a purchase turns a year old, where one shade ends and the next begins, stands in the middle */
  calculator: { file: 'og-365', who: 'steady', id: 'p16', open: 600, wide: 2280, year: 9, notches: false, say: ['When does<br>crypto turn<br>365 days old?', 'Quando é que<br>a cripto faz<br>365 dias?'], size: [80, 78],
    alt: ['Purchases as stripes. One of the last twelve months stands open and asks: When does crypto turn 365 days old?', 'Compras em riscas. Uma dos últimos doze meses está aberta e pergunta: Quando é que a cripto faz 365 dias?'], title: ['When does crypto turn 365 days old?', 'Quando é que a cripto faz 365 dias?'],
    what: ['In Portugal, 365 days matter for tax. Enter the day you bought and see when.', 'Em Portugal, os 365 dias contam para o IRS. Escreve o dia em que compraste e vê quando.'] },
};
function mountOg(c, host, o) {
  const M = POC.model(o.who, 'ordinary'), list = stripesOf(M).map((s) => ({ ...s, min: s.id === o.id ? o.open : undefined })), p = M.held.find((q) => q.id === o.id);
  host.innerHTML = `<div class="og" lang="${c.lang}"><div class="strip-host" style="width:${o.wide}px"></div></div>`;
  const og = host.firstChild, strip = mountStrip($('.strip-host', og), { c: { ...c, M }, list, height: 630, labels: 0, year: o.year }), k = strip.cellOf(o.id), left = o.wide > 1200 ? 600 - (k.x0 + k.x1) / 2 : 0, x = k.x0 + left, per = (k.x1 - k.x0) / exactYears(p.age);
  $('.strip-host', og).style.left = `${n2(left)}px`;
  const cuts = o.notches ? Array.from({ length: p.age.years }, (_, i) => `<i class="cut${(i + 1) % 5 ? '' : ' is-five'}" style="left:${n2((i + 1) * per)}px"><b>${i + 1}</b></i>`).join('') : '';
  og.insertAdjacentHTML('beforeend', `<div class="og-open ${tone(p.age.years)}" style="left:${n2(x)}px;width:${n2(k.x1 - k.x0)}px"><p class="og-say" style="font-size:${c.t(...o.size)}px">${c.t(...o.say)}</p><p class="og-name">${monoSVG(48)}Proof of Calm</p>${cuts}</div>`);
  const fit = () => og.style.setProperty('--k', host.clientWidth / 1200);
  fit();
  const unwatch = onResize(host, fit);
  return { destroy() { unwatch(); strip.destroy(); } };
}
function sharePage(c, page) {
  const pic = (key, more = '') => `<div class="og-host" data-og="${key}" role="img" aria-label="${c.t(...LINK_PICTURES[key].alt)}"${more}></div>`;
  const chat = (key, night) => `<figure><div class="chat${night ? ' is-night' : ''}"><div class="bubble">${pic(key)}<p><b>${c.t(...LINK_PICTURES[key].title)}</b><span>${c.t(...LINK_PICTURES[key].what)}</span><small>proofofcalm.com</small></p></div></div><figcaption>${night ? c.t('In a chat, by night', 'Numa conversa, de noite') : c.t('In a chat, by day', 'Numa conversa, de dia')}</figcaption></figure>`;
  const part = (key, title, say) => `<section class="link-show" aria-labelledby="h-${key}"><h2 id="h-${key}">${title}</h2><p>${say}</p>${pic(key, ` data-file="${LINK_PICTURES[key].file}-${c.lang}"`)}
    <div class="seen">${chat(key, false)}${chat(key, true)}<figure><div class="square">${pic(key)}</div><figcaption>${c.t('Cut to a square', 'Cortada em quadrado')}</figcaption></figure></div></section>`;
  page.innerHTML = sitePageHTML(c, { cls: 'is-share', title: c.t('What a link shows', 'O que mostra uma ligação'),
    lead: c.t('One stripe opens and says the sentence. The picture speaks the language of the page that is shared.', 'Uma risca abre-se e diz a frase. A imagem fala a língua da página partilhada.'),
    date: c.t('A page to review. It is not part of the site.', 'Uma página para rever. Não faz parte do site.'),
    body: part('site', c.t('The site', 'O site'), c.t('For every page but the calculator.', 'Para todas as páginas menos a calculadora.')) + part('calculator', c.t('The calculator', 'A calculadora'), c.t('Its title is a question people pass on.', 'O título é uma pergunta que as pessoas passam umas às outras.')) });
  return $$('.og-host', page).map((h) => mountOg(c, h, LINK_PICTURES[h.dataset.og]));
}
