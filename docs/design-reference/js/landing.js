/* The public page. Its picture is the real eleven-year record; below it stand the app's own pieces, live. */
const RAISED = 'p86';
const demoOf = { new: ['Three weeks', 'Três semanas'], steady: ['Three years', 'Três anos'], long: ['Eleven years', 'Onze anos'] };
/** The reader's own purchase is counted to their own today; the sample ends earlier. Whichever is later, so that a slow clock harms nobody. */
const latest = (c) => { const real = new Date().toLocaleDateString('sv'); return real > c.M.today ? real : c.M.today; };
const startHTML = (c) => `<a class="btn" href="${c.device === 'iphone' ? c.href('install') : c.href('first') + '?person=none'}">${c.w.start}</a>`;

/** The credit of the closes, word for word from packages/data/DATA-LICENSE.md ("Credit") and, in Portuguese, the sentence approved on this page. Kraken's own closes stand alone in the published files until 26 November 2026; Bitstamp's join on the 27th. No amount here is converted, so the ECB's rates are not named. */
const creditOf = (c, M) => (M.asOf >= '2026-11-27'
  ? c.t('Reference closes derived from Kraken and Bitstamp public data, or Kraken\u2019s own close where it is the only one', 'Fechos de referência derivados de dados públicos da Kraken e da Bitstamp; nos dias em que só há o da Kraken, é esse que vale')
  : c.t('Reference closes: Kraken\u2019s own daily closes, from Kraken public data', 'Fechos de referência: os fechos diários da própria Kraken, de dados públicos da Kraken'));
/** Under every chart, and once as the last line of a page that shows a value and has no chart. */
const creditHTML = (c, M) => `<p class="credit">${creditOf(c, M)}</p>`;

