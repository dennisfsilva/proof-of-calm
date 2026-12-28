/* The legal pages and the pages a person lands on by accident. Each is (c, page) => [] or a list of things to destroy.
   The frame round them: sitePageHTML in js/public.js. Their words: kit/legal-words.js. */
/** c.screen says which one: terms, privacy, risk, cookies or contact. */
function legalPage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-legal', title: { terms: c.t('Terms', 'Termos'), privacy: c.t('Privacy', 'Privacidade'), risk: c.t('Risk', 'Risco'), cookies: 'Cookies', contact: c.t('Contact', 'Contacto') }[c.screen] });
  return [];
}
/** c.screen says which one: uk, offline or notfound. */
function servicePage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-service', title: { uk: c.t('Not in the United Kingdom', 'No Reino Unido, não'), offline: c.t('No connection', 'Sem ligação'), notfound: c.t('Page not found', 'Página não encontrada') }[c.screen] });
  return [];
}
