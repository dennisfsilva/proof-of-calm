/* Looking back: a month in short, a year in review, and the picture of a year that can be shown to somebody. */
const lastOf = (month) => POC.addDays(POC.addMonths(month + '-01', 1), -1);
/** The last whole month, or the one in the address. */
const monthOf = (c) => { const top = ym(c.M.today), m = /^\d{4}-\d\d$/.test(c.arg) ? c.arg : ym(POC.addDays(top + '-01', -1)); return within2(m, ym(c.M.since), top); };
const within2 = (x, a, b) => (x < a ? a : x > b ? b : x);
/** In December a year may be looked back on; before that it is last year's turn. */
const yearOf = (c) => { const now = +c.M.today.slice(0, 4), dec = c.M.today.slice(5, 7) === '12'; return within(+c.arg || (dec ? now : now - 1), +c.M.since.slice(0, 4), now); };
const madeIn = (M, key) => ({ buys: M.purchases.filter((p) => p.date.startsWith(key)), sales: M.sales.filter((s) => s.date.startsWith(key)), moves: M.moves.filter((s) => s.date.startsWith(key)) });
/** The birthdays that fell in a span of days, on purchases still held then. */
const turnedIn = (M, a, b) => M.held.flatMap((p) => { const n = +b.slice(0, 4) - +p.date.slice(0, 4), out = []; for (const k of [n - 1, n]) if (k > 0) { const d = POC.addYears(p.date, k); if (d >= a && d <= b) out.push({ p, n: k, date: d }); } return out; }).sort((x, y) => (x.date < y.date ? -1 : 1));
const nTimes = (c, n) => ({ 1: c.t('once', 'uma vez'), 2: c.t('twice', 'duas vezes') }[n] ?? c.t(`${c.w.number(n)} times`, `${c.w.number(n)} vezes`));
const stepHTML = (c, screen, before, after, names) => `<nav class="steps-by" aria-label="${c.t('Before and after', 'Antes e depois')}">${before ? `<a class="link" href="${c.href(screen, before)}">${icon('back', 20, 2)}${names[0]}</a>` : '<span></span>'}${after ? `<a class="link" href="${c.href(screen, after)}">${names[1]}${icon('next', 20, 2)}</a>` : ''}</nav>`;

