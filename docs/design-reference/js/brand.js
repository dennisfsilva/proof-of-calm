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
function sharePage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-share', title: c.t('What a link shows', 'O que mostra uma ligação') });
  return [];
}
