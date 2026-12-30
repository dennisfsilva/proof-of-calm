/* Every screen of the app but Home, Add and the landing page. */
const HOLLOW = (c) => c.t('Your first one fills all of this.', 'A primeira enche isto tudo.');
const facts = (list) => `<dl class="facts">${list.filter(Boolean).map(([k, v, cls = '']) => `<div class="${cls}"><dt>${k}</dt><dd class="t">${v}</dd></div>`).join('')}</dl>`;

/* ---------- the first visit: an empty record that is already a good screen ---------- */
function firstHTML(c, { behind = false } = {}) {
  const [now, next] = c.w.empty.split(/(?<=\.) /), H1 = behind ? 'p' : 'h1', here = c.w.countries[c.country], other = c.country === 'pt' ? 'ie' : 'pt';
  return `<div class="first">
    <div class="say is-empty"><p class="say-a"><span>${now}</span></p><${H1} class="say-first">${next}</${H1}></div>
    <div class="strip-part"><div class="strip-host${behind ? '' : ' is-shared'}"></div><a class="hollow-say" href="${c.href('add')}"><span class="vh">${HOLLOW(c)}</span></a></div>
    <div class="begin"><div class="ways"><a class="btn" href="${c.href('add')}">${icon('plus', 20, 2.2)}${c.t('Add a purchase', 'Adicionar uma compra')}</a>${c.device === 'installed' ? `<a class="btn is-plain" href="${c.href('restore')}">${c.w.restore}</a><a class="link is-small" href="${c.href('import')}">${c.w.import}</a>` : `<a class="btn is-plain" href="${c.href('import')}">${c.w.import}</a><a class="link is-small" href="${c.href('restore')}">${c.w.restore}</a>`}</div>
    ${c.device === 'iphone' && !behind ? `<p class="safari">${icon('about', 20, 2)}<span>${c.t('You are in Safari.', 'Estás no Safari.')} <a href="${c.href('install')}">${c.t('Put it on your Home Screen first', 'Põe-no primeiro no ecrã principal')}</a></span></p>` : ''}
    <section class="country" aria-label="${c.w.country}">${asksCountry(c) ? countriesHTML(c, { tag: behind ? 'p' : 'h2' }) : own.countryOk
      ? `<p>${icon('check', 20, 2.2)}<span>${c.w.country}: <b>${here}</b>${c.country === 'xx' && own.currency ? `, ${CURRENCIES(c)[own.currency].toLowerCase().replace('us ', 'US ')}` : ''}</span></p><button type="button" class="link is-small" data-country="ask">${c.t('Change', 'Mudar')}</button>`
      : `<p><span>${c.t(`This device suggests <b>${here}</b>.`, `Este dispositivo sugere <b>${here}</b>.`)}</span></p><div class="pair"><button type="button" class="btn is-plain is-small" data-country="ok">${c.t(`Yes, ${here}`, `Sim, ${here}`)}</button><button type="button" class="btn is-plain is-small" data-act="country:${other}">${c.w.countries[other]}</button></div>`}</section></div>
    ${behind ? '' : pictureHTML(c)}
  </div>`;
}
/** What the record will look like, drawn from a sample. */
const pictureHTML = (c) => `<section class="sample" aria-labelledby="h-sample"><h2 id="h-sample">${c.t('What it will look like', 'Como vai ficar')}</h2>
      <div class="demo"><p class="demo-tag">${c.w.sample}</p><div class="demo-in"><div class="say" data-readout></div><div class="strip-host"></div><div class="line"></div><div class="chart-host" data-chart="value"></div></div></div></section>`;
const mountPictureOf = (c, root) => mountPicture(c, POC.model('steady', 'ordinary'), $('.demo-in', root), { sample: true, stripHeight: () => 78, labels: 18, chartHeight: () => (isWide() ? 220 : 168) });
const mountEmpty = (c, root) => mountStrip($('.first > .strip-part .strip-host', root), { c, list: [], height: () => (isWide() ? 124 : 106), labels: 0, hollow: HOLLOW(c) });

/* ---------- one purchase: the upper half is its stripe, seen from close by ---------- */
function ageParts(c, from, to) {
  const all = c.f.time(from, to), cut = all.search(c.lang === 'pt' ? / e / : /, /);
  return cut < 0 ? [all, '', ''] : [all.slice(0, cut), all.slice(cut, cut + (c.lang === 'pt' ? 3 : 2)), all.slice(cut + (c.lang === 'pt' ? 3 : 2))];
}
const bigAge = (c, from, to, tag = 'h1') => { const [a, mid, b] = ageParts(c, from, to); return `<${tag} class="age${b ? '' : ' is-alone'}" style="--n:${a.length}"><span>${Cap(a)}</span>${b ? `<span class="vh">${mid}</span><small>${b}</small>` : ''}</${tag}>`; };
/**
 * The lower edge of the field is a ruler: a notch for every whole year, deeper at five and ten. Its right end is today. On the day a
 * full year is reached and just after it, the newest notch waits at the margin where the words end: on the very edge it is a nibbled corner, not a notch.
 */