/* ---------- a month in short ---------- */
function monthPageHTML(c) {
  if (c.M.empty) return emptyHTML(c);
  const m = monthOf(c), end = within2(lastOf(m), '0', POC.addDays(c.M.today, -1)), M = POC.app.modelAt(end), made = madeIn(M, m), paid = made.buys.reduce((n, p) => n + p.paid, 0), running = m === ym(c.M.today);
  const turned = turnedIn(M, m + '-01', end), next = ym(POC.addMonths(m + '-01', 1)), nextEnd = lastOf(next), coming = turnedIn(c.M, next + '-01', nextEnd), name = (x) => Cap(c.f.month(x + '-01'));
  const say = (c) => made.buys.length ? c.t(`You bought ${nTimes(c, made.buys.length)}, for ${amt0(c, paid)}.`, `Compraste ${nTimes(c, made.buys.length)}, por ${amt0(c, paid)}.`) : c.t('No purchase this month. Everything else got a month older.', 'Um mês sem compras. Tudo o resto ficou um mês mais velho.');
  const sold = (c) => made.sales.length ? c.t(` You sold ${nTimes(c, made.sales.length)}, for ${c.amt(c.f.money(made.sales.reduce((n, s) => n + s.cents, 0)))}.`, ` Vendeste ${nTimes(c, made.sales.length)}, por ${c.amt(c.f.money(made.sales.reduce((n, s) => n + s.cents, 0)))}.`) : '';
  const oldest = M.held.map((p) => p.date).sort()[0], firstAhead = oldest && POC.addMonths(oldest, 12) > end ? POC.addMonths(oldest, 12) : null;
  const nm = (d) => `${name(ym(d))}${m.slice(0, 4) === ym(d).slice(0, 4) ? '' : ' ' + d.slice(0, 4)}`, prev = ym(POC.addDays(m + '-01', -1));
  return `<div class="back"><p class="back-say">${held(c, (c) => say(c) + sold(c))}</p>
    <div class="strip-host"></div><p class="key">${M.held.length ? c.t(`${c.w.purchases(M.held.length)} held on ${c.f.date(end)}. ${someNew(M, m) ? 'The new ones stand taller.' : ''}`, `${c.w.purchases(M.held.length)} contigo a ${c.f.date(end)}. ${someNew(M, m) ? 'As novas estão mais altas.' : ''}`) : ''}</p>
    <div class="back-grid"><section><h2>${running ? c.t('So far', 'Até agora') : c.t('At its end', 'No fim do mês')}</h2>${facts([
      [c.w.invested, c.amt(c.f.money(M.invested))], [c.w.value, c.amt(c.f.money(M.value))],
      ...M.coins.map((k) => [POC.name[k.coin], c.amt(c.f.units(k.units, k.coin))]),
    ])}</section>
    <section><h2>${c.t('Birthdays', 'Aniversários')}</h2>${turned.length ? `<ul class="rows is-turned">${turned.slice(0, 5).map((x) => `<li><a class="row" href="${c.href('purchase', x.p.id)}"><span class="row-band">${bandHTML({ years: x.n, rest: 0 }, 84 / Math.max(3, ...turned.map((y) => y.n)))}</span><span class="row-age">${Cap(c.w.years(x.n))}</span><span class="row-date">${c.f.date(x.date, { short: true, noYear: true })}</span><span class="row-paid">${POC.name[x.p.coin]}</span>${opens}</a></li>`).join('')}</ul>${turned.length > 5 ? `<p class="quiet">${c.t(`and ${turned.length - 5} more`, `e mais ${turned.length - 5}`)}</p>` : ''}` : `<p class="quiet">${firstAhead ? c.t('None yet.', 'Ainda nenhum.') : c.t('None this month.', 'Nenhum neste mês.')}</p>`}
      <p class="next-say">${firstAhead ? c.t(`The first is on ${c.f.date(firstAhead)}.`, `O primeiro é a ${c.f.date(firstAhead)}.`) : coming.length ? c.t(`In ${c.f.month(next + '-01')}: ${c.w.purchases(coming.length)} with a birthday.`, `Em ${c.f.month(next + '-01')}: ${c.w.purchases(coming.length)} a fazer anos.`) : c.t(`In ${c.f.month(next + '-01')}: no birthdays.`, `Em ${c.f.month(next + '-01')}: nenhum aniversário.`)}</p></section></div>
    ${stepHTML(c, 'month', m > ym(c.M.since) && prev, m < ym(c.M.today) && next, [nm(prev + '-01'), nm(next + '-01')])}</div>`;
}
const mountMonth = (c, root) => { if (c.M.empty) return []; const m = monthOf(c), M = POC.app.modelAt(within2(lastOf(m), '0', POC.addDays(c.M.today, -1))); return M.held.length ? liftNew(c, root, M, m) : []; };
const someNew = (M, key) => M.held.some((p) => p.date.startsWith(key)) && M.held.some((p) => !p.date.startsWith(key));
/** The strip as it stood on that day, with the span's own purchases standing up out of it. */
function liftNew(c, root, M, key) {
  const all = stripesOf(M), few = all.some((s) => !s.date.startsWith(key)), list = all.map((s) => ({ ...s, turns: few && s.date.startsWith(key) ? 1 : 0 }));
  return mountStrip($('.strip-host', root), { c: of(c, M), list, height: () => (isWide() ? 124 : 106), labels: isWide() ? 22 : 20 });
}

