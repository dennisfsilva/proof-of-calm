/* Keeping the record: import with its review, export, back up, restore, another device, install first, and what the browser has promised.
   Every screen says its state in words. Nothing here is a warning; a record that lives on one device is simply told where its copies are. */
const kept0 = new Map(); // person -> { backup: {date, n} | null, promise: '' | 'yes' | 'no' }
function keepOf(c) {
  const key = c.person + c.day;
  if (!kept0.has(key)) {
    const date = POC.addDays(c.M.today, -19), n = POC.app.rows().filter((r) => r.date <= date).length;
    kept0.set(key, { backup: ['none', 'new'].includes(c.person) || !n ? null : { date, n }, promise: ['none', 'new'].includes(c.person) ? '' : 'yes' });
  }
  return kept0.get(key);
}
const entries = (c, n) => c.t(`${c.w.number(n)} ${n === 1 ? 'entry' : 'entries'}`, `${{ 1: 'um', 2: 'dois' }[n] ?? c.w.number(n)} ${n === 1 ? 'movimento' : 'movimentos'}`);
const sinceBackup = (c) => { const b = keepOf(c).backup; return b ? Math.max(0, POC.app.rows().filter((r) => r.date <= c.M.today).length - b.n) : 0; };
/** The state of the backup, in one or two short sentences. Plain: without the line for care, beside a deletion. */
function backupSays(c, plain) {
  const b = keepOf(c).backup, n = sinceBackup(c);
  if (c.M.empty) return [c.t('Nothing to back up yet.', 'Ainda não há nada para copiar.'), ''];
  if (!b) return [c.t('No backup yet.', 'Ainda sem cópia de segurança.'), c.t('This device has the only copy.', 'Este dispositivo tem o único exemplar.')];
  if (b.date === c.M.today) return n ? [c.t('Backed up today.', 'Cópia feita hoje.'), c.t(`${Cap(entries(c, n))} since.`, `Desde então, ${entries(c, n)}.`)] : [c.t('Backed up today.', 'Cópia feita hoje.'), plain ? '' : c.t('A minute well spent.', 'Um minuto bem empregue.')];
  return [c.t(`Last backup ${c.f.date(b.date)}.`, `Última cópia a ${c.f.date(b.date)}.`), n ? c.t(`${Cap(entries(c, n))} since.`, `Desde então, ${entries(c, n)}.`) : c.t('Nothing has changed since.', 'Desde então nada mudou.')];
}
const backHTML = (c) => { if (c.sample) return ''; const [a, b] = backupSays(c); return `<section class="kept" aria-labelledby="h-kept"><h2 id="h-kept">${c.t('Backup', 'Cópia de segurança')}</h2><p>${a} <span class="quiet">${b}</span></p><a class="link is-small" href="${c.href('backup')}">${c.w.backUp}</a></section>`; };
const stateHTML = (a, b, good = true) => `<p class="state is-big">${icon(good ? 'check' : 'about', 24, 2.2)}<span><b>${a}</b>${b ? `<span class="quiet">${b}</span>` : ''}</span></p>`;
const fileName = (c, day = c.M.today) => `<span class="file">proof-of-calm-backup-${day}.json</span>`;
const recordCounts = (c, rows) => { const n = (t) => rows.filter((r) => r.type === t).length, s = n('sell'), m = n('move'); return [(n('buy') || !s && !m) && c.w.purchases(n('buy')), s && c.t(`${s} ${s === 1 ? 'sale' : 'sales'}`, `${s} ${s === 1 ? 'venda' : 'vendas'}`), m && c.t(`${m} ${m === 1 ? 'transfer' : 'transfers'}`, `${m} ${m === 1 ? 'transferência' : 'transferências'}`)].filter(Boolean).join(', '); };
/** The same for a list beside a label: a line breaks between two counts, never between a count and its word. */
const countsWhole = (c, rows) => recordCounts(c, rows).split(', ').map(nw).join(', ');
const nowRows = (c) => POC.app.rows().filter((r) => r.date <= c.M.today);

/* ---------- back up ---------- */
function backupHTML(c) {
  const k = keepOf(c), [a, b] = backupSays(c), just = c.arg === 'done';
  if (c.M.empty) return `<div class="calm"><p>${c.t('Nothing to back up yet. Your first purchase starts the record.', 'Ainda não há nada para copiar. A tua primeira compra começa o registo.')}</p><a class="btn" href="${c.href('add')}">${c.t('Add a purchase', 'Adicionar uma compra')}</a></div>`;
  return `<div class="calm">${stateHTML(a, just ? c.t('It is in your downloads.', 'Está nos ficheiros descarregados.') : b, !!k.backup && (just || !sinceBackup(c)))}
    ${just ? `<p class="lead-p">${c.t('Now put it somewhere that is not this device: a USB stick, another computer, a folder you trust.', 'Agora guarda-a num sítio que não seja este dispositivo: uma pen, outro computador, uma pasta em que confies.')}</p>` : `<p class="lead-p">${c.t('A backup is one file with everything in your record. If this device is lost or its browser is cleared, the file brings it all back.', 'A cópia de segurança é um só ficheiro com tudo o que está no teu registo. Se este dispositivo se perder ou o navegador for limpo, o ficheiro traz tudo de volta.')}</p>`}
    <div class="in-file"><p>${recordCounts(c, nowRows(c))}</p>${fileName(c)}</div>
    <button type="button" class="btn${just ? ' is-plain' : ''}" data-do="backup">${just ? c.t('Save it again', 'Guardar outra vez') : c.t('Back up now', 'Fazer a cópia agora')}</button>
    <p class="quiet">${c.t('Anyone who has the file can read it. Look after it as you would a bank statement.', 'Quem tiver o ficheiro consegue lê-lo. Cuida dele como de um extrato do banco.')}</p>
    <p class="calm-ways"><a class="link is-small" href="${c.href('restore')}">${c.w.restore}</a><a class="link is-small" href="${c.href('move')}">${c.t('Move to another device', 'Mudar de dispositivo')}</a></p></div>`;
}

