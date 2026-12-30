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
const recordCounts = (c, rows) => { const n = (t) => rows.filter((r) => r.type === t).length, s = n('sell'), m = n('move'); return [c.w.purchases(n('buy')), s && c.t(`${s} ${s === 1 ? 'sale' : 'sales'}`, `${s} ${s === 1 ? 'venda' : 'vendas'}`), m && c.t(`${m} ${m === 1 ? 'transfer' : 'transfers'}`, `${m} ${m === 1 ? 'transferência' : 'transferências'}`)].filter(Boolean).join(', '); };
const nowRows = (c) => POC.app.rows().filter((r) => r.date <= c.M.today);

/* ---------- back up ---------- */
function backupHTML(c) {
  const k = keepOf(c), [a, b] = backupSays(c), just = c.arg === 'done';
  if (c.M.empty) return `<div class="calm"><p>${c.t('Nothing to back up yet. Your first purchase starts the record.', 'Ainda não há nada para copiar. A tua primeira compra começa o registo.')}</p><a class="btn" href="${c.href('add')}">${c.t('Add a purchase', 'Adicionar uma compra')}</a></div>`;
  return `<div class="calm">${stateHTML(a, just ? c.t('It is in your downloads.', 'Está nos ficheiros descarregados.') : b, !!k.backup)}
    ${just ? `<p class="lead-p">${c.t('Now put it somewhere that is not this device: a USB stick, another computer, a folder you trust.', 'Agora guarda-a num sítio que não seja este dispositivo: uma pen, outro computador, uma pasta em que confies.')}</p>` : `<p class="lead-p">${c.t('A backup is one file with everything in your record. If this device is lost or its browser is cleared, the file brings it all back.', 'A cópia de segurança é um só ficheiro com tudo o que está no teu registo. Se este dispositivo se perder ou o navegador for limpo, o ficheiro traz tudo de volta.')}</p>`}
    <div class="in-file"><p>${recordCounts(c, nowRows(c))}</p>${fileName(c)}</div>
    <button type="button" class="btn${just ? ' is-plain' : ''}" data-do="backup">${just ? c.t('Save it again', 'Guardar outra vez') : c.t('Back up now', 'Fazer a cópia agora')}</button>
    <p class="quiet">${c.t('Anyone who has the file can read it. Look after it as you would a bank statement.', 'Quem tiver o ficheiro consegue lê-lo. Cuida dele como de um extrato do banco.')}</p>
    <p class="calm-ways"><a class="link is-small" href="${c.href('restore')}">${c.w.restore}</a><a class="link is-small" href="${c.href('move')}">${c.t('Move to another device', 'Mudar de dispositivo')}</a></p></div>`;
}