function ruler(host, age) {
  const draw = () => {
    const W = host.clientWidth || 390, H = 78, room = W < 240 ? 12 : parseFloat(getComputedStyle(host).getPropertyValue('--pad')) || 20;
    const per = Math.min(W / Math.max(0.0001, exactYears(age)), (W - room) / Math.max(1, age.years)), all = per >= 25;
    let cut = '', num = '';
    for (let n = 1; n <= age.years; n++) {
      const deep = n % 10 === 0 ? 46 : n % 5 === 0 ? 34 : 22, x = n * per;
      cut += `M${n2(snap(x - 1.5))} ${H}v${-deep}h3v${deep}Z`;
      if (all || n % 5 === 0) num += `<text x="${n2(x)}" y="${H - deep - 8}" text-anchor="middle">${n}</text>`;
    }
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="${cut}"/>${num}</svg>`;
  };
  draw();
  return { destroy: onResize(host, draw) };
}
/** The end of a purchase of which nothing is left: its last sale, or the transfer whose fee took all of it. */
const endOf = (p) => (p.heldUnits ? null : p.soldParts.at(-1) ?? { on: p.usedUp, age: POC.age(p.date, p.usedUp), fee: true });
/** Beside an open purchase, on a desktop: all the others, so that one can go from one to the next. */
function railHTML(c, p) {
  const came = c.trail?.findLast((x) => x.screen === 'coin')?.arg, only = came === p.coin ? came : '', all = c.M.purchases.filter((q) => !only || q.coin === only), two = new Set(all.map((q) => q.coin)).size > 1;
  if (all.length < 2) return '';
  const row = (q) => `<li><a href="${c.href('purchase', q.id)}"${q.id === p.id ? ' aria-current="true"' : ''}><i class="${tone(endOf(q)?.age.years ?? q.age.years)}${q.heldUnits ? '' : ' is-gone'}"></i><span>${c.f.date(q.date, { short: true })}${two ? ` <span class="quiet">${q.coin}</span>` : ''}</span><span class="t">${c.amt(q.paid ? c.f.money(q.heldUnits ? q.cost : q.paid) : c.f.about(q.units, q.coin))}</span></a></li>`;
  const title = only ? c.t(`${c.w.purchases(all.length)} of ${POC.name[only]}`, `${c.w.purchases(all.length)} de ${POC.name[only]}`) : c.w.purchases(all.length);
  return `<nav class="rail" aria-label="${title}"><p class="rail-h">${title}</p><ul>${(own.order === 'new' ? [...all].reverse() : all).map(row).join('')}</ul></nav>`;
}
const ruleHTML = (c, day = '', leap = '', got = '') => `<div class="rule">${day ? `<p class="rule-day">${day}</p>` : ''}${day && got ? `<p class="rule-got">${got}</p>` : ''}<p>${c.w.rule.plain}</p><details><summary>${icon('down', 20)}${c.w.rule.more}</summary>${[leap, ...c.w.rule.full].filter(Boolean).map((x) => `<p>${x}</p>`).join('')}</details></div>`;

/** What it is worth beside what was paid for it: of a purchase that is held, of the part that was kept, or of one that was sold. */
function worthOf(c, p, sold) {
  if (!sold && noPrice(c, p.coin)) return `${p.unknown ? '' : p.paid ? c.t(`You paid ${c.amt(c.f.money(p.cost))} for it. `, `Pagaste ${c.amt(c.f.money(p.cost))} por ela. `) : c.t('You paid nothing for it. ', 'Não pagaste nada por ela. ')}${c.state === 'noprices' ? waits(c) : coinWaits(c, p.coin)}`;
  const kept = !sold && p.soldParts.length > 0, now = sold ? sold.got : p.value, then = sold ? p.paid : p.cost, diff = now - then, A = c.amt(c.f.money(now)), B = c.amt(c.f.money(then)), D = sold && c.f.date(sold.on);
  const it = sold ? c.t(`You sold it on ${D} for ${A}`, `Vendeste-a a ${D} por ${A}`) : c.state === 'older' ? (kept ? c.t(`${closeOf(c)}, the part you kept is worth ${A}`, `${closeOf(c)}, a parte que ficou vale ${A}`) : c.t(`${closeOf(c)}, it is worth ${A}`, `${closeOf(c)}, vale ${A}`)) : kept ? c.t(`The part you kept is worth ${A} today`, `A parte que ficou vale hoje ${A}`) : c.t(`It is worth ${A} today`, `Hoje vale ${A}`);
  /* a hidden amount is a bar, and a line may end after it: the full stop stays with it */
  const whole = `${it}.`.replace(`${A}.`, () => nw(`${A}.`));
  if (p.unknown) return whole;
  if (!then) return `${whole} ${c.t('You paid nothing for it.', 'Não pagaste nada por ela.')}`;
  const took = !sold && p.tookOver > 0;
  if (c.hidden) return `${it}${took ? c.t(`, and ${B} is invested in it.`, `, e tem ${B} investidos.`) : c.t(`, and you paid ${B} for it.`, `, e pagaste ${B} por ela.`)}`;
  if (took && diff) return `${it}${c.t(`, ${differ(c, diff, diff / then)} than the ${B} invested in it.`, `: são ${differ(c, diff, diff / then)} do que os ${B} investidos nela.`)}`;
  if (!diff) return `${it}${c.t(`, exactly the ${B} you paid for it.`, `, exatamente os ${B} que pagaste por ela.`)}`;
  return `${it}${c.t(`, ${differ(c, diff, diff / then)} than the ${B} you paid for it.`, `: ${sold ? 'foram' : 'são'} ${differ(c, diff, diff / then)} do que os ${B} que pagaste por ela.`)}`;
}

/** What was given to somebody was not bought: nothing was paid for it, and the record says so. */
const isGift = (p) => p.paid === 0;
const gotOn = (c, p) => { const d = c.f.date(p.date); return isGift(p) ? c.t(`Received ${d}`, `Recebida a ${d}`) : c.t(`Bought ${d}`, `Comprada a ${d}`); };
/** A network fee that used a purchase up: the transfer it belonged to, and the purchase that took over what had been paid (kit/core.js, passOn). */
const feeOf = (c, p) => c.M.moves.find((m) => m.fee && m.coin === p.coin && m.date === p.usedUp);
const takerOf = (c, p) => { const by = (id) => c.M.purchases.find((q) => q.id === id && q.tookOver); return !p.usedUp || !p.paid ? null : feeOf(c, p)?.from.map((x) => by(x.p.id)).find(Boolean) ?? c.M.purchases.find((q) => q.coin === p.coin && q.tookOver) ?? null; };
/** A day that opens the page of what happened on it; several of them follow each other. */
const dayLink = (c, screen, x) => `<a class="nw" href="${c.href(screen, x.id)}">${c.f.date(x.date)}</a>`;
const dayLinks = (c, list) => list.map((p) => dayLink(c, 'purchase', p)).join(c.t(' and ', ' e '));
function feeSays(c, p) {
  const move = feeOf(c, p), next = takerOf(c, p), paid = c.amt(c.f.money(p.paid ?? 0));
  return (move ? c.t(`The network fee of your transfer of ${dayLink(c, 'entry', move)} used all of it.`, `Foi toda gasta na taxa de rede da transferência de ${dayLink(c, 'entry', move)}.`) : c.t('A network fee used all of it.', 'Foi toda gasta numa taxa de rede.'))
    + (next ? ` ${c.t(`The ${paid} you paid for it now counts in the purchase of ${dayLink(c, 'purchase', next)}.`, `Os ${paid} que pagaste por ela contam agora na compra de ${dayLink(c, 'purchase', next)}.`)}` : '');
}
/** Under Invested of the purchase that took over what a network fee had left without units. */
function tookSays(c, p) {
  const list = c.M.purchases.filter((q) => takerOf(c, q) === p), n = list.length, x = c.amt(c.f.money(p.tookOver));
  return n === 1 ? c.t(`${x} of it comes from the purchase of ${dayLinks(c, list)}, which a network fee used up.`, `${x} vêm da compra de ${dayLinks(c, list)}, que uma taxa de rede gastou.`)
    : c.t(`${x} of it comes from the purchases of ${dayLinks(c, list)}, which a network fee used up.`, `${x} vêm das compras de ${dayLinks(c, list)}, que uma taxa de rede gastou.`);
}
const topOnField = (c) => { const back = backOf(c, 'purchase'); return `<header class="top is-on-field"><a class="icon-btn back-btn" href="${c.href(back.screen, back.arg)}" aria-label="${c.w.back}">${icon('back', 24, 2)}</a><p class="title">${c.w.kinds.purchase}</p><a class="top-act" href="${c.href('edit', oneOf(c).id)}">${c.w.edit}</a>${eyeHTML(c)}</header>`; };
/** A year's close comes a day later than the year, and a coin may have none for that day: neither is an empty place. */
const dayValue = (c, b, coin) => (noPrice(c, coin) ? unsaidHTML(noPriceText(c)) : b.value != null ? c.amt(c.f.money(b.value)) : unsaidHTML(b.date === c.M.today ? c.t('not here yet', 'ainda não chegou') : c.t('no close that day', 'sem fecho nesse dia')));
function purchaseHTML(c, p, { behind = false } = {}) {
  const gone = !p.heldUnits, end = endOf(p), age = gone ? end.age : p.age, B = c.birthdaysOf(p), per = (isSmall() ? 60 : 84) / Math.max(3, B.length);
  const part = !gone && p.soldParts.length ? [...p.soldParts].reduce((a, x) => (a.at(-1)?.on === x.on ? (a.at(-1).units += x.units, a) : [...a, { ...x }]), []) : [];
  const lead = gone ? c.t(`${POC.name[p.coin]}, held for`, `${POC.name[p.coin]}, foi tua durante`) : age.days ? c.t(`${POC.name[p.coin]}, held for`, `${POC.name[p.coin]}, contigo há`) : c.t(`${POC.name[p.coin]}, ${isGift(p) ? 'received' : 'bought'}`, `${POC.name[p.coin]}, ${isGift(p) ? 'recebida' : 'comprada'}`);
  const under = gone ? `${nw(`${gotOn(c, p)}.`)} ${nw(c.t(`${end.fee ? 'Used up' : 'Sold'} ${c.f.date(end.on)}.`, `${end.fee ? 'Gasta' : 'Vendida'} a ${c.f.date(end.on)}.`))}` : gotOn(c, p);
  /* a year after a sale is worth less because less was left: the day of the sale stands between the two, and says so */
  const cuts = [...new Set(p.soldParts.map((x) => x.on))].sort(), cutsBefore = (b, i) => cuts.filter((d) => d <= b.date && (!i || d > B[i - 1].date)).map((d) => `<li class="is-cut"><span>${c.t(`Part of it sold on ${c.f.date(d)}. From here on, the part you kept.`, `Uma parte vendida a ${c.f.date(d)}. Daqui em diante, a parte que ficou.`)}</span></li>`).join('');
  const got = p.soldParts.reduce((n, x) => n + x.got, 0), fee = gone ? 0 : p.units - p.heldUnits - (p.soldUnits ?? 0);
  return `${behind ? '' : railHTML(c, p)}<article class="one" data-purchase="${p.id}">
    <section class="field ${tone(age.years)}"><div class="field-in">${topOnField(c)}
      <p class="lead">${lead}</p>${bigAge(c, p.date, gone ? end.on : c.M.today, behind ? 'p' : 'h1')}<p class="under">${under}</p></div><div class="ruler"></div></section>
    <div class="one-body"><section class="one-facts" aria-labelledby="h-facts"><h2 id="h-facts" class="vh">${c.t('The purchase', 'A compra')}</h2>
      ${part.map((x) => `<p class="told">${c.w.soldPart(c.amt(c.f.units(x.units, p.coin)), x.on, x.age)}</p>`).join('')}
      <p class="tells one-say">${held(c, (c) => (end?.fee ? feeSays(c, p) : worthOf(c, p, gone && { got, on: end.on })))}</p>
      ${facts([
        p.unknown && [c.t('Paid', 'Pago'), `${unsaidHTML(c.t('not known', 'não se sabe'))}${behind ? '' : `<a class="link is-small" href="${c.href('edit', p.id)}">${c.t('Add what you paid', 'Escrever quanto pagaste')}</a>`}`, 'is-open'],
        !!p.tookOver && !gone && [c.w.invested, `${c.amt(c.f.money(p.cost))}<small>${tookSays(c, p)}</small>`],
        part.length && !p.unknown && [c.t('Paid for all of it', 'Pago pela compra toda'), c.amt(c.f.money(p.paid))],
        !!p.fees && !part.length && [c.t('Paid, fees included', 'Pago, com comissões'), c.amt(c.f.money(p.paid))],
        !!p.fees && [c.t('Fees', 'Comissões'), c.amt(c.f.money(p.fees))],
        [c.w.units, c.amt(c.f.units(gone ? p.units : p.heldUnits, p.coin)) + (p.estimate ? ` <span class="guess">${c.t('estimate', 'estimativa')}</span>` : '') + (fee > 0 ? `<small>${c.t(`${c.amt(c.f.units(p.units, p.coin))} bought<br>${c.amt(c.f.units(fee, p.coin))} network fee`, `${c.amt(c.f.units(p.units, p.coin))} compradas<br>${c.amt(c.f.units(fee, p.coin))} de taxa de rede`)}</small>` : '')],
        !!p.paid && [priceOfOne(c, p.coin), c.amt(c.f.money(Math.round(p.price * 100)))],
        p.boughtAt && [isGift(p) ? c.t('Received at', 'Recebida em') : c.t('Bought at', 'Comprada em'), c.w.place(p.boughtAt)],
        !gone && p.places.filter(Boolean).length && [c.t('Held at', 'Está em'), p.places.map((x) => c.w.place(x)).join(c.t(' and ', ' e ')), 'is-list'],
        noteRow(c, p),
      ])}${gone ? '' : lawHTML(c, p)}</section>
    ${B.length ? `<section class="one-days" aria-labelledby="h-days"><div class="days-head"><h2 id="h-days">${c.t('Year by year', 'Ano a ano')}</h2><span class="quiet">${c.t('value that day', 'valor à data')}</span></div>
      <ol>${B.map((b, i) => `${cutsBefore(b, i)}<li>${bandHTML({ years: b.n, rest: 0 }, per)}<span class="d-n">${Cap(c.w.years(b.n))}</span><span class="d-date">${c.f.date(b.date, { short: true })}</span><span class="d-v t">${dayValue(c, b, p.coin)}</span></li>`).join('')}</ol></section>` : ''}</div>${!noPrice(c, p.coin) && (!gone || B.some((b) => b.value != null)) ? creditHTML(c, c.M) : ''}</article>`;
}

/* ---------- Holdings: the coins, then every purchase, led by a band as long as it has been held ---------- */
/** How far a value stands from what was put in, in words and in ink. */
const apart = (c, x) => { if (c.hidden) return x.diff === 0 ? '' : c.amt(''); const n = c.amt(c.f.money(Math.abs(x.diff))), p = c.hidden ? '' : ` (${c.f.pct(x.pct, { sign: true })})`; return x.diff === 0 ? '' : x.diff < 0 ? c.t(`${n} less${p}`, `${n} a menos${p}`) : c.t(`${n} more${p}`, `${n} a mais${p}`); };
/** The first line of Holdings: what all of it is worth, and beside it whatever a figure alone would hide. */
function allOfIt(c) {
  const { M } = c, line = (a, b, before = '') => `<p class="h-all">${before && `<span>${before}</span> `}<b class="t" style="--n:${c.f.money(a).length}">${c.amt(c.f.money(a))}</b> <span>${b}</span></p>`;
  if (c.state === 'noprices') return line(M.invested, waits(c), c.t('You have invested', 'Investiste'));
  const out = c.state === 'missing' ? M.coins.filter((k) => noPrice(c, k.coin)) : [], one = M.coins.length === 1;
  if (one && c.state !== 'older') return '';
  const rest = out.length ? M.coins.filter((k) => !out.includes(k)).reduce((a, k) => ({ value: a.value + k.value, cost: a.cost + k.cost, diff: a.diff + k.diff }), { value: 0, cost: 0, diff: 0 }) : M;
  if (out.length) rest.pct = rest.cost ? rest.diff / rest.cost : 0;
  const here = M.coins.filter((k) => !out.includes(k)), blank = Object.fromEntries(here.filter((k) => k.unknownUnits).map((k) => [k.coin, k.unknownUnits])), known = here.some((k) => k.unknownUnits !== k.units);
  const late = c.state === 'older' && c.t(`at the close of ${lastClose(c)}`, `ao fecho de ${lastClose(c)}`), after = out.length ? leftOut(c, out[0].coin) : c.state === 'older' ? newerWait(c) : '';
  /* units of unknown cost are part of the figure, so the words count them in, and only then compare the rest with what was paid for it */
  const more = Object.keys(blank).length
    ? held(c, (c) => `${[late, known ? c.t(`including ${unknownSaid(c, blank)} of unknown cost`, `incluindo ${unknownSaid(c, blank)} de custo desconhecido`) : c.t('of unknown cost', 'de custo desconhecido')].filter(Boolean).join(', ')}${known ? `. ${restSays(c, rest)}` : after ? '.' : ''}${after && ` ${after}`}`)
    : `${[apart(c, rest), late].filter(Boolean).join(', ')}${after && `. ${after}`}`;
  return line(rest.value, more);
}
/** The units whose cost is known, beside what was paid for them; hidden amounts say no direction. */
const restSays = (c, x) => c.hidden ? c.t(`You paid ${c.amt(c.f.money(x.cost ?? x.invested))} for the rest.`, `Pagaste ${c.amt(c.f.money(x.cost ?? x.invested))} pelo resto.`) : x.diff ? c.t(`The rest is worth ${apart(c, x)} than you paid for it.`, `O resto vale ${apart(c, x)} do que pagaste por ele.`) : c.t('The rest is worth exactly what you paid for it.', 'O resto vale exatamente o que pagaste por ele.');
function holdingsHTML(c0) {
  const c = priced(c0), { M } = c;
  if (M.empty) return emptyHTML(c);
  if (!M.held.length) return allSoldHTML(c);
  const coin = (k) => `<section class="holding" aria-label="${POC.name[k.coin]}"><div class="h-open"><div class="h-head"><h2><a href="${c.href('coin', k.coin)}">${POC.name[k.coin]}${icon('next', 18, 2.4)}</a></h2><p class="h-value t">${!noPrice(c, k.coin) ? c.amt(c.f.money(k.value)) : c.state === 'missing' ? unsaidHTML(noPriceText(c)) : ''}</p></div><p class="h-units t"><span>${c.amt(c.f.units(k.units, k.coin))}</span><span>${noPrice(c, k.coin) || k.unknownUnits === k.units ? '' : apart(c, k)}</span></p></div>
    ${facts([[c.w.invested, k.unknownUnits === k.units ? unsaidHTML(costText(c)) : c.amt(c.f.money(k.cost)) + (k.unknownUnits ? `<small>${unknownText(c, M, k.coin)}</small>` : '')], !!k.cost && [c.w.average, c.amt(c.f.money(Math.round(k.average * 100)))], !noPrice(c, k.coin) && [c.t(`One ${k.coin} at the last close`, `Um ${k.coin} no último fecho`), c.amt(c.f.money(Math.round(k.price * 100)))]])}
    ${k.places.some((x) => !unsaid(x.place)) ? `<ul class="places">${k.places.map((x) => `<li><span>${c.w.place(x.place)}</span><span class="t">${c.amt(c.f.units(x.units, k.coin))}</span></li>`).join('')}</ul>` : ''}</section>`;
  return `<div class="holdings">${allOfIt(c)}<div class="h-coins">${M.coins.map(coin).join('')}</div>
    ${listHTML(c, M)}${M.coins.some((k) => !noPrice(c, k.coin)) ? creditHTML(c, M) : ''}</div>`;
}

/* ---------- the marks: what the colours say ---------- */
function marksHTML(c) {
  const { M } = c;
  if (M.empty) return `<div class="nothing"><p>${c.w.empty}</p></div>`;
  const one = M.ages.length === 1;
  return `<div class="marks"><p class="marks-say">${c.t(`Each stripe is a purchase you still hold. It is as wide as what you paid${one && M.age.years === 0 ? '.' : ', and a shade deeper for every year held.'}`, `Cada risca é uma compra que ainda tens. Quanto mais pagaste, mais larga é.${one && M.age.years === 0 ? '' : ' A cada ano que passa, escurece um tom.'}`)}</p>
    <div class="strip-host is-shared"></div><div class="line"></div>
    <p class="shades-head quiet"><span>${c.t('Time held', 'Há quanto tempo')}</span><span>${c.w.invested}</span></p><ul class="shades">${[...M.ages].reverse().map((a) => `<li class="${tone(a.years)}"><span class="sh-n">${a.years ? Cap(c.w.years(a.years)) : c.t('Under a year', 'Menos de um ano')}</span><span class="sh-c">${c.w.purchases(a.purchases)}</span><span class="sh-m t">${c.amt(c.f.money(a.cost))}</span></li>`).join('')}</ul>
    <p class="marks-end">${(c.t('The colours say when. They never say how much it is worth.', 'As cores dizem quando. Nunca dizem quanto vale.')).replace(/^(.+?\.) (.+)$/, '<span>$1</span> <span>$2</span>')}</p></div>`;
}

function mountMarks(c, root) {
  if (c.M.empty) return [];
  const line = $('.line', root), rest = () => { line.innerHTML = `${ageLine(c, c.M)}<p>${countOf(c, c.M)}</p>`; };
  rest();
  holdLine(line);
  return mountStrip($('.strip-host', root), { c, list: stripesOf(c.M), height: () => (isWide() ? 124 : 106), labels: isWide() ? 23 : 21, follow: { label: c.t('Your purchases, oldest first', 'As tuas compras, da mais antiga à mais recente'), link: line, say: (p) => oneAloud(c, p), rest, open: (p) => openPurchase(p.id),
    show: (p) => { line.innerHTML = `<a class="link" href="${c.href('purchase', p.id)}" data-open="${p.id}">${c.f.time(p.date)}, ${c.f.date(p.date, { short: true })}</a>`; } } });
}

/* ---------- the chart, large ---------- */
function chartHTML(c) {
  const M = pricedOf(c), P = M.counted ?? M;
  if (M.empty) return `<div class="nothing"><p>${c.w.empty}</p></div>`;
  if (isYoung(M)) { const day = chartFrom(M); return `<div class="big is-young"><div class="say" data-readout></div><div class="strip-host is-shared"></div><div class="line"></div><p class="told">${c.t(`The chart begins on ${c.f.date(day)}, when your record is a month old. A week of prices says very little.`, `O gráfico começa a ${c.f.date(day)}, quando o teu registo fizer um mês. Uma semana de preços diz muito pouco.`)}</p><ul class="rows is-short">${M.held.map((p) => rowHTML({ ...c, rule: false }, p, 1)).join('')}</ul>${M.unpriced ? '' : creditHTML(c, P)}</div>`; }
  if (M.unpriced) return `<div class="big is-young"><div class="say" data-readout></div><div class="strip-host is-shared"></div><div class="line"></div><p class="quiet chart-waits">${chartWaits(c)}</p></div>`;
  return `<div class="big"><div class="say" data-readout></div>${M.held.length ? '<div class="strip-host is-shared"></div><div class="line"></div>' : ''}
    <section class="big-chart" aria-label="${c.t('Value over time', 'Valor ao longo do tempo')}">${sinceHTML(c, P)}<div class="chart-host" data-chart="value"></div>${rangesHTML(c, P, rangeOn(P))}<p class="quiet pace"></p>${c.state === 'early' ? `<p class="quiet counts-from">${c.t(`Ether counts from ${c.f.date('2015-08-07')}, the day of its first price.`, `O Ether conta desde ${c.f.date('2015-08-07')}, o dia do primeiro preço.`)}</p>` : ''}</section>
    <section class="told-days" aria-labelledby="h-told"><h2 id="h-told">${c.t('On those days', 'Nesses dias')}</h2><ol></ol></section>
    ${M.held.length ? `<section class="by-year" aria-labelledby="h-by"><h2 id="h-by">${c.t('By year of purchase', 'Por ano de compra')}</h2>${yearsHTML(c, P)}</section>` : ''}</div>`;
}
function mountBig(c, root) {
  const M = pricedOf(c), P = M.counted ?? M;
  if (M.empty) return [];
  const notes = () => {
    const S = pic.chart?.state;
    if (!S) return;
    $('.pace', root).textContent = c.t(`Drawn ${c.w.pace[S.r.every]}.`, `Desenhado ${c.w.pace[S.r.every]}.`);
    const part = $('.told-days', root);
    part.hidden = !S.events.length;
    $('ol', part).innerHTML = S.events.map((e, i) => `<li><span class="flag-n" aria-hidden="true">${i + 1}</span><div>${e.list.map((x) => `<button type="button" data-go="${x.date}"><b>${c.f.date(x.date)}</b><span>${x.text}</span></button>`).join('')}</div></li>`).join('');
  };
  const pic = mountPicture(c, M, root, { big: true, range: rangeOn(P), events: eventsOf(c, P), stripHeight: () => (isYoung(M) || M.unpriced ? (isWide() ? 124 : 106) : isWide() ? 64 : 52), labels: isWide() ? 20 : 18, chartHeight: (w, host) => (isWide() ? chartRoom(host, 66, 300, 460) : chartRoom(host, 134, 220, 360)), onRange: (k) => { own.range = k; notes(); } });
  notes();
  $('.told-days ol', root)?.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; pic.chart.go(b.dataset.go); $('.say', root).scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); });
  return pic;
}

/* ---------- the row the gallery puts beside the others ---------- */
function galleryHTML(c) {
  const T = c.M.today, at = [POC.addDays(T, -1), POC.addMonths(T, -6), ...[1, 2, 3, 5, 10, 11].map((n) => POC.addYears(T, -n))], cut = c.M.purchases.find((p) => p.soldUnits > 0 && p.heldUnits > 0);
  const say = [c.t('Bought yesterday.', 'Comprada ontem.'), c.t('Still its first shade.', 'Ainda no primeiro tom.'), ...[1, 2, 3, 5, 10, 11].map((n) => c.t(n === 1 ? 'A shade deeper.' : `${Cap(c.w.number(n))} shades deeper.`, n === 1 ? 'Já escureceu um tom.' : `Já escureceu ${c.w.number(n)} tons.`))];
  const one = (d, words, cls = '', grow = 1) => { const a = POC.age(d, T); return `<li data-mark class="${tone(a.years)} ${cls}" style="flex-grow:${grow}"><div class="g-stripe"><p>${c.f.time(d, T).replace(/(\d+) /g, '$1&nbsp;')}</p><div class="ruler" data-age='${JSON.stringify(a)}'></div></div><p class="g-say">${words}</p></li>`; };
  return `<main class="gallery"><h1 class="vh">${c.t('A purchase, by its age', 'Uma compra, pela sua idade')}</h1><ul>${at.map((d, i) => one(d, say[i])).join('')}${cut ? one(cut.date, c.t('Part sold: narrower, never lighter.', 'Vendida em parte: mais estreita, nunca mais clara.'), 'is-cut', 0.84) : ''}</ul></main>`;
}

/* ---------- every screen: its words, its frame, and what must be mounted; so that Add can lie over any of them ----------
   `back` says only where the way back leads when a page was opened by its address; else it leads to the page one came from (js/main.js, trail) */
const oneOf = (c) => c.M.purchases.find((x) => x.id === c.arg) ?? c.M.held[0];
const settingsOf = () => ({ screen: 'settings', arg: '' }), holdingsOf = () => ({ screen: 'holdings', arg: '' }), transactionsOf = () => ({ screen: 'transactions', arg: '' });
const isSheet = (s) => s in SHEETS;
/** A month and a year in review show what was held at their end, at that day's close, and draw no chart that would say whose close it is. */
const creditAt = (c, end) => { if (c.M.empty) return ''; const last = POC.addDays(c.M.today, -1), M = POC.app.modelAt(end < last ? end : last); return M.value ? creditHTML(c, M) : ''; };
const homeOf = (c) => ({ screen: c.M.empty ? 'first' : 'home', arg: '' });
const VIEWS = {
  first: { at: 'home', html: firstHTML, mount: (c, root, o) => [mountEmpty(c, root), o.behind ? null : mountPictureOf(c, root)] },
  home: { at: 'home', html: homeHTML, mount: (c, root, o) => mountHome(c, root, o) },
  holdings: { title: (c) => c.w.nav.holdings, html: holdingsHTML, mount: mountHoldings },
  coin: { at: 'holdings', back: holdingsOf, title: (c) => POC.name[coinOf(c)] ?? c.w.nav.holdings, html: coinHTML, mount: mountCoin },
  entry: { at: 'transactions', back: transactionsOf, title: (c) => (entryOf(c)?.parts?.length ? c.w.kinds.sale : c.w.kinds.transfer), act: (c) => { const s = entryOf(c); return s && [c.href(s.parts?.length ? 'sale' : 'transfer', s.id), c.w.edit]; }, html: entryHTML },
  import: { at: 'transactions', back: transactionsOf, eye: (c) => c.arg === 'review', title: (c) => c.w.import, html: importHTML, mount: mountImport },
  export: { at: 'settings', back: settingsOf, title: (c) => c.w.export, html: exportHTML },
  backup: { at: 'settings', back: settingsOf, eye: false, title: (c) => c.w.backUp, html: backupHTML },
  restore: { at: 'settings', back: settingsOf, eye: false, title: (c) => c.w.restore, html: restoreHTML, mount: (c, root) => { const h = $('.strip-host', root); return h && !c.M.empty ? mountStrip(h, { c, list: stripesOf(c.M), height: () => 106, labels: 20 }) : []; } },
  move: { at: 'settings', back: settingsOf, eye: false, title: (c) => c.t('Move to another device', 'Mudar de dispositivo'), html: moveHTML },
  help: { back: settingsOf, eye: false, title: (c) => c.w.help, html: helpHTML },
  about: { back: settingsOf, eye: false, title: (c) => c.t('About Proof of Calm', 'Sobre o Proof of Calm'), html: aboutHTML },
  month: { at: 'home', back: homeOf, title: (c) => { const m = c.M.empty ? '' : monthOf(c); return m ? `${Cap(c.f.month(m + '-01'))}${c.t(' ', ' de ')}${m.slice(0, 4)}` : c.t('A month in short', 'Um mês em resumo'); }, html: (c) => monthPageHTML(c) + creditAt(c, lastOf(monthOf(c))), mount: mountMonth },
  year: { at: 'home', back: homeOf, title: (c) => (c.M.empty ? c.t('A year in review', 'Um ano em revista') : c.t(`Your ${yearOf(c)}`, `O teu ${yearOf(c)}`)), html: (c) => yearPageHTML(c) + creditAt(c, `${yearOf(c)}-12-31`), mount: mountYear },
  purchase: { at: 'holdings', back: holdingsOf, bar: false, html: (c, o) => { const at = onItsDay(c); return purchaseHTML(at, oneOf(at), o); }, mount(c0, root) { const c = onItsDay(c0), p = oneOf(c), here = $('.rail [aria-current]', root), rail = here?.closest('.rail'); if (rail) rail.scrollTop = here.offsetTop - rail.clientHeight / 2; return ruler($('.field .ruler', root), endOf(p)?.age ?? p.age); } },
  chart: { at: 'home', back: homeOf, title: (c) => c.t('Value over time', 'Valor ao longo do tempo'), html: chartHTML, mount: mountBig },
  marks: { at: 'home', back: homeOf, title: (c) => c.t('What the colours say', 'O que dizem as cores'), html: marksHTML, mount: mountMarks },
  transactions: { title: (c) => c.w.nav.transactions, html: transactionsHTML, mount: mountTransactions },
  plan: { title: (c) => c.w.nav.plan, html: planHTML },
  settings: { back: homeOf, eye: false, title: (c) => c.w.settings, html: settingsHTML, mount: mountSettings },
};
/** The screen that is meant: an empty record has the first visit in place of Home, and no purchase to open. */
const viewOf = (c, screen = c.screen) => (c.M.empty && (screen === 'home' || screen === 'purchase') ? 'first' : screen);
/** Import goes back to its first page from a file that is being looked at; every other page to the one before it. */
const backOf = (c, name) => (name === 'import' && ['review', 'unread'].includes(c.arg) ? { screen: 'import', arg: '' } : VIEWS[name].back && (c.trail?.at(-1) ?? VIEWS[name].back(c)));
const markOf = (c, name) => { const k = inMenu(name) ? name : c.section ?? VIEWS[name]?.at ?? name; return k !== 'first' && inMenu(k) ? k : 'home'; };
const htmlOf = (c, name, o = {}) => { const V = VIEWS[name]; return frameHTML(c, V.html(c, o), { title: V.title?.(c), name, at: markOf(c, name), bar: V.bar, back: backOf(c, name), eye: typeof V.eye === 'function' ? V.eye(c) : V.eye, act: V.act?.(c), ...o }); };

const SCREENS = {
  landing: (c, page) => landing(c, page),
  pricing(c, page) { page.innerHTML = pricingHTML(c); mountPublic(c, page); return []; },
  guide, keep: keepList, answer: answerPage,
  terms: legalPage, privacy: legalPage, risk: legalPage, cookies: legalPage, contact: legalPage,
  uk: servicePage, offline: servicePage, notfound: servicePage,
  icons: iconsPage, share: sharePage,
  install(c, page) { page.innerHTML = `<div class="app is-alone" data-at="install"><div class="page"><header class="top"><a class="brand" href="${c.href('landing')}">${mark(28)}Proof of Calm</a></header><main>${installHTML(c)}</main></div></div>`; return []; },
  strip(c, page) { page.innerHTML = galleryHTML(c); return $$('.ruler', page).map((r) => ruler(r, JSON.parse(r.dataset.age))); },
};
/** A sheet lies over whatever screen it was opened from, which stays where it was scrolled to. */
function drawSheet(c, page) {
  const known = c.from.screen in VIEWS ? c.from.screen : { edit: 'purchase', sale: c.arg ? 'entry' : 'home', transfer: c.arg ? 'entry' : 'home', planedit: 'plan', calendar: 'plan' }[c.screen] ?? 'home';
  const under = viewOf(c, known), arg = under === c.from.screen ? c.from.arg : ['purchase', 'entry'].includes(under) ? c.arg : '', cb = { ...c, screen: under, arg }, [html, mount] = SHEETS[c.screen], masked = c.hidden && (c.screen === 'edit' || (['sale', 'transfer'].includes(c.screen) && c.arg)); // nothing is changed blind
  const close = c.href(under, arg), small = ['calendar', 'keys'].includes(c.screen);
  page.innerHTML = `${htmlOf(cb, under, { behind: true })}<a class="scrim" href="${close}" data-close tabindex="-1" aria-hidden="true" aria-label="${c.w.close}"></a><main class="sheet ${small ? 'is-small' : 'is-page'}"><div class="sheet-in">${masked ? `${sheetTop(c, c.w.edit, close)}<div class="form"><p class="nothing-say">${c.t('Amounts are hidden. Show them to change this entry.', 'Os valores estão ocultos. Mostra-os para mudar este movimento.')}</p>${dockHTML(`<button type="button" class="btn" data-act="hide">${icon('eye', 20, 2)}${c.w.show}</button>`)}</div>` : html(c, close)}</div></main>`;
  const layer = $('.app.is-behind', page), parts = [VIEWS[under].mount?.(cb, layer, { behind: true }), masked ? [] : mount(c, $('.sheet', page))];
  layer.scrollTop = kept.get(under) ?? 0;
  return parts.flat();
}
function draw(c, page) {
  /* before the app opens these two are pages of the site: there is no app round them yet */
  if (c.app === 'soon' && (c.screen === 'help' || c.screen === 'about')) { page.innerHTML = c.screen === 'help' ? helpHTML(c) : aboutHTML(c); return []; }
  if (SCREENS[c.screen]) return SCREENS[c.screen](c, page);
  if (isSheet(c.screen)) return drawSheet(c, page);
  const name = viewOf(c);
  page.innerHTML = htmlOf(c, name);
  return VIEWS[name].mount?.(c, $('.app', page), {});
}
