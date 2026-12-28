/* One coin; a sale or a transfer on its own page; Transactions with search and filters; the plan; Settings; Help; About. */
const COINS = ['BTC', 'ETH'];
const coinOf = (c) => (COINS.includes(c.arg) && c.M.coins.some((k) => k.coin === c.arg) ? c.arg : c.M.coins[0]?.coin);
const emptyHTML = (c) => `<div class="nothing"><p>${c.w.empty}</p><div class="calm-row"><a class="btn" href="${c.href('add')}">${icon('plus', 20, 2.2)}${c.t('Add a purchase', 'Adicionar uma compra')}</a><a class="btn is-plain" href="${c.href('import')}">${c.w.import}</a></div></div>`;

/* ---------- the purchases of a record or of one coin, by year ---------- */
function listHTML(c, M) {
  const room = isWide() ? 232 : isSmall() ? 60 : 84, per = scaleOf(M, room), flip = own.order === 'new', young = c.rule && M.held.some((p) => !p.past365), key = c.person + '/' + c.screen;
  const years = M.years.map((y) => ({ y, list: M.held.filter((p) => p.year === y.year) })).filter((g) => g.list.length);
  const fold = M.held.length > 60, open = new Set([...(own.open.get(key) ?? [flip ? years.at(-1).y.year : years[0].y.year]), ...M.held.filter((p) => p.isNew).map((p) => p.year)]);
  const groups = (flip ? [...years].reverse() : years).map(({ y, list }) => {
    const rows = `<ul class="rows">${(flip ? [...list].reverse() : list).map((p) => rowHTML(c, p, per)).join('')}</ul>`, cost = c.amt(c.f.money(list.reduce((n, p) => n + p.cost, 0)));
    if (!fold) return `<section class="year"><h3><span>${y.year}</span><span class="quiet t">${c.w.purchases(list.length)}, ${cost}</span></h3>${rows}</section>`;
    return `<details class="year" data-year="${y.year}"${open.has(y.year) ? ' open' : ''}><summary><span class="row-band">${bandHTML(list[0].age, per)}</span><span class="y-n">${y.year}</span><span class="y-c">${c.w.purchases(list.length)}</span><span class="y-m t">${cost}</span>${icon('down', 20)}</summary>${rows}</details>`;
  }).join('');
  return `<section class="h-list" aria-labelledby="h-list"><div class="list-head"><h2 id="h-list">${c.w.purchases(M.held.length)}</h2>${M.held.length > 1 ? `<button type="button" class="link is-small" data-order>${flip ? c.t('Newest first', 'Mais recentes primeiro') : c.t('Oldest first', 'Mais antigas primeiro')}${icon('turn', 16, 2)}</button>` : ''}</div>
      <div class="cols" aria-hidden="true"><span class="c-age">${c.t('Held for', 'Há quanto tempo')}</span><span class="c-date">${c.w.dateBought}</span>${young ? `<span class="c-365">${c.t('365 days on', '365 dias a')}</span>` : ''}<span class="c-units">${c.w.units}</span><span class="c-paid">${c.w.invested}</span></div>${groups}</section>`;
}
/** Opens the list on one month: what a stripe stands for when there are more purchases than a screen has lines. */
const toList = (root) => { const h = $('#h-list', root); h?.closest('.list-head').scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
function openMonth(month) { own.toMonth = month; own.open.set(shown.person + '/holdings', [+month.slice(0, 4)]); POC.app.go('holdings'); }
function mountHoldings(c, root) {
  if (own.toList) { own.toList = false; setTimeout(() => toList(root), 80); }
  if (!own.toMonth) return [];
  const at = own.toMonth, p = c.M.held.find((x) => x.date.slice(0, 7) === at);
  own.toMonth = null;
  setTimeout(() => { const row = p && $(`.row[data-purchase="${p.id}"]`, root); row?.scrollIntoView({ block: 'center' }); row?.focus({ preventScroll: true }); }, 80);
  return [];
}

/* ---------- one coin ---------- */
function coinHTML(c) {
  const coin = coinOf(c);
  if (!coin) return emptyHTML(c);
  const M = POC.app.coinModel(coin), k = M.coins[0], old = M.held.filter((p) => p.past365).reduce((n, p) => n + p.heldUnits, 0), young = isYoung(M);
  const cm = { ...c, M };
  return `<div class="coin-page"><div class="say" data-readout></div><div class="strip-part"><div class="strip-host is-shared"></div><div class="line"></div></div>
    <div class="coin-body">${young ? '' : `<section class="over" aria-labelledby="h-over"><div class="over-head"><h2 id="h-over">${c.t('Value over time', 'Valor ao longo do tempo')}</h2>${sinceHTML(cm, M)}</div><div class="chart-host" data-chart="value"></div>${rangesHTML(c, M, rangeOn(M))}</section>`}
      <section class="coin-facts" aria-labelledby="h-cf"><h2 id="h-cf">${c.t('In figures', 'Em números')}</h2>${facts([
        [c.w.units, c.amt(c.f.units(k.units, coin))],
        [c.w.average, c.amt(c.f.money(Math.round(k.average * 100)))],
        [c.t(`One ${coin} at the last close`, `Um ${coin} no último fecho`), c.amt(c.f.money(Math.round(k.price * 100)))],
        ...(k.places.some((x) => !unsaid(x.place)) ? k.places : []).map((x) => [Cap(atPlace(c, x.place)), c.amt(c.f.units(x.units, coin))]),
        c.rule && [c.t('Held for 365 days or more', 'Com 365 dias ou mais'), c.amt(c.f.units(old, coin))],
      ])}${c.rule ? ruleHTML(c) : ''}</section></div>
    <div class="holdings is-one">${listHTML(c, M)}</div></div>`;
}
const mountCoin = (c, root) => { const coin = coinOf(c); return coin ? mountPicture(c, POC.app.coinModel(coin), root, { ...keepRange(POC.app.coinModel(coin)), chartHeight: (W, host) => (isWide() ? 252 : 200) }) : []; };

/* ---------- a sale or a transfer ---------- */
const entryOf = (c) => c.M.sales.find((s) => s.id === c.arg) ?? c.M.moves.find((m) => m.id === c.arg) ?? c.M.sales[0] ?? c.M.moves[0];
function entryHTML(c) {
  const s = entryOf(c);
  if (!s) return emptyHTML(c);
  const sale = s.type !== 'move' && !!s.parts?.length && typeof s.parts !== 'number', units = c.amt(c.f.units(s.units, s.coin)), day = c.f.date(s.date);
  const cost = sale ? s.parts.reduce((n, x) => n + Math.round((x.p.paid * x.units) / x.p.units), 0) : 0;
  const b = (x) => `<b class="nw">${x}</b>`;
  return `<article class="entry"><p class="entry-say">${held(c, (c, units = c.amt(c.f.units(s.units, s.coin))) => sale ? c.t(`You sold ${b(units)} on ${day}, ${atPlace(c, s.place)}, and got ${b(c.amt(c.f.money(s.cents)))}.`, `Vendeste ${b(units)} a ${day}, ${atPlace(c, s.place)}, e recebeste ${b(c.amt(c.f.money(s.cents)))}.`) : c.t(`You moved ${b(units)} on ${day}, ${fromPlace(c, s.place)} ${toPlace(c, s.to)}.`, `Passaste ${b(units)} a ${day}, ${fromPlace(c, s.place)} ${toPlace(c, s.to)}.`))}</p>
    <div class="entry-body"><div>${facts(sale ? [
      [c.t('Paid for these units', 'Pago por estas unidades'), c.amt(c.f.money(cost))],
      [c.t('Received', 'Recebido'), c.amt(c.f.money(s.cents))],
      s.cents !== cost && [c.t('Between the two', 'Entre os dois'), c.hidden ? c.amt('') : s.cents > cost ? c.t(`${c.amt(c.f.money(s.cents - cost))} more`, `${c.amt(c.f.money(s.cents - cost))} a mais`) : c.t(`${c.amt(c.f.money(cost - s.cents))} less`, `${c.amt(c.f.money(cost - s.cents))} a menos`)],
      [c.t(`Per ${s.coin}`, `Por ${s.coin}`), c.amt(c.f.money(Math.round(s.cents / (s.units / 1e8))))],
      c.rule && [c.t('Held for 365 days or more', 'Com 365 dias ou mais'), c.amt(c.f.units(s.parts.filter((x) => POC.age(x.p.date, s.date).days >= 365).reduce((n, x) => n + x.units, 0), s.coin))],
    ] : [[c.t('From', 'De'), c.w.place(s.place)], [c.t('To', 'Para'), c.w.place(s.to)], !!s.fee && [c.t('Network fee', 'Taxa de rede'), c.amt(c.f.units(s.fee, s.coin))], [c.w.kinds.purchase + (c.lang === 'pt' ? 's' : 's'), c.f.count(new Set((s.from ?? []).map((x) => x.p.id)).size)]])}
      ${sale ? (c.rule ? ruleHTML(c) : '') : `<p class="quiet">${c.t('A transfer is not a sale. Every purchase keeps its date and its shade.', 'Uma transferência não é uma venda. Cada compra fica com a sua data e o seu tom.')}</p>`}</div>
    ${sale ? partsHTML(c, s) : ''}</div></article>`;
}

/* ---------- Transactions ---------- */
const plainText = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** What a row can be found by: its words, its day in words and in digits, its place, its amount. */
/** From where to where; the hardware wallet is a thing and not a name, so it is small inside a sentence. */
const movedSays = (c, r) => { const to = r.to === 'Hardware wallet' ? c.w.place(r.to).toLowerCase() : c.w.place(r.to); return r.place ? c.t(`${c.w.place(r.place)} to ${to}`, `${c.w.place(r.place)} para ${to}`) : c.t(`To ${to}`, `Para ${to}`); };
const wordsOfRow = (c, r) => plainText([{ buy: c.w.bought, sell: c.w.sold, move: c.w.moved }[r.type], POC.name[r.coin], r.coin, c.f.date(r.date), r.date, r.place && c.w.place(r.place), r.to && c.w.place(r.to), c.hidden || !r.cents ? '' : c.f.money(r.cents)].filter(Boolean).join(' '));
function txRows(c) {
  const find = plainText(own.find.trim()).split(/\s+/).filter(Boolean);
  return c.M.rows.filter((r) => r.date <= c.M.today && (!own.only.kind || r.type === own.only.kind) && (!own.only.coin || r.coin === own.only.coin) && (!find.length || find.every((x) => wordsOfRow(c, r).includes(x)))).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
function txListHTML(c) {
  const { M } = c, rows = txRows(c), byId = new Map(M.purchases.map((p) => [p.id, p])), filtered = own.find.trim() || own.only.kind || own.only.coin;
  const nOf = (n) => c.t(`${c.f.count(n)} ${n === 1 ? 'entry' : 'entries'}`, `${c.f.count(n)} ${n === 1 ? 'movimento' : 'movimentos'}`);
  if (!rows.length) return `<p class="none-found">${c.t('Nothing matches that.', 'Nada corresponde a isso.')} <button type="button" class="link" data-clear>${c.t('Show everything', 'Mostrar tudo')}</button></p>`;
  const one = (r) => {
    const units = c.amt(c.f.units(r.units, r.coin)), date = c.f.date(r.date, { short: true, noYear: true }), p = byId.get(r.id), s = r.type === 'sell' && M.sales.find((x) => x.id === r.id);
    const kept = s ? `<span class="tx-note">${s.parts.length === 1 ? c.t(`From the purchase of ${c.f.date(s.parts[0].p.date)}, held for ${c.f.time(s.parts[0].p.date, s.date)}.`, `Da compra de ${c.f.date(s.parts[0].p.date)}, contigo durante ${c.f.time(s.parts[0].p.date, s.date)}.`) : c.t(`From ${c.w.purchases(s.parts.length)}, the oldest held for ${c.f.time(s.parts[0].p.date, s.date)}.`, `De ${c.w.purchases(s.parts.length)}, a mais antiga contigo durante ${c.f.time(s.parts[0].p.date, s.date)}.`)}</span>` : '';
    return `<li><a class="tx${r.type === 'move' ? ' is-move' : ''}" href="${p ? c.href('purchase', p.id) : c.href('entry', r.id)}"${p ? ` data-open="${p.id}"` : ''}><span class="tx-date">${date}</span><span class="tx-what"><b>${{ buy: c.w.bought, sell: c.w.sold, move: c.w.moved }[r.type]}</b>${c.lang === 'pt' && r.type === 'move' ? '' : ` ${c.t('', 'de ')}${POC.name[r.coin]}`}</span><span class="tx-m t">${r.cents ? c.amt(c.f.money(r.cents)) : ''}</span><span class="tx-u t">${units}</span><span class="tx-w">${r.type === 'move' ? movedSays(c, r) : r.place ? c.w.place(r.place) : ''}</span>${kept}${opens}</a></li>`;
  };
  const years = [...new Set(rows.map((r) => r.date.slice(0, 4)))], fold = !filtered && rows.length > 60, open = own.open.get(c.person + '/transactions') ?? [+years[0]];
  /* a very long answer is cut, and says so */
  let left = filtered ? 200 : Infinity;
  return `<p class="tx-count quiet" role="status">${filtered ? nOf(rows.length) : ''}</p>${years.map((y) => {
    const list = rows.filter((r) => r.date.startsWith(y)), shownNow = list.slice(0, Math.max(0, left)), ul = `<ul>${shownNow.map(one).join('')}</ul>`;
    left -= list.length;
    if (!shownNow.length) return '';
    return fold ? `<details class="year" data-year="${y}"${open.includes(+y) ? ' open' : ''}><summary><span class="y-n">${y}</span><span class="y-c">${nOf(list.length)}</span>${icon('down', 20)}</summary>${ul}</details>` : `<section class="year"><h2><span>${y}</span><span class="quiet">${nOf(list.length)}</span></h2>${ul}</section>`;
  }).join('')}${left < 0 ? `<p class="quiet">${c.t(`The newest 200 are here. Type more to narrow it down.`, `Estão aqui as 200 mais recentes. Escreve mais para afinar a pesquisa.`)}</p>` : ''}`;
}
function transactionsHTML(c) {
  if (c.M.empty) return emptyHTML(c);
  const has = (k) => c.M.rows.some((r) => r.type === k && r.date <= c.M.today), kinds = [['', c.t('Everything', 'Tudo')], ['buy', c.t('Purchases', 'Compras')], has('sell') && ['sell', c.t('Sales', 'Vendas')], has('move') && ['move', c.t('Transfers', 'Transferências')]].filter(Boolean), coins = COINS.filter((k) => c.M.rows.some((r) => r.coin === k));
  const loose = own.loose.get(c.person);
  return `<div class="txs"><div class="tx-tools"><div class="input is-find">${icon('find', 20, 2)}<input id="find" type="search" autocomplete="off" value="${own.find.replace(/"/g, '&quot;')}" placeholder="${c.t('March 2025, Kraken, 150…', 'março 2025, Kraken, 150…')}" aria-label="${c.t('Search transactions', 'Procurar nas transações')}"></div>
      <div class="tx-filters">${kinds.length > 2 ? pickHTML('f-kind', kinds, own.only.kind).replace('<select', `<select aria-label="${c.t('Kind', 'Tipo')}"`) : ''}${coins.length > 1 ? pickHTML('f-coin', [['', c.t('Every coin', 'Moedas')], ...coins.map((k) => [k, POC.name[k]])], own.only.coin).replace('<select', `<select aria-label="${c.w.coin}"`) : ''}</div>
      <p class="tx-ways"><a class="link is-small" href="${c.href('import')}">${c.w.import}</a><a class="link is-small" href="${c.href('export')}">${c.w.export}</a></p></div>
    ${loose ? `<section class="loose"><p>${c.t(`On ${c.f.date(loose.date)}, ${c.amt(c.f.about(loose.units, loose.coin))} left Kraken. Where did it go?`, `A ${c.f.date(loose.date)} saíram ${c.amt(c.f.about(loose.units, loose.coin))} da Kraken. Para onde foram?`)}</p><div class="pair"><button type="button" class="btn is-plain is-small" data-loose="mine">${c.t('To a wallet of mine', 'Para uma carteira minha')}</button><a class="btn is-plain is-small" href="${c.href('sale')}" data-sold>${c.t('I sold it', 'Vendi')}</a></div></section>` : ''}
    <div class="tx-list">${txListHTML(c)}</div></div>`;
}
function mountTransactions(c, root) {
  const list = $('.tx-list', root), again = () => { list.innerHTML = txListHTML(c); };
  root.addEventListener('input', (e) => {
    if (e.target.id === 'find') own.find = e.target.value; else if (e.target.id === 'f-kind') own.only.kind = e.target.value; else if (e.target.id === 'f-coin') own.only.coin = e.target.value; else return;
    again();
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) { own.find = ''; own.only = { kind: '', coin: '' }; repaint('#find'); }
    if (e.target.closest('[data-loose]')) { const row = own.loose.get(c.person), undo = POC.app.commit(({ list: l }) => l.push(row)); if (undo) { own.loose.delete(c.person); toast(c.t('Written down as a transfer.', 'Fica escrito como transferência.'), () => { undo(); own.loose.set(c.person, row); }); POC.app.draw(); } }
  });
  return [];
}

/* ---------- the plan ---------- */
function planHTML(c) {
  const { M } = c, say = c.t('A plan is a reminder you set for yourself. Nothing is ever bought for you.', 'Um plano é um lembrete que tu defines. Nada se compra sozinho.');
  const ahead = M.upcoming.slice().sort((a, b) => (a.next < b.next ? -1 : 1)), days = [...new Set(ahead.map((p) => p.next))].slice(0, 6);
  const young = M.held.filter((p) => !p.past365).sort((a, b) => (a.day365 < b.day365 ? -1 : 1));
  const when = (d) => c.f.date(d, { short: true, noYear: d.slice(0, 4) === M.today.slice(0, 4) });
  const row = (d, text, id) => aheadHTML(c, when(d), text, c.href('purchase', id), id);
  const turning = days.length ? `<section class="ahead-of" aria-labelledby="h-turn"><h2 id="h-turn">${c.t('Birthdays ahead', 'Próximos aniversários')}</h2><ul>${days.map((d) => { const ps = ahead.filter((p) => p.next === d), [p] = ps; return row(d, birthdaySays(c, ps), p.id); }).join('')}</ul></section>` : '';
  const later = c.rule && young.length ? `<section class="ahead-of" aria-labelledby="h-365"><h2 id="h-365">${c.t('Next to turn 365 days old', 'As próximas a fazer 365 dias')}</h2><p class="quiet">${c.t(`${c.w.purchases(young.length)} younger than that`, `${c.w.purchases(young.length)} com menos de 365 dias`)}</p><ul>${young.slice(0, 5).map((p) => row(p.day365, `${c.amt(c.f.units(p.heldUnits, p.coin))}`, p.id)).join('')}</ul>${ruleHTML(c)}</section>` : '';
  const top = !M.plan ? `<p class="plan-big">${c.t('No buy day. Not everyone needs one.', 'Sem dia de compra. Nem toda a gente precisa de um.')}</p><p>${say}</p><a class="btn is-plain" href="${c.href('planedit')}">${c.t('Set a buy day', 'Escolher um dia de compra')}</a>` : (() => {
    const by = M.purchases.filter((p) => p.plan), paid = by.reduce((n, p) => n + p.paid, 0), next = nextBuyDay(M);
    return `<p class="plan-big">${held(c, (c) => c.t(`${planAmount(c, M)} of ${POC.name[M.plan.coin]}, on the ${c.f.nth(M.plan.day)} of every month.`, `${planAmount(c, M)} de ${POC.name[M.plan.coin]}, no dia ${M.plan.day} de cada mês.`))}</p>${dueHTML(c, M)}
    ${facts([[c.t('Next buy day', 'Próximo dia de compra'), c.f.date(next)], M.plan.place && [c.t('Where', 'Onde'), c.w.place(M.plan.place)], by.length && [c.t('So far', 'Até hoje'), `${c.w.purchases(by.length)}, ${c.amt(c.f.money(paid))}`], by.length && [c.t('Since', 'Desde'), c.f.date(by[0].date)]])}
    <p class="quiet">${say}</p><a class="btn is-plain" href="${c.href('planedit')}">${c.t('Change the plan', 'Mudar o plano')}</a>`; })();
  return `<div class="plan-page"><div class="plan">${top}</div><div class="plan-ahead">${turning}${later}${turning || M.plan ? `<a class="link is-small" href="${c.href('calendar')}">${c.t('Add to calendar', 'Adicionar ao calendário')}</a>` : ''}</div></div>`;
}

/* ---------- Settings ---------- */
function settingsHTML(c) {
  const set = (label, verb, list, on) => `<fieldset class="set"><legend>${label}</legend><div class="choice">${list.map(([v, n]) => `<button type="button" data-act="${verb}:${v}" aria-pressed="${on === v}">${n}</button>`).join('')}</div></fieldset>`;
  const toggle = (label, say, attr, on) => `<div class="set is-switch"><div><p>${label}</p>${say ? `<p class="quiet">${say}</p>` : ''}</div><button type="button" role="switch" aria-checked="${on}" aria-label="${label}" ${attr}><i></i></button></div>`;
  const way = (to, name, say) => `<li><a class="way" href="${c.href(to)}"><span><b>${name}</b><span class="quiet">${say}</span></span>${icon('next', 20, 2)}</a></li>`;
  const [a, b] = backupSays(c);
  return `<div class="settings"><section><h2>${c.t('Your record', 'O teu registo')}</h2>
      <p class="state">${icon(keepOf(c).backup ? 'check' : 'about', 20, 2.2)}<span><b>${a}</b>${b ? `<span class="quiet">${b}</span>` : ''}</span></p>
      <ul class="ways-list">${way('backup', c.w.backUp, c.t('One file with everything in it. Yours to keep.', 'Um ficheiro com tudo lá dentro. Fica contigo.'))}${way('restore', c.w.restore, c.t('Reads such a file back in.', 'Volta a ler esse ficheiro.'))}${way('move', c.t('Move to another device', 'Mudar de dispositivo'), c.t('In three steps.', 'Em três passos.'))}${way('import', c.w.import, 'Kraken, Trade Republic')}${way('export', c.w.export, c.t('A table, for a spreadsheet.', 'Uma tabela, para uma folha de cálculo.'))}</ul>
      <p class="quiet kept-say">${c.w.kept} ${c.M.empty ? '' : promiseSays(c)}</p>
      ${c.M.empty ? '' : `<div class="delete"><button type="button" class="link is-small" data-wipe="ask">${c.t('Delete everything on this device', 'Apagar tudo neste dispositivo')}</button></div>`}</section>
    <section><h2>${c.t('How it looks', 'Aspeto')}</h2>
      ${set(c.w.theme, 'theme', [['auto', c.w.themes.auto], ['light', c.w.themes.light], ['dark', c.w.themes.dark]], c.theme)}${set(c.w.language, 'lang', [['en', 'English'], ['pt', 'Português']], c.lang)}${set(c.w.country, 'country', [['pt', c.w.countries.pt], ['ie', c.w.countries.ie]], c.country)}
      ${toggle(c.w.hide, c.t('Figures turn into bars, for when somebody looks over your shoulder.', 'Os números passam a barras, para quando alguém espreita.'), 'data-act="hide"', c.hidden)}
      ${toggle(c.t('The strip on Home', 'A faixa no Início'), c.t('Your purchases as stripes, above the chart.', 'As tuas compras em riscas, por cima do gráfico.'), 'data-own="strip"', own.strip)}
      <div class="only-wide">${toggle(c.t('Keyboard shortcuts', 'Atalhos de teclado'), `<a href="${c.href('keys')}">${c.t('See them', 'Ver quais')}</a>`, 'data-own="keys"', own.keys)}</div>
      <a class="link is-small" href="${c.href('marks')}">${c.t('What the colours say', 'O que dizem as cores')}</a>
      <p class="more-ways"><a class="link is-small" href="${c.href('help')}">${c.w.help}</a><a class="link is-small" href="${c.href('about')}">${c.w.about}</a><a class="link is-small" href="${c.href('pricing')}">${c.t('Pricing', 'Preço')}</a><a class="link is-small" href="${c.href('landing')}">${c.t('The website', 'O site')}</a></p></section></div>`;
}
function mountSettings(c, root) {
  const host = $('.delete', root), rest = host?.innerHTML;
  host?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-wipe]'), n = nowRows(c).length;
    if (!b) return;
    if (b.dataset.wipe === 'ask') { host.innerHTML = `<div class="ask-delete" role="group" aria-label="${c.t('Delete everything', 'Apagar tudo')}"><p>${c.t(`All ${c.f.count(n)} entries go, for good. Only a backup file could bring them back.`, `Os ${c.f.count(n)} movimentos desaparecem para sempre. Só um ficheiro de cópia os podia trazer de volta.`)} ${backupSays(c, true).join(' ')}</p><div class="pair"><button type="button" class="btn is-small" data-wipe="yes">${c.t('Delete everything', 'Apagar tudo')}</button><button type="button" class="btn is-plain is-small" data-wipe="no">${c.t('Keep it', 'Manter')}</button></div></div>`; $('[data-wipe="no"]', host).focus(); }
    if (b.dataset.wipe === 'no') { host.innerHTML = rest; $('button', host).focus(); }
    if (b.dataset.wipe === 'yes') { POC.app.set({ person: 'none', screen: 'first', arg: '' }); toast(c.t('Everything on this device is deleted.', 'Está tudo apagado neste dispositivo.')); }
  });
  return [];
}