/* ---------- restore: what is in the file is shown beside what is here, before anything is replaced ---------- */
/** The sample's backup is that of nineteen days ago; for an empty record it is the three-year one. */
const inFile = (c) => { const from = c.M.empty ? POC.model('steady', 'ordinary') : c.M, day = POC.addDays(from.today, -19); return { day, from, rows: from.rows.filter((r) => r.date <= day && !r.isNew) }; };
Object.assign(own, { joined: 0 }); // how many entries the last "Add what is missing here" added
/** Four purchases that only the file has, for the address where both sides have entries of their own. */
const onlyThere = (c) => ['2025-05-05', '2025-06-05', '2025-07-05', '2025-08-05'].map((date, i) => ({ type: 'buy', id: `b${i}`, date, coin: 'BTC', cents: 4000, units: Math.round((40 / POC.close('BTC', date)) * 1e8), place: 'Trade Republic', isNew: true })).filter((r) => !nowRows(c).some((x) => x.id === r.id));
/** Both sides have entries: what only one of them has stands under the counts, and each way in says what it would do to it. */
function bothHTML(c, f, here, more) {
  const kept = (rows) => countsWhole(c, rows), file = [...f.rows, ...more], ids = new Set(file.map((r) => r.id)), lost = here.filter((r) => !ids.has(r.id)), one = lost.length === 1, all = [...here, ...more], buys = (rows) => rows.every((r) => r.type === 'buy');
  const newest = lost.length && c.f.date(lost.map((r) => r.date).sort().at(-1)), at = one ? c.t(`of ${newest}`, `de ${newest}`) : c.t(`the newest of ${newest}`, `a mais recente de ${newest}`);
  const come = buys(more) ? [c.t('purchase', 'compra'), all.filter((r) => r.type === 'buy').length] : [c.t('entry', 'movimento'), all.length], many = more.length === 1 ? come[0] : come[0].replace(/y$/, 'ie') + 's', os = buys(more) ? 'a' : 'o';
  const add = c.t(`The ${more.length} ${many} ${more.length === 1 ? 'comes' : 'come'} in, and everything here stays: ${come[1]} in all.`, `${more.length === 1 ? 'Entra' : 'Entram'} ${os}${more.length === 1 ? '' : 's'} ${more.length} ${many}, e tudo o que já cá está fica: ${come[1]} ao todo.`);
  const sale = one && lost[0].type === 'sell', gone = !lost.length ? '' : one ? c.t(`The ${{ buy: 'purchase', sell: 'sale', move: 'transfer' }[lost[0].type]} ${at} would go, because the file does not have it. `, `A ${sale ? 'venda' : lost[0].type === 'move' ? 'transferência' : 'compra'} ${at} sairia, porque o ficheiro não a tem. `) : c.t(`${recordCounts(c, lost)}, ${at}, would go, because the file does not have them. `, `${recordCounts(c, lost)}, ${at}, sairiam, porque o ficheiro não as tem. `);
  return `<div class="calm"><h2>${c.t(`A backup of ${c.f.date(f.day)}`, `Uma cópia de ${c.f.date(f.day)}`)}</h2>
      ${facts([[c.t('In the file', 'No ficheiro'), kept(file)], [c.t('On this device', 'Neste dispositivo'), kept(here)], [c.t('Only in the file', 'Só no ficheiro'), kept(more)], lost.length && [c.t('Only on this device', 'Só neste dispositivo'), `${kept(lost)}, ${at}`]]).replace('class="facts"', 'class="facts is-both"')}
      <div class="either"><div><button type="button" class="btn" data-do="restore-add">${c.t('Add what is missing here', 'Adicionar o que falta aqui')}</button><p class="quiet">${add}</p></div>
        <div><button type="button" class="btn is-plain" data-do="restore">${c.t('Replace everything here', 'Substituir tudo o que está aqui')}</button><p class="quiet">${gone}${c.t('What is here is saved to a file first.', 'O que aqui está é guardado primeiro num ficheiro.')}</p></div></div>
      <a class="link is-small" href="${c.href('home')}">${c.w.cancel}</a></div>`;
}
function restoreHTML(c) {
  const step = c.arg || (c.state === 'both' ? 'review' : '');
  const drop = (say) => `<button type="button" class="drop" data-do="restore-open"><b>${c.t('Choose a backup file', 'Escolher uma cópia de segurança')}</b><span>${say}</span></button>`;
  if (c.arg === 'done') return `<div class="calm">${stateHTML(own.joined ? c.t(`${Cap(entries(c, own.joined))} added.`, `${Cap(entries(c, own.joined))} ${own.joined === 1 ? 'adicionado' : 'adicionados'}.`) : c.t('Your record is back.', 'O teu registo está de volta.'), c.t(`${c.w.purchases(c.M.purchases.length)} ${c.w.since(c.M.since)}.`, `${c.w.purchases(c.M.purchases.length)} ${c.w.since(c.M.since)}.`))}<div class="strip-host"></div><a class="btn" href="#home">${c.t('See it on Home', 'Ver no Início')}</a></div>`;
  if (c.arg === 'unread') return `<div class="calm">${stateHTML(c.t('This file is not a backup.', 'Este ficheiro não é uma cópia de segurança.'), c.t('Nothing here has changed.', 'Aqui nada mudou.'), false)}<p class="lead-p">${c.t(`A backup's name begins with ${fileName(c).replace(/-\d{4}.*?</, '<')} and ends in .json. A file from an exchange is imported instead.`, `O nome de uma cópia de segurança começa por ${fileName(c).replace(/-\d{4}.*?</, '<')} e acaba em .json. O ficheiro de uma corretora importa-se.`)}</p>${drop(c.t('Try another one', 'Tentar com outro'))}<a class="link is-small" href="${c.href('import')}">${c.w.import}</a></div>`;
  if (step === 'review') {
    const f = inFile(c), here = nowRows(c), more = c.state === 'both' && here.length ? onlyThere(c) : [];
    if (more.length) return bothHTML(c, f, here, more);
    return `<div class="calm"><h2>${c.t(`A backup of ${c.f.date(f.day)}`, `Uma cópia de ${c.f.date(f.day)}`)}</h2>
      ${facts([[c.t('In the file', 'No ficheiro'), countsWhole(c, f.rows), 'is-list'], [c.t('On this device', 'Neste dispositivo'), here.length ? countsWhole(c, here) : c.t('nothing yet', 'ainda nada'), 'is-list']])}
      ${here.length ? `<p class="lead-p">${c.t(`Restoring puts the file in place of what is here. What is here is saved to a file first, so you can go back.`, `Restaurar põe o ficheiro no lugar do que aqui está. O que aqui está é guardado primeiro num ficheiro, para poderes voltar atrás.`)}</p>` : ''}
      <div class="calm-row"><button type="button" class="btn" data-do="restore">${here.length ? c.t('Replace with this backup', 'Substituir por esta cópia') : c.t('Restore', 'Restaurar')}</button><a class="btn is-plain" href="${c.href('restore')}">${c.w.cancel}</a></div></div>`;
  }
  return `<div class="calm"><p class="lead-p">${c.t('Reads a backup back in, here or on another device. You see what is in the file before anything changes.', 'Volta a ler uma cópia de segurança, aqui ou noutro dispositivo. Vês o que está no ficheiro antes de alguma coisa mudar.')}</p>${drop('proof-of-calm-backup-….json')}<p class="quiet">${c.t('The file is read on this device. It is not sent anywhere.', 'O ficheiro é lido neste dispositivo. Não é enviado para lado nenhum.')}</p></div>`;
}

/* ---------- another device: three steps, each a thing the person does ---------- */
const moveHTML = (c) => { const k = keepOf(c), today = k.backup?.date === c.M.today && !sinceBackup(c); return `<div class="calm"><p class="lead-p">${c.t('Your record lives on one device at a time. A backup file carries it to the next.', 'O teu registo vive num dispositivo de cada vez. Um ficheiro de cópia leva-o para o seguinte.')}</p>
  <ol class="steps"><li${today ? ' class="is-done"' : ''}><b>${c.t('Here: back up', 'Aqui: faz a cópia')}</b><p>${today ? c.t('Done today.', 'Feita hoje.') : backupSays(c).join(' ')}</p>${today ? '' : `<a class="btn is-plain is-small" href="${c.href('backup')}">${c.w.backUp}</a>`}</li>
    <li><b>${c.t('Bring the file over', 'Leva o ficheiro')}</b><p>${c.t('A cable, a USB stick, AirDrop or a message to yourself all work.', 'Por cabo, numa pen, por AirDrop ou numa mensagem para ti: tudo serve.')}</p></li>
    <li><b>${c.t('There: restore', 'Lá: restaura')}</b><p>${c.t('Open Proof of Calm on the other device and choose Restore a backup. On an iPhone, put it on the Home Screen first.', 'Abre o Proof of Calm no outro dispositivo e escolhe Restaurar uma cópia. Num iPhone, põe-no primeiro no ecrã principal.')}</p></li></ol>
  <p class="quiet">${c.t('After that there are two records, and they do not follow each other. Keep writing in one.', 'A partir daí há dois registos, e um não acompanha o outro. Continua a escrever só num.')}</p></div>`; };

