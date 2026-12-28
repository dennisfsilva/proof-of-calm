/* The pages of the site that are tools: the calculator, What to keep, the guide, and the two answers to one question.
   Each is (c, page) => [] or a list of things to destroy. The frame round them: sitePageHTML in js/public.js. */
function calculator(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-calculator', title: c.t('When does crypto turn 365 days old?', 'Quando é que a cripto faz 365 dias?') });
  return [];
}
function keepList(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-keep', title: c.t('What to keep', 'O que guardar') });
  return [];
}
function guide(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-guide', title: c.t('How Portugal taxes crypto', 'Como a cripto paga IRS em Portugal') });
  return [];
}
/** c.arg says which answer it was: yes or no. */
function answerPage(c, page) {
  page.innerHTML = sitePageHTML(c, { cls: 'is-answer', title: c.t('Thank you', 'Obrigado') });
  return [];
}
