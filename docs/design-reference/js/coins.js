/* The search for a coin. The catalogue holds about 100 of them (packages/content/coins.json, ADR-0052), too many for a plain list: the field
   Coin looks like the other fields and opens a panel, which is the whole window on a phone and lies over the form on a desktop. A <dialog>, so
   that Escape closes the panel and not the form under it, the rest is out of reach meanwhile, and the focus goes back to the field. */
/* some forty of them, as the catalogue spells them. Pepe is in the catalogue and left out here: it is the name that nocoin looks for */
const CATALOGUE = Object.entries({
  AAVE: 'Aave', ADA: 'Cardano', ALGO: 'Algorand', APT: 'Aptos', ARB: 'Arbitrum', ATOM: 'Cosmos', AVAX: 'Avalanche', BCH: 'Bitcoin Cash', BNB: 'BNB', CRO: 'Cronos', DASH: 'Dash', DOGE: 'Dogecoin', DOT: 'Polkadot', ENA: 'Ethena',
  ETC: 'Ethereum Classic', FET: 'Artificial Superintelligence Alliance', FIL: 'Filecoin', GRT: 'The Graph', HBAR: 'Hedera', HYPE: 'Hyperliquid', ICP: 'Internet Computer', INJ: 'Injective', KAS: 'Kaspa', LDO: 'Lido DAO', LINK: 'Chainlink', LTC: 'Litecoin',
  NEAR: 'NEAR', ONDO: 'Ondo', OP: 'Optimism', POL: 'Polygon', RENDER: 'Render', SHIB: 'Shiba Inu', SOL: 'Solana', STX: 'Stacks', SUI: 'Sui', TAO: 'Bittensor', TON: 'Toncoin', TRX: 'TRON', UNI: 'Uniswap', VET: 'VeChain', XLM: 'Stellar', XMR: 'Monero',
  XRP: 'XRP', XTZ: 'Tezos', ZEC: 'Zcash', ...POC.name,
}).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
/* a coin answers to its name, its letters, and the other name people give it */
const ALIAS = { ETH: 'ethereum' };
function coinsLike(typed) {
  const q = plainText(typed.trim()), of = (k) => [plainText(k.name), k.id.toLowerCase(), ...(ALIAS[k.id] ? [ALIAS[k.id]] : [])];
  const found = CATALOGUE.filter((k) => of(k).some((w) => w.includes(q))), first = (k) => of(k).some((w) => w.startsWith(q));
  return [...found.filter(first), ...found.filter((k) => !first(k))];
}

/** The field, as it stands in the sentence: a button that looks as the list did, and the value that the form reads. */
const coinField = (c, on) => `<div class="input is-pick"><button type="button" id="coin-pick" aria-haspopup="dialog" aria-label="${c.w.coin}: ${POC.name[on]}"><span>${POC.name[on]}</span></button><input type="hidden" name="coin" value="${on}">${icon('down', 20, 2)}</div>`;