/* ---------- export: a table for a spreadsheet, shown before it is saved ---------- */
Object.assign(own, { taxYear: '', taxOpen: false });
/** The purchases each sale took where a country counts all places as one: oldest first, or newest first in Italy. A transfer moves nothing here;
    its fee takes the oldest units, and what they cost stays with the rest, as in kit/core.js. */
function pooled(rows, end, newest) {
  const pools = {}, sales = [], order = { buy: 0, move: 1, sell: 2 };
  for (const r of rows.filter((x) => x.date <= end).sort((a, b) => a.date.localeCompare(b.date) || order[a.type] - order[b.type])) {
    const pool = (pools[r.coin] ??= []), sold = r.type === 'sell', parts = [];
    if (r.type === 'buy') { pool.push({ p: r, unknown: !!r.unknown, units: r.units, cost: r.unknown ? 0 : r.cents }); continue; }
    for (let left = sold ? r.units : r.fee ?? 0; left > 0; ) {
      const lot = pool.at(sold && newest ? -1 : 0), units = Math.min(left, lot.units), cost = sold ? Math.round((lot.cost * units) / lot.units) : 0;
      left -= units;
      lot.units -= units;
      lot.cost -= cost;
      if (sold) parts.push({ p: lot.p, units, cost, got: Math.round((r.cents * units) / r.units) });
      if (!lot.units) { pool.splice(pool.indexOf(lot), 1); const next = pool.find((x) => !x.unknown) ?? pool[0]; if (next) next.cost += lot.cost; }
    }
    if (!sold) continue;
    parts.at(-1).got += r.cents - parts.reduce((n, x) => n + x.got, 0);
    sales.push({ ...r, parts });
  }
  return { sales, held: Object.values(pools).flat() };
}
/** One tax year in the country's shape (docs/DOMAIN.md §3.13): the purchases each sale took from; for France each sale beside all that was held; for the Netherlands what was held as the year began; elsewhere the entries as they are.
    Every country here has the calendar year. It opens on the last year that has ended, which is the one a person declares. */
