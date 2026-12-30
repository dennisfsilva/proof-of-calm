/* What a hand can do. It has no look.
   State (person, day, country, language, theme, hidden amounts, screen), the address, the switch at the edge, the Add form's
   arithmetic and the purchases saved in the page.
   Needs data.js and core.js first. Start with POC.app.start(render); render(ctx) puts the whole page on screen. */
(function (root) {
  'use strict';
  const P = root.POC;
  const doc = document;
  /* Safari's engine died on the browser's own transition between screens (WebKit 27.2 in tests: every time from the landing page
     to Home). Every browser on an iPhone is that engine, so there whoever asks for it finds nothing and the screens simply change. */
  if (/^Apple/.test(root.navigator.vendor)) Object.defineProperty(doc, 'startViewTransition', { value: undefined, configurable: true });
  const CHOICES = {
    person: ['new', 'steady', 'monthly', 'long', 'many', 'mixed', 'sold', 'large', 'none'],
    day: ['birthday', 'ordinary', 'down', 'down2'],
    /* xx is any other country; none is a device that suggests nothing */
    country: ['pt', 'es', 'fr', 'de', 'ie', 'it', 'nl', 'us', 'xx', 'none'],
    lang: ['en', 'pt'],
    theme: ['auto', 'light', 'dark'],
    hide: ['', '1'],
    device: ['other', 'iphone', 'installed'],
    sample: ['', '1'],
    app: ['open', 'soon'],
  };
  /* What a screen looks like when something is not as usual: value, name in the switch, the screen it is drawn on, what else it needs.
     A value that nobody has drawn yet shows the approved screen. */
  const STATES = {
    'Every page': [
      ['aside', 'Entries that could not be read', 'home'],
      ['aside1', 'One entry that could not be read', 'home'],
      ['ready', 'A new version is ready', 'home'],
      ['trial', 'A test version', 'home'],
      ['newer', 'Saved by a newer version', 'home'],
      ['shut', 'The record does not open', 'home'],
      ['unloaded', 'A page that did not load', 'holdings'],
      ['refused', 'A browser that keeps nothing', 'first', { person: 'none' }],
    ],
    'Home and the chart': [
      ['older', 'An older close', 'home'],
      ['noprices', 'No prices yet', 'home'],
      ['missing', 'One coin without a price', 'home'],
      ['rulechange', 'The rule changed', 'home'],
    ],
    'Purchase, sale, transfer': [
      ['coins', 'The search for a coin', 'add'],
      ['nocoin', 'A coin that is not here', 'add'],
      ['nocost', 'A purchase of unknown cost', 'add'],
      ['note', 'With a note', 'add'],
      ['early', 'Before the first price', 'add'],
      ['full', 'No room to save', 'add'],
      ['few', 'A place that held too little', 'sale'],
      ['needs', 'A later sale needs it', 'sale/s1', { person: 'steady' }],
      ['gone', 'Deleted in another tab', 'edit/p1'],
    ],
    'A purchase, Plan, Settings': [
      ['draft', 'A draft law, in Germany (Plan too)', 'purchase/p1', { country: 'de' }],
      ['review', 'The rule is being checked', 'purchase/p1'],
      ['waiting', 'A year whose close is not out', 'purchase/p1'],
      ['oldplan', 'An older plan of several coins', 'plan'],
      ['currency', 'A country with another currency', 'settings'],
      ['moved', 'The country moved a figure', 'settings', { person: 'long' }],
      ['asked', 'Storage: the browser is asked', 'settings'],
      ['agreed', 'Storage: it agreed', 'settings'],
      ['declined', 'Storage: it declined', 'settings'],
    ],
    Files: [
      ['match', 'Is it one you have?', 'import'],
      ['place', 'Is it the same place?', 'import'],
      ['where', 'Where did it go?', 'import'],
      ['leftout', 'What was left out', 'import'],
      ['wrong', 'The wrong file', 'import'],
      ['nothing', 'Nothing new in the file', 'import'],
      ['both', 'Entries on both sides', 'restore'],
      ['taxyear', 'For one tax year', 'export'],
      ['entry', 'In the calendar', 'calendar'],
    ],
  };
  const stateOf = Object.fromEntries(Object.values(STATES).flat().map(([v, , to, also]) => [v, { to, also }]));
  CHOICES.state = ['', ...Object.keys(stateOf)];
  /* What the country's profile says of the time a purchase is held (packages/content/jurisdictions, holdingRule): Portugal counts 365
     days, Germany and the United States more than a year, the other five have no such rule; nobody has checked another country's. */
  const RULES = { pt: 'days', de: 'year', us: 'year-lower', es: 'none', fr: 'none', ie: 'none', it: 'none', nl: 'none', xx: 'unknown', none: 'unknown' };
  const SCREENS = ['landing', 'first', 'home', 'holdings', 'purchase', 'chart', 'marks', 'add', 'transactions', 'plan', 'settings', 'strip', 'coin', 'entry', 'edit', 'sale', 'transfer', 'planedit', 'calendar', 'import', 'export', 'backup', 'restore', 'move', 'install', 'help', 'about', 'keys', 'month', 'year', 'pricing', 'keep', 'guide', 'answer', 'terms', 'privacy', 'risk', 'cookies', 'contact', 'uk', 'offline', 'notfound', 'icons', 'share'];
  /** The pages of the site, which anyone can open without a record. Nobody's sample is being looked at there, and the app's keys are not theirs. */
  const PUBLIC = ['landing', 'pricing', 'keep', 'guide', 'answer', 'terms', 'privacy', 'risk', 'cookies', 'contact', 'uk', 'offline', 'notfound', 'icons', 'share'];
  const state = { person: 'steady', day: 'ordinary', country: 'pt', lang: 'en', theme: 'auto', hide: '', device: 'other', sample: '', app: 'open', state: '', screen: 'landing', arg: '' };
  const extra = Object.fromEntries(CHOICES.person.map((k) => [k, []]));
  /* what was changed or deleted in the page, and a plan that was set in it, for each person */
  const over = Object.fromEntries(Object.keys(extra).map((k) => [k, { patch: {}, gone: new Set(), plan: undefined }]));
  /* the oldest purchase of `mixed` was bought where coins are sold; the hardware wallet, where kit/core.js puts it, sells none */
  over.mixed.patch.p1 = { place: 'Bitstamp' };
  let version = 0;
  let render = null;
  let soft = false;
  let cache = { key: '', M: null };
  let count = 0;

  const pick = (o) => {
    const out = {};
    for (const k of Object.keys(CHOICES)) if (o[k] !== undefined && o[k] !== null && CHOICES[k].includes(String(o[k]))) out[k] = String(o[k]);
    return out;
  };
  /** "#purchase/p12?person=long&day=down" */
  const read = (hash) => {
    const [path, query = ''] = String(hash).replace(/^#/, '').split('?');
    const [screen, ...rest] = path.split('/');
    const out = pick(Object.fromEntries(new URLSearchParams(query)));
    if (SCREENS.includes(screen)) {
      out.screen = screen;
      out.arg = decodeURIComponent(rest.join('/'));
    }
    return out;
  };

  /* state=early on the chart: a record with a coin that is older than its first price. No other state and no other person has it */
  const OLD_ETHER = { type: 'buy', id: 'x0', date: '2015-08-01', coin: 'ETH', cents: 500, units: 4e8, place: null };
  const isEarly = (person = state.person) => person === 'long' && state.state === 'early' && state.screen === 'chart';
  const extraOf = (person = state.person) => (isEarly(person) ? [OLD_ETHER, ...extra[person]] : extra[person]);

  const model = (person = state.person, day = state.day) => {
    const key = [person, day, version, isEarly(person)].join('|');
    if (cache.key !== key) cache = { key, M: P.model(person, day, extraOf(person), over[person]) };
    return cache.M;
  };
  /** The record of one coin alone. */
  const coinModel = (coin) => P.model(state.person, state.day, extraOf(), { ...over[state.person], only: coin });
  /** The record as it stood at the close of a day in the past. */
  const modelAt = (date) => P.model(state.person, state.day, extraOf(), { ...over[state.person], today: date, asOf: date });
  /** The record read in another way: { asOf } for an older close, { today } for another day, { only } for one coin. */
  const modelWith = (o) => P.model(state.person, state.day, extraOf(), { ...over[state.person], ...o });
  const rows = () => P.rowsOf(state.person, state.day, extraOf(), over[state.person]);
  /** Tries a record with other rows and gives it back, or null when it no longer adds up: a sale of what is not there. */
  const attempt = (change) => {
    const o = { ...over[state.person], patch: { ...over[state.person].patch }, gone: new Set(over[state.person].gone) }, list = [...extra[state.person]];
    try { change({ list, patch: o.patch, gone: o.gone }); return P.model(state.person, state.day, list, o); } catch { return null; }
  };
  /** Does it for good, and gives back the way to undo it. */
  const commit = (change) => {
    const p = state.person, was = { list: [...extra[p]], patch: { ...over[p].patch }, gone: new Set(over[p].gone), plan: over[p].plan };
    if (!attempt(change)) return null;
    change({ list: extra[p], patch: over[p].patch, gone: over[p].gone });
    version++;
    return () => { extra[p].splice(0, extra[p].length, ...was.list); Object.assign(over[p], { patch: was.patch, gone: was.gone, plan: was.plan }); version++; };
  };
  const setPlan = (plan) => { const o = over[state.person], was = o.plan; o.plan = plan; version++; return () => { o.plan = was; version++; }; };

  function about(u, coin, lang) {
    const x = u / 1e8;
    const digits = x >= 1 ? Math.max(0, 4 - String(Math.floor(x)).length) : x === 0 ? 0 : Math.min(8, Math.max(4, Math.ceil(-Math.log10(x)) + 2));
    const [whole, coinPart] = P.f.units(u, coin, lang, digits).split('\u00a0' + coin);
    const mark = lang === 'pt' ? ',' : '.';
    const short = whole.includes(mark) ? whole.replace(/0+$/, '').replace(/[.,]$/, '') : whole;
    return short + (coin ? '\u00a0' + coin : coinPart ?? '');
  }

  /* ---------- what a screen is given ---------- */
  function context(changed) {
    const lang = state.lang;
    const hidden = state.hide === '1';
    const t = (en, pt) => (lang === 'pt' ? pt : en);
    /* the same functions with the language filled in; the first argument is always the figure or the date */
    const said = {
      money: (c, o) => P.f.money(c, lang, o),
      pct: (x, o) => P.f.pct(x, lang, o),
      /** All eight decimals, for tables and a purchase's own page. */
      units: (u, coin, digits) => P.f.units(u, coin, lang, digits),
      /** Rounded for reading inside a sentence: 0.0771 BTC, 0.00136 BTC, 1.284 BTC. */
      about: (u, coin) => about(u, coin, lang),
      date: (d, o) => P.f.date(d, lang, o),
      month: (d, short) => P.f.month(d, lang, short),
      weekday: (d) => P.f.weekday(d, lang),
      held: (a, o) => P.f.held(a, lang, o),
      /** From a date to today, as people say it: 2 years, 10 months. */
      time: (from, to) => P.f.time(from, to ?? model().today, lang),
      count: (n) => P.f.count(n, lang),
      nth: (n) => P.f.nth(n, lang),
    };
    const mask = `<span class="amt" data-hidden><span class="vh">${t('amount hidden', 'montante oculto')}</span></span>`;
    return {
      ...state,
      hidden,
      changed,
      t,
      f: said,
      /** The shared words in this language: names, facts, the law. */
      w: P.words[lang],
      M: model(),
      /** Portugal has a holding period; Ireland has none, and there the subject does not exist. */
      rule: state.country === 'pt',
      /** 'days' (365 of them), 'year' (more than one, then no tax), 'year-lower' (then a lower rate), 'none' or 'unknown'. */
      ruleKind: RULES[state.country],
      /** Wrap every euro, unit and percentage of the person's in this: it leaves the page when amounts are hidden. */
      amt: (text, cls) => (hidden ? (/ (BTC|ETH)$/.test(String(text).replace(/\u00a0/g, ' ')) ? mask.replace('class="amt"', 'class="amt is-units"') : mask) : `<span class="amt${cls ? ' ' + cls : ''}">${text}</span>`),
      /** The same for SVG text and aria labels. */
      plain: (text) => (hidden ? t('amount hidden', 'montante oculto') : text),
      href: (screen, arg) => '#' + screen + (arg ? '/' + encodeURIComponent(arg) : ''),
      saved: extra[state.person].at(-1) ?? null,
      /** The full years a purchase has been held: [{n, date, units, value}]. */
      birthdaysOf: (p) => P.birthdaysOf(p, model()),
    };
  }

  function draw(changed) {
    const root_ = doc.documentElement;
    root_.lang = state.lang === 'pt' ? 'pt-PT' : 'en';
    if (state.theme === 'auto') root_.removeAttribute('data-theme');
    else root_.dataset.theme = state.theme;
    root_.toggleAttribute('data-hide', state.hide === '1');
    root_.dataset.screen = state.screen;
    root_.dataset.person = state.person;
    if (!render) return;
    /* the browser's own transition between two screens, where a version asks for it and the person has not asked for stillness */
    const move = soft && count > 0 && doc.startViewTransition && doc.visibilityState === 'visible' && !root.matchMedia('(prefers-reduced-motion: reduce)').matches && soft(changed, { ...state });
    if (!move) return paint(changed);
    const v = doc.startViewTransition(() => paint(changed));
    for (const x of [v.ready, v.finished]) x.catch(() => {});
  }
  function paint(changed) {
    const active = doc.activeElement;
    const key = active && active !== doc.body ? active.id || active.dataset.act || active.dataset.range : '';
    const y = root.scrollY;
    render(context(changed));
    if (changed.includes('screen')) {
      root.scrollTo(0, 0);
      const main = doc.querySelector('main, [role="main"]');
      if (main && count > 0) {
        main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      }
    } else {
      root.scrollTo(0, y);
      if (key) (doc.getElementById(key) || doc.querySelector(`[data-act="${key}"], [data-range="${key}"]`))?.focus({ preventScroll: true });
    }
    count++;
    paintSwitch();
    if (root.parent !== root) root.parent.postMessage({ pocState: { ...state } }, '*');
    doc.dispatchEvent(new CustomEvent('poc:drawn', { detail: changed }));
  }

  /** The first visit is always an empty record, and an empty record's Home is the first visit. */
  function settle() {
    const was = { screen: state.screen, person: state.person, sample: state.sample };
    if (state.screen === 'first') state.person = 'none';
    if (['first', 'install', ...PUBLIC].includes(state.screen)) state.sample = '';
    if (state.person === 'none' && (state.screen === 'first' || state.screen === 'home')) state.screen = extra.none.length ? 'home' : 'first';
    return Object.keys(was).filter((k) => was[k] !== state[k]);
  }
  function set(patch) {
    const changed = [];
    /* someone else's record cannot be a first visit: choosing a person there opens their Home */
    if (state.screen === 'first' && patch.person && patch.person !== 'none' && (patch.screen ?? 'first') === 'first') patch = { ...patch, screen: 'home', arg: '' };
    for (const [k, v] of Object.entries(patch)) {
      if (state[k] !== v) {
        state[k] = v;
        changed.push(k);
      }
    }
    for (const k of settle()) if (!changed.includes(k)) changed.push(k);
    /* another purchase, or another coin's holdings, is another screen */
    if (changed.includes('arg') && !changed.includes('screen')) changed.push('screen');
    if (changed.length) draw(changed);
    return changed;
  }
  const go = (screen, arg = '') => {
    const next = '#' + screen + (arg ? '/' + encodeURIComponent(arg) : '');
    if (location.hash === next) set({ screen, arg });
    else { mine = true; location.hash = next; }
  };
  let mine = false; // a change of address the app made itself, after a save for example, is never held back

  /* ---------- a click on anything that carries data-act ---------- */
  doc.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-act]');
    if (!el) return;
    const [verb, value] = el.dataset.act.split(':');
    if (verb === 'hide') set({ hide: state.hide === '1' ? '' : '1' });
    else if (verb === 'notdrawn') say(state.lang === 'pt' ? 'Esta parte não está desenhada nesta maquete.' : 'This part is not drawn in this mock-up.');
    else if (CHOICES[verb]?.includes(value)) set({ [verb]: value });
    else return;
    e.preventDefault();
  });

  /* ---------- Add purchase: the arithmetic behind the form ---------- */
  /** "1.234,56", "1,234.56", "100" and "100,5" all read as cents; anything else is null. */
  function toCents(text) {
    let s = String(text).replace(/[\s\u00a0\u202f€]/g, '');
    if (!s) return null;
    const last = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
    if (last >= 0) {
      const tail = s.slice(last + 1);
      const both = s.includes(',') && s.includes('.');
      const many = s.split(s[last]).length > 2;
      const thousands = !both && tail.length === 3 && (many || s.slice(0, last).replace(/\D/g, '') !== '0');
      s = thousands ? s.replace(/[.,]/g, '') : s.slice(0, last).replace(/[.,]/g, '') + '.' + tail;
    }
    return /^\d+(\.\d{0,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
  }
  /** Units typed by hand, with a point or a comma, to whole hundred-millionths. */
  function toUnits(text) {
    const s = String(text).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
    return /^\d*\.?\d{0,8}$/.test(s) && Number(s) > 0 ? Math.round(Number(s) * 1e8) : null;
  }
  const real = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && P.iso(P.t(s)) === s;

  /**
   * Wires a form with controls named coin (radio or select), date (type=date), amount, units and place.
   * on.change(draft) runs at once and after every change; on.saved(purchase, before) after Save, where `before` is
   * the record as it stood. Units follow the day's close until a hand types them. on.unknown() is true while the person does not
   * know what was paid, and on.early lets in a day before the first close: both ask for the units. on.closes is the day of the
   * last close when prices are late. A control named note is kept.
   */
  function adder(form, on) {
    const M0 = model();
    /* on.row: a purchase that is already in the record and is being changed */
    let typed = !!on.row && !on.row.estimate;
    const el = (n) => form.elements[n];
    // Amounts are hidden from whoever looks on: then the planned amount is not filled in either.
    if (state.hide && el('amount')) el('amount').value = '';
    const draft = () => {
      const coin = el('coin')?.value || 'BTC';
      const date = el('date')?.value || '';
      const cents = toCents(el('amount')?.value ?? '');
      const place = (el('place')?.value ?? '').trim();
      const errors = {};
      const T = (en, pt) => (state.lang === 'pt' ? pt : en);
      if (!real(date)) errors.date = T('Choose the day you bought it.', 'Escolhe o dia em que compraste.');
      else if (date > M0.today) errors.date = date > new Date().toLocaleDateString('sv') ? T('That day has not come yet.', 'Esse dia ainda não chegou.') : T('This sample ends on ' + P.f.date(M0.today, 'en') + '.', 'Este exemplo acaba a ' + P.f.date(M0.today, 'pt') + '.');
      else if (date < P.D.start && !on.early) errors.date = T('Prices here start on ' + P.f.date(P.D.start, 'en') + '.', 'Os preços aqui começam a ' + P.f.date(P.D.start, 'pt') + '.');
      const unknown = !!on.unknown?.();
      if (!unknown && (cents === null || cents <= 0)) errors.amount = T('Type what you paid, for example 100.', 'Escreve quanto pagaste, por exemplo 100.');
      const base = !errors.date && !errors.amount && !unknown && date >= P.D.start ? P.draft({ coin, date, euros: cents / 100, place }, on.closes ? P.addDays(on.closes, 1) : M0.today) : null;
      const asked = unknown || (!errors.date && date < P.D.start), byHand = typed || asked ? toUnits(el('units')?.value ?? '') : null;
      if ((typed || asked) && byHand === null) errors.units = T('Type the units you received, for example 0.0025.', 'Escreve as unidades que recebeste, por exemplo 0,0025.');
      const units = byHand ?? base?.units ?? null;
      return { ok: !Object.keys(errors).length, coin, date, cents: unknown ? null : cents, unknown, place, units, price: base?.price ?? null, priceDay: base?.priceDay ?? null, estimate: byHand === null, errors };
    };
    const show = (e) => {
      const d = draft();
      const box = el('units');
      if (box && !typed && !on.unknown?.() && (d.units || !on.early)) box.value = d.units ? P.f.units(d.units, '', state.lang) : '';
      on.change?.(d, e?.target?.name ?? '');
      return d;
    };
    form.addEventListener('input', (e) => {
      if (e.target.name === 'units') typed = e.target.value.trim() !== '';
      if (e.target.name === 'coin') typed = false;
      show(e);
    });
    form.addEventListener('change', show);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = show();
      if (!d.ok) {
        const first = Object.keys(d.errors)[0];
        form.elements[first]?.focus?.();
        on.refused?.(d);
        return;
      }
      const before = model();
      const facts = { date: d.date, coin: d.coin, cents: d.cents, units: d.units, place: d.place || null, estimate: d.estimate, unknown: d.unknown, note: el('note')?.value.trim() || undefined };
      const id = on.row?.id ?? 'x' + (extra[state.person].length + 1);
      const undo = commit(on.row ? ({ patch }) => (patch[id] = { ...patch[id], ...facts }) : ({ list }) => list.push({ type: 'buy', id, ...facts, isNew: true }));
      if (!undo) { on.stuck?.(d); return; }
      const now = model();
      on.saved?.(now.purchases.find((p) => p.id === id), before, now, undo);
    });
    show();
    return { draft };
  }

  /* ---------- the switch: from the gallery by message, or the tab at the edge when the page is opened alone ---------- */
  root.addEventListener('message', (e) => {
    const m = e.data && e.data.poc;
    if (!m || typeof m !== 'object') return;
    const patch = pick(m);
    if (SCREENS.includes(m.screen)) {
      patch.screen = m.screen;
      patch.arg = String(m.arg ?? '');
      history.replaceState(null, '', '#' + m.screen + (m.arg ? '/' + encodeURIComponent(m.arg) : ''));
    }
    set(patch);
  });
  const LABELS = {
    person: ['Person', { new: 'A week in', steady: 'Three years', monthly: 'Every month', long: 'Eleven years', many: 'Over a thousand purchases', mixed: 'Every odd purchase', sold: 'Everything sold', large: 'A very large record', none: 'An empty record' }],
    day: ['Day', { birthday: 'A purchase gets a year older', ordinary: 'An ordinary day', down: 'A day well down', down2: 'The second hard day' }],
    country: ['Country', { pt: 'Portugal (365 days)', de: 'Germany (more than a year)', us: 'United States (a lower rate after a year)', es: 'Spain (no rule)', fr: 'France (no rule)', ie: 'Ireland (no rule)', it: 'Italy (no rule)', nl: 'Netherlands (no rule)', xx: 'Another country (not checked)', none: 'The device suggests none' }],
    lang: ['Language', { en: 'English', pt: 'Português' }],
    device: ['Device', { other: 'A computer or Android', iphone: 'iPhone, in Safari', installed: 'iPhone, installed' }],
    sample: ['Whose data', { '': 'Their own', 1: 'A sample, being looked at' }],
    app: ['The app', { open: 'Open, from 1 April 2027', soon: 'Not open yet: until 31 March' }],
    theme: ['Theme', { auto: 'As the device', light: 'Day', dark: 'Night' }],
  };
  let panel = null;
  function buildSwitch() {
    const alone = root.parent === root && !root.navigator.webdriver && !/[?&]bare=1/.test(location.search);
    if (!alone) return;
    const host = doc.createElement('div');
    host.setAttribute('data-mockup-switch', '');
    const shadow = host.attachShadow({ mode: 'open' });
    const row = (k) => `<label>${LABELS[k][0]}<select data-k="${k}">${Object.entries(LABELS[k][1]).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`;
    const names = { landing: 'Landing page', first: 'First visit', home: 'Home', holdings: 'Holdings', purchase: 'One purchase', chart: 'The chart, large', marks: 'The marks', coin: 'One coin', transactions: 'Transactions', plan: 'Plan', add: 'Add purchase', sale: 'Add sale', transfer: 'Add transfer', import: 'Import', backup: 'Back up', restore: 'Restore', move: 'Move to another device', export: 'Export', install: 'Install first', calendar: 'Add to calendar', month: 'A month in short', year: 'A year in review', settings: 'Settings', help: 'Help', about: 'About', pricing: 'Pricing', keep: 'What to keep', guide: 'The guide', answer: 'After the question', terms: 'Terms', privacy: 'Privacy', risk: 'Risk', cookies: 'Cookies', contact: 'Contact', uk: 'From the United Kingdom', offline: 'Without a connection', notfound: 'Page not found', icons: 'The icons', share: 'What a link shows' };
    shadow.innerHTML = `<style>
      :host{all:initial}
      details{position:fixed;right:0;top:38%;z-index:2147483000;font:13px/1.35 system-ui,sans-serif;color:#fff}
      summary{list-style:none;cursor:pointer;background:#222;color:#fff;padding:10px 6px;border-radius:8px 0 0 8px;writing-mode:vertical-rl;opacity:.82}
      summary::-webkit-details-marker{display:none}
      details[open] summary{display:none}
      .p{display:grid;gap:8px;background:#222;padding:12px;border-radius:10px 0 0 10px;width:210px}
      label{display:grid;gap:3px;color:#ccc} select{font:inherit;padding:7px;border-radius:6px;border:1px solid #555;background:#333;color:#fff}
      button{font:inherit;padding:8px;border-radius:6px;border:0;background:#555;color:#fff;cursor:pointer}
      :focus-visible{outline:2px solid #9cf;outline-offset:2px}
    </style><details><summary>Mock-up</summary><div class="p">
      <label>Screen<select data-k="screen">${Object.entries(names).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
      <label>State<select data-k="state"><option value="">As approved</option>${Object.entries(STATES).map(([group, list]) => `<optgroup label="${group}">${list.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</optgroup>`).join('')}</select></label>
      ${Object.keys(LABELS).map(row).join('')}<button type="button">Close</button></div></details>`;
    shadow.addEventListener('change', (e) => {
      const k = e.target.dataset.k;
      if (k === 'screen') go(e.target.value);
      else if (k === 'state') show(e.target.value);
      else set({ [k]: e.target.value });
    });
    shadow.querySelector('button').addEventListener('click', () => (shadow.querySelector('details').open = false));
    doc.body.append(host);
    panel = shadow;
    paintSwitch();
  }
  /** A state is chosen together with the screen it is drawn on; its record must have something in it, unless it asks for the empty one. */
  function show(value) {
    const { to, also } = stateOf[value] ?? {};
    if (!to) return set({ state: '' });
    const [screen, arg = ''] = to.split('/');
    history.replaceState(null, '', '#' + to);
    set({ ...(state.person === 'none' ? { person: 'steady' } : {}), state: value, screen, arg, ...also });
  }
  function paintSwitch() {
    if (panel) for (const s of panel.querySelectorAll('select')) s.value = state[s.dataset.k];
  }
  /** A line that is about the mock-up and not from the product: plain, grey, gone after three seconds. */
  let sayTimer = 0;
  function say(text) {
    doc.querySelector('[data-mockup-say]')?.remove();
    const n = doc.createElement('div');
    n.setAttribute('data-mockup-say', '');
    n.setAttribute('role', 'status');
    n.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483001;max-width:min(92vw,420px);padding:10px 14px;border-radius:8px;background:#222;color:#fff;font:14px/1.4 system-ui,sans-serif';
    n.textContent = text;
    doc.body.append(n);
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => n.remove(), 3000);
  }

  root.addEventListener('hashchange', () => { const free = mine; mine = false; if (!free && P.app.hold?.()) return; set({ arg: '', ...read(location.hash) }); });

  /** options.transition: true (every change of screen), or (changed, state) => boolean. Name the shared elements in CSS. */
  function start(fn, options = {}) {
    render = fn;
    soft = options.transition === true ? (ch) => ch.includes('screen') : options.transition || false;
    const begin = () => {
      Object.assign(state, read(location.hash));
      settle();
      buildSwitch();
      draw(['screen', ...Object.keys(CHOICES)]);
    };
    // after the whole page is read, so that the order of a page's own scripts does not matter
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', begin, { once: true });
    else begin();
  }

  P.app = {
    start,
    state: () => ({ ...state }),
    set,
    go,
    adder,
    coinModel,
    modelAt,
    modelWith,
    rows,
    attempt,
    commit,
    setPlan,
    draw: () => draw(['saved']),
    PUBLIC,
    toCents,
    toUnits,
    model,
    /** Purchases saved in the page, and a way to take them back. */
    saved: (person = state.person) => [...extra[person]],
    reset(person) {
      for (const k of person ? [person] : Object.keys(extra)) { extra[k].length = 0; over[k] = { patch: {}, gone: new Set(), plan: undefined }; }
      version++;
      draw(['saved']);
    },
    screens: SCREENS,
    labels: LABELS,
  };
})(window);
