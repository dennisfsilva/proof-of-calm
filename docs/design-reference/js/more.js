/* One coin; a sale or a transfer on its own page; Transactions with search and filters; the plan; Settings; Help; About. */
const COINS = ['BTC', 'ETH'];
const coinOf = (c) => (COINS.includes(c.arg) && c.M.coins.some((k) => k.coin === c.arg) ? c.arg : c.M.coins[0]?.coin);
const emptyHTML = (c) => `<div class="nothing"><p>${c.w.empty}</p><div class="calm-row"><a class="btn" href="${c.href('add')}">${icon('plus', 20, 2.2)}${c.t('Add a purchase', 'Adicionar uma compra')}</a><a class="btn is-plain" href="${c.href('import')}">${c.w.import}</a></div></div>`;

/* ---------- the rule of a country, once: a purchase, a coin, a sale and the plan ask here ---------- */
/** The two that count a year. The first line of each is the brief's; the rest is word for word from packages/content/jurisdictions
    and its Portuguese in packages/content/i18n/pt-PT, without the profile's advice to "confirm your state". */
const YEAR_RULES = {
  de: {
    checked: '2026-11-05',
    plain: ['In Germany, a gain on crypto sold more than a year after it was bought is not taxed.', 'Na Alemanha, o ganho com cripto vendida mais de um ano depois da compra não paga imposto.'],
    full: { en: [
        'Taxable only when “<span lang="de">der Zeitraum zwischen Anschaffung und Veräußerung nicht mehr als ein Jahr beträgt</span>” (§\u00a023(1) sentence\u00a01 no.\u00a02 EStG). The day of purchase is not counted and the year ends on the same calendar day a year later (§\u00a0108 AO, §§\u00a0187–⁠188 BGB): bought on 15\u00a0March\u00a02026, a sale on 15\u00a0March\u00a02027 is still inside the year; from 16\u00a0March\u00a02027 it is tax-free.',
        'A swap or a purchase paid in crypto starts a new holding period for the coins received.',
        'Gifts keep the giver’s holding period.',
        'First in, first out per wallet (“<span lang="de">walletbezogene Betrachtung</span>”); the BMF accepts FIFO or individual identification, elected per wallet and per crypto-asset; average cost is the fallback.',
      ], pt: [
        'Tributável apenas quando «<span lang="de">der Zeitraum zwischen Anschaffung und Veräußerung nicht mehr als ein Jahr beträgt</span>» (§\u00a023(1) frase\u00a01 n.º\u00a02 EStG). O dia da compra não conta e o ano termina no mesmo dia do calendário um ano depois (§\u00a0108 AO, §§\u00a0187–⁠188 BGB): comprada a 15\u00a0de\u00a0março\u00a0de\u00a02026, uma venda a 15\u00a0de\u00a0março\u00a0de\u00a02027 ainda conta no ano; a partir de 16\u00a0de\u00a0março\u00a0de\u00a02027, a mais-valia não é tributada.',
        'Uma troca ou uma compra paga em criptoativos inicia um novo período de detenção para as moedas recebidas.',
        'As moedas recebidas em doação mantêm o período de detenção do doador.',
        'Primeiro a entrar, primeiro a sair (FIFO), por carteira («<span lang="de">walletbezogene Betrachtung</span>»); o BMF aceita este método ou a identificação individual, escolhidos por carteira e por criptoativo; o custo médio é a alternativa.',
      ] },
  },
  us: {
    checked: '2026-11-05',
    plain: ['In the United States, a gain on crypto held for more than a year is taxed at a lower federal rate.', 'Nos Estados Unidos, o ganho com cripto guardada há mais de um ano paga uma taxa federal mais baixa.'],
    full: { en: [
        'Held more than one year before the sale or exchange, a gain or loss is long-term and the lower capital gains rates apply. Held one year or less, it is short-term and taxed as ordinary income. The holding period begins on the day after you acquired the units and ends on the day you sell or exchange them (IRS FAQ Q6). A unit bought on 15\u00a0March\u00a02026 is long-term when sold from 16\u00a0March\u00a02027.',
        'Federal rate only. Most states tax the gain at their own rates: 42 levy an income tax (Tax Foundation, 2026, medium confidence).',
        'A swap or a purchase paid in crypto starts a new holding period for the units received (IRS FAQ Q16 and Q29).',
        'Gifted units keep the giver’s holding period when records show it, and inherited units are long-term at once (IRS FAQ Q33 and IRS Publication\u00a0544).',
        'You choose which units you sold when your records identify them and what they cost, kept per account, wallet, or address. Otherwise, first in, first out applies (IRS FAQ Q39 to Q41).',
      ], pt: [
        'Após mais de um ano de detenção, a mais-valia ou menos-valia é de longo prazo e aplicam-se as taxas mais baixas. Com um ano ou menos, é de curto prazo e tributada como rendimento ordinário. O período de detenção começa no dia após a aquisição e acaba no dia da venda ou troca (IRS FAQ Q6). Uma unidade comprada a 15\u00a0de\u00a0março\u00a0de\u00a02026 é de longo prazo se vendida a partir de 16\u00a0de\u00a0março\u00a0de\u00a02027.',
        'Só a taxa federal. A maioria dos estados tributa a mais-valia às suas próprias taxas: 42 cobram imposto sobre o rendimento (Tax Foundation, 2026, confiança média).',
        'Uma troca ou uma compra paga em criptoativos inicia um novo período de detenção para as unidades recebidas (IRS FAQ Q16 e Q29).',
        'As unidades recebidas em doação conservam o período de detenção do doador quando os registos o mostram, e as unidades herdadas são de longo prazo desde logo (IRS FAQ Q33 e IRS Publication\u00a0544).',
        'O contribuinte escolhe as unidades vendidas quando os seus registos as identificam e mostram o seu custo, por conta, carteira ou endereço. Caso contrário, aplica-se primeiro a entrar, primeiro a sair (IRS FAQ Q39 a Q41).',
      ] },
  },
};
const byYear = (c) => c.country in YEAR_RULES;
/** Where the time held changes nothing: the source the country's profile names for it (packages/content/jurisdictions, ruleSources.holdingRule), and who published it. */
const NO_RULE = {
  es: ['es', 'Manual práctico Renta 2025: Compra y venta de monedas virtuales: tributación en el IRPF del inversor', 'Agencia Tributaria'],
  fr: ['fr', 'Comment déclarer les plus ou moins-values sur cessions d’actifs numériques ?', 'Direction générale des Finances publiques'],
  ie: ['en', 'Tax and Duty Manual Part 02-01-03: Taxation of Crypto-Asset Transactions', 'Revenue Commissioners'],
  it: ['it', 'Circolare n. 30/E del 27 ottobre 2023: Trattamento fiscale delle cripto-attività', 'Agenzia delle Entrate'],
  nl: ['nl', 'Moet ik aangifte doen en belasting betalen over mijn crypto’s?', 'Belastingdienst'],
};
const hasRule = (c) => c.rule || byYear(c);
/** While a rule is checked again its dates are gone, and with them the counts that rest on them. Ages stay. */
const isDated = (c) => hasRule(c) && c.state !== 'review';
/** The first day the rule reaches: the 365th in Portugal, the day after the anniversary where it says "more than a year". */
const ruleDay = (c, p) => (byYear(c) ? POC.addDays(POC.addYears(p.date, 1), 1) : POC.addDays(p.date, 365));
const ruleOver = (c, p, on = c.M.today) => ruleDay(c, p) <= on;
const longHeld = (c) => (byYear(c) ? c.t('Held for more than a year', 'Com mais de um ano') : c.t('Held for 365 days or more', 'Com 365 dias ou mais'));
/** `next`: on Plan, the purchase the next date is of, which a draft law can reach as well. */
function lawHTML(c, p = null, next = null) {
  const alone = (say) => `<div class="rule"><p>${say}</p></div>`, k = c.country, none = NO_RULE[k];
  if (!hasRule(c) && !none) return alone(c.t('No tax rule is shown for your country, because none has been checked.', 'Não aparece nenhuma regra fiscal para o teu país, porque nenhuma foi verificada.'));
  const Y = YEAR_RULES[k], checked = c.f.date(Y ? Y.checked : none ? '2026-11-05' : '2026-12-24'), on = c.t(`Checked ${checked}.`, `Verificado a ${checked}.`);
  /* docs/JURISDICTIONS.md §1: a rule goes under review a year after the day its next check was due, so its last check is at least two years old */
  const since = c.f.date('2024-11-05');
  if (c.state === 'review') return alone(c.t(`The tax rule ${c.w.ofCountry[k]} has not been checked since ${since}, so the dates that come from it are left out for now.`, `A regra fiscal ${c.w.ofCountry[k]} não é verificada desde ${since}, por isso as datas que dependem dela não aparecem por agora.`));
  if (none) {
    const title = `<span lang="${none[0]}">${none[1]}</span>`, by = `<span lang="${none[0]}">${none[2]}</span>`;
    return ruleHTML({ ...c, w: { ...c.w, rule: { plain: c.t(`${Cap(c.w.inCountry[k])}, how long crypto is held makes no difference to its tax.`, `${Cap(c.w.inCountry[k])}, o tempo que a cripto fica guardada não faz diferença no imposto.`), more: c.w.rule.more, full: [c.t(`“${title}”, ${by}.`, `«${title}», ${by}.`), on] } } });
  }
  const got = p && isGift(p) ? c.t('Counted from the day you got it.', 'Contado desde o dia em que a recebeste.') : '';
  if (!Y) return p ? ruleHTML(c, c.w.day365(p), c.w.leapNote(p), got) : ruleHTML(c);
  const D = p && c.f.date(ruleDay(c, p)), day = !p ? '' : ruleOver(c, p) ? c.t(`Turned more than a year old on ${D}.`, `Passou a ter mais de um ano a ${D}.`) : c.t(`Turns more than a year old on ${D}.`, `Passa a ter mais de um ano a ${D}.`);
  /* the draft of 30 September 2026 (de.json, pendingChanges): docs/LEGAL.md, "Dates for Germany", asks for this mark on every purchase it would reach */
  const of = c.f.date('2026-09-30'), draft = k === 'de' && (p ?? next)?.date >= '2027-01-01' ? c.t(`A draft by the German finance ministry, of ${of}, would end this for crypto bought from 2027 on. It is not law yet.`, `Um anteprojeto do Ministério das Finanças alemão, de ${of}, acabaria com isto para a cripto comprada a partir de 2027. Ainda não é lei.`) : '';
  return ruleHTML({ ...c, w: { ...c.w, rule: { plain: c.t(...Y.plain) + (draft && `</p><p class="rule-draft">${draft}`), more: c.w.rule.more, full: [...Y.full[c.lang], on] } } }, day, '', got);
}
/** Two states of a purchase stand on another day than the demo's: the day a year is full, and January 2027, for the draft law. Plan
    names the next purchase to pass the year, so there the day is late in 2027, when the one of January is next. */