/* ---------- Help, and About: what it is, what it is not, and the risk, once ---------- */
const foldHTML = (q, a, open = false) => `<details class="fold"${open ? ' open' : ''}><summary><b>${q}</b>${icon('down', 20)}</summary><div>${a.map((x) => `<p>${x}</p>`).join('')}</div></details>`;
function helpHTML(c) {
  const soon = c.app === 'soon', to = (s, t) => (soon ? t : `<a href="${c.href(s)}">${t}</a>`);
  const groups = [
    [c.t('Writing things down', 'Escrever no registo'), [
      [c.t('I bought years ago. Do I need every purchase?', 'Compro há anos. Tenho de escrever tudo?'), [c.t('Begin with the ones you remember. The day and what you paid are enough: the units are worked out from that day’s closing price and marked as an estimate until you type the real figure. If that day has no price, you type the units.', 'Começa pelas compras de que te lembras. Bastam o dia e o que pagaste: as unidades são calculadas com o preço de fecho desse dia e ficam marcadas como estimativa até escreveres o valor certo. Se esse dia não tiver preço, escreves tu as unidades.'), c.t(`If you bought at Kraken or Trade Republic, ${to('import', 'import their file')} instead.`, `Se compraste na Kraken ou na Trade Republic, ${to('import', 'importa o ficheiro delas')}.`)]],
      [c.t('What happens when I sell?', 'O que acontece quando vendo?'), [c.t('A sale takes units from the oldest purchases first, at the place where you sold. Those stripes get narrower. When nothing is left of a purchase its stripe goes, and it stays in Transactions.', 'Uma venda tira unidades primeiro das compras mais antigas, no sítio onde vendeste. Essas riscas ficam mais estreitas. Quando de uma compra já não sobra nada, a risca sai, e a compra continua nas Transações.')]],
      [c.t('I moved coins to my own wallet.', 'Passei moedas para a minha carteira.'), [c.t(`That is a ${to('transfer', 'transfer')}, not a sale. Every purchase keeps its date.`, `Isso é uma ${to('transfer', 'transferência')}, não uma venda. Cada compra fica com a sua data.`)]],
    ]],
    [c.t('What the figures are', 'O que são os números'), [
      [c.t('Which price is used?', 'Que preço é usado?'), [c.t('The last daily close, in the currency of your record. The figures move once a day, and there is nothing to refresh.', 'O último fecho diário, na divisa do teu registo. Os números mudam uma vez por dia, e não há nada para atualizar.')]],
      [c.t('What does “invested” mean?', 'O que quer dizer «investido»?'), [c.t('What you paid, fees included, for the purchases you still hold. If you sold part of one, only the part you kept is counted.', 'O que pagaste, com comissões, pelas compras que ainda tens. Se vendeste parte de uma, só conta a parte que ficou.')]],
      [c.t('Why do the stripes get darker?', 'Porque é que as riscas escurecem?'), [c.t(`A purchase takes a deeper shade on every birthday, up to eleven years.${soon ? '' : ` ${to('marks', 'See all your shades')}.`}`, `Uma compra passa a um tom mais escuro em cada aniversário, até aos onze anos.${soon ? '' : ` ${to('marks', 'Vê todos os teus tons')}.`}`)]],
    ]],
    [c.t('Keeping it safe', 'Guardá-lo bem'), [
      [c.t('Where is my record?', 'Onde está o meu registo?'), [c.t(`On this device, and nowhere else. ${to('backup', 'Make a backup')} now and then and keep the file somewhere else.`, `Neste dispositivo, e em mais lado nenhum. ${to('backup', 'Faz uma cópia de segurança')} de vez em quando e guarda o ficheiro noutro sítio.`)]],
      [c.t('How do I get it onto my phone?', 'Como o passo para o telemóvel?'), [c.t(`With a backup file, in ${to('move', 'three steps')}.`, `Com um ficheiro de cópia, em ${to('move', 'três passos')}.`)]],
      [c.t('Can you recover it for me?', 'Podem recuperá-lo por mim?'), [c.t('No. It never reaches us, so there is nothing to recover. Only your backup can.', 'Não. Nunca chega até nós, por isso não há nada que se possa recuperar. Só a tua cópia o faz.')]],
    ]],
  ];
  const list = `<div class="help">${groups.map(([h, list]) => `<section><h2>${h}</h2>${list.map(([q, a]) => foldHTML(q, a)).join('')}</section>`).join('')}`, end = `<section class="help-end"><h2>${c.t('Something else?', 'Outra coisa?')}</h2><p>${c.t(`Write to <span class="blank-name">[email]</span>. A person reads it. What we cannot do is answer questions about your own taxes.`, `Escreve para <span class="blank-name">[email]</span>. Quem lê é uma pessoa. O que não podemos fazer é responder a perguntas sobre os teus impostos.`)}</p></section>`;
  /* before the app opens there is no app to stand in: Help is a page of the site, and says that it speaks of what comes */
  return soon ? sitePageHTML(c, { cls: 'is-help', title: c.w.help, lead: c.t(`How the record will work when the app opens on <span class="nw">${c.f.date('2027-04-01')}.</span>`, `Como vai funcionar o registo quando a aplicação abrir, a <span class="nw">${c.f.date('2027-04-01')}.</span>`), body: list + '</div>', aside: end }) : `${list}\n    ${end}</div>`;
}
function aboutHTML(c) {
  const soon = c.app === 'soon', maker = `<section><h2>${c.t('Who makes it', 'Quem o faz')}</h2><p>${c.t('I’m <span class="blank-name">[name]</span>, and I make Proof of Calm by myself.', 'Sou <span class="blank-name">[nome]</span>. O Proof of Calm é feito só por mim.')}</p><p><span class="blank-name">[${c.t('address', 'morada')}]</span></p></section>`;
  const ways = (list) => list.map(([to, ...x]) => `<a class="link" href="${c.href(to)}">${c.t(...x)}</a>`).join(''), legal = [['terms', 'Terms', 'Termos'], ['risk', 'Risk', 'Risco']];
  const what = c.t('A private record of the crypto you bought: what you paid, what it is worth, and how long you have held it.', 'Um registo privado da cripto que compraste: quanto pagaste, quanto vale e há quanto tempo a tens.');
  const grid = `<div class="about-grid">${soon ? '' : `<section><h2>${c.t('What it is', 'O que é')}</h2><p>${what}</p></section>`}
    <section><h2>${c.t('What it is not', 'O que não é')}</h2><p>${c.t('An exchange, a wallet or an adviser. It holds no coins, places no orders, and never tells you whether to buy or sell.', 'Uma corretora, uma carteira ou um consultor. Não guarda moedas, não compra nem vende por ti, e nunca te diz se o deves fazer.')}</p></section>
    <section><h2>${c.t('The risk', 'O risco')}</h2><p>${c.t('Crypto can lose almost all its value, and stay there. Nobody pays you back if it does, and a tidy record does not change that.', 'A cripto pode perder quase todo o valor, e não voltar a subir. Se isso acontecer, ninguém devolve o dinheiro, e ter o registo em ordem não muda nada.')}</p></section>
    ${c.rule ? `<section><h2>${c.t('Tax', 'Impostos')}</h2><p>${soon ? c.t('The record will count the days and show the rule. It will not fill in a tax return. An accountant can, and the export will be made for one.', 'O registo vai contar os dias e mostrar a regra. Não vai preencher a declaração. Um contabilista pode fazê-lo, e a exportação vai ser feita a pensar nele.') : c.t('The record counts the days and shows the rule. It does not fill in a tax return. An accountant can, and the export is made for one.', 'O registo conta os dias e mostra a regra. Não preenche a declaração. Um contabilista pode fazê-lo, e a exportação foi feita a pensar nele.')}</p></section>` : ''}
    ${soon ? '' : maker}
    <section><h2>${c.t('What leaves this device', 'O que sai deste dispositivo')}</h2><p>${soon ? c.t('When the app opens, your record stays in your browser and is not sent to us.', 'Quando a aplicação abrir, o teu registo fica no teu navegador e não nos é enviado.') : c.t('Your record stays in this browser and is never sent to us.', 'O teu registo fica neste navegador e nunca nos é enviado.')} ${leavesHTML(c)}</p></section>
    <section><h2>${c.t('Whose prices', 'De quem são os preços')}</h2><p>${c.t('One price a day for each coin: the close, from Kraken’s and Bitstamp’s public data. Prices in dollars become euros at the European Central Bank’s rate.', 'Um preço por dia para cada moeda: o de fecho, dos dados públicos da Kraken e da Bitstamp. Os preços em dólares passam a euros à taxa do Banco Central Europeu.')}</p></section></div>`;
  if (soon) return sitePageHTML(c, { cls: 'is-about', title: c.t('About Proof of Calm', 'Sobre o Proof of Calm'), lead: `${what} ${opensHTML(c)}`, body: grid, aside: `${maker}<p class="about-ways">${ways(legal)}</p>`, asideFirst: true, motto: true });
  return `<div class="about"><p class="motto" lang="en">Proof of work. <span class="nw">Proof of stake.</span> <span class="nw">Proof of calm.</span></p>
    ${grid}
    <p class="about-ways">${ways([['help', c.w.help, c.w.help], ['landing', 'The website', 'O site'], ['contact', 'Contact', 'Contacto'], ['privacy', 'Privacy', 'Privacidade'], ...legal])}</p></div>`;
}
/** Everything that leaves the device, in the same words on the public page and in the app. */
/* The sentence about the question stands here from the day the question stands on a page (docs/LEGAL.md §4). Before the app opens nothing asks for a price and no device is counted.
   It stands inside a <p>. Before the app opens it is three of them: what we do not get, what we count, and the way to the whole list. */