function taxHTML(c) {
  const together = ['es', 'ie', 'it'].includes(c.country), civil = c.ruleKind === 'unknown';
  const today = c.M.today, now = today.slice(0, 4), first = +c.M.since.slice(0, 4), years = Array.from({ length: now - first + 1 }, (_, i) => String(now - i));
  const y = years.includes(own.taxYear) ? own.taxYear : years[1] ?? now, running = y === now, end = running ? today : `${y}-12-31`, at = POC.app.modelAt(end), pool = together && pooled(c.M.rows, end, c.country === 'it'), sales = (pool || c.M).sales.filter((x) => x.date.startsWith(y));
  const eur = (cents) => (cents == null ? '' : c.amt(c.f.money(cents).replace(/[€\s]/g, ''))), units = (u, coin = '') => c.amt(c.f.units(u, coin)), sum = (held) => Object.entries(held.reduce((o, p) => ({ ...o, [p.coin]: (o[p.coin] ?? 0) + p.heldUnits }), {}));
  const table = (say, head, body) => `<div class="paper"><table class="t"><caption class="vh">${say}</caption><thead><tr>${head.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead>${body}</table></div>`, line = (list) => `<tr>${list.map((x) => `<td>${x}</td>`).join('')}</tr>`;
  const say = c.t('The first rows of the file', 'As primeiras linhas do ficheiro'), none = c.t(`No sale in ${y}${running ? ' so far' : ''}.`, `${running ? 'Até agora, nenhuma' : 'Nenhuma'} venda em ${y}.`), held = (pool || at).held, n = held.length, y0 = nowRows(c).filter((r) => r.date.startsWith(y));
  const guessed = `<p class="quiet">${c.country === 'fr' ? c.t('The values are estimates: the coin you sold at the sale’s price, the others at that day’s close.', 'Os valores são estimativas: a moeda que vendeste, ao preço da venda; as outras, ao fecho desse dia.') : c.t(`The values are estimates, made with the close of ${c.f.date(`${y - 1}-12-31`)}. They are not the price of any purchase or sale.`, `Os valores são estimativas, feitas com o fecho de ${c.f.date(`${y - 1}-12-31`)}. Não são o preço de nenhuma compra nem venda.`)}</p><p class="credit">${creditOf(c, c.M)}</p>`;
  const heldThen = running ? c.t('held today', 'que tens hoje') : c.t(`held at the end of ${y}`, `que tinhas no fim de ${y}`);
  let shown0 = '', rest = '', blank = y0.some((r) => r.unknown);
  if (['pt', 'de', 'es', 'ie', 'it'].includes(c.country)) {
    let left = 5;
    const groups = sales.map((x) => { const take = x.parts.slice(0, left); left -= take.length; return take.length ? `<tbody><tr class="is-group"><th colspan="5" scope="rowgroup">${c.t(`Sale of ${c.f.date(x.date)}`, `Venda de ${c.f.date(x.date)}`)}: ${c.amt(c.f.about(x.units, x.coin))}, ${placeName(c, x.place)}</th></tr>${take.map((k) => line([k.p.date, POC.age(k.p.date, x.date).days, units(k.units), eur(k.p.unknown ? null : k.cost), eur(k.got)])).join('')}</tbody>` : ''; }).join('');
    const total = sales.reduce((k, x) => k + x.parts.length, 0);
    shown0 = sales.length ? table(say, c.t(['Bought', 'Days', 'Units', 'Paid, EUR', 'Received, EUR'], ['Comprado', 'Dias', 'Unidades', 'Pago, EUR', 'Recebido, EUR']), groups) + (total > 5 ? `<p class="quiet">${c.t(`and ${total - 5} more ${total === 6 ? 'row' : 'rows'} from sales`, `e mais ${total - 5} ${total === 6 ? 'linha' : 'linhas'} de vendas`)}</p>` : '') : `<p>${none}</p>`;
    blank = held.some((p) => p.unknown) || sales.some((x) => x.parts.some((p) => p.p.unknown));
    const turns = isDated(c) && (byYear(c) ? c.t('the day it turns more than a year old', 'o dia em que passa a ter mais de um ano') : c.t('the day it turns 365 days old', 'o dia em que faz 365 dias'));
    rest = !n ? '' : c.t(`${sales.length ? 'The file also has' : 'The file has'} one row for each purchase ${heldThen}, ${n} in all, with its place${turns ? `, its fees, and ${turns}` : ' and its fees'}.`, `O ficheiro ${sales.length ? 'tem ainda' : 'tem'} uma linha por cada compra ${heldThen}, ${n} ao todo, com o sítio${turns ? `, as comissões e ${turns}` : ' e as comissões'}.`);
  } else if (c.country === 'fr') {
    /* the coin sold is worth what the sale paid for it, as in the core (docs/DOMAIN.md §3.13) */
    const all = (x) => sum(POC.app.modelAt(POC.addDays(x.date, -1)).held).reduce((k, [coin, u]) => k + Math.round(coin === x.coin ? (x.cents * u) / x.units : (u / 1e8) * POC.close(coin, x.date) * 100), 0);
    shown0 = sales.length ? table(say, c.t(['Sold', 'Units', 'Received, EUR', `${nw('Worth of')} ${nw('all held, EUR')}`], ['Vendido', 'Unidades', 'Recebido, EUR', `${nw('Valor de')} ${nw('tudo, EUR')}`]), `<tbody>${sales.slice(0, 5).map((x) => line([x.date, units(x.units, x.coin), eur(x.cents), eur(all(x))])).join('')}</tbody>`) + guessed : `<p>${none}</p>`;
    rest = sales.length ? c.t('Under each sale the file lists every coin held just before it, with its price that day.', 'Por baixo de cada venda, o ficheiro traz cada moeda que tinhas imediatamente antes, com o preço desse dia.') : '';
    blank = false;
  } else if (c.country === 'nl') {
    const before = `${y - 1}-12-31`, held = before < c.M.since ? [] : sum(POC.app.modelAt(before).held);
    shown0 = held.length ? table(say, c.t(['Coin', 'Units', `Worth on 1 January ${y}, EUR`], ['Moeda', 'Unidades', `Valor a 1 de janeiro de ${y}, EUR`]), `<tbody>${held.map(([coin, u]) => line([coin, units(u), eur(Math.round((u / 1e8) * POC.close(coin, before) * 100))])).join('')}</tbody>`) + guessed : `<p>${c.t(`Nothing was held on 1 January ${y}.`, `A 1 de janeiro de ${y} não tinhas cripto.`)}</p>`;
    rest = c.t(`The file also has the purchases and sales of ${y}${running ? '. The part for the end of the year stays blank until then' : ', and what was held when it ended'}.`, `O ficheiro tem ainda as compras e as vendas de ${y}${running ? '. A parte do fim do ano fica em branco até lá' : ' e o que tinhas quando o ano acabou'}.`);
  } else {
    const rows = y0;
    shown0 = rows.length ? table(say, c.t(['Date', 'Entry', 'Coin', 'Units', 'EUR'], ['Data', 'Tipo', 'Moeda', 'Unidades', 'EUR']), `<tbody>${rows.slice(0, 5).map((r) => line([r.date, kindOf(c, r), r.coin, units(r.units), eur(r.unknown ? null : r.cents)])).join('')}</tbody>`) : `<p>${c.t(`No entry in ${y}.`, `Nenhum movimento em ${y}.`)}</p>`;
    if (rows.length > 5) shown0 += `<p class="quiet">${c.t(`and ${rows.length - 5} more ${rows.length === 6 ? 'row' : 'rows'}`, `e mais ${rows.length - 5} ${rows.length === 6 ? 'linha' : 'linhas'}`)}</p>`;
    rest = sales.length ? c.t('The file does not say which purchases each sale came from.', 'O ficheiro não diz de que compras saiu cada venda.') : '';
  }
  return `<details class="fold tax"${c.state === 'taxyear' || own.taxOpen ? ' open' : ''}><summary><b>${civil ? c.t('For one calendar year', 'Para um ano civil') : c.t('For one tax year', 'Para um ano fiscal')}</b>${icon('down', 20)}</summary><div class="tax-in">
    <div class="field-row"><label for="tax-year">${civil ? c.t('Year', 'Ano') : c.t('Tax year', 'Ano fiscal')}</label>${pickHTML('tax-year', years.map((k) => [k, k === now ? c.t(`${k}, still running`, `${k}, ainda a decorrer`) : k]), y)}</div>
    ${shown0}${rest ? `<p class="quiet">${rest}</p>` : ''}${blank ? `<p class="quiet">${c.t('An empty amount on a purchase means that its cost is not known.', 'Numa compra, um montante vazio quer dizer que o custo não é conhecido.')}</p>` : ''}
    <p>${c.t('Your entries, arranged for whoever does your accounts. Not a tax computation.', 'Os teus movimentos, arrumados para quem te trata das contas. Não é um cálculo de imposto.')}</p>
    <button type="button" class="btn is-plain" data-do="export-tax">${c.t(`Export ${y}`, `Exportar ${y}`)}</button></div></details>`;
}
function exportHTML(c) {
  if (c.M.empty) return `<div class="calm"><p>${c.w.empty}</p></div>`;
  const years = [...new Set(nowRows(c).map((r) => r.date.slice(0, 4)))].reverse(), on = own.exportYear && years.includes(own.exportYear) ? own.exportYear : '', rows = nowRows(c).filter((r) => !on || r.date.startsWith(on));
  return `<div class="calm is-wide"><p class="lead-p">${c.t('Every purchase, sale and transfer as a table, to keep or to open in a spreadsheet.', 'Todas as compras, vendas e transferências numa tabela, para guardar ou abrir numa folha de cálculo.')}</p>
    <div class="field-row"><label for="export-year">${c.t('Which years', 'Que anos')}</label>${pickHTML('export-year', [['', c.t('All of them', 'Todos')], ...years.map((y) => [y, y])], on)}</div>
    <div class="paper"><table class="t"><caption class="vh">${c.t('The first rows of the file', 'As primeiras linhas do ficheiro')}</caption><thead><tr>${c.t(['Date', 'Entry', 'Coin', 'Units', 'EUR'], ['Data', 'Tipo', 'Moeda', 'Unidades', 'EUR']).map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 5).map((r) => `<tr><td>${r.date}</td><td>${kindOf(c, r)}</td><td>${r.coin}</td><td>${c.amt(c.f.units(r.units, ''))}</td><td>${r.unknown || r.cents == null ? '' : c.amt(c.f.money(r.cents).replace(/[€\s]/g, ''))}</td></tr>`).join('')}</tbody></table>${rows.length > 5 ? `<p class="quiet">${rows.some((r) => r.note || r.fees) ? c.t(`and ${rows.length - 5} more rows, with the place, the price, the fees, the days held and the note`, `e mais ${rows.length - 5} linhas, com o sítio, o preço, as comissões, a idade em dias e a nota`) : c.t(`and ${rows.length - 5} more rows, with the place, the price and the days held`, `e mais ${rows.length - 5} linhas, com o sítio, o preço e a idade em dias`)}</p>` : ''}</div>
    <button type="button" class="btn" data-do="export">${c.t(`Export ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`, `Exportar ${rows.length} ${rows.length === 1 ? 'linha' : 'linhas'}`)}</button>
    <p class="quiet">${c.t('A table is for reading elsewhere. To bring your record back one day, make a backup.', 'Uma tabela serve para ler noutro lado. Para um dia recuperares o registo, faz uma cópia de segurança.')}</p>
    ${taxHTML(c)}</div>`;
}

