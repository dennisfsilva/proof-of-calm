/* The engine of the mock-up. The app's own is packages/core.
   It turns a ledger and real closes into everything a screen shows. It draws nothing and has no opinion.
   Units are whole hundred-millionths, money is whole cents. "Today" is passed in; the latest close is yesterday's.
   Needs data.js first (window.POC_DATA). */
(function (root) {
  'use strict';
  const D = root.POC_DATA;
  /* the second hard day, in case the exchanges do not allow the first (kit/data.js stays as it is); the record of three weeks keeps its own day */
  for (const k of ['steady', 'long']) D.people[k].days.down2 = { today: '2026-11-21', buyDay: false };
  D.people.new.days.down2 = D.people.new.days.down;
  const U = 1e8;
  const DAY = 86400000;
  const t = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const addDays = (s, n) => iso(t(s) + n * DAY);
  const diff = (a, b) => Math.round((t(b) - t(a)) / DAY);
  /** The same day n years on; 29 February becomes 28 February. */
  const addYears = (s, n) => {
    const y = +s.slice(0, 4) + n;
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const md = s.slice(5) === '02-29' && !leap ? '02-28' : s.slice(5);
    return String(y).padStart(4, '0') + '-' + md;
  };
  /** Whole years and the days left over between two dates. */
  const age = (from, to) => {
    let years = +to.slice(0, 4) - +from.slice(0, 4);
    if (addYears(from, years) > to) years--;
    return { years, rest: diff(addYears(from, years), to), days: diff(from, to) };
  };

  /** The same day n months on; the 31st becomes a shorter month's last day. */
  const addMonths = (s, n) => {
    const k = +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1 + n, y = Math.floor(k / 12), m = (k % 12) + 1;
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(+s.slice(8, 10), last)).padStart(2, '0')}`;
  };
  /** Whole years, whole months and the days left over: how people say an age. */
  const span = (from, to) => {
    const { years } = age(from, to), b = addYears(from, years);
    let months = 0;
    while (months < 11 && addMonths(b, months + 1) <= to) months++;
    return { years, months, days: diff(addMonths(b, months), to) };
  };

  const base = t(D.start);
  const close = (coin, date) => {
    const a = D.closes[coin];
    const i = Math.min(a.length - 1, Math.round((t(date) - base) / DAY));
    return i < 0 ? null : a[i];
  };
  const cents = (units, price) => Math.round((units / U) * price * 100);
  /** Whole cents that add up to `total`: each amount rounded by itself, and the few cents left over given to the ones nearest
      to the next cent. So a person who adds up a table gets the figure that stands under it. */
  function allot(exact, total) {
    const out = exact.map(Math.round), s = Math.sign(total - out.reduce((n, x) => n + x, 0));
    let over = Math.abs(total - out.reduce((n, x) => n + x, 0));
    const near = exact.map((x, i) => [s * (x - out[i]), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let k = 0; over > 0; k++, over--) out[near[k % near.length][1]] += s;
    return out;
  }

  /** Runs the ledger up to and including `today`: first in, first out, per coin and place. */
  function run(rows, today) {
    const order = { buy: 0, move: 1, sell: 2 };
    const events = rows.filter((r) => r.date <= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : order[a.type] - order[b.type]));
    const purchases = [];
    const queues = {};
    const q = (coin, place) => (queues[coin + '|' + place] ??= []);
    const steps = [];
    const sales = [];
    const moves = [];
    for (const e of events) {
      if (e.type === 'buy') {
        const p = { id: e.id, n: purchases.length + 1, coin: e.coin, date: e.date, boughtAt: e.place, plan: !!e.plan, estimate: !!e.estimate, isNew: !!e.isNew, paid: e.cents, units: e.units, price: e.cents / 100 / (e.units / U), parts: [] };
        const part = { p, units: e.units, cost: e.cents, place: e.place, since: e.date, sold: null, got: null };
        p.parts.push(part);
        purchases.push(p);
        q(e.coin, e.place).push(part);
        steps.push({ date: e.date, coin: e.coin, units: e.units, cost: e.cents });
      } else {
        const from = q(e.coin, e.place);
        // A network fee leaves the oldest units where they were sent from; what they cost stays with the rest.
        for (let fee = e.fee ?? 0, i = 0; fee > 0; i++) {
          const u = Math.min(fee, from[i].units);
          from[i].units -= u;
          from[i].p.feeUnits = (from[i].p.feeUnits ?? 0) + u;
          from[i].p.feeOn = e.date;
          fee -= u;
        }
        if (e.fee) steps.push({ date: e.date, coin: e.coin, units: -e.fee, cost: 0 });
        let left = e.units;
        const touched = [];
        while (left > 0) {
          const part = from[0];
          if (!part) throw new Error('Not enough ' + e.coin + ' at ' + e.place + ' on ' + e.date);
          let used = part;
          if (part.units > left) {
            const cost = Math.round((part.cost * left) / part.units);
            used = { p: part.p, units: left, cost, place: part.place, since: part.since, sold: null, got: null };
            part.units -= left;
            part.cost -= cost;
            part.p.parts.push(used);
          } else from.shift();
          left -= used.units;
          touched.push(used);
          if (e.type === 'move') {
            used.place = e.to;
            used.since = e.date;
          } else {
            used.sold = e.date;
          }
        }
        if (e.type === 'move') {
          // Oldest first stays the order at the new place too.
          const to = q(e.coin, e.to);
          to.push(...touched);
          to.sort((a, b) => (a.p.date < b.p.date ? -1 : a.p.date > b.p.date ? 1 : a.p.n - b.p.n));
          moves.push({ ...e, parts: touched.length, from: touched.map((x) => ({ p: x.p, units: x.units })) });
        } else {
          const cost = touched.reduce((n, x) => n + x.cost, 0);
          steps.push({ date: e.date, coin: e.coin, units: -e.units, cost: -cost });
          allot(touched.map((x) => (e.cents * x.units) / e.units), e.cents).forEach((v, i) => (touched[i].got = v));
          sales.push({ ...e, cost, parts: touched, from: touched.length });
        }
      }
    }
    return { purchases, sales, moves, steps, events };
  }

  /** A record that nobody has written in yet: the first visit. Its days are those of the three-year record. */
  const NONE = { label: { en: 'An empty record', pt: 'Um registo vazio' }, says: { en: 'Nothing in it yet', pt: 'Ainda sem nada' }, plan: null, ledgers: { main: [] }, days: { birthday: { today: '2026-12-15' }, ordinary: { today: '2026-12-03' }, down: { today: '2026-12-06' }, down2: { today: '2026-11-21' } } };

  /** Somebody with more than a thousand purchases: Bitcoin every Monday since November 2015, Ether every Thursday since 2018. */
  const MANY = (() => {
    const main = [], buy = (date, coin, euros) => main.push({ type: 'buy', date, coin, cents: euros * 100, units: Math.round((euros / (close(coin, date) * 1.0026)) * U), place: 'Kraken' });
    for (let d = '2015-11-23'; d <= '2026-12-02'; d = addDays(d, 7)) buy(d, 'BTC', d < '2020' ? 25 : 40);
    for (let d = '2018-01-04'; d <= '2026-12-02'; d = addDays(d, 7)) buy(d, 'ETH', 15);
    main.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    return { ...NONE, label: { en: 'More than a thousand', pt: 'Mais de mil' }, says: { en: main.length + ' purchases', pt: main.length + ' compras' }, ledgers: { main } };
  })();
  const peopleOf = (key) => (key === 'many' ? MANY : D.people[key] ?? NONE);

  /* every row has a name of its own that stays, whatever is added, changed or deleted beside it: p1, s1, m1 */
  const named = new Map();
  function ledgerOf(personKey, dayKey) {
    const person = peopleOf(personKey), day = person.days[dayKey] ?? person.days.ordinary, which = day.ledger ?? 'main', key = personKey + '|' + which;
    if (!named.has(key)) {
      const order = { buy: 0, move: 1, sell: 2 }, n = { buy: 0, move: 0, sell: 0 }, letter = { buy: 'p', move: 'm', sell: 's' };
      named.set(key, [...person.ledgers[which]].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : order[a.type] - order[b.type])).map((r) => ({ ...r, id: r.id ?? letter[r.type] + ++n[r.type] })));
    }
    return named.get(key);
  }
  /** The rows of a record as they stand now. o.gone: names that were deleted; o.patch: {name: changes}; o.only: one coin. */
  function rowsOf(personKey, dayKey, extra, o = {}) {
    return [...ledgerOf(personKey, dayKey), ...(extra ?? [])].filter((r) => !o.gone?.has(r.id) && (!o.only || r.coin === o.only)).map((r) => (o.patch?.[r.id] ? { ...r, ...o.patch[r.id] } : r));
  }
  /** What stands at one place on one day, before that day's sales: whole hundred-millionths. */
  function heldAt(rows, coin, place, date) {
    try { return run(rows, date).purchases.filter((p) => p.coin === coin).flatMap((p) => p.parts).filter((x) => !x.sold && x.place === place).reduce((n, x) => n + x.units, 0); } catch { return 0; }
  }

  /** Everything the screens need, for one person on one day. `extra` holds purchases added by hand in the page. */
  function model(personKey, dayKey, extra, o = {}) {
    const person = peopleOf(personKey);
    const day = person.days[dayKey] ?? person.days.ordinary;
    const today = o.today ?? day.today; // a month or a year in short is the same record, read on that period's last day
    const asOf = o.asOf ?? addDays(today, -1);
    const rows = rowsOf(personKey, dayKey, extra, o);
    const r = run(rows, today);
    const at = { BTC: close('BTC', asOf), ETH: close('ETH', asOf) };
    const purchases = r.purchases.map((p) => {
      const held = p.parts.filter((x) => !x.sold);
      const soldParts = p.parts.filter((x) => x.sold);
      const heldUnits = held.reduce((n, x) => n + x.units, 0);
      const cost = held.reduce((n, x) => n + x.cost, 0);
      const value = cents(heldUnits, at[p.coin]);
      const a = age(p.date, today);
      const day365 = addDays(p.date, 365);
      return {
        ...p,
        held,
        soldParts: soldParts.map((x) => ({ units: x.units, cost: x.cost, on: x.sold, got: x.got, age: age(p.date, x.sold) })),
        heldUnits,
        soldUnits: p.units - (p.feeUnits ?? 0) - heldUnits,
        cost,
        value,
        diff: value - cost,
        pct: cost ? (value - cost) / cost : 0,
        places: [...new Set(held.map((x) => x.place))],
        age: a,
        year: +p.date.slice(0, 4),
        /** The whole number of years it turns today, or 0. */
        turns: heldUnits > 0 && a.years > 0 && a.rest === 0 ? a.years : 0,
        next: addYears(p.date, a.years + 1),
        nextYears: a.years + 1,
        inDays: diff(today, addYears(p.date, a.years + 1)),
        day365,
        past365: day365 <= today,
        to365: diff(today, day365),
      };
    });
    const heldList = purchases.filter((p) => p.heldUnits > 0);
    // What the purchases of a coin are worth adds up to what the coin is worth.
    for (const c of ['BTC', 'ETH']) {
      const list = heldList.filter((p) => p.coin === c);
      allot(list.map((p) => (p.heldUnits / U) * at[c] * 100), cents(list.reduce((n, p) => n + p.heldUnits, 0), at[c])).forEach((v, i) => {
        const p = list[i];
        Object.assign(p, { value: v, diff: v - p.cost, pct: p.cost ? (v - p.cost) / p.cost : 0 });
      });
    }
    const invested = heldList.reduce((n, p) => n + p.cost, 0);
    const units = { BTC: 0, ETH: 0 };
    for (const p of heldList) units[p.coin] += p.heldUnits;
    const value = cents(units.BTC, at.BTC) + cents(units.ETH, at.ETH);

    // One point a day, from the first purchase to the latest close.
    const first = purchases[0]?.date ?? today;
    const series = [];
    let k = 0;
    const run2 = { BTC: 0, ETH: 0, cost: 0 };
    const steps = [...r.steps].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    for (let d = first; d <= asOf; d = addDays(d, 1)) {
      while (k < steps.length && steps[k].date <= d) {
        run2[steps[k].coin] += steps[k].units;
        run2.cost += steps[k].cost;
        k++;
      }
      series.push({ date: d, value: cents(run2.BTC, close('BTC', d)) + cents(run2.ETH, close('ETH', d)), invested: run2.cost });
    }
    // Bought today, and nothing before: there is no close yet to stand beside it, so one point carries today's figures.
    if (!series.length) series.push({ date: asOf, value, invested });
    const high = series.reduce((m, x) => (x.value > (m?.value ?? -1) ? x : m), null);

    const placed = (places, c, v) => { const list = Object.entries(places), worth = allot(list.map(([, u]) => (u / U) * at[c] * 100), v); return list.map(([place, u], i) => ({ place, units: u, value: worth[i], share: u / units[c] })).sort((a, b) => b.units - a.units); };
    const coins = ['BTC', 'ETH']
      .map((c) => {
        const list = heldList.filter((p) => p.coin === c);
        const cost = list.reduce((n, p) => n + p.cost, 0);
        const v = cents(units[c], at[c]);
        const places = {};
        for (const p of list) for (const x of p.held) places[x.place] = (places[x.place] ?? 0) + x.units;
        return { coin: c, units: units[c], cost, value: v, diff: v - cost, pct: cost ? (v - cost) / cost : 0, share: value ? v / value : 0, price: at[c], average: units[c] ? cost / 100 / (units[c] / U) : 0, purchases: list.length, since: list[0]?.date, places: placed(places, c, v) };
      })
      .filter((c) => c.units > 0);

    // By the year of purchase: the table that explains a long record.
    const years = [];
    for (let y = +first.slice(0, 4); purchases.length && y <= +today.slice(0, 4); y++) {
      const list = purchases.filter((p) => p.year === y);
      const paid = list.reduce((n, p) => n + p.paid, 0);
      const cost = list.reduce((n, p) => n + p.cost, 0);
      const v = list.reduce((n, p) => n + p.value, 0);
      years.push({ year: y, purchases: list.length, stillHeld: list.filter((p) => p.heldUnits > 0).length, paid, cost, value: v, diff: v - cost, times: cost ? v / cost : 0, sold: list.some((p) => p.soldUnits > 0), btc: list.filter((p) => p.coin === 'BTC').reduce((n, p) => n + p.heldUnits, 0), eth: list.filter((p) => p.coin === 'ETH').reduce((n, p) => n + p.heldUnits, 0) });
    }
    // By whole years held, today.
    const ages = [];
    for (const p of heldList) (ages[p.age.years] ??= { years: p.age.years, purchases: 0, value: 0, cost: 0, share: 0 }, (ages[p.age.years].purchases++, (ages[p.age.years].value += p.value), (ages[p.age.years].cost += p.cost)));
    for (const a of ages) if (a) a.share = value ? a.value / value : 0;

    const birthdays = purchases.filter((p) => p.turns).sort((a, b) => b.turns - a.turns);
    const upcoming = heldList.filter((p) => p.inDays > 0).sort((a, b) => a.inDays - b.inDays || a.date.localeCompare(b.date));
    const long = heldList.filter((p) => p.past365);
    return {
      person: personKey, day: dayKey, today, asOf, at, rows, empty: !purchases.length,
      missing: !person.days[dayKey] || !!day.missing, note: day.note ?? null,
      since: first, age: age(first, today), purchases, held: heldList, sales: r.sales, moves: r.moves,
      invested, value, diff: value - invested, pct: invested ? (value - invested) / invested : 0,
      units, coins, series, high, years, ages: ages.filter(Boolean), birthdays, upcoming,
      rule: { over: long.reduce((n, p) => n + p.value, 0), count: long.length, under: heldList.length - long.length, share: value ? long.reduce((n, p) => n + p.value, 0) / value : 0, next: heldList.filter((p) => !p.past365).sort((a, b) => a.to365 - b.to365)[0] ?? null },
      only: o.only ?? null,
      /* a plan that was set or changed in the page is due on its own day, until that day's purchase is written down */
      plan: o.only ? null : o.plan !== undefined ? o.plan && { ...o.plan, due: +today.slice(8, 10) === o.plan.day && !purchases.some((p) => p.date === today && p.coin === o.plan.coin) } : person.plan && day.buyDay !== undefined ? { ...person.plan, due: day.buyDay } : person.plan ?? null,
      last: purchases.at(-1) ?? null,
    };
  }

  /** A purchase typed into the form. Units come from the close of that day unless given. */
  function draft({ coin, date, euros, units, place, plan }, today) {
    const asOf = addDays(today, -1);
    const priceDay = date > asOf ? asOf : date;
    const price = close(coin, priceDay);
    const c = Math.round(euros * 100);
    const u = units ? Math.round(units * U) : price ? Math.round((c / 100 / price) * U) : 0;
    return { type: 'buy', id: 'new-' + Math.random().toString(36).slice(2, 8), coin, date, cents: c, units: u, place, plan: !!plan, estimate: !units, isNew: true, price, priceDay };
  }

  // ---- words and figures -------------------------------------------------------------------------------------------
  const nb = '\u00a0';
  const minus = '\u2212';
  const M = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  };
  const W = {
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    pt: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
  };
  const group = (s, lang) => (lang === 'pt' ? (s.length > 4 ? s.replace(/\B(?=(\d{3})+$)/g, nb) : s) : s.replace(/\B(?=(\d{3})+$)/g, ','));
  const f = {
    /** €4,400.34 or 4400,34 €. opts: sign (always show + or −), round (no cents). */
    money(c, lang = 'en', opts = {}) {
      const neg = c < 0;
      const abs = Math.abs(opts.round ? Math.round(c / 100) * 100 : c);
      const whole = group(String(Math.floor(abs / 100)), lang);
      const dec = opts.round ? '' : (lang === 'pt' ? ',' : '.') + String(abs % 100).padStart(2, '0');
      const s = neg ? minus : opts.sign && c > 0 ? '+' : '';
      return lang === 'pt' ? s + whole + dec + nb + '€' : s + '€' + whole + dec;
    },
    pct(x, lang = 'en', opts = {}) {
      const v = (Math.abs(x) * 100).toFixed(opts.digits ?? (Math.abs(x) >= 9.995 ? 0 : 1));
      const [a, b] = v.split('.');
      const s = x < 0 && +v !== 0 ? minus : opts.sign && x > 0 ? '+' : '';
      return s + group(a, lang) + (b ? (lang === 'pt' ? ',' : '.') + b : '') + nb + '%';
    },
    units(u, coin, lang = 'en', digits = 8) {
      const s = (u / U).toFixed(digits);
      const [a, b] = s.split('.');
      return group(a, lang) + (b ? (lang === 'pt' ? ',' : '.') + b : '') + (coin ? nb + coin : '');
    },
    /** 15 December 2026 · short: 15 Dec 2026 · noYear. */
    date(s, lang = 'en', opts = {}) {
      const d = +s.slice(8, 10), m = +s.slice(5, 7) - 1, y = s.slice(0, 4);
      if (opts.short) return lang === 'pt' ? `${d}${nb}${M.pt[m].slice(0, 3)}.${opts.noYear ? '' : nb + y}` : `${d}${nb}${M.en[m].slice(0, 3)}${opts.noYear ? '' : nb + y}`;
      return lang === 'pt' ? `${d} de ${M.pt[m]}${opts.noYear ? '' : ' de ' + y}` : `${d}${nb}${M.en[m]}${opts.noYear ? '' : nb + y}`;
    },
    month: (s, lang = 'en', short) => (short ? M[lang][+s.slice(5, 7) - 1].slice(0, 3) : M[lang][+s.slice(5, 7) - 1]),
    weekday: (s, lang = 'en') => W[lang][new Date(t(s)).getUTCDay()],
    /** 2 years, 334 days · 1 year · 30 days · today. Takes an age() object. */
    held(a, lang = 'en', opts = {}) {
      const y = a.years, d = a.rest;
      const Y = lang === 'pt' ? (y === 1 ? '1 ano' : y + ' anos') : y === 1 ? '1 year' : y + ' years';
      const N = lang === 'pt' ? (d === 1 ? '1 dia' : d + ' dias') : d === 1 ? '1 day' : d + ' days';
      if (!y && !d) return lang === 'pt' ? 'hoje' : 'today';
      if (!y) return N;
      if (!d || opts.yearsOnly) return Y;
      return Y + (lang === 'pt' ? ' e ' : ', ') + N;
    },
    /** How people say an age: 2 years, 10 months · 1 year · 10 months · 7 days · today. From a date to a date. */
    time(from, to, lang = 'en') {
      const s = span(from, to), pt = lang === 'pt';
      const n = (k, one, many) => k + ' ' + (k === 1 ? one : many);
      const Y = n(s.years, pt ? 'ano' : 'year', pt ? 'anos' : 'years'), Mo = n(s.months, pt ? 'mês' : 'month', pt ? 'meses' : 'months');
      if (s.years) return s.months ? Y + (pt ? ' e ' : ', ') + Mo : Y;
      if (s.months) return Mo;
      return s.days ? n(s.days, pt ? 'dia' : 'day', pt ? 'dias' : 'days') : pt ? 'hoje' : 'today';
    },
    count: (n, lang = 'en') => group(String(n), lang),
    /** first, second … for a purchase's number: 16 -> 16th / 16.ª */
    nth(n, lang = 'en') {
      if (lang === 'pt') return n + '.ª';
      const r = n % 100;
      return n + (r > 10 && r < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
    },
  };
  const name = { BTC: 'Bitcoin', ETH: 'Ether' };

  /** The birthdays a purchase has had, first to last, each with what was still held of it and what that was worth at the
      day's close. It ends with the sale if everything was sold. On the day itself `today` is true and the close is the latest. */
  function birthdaysOf(p, M) {
    const out = [];
    for (let n = 1; ; n++) {
      const date = addYears(p.date, n);
      if (date > M.today) break;
      let units = p.parts.reduce((k, x) => k + (!x.sold || x.sold > date ? x.units : 0), 0);
      if (p.feeUnits && date < p.feeOn) units += p.feeUnits;
      if (!units) break;
      out.push({ n, date, units, value: date === M.today ? p.value : cents(units, close(p.coin, date > M.asOf ? M.asOf : date)), today: date === M.today });
    }
    return out;
  }

  root.POC = { D, U, t, iso, addDays, addYears, addMonths, diff, age, span, birthdaysOf, close, cents, run, rowsOf, heldAt, model, draft, f, name, people: D.people };
})(typeof window === 'undefined' ? globalThis : window);