/* ---------- restore: what is in the file is shown beside what is here, before anything is replaced ---------- */
/** The sample's backup is that of nineteen days ago; for an empty record it is the three-year one. */
const inFile = (c) => { const from = c.M.empty ? POC.model('steady', 'ordinary') : c.M, day = POC.addDays(from.today, -19); return { day, from, rows: from.rows.filter((r) => r.date <= day && !r.isNew) }; };
function restoreHTML(c) {
  const drop = (say) => `<button type="button" class="drop" data-do="restore-open"><b>${c.t('Choose a backup file', 'Escolher uma cópia de segurança')}</b><span>${say}</span></button>`;
  if (c.arg === 'done') return `<div class="calm">${stateHTML(c.t('Your record is back.', 'O teu registo está de volta.'), c.t(`${c.w.purchases(c.M.purchases.length)} ${c.w.since(c.M.since)}.`, `${c.w.purchases(c.M.purchases.length)} ${c.w.since(c.M.since)}.`))}<div class="strip-host"></div><a class="btn" href="#home">${c.t('See it on Home', 'Ver no Início')}</a></div>`;
  if (c.arg === 'unread') return `<div class="calm">${stateHTML(c.t('This file is not a backup.', 'Este ficheiro não é uma cópia de segurança.'), c.t('Nothing here has changed.', 'Aqui nada mudou.'), false)}<p class="lead-p">${c.t(`A backup's name begins with ${fileName(c).replace(/-\d{4}.*?</, '<')} and ends in .json. A file from an exchange is imported instead.`, `O nome de uma cópia de segurança começa por ${fileName(c).replace(/-\d{4}.*?</, '<')} e acaba em .json. O ficheiro de uma corretora importa-se.`)}</p>${drop(c.t('Try another one', 'Tentar com outro'))}<a class="link is-small" href="${c.href('import')}">${c.w.import}</a></div>`;
  if (c.arg === 'review') {
    const f = inFile(c), here = nowRows(c);
    return `<div class="calm"><h2>${c.t(`A backup of ${c.f.date(f.day)}`, `Uma cópia de ${c.f.date(f.day)}`)}</h2>
      ${facts([[c.t('In the file', 'No ficheiro'), recordCounts(c, f.rows)], [c.t('On this device', 'Neste dispositivo'), here.length ? recordCounts(c, here) : c.t('nothing yet', 'ainda nada')]])}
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
function exportHTML(c) {
  if (c.M.empty) return `<div class="calm"><p>${c.w.empty}</p></div>`;
  const years = [...new Set(nowRows(c).map((r) => r.date.slice(0, 4)))].reverse(), on = own.exportYear && years.includes(own.exportYear) ? own.exportYear : '', rows = nowRows(c).filter((r) => !on || r.date.startsWith(on));
  const kind = (r) => ({ buy: c.w.bought, sell: c.w.sold, move: c.w.moved })[r.type];
  return `<div class="calm is-wide"><p class="lead-p">${c.t('Every purchase, sale and transfer as a table, for a spreadsheet or for whoever does your accounts.', 'Todas as compras, vendas e transferências numa tabela, para uma folha de cálculo ou para quem te trata das contas.')}</p>
    <div class="field-row"><label for="export-year">${c.t('Which years', 'Que anos')}</label>${pickHTML('export-year', [['', c.t('All of them', 'Todos')], ...years.map((y) => [y, y])], on)}</div>
    <div class="paper"><table class="t"><caption class="vh">${c.t('The first rows of the file', 'As primeiras linhas do ficheiro')}</caption><thead><tr>${c.t(['Date', 'Entry', 'Coin', 'Units', 'EUR'], ['Data', 'Tipo', 'Moeda', 'Unidades', 'EUR']).map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 5).map((r) => `<tr><td>${r.date}</td><td>${kind(r)}</td><td>${r.coin}</td><td>${c.amt(c.f.units(r.units, ''))}</td><td>${r.cents ? c.amt(c.f.money(r.cents).replace(/[€\s]/g, '')) : ''}</td></tr>`).join('')}</tbody></table>${rows.length > 5 ? `<p class="quiet">${c.t(`and ${rows.length - 5} more rows, with the place, the price and the days held`, `e mais ${rows.length - 5} linhas, com o sítio, o preço e a idade em dias`)}</p>` : ''}</div>
    <button type="button" class="btn" data-do="export">${c.t(`Export ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`, `Exportar ${rows.length} ${rows.length === 1 ? 'linha' : 'linhas'}`)}</button>
    <p class="quiet">${c.t('A table is for reading elsewhere. To bring your record back one day, make a backup.', 'Uma tabela serve para ler noutro lado. Para um dia recuperares o registo, faz uma cópia de segurança.')}</p></div>`;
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
  /* what differs is heavier than what agrees */
  const line = (name, r, o) => `<div><dt>${name}</dt>${[[c.f.date(r.date, { short: true }), r.date !== o.date], [c.amt(c.f.units(r.units, r.coin)), r.units !== o.units], [c.amt(c.f.money(r.cents)), r.cents !== o.cents]].map(([v, other]) => `<dd class="t${other ? ' is-other' : ''}">${v}</dd>`).join('')}</div>`;
  const list = [
    ...same.map((m) => { const mine = { ...m.was, cents: m.was.paid }; return `<p>${c.t('Is this one you already have?', 'É uma que já tens?')}</p><dl class="twice">${line(c.t('In the file', 'No ficheiro'), m, mine)}${line(c.t('In your record', 'No teu registo'), mine, m)}</dl>
        ${answers('same', m.id, c.t('Is this one you already have?', 'É uma que já tens?'), own.same[m.id], [['yes', c.t('Yes, the same one', 'Sim, é a mesma'), c.t('The file’s figures take the place of yours.', 'Os números do ficheiro ficam no lugar dos teus.')], ['no', c.t('No, another one', 'Não, é outra'), c.t('It is added.', 'É adicionada.')]])}<p class="quiet" data-same-say="${m.id}"></p>`; }),
    c.state === 'place' && `<p>${c.t('Is “Kraken Pro” in your record the same place as Kraken?', 'No teu registo, «Kraken Pro» é o mesmo sítio que Kraken?')}</p><p class="quiet">${c.t('A sale takes the oldest purchases of its own place.', 'Uma venda tira as compras mais antigas do próprio sítio.')}</p>
        ${answers('place', '', c.t('The same place', 'O mesmo sítio'), own.place, [['yes', c.t('Yes', 'Sim')], ['no', c.t('No', 'Não')]])}<p class="quiet" data-place-say></p>`,
    `<p>${c.t(`On ${c.f.date(f.out.date)}, ${c.amt(c.f.about(f.out.units, 'BTC'))} left Kraken. Where did it go?`, `A ${c.f.date(f.out.date)} saíram ${c.amt(c.f.about(f.out.units, 'BTC'))} da Kraken. Para onde foram?`)}</p>
        ${answers('went', '', c.t('Where it went', 'Para onde foi'), own.went, [['mine', c.t('To a wallet of mine', 'Para uma carteira minha')], ['sold', c.t('I sold it', 'Vendi')], ['later', later]])}<p class="quiet" data-went-say></p>`,
  ].filter(Boolean);
  const title = list.length === 1 ? c.t('One question', 'Uma pergunta') : `${Cap(count(c, list.length))} ${c.t('questions', 'perguntas')}`;
  return `<section class="ask-one" aria-labelledby="h-ask"><h2 id="h-ask">${title}</h2>${list.length === 1 ? list[0] : list.map((q) => `<div class="ask-each">${q}</div>`).join('')}</section>`;
}
/** Every reason a row can be left out, with what can be done about it. A real file has two or three of them; the address shows them all, so that each has its words. */
const REASONS = (c) => [
  [41, c.t('41 rows of money alone, such as deposits. They buy nothing by themselves.', '41 linhas só de dinheiro, como depósitos. Por si, não compram nada.')],
  [6, c.t('6 moves between accounts at Kraken. The coins never left it.', '6 mudanças entre contas na Kraken. As moedas não saíram de lá.')],
  [3, c.t('3 purchases in dollars. The record is in euros and converts nothing. Type them in with what they cost you in euros.', '3 compras em dólares. O registo é em euros e não converte nada. Escreve-as com o que te custaram em euros.')],
  [2, c.t('2 rows of FLOKI, a coin with no price here. The record cannot value it.', '2 linhas de FLOKI, uma moeda sem preço aqui. O registo não consegue dizer quanto vale.')],
  [12, c.t('12 rewards paid in coins. They were not bought, so they are not purchases.', '12 recompensas pagas em moedas. Não foram compradas, por isso não são compras.')],
  [2, c.t('2 arrivals of coins from elsewhere. If you bought them, add each purchase with its own day.', '2 entradas de moedas vindas de outro sítio. Se as compraste, adiciona cada compra com o seu dia.')],
  [1, c.t('1 swap of one coin for another, with no value in euros. Write it down as a sale and a purchase.', '1 troca de uma moeda por outra, sem o valor em euros. Escreve-a como uma venda e uma compra.')],
  [1, c.t('1 sale of more than the record had at Kraken. Add the purchases that are missing, then import the file again.', '1 venda de mais do que o registo tinha na Kraken. Adiciona as compras que faltam e importa o ficheiro outra vez.')],
  [2, c.t('2 rows of a purchase and its cancellation. One undoes the other.', '2 linhas de uma compra e do seu cancelamento. Uma anula a outra.')],
  [1, c.t('1 cancellation of a purchase that is not in this file. If your record has that purchase, delete it there.', '1 cancelamento de uma compra que não está neste ficheiro. Se o teu registo tem essa compra, apaga-a lá.')],
  [4, c.t('4 credits in money, such as a bonus. They bought no coin.', '4 créditos em dinheiro, como um bónus. Não compraram nenhuma moeda.')],
  [8, c.t('8 rows of other things, such as shares. The record is for crypto alone.', '8 linhas de outras coisas, como ações. O registo é só para cripto.')],
  [3, c.t('3 lines that could not be read: 17, 204, and 205. Look at them in the file, and type in what is missing.', '3 linhas que não foi possível ler: 17, 204 e 205. Vê-as no ficheiro e escreve o que faltar.')],
];
function importHTML(c) {
  const f = sampleFile(c), step = importStep(c);
  if (c.arg === 'done' && own.imported) { const { n, same = 0 } = own.imported, took = same && c.t(`${Cap(count(c, same))} ${same === 1 ? 'purchase now has' : 'purchases now have'} the file’s figures.`, `${Cap(count(c, same))} ${same === 1 ? 'compra ficou' : 'compras ficaram'} com os números do ficheiro.`); return `<div class="calm is-wide">${stateHTML(!n ? took : c.t(`${Cap(count(c, n))} ${n === 1 ? 'purchase' : 'purchases'} added.`, `${Cap(count(c, n))} ${n === 1 ? 'compra adicionada' : 'compras adicionadas'}.`), countOf(c, c.M))}<div class="strip-host"></div>${n ? `<p class="lead-p">${c.t('Each one went to its own day, with the shade of its age.', 'Cada uma foi para o seu dia, no tom da sua idade.')}${took ? ` ${took}` : ''}</p>` : ''}
      <div class="calm-row"><a class="btn" href="#home">${c.t('See it on Home', 'Ver no Início')}</a><button type="button" class="btn is-plain" data-do="import-undo">${c.t('Undo this import', 'Anular esta importação')}</button></div>${own.went === 'sold' && own.loose.has(c.person) ? `<p><a href="${c.href('sale')}" data-sold>${c.t('Write down the sale from the file', 'Escrever a venda que está no ficheiro')}</a></p>` : ''}<a class="link is-small" href="${c.href('backup')}">${c.t('A good moment for a backup', 'Bom momento para uma cópia de segurança')}</a></div>`; }
  const drop = `<button type="button" class="drop" data-do="import-open"><b>${c.t('Choose a file', 'Escolher um ficheiro')}</b><span>${c.t('CSV or ZIP, or drop it here', 'CSV ou ZIP, ou larga-o aqui')}</span></button>`;
  if (step === 'unread') return `<div class="calm is-wide">${stateHTML(c.t('This file could not be read.', 'Não foi possível ler este ficheiro.'), c.t('Your record has not changed.', 'O teu registo não mudou.'), false)}<p class="lead-p">${c.t('It looks like Kraken’s Trades export. The one that works is called Ledgers: it has the fees and the withdrawals too.', 'Parece a exportação Trades da Kraken. A que funciona chama-se Ledgers: também tem as comissões e os levantamentos.')}</p>${drop}${howHTML(c)}</div>`;
  if (step === 'review') {
    if (!f.fresh.length || c.state === 'nothing') return `<div class="calm is-wide">${stateHTML(c.t('Everything in this file is already in your record.', 'Tudo o que está neste ficheiro já está no teu registo.'), c.t('Nothing was added twice.', 'Nada entrou duas vezes.'))}<a class="btn" href="#home">${c.t('Back to Home', 'Voltar ao Início')}</a></div>`;
    const row = (r) => `<li><label class="tickrow"><input type="checkbox" data-row="${r.id}" checked><span class="tick-box">${icon('check', 18, 2.6)}</span><span class="tick-in"><b>${c.f.date(r.date, { short: true })}</b><span>${POC.name[r.coin]}</span><b class="t">${c.amt(c.f.money(r.cents))}</b><span class="t quiet">${c.amt(c.f.units(r.units, r.coin))}</span></span></label></li>`;
    const fold = (title, n, body, open) => `<details class="fold"${open ? ' open' : ''}><summary><b>${title}</b><span class="quiet">${c.f.count(n)}</span>${icon('down', 20)}</summary>${body}</details>`;
    const old = f.already.length - matchesOf(c).length;
    return `<div class="calm is-wide review"><p class="lead-p"><span class="file">kraken_ledgers.csv</span><br>${c.t(`A Kraken ledger, from ${c.f.date(f.fresh[0].date)} to ${c.f.date(f.to)}.`, `Um ficheiro Ledgers da Kraken, de ${c.f.date(f.fresh[0].date)} a ${c.f.date(f.to)}.`)}</p>
      <div class="strip-host"></div><p class="key">${c.t('Pale stripes are what this file would add.', 'As riscas claras são o que este ficheiro acrescenta.')}</p>
      ${asksHTML(c, f)}
      <section aria-labelledby="h-new"><h2 id="h-new">${c.t('New', 'Novas')} <span class="quiet">${c.w.purchases(f.fresh.length)}</span></h2><ul class="ticks is-list">${f.fresh.map(row).join('')}</ul></section>
      ${old ? fold(c.t('Already in your record', 'Já no teu registo'), old, `<p class="quiet">${c.t('Same day, coin, amount and units. They are not added again.', 'O mesmo dia, moeda, montante e unidades. Não entram outra vez.')}</p>`) : ''}
      ${c.state === 'leftout' ? fold(c.t('Left out', 'Ficam de fora'), REASONS(c).reduce((n, [k]) => n + k, 0), `<ul class="reasons">${REASONS(c).map(([, say]) => `<li>${say}</li>`).join('')}</ul>`, true) : fold(c.t('Left out', 'Ficam de fora'), f.money + 1, `<p class="quiet">${c.t(`${f.money} deposits of euros, which buy nothing by themselves, and one staking reward, which this record does not keep yet.`, `${f.money} depósitos em euros, que por si não compram nada, e uma recompensa de staking, que este registo ainda não guarda.`)}</p>`)}
      <div class="dock is-page"><button type="button" class="btn" data-do="import"></button></div></div>`;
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
    for (const p of $$('[data-same-say]', root)) p.textContent = own.same[p.dataset.sameSay] ? '' : c.t('Until you say, nothing is done with it.', 'Enquanto não disseres, nada acontece com ela.');
    for (const b of $$('[data-place]', root)) b.setAttribute('aria-pressed', b.dataset.place === own.place);
    if ($('[data-place-say]', root)) $('[data-place-say]', root).textContent = { yes: c.t('In your record, “Kraken Pro” becomes Kraken.', 'No teu registo, «Kraken Pro» passa a Kraken.'), no: c.t('They stay two places.', 'Ficam dois sítios.') }[own.place] ?? c.t('Until you say, they stay two places.', 'Enquanto não disseres, ficam dois sítios.');
    for (const b of $$('[data-went]', root)) b.setAttribute('aria-pressed', b.dataset.went === own.went);
    says.textContent = own.went === 'mine' ? c.t('Written down as a transfer to your hardware wallet. It is not a sale.', 'Fica escrito como transferência para a tua carteira física. Não é uma venda.') : own.went === 'sold' ? c.t('After the import you write down what you got for it.', 'Depois da importação escreves quanto recebeste.') : c.t('It stays marked in Transactions until you say.', 'Fica assinalada nas Transações até dizeres.');
  };
  root.addEventListener('change', (e) => { const id = e.target.dataset?.row; if (!id) return; if (e.target.checked) out.delete(id); else out.add(id); show(); });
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
  $('[data-ask-keep]', root)?.addEventListener('click', () => { keepOf(c).promise = 'yes'; const box = $('[data-keep]', root); box.innerHTML = `<p role="status" tabindex="-1">${icon('check', 20, 2.2)}<span>${promiseSays(c)}</span></p>`; $('p', box).focus(); });
}
function promiseSays(c) {
  if (c.device === 'installed') return c.t('The app on this iPhone keeps its own record. Safari does not clear it.', 'A aplicação neste iPhone guarda o seu próprio registo. O Safari não o apaga.');
  if (c.device === 'iphone') return c.t('You are in Safari, which may clear what a website keeps. Install the app, or keep a backup.', 'Estás no Safari, que pode apagar o que um site guarda. Instala a aplicação, ou guarda uma cópia.');
  return { yes: c.t('The browser has agreed not to clear this by itself.', 'O navegador aceitou não apagar isto por iniciativa própria.'), no: c.t('The browser did not agree. It may clear this if space runs out, so keep a backup.', 'O navegador não aceitou. Pode apagar isto se faltar espaço, por isso guarda uma cópia.'), '': c.t('The browser has not been asked yet.', 'Ainda não se pediu nada ao navegador.') }[{ asked: '', agreed: 'yes', declined: 'no' }[c.state] ?? keepOf(c).promise];
}

/* what the buttons on these pages do */
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-do]'), c = shown;
  if (!b) return;
  const what = b.dataset.do;
  if (what === 'backup') { keepOf(c).backup = { date: c.M.today, n: nowRows(c).length }; if (c.arg === 'done') toast(c.t('Saved again.', 'Guardada outra vez.')); else POC.app.go('backup', 'done'); }
  if (what === 'restore-open') POC.app.go('restore', 'review');
  if (what === 'restore') {
    const f = inFile(c);
    if (c.M.empty) POC.app.set({ person: 'steady', day: 'ordinary', screen: 'restore', arg: 'done' });
    else { const keep = new Set(f.rows.map((r) => r.id)), undo = POC.app.commit(({ list, gone }) => { for (const r of nowRows(c)) if (!keep.has(r.id)) gone.add(r.id); }); POC.app.go('restore', 'done'); if (undo) toast(c.t('Replaced. What was here is in a file, too.', 'Substituído. O que aqui estava também ficou num ficheiro.'), undo); }
  }
  if (what === 'import-open') { Object.assign(own, { went: 'later', same: {}, place: '' }); POC.app.go('import', 'review'); }
  if (what === 'import-undo') { own.imported?.undo(); own.imported = null; own.loose.delete(c.person); POC.app.go('home'); toast(c.t('Import undone. Your record is as it was.', 'Importação anulada. O registo está como estava.')); }
  if (what === 'export') toast(c.t('The table is in your downloads.', 'A tabela está nos ficheiros descarregados.'));
  if (what === 'picture') toast(c.t('The picture is in your downloads.', 'A imagem está nos ficheiros descarregados.'));
});
document.addEventListener('change', (e) => { if (e.target.id === 'export-year') { own.exportYear = e.target.value; repaint('#export-year'); } });