/* ---------- import: a file, a review, and only then the record ---------- */
/** A Kraken ledger with real closes: a purchase on the 10th of nine months of 2023, what the record already has from Kraken, one withdrawal, and rows of money alone. */
function sampleFile(c) {
  const M = c.M, fresh = [];
  for (let m = 3; m <= 11; m++) { const date = `2023-${String(m).padStart(2, '0')}-10`, price = POC.close('BTC', date); fresh.push({ type: 'buy', id: 'i' + m, date, coin: 'BTC', cents: 8000, units: Math.round((80 / (price * 1.0026)) * 1e8), place: 'Kraken', fromFile: true, isNew: true }); }
  const there = new Set(M.purchases.map((p) => p.id)), old = M.purchases.filter((p) => p.boughtAt === 'Kraken' && !p.id.startsWith('i'));
  return { fresh: fresh.filter((r) => !there.has(r.id)), already: [...fresh.filter((r) => there.has(r.id)), ...old], out: { type: 'move', id: 'iout', date: '2023-11-20', coin: 'BTC', units: 1000000, place: 'Kraken', to: 'Hardware wallet', isNew: true }, asked: !there.has('i3'), money: 9, to: [...fresh.map((r) => r.date), ...old.map((p) => p.date)].sort().at(-1) };
}
/** The page of Import that is meant: an address with a state and no page of its own opens the review, or the wrong file. */
const importStep = (c) => c.arg || { match: 'review', place: 'review', where: 'review', leftout: 'review', nothing: 'review', wrong: 'unread' }[c.state] || '';
/* js/screens.js is read after this file, and knows only the pages by name */
document.addEventListener('DOMContentLoaded', () => {
  const list = VIEWS.transactions.html;
  VIEWS.import.eye = (c) => importStep(c) === 'review';
  /* Transactions after "I'll say later": the file is taken in first, so that every answer to the question works */
  VIEWS.transactions.html = (c) => {
    if (c.state === 'where' && !own.imported && !c.M.empty) {
      const f = sampleFile(c), undo = POC.app.commit(({ list: l }) => l.push(...f.fresh));
      own.imported = { n: f.fresh.length, undo };
      own.loose.set(c.person, f.out);
      c.M = POC.app.model();
    }
    return list(c);
  };
  /* the page after an import, opened by its address: the file is taken in first, so that it has something to say */
  const page = VIEWS.import.html;
  VIEWS.import.html = (c) => {
    if (c.arg === 'done' && c.state === 'leftout' && !own.imported && !c.M.empty) {
      const { fresh } = sampleFile(c), undo = fresh.length && POC.app.commit(({ list: l }) => l.push(...fresh));
      if (undo) { own.imported = { n: fresh.length, undo }; c.M = POC.app.model(); }
    }
    return page(c);
  };
});
Object.assign(own, { same: {}, place: '' }); // the answers of an import: is a purchase of the file one of the record's, and are two names one place
/** Purchases of the file that are nearly one of the record's: a fee left out when it was typed, or the day after. The file decides nothing; the person says. */
const matchesOf = (c) => (c.state !== 'match' ? [] : c.M.purchases.filter((p) => p.boughtAt === 'Kraken' && p.id[0] !== 'i').slice(-2).map((p, i, all) => ({
  id: `im${p.id}`, was: p, coin: p.coin, date: i < all.length - 1 ? POC.addDays(p.date, 1) : p.date, cents: i < all.length - 1 ? p.paid : Math.round(p.paid * 1.0026), units: i < all.length - 1 ? p.units : Math.round(p.units * 1.0021),
})));
/** One question under another in the same box, each answered on its own. Nothing is chosen for the person, but "later" where later is an answer. */
function asksHTML(c, f) {
  const same = matchesOf(c), later = c.t('I’ll say later', 'Digo depois');
  const answers = (kind, id, name, on, list) => `<div class="answers" role="group" aria-label="${name}">${list.map(([v, n, say]) => `<button type="button" data-${kind}="${v}"${id ? ` data-of="${id}"` : ''} aria-pressed="${on === v}">${icon('check', 20, 2.4)}<span>${n}${say ? `<span class="quiet">${say}</span>` : ''}</span></button>`).join('')}</div>`;
  /* where the country counts each place by itself, what an answer changes is which purchases a sale takes */
  const apart = ['pt', 'de', 'us'].includes(c.country);
  const joined = apart ? c.t('“Kraken Pro” becomes Kraken, and a sale takes the oldest purchases of the two first.', 'O «Kraken Pro» passa a Kraken, e numa venda saem primeiro as compras mais antigas dos dois.') : c.t('“Kraken Pro” becomes Kraken in your record.', 'No teu registo, o «Kraken Pro» passa a Kraken.');
  const kept = apart ? c.t('They stay two places. A sale takes the oldest purchases first, from the place where you sold.', 'Continuam a ser dois sítios. Numa venda, saem primeiro as compras mais antigas do sítio onde vendeste.') : c.t('They stay two places.', 'Continuam a ser dois sítios.');
  /* what differs is heavier than what agrees */
  const line = (name, r, o) => `<div><dt>${name}</dt>${[[c.f.date(r.date, { short: true }), r.date !== o.date], [c.amt(c.f.units(r.units, r.coin)), r.units !== o.units], [c.amt(c.f.money(r.cents)), r.cents !== o.cents]].map(([v, other]) => `<dd class="t${other ? ' is-other' : ''}">${v}</dd>`).join('')}</div>`;
  const list = [
    ...same.map((m) => { const mine = { ...m.was, cents: m.was.paid }; return `<p>${c.t('Is this one you already have?', 'Já tens esta compra?')}</p><dl class="twice">${line(c.t('In the file', 'No ficheiro'), m, mine)}${line(c.t('In your record', 'No teu registo'), mine, m)}</dl>
        ${answers('same', m.id, c.t('Is this one you already have?', 'Já tens esta compra?'), own.same[m.id], [['yes', c.t('Yes, the same one', 'Sim, é a mesma'), c.t('The file’s figures take the place of yours.', 'Os números do ficheiro ficam no lugar dos teus.')], ['no', c.t('No, another one', 'Não, é outra'), c.t('It is added as a new one.', 'Entra como compra nova.')]])}<p class="quiet" data-same-say="${m.id}"></p>`; }),
    c.state === 'place' && `<p>${c.t('Is “Kraken Pro” in your record the same place as Kraken?', 'No teu registo, «Kraken Pro» é o mesmo sítio que Kraken?')}</p>
        ${answers('place', '', c.t('The same place', 'O mesmo sítio'), own.place, [['yes', c.t('Yes', 'Sim'), joined], ['no', c.t('No', 'Não'), kept]])}<p class="quiet" data-place-say></p>`,
    `<p>${c.t(`On ${c.f.date(f.out.date)}, ${c.amt(c.f.about(f.out.units, 'BTC'))} left Kraken. Where did it go?`, `A ${c.f.date(f.out.date)} saíram ${c.amt(c.f.about(f.out.units, 'BTC'))} da Kraken. Para onde foram?`)}</p>
        ${answers('went', '', c.t('Where it went', 'Para onde foi'), own.went, [['mine', c.t('To a wallet of mine', 'Para uma carteira minha')], ['sold', c.t('I sold it or paid with it', 'Vendi ou usei para pagar')], ['later', later]])}<p class="quiet" data-went-say></p>`,
  ].filter(Boolean);
  const title = list.length === 1 ? c.t('One question', 'Uma pergunta') : `${Cap(count(c, list.length))} ${c.t('questions', 'perguntas')}`;
  return `<section class="ask-one" aria-labelledby="h-ask"><h2 id="h-ask">${title}</h2>${list.length === 1 ? list[0] : list.map((q) => `<div class="ask-each">${q}</div>`).join('')}</section>`;
}
/** Every reason a row can be left out. A real file has two or three of them; the address shows them all, so that each has its words.
    What only the person can write down stands apart, with its days: what happened first, then what to do about it. */