/** Opens the panel from the field. Gives back what takes it away when the screen is drawn again. */
function mountCoins(c, form, held) {
  const pick = $('#coin-pick', form), value = $('[name="coin"]', form);
  value.addEventListener('input', () => { $('span', pick).textContent = POC.name[value.value]; pick.setAttribute('aria-label', `${c.w.coin}: ${POC.name[value.value]}`); });
  let stop = () => {};
  const open = (typed = '') => {
    const box = document.createElement('dialog');
    box.className = 'coins is-page';
    box.tabIndex = -1;
    box.setAttribute('aria-labelledby', 'h-coins');
    box.innerHTML = `<header class="sheet-top"><h2 class="title" id="h-coins">${c.w.coin}</h2><button type="button" class="icon-btn" data-close aria-label="${c.w.close}">${icon('close')}</button></header>
      <div class="coins-find"><div class="input is-find">${icon('find', 20, 2)}<input type="text" inputmode="search" enterkeyhint="done" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="coin-list" aria-label="${c.t('Search by name or symbol', 'Procurar pelo nome ou pelo símbolo')}" placeholder="${c.t('Name or symbol', 'Nome ou símbolo')}"></div></div>
      <div class="coins-in"><p role="status"></p><div id="coin-list" role="listbox" aria-label="${c.t('Coins', 'Moedas')}"></div>
      <p class="coins-missing"><b>${c.t('Missing a coin?', 'Falta uma moeda?')}</b> ${c.t('The list has the larger coins that Kraken, Bitstamp or Coinbase trade for euros or dollars.', 'A lista tem as maiores moedas que a Kraken, a Bitstamp ou a Coinbase trocam por euros ou dólares.')} <span class="coins-ask"><a class="link is-in" href="mailto:">${c.t('Ask for one by email', 'Pedir uma por email')}</a> <span class="blank-name">[${c.t(...LEGAL.blanks.email)}]</span></span></p></div>`;
    const input = $('input', box), list = $('#coin-list', box), said = $('[role="status"]', box);
    let on = -1;
    const rows = () => $$('[role="option"]', list);
    const row = (k) => `<div class="coin-row" role="option" data-id="${k.id}" aria-selected="${k.id === value.value}"><span>${k.name}</span>${k.id === value.value ? icon('check', 20, 2) : ''}<span class="letters">${k.id}</span></div>`;
    const group = (id, title, all) => `<div role="group" aria-labelledby="${id}"><p class="coins-head" id="${id}">${title}</p>${all.map(row).join('')}</div>`;
    const step = (i) => {
      const all = rows();
      all[on]?.classList.remove('is-on');
      on = all.length ? within(i, 0, all.length - 1) : -1;
      if (i < 0) on = -1;
      if (on < 0) { input.removeAttribute('aria-activedescendant'); return; }
      all[on].classList.add('is-on');
      input.setAttribute('aria-activedescendant', all[on].id);
      all[on].scrollIntoView({ block: 'nearest' });
    };
    const look = () => {
      const q = input.value.trim(), found = q ? coinsLike(q) : CATALOGUE, mine = CATALOGUE.filter((k) => held.includes(k.id));
      list.innerHTML = q || !mine.length ? found.map(row).join('') : group('g-mine', c.t('In your record', 'No teu registo'), mine) + group('g-all', c.t('All coins', 'Todas as moedas'), found);
      rows().forEach((r, i) => (r.id = 'coin-' + i));
      list.hidden = !found.length;
      /* one line for both: what an eye sees when nothing is found, and the count an ear would miss while something is */
      said.className = found.length ? 'vh' : 'coins-none';
      said.textContent = found.length ? c.t(`${found.length} ${found.length === 1 ? 'coin' : 'coins'}`, `${found.length} ${found.length === 1 ? 'moeda' : 'moedas'}`) : c.t(`There is no coin called “${q}” here, so it cannot be written down.`, `Não há aqui nenhuma moeda chamada «${q}», por isso não a podes registar.`);
      $('.coins-in', box).scrollTop = 0;
      on = -1;
      /* Enter takes the first of what was found; with nothing typed it takes nothing that was not walked to */
      step(q ? 0 : -1);
    };
    const take = (id) => {
      box.close();
      /* only the coins in the sample have prices here */
      if (!POC.name[id]) { const b = Object.assign(document.createElement('button'), { hidden: true }); b.dataset.act = 'notdrawn'; document.body.append(b); b.click(); b.remove(); return; }
      if (id === value.value) return;
      value.value = id;
      value.dispatchEvent(new Event('input', { bubbles: true }));
    };
    input.addEventListener('input', look);
    input.addEventListener('keydown', (e) => {
      const to = { ArrowDown: on + 1, ArrowUp: Math.max(0, on - 1), PageDown: on + 8, PageUp: Math.max(0, on - 8) }[e.key];
      if (to !== undefined) { e.preventDefault(); step(to); } else if (e.key === 'Enter') { e.preventDefault(); if (on >= 0) take(rows()[on].dataset.id); }
    });
    /* a tap on a row must not take the focus out of the search before the row is chosen */
    list.addEventListener('mousedown', (e) => e.preventDefault());
    box.addEventListener('click', (e) => { const r = e.target.closest('.coin-row'); if (r) take(r.dataset.id); else if (e.target === box || e.target.closest('[data-close]')) box.close(); });
    /* the event comes a moment after the panel has gone, when another may already be open */
    box.addEventListener('close', () => { box.remove(); if (!$('dialog.coins')) pick.focus({ preventScroll: true }); });
    stop = () => box.remove();
    document.body.append(box);
    input.value = typed;
    look();
    box.showModal();
    /* under a finger the keyboard would cover half of the list, and the coins somebody has stand at its top: it comes with a tap on the search */
    if (matchMedia('(pointer: coarse)').matches) box.focus(); else input.focus();
  };
  pick.addEventListener('click', () => open());
  if (c.state === 'coins') open(); else if (c.state === 'nocoin') open('pepe');
  return { destroy: () => stop() };
}