function landingHTML(c) {
  const soon = c.app === 'soon';
  return `<div class="land is-${c.lang}"><main>
    <section class="land-first">${landTopHTML(c)}
      <div class="land-say"><h1>${c.t('Your crypto, <br>purchase <span class="nw">by purchase.</span>', 'A tua cripto, <br>compra <span class="nw">a compra.</span>')}</h1>
        <div class="land-do"><p class="land-lead">${c.t('A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it.', 'Um registo privado da cripto que compras: quanto pagaste, quanto vale e há quanto tempo a tens.')}</p>
          ${soon ? `<div class="land-go"><a class="btn" href="#h-hard" data-to="h-hard">${c.t('See a sample', 'Ver um exemplo')}</a></div><p class="land-when">${opensHTML(c)} <span class="nw">${c.t('No joke.', 'E não é mentira.')}</span></p>` : `<div class="land-go">${startHTML(c)}<p class="quiet">${c.w.startSmall}</p></div><a class="link is-try" href="#home?person=steady&amp;day=ordinary&amp;sample=1">${c.w.tryIt}</a>`}</div></div>
      <figure class="land-strip"><figcaption class="land-words"></figcaption><div class="strip-host"></div></figure>
      <div class="land-foot"><p class="motto" lang="en">Proof of work. <span class="nw">Proof of stake.</span> <span class="nw">Proof of calm.</span></p><p class="land-sample">${c.t('A sample. Your record starts with one\u00a0purchase.', 'Um exemplo. O teu registo começa com uma\u00a0compra.')}<span class="land-touch">${c.t('Touch a stripe to see which purchase it is.', 'Toca numa risca para veres que compra é.')}</span></p></div></section>

    <section class="land-hard" aria-labelledby="h-hard"><div class="land-text"><h2 id="h-hard">${c.t('See it on a hard day', 'Vê como fica num dia difícil')}</h2>
        <p><span class="hard-say"></span> ${c.t('We chose a hard year for the sample on purpose.', 'Foi de propósito que escolhemos um ano difícil para o exemplo.')}</p>
        <p>${c.t('The stripes know nothing of prices. On the worst day they look as they did on the best.', 'As riscas não querem saber de preços. No pior dia estão como no melhor.')}</p>
        <p class="choice-name" id="p-sample">${c.t('Choose a sample', 'Escolher um exemplo')}</p>
        <div class="choice" role="group" aria-labelledby="p-sample">${Object.entries(demoOf).map(([k, v]) => `<button type="button" data-demo="${k}" aria-pressed="${own.demo === k}">${c.t(...v)}</button>`).join('')}</div>
        <p class="land-open"></p></div>
      <div class="demo"></div></section>

    <section class="land-date" aria-labelledby="h-date"><div class="land-text"><h2 id="h-date">${c.t('Try it with one date', 'Experimenta com uma data')}</h2>
        <p>${c.t('The day you bought is all it takes to see how old that purchase is.', 'Basta o dia em que compraste para saberes a idade dessa compra.')}${c.rule ? c.t(' In Portugal, the tax rule counts the days too.', ' Em Portugal, o IRS também conta os dias.') : ''}</p>
        <div class="field-row"><label for="tried">${c.t('The day you bought', 'O dia em que compraste')}</label><div class="input"><input type="date" id="tried" value="${own.tried}" min="2009-01-03" max="${latest(c)}" aria-describedby="e-tried"></div></div></div>
      <div class="tried" aria-live="polite"></div></section>

    <section class="land-plain" aria-labelledby="h-plain"><h2 id="h-plain">${soon ? c.t('What it will do <br>and what it won’t', 'O que vai fazer <br>e o que não vai') : c.t('What it does <br>and doesn’t do', 'O que faz <br>e o que não faz')}</h2>${pieceHTML(c)}<div class="plain-grid">
        <div><h3>${soon ? c.t('It will keep', 'Vai guardar') : c.t('It keeps', 'Guarda')}</h3><p>${c.t('Every purchase, sale and transfer, with its date, its price and where it is. All of it on your device, and all of it in one file you can take with you.', 'Todas as compras, vendas e transferências, com a data, o preço e o sítio onde estão. Tudo no teu dispositivo, e tudo num ficheiro que podes levar contigo.')}</p></div>
        <div><h3>${soon ? c.t('It will read', 'Vai ler') : c.t('It reads', 'Lê')}</h3><p>${soon ? c.t('At first, the files you can export from Kraken and Trade Republic. The rest you will type in: what you paid and the day are enough to begin.', 'De início, os ficheiros que a Kraken e a Trade Republic te deixam exportar. O resto vais escrever tu: para começar, basta o que pagaste e o dia.') : c.w.reads}</p></div>
        <div><h3>${soon ? c.t('It will leave out', 'Vai deixar de fora') : c.t('It leaves out', 'Deixa de fora')}</h3><p>${c.t('Price alerts. Your phone has enough to say. News, market movers and rewards for opening it every day: they will find you anyway. And your exchange login, which is none of our business.', 'Alertas de preço. O teu telemóvel já fala que chegue. Notícias, as maiores subidas do dia e prémios por abrires a aplicação todos os dias: hão de encontrar-te na mesma. E o acesso à tua corretora, que não é da nossa conta.')}</p></div>
        <div><h3>${soon ? c.t('It will cost', 'Vai custar') : c.t('It costs', 'Custa')}</h3><p>${c.t('Nothing.', 'Nada.')} ${soon ? c.t('The record itself will be free.', 'O registo em si vai ser grátis.') : c.w.freeRecord} ${c.w.plus} <a href="${c.href('pricing')}">${c.t('Pricing', 'Ver o preço')}</a></p></div></div></section>

    ${privateHTML(c)}${makerHTML(c)}${soon ? soonEndHTML(c) : endHTML(c) + mailHTML(c)}
  </main>${landFootHTML(c, { tools: false })}</div>`;
}

/** One purchase of each age from the sample record, as Holdings lists them: a real piece of the app beside the words. */
function pieceHTML(c) {
  const L = POC.model('long', 'ordinary'), pick = [11, 8, 6, 4, 2, 0].map((n) => L.held.find((p) => p.age.years === n && p.coin === 'BTC')).filter(Boolean);
  return `<div class="sample-piece"><p class="piece-s"><b>${c.t('Six purchases and what each one cost.', 'Seis compras e quanto custou cada uma.')}</b><br>${c.w.sample}</p><ul class="rows">${pick.map((p) => `<li><span class="row"><span class="row-band">${bandHTML(p.age, 76 / 11.1)}</span><span class="row-age">${Cap(c.f.time(p.date, L.today))}</span><span class="row-date">${c.f.date(p.date, { short: true })}</span><span class="row-paid t">${c.f.money(p.paid)}</span></span></li>`).join('')}</ul></div>`;
}