const BY_HAND = (c) => [
  [3, c.t('3 purchases in dollars: 14 March, 2 May and 9 June 2023.', '3 compras em dólares: 14 de março, 2 de maio e 9 de junho de 2023.'), c.t('The record is in euros and converts nothing. Type them in with what they cost you in euros.', 'O registo é em euros e não converte nada. Escreve-as com o que te custaram em euros.')],
  [2, c.t('2 arrivals of coins from elsewhere: 3 April and 8 August 2023.', '2 entradas de moedas vindas de outro sítio: 3 de abril e 8 de agosto de 2023.'), c.t('If you bought them, add each purchase with its own day.', 'Se as compraste, adiciona cada compra com o seu dia.')],
  [1, c.t('1 swap of one coin for another, on 30 May 2023, without its value in euros.', '1 troca de uma moeda por outra, a 30 de maio de 2023, sem o valor em euros.'), c.t('Write it down as a sale and a purchase.', 'Escreve-a como uma venda e uma compra.')],
  [1, c.t('1 sale of more units than the record had at Kraken, on 12 October 2023.', '1 venda de mais unidades do que o registo tinha na Kraken, a 12 de outubro de 2023.'), c.t('Add the purchases that are missing, then import the file again.', 'Adiciona as compras que faltam e importa o ficheiro outra vez.')],
  [1, c.t('1 cancellation, on 2 January 2023, of a purchase that is not in this file.', '1 cancelamento, a 2 de janeiro de 2023, de uma compra que não está neste ficheiro.'), c.t('If your record has that purchase, delete it there.', 'Se o teu registo tem essa compra, apaga-a lá.')],
  [3, c.t('3 lines that could not be read: 17, 204 and 205.', '3 linhas que não foi possível ler: 17, 204 e 205.'), c.t('Look at them in the file, and type in what is missing.', 'Vê-as no ficheiro e escreve o que faltar.')],
];
const rowsOf = (list) => list.reduce((n, [k]) => n + k, 0);
const byHandHTML = (c) => `<section class="by-hand" aria-labelledby="h-hand"><h2 id="h-hand" tabindex="-1">${c.t('For you to write down', 'Para escreveres tu')} <span class="quiet nw">${rowsOf(BY_HAND(c))} ${c.t('rows', 'linhas')}</span></h2><ul class="reasons">${BY_HAND(c).map(([, what, then]) => `<li><b>${what.replace(/\d+ (de )?[a-zç]+/gi, (x) => x.replaceAll(' ', '&nbsp;'))}</b> ${then.replace('Vê-as', nw('Vê-as'))}</li>`).join('')}</ul></section>`;
const REASONS = (c) => [
  [41, c.t('41 rows of money alone, such as deposits. They buy nothing by themselves.', '41 linhas só de dinheiro, como depósitos. Por si, não compram nada.')],
  [6, c.t('6 transfers between accounts at Kraken. The coins never left it.', '6 transferências entre contas da Kraken. As moedas não saíram de lá.')],
  [12, c.t('12 rewards paid in coins, which this record does not keep yet. So you will see fewer units here than at Kraken.', '12 recompensas pagas em moedas, que este registo ainda não guarda. Por isso vês aqui menos unidades do que na Kraken.')],
  [2, c.t('2 rows of FLOKI, a coin that is not on the list here.', '2 linhas de FLOKI, uma moeda que não está na lista daqui.')],
  [2, c.t('2 rows of a purchase and its cancellation. One undoes the other.', '2 linhas de uma compra e do seu cancelamento. Uma anula a outra.')],
  [4, c.t('4 credits in money, such as a bonus. They bought no coin.', '4 créditos em dinheiro, como um bónus. Não compraram nenhuma moeda.')],
  [8, c.t('8 rows of other things, such as shares. The record is for crypto alone.', '8 linhas de outras coisas, como ações. O registo é só para cripto.')],
];
function importHTML(c) {
  const f = sampleFile(c), step = importStep(c);
  if (c.arg === 'done' && own.imported) { const { n, same = 0 } = own.imported, took = same && c.t(`${Cap(count(c, same))} ${same === 1 ? 'purchase now has' : 'purchases now have'} the file’s figures.`, `${Cap(count(c, same))} ${same === 1 ? 'compra ficou' : 'compras ficaram'} com os números do ficheiro.`); return `<div class="calm is-wide">${stateHTML(!n ? took : c.t(`${Cap(count(c, n))} ${n === 1 ? 'purchase' : 'purchases'} added.`, `${Cap(count(c, n))} ${n === 1 ? 'compra adicionada' : 'compras adicionadas'}.`), countOf(c, c.M))}<div class="strip-host"></div>${n ? `<p class="lead-p">${c.t('Each one went to its own day, with the shade of its age.', 'Cada uma foi para o seu dia, no tom da sua idade.')}${took ? ` ${took}` : ''}</p>` : ''}${c.state === 'leftout' ? byHandHTML(c) : ''}
      <div class="calm-row"><a class="btn" href="#home">${c.t('See it on Home', 'Ver no Início')}</a><button type="button" class="btn is-plain" data-do="import-undo">${c.t('Undo this import', 'Anular esta importação')}</button></div>${own.went === 'sold' && own.loose.has(c.person) ? `<p><a href="${c.href('sale')}" data-sold>${c.t('Write down the sale from the file', 'Escrever a venda que está no ficheiro')}</a></p>` : ''}<a class="link is-small" href="${c.href('backup')}">${c.t('A good moment for a backup', 'Bom momento para uma cópia de segurança')}</a></div>`; }
  const drop = `<button type="button" class="drop" data-do="import-open"><b>${c.t('Choose a file', 'Escolher um ficheiro')}</b><span>${c.t('CSV or ZIP, or drop it here', 'CSV ou ZIP, ou larga-o aqui')}</span></button>`;
  if (step === 'unread') return `<div class="calm is-wide">${stateHTML(c.t('This file could not be read.', 'Não foi possível ler este ficheiro.'), c.t('Your record has not changed.', 'O teu registo não mudou.'), false)}<p class="lead-p">${c.t('It looks like Kraken’s Trades export. The one that works is called Ledgers: it has the fees and the withdrawals too.', 'Parece a exportação Trades da Kraken. A que funciona chama-se Ledgers: também tem as comissões e os levantamentos.')}</p>${drop}${howHTML(c)}</div>`;
  if (step === 'review') {
    if (!f.fresh.length || c.state === 'nothing') return `<div class="calm is-wide">${stateHTML(c.t('Everything in this file is already in your record.', 'Tudo o que está neste ficheiro já está no teu registo.'), c.t('Nothing was added twice.', 'Nada entrou duas vezes.'))}<a class="btn" href="#home">${c.t('Back to Home', 'Voltar ao Início')}</a></div>`;
    const row = (r) => `<li><label class="tickrow"><input type="checkbox" data-row="${r.id}" checked><span class="tick-box">${icon('check', 18, 2.6)}</span><span class="tick-in"><b>${c.f.date(r.date, { short: true })}</b><span>${POC.name[r.coin]}</span><b class="t">${c.amt(c.f.money(r.cents))}</b><span class="t quiet">${c.amt(c.f.units(r.units, r.coin))}</span></span></label></li>`;
    const fold = (title, n, body) => `<details class="fold"><summary><b>${title}</b><span class="quiet">${c.f.count(n)}</span>${icon('down', 20)}</summary>${body}</details>`;
    /* the file with every reason in it begins with the cancellation, the earliest of its rows */
    const old = f.already.length - matchesOf(c).length, all = c.state === 'leftout', hand = all && rowsOf(BY_HAND(c)), from = all ? '2023-01-02' : f.fresh[0].date;
    return `<div class="calm is-wide review"><p class="lead-p"><span class="file">kraken_ledgers.csv</span><br>${c.t(`A Kraken ledger, from ${c.f.date(from)} to ${c.f.date(f.to)}.`, `Um ficheiro Ledgers da Kraken, de ${c.f.date(from)} a ${c.f.date(f.to)}.`)}</p>
      <div class="strip-host"></div><p class="key">${c.t('Faint stripes are what this file would add.', 'As riscas esbatidas são o que este ficheiro acrescenta.')}</p>
      ${asksHTML(c, f)}${all ? `\n      ${byHandHTML(c)}` : ''}
      <section aria-labelledby="h-new"><h2 id="h-new">${c.t('New', 'Novas')} <span class="quiet">${c.w.purchases(f.fresh.length)}</span></h2><ul class="ticks is-list">${f.fresh.map(row).join('')}</ul></section>
      ${old ? fold(c.t('Already in your record', 'Já no teu registo'), old, `<p class="quiet">${c.t('Same day, coin, amount and units. They are not added again.', 'O mesmo dia, moeda, montante e unidades. Não entram outra vez.')}</p>`) : ''}
      ${all ? fold(c.t('Left out', 'Ficam de fora'), rowsOf(REASONS(c)), `<p>${c.t('You do not have to type in any of these.', 'Não tens de escrever nenhuma destas.')}</p><ul class="reasons">${REASONS(c).map(([, say]) => `<li>${say}</li>`).join('')}</ul>`) : fold(c.t('Left out', 'Ficam de fora'), f.money + 1, `<p class="quiet">${c.t(`${f.money} deposits of euros, which buy nothing by themselves, and one staking reward, which this record does not keep yet.`, `${f.money} depósitos em euros, que por si não compram nada, e uma recompensa de staking, que este registo ainda não guarda.`)}</p>`)}
      <div class="dock is-page">${hand ? `<button type="button" class="link is-small" data-to-hand>${c.t(`${hand} rows are not added. They are for you to write down.`, `${hand} linhas não entram. Essas escreves tu.`)}</button>` : ''}<button type="button" class="btn" data-do="import"></button></div></div>`;
  }
  return `<div class="calm is-wide">${drop}<p class="quiet">${c.t('The file is read on this device. It is not sent anywhere, and nothing is added before you have seen it.', 'O ficheiro é lido neste dispositivo. Não é enviado para lado nenhum, e nada entra antes de o veres.')}</p>${howHTML(c)}
    <p class="quiet">${c.t('Bought somewhere else? Type those in, one purchase at a time.', 'Compraste noutro sítio? Escreve essas compras uma a uma.')} <a href="${c.href('add')}">${c.t('Add a purchase', 'Adicionar uma compra')}</a></p></div>`;
}
const howHTML = (c) => `<section class="how" aria-labelledby="h-how"><h2 id="h-how">${c.t('Where to find it', 'Onde o encontrar')}</h2><dl><div><dt>Kraken</dt><dd>${c.t('On the website: Documents, Create export, <b>Ledgers</b>, as CSV. It can take from a few minutes to a week.', 'No site: Documents, Create export, <b>Ledgers</b>, em CSV. Pode demorar de uns minutos a uma semana.')}</dd></div><div><dt>Trade Republic</dt><dd>${c.t('In the app: Statements, <b>Transaction export</b>.', 'Na aplicação, em inglês: Statements, <b>Transaction export</b>.')}</dd></div></dl></section>`;