const leavesHTML = (c) => (c.app === 'soon' ? c.t('Nothing you type on this site is sent to us. As with any website, the company that hosts it sees your IP address.</p><p>And we count how often the main pages of the site are opened, without cookies and without knowing who you are.', 'Nada do que escreves neste site nos é enviado. Como em qualquer site, a empresa que o aloja vê o teu endereço IP.</p><p>E contamos quantas vezes as páginas principais do site são abertas, sem cookies e sem saber quem és.') : c.t('The app asks our server for the price of your coins, and never says how much you have. As with any website, the company that hosts it sees your IP address. And we count how often the main pages of the site are opened, and on how many devices the app is opened each day, without cookies and without knowing who you are.', 'A aplicação pergunta ao nosso servidor o preço das tuas moedas, e nunca lhe diz quanto tens. Como em qualquer site, a empresa que o aloja vê o teu endereço IP. E contamos quantas vezes as páginas principais do site são abertas, e em quantos dispositivos a aplicação é aberta por dia, sem cookies e sem saber quem és.')) + c.t(' The answers to one question about shares and ETFs, at the end of three pages in Portuguese, are counted in the same way.', ' As respostas a uma pergunta sobre ações e ETFs, no fim de três páginas em português, são contadas da mesma maneira.') + `${c.app === 'soon' ? '</p><p>' : ' '}<a class="link" href="${c.href('privacy')}">${c.t('The privacy notice has the full list.', 'O aviso de privacidade tem a lista completa.')}</a>`;
