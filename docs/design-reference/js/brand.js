/* The mark outside the pages: in one colour, cut to a shape as an icon, and the picture a link shows.
   Each is (c, page) => [] or a list of things to destroy. */
function iconsPage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-icons', title: c.t('The icons', 'Os ícones') });
  return [];
}
function sharePage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-share', title: c.t('What a link shows', 'O que mostra uma ligação') });
  return [];
}