function mountImport(c, root) {
  const host = $('.strip-host', root);
  if (importStep(c) !== 'review' || !host) return host && !c.M.empty ? mountStrip(host, { c, list: stripesOf(c.M), height: () => 106, labels: 20 }) : [];
  const f = sampleFile(c), out = new Set(), same = matchesOf(c), said = (v) => same.filter((m) => own.same[m.id] === v), row = (m) => ({ type: 'buy', id: m.id, date: m.date, coin: m.coin, cents: m.cents, units: m.units, place: 'Kraken', fromFile: true, isNew: true });
  const pick = () => [...f.fresh.filter((r) => !out.has(r.id)), ...said('no').map(row)], button = $('[data-do="import"]', root), says = $('[data-went-say]', root);
  const strip = mountStrip(host, { c, list: [], height: () => 90, labels: 19 });
  const take = ({ list, patch }) => { list.push(...pick()); for (const m of said('yes')) patch[m.was.id] = { date: m.date, cents: m.cents, units: m.units }; };
  const change = (to) => { take(to); if (own.went === 'mine' && !out.size) to.list.push(f.out); };
  const show = () => {
    const next = POC.app.attempt(take), n = pick().length, yes = said('yes').length;
    strip.set(stripesOf(next).map((s) => (s.p.group?.some((p) => p.id[0] === 'i') || s.id[0] === 'i' ? { ...s, outline: true } : s)));
    button.textContent = n ? c.t(`Add ${c.w.purchases(n)}`, `Adicionar ${c.w.purchases(n)}`) : yes ? c.t('Take the file’s figures', 'Ficar com os números do ficheiro') : c.t('Nothing chosen', 'Nada escolhido');
    button.disabled = !n && !yes;
    for (const b of $$('[data-same]', root)) b.setAttribute('aria-pressed', b.dataset.same === own.same[b.dataset.of]);
    for (const p of $$('[data-same-say]', root)) p.textContent = own.same[p.dataset.sameSay] ? '' : c.t('Until you answer, it is left out.', 'Enquanto não responderes, fica de fora.');
    for (const b of $$('[data-place]', root)) b.setAttribute('aria-pressed', b.dataset.place === own.place);
    if ($('[data-place-say]', root)) $('[data-place-say]', root).textContent = own.place ? '' : c.t('Until you answer, they stay two places.', 'Enquanto não responderes, continuam a ser dois sítios.');
    for (const b of $$('[data-went]', root)) b.setAttribute('aria-pressed', b.dataset.went === own.went);
    says.textContent = own.went === 'mine' ? c.t('Written down as a transfer to your hardware wallet. It is not a sale.', 'Fica escrito como transferência para a tua carteira física. Não é uma venda.') : own.went === 'sold' ? c.t('After the import you write down what you got for it, or the price of what you paid.', 'Depois da importação escreves quanto recebeste, ou o preço do que pagaste.') : c.t('Until you answer, it stays marked in Transactions, and the coins count as still at Kraken.', 'Enquanto não responderes, fica assinalada nas Transações, e as moedas contam como se ainda estivessem na Kraken.');
  };
  root.addEventListener('change', (e) => { const id = e.target.dataset?.row; if (!id) return; if (e.target.checked) out.delete(id); else out.add(id); show(); });
  $('[data-to-hand]', root)?.addEventListener('click', () => { const to = $('#h-hand', root); to.scrollIntoView({ block: 'start' }); to.focus({ preventScroll: true }); });
  root.addEventListener('click', (e) => { const w = e.target.closest('[data-went]'); if (w) { own.went = w.dataset.went; show(); } const a = e.target.closest('[data-same]'), p = e.target.closest('[data-place]'); if (a) { own.same[a.dataset.of] = a.dataset.same; show(); } if (p) { own.place = p.dataset.place; show(); } if (e.target.closest('[data-do="import"]')) { const undo = POC.app.commit(change); if (undo) { own.imported = { n: pick().length, same: said('yes').length, undo }; if (own.went === 'mine') own.loose.delete(c.person); else if (f.asked) own.loose.set(c.person, f.out); POC.app.go('import', 'done'); } } });
  show();
  return strip;
}