/* ---------- a year in review ---------- */
function yearPageHTML(c) {
  if (c.M.empty) return emptyHTML(c);
  const y = yearOf(c), key = String(y), now = +c.M.today.slice(0, 4), end = y === now ? POC.addDays(c.M.today, -1) : `${y}-12-31`, M = POC.app.modelAt(end), made = madeIn(M, key), paid = made.buys.reduce((n, p) => n + p.paid, 0);
  const turned = turnedIn(M, key + '-01-01', end), ones = turned.filter((x) => x.n === 1).length, top = M.held[0], first = y === +c.M.since.slice(0, 4);
  const months = Array.from({ length: 12 }, (_, i) => made.buys.filter((p) => +p.date.slice(5, 7) === i + 1).reduce((n, p) => n + p.paid, 0)), high = Math.max(1, ...months), till = y === now ? c.M.today : end, age = top ? POC.age(top.date, till) : null;
  const busy = months.filter(Boolean).length, even = busy > 1 && busy === made.buys.length && months.every((v) => !v || v === high); // eleven equal bars say nothing
  const n = made.buys.length, sold = made.sales.reduce((k, s) => k + s.cents, 0);
  const say = (c) => [n ? c.t(`${Cap(c.w.number(n))} ${n === 1 ? 'purchase' : 'purchases'}, ${amt0(c, paid)}.`, `${Cap(count(c, n))} ${n === 1 ? 'compra' : 'compras'}, ${amt0(c, paid)}.`) : c.t('No purchases.', 'Nenhuma compra.'), made.sales.length ? c.t(`${Cap(c.w.number(made.sales.length))} ${made.sales.length === 1 ? 'sale' : 'sales'}, ${c.amt(c.f.money(sold))}.`, `${Cap(count(c, made.sales.length))} ${made.sales.length === 1 ? 'venda' : 'vendas'}, ${c.amt(c.f.money(sold))}.`) : c.t('Nothing sold.', 'Nada vendido.')].join(' ');
  return `<div class="back is-year"><section class="year-top"><p class="back-say">${held(c, say)}</p>${first ? `<p>${c.t(`It began on ${c.f.date(c.M.since)}.`, `Começou a ${c.f.date(c.M.since)}.`)}</p>` : ''}</section>
    <div class="strip-host"></div><p class="key">${M.held.length ? c.t(`The strip on ${c.f.date(end)}. ${someNew(M, key) ? `What you bought in ${y} stands taller.` : ''}`, `A faixa a ${c.f.date(end)}. ${someNew(M, key) ? `O que compraste em ${y} está mais alto.` : ''}`) : ''}</p>
    <div class="back-grid"><section aria-labelledby="h-months"><h2 id="h-months">${c.t('Month by month', 'Mês a mês')}</h2>
        ${even ? `<p class="even">${c.t(`${amt0(c, high)} each time, in ${c.w.number(busy)} months.`, `${amt0(c, high)} de cada vez, em ${c.w.number(busy)} meses.`)}</p>` : `<ol class="months">${months.map((v, i) => { const d = `${key}-${String(i + 1).padStart(2, '0')}-01`; return `<li${d > c.M.today ? ' class="is-later"' : ''}><span class="m-bar"><i class="${tone(made.buys.find((p) => p.date.startsWith(d.slice(0, 7)))?.age.years ?? 0)}" style="height:${v ? Math.max(3, Math.round((v / high) * 100)) : 0}%"></i></span><span class="m-n" aria-hidden="true">${c.f.month(d, true).charAt(0).toUpperCase()}</span><span class="vh">${c.f.month(d)}: ${v ? c.plain(c.f.money(v)) : c.t('nothing', 'nada')}</span></li>`; }).join('')}</ol>
        <p class="quiet">${n ? c.hidden ? c.t('What you invested, each month.', 'O que investiste em cada mês.') : c.t(`What you invested. The tallest month: ${amt0(c, high)}.`, `O que investiste. O mês mais alto: ${amt0(c, high)}.`) : c.t('A year without a purchase is a year the others got older.', 'Um ano sem compras é um ano em que as outras fizeram anos.')}</p>`}</section>
      <section aria-labelledby="h-end"><h2 id="h-end">${y === now ? c.t('So far', 'Até agora') : c.t(`At the end of ${y}`, `No fim de ${y}`)}</h2>${facts([[c.w.invested, c.amt(c.f.money(M.invested))], [c.w.value, c.amt(c.f.money(M.value))], ...M.coins.map((k) => [POC.name[k.coin], c.amt(c.f.units(k.units, k.coin))])])}</section>
      <section aria-labelledby="h-time"><h2 id="h-time">${c.t('Time held', 'O tempo')}</h2>${top ? `<div class="field is-small ${tone(age.years)}"><div class="field-in"><p class="lead">${y === now ? c.t('The oldest is', 'A mais antiga tem') : c.t('The oldest was', 'A mais antiga tinha')}</p>${bigAge(c, top.date, till, 'p')}<p class="under">${c.t(`Bought ${c.f.date(top.date)}`, `Comprada a ${c.f.date(top.date)}`)}</p></div><div class="ruler" data-age='${JSON.stringify(age)}'></div></div>` : ''}
        <p class="turned-say">${turned.length ? c.t(`${Cap(c.w.number(turned.length))} ${turned.length === 1 ? 'birthday' : 'birthdays'}${ones ? `, ${ones === turned.length ? (ones === 1 ? 'a first one' : 'all of them the first') : `${c.w.number(ones)} of them the first`}` : ''}.`, `${Cap(c.w.number(turned.length))} ${turned.length === 1 ? 'aniversário' : 'aniversários'}${ones ? `, ${ones === turned.length ? (ones === 1 ? 'o primeiro' : 'todos o primeiro') : `${c.w.number(ones)} deles o primeiro`}` : ''}.`) : c.t('No birthdays yet.', 'Ainda sem aniversários.')}</p></section>
      ${shareHTML(c, M, y, till)}</div>
    ${stepHTML(c, 'year', !first && y - 1, y < now && y + 1, [y - 1, y + 1])}</div>`;
}
/** A picture to show: no amount, no coin. Widths would tell how one purchase compares with another, so they start out equal. */
function shareHTML(c, M, y, end) {
  if (!M.held.length) return '';
  const age = POC.age(M.held[0].date, end), list = stripesOf(M), n = M.held.length;
  return `<section class="share" aria-labelledby="h-share"><h2 id="h-share">${c.t('A picture to show', 'Uma imagem para mostrar')}</h2>
    <div class="card" role="img" aria-label="${c.t(`${y}: ${n} purchases as stripes, without amounts`, `${y}: ${n} compras em riscas, sem montantes`)}"><p class="card-y">${y}</p><p class="card-s">${c.t(`${c.w.purchases(n)} held.`, `${c.w.purchases(n)} guardadas.`)}<br>${c.t(`The oldest: ${age.years ? c.w.years(age.years) : c.f.time(M.held[0].date, end)}.`, `A mais antiga: ${age.years ? c.w.years(age.years) : c.f.time(M.held[0].date, end)}.`)}</p>
      <div class="card-strip">${list.map((s) => `<i class="${tone(s.years)}" style="flex:${own.evenly ? (s.p.group?.length ?? 1) : s.cost} 1 0"></i>`).join('')}</div><p class="card-m">${mark(20)}Proof of Calm</p></div>
    <div class="set is-switch"><div><p>${c.t('Every purchase equally wide', 'Todas as compras com a mesma largura')}</p><p class="quiet">${c.t('Then not even the proportions show.', 'Assim nem as proporções se veem.')}</p></div><button type="button" role="switch" aria-checked="${own.evenly}" aria-label="${c.t('Every purchase equally wide', 'Todas as compras com a mesma largura')}" data-own="evenly"><i></i></button></div>
    <button type="button" class="btn is-plain" data-do="picture">${c.t('Save the picture', 'Guardar a imagem')}</button><p class="quiet">${c.t('It has no amounts and no coins on it. Nobody sees it unless you show it.', 'Não tem montantes nem moedas. Ninguém a vê se não a mostrares.')}</p></section>`;
}
function mountYear(c, root) {
  if (c.M.empty) return [];
  const y = yearOf(c), M = POC.app.modelAt(y === +c.M.today.slice(0, 4) ? POC.addDays(c.M.today, -1) : `${y}-12-31`);
  return [M.held.length ? liftNew(c, root, M, String(y)) : null, ...$$('.ruler[data-age]', root).map((r) => ruler(r, JSON.parse(r.dataset.age)))];
}

/** On Home, only in the first week of a month and through December and January: the way to them, and nothing that asks to be opened. */
function backwardsHTML(c, M) {
  const day = +M.today.slice(8), mth = M.today.slice(5, 7), last = ym(POC.addDays(ym(M.today) + '-01', -1)), list = [];
  if (day <= 7 && last >= ym(M.since)) list.push([c.href('month', last), c.t(`${Cap(c.f.month(last + '-01'))} in short`, `${Cap(c.f.month(last + '-01'))} em resumo`)]);
  if (mth === '12' || mth === '01') { const y = mth === '12' ? +M.today.slice(0, 4) : +M.today.slice(0, 4) - 1; if (y >= +M.since.slice(0, 4) && !isYoung(M)) list.push([c.href('year', y), c.t(`Your ${y}`, `O teu ${y}`)]); }
  return list.length ? `<section class="looking"><h2>${c.t('Looking back', 'Olhar para trás')}</h2>${list.map(([h, t]) => `<a class="link is-small" href="${h}">${t}</a>`).join('')}</section>` : '';
}