function onItsDay(c, today = '2027-01-20') {
  if (c.state === 'draft') { /* the last purchase stands in for one of January, with its own figures: there is no close of 2027 to draw from */
    const old = c.M.held.at(-1), p = { ...old, date: '2027-01-04', day365: POC.addDays('2027-01-04', 365), past365: false, age: POC.age('2027-01-04', today) };
    return { ...c, arg: p.id, M: { ...c.M, today, purchases: c.M.purchases.map((q) => (q === old ? p : q)), held: [...c.M.held.slice(0, -1), p] } };
  }
  const day = c.state === 'waiting' && c.birthdaysOf(oneOf(c)).at(-1)?.date;
  if (!day) return priced(c);
  const M = POC.app.modelWith({ today: day, asOf: POC.addDays(day, -1) });
  /* the first year stands without a close as well, so that both words are seen */
  return { ...c, M, birthdaysOf: (p) => POC.birthdaysOf(p, M).map((b, i, all) => (b.date === day || (i === 0 && all.length > 1) ? { ...b, value: null } : b)) };
}
/** A purchase's or a sale's own note, as it was typed: the last row. */
const noteRow = (c, x) => x.note && [c.t('Note', 'Nota'), x.note.replace(/&/g, '&amp;').replace(/</g, '&lt;'), 'is-note'];
/* ---------- a price that is old, or that is not there: what Holdings and a purchase say of it ---------- */
/** The record as it reads at the newest close there is: with `older`, the one Home stands on. */
const priced = (c) => (c.state === 'older' ? { ...c, M: pricedOf(c) } : c);
const lastClose = (c) => dayOf(c, c.M, pricedOf(c).asOf);
const closeOf = (c) => c.t(`At the close of ${lastClose(c)}`, `Ao fecho de ${lastClose(c)}`);
const noPrice = (c, coin) => c.state === 'noprices' || (c.state === 'missing' && coin === 'ETH');
/** One coin alone, at the same close, or without one. */
function pricedCoin(c, coin) {
  if (c.state === 'older') return { ...POC.app.modelWith({ only: coin, asOf: pricedOf(c).asOf }), late: true };
  const M = POC.app.coinModel(coin);
  return noPrice(c, coin) ? { ...M, unpriced: true } : M;
}
const noPriceText = (c) => c.t('waiting for its price', 'à espera do preço');
/** Where a chart would stand, one sentence says it for both. A record in its first month has no chart yet. */
const charted = (c, M) => !!M && ['chart', 'coin'].includes(c.screen) && !isYoung(M);
const waits = (c, M) => (charted(c, M) ? c.t('Prices have not arrived yet. The value and the chart come with them.', 'Os preços ainda não chegaram. O valor e o gráfico vêm com eles.') : c.t('Prices have not arrived yet. The value comes with them.', 'Os preços ainda não chegaram. O valor vem com eles.'));
const newerWait = (c) => c.t('Newer prices have not arrived yet.', 'Ainda não chegaram preços mais recentes.');
/** a Bitcoin, o Ether: a coin's name after a Portuguese word that needs its article. */
const oCoin = (coin) => `${coin === 'BTC' ? 'a' : 'o'}\u00a0${POC.name[coin]}`;
const coinWaits = (c, coin, M) => (charted(c, M) ? c.t(`${POC.name[coin]}’s price has not arrived yet. The value and the chart come with it.`, `O preço d${oCoin(coin)} ainda não chegou. O valor e o gráfico vêm com ele.`) : c.t(`${POC.name[coin]}’s price has not arrived yet. The value comes with it.`, `O preço d${oCoin(coin)} ainda não chegou. O valor vem com ele.`));
const leftOut = (c, coin) => c.t(`${POC.name[coin]} is not in these figures: its price has not arrived yet.`, `${Cap(oCoin(coin))} não entra nestas contas: o preço ${coin === 'BTC' ? 'dela' : 'dele'} ainda não chegou.`);
/** Units whose cost nobody knows are in the value and not in what was invested, and the two never stand side by side without saying so. */
const unknownText = (c, M, coin = '') => { const u = (coin ? [coin] : COINS).filter((k) => M.unknownUnits[k]).map((k) => c.amt(c.f.about(M.unknownUnits[k], k))).join(c.t(' and ', ' e ')); return c.t(`not counting ${u} of unknown cost`, `sem contar ${u} de custo desconhecido`); };
/** Everything was sold: the words of the sale that sold the last of it (js/forms.js). */
const allSoldHTML = (c) => { const n = c.M.purchases.length, k = c.M.sales.length, since = c.f.month(c.M.purchases[0].date) + c.t(' ', ' de ') + c.M.purchases[0].date.slice(0, 4), sales = c.t(k === 1 ? '1 sale' : `${c.f.count(k)} sales`, k === 1 ? '1 venda' : `${c.f.count(k)} vendas`), to = (t) => `<a href="${c.href('transactions')}">${t}</a>`; return `<div class="nothing is-sold"><p>${c.t('Nothing is left to hold.', 'Já não tens cripto.')}</p><p class="nothing-say">${c.t(`${c.w.purchases(n)} and ${sales} since ${since}, all in ${to(c.w.nav.transactions)}.`, `${c.w.purchases(n)} e ${sales} desde ${since}, tudo em ${to(c.w.nav.transactions)}.`)}</p></div>`; };
const unsaidHTML = (t) => `<span class="is-unsaid">${t}</span>`;
/** What an amount says when nobody knows it: never an empty place, which would read as zero. */
const costText = (c) => c.t('cost not known', 'custo desconhecido');
/** From 100 000,00 € on, an amount has no room beside an age on a phone, and takes a line of its own (css/record-states.css). */
const isLong = (c, cents) => !c.hidden && c.f.money(cents).length > 11;
/** A row as js/parts.js draws it, with the day of this country's rule and with a cost that may be unknown. */
function heldRowHTML(c, p, per) {
  let row = rowHTML({ ...c, rule: isDated(c) }, { ...p, past365: ruleOver(c, p), day365: ruleDay(c, p) }, per);
  if (byYear(c)) row = row.replace(c.t('365 days:', '365 dias:'), c.t('More than a year:', 'Mais de um ano:'));
  return p.unknown ? row.replace(/(<span class="row-paid) t">.*?<\/span>(?=<span class="row-units)/, `$1 is-unsaid">${costText(c)}</span>`) : isLong(c, p.cost) ? row.replace('class="row-paid t"', 'class="row-paid is-long t"') : row;
}

/* ---------- the purchases of a record or of one coin, by year ---------- */
function listHTML(c, M) {
  if (!M.held.length) return '';
  const room = isTable() ? 232 : isSmall() ? 60 : 84, per = scaleOf(M, room), flip = own.order === 'new', young = isDated(c) && M.held.some((p) => !ruleOver(c, p)), key = c.person + '/' + c.screen;
  const years = M.years.map((y) => ({ y, list: M.held.filter((p) => p.year === y.year) })).filter((g) => g.list.length);
  const fold = M.held.length > 60, open = new Set([...(own.open.get(key) ?? [flip ? years.at(-1).y.year : years[0].y.year]), ...M.held.filter((p) => p.isNew).map((p) => p.year)]);
  const groups = (flip ? [...years].reverse() : years).map(({ y, list }) => {
    const rows = `<ul class="rows">${(flip ? [...list].reverse() : list).map((p) => heldRowHTML(c, p, per)).join('')}</ul>`, blank = list.filter((p) => p.unknown).length, sum = c.amt(c.f.money(list.reduce((n, p) => n + p.cost, 0)));
    const cost = !blank ? sum : blank === list.length ? costText(c) : c.t(`${sum}, ${c.f.count(blank)} of unknown cost`, `${sum}, ${c.f.count(blank)} de custo desconhecido`);
    if (!fold) return `<section class="year"><h3><span>${y.year}</span><span class="quiet t">${c.w.purchases(list.length)}, ${cost}</span></h3>${rows}</section>`;
    return `<details class="year" data-year="${y.year}"${open.has(y.year) ? ' open' : ''}><summary><span class="row-band">${bandHTML(list[0].age, per)}</span><span class="y-n">${y.year}</span><span class="y-c">${c.w.purchases(list.length)}</span><span class="y-m t">${cost}</span>${icon('down', 20)}</summary>${rows}</details>`;
  }).join('');
  return `<section class="h-list" aria-labelledby="h-list"><div class="list-head"><h2 id="h-list">${c.w.purchases(M.held.length)}</h2>${M.held.length > 1 ? `<button type="button" class="link is-small" data-order>${flip ? c.t('Newest first', 'Mais recentes primeiro') : c.t('Oldest first', 'Mais antigas primeiro')}${icon('turn', 16, 2)}</button>` : ''}</div>
      <div class="cols" aria-hidden="true"><span class="c-age">${c.t('Held for', 'Há quanto tempo')}</span><span class="c-date">${c.w.dateBought}</span>${young ? `<span class="c-365">${byYear(c) ? c.t('More than a year', 'Mais de um ano') : c.t('365 days on', '365 dias a')}</span>` : ''}<span class="c-units">${c.w.units}</span><span class="c-paid">${c.w.invested}</span></div>${groups}</section>`;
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
  if (!coin) return c.M.purchases.length ? allSoldHTML(c) : emptyHTML(c);
  const M = pricedCoin(c, coin), k = M.coins[0], old = M.held.filter((p) => ruleOver(c, p)).reduce((n, p) => n + p.heldUnits, 0), young = isYoung(M);
  const cm = { ...c, M };
  return `<div class="coin-page"><div class="say" data-readout></div><div class="strip-part"><div class="strip-host is-shared"></div><div class="line"></div></div>
    <div class="coin-body">${young || M.unpriced ? '' : `<section class="over" aria-labelledby="h-over"><div class="over-head"><h2 id="h-over">${c.t('Value over time', 'Valor ao longo do tempo')}</h2>${sinceHTML(cm, M)}</div><div class="chart-host" data-chart="value"></div>${rangesHTML(c, M, rangeOn(M))}</section>`}
      <section class="coin-facts" aria-labelledby="h-cf"><h2 id="h-cf">${c.t('In figures', 'Em números')}</h2>${facts([
        [c.w.units, c.amt(c.f.units(k.units, coin))],
        !!k.cost && [c.w.average, c.amt(c.f.money(Math.round(k.average * 100)))],
        !noPrice(c, coin) && [c.t(`One ${coin} at the last close`, `Um ${coin} no último fecho`), c.amt(c.f.money(Math.round(k.price * 100)))],
        ...(k.places.some((x) => !unsaid(x.place)) ? k.places : []).map((x) => [Cap(atPlace(c, x.place)), c.amt(c.f.units(x.units, coin))]),
        isDated(c) && [longHeld(c), c.amt(c.f.units(old, coin))],
      ])}${lawHTML(c)}</section></div>
    <div class="holdings is-one">${listHTML(c, M)}</div>${young && !M.unpriced ? creditHTML(c, M) : ''}</div>`;
}
function mountCoin(c, root) {
  const coin = coinOf(c), M = coin && pricedCoin(c, coin);
  return M ? mountPicture(c, M, root, { ...keepRange(M), chartHeight: () => (isWide() ? 252 : 200) }) : [];
}

/* ---------- a sale or a transfer ---------- */
/** What one coin cost, or brought in, that day. */
const priceOfOne = (c, coin) => c.t(`Price of ${nw(`1 ${coin}`)}`, `Preço de ${nw(`1 ${coin}`)}`);
function transferSays(c, s) {
  const spent = c.M.purchases.filter((p) => p.usedUp && feeOf(c, p)?.id === s.id), one = spent.length === 1;
  if (!spent.length) return c.t('A transfer is not a sale. Every purchase keeps its date and its shade.', 'Uma transferência não é uma venda. Cada compra fica com a sua data e o seu tom.');
  return c.t(`A transfer is not a sale. Every purchase keeps its date and its shade, but ${one ? 'the one' : 'those'} of ${dayLinks(c, spent)}: the network fee used ${one ? 'it' : 'them'} up.`, `Uma transferência não é uma venda. Cada compra fica com a sua data e o seu tom, menos ${one ? 'a' : 'as'} de ${dayLinks(c, spent)}: a taxa de rede gastou-${one ? 'a' : 'as'}.`);
}
const entryOf = (c) => c.M.sales.find((s) => s.id === c.arg) ?? c.M.moves.find((m) => m.id === c.arg) ?? c.M.sales[0] ?? c.M.moves[0];
function entryHTML(c) {
  const s = entryOf(c);
  if (!s) return emptyHTML(c);
  const sale = s.type !== 'move' && !!s.parts?.length && typeof s.parts !== 'number', units = c.amt(c.f.units(s.units, s.coin)), day = c.f.date(s.date);
  const cost = sale ? s.parts.reduce((n, x) => n + Math.round((x.p.paid * x.units) / x.p.units), 0) : 0, blank = sale && s.parts.some((x) => x.p.unknown);
  const b = (x) => `<b class="nw">${x}</b>`;
  return `<article class="entry"><p class="entry-say">${held(c, (c, units = c.amt(c.f.units(s.units, s.coin))) => sale ? c.t(`You sold ${b(units)} on ${day}, ${atPlace(c, s.place)}, and got ${b(c.amt(c.f.money(s.cents)))}.`, `Vendeste ${b(units)} a ${day}, ${atPlace(c, s.place)}, e recebeste ${b(c.amt(c.f.money(s.cents)))}.`) : c.t(`You moved ${b(units)} on ${day}, ${fromPlace(c, s.place)} ${toPlace(c, s.to)}.`, `Passaste ${b(units)} a ${day}, ${fromPlace(c, s.place)} ${toPlace(c, s.to)}.`))}</p>
    <div class="entry-body"><div>${facts(sale ? [
      [c.t('Paid for these units', 'Pago por estas unidades'), blank ? unsaidHTML(c.t('not known', 'não se sabe')) : c.amt(c.f.money(cost))],
      [c.t('Received', 'Recebido'), c.amt(c.f.money(s.cents))],
      !!s.fees && [c.t('Fees', 'Comissões'), c.amt(c.f.money(s.fees))],
      !blank && s.cents !== cost && [c.t('Between the two', 'Entre os dois'), c.hidden ? c.amt('') : s.cents > cost ? c.t(`${c.amt(c.f.money(s.cents - cost))} more`, `${c.amt(c.f.money(s.cents - cost))} a mais`) : c.t(`${c.amt(c.f.money(cost - s.cents))} less`, `${c.amt(c.f.money(cost - s.cents))} a menos`)],
      [priceOfOne(c, s.coin), c.amt(c.f.money(Math.round(s.cents / (s.units / 1e8))))],
      isDated(c) && [longHeld(c), c.amt(c.f.units(s.parts.filter((x) => ruleOver(c, x.p, s.date)).reduce((n, x) => n + x.units, 0), s.coin))],
      noteRow(c, s),
    ] : [[c.t('From', 'De'), c.w.place(s.place)], [c.t('To', 'Para'), c.w.place(s.to)], !!s.fee && [c.t('Network fee', 'Taxa de rede'), c.amt(c.f.units(s.fee, s.coin))], [c.w.kinds.purchase + (c.lang === 'pt' ? 's' : 's'), c.f.count(new Set((s.from ?? []).map((x) => x.p.id)).size)], noteRow(c, s)])}
      ${sale ? (hasRule(c) ? lawHTML(c) : '') : `<p class="quiet">${transferSays(c, s)}</p>`}</div>
    ${sale ? partsHTML(c, s) : ''}</div></article>`;
}

/* ---------- Transactions ---------- */
const plainText = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** What a row can be found by: its words, its day in words and in digits, its place, its amount. */
/** From where to where; the hardware wallet is a thing and not a name, so it is small inside a sentence. */
const movedSays = (c, r) => { const to = r.to === 'Hardware wallet' ? c.w.place(r.to).toLowerCase() : c.w.place(r.to); return r.place ? c.t(`${c.w.place(r.place)} to ${to}`, `${c.w.place(r.place)} para ${to}`) : c.t(`To ${to}`, `Para ${to}`); };
const kindOf = (c, r) => (r.type === 'buy' && !r.unknown && r.cents === 0 ? c.t('Received', 'Receção') : { buy: c.w.bought, sell: c.w.sold, move: c.w.moved }[r.type]);
const wordsOfRow = (c, r) => plainText([kindOf(c, r), POC.name[r.coin], r.coin, c.f.date(r.date), r.date, r.place && c.w.place(r.place), r.to && c.w.place(r.to), r.unknown ? costText(c) : c.hidden || r.type === 'move' ? '' : c.f.money(r.cents)].filter(Boolean).join(' '));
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
    return `<li><a class="tx${r.type === 'move' ? ' is-move' : r.cents && isLong(c, r.cents) ? ' is-long' : ''}" href="${p ? c.href('purchase', p.id) : c.href('entry', r.id)}"${p ? ` data-open="${p.id}"` : ''}><span class="tx-date">${date}</span><span class="tx-what"><b>${kindOf(c, r)}</b>${c.lang === 'pt' && r.type === 'move' ? '' : ` ${c.t('', 'de ')}${POC.name[r.coin]}`}</span><span class="tx-m t${r.unknown ? ' is-unsaid' : ''}">${r.unknown ? costText(c) : r.type === 'move' ? '' : c.amt(c.f.money(r.cents))}</span><span class="tx-u t">${units}</span><span class="tx-w">${r.type === 'move' ? movedSays(c, r) : r.place ? c.w.place(r.place) : ''}</span>${kept}${opens}</a></li>`;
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
    ${loose ? `<section class="loose"><p>${c.t(`On ${c.f.date(loose.date)}, ${c.amt(c.f.about(loose.units, loose.coin))} left Kraken. Where did it go?`, `A ${c.f.date(loose.date)} saíram ${c.amt(c.f.about(loose.units, loose.coin))} da Kraken. Para onde foram?`)}</p><div class="pair"><button type="button" class="btn is-plain is-small" data-loose="mine">${c.t('To a wallet of mine', 'Para uma carteira minha')}</button><a class="btn is-plain is-small" href="${c.href('sale')}" data-sold>${c.t('I sold it or paid with it', 'Vendi ou usei para pagar')}</a></div><p class="quiet">${c.t('Until you answer, the coins count as still at Kraken.', 'Enquanto não responderes, as moedas contam como se ainda estivessem na Kraken.')}</p></section>` : ''}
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
/** The planner's plan was a split over several coins and this one is one coin, so it stays behind, and the empty plan opens with that. */
function earlierPlan(c) {
  const sum = c.amt(c.f.money(15000)), [btc, eth, sol] = ['60 %', '30 %', '10 %'].map(nw);
  return [c.t('Your earlier plan, of 3 coins, was not carried over.', 'O teu plano anterior, de 3 moedas, não passou para cá.'),
    c.t(`It was ${sum} a month: ${btc} Bitcoin, ${eth} Ether and ${sol} Solana. A plan here is one coin and one amount, so choose one if you like. Every backup you make includes the earlier one.`, `Eram ${sum} por mês: ${btc} Bitcoin, ${eth} Ether e ${sol} Solana. Aqui um plano é uma moeda e um montante: escolhe um, se quiseres. O anterior vai em todas as cópias de segurança que fizeres.`)];
}
function planHTML(c) {
  if (c.state === 'draft' && c.M.held.length) c = onItsDay(c, '2027-12-20');
  const M = c.state === 'oldplan' ? { ...c.M, plan: null } : c.M, say = c.t('A plan is a reminder you set for yourself. Nothing is ever bought for you.', 'Um plano é um lembrete que tu defines. Nada se compra sozinho.');
  const young = M.held.filter((p) => !ruleOver(c, p)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const dates = `<a class="link is-small" href="${c.href('calendar')}">${c.t('Add to calendar', 'Adicionar ao calendário')}</a>`;
  const over = M.held.length - young.length;
  const later = hasRule(c) && M.held.length ? `<section class="ahead-of" aria-labelledby="h-365"><h2 id="h-365">${byYear(c) ? c.t('More than a year', 'Mais de um ano') : c.t('365 days', '365 dias')}</h2>${isDated(c) ? facts([[byYear(c) ? c.t('Purchases held for more than a year', 'Compras com mais de um ano') : c.t('Purchases held 365 days or more', 'Compras com 365 dias ou mais'), c.t(`${c.f.count(over)} of ${c.f.count(M.held.length)}`, `${c.f.count(over)} de ${c.f.count(M.held.length)}`)], young.length && [byYear(c) ? c.t('The next one', 'A próxima') : c.t('Next to turn 365 days old', 'A próxima a fazê-los'), c.f.date(ruleDay(c, young[0]))]]) : ''}${lawHTML(c, null, young[0])}</section>` : '';
  const [big, under] = c.state === 'oldplan' ? earlierPlan(c) : [c.t('No buy day. Not everyone needs one.', 'Sem dia de compra. Nem toda a gente precisa de um.'), say];
  const top = !M.plan ? `<p class="plan-big">${big}</p><p>${under}</p><a class="btn is-plain" href="${c.href('planedit')}">${c.t('Set a buy day', 'Escolher um dia de compra')}</a>` : (() => {
    const by = M.purchases.filter((p) => p.plan), paid = by.reduce((n, p) => n + p.paid, 0), next = nextBuyDay(M);
    return `<p class="plan-big">${held(c, (c) => c.t(`${planAmount(c, M)} of ${POC.name[M.plan.coin]}, on the ${c.f.nth(M.plan.day)} of every month.`, `${planAmount(c, M)} de ${POC.name[M.plan.coin]}, no dia ${M.plan.day} de cada mês.`))}</p>${dueHTML(c, M)}
    ${facts([[c.t('Next buy day', 'Próximo dia de compra'), c.f.date(next)], M.plan.place && [c.t('Where', 'Onde'), c.w.place(M.plan.place)], by.length && [c.t('So far', 'Até hoje'), `${c.w.purchases(by.length)}, ${c.amt(c.f.money(paid))}`], by.length && [c.t('Since', 'Desde'), c.f.date(by[0].date)]])}
    <p class="quiet">${say}</p><a class="btn is-plain" href="${c.href('planedit')}">${c.t('Change the plan', 'Mudar o plano')}</a>${dates}`; })();
  return `<div class="plan-page"><div class="plan">${top}</div>${later ? `<div class="plan-ahead">${later}${!M.plan && isDated(c) && young.length ? dates : ''}</div>` : ''}</div>`;
}

/* ---------- Settings ---------- */
/** Of the eight countries only the United States has another currency than the record's. */
const asksMoney = (c) => (c.state === 'currency' || own.toDollars) && nowRows(c).some((r) => r.cents);
/** Where the record stays while the question is open. */
const stillIn = (c) => (c.country === 'us' ? c.w.inCountry.pt : c.w.inCountry[c.country] ?? c.w.inCountry.pt);
/** The country changes only with an answer: the amounts keep their figures whichever it is, and nobody has to undo a guess. */
function moneyHTML(c) {
  const euros = c.f.money(10000), dollars = euros.replace('€', () => c.t('$', 'US$'));
  const answer = (attr, name, say) => `<div><button type="button" class="btn is-plain is-small" ${attr}>${name}</button><p class="quiet">${say}</p></div>`;
  return `<div class="ask-one paid-in" role="group" aria-labelledby="q-paid"><p id="q-paid" tabindex="-1">${c.t('The amounts in your record are in euros, and a record does not mix euros and dollars. Were they really paid in euros?', 'Os montantes do teu registo estão em euros, e um registo não mistura euros com dólares. Foram mesmo pagos em euros?')}</p>
    ${answer('data-paid="EUR"', c.t('Yes, keep euros', 'Sim, ficam em euros'), c.t('The record stays in euros. Type a purchase in dollars with what it cost you in euros.', 'O registo continua em euros. Escreve uma compra em dólares com o que te custou em euros.'))}
    ${answer('data-act="notdrawn"', c.t('No, they were dollars', 'Não, eram dólares'), c.t(`${euros} becomes ${dollars}. Nothing is converted.`, `${euros} passa a ${dollars}. Nada é convertido.`))}
    <div class="paid-stay"><p class="quiet">${c.t(`Until you answer, you are still ${stillIn(c)}.`, `Enquanto não responderes, continuas ${stillIn(c)}.`)}</p><button type="button" class="link is-small" data-paid="stay">${c.t(`Stay ${stillIn(c)}`, `Ficar ${stillIn(c)}`)}</button></div></div>`;
}
/** What was invested in the purchases still held, with each exchange selling its own oldest first or with all of them as one. */
const investedBy = (c, asOne) => POC.run(asOne ? nowRows(c).map((r) => ({ ...r, place: 'one', ...(r.to && { to: 'one' }) })) : nowRows(c), c.M.today).purchases.flatMap((p) => p.parts).filter((x) => !x.sold).reduce((n, x) => n + x.cost, 0);
const movedHTML = (c) => { const now = c.amt(c.f.money(investedBy(c))), was = c.amt(c.f.money(investedBy(c, true))); return `<p class="moved" role="status">${c.t(`Your purchases and sales are the same. What changes is which purchases count as sold: in Portugal, a sale takes the oldest ones at the same exchange first. So Invested goes from ${was} to ${now}.`, `As tuas compras e vendas são as mesmas. O que muda são as compras que contam como vendidas: em Portugal, saem primeiro as mais antigas da mesma corretora. Por isso, o Investido passa de ${was} para ${now}.`)}</p>`; };
/** The list of the first visit (js/states.js), under the name that the other settings have too. */
const countryHTML = (c) => `<div class="set country-set">${countriesHTML(c, { tag: 'p', on: c.country }).replace(/(id="q-country">)[^<]+/, (_, a) => a + c.w.country)}${asksMoney(c) ? moneyHTML(c) : c.state === 'moved' ? movedHTML(c) : ''}</div>`;
/** What the browser has answered: 'yes', 'no', or '' while nobody has asked it. The app on a phone's Home Screen, and Safari, are another matter. */
const promiseOf = (c) => ({ asked: '', agreed: 'yes', declined: 'no' }[c.state] ?? keepOf(c).promise);
/** A record that the browser may delete: said right under the last backup, before anything else, until the browser has agreed. */
function atRiskHTML(c) {
  if (c.M.empty || c.device !== 'other' || promiseOf(c) === 'yes') return '';
  return `<div class="at-risk" data-keep><p>${promiseSays(c)}</p>${promiseOf(c) ? '' : `<button type="button" class="btn is-plain is-small" data-ask-keep>${c.t('Ask', 'Pedir')}</button>`}</div>`;
}
function settingsHTML(c) {
  const set = (label, verb, list, on) => `<fieldset class="set"><legend>${label}</legend><div class="choice">${list.map(([v, n]) => `<button type="button" data-act="${verb}:${v}" aria-pressed="${on === v}">${n}</button>`).join('')}</div></fieldset>`;
  const toggle = (label, say, attr, on) => `<div class="set is-switch"><div><p>${label}</p>${say ? `<p class="quiet">${say}</p>` : ''}</div><button type="button" role="switch" aria-checked="${on}" aria-label="${label}" ${attr}><i></i></button></div>`;
  const way = (to, name, say) => `<li><a class="way" href="${c.href(to)}"><span><b>${name}</b><span class="quiet">${say}</span></span>${icon('next', 20, 2)}</a></li>`;
  const [a, b] = backupSays(c), risk = atRiskHTML(c);
  return `<div class="settings"><section><h2>${c.t('Your record', 'O teu registo')}</h2>
      <p class="state">${icon(keepOf(c).backup && !sinceBackup(c) ? 'check' : 'about', 20, 2.2)}<span><b>${a}</b>${b ? `<span class="quiet">${b}</span>` : ''}</span></p>${risk}
      <ul class="ways-list">${way('backup', c.w.backUp, c.t('One file with everything in it. Yours to keep.', 'Um ficheiro com tudo lá dentro. Fica contigo.'))}${way('restore', c.w.restore, c.t('Reads such a file back in.', 'Volta a ler esse ficheiro.'))}${way('move', c.t('Move to another device', 'Mudar de dispositivo'), c.t('In three steps.', 'Em três passos.'))}${way('import', c.w.import, 'Kraken, Trade Republic')}${way('export', c.w.export, c.t('A table, for a spreadsheet.', 'Uma tabela, para uma folha de cálculo.'))}</ul>
      <p class="quiet kept-say">${c.w.kept} ${c.M.empty || risk ? '' : promiseSays(c)}</p>
      ${c.M.empty ? '' : `<div class="delete"><button type="button" class="link is-small" data-wipe="ask">${c.t('Delete everything on this device', 'Apagar tudo neste dispositivo')}</button></div>`}</section>
    <section><h2>${c.t('How it looks', 'Aspeto')}</h2>
      ${set(c.w.theme, 'theme', [['auto', c.w.themes.auto], ['light', c.w.themes.light], ['dark', c.w.themes.dark]], c.theme)}${set(c.w.language, 'lang', [['en', 'English'], ['pt', 'Português']], c.lang)}${countryHTML(c)}
      ${toggle(c.w.hide, c.t('Figures turn into bars, for when somebody looks over your shoulder.', 'Os números passam a barras, para quando alguém espreita.'), 'data-act="hide"', c.hidden)}
      ${toggle(c.t('The strip on Home', 'A faixa no Início'), c.t('Your purchases as stripes, above the chart.', 'As tuas compras em riscas, por cima do gráfico.'), 'data-own="strip"', own.strip)}
      <div class="only-wide">${toggle(c.t('Keyboard shortcuts', 'Atalhos de teclado'), `<a href="${c.href('keys')}">${c.t('See them', 'Ver quais')}</a>`, 'data-own="keys"', own.keys)}</div>
      <a class="link is-small" href="${c.href('marks')}">${c.t('What the colours say', 'O que dizem as cores')}</a>
      <p class="more-ways"><a class="link is-small" href="${c.href('help')}">${c.w.help}</a><a class="link is-small" href="${c.href('about')}">${c.w.about}</a><a class="link is-small" href="${c.href('pricing')}">${c.t('Pricing', 'Preço')}</a><a class="link is-small" href="${c.href('landing')}">${c.t('The website', 'O site')}</a></p></section></div>`;
}
function mountSettings(c, root) {
  /* the drawn records sell across two exchanges only in "long": the others have no figure that moves */
  if (c.state === 'moved' && investedBy(c) === investedBy(c, true)) setTimeout(() => POC.app.set({ person: 'long' }));
  wireKeepAsk(c, root);
  $('.country-set', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-choose],[data-money],[data-paid]'), to = b?.dataset.choose;
    if (!b || to === 'xx') return;
    if (b.dataset.paid === 'stay') { own.toDollars = false; const chosen = `[data-choose="${c.country}"]`; if (!c.state) return repaint(chosen); POC.app.set({ state: '' }); $(chosen)?.focus({ preventScroll: true }); return; }
    if (b.dataset.paid) { own.toDollars = false; POC.app.set({ country: 'us', state: '' }); $('[data-choose="us"]')?.focus({ preventScroll: true }); return; }
    if (to === 'us' && c.country !== 'us' && nowRows(c).some((r) => r.cents)) { e.stopPropagation(); own.toDollars = true; repaint('#q-paid'); return; }
    own.toDollars = false;
    const again = to ? `[data-choose="${to}"]` : `[data-money="${b.dataset.money}"]`;
    if (to === c.country) { e.stopPropagation(); if (c.state) POC.app.set({ state: '' }); return repaint(again); }
    if (c.state) POC.app.set({ state: '' });
    /* the list is drawn again by the click's own listener (js/states.js), after this one */
    setTimeout(() => $(again)?.focus({ preventScroll: true }));
  });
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
      [c.t('Why do the stripes get darker?', 'Porque é que as riscas escurecem?'), [c.t(`A purchase takes a deeper shade for every year you hold it, up to eleven.${soon ? '' : ` ${to('marks', 'See all your shades')}.`}`, `Uma compra escurece um tom a cada ano que passa, até aos onze.${soon ? '' : ` ${to('marks', 'Vê todos os teus tons')}.`}`)]],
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
  const soon = c.app === 'soon', maker = `<section><h2>${c.t('Who makes it', 'Quem o faz')}</h2><p>${c.t('I’m <span class="blank-name">[name]</span>, and I make Proof of Calm by myself.', 'Sou <span class="blank-name">[nome]</span>. O Proof of Calm é feito só por mim.')}</p><p><span class="blank-name">[email]</span></p></section>`;
  const ways = (list) => list.map(([to, ...x]) => `<a class="link" href="${c.href(to)}">${c.t(...x)}</a>`).join(''), legal = [['terms', 'Terms', 'Termos'], ['risk', 'Risk', 'Risco']];
  const what = c.t('A private record of the crypto you bought: what you paid, what it is worth, and how long you have held it.', 'Um registo privado da cripto que compraste: quanto pagaste, quanto vale e há quanto tempo a tens.');
  const grid = `<div class="about-grid">${soon ? '' : `<section><h2>${c.t('What it is', 'O que é')}</h2><p>${what}</p></section>`}
    <section><h2>${c.t('What it is not', 'O que não é')}</h2><p>${c.t('An exchange, a wallet or an adviser. It holds no coins, places no orders, and never tells you whether to buy or sell.', 'Uma corretora, uma carteira ou um consultor. Não guarda moedas, não compra nem vende por ti, e nunca te diz se o deves fazer.')}</p></section>
    <section><h2>${c.t('The risk', 'O risco')}</h2><p>${c.t('Crypto can lose almost all its value, and stay there. Nobody pays you back if it does, and a tidy record does not change that.', 'A cripto pode perder quase todo o valor, e não voltar a subir. Se isso acontecer, ninguém devolve o dinheiro, e ter o registo em ordem não muda nada.')}</p></section>
    ${c.rule ? `<section><h2>${c.t('Tax', 'Impostos')}</h2><p>${soon ? c.t('The record will count the days and show the rule. It will not fill in a tax return. An accountant can, and the export will be made for one.', 'O registo vai contar os dias e mostrar a regra. Não vai preencher a declaração. Um contabilista pode fazê-lo, e a exportação vai ser feita a pensar nele.') : c.t('The record counts the days and shows the rule. It does not fill in a tax return. An accountant can, and the export is made for one.', 'O registo conta os dias e mostra a regra. Não preenche a declaração. Um contabilista pode fazê-lo, e a exportação foi feita a pensar nele.')}</p></section>` : ''}
    ${soon ? '' : maker}
    <section><h2>${c.t('What leaves this device', 'O que sai deste dispositivo')}</h2><p>${soon ? c.t('Your record will stay in your browser. It will not be sent to us.', 'O teu registo vai ficar no teu navegador. Não nos vai ser enviado.') : c.t('Your record stays in this browser and is never sent to us.', 'O teu registo fica neste navegador e nunca nos é enviado.')} ${leavesHTML(c, true)}</p></section>
    <section><h2>${c.t('Whose prices', 'De quem são os preços')}</h2><p>${c.t('One price a day for each coin: the close, from Kraken’s and Bitstamp’s public data. Prices in dollars become euros at the European Central Bank’s rate.', 'Um preço por dia para cada moeda: o de fecho, dos dados públicos da Kraken e da Bitstamp. Os preços em dólares passam a euros à taxa do Banco Central Europeu.')}</p></section></div>`;
  if (soon) return sitePageHTML(c, { cls: 'is-about', title: c.t('About Proof of Calm', 'Sobre o Proof of Calm'), lead: `${what} ${opensHTML(c)}`, body: grid, aside: `${maker}<p class="about-ways">${ways(legal)}</p>`, asideFirst: true, motto: true });
  return `<div class="about"><p class="motto" lang="en">Proof of work. <span class="nw">Proof of stake.</span> <span class="nw">Proof of calm.</span></p>
    ${grid}
    <p class="about-ways">${ways([['help', c.w.help, c.w.help], ['landing', 'The website', 'O site'], ['contact', 'Contact', 'Contacto'], ['privacy', 'Privacy', 'Privacidade'], ...legal])}</p></div>`;
}
/** Everything that leaves the device, in the same words on the public page and in the app, but for what countedHTML and the sentence on the question say. */
/* The sentence about the question stands here from the day the question stands on a page (docs/LEGAL.md §4), and on About alone since 1 January 2027. Before the app opens nothing asks for a price and no device is counted.
   It stands inside a <p>. Before the app opens it is three of them: what we do not get, what we count, and the way to the whole list. */
/* The landing page says "some pages" for good: it leaves out the sentence on the question, and "the main pages" would not hold the two behind its answers (docs/LEGAL.md §4). */
const countedHTML = (c, about) => (about ? c.t('we count how often the main pages of the site are opened', 'contamos quantas vezes as páginas principais do site são abertas') : c.t('we count how often some pages of the site are opened', 'contamos quantas vezes são abertas algumas páginas do site'));
const leavesHTML = (c, about = false) => (c.app === 'soon' ? c.t(`Nothing you type on this site is sent to us. As with any website, the company that hosts it sees your IP address.</p><p>And ${countedHTML(c, about)}, without cookies and without knowing who you are.`, `Nada do que escreves neste site nos é enviado. Como em qualquer site, a empresa que o aloja vê o teu endereço IP.</p><p>E ${countedHTML(c, about)}, sem cookies e sem saber quem és.`) : c.t(`The app asks our server for the price of your coins, and never says how much you have. As with any website, the company that hosts it sees your IP address. And ${countedHTML(c, about)}, and on how many devices the app is opened each day, without cookies and without knowing who you are.`, `A aplicação pergunta ao nosso servidor o preço das tuas moedas, e nunca lhe diz quanto tens. Como em qualquer site, a empresa que o aloja vê o teu endereço IP. E ${countedHTML(c, about)}, e em quantos dispositivos a aplicação é aberta por dia, sem cookies e sem saber quem és.`)) + (about ? c.t(' The answers to one question about shares and ETFs, at the end of two pages in Portuguese, are counted in the same way.', ' As respostas a uma pergunta sobre ações e ETFs, no fim de duas páginas em português, são contadas da mesma maneira.') : '') + `${c.app === 'soon' ? '</p><p>' : ' '}<a class="link" href="${c.href('privacy')}">${c.t('The privacy notice has the full list.', 'O aviso de privacidade tem a lista completa.')}</a>`;