/* ---------- on an iPhone: the Home Screen first, because what is typed in Safari does not come along ---------- */
const SHARE = 'M12 15V3.8M8 7.4l4-3.9 4 3.9M7 10.5H5.2V20.5h13.6v-10H17', PLUSBOX = 'M4.5 4.5h15v15h-15ZM12 8.4v7.2M8.4 12h7.2';
const draw24 = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const installHTML = (c) => `<div class="calm install"><h1>${c.t('First, put it on your Home Screen', 'Primeiro, põe-no no ecrã principal')}</h1>
  <p class="lead-p">${c.t('Safari may clear what a website keeps. The app on your Home Screen keeps its own record, and it starts empty. So install it before you type anything.', 'O Safari pode apagar o que um site guarda. A aplicação no ecrã principal guarda o seu próprio registo, e começa vazia. Por isso, instala antes de escreveres.')}</p>
  <ol class="steps is-drawn"><li>${draw24(SHARE)}<b>${c.t('Tap Share', 'Toca em Partilhar')}</b></li><li>${draw24(PLUSBOX)}<b>${c.t('Choose Add to Home Screen', 'Escolhe Adicionar ao ecrã principal')}</b></li><li>${mark(26)}<b>${c.t('Open Proof of Calm from there', 'Abre o Proof of Calm a partir daí')}</b></li></ol>
  <a class="link" href="#first">${c.t('Go on in Safari for now', 'Continuar por agora no Safari')}</a><p class="quiet">${c.t('Fine for a look round. Make a backup before you rely on it.', 'Serve para dar uma vista de olhos. Faz uma cópia de segurança antes de contares com ele.')}</p></div>`;

/* ---------- after the first purchase: the browser is asked to keep it, and its answer is shown ---------- */
const keepAskHTML = (c) => `<div class="keep-ask" data-keep>${c.device === 'installed' ? `<p>${icon('check', 20, 2.2)}<span>${c.t('Kept by the app on this iPhone.', 'Guardado pela aplicação neste iPhone.')}</span></p>` : c.device === 'iphone' ? `<p>${icon('about', 20, 2)}<span>${c.t('You are in Safari, which may clear this one day. A backup keeps it.', 'Estás no Safari, que um dia pode apagar isto. Uma cópia de segurança guarda-o.')} <a href="${c.href('backup')}">${c.w.backUp}</a></span></p>` : `<p><span>${c.t('It is saved on this device. Ask the browser not to clear it?', 'Está guardada neste dispositivo. Pedir ao navegador que não a apague?')}</span></p><button type="button" class="btn is-plain is-small" data-ask-keep>${c.t('Ask', 'Pedir')}</button>`}</div>`;
function wireKeepAsk(c, root) {
  $('[data-ask-keep]', root)?.addEventListener('click', () => { keepOf(c).promise = 'yes'; const box = $('[data-keep]', root); box.innerHTML = `<p role="status" tabindex="-1">${icon('check', 20, 2.2)}<span>${promiseSays({ ...c, state: 'agreed' })}</span></p>`; $('p', box).focus(); });
}
function promiseSays(c) {
  if (c.device === 'installed') return c.t('The app on this iPhone keeps its own record. Safari does not clear it.', 'A aplicação neste iPhone guarda o seu próprio registo. O Safari não o apaga.');
  if (c.device === 'iphone') return c.t('You are in Safari, which may clear what a website keeps. Install the app, or keep a backup.', 'Estás no Safari, que pode apagar o que um site guarda. Instala a aplicação, ou guarda uma cópia.');
  return { yes: c.t('The browser has agreed not to clear this by itself.', 'O navegador aceitou não apagar isto por iniciativa própria.'), no: c.t('The browser may delete your record if this device runs out of space, and it turned down the request not to. Make a backup, and keep it somewhere else.', 'O navegador pode apagar o teu registo se faltar espaço neste dispositivo, e recusou o pedido para não o fazer. Faz uma cópia de segurança e guarda-a noutro sítio.'), '': c.t('The browser may delete your record if this device runs out of space. Ask it not to?', 'O navegador pode apagar o teu registo se faltar espaço neste dispositivo. Queres <span class="nw">pedir-lhe</span> que não o faça?') }[promiseOf(c)];
}

/* what the buttons on these pages do */
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-do]'), c = shown;
  if (!b) return;
  const what = b.dataset.do;
  if (what === 'backup') { keepOf(c).backup = { date: c.M.today, n: nowRows(c).length }; if (c.arg === 'done') toast(c.t('Saved again.', 'Guardada outra vez.')); else POC.app.go('backup', 'done'); }
  if (what === 'restore-open') { own.joined = 0; POC.app.go('restore', 'review'); }
  if (what === 'restore-add') { const more = onlyThere(c), undo = POC.app.commit(({ list }) => list.push(...more)); own.joined = more.length; POC.app.go('restore', 'done'); if (undo) toast(c.t('Added from the backup.', 'Adicionados a partir da cópia.'), undo); }
  if (what === 'restore') {
    const f = inFile(c);
    own.joined = 0;
    if (c.M.empty) POC.app.set({ person: 'steady', day: 'ordinary', screen: 'restore', arg: 'done' });
    else { const more = c.state === 'both' ? onlyThere(c) : [], keep = new Set([...f.rows, ...more].map((r) => r.id)), undo = POC.app.commit(({ list, gone }) => { list.push(...more); for (const r of nowRows(c)) if (!keep.has(r.id)) gone.add(r.id); }); POC.app.go('restore', 'done'); if (undo) toast(c.t('Replaced. What was here is in a file, too.', 'Substituído. O que aqui estava também ficou num ficheiro.'), undo); }
  }
  if (what === 'import-open') { Object.assign(own, { went: 'later', same: {}, place: '' }); POC.app.go('import', 'review'); }
  if (what === 'import-undo') { own.imported?.undo(); own.imported = null; own.loose.delete(c.person); POC.app.go('home'); toast(c.t('Import undone. Your record is as it was.', 'Importação anulada. O registo está como estava.')); }
  if (what === 'export' || what === 'export-tax') toast(c.t('The table is in your downloads.', 'A tabela está nos ficheiros descarregados.'));
  if (what === 'picture') toast(c.t('The picture is in your downloads.', 'A imagem está nos ficheiros descarregados.'));
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'export-year') { own.taxOpen = !!$('.tax[open]'); own.exportYear = e.target.value; repaint('#export-year'); }
  if (e.target.id === 'tax-year') { Object.assign(own, { taxYear: e.target.value, taxOpen: true }); repaint('#tax-year'); }
});