function landing(c, page) {
  page.innerHTML = landingHTML(c);
  mountPublic(c, page);
  const L = POC.model('long', 'ordinary'), words = $('.land-words', page), cl = { ...c, M: L };
  /* its words first, so that the picture is read as purchases with dates and never as a chart of prices */
  const wordsOf = (p) => `<span>${c.t('Each stripe is one purchase, <span class="piece">a shade deeper for every year held.</span>', 'Cada risca é uma compra <span class="piece">e escurece um tom a cada ano que passa.</span>')}</span><b>${c.t(`This one is ${c.f.time(p.date, L.today)} old.`, `Esta tem ${c.f.time(p.date, L.today)}.`)}</b><span>${c.t(`${POC.name[p.coin]}, bought ${c.f.date(p.date)} for ${c.f.money(p.paid)}.`, `${POC.name[p.coin]}, ${c.f.money(p.paid)} a ${c.f.date(p.date)}.`)}</span>`, tell1 = (p) => { words.innerHTML = wordsOf(p); };
  const raised = L.purchases.find((p) => p.id === RAISED);
  const intro = () => tell1(raised);
  intro();
  /* room for the longest of these lines, so that the strip stands still under a finger */
  const kinds = [...new Map(L.held.map((p) => [wordsOf(p).replace(/<[^>]+>/g, '').replace(/[a-zç]+/gi, (x) => x.length).replace(/\d/g, '8'), p])).values()];
  const room = () => {
    const probe = document.createElement('div');
    probe.className = 'is-probe';
    probe.innerHTML = kinds.map((p) => `<div class="land-words">${wordsOf(p)}</div>`).join('');
    words.after(probe);
    words.style.minHeight = Math.max(...[...probe.children].map((x) => x.offsetHeight)) + 'px';
    probe.remove();
  };
  let stripH = 200;
  const strip = mountStrip($('.land-strip .strip-host', page), { c: cl, list: stripesOf(L), raise: RAISED, labels: isWide() ? 25 : 21, year: isWide() ? 6 : undefined,
    height: () => stripH,
    follow: { label: c.t('The sample’s purchases, oldest first', 'As compras do exemplo, da mais antiga à mais recente'), say: (p) => `${POC.name[p.coin]}. ${c.f.time(p.date, L.today)}. ${c.f.date(p.date)}, ${c.f.money(p.paid)}.`, show: tell1, rest: intro } });
  /* the first screen ends exactly where the window does: the strip takes what the words leave */
  const tall = () => { room(); stripH = within(stripH + innerHeight - $('.land-first', page).offsetHeight, isWide() ? 190 : 120, isWide() ? 540 : 320); strip.draw(); };
  tall();
  document.fonts.ready.then(() => page.contains(strip.host) && tall());
  addEventListener('resize', tall);
  /* once: eleven years come in from the left, and then the one purchase that the words are about steps forward */
  if (!still() && !own.played.has('landing')) {
    own.played.add('landing');
    const both = [strip.host, words], there = () => both.forEach((e) => e.classList.remove('is-coming'));
    both.forEach((e) => e.classList.add('is-coming'));
    $('.strip-touch', strip.host).animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 950, delay: 60, easing: 'cubic-bezier(.4,.05,.3,1)', fill: 'backwards' }).finished.then(there, there);
  }

  /* a hard day, with the app's own pieces */
  let demo = null;
  const day = c.day === 'down2' ? 'down2' : 'down';
  const hard = () => {
    const M = POC.model(own.demo, day), cd = { ...of(c, M), person: own.demo, day, hidden: false, amt: (x) => `<span class="amt">${x}</span>`, plain: (x) => x, rule: false }, young = isYoung(M), host = $('.demo', page);
    demo?.destroy();
    host.innerHTML = `<p class="demo-tag">${c.w.sample}</p><div class="demo-in"><div class="say" data-readout></div><div class="strip-host"></div><div class="line"></div>${young ? `<section class="mine"><h3>${Cap(monthsOf(cd, M))}</h3>${monthHTML(cd, M, true)}</section>` : `<div class="chart-host" data-chart="value"></div>${rangesHTML(cd, M)}`}<p class="credit">${creditOf(c, M)}</p></div>`;
    demo = mountPicture(cd, M, host, { sample: true, stripHeight: () => (isWide() ? 104 : 96), labels: isWide() ? 20 : 19, chartHeight: () => (isWide() ? 252 : 206) });
    $('.hard-say', page).textContent = `${c.f.date(M.today)}${{ new: c.t(': three purchases in, and a third under.', ': três compras, e já valem menos um terço do que custaram.'), ...(day === 'down2' ? { steady: c.t(': almost three years in, and 11\u00a0% under.', ': quase três anos a comprar, e tudo vale menos 11\u00a0% do que custou.'), long: c.t(', the same day: almost eleven years in, and worth less than half of what it was at its highest.', ', o mesmo dia: quase onze anos a comprar, e tudo vale menos de metade do que valeu no máximo.') } : { steady: c.t(': three years in, and a third under.', ': três anos a comprar, e tudo vale menos um terço do que custou.'), long: c.t(', the same day: eleven years in, and worth less than half of what it was at its highest.', ', o mesmo dia: onze anos a comprar, e tudo vale menos de metade do que valeu no máximo.') }) }[own.demo]}`;
    if (c.app !== 'soon') $('.land-open', page).innerHTML = `<a class="link" href="#home?person=${own.demo}&amp;day=${day}&amp;sample=1">${c.t('Open this record in the app', 'Abrir este registo na aplicação')}</a>`;
    for (const b of $$('[data-demo]', page)) b.setAttribute('aria-pressed', b.dataset.demo === own.demo);
  };
  hard();
  $('.land-hard .choice', page).addEventListener('click', (e) => { const b = e.target.closest('[data-demo]'); if (b) { own.demo = b.dataset.demo; hard(); } });

  /* one date of the reader's own */
  let rule = null, told = null, typing = 0, high = 0;
  const input = $('#tried', page), out = $('.tried', page);
  const tell = () => {
    clearTimeout(typing);
    const d = isDay(input.value) ? input.value : '', today = latest(c);
    if (d === told) return;
    told = d;
    const no = !d ? c.t('Choose the day you bought.', 'Escolhe o dia em que compraste.') : d > today ? c.t('That day has not come yet.', 'Esse dia ainda não chegou.') : d < '2009-01-03' ? c.t('Bitcoin did not exist yet.', 'A Bitcoin ainda não existia.') : '';
    input.setAttribute('aria-invalid', !!no);
    /* no day, no answer: its place stays as tall as it was, empty, and says why, so that nothing below it moves */
    if (no) { const h = out.offsetHeight; rule?.destroy(); rule = null; out.innerHTML = `<div style="min-height:${h}px"><p class="tried-none" id="e-tried">${no}</p></div>`; return; }
    own.tried = d;
    const age = POC.age(d, today), day365 = POC.addDays(d, 365);
    rule?.destroy();
    out.innerHTML = `<div class="field ${tone(age.years)}"><div class="field-in"><p class="lead">${age.days ? c.t('Held for', 'Contigo há') : c.t('Bought', 'Comprada')}</p>${bigAge(c, d, today, 'p')}<p class="under">${c.t(`Bought ${c.f.date(d)}`, `Comprada a ${c.f.date(d)}`)}</p></div><div class="ruler"></div></div>
      ${c.rule ? ruleHTML(c, c.w.day365({ date: d, day365, past365: day365 <= today }), c.w.leapNote({ date: d, day365 })) : ''}`;
    rule = ruler($('.ruler', out), age);
    hold();
  };
  const hold = () => { high = Math.max(high, out.offsetHeight); out.style.minHeight = high + 'px'; }, anew = () => { high = 0; out.style.minHeight = ''; hold(); };
  tell();
  const wide = onResize(out, anew);
  document.fonts.ready.then(() => out.isConnected && anew());
  /* between two digits a typed date is for a moment empty, or in the year 2, 20 and 201: that is no answer yet, and the next key gets time */
  let digit = false;
  input.addEventListener('keydown', (e) => { digit = /^\d$/.test(e.key); });
  const heard = () => { clearTimeout(typing); if (digit && !(isDay(input.value) && input.value >= '1000')) typing = setTimeout(tell, 900); else tell(); };
  input.addEventListener('input', heard);
  input.addEventListener('change', heard);
  input.addEventListener('blur', tell);
  inWords(c, input);

  return [strip, { destroy: () => { clearTimeout(typing); wide(); demo?.destroy(); rule?.destroy(); removeEventListener('resize', tall); } }];
}
