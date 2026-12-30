/* The one chart: what the purchases have been worth over time, in the shades of the strip above it, which is its key; what was
   invested as a step line in ink. One axis in euros, from zero. A loss is the space under the step line. */
const RANGES = ['all', '5y', '3y', '1y', '6m', '1m'];
/** Only ranges that show less than the whole record: a record of three years needs no button for five. */
const rangesOf = (M) => RANGES.filter((k) => k === 'all' || G.range(M, k).from > M.since);

/** Since when it has been worth less, or more, than what was put in: the one thing about the whole picture that is worth a line. */
function sinceHTML(c, M) {
  /* the picture counts units whose cost nobody knows, and "less than you invested" cannot: the line says that instead */
  if (M.unknownCount) return M.unknownCount === M.held.length ? '' : `<p class="since">${c.t(`Counting ${unknownSaid(c, M.unknownUnits)} whose cost is not known.`, `Conta também ${unknownSaid(c, M.unknownUnits)} cujo custo não se sabe.`)}</p>`;
  if (!M.held.length) return '';
  const s = M.series, side = (x) => Math.sign(x.value - x.invested), now = side(s.at(-1));
  let i = s.length - 1;
  while (i > 0 && side(s[i - 1]) === now) i--;
  const d = c.f.date(s[i].date, { noYear: s[i].date.slice(0, 4) === M.today.slice(0, 4) }), from = i ? c.t(`since ${d}`, `desde ${d}`) : c.t('since the first day', 'desde o primeiro dia');
  /* hidden, only the room for the line stays, and never which of the two it says */
  if (c.hidden) return `<p class="since"><span class="held-other" aria-hidden="true">${c.t(`More than you invested, ${from}.`, `Mais do que investiste, ${from}.`)}</span></p>`;
  return `<p class="since">${!now ? c.t('Exactly what you invested.', 'Exatamente o que investiste.') : now < 0 ? c.t(`Less than you invested, ${from}.`, `Menos do que investiste, ${from}.`) : c.t(`More than you invested, ${from}.`, `Mais do que investiste, ${from}.`)}</p>`;
}

/** The days worth a word: the first purchase, sales, transfers. Days too close to tell apart on the picture share a number. */
function eventsOf(c, M) {
  const out = [];
  const first = M.purchases[0];
  out.push({ date: first.date, text: first.unknown ? c.t(`The first purchase: ${c.amt(c.f.about(first.units, first.coin))}, at a cost that is not known.`, `A primeira compra: ${c.amt(c.f.about(first.units, first.coin))}, sem se saber o custo.`) : c.t(`The first purchase: ${POC.name[first.coin]} for ${c.amt(c.f.money(first.paid))}.`, `A primeira compra: ${POC.name[first.coin]} por ${c.amt(c.f.money(first.paid))}.`) });
  for (const s of M.sales) out.push({ date: s.date, text: c.t(`Sold ${c.amt(c.f.about(s.units, s.coin))} for ${c.amt(c.f.money(s.cents))}.`, `Vendeste ${c.amt(c.f.about(s.units, s.coin))} por ${c.amt(c.f.money(s.cents))}.`) });
  const trips = new Map();
  for (const m of M.moves) trips.set(m.date + m.to, [...(trips.get(m.date + m.to) ?? []), m]);
  for (const list of trips.values()) { const units = list.map((m) => c.amt(c.f.about(m.units, m.coin))).join(c.t(' and ', ' e ')), to = c.w.place(list[0].to).toLowerCase(); out.push({ date: list[0].date, text: c.t(`Moved ${units} to the ${to}.`, `Passaste ${units} para a ${to}.`) }); }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** host gets the picture; o: c, M, height, big (more ticks and numbered days), follow {show(point), rest(), label, say(point)} */
function mountChart(host, o) {
  const { c, M } = o;
  let key = o.range ?? 'all', hand = null, S = null;
  host.classList.add('worth');

  function draw() {
    const W = host.clientWidth || 390, H = Math.round(typeof o.height === 'function' ? o.height(W, host) : o.height);
    const own0 = parseFloat(getComputedStyle(host).getPropertyValue('--pad')), pad = Number.isFinite(own0) ? Math.max(own0, 2) : 20;
    /* yesterday's close stands for today; one that is older ends the picture on its own day */
    const r = G.range(M, key, 'calm'), to = r.to === M.asOf && !M.late ? M.today : r.to;
    const daily = M.series.filter((s) => s.date >= r.from && s.date <= r.to);
    const high = daily.reduce((m, s) => (s.value > m.value ? s : m), daily[0]);
    /* the highest day is always one of the points, so that the note stands on the picture and not above it */
    if (!r.series.some((s) => s.date === high.date)) r.series = [...r.series, high].sort((a, b) => (a.date < b.date ? -1 : 1));
    const top = 40, foot = 27, base = H - foot;
    const k = G.ticks(Math.max(r.max, high.value), o.big ? 4 : 2);
    /* a long record, opened large: its darkest shades lie too close together to be told apart, so the picture ends a little earlier
       and at today's edge every layer runs out into a field that says how long it has been held */
    const end = o.big && M.ages.length > 3 ? W - (W < 600 ? 65 : 88) : W, R = end < W ? end - 8 : W - pad;
    const X = G.scaleX(r.from, to, 0, end), Y = G.scaleY(k.top, top, base);
    const C = G.cake(M, r, X, { group: 'age' });
    const line = G.steps(daily, X, Y);
    S = { r, X, Y, H, W, base, top, daily };

    const bands = C.bands.map((b) => `<path class="${tone(b.years)}" d="${G.slice(C, b, X, Y)}"/>`).join('');
    const seams = G.seams(C, X, Y, 4).map((d) => `<path d="${d}"/>`).join('');
    const grid = k.list.slice(1).map((v) => `<path d="M0 ${n2(snap(Y(v)))}H${end}"/>`).join('');
    /* what stands at one spot of the picture: the ground, or a shade with the ink that can be read on it */
    const inks = getComputedStyle(document.documentElement);
    const under = (x, y) => { const d = X.invert(x); let i = 0; while (i < C.days.length - 1 && C.days[i + 1] <= d) i++; const at = [i, Math.min(i + 1, C.days.length - 1)]; const b = C.bands.find((q) => at.some((j) => y > Y(q.hi[j]) - 0.5 && y <= Y(q.lo[j]) + 0.5)); return b ? { ink: inks.getPropertyValue('--o' + within(b.years, 0, 11)).trim(), cls: tone(b.years) } : { ink: '', cls: '' }; };
    /* the note on the highest day says which day it was: what it was worth, a finger says */
    const hx = X(high.date), hy = Y(high.value), note = c.t('Highest, ', 'Máximo, ') + c.f.date(high.date, { short: true });
    const nw = widthOf(note, 14, 'sans', 500), nx = within(hx - nw / 2, pad, W - pad - nw);
    /* its words never lie on a line of the grid: they step over it */
    let ny = Math.max(15, hy - 25);
    for (const v of k.list) { const l = Y(v); if (l > ny - 14 && l < ny + 7) ny = Math.max(13, l - 7); }
    const peak = `<g class="note"><path d="M${n2(hx)} ${n2(ny + 5)}V${n2(hy - 4)}"/><circle cx="${n2(hx)}" cy="${n2(hy)}" r="3.6"/><text x="${n2(nx)}" y="${n2(ny)}">${note}</text></g>`;

    /* a label stands where it can be read, on the ground or on one ink; all of them on the side where most can stand */
    const label = (v, right) => {
      const said = c.f.money(v, { round: true }), w = widthOf(said, 13.5, 'sans', 400), y = Y(v);
      for (const x of [right ? R - w : pad]) {
        if (x < nx + nw + 8 && x + w > nx - 8 && y - 18 < ny + 6 && y - 2 > ny - 14) continue; // the note stands there
        const xs = [0, 0.25, 0.5, 0.75, 1].map((q) => x - 2 + q * (w + 4));
        if (xs.some((q) => { const s = daily[within(POC.diff(r.from, X.invert(q)), 0, daily.length - 1)], l = Y(s.invested); return l > y - 22 && l < y + 2; })) continue;
        const seen = xs.flatMap((q) => [y - 17, y - 11, y - 5].map((h) => under(q, h)));
        if (seen.some((q) => q.ink !== seen[0].ink)) continue;
        return `<g class="euro ${seen[0].cls}">${seen[0].cls ? `<path d="M${n2(x)} ${n2(snap(y))}h${n2(w)}"/>` : ''}<text${seen[0].cls ? ' data-on' : ''} x="${n2(x)}" y="${n2(y - 6)}">${said}</text></g>`;
      }
      return '';
    };
    const [atLeft, atRight] = [false, true].map((side) => (c.hidden ? [] : k.list.slice(1).map((v) => label(v, side)).filter(Boolean)));
    const right = atRight.length > atLeft.length, euros = (right ? atRight : atLeft).join('');
    const eurosAt = c.hidden ? [] : k.list.slice(1).map((v) => { const w = widthOf(c.f.money(v, { round: true }), 13.5, 'sans', 400); return { x: right ? R - w : pad, w, y: Y(v) }; });

    /* days under the picture: as many as fit, and the start of the record where nothing is in its way */
    const room = Math.max(3, Math.floor(end / (o.big ? 74 : 82))), many = G.dates(r.from, to, room);
    const name = (d) => (d.kind === 'year' ? String(d.year) : d.kind === 'month' ? Cap(c.f.month(d.date, true)) + (d.month === 1 ? ' ' + d.year : '') : c.f.date(d.date, { short: true, noYear: true }));
    let used = -99;
    const days = [];
    const put = (text, x) => { const w = widthOf(text, 13.5, 'sans', 400), at = within(x, pad + w / 2, R - w / 2); if (at - w / 2 < used + 12) return; used = at + w / 2; days.push(`<path d="M${n2(snap(x))} ${base}v5"/><text x="${n2(at)}" y="${base + 20}" text-anchor="middle">${text}</text>`); };
    const start = Cap(c.f.month(r.from, true)) + ' ' + r.from.slice(0, 4);
    if (key === 'all' && many.length && X(many[0].date) > widthOf(start, 13.5, 'sans', 400) + pad + 34) put(start, 0);
    many.forEach((d) => put(name(d), X(d.date)));

    /* the step line says its own name beside itself, on the ground and never on a shade: there it would name the shade */
    const word = c.w.invested, ww = widthOf(word, 14, 'sans', 600), topAt = (x) => { const d = X.invert(x), i = Math.min(daily.length - 1, Math.max(0, POC.diff(r.from, d))); return daily[i]; };
    const flags = o.big ? (o.events ?? []).filter((e) => e.date >= r.from && e.date <= r.to).map((e) => within(X(e.date), 10, W - 10)) : [], onFlag = (x, y2) => y2 > base - 10 && flags.some((q) => x - 14 < q && x + ww + 14 > q);
    const onEuro = (x, y1, y2) => eurosAt.some((e) => x - 8 < e.x + e.w && x + ww + 8 > e.x && e.y - 21 < y2 && e.y + 1 > y1);
    let best = null;
    /* beside the line, or a few pixels above it where the first years are only a thin layer; at worst on a line of the grid, which steps back for it */
    for (const grid of [false, true]) for (const lift of [0, 3, 6, 9]) for (let x = pad; !(best && (best.grid !== grid || best.lift < lift)) && x <= R - ww; x += 4) {
      const xs = [-6, ww * 0.12, ww * 0.25, ww * 0.38, ww * 0.5, ww * 0.62, ww * 0.75, ww * 0.88, ww + 6].map((q) => x + q);
      let hi = 1e9, lo = -1e9;
      for (let q = -6; q <= ww + 6; q += 4) { const y = Y(topAt(x + q).invested); hi = Math.min(hi, y); lo = Math.max(lo, y); }
      for (const [y1, y2] of [[hi - 23 - lift, hi - 5 - lift], [lo + 5, lo + 23]]) {
        if (y1 < top - 2 || y2 > base - 1 || onFlag(x, y2)) continue;
        if (onEuro(x, y1, y2)) continue;
        if (x < nx + nw + 8 && x + ww > nx - 8 && y1 < ny + 7 && y2 > ny - 14) continue;
        if (x - 5 < hx && x + ww + 5 > hx && y1 < hy + 6 && y2 > ny) continue;
        if (xs.some((q) => [y1 + 1, y1 + 6, y1 + 11, y2 - 1].some((h) => under(q, h).ink))) continue;
        if (!grid && k.list.slice(1).some((v) => Y(v) > y1 + 2 && Y(v) < y2 - 1)) continue;
        const score = (lo - hi) * 0.4 + Math.abs(x + ww / 2 - W * 0.62) / W;
        if (!best || score < best.score) best = { score, lift, grid, x, y: y2 - 4.5, tab: grid && [x - 5, y1 + 2, ww + 10, y2 - y1 - 2] };
      }
    }
    /* shades on both sides of it, all the way: then the white that runs along the line opens into a tab with the word in it, where the line is level.
       It lies on the shades and never on their edge, or the curve would seem to stop there */
    for (const whole of [true, false]) {
      if (best) break;
      let flat = 1e9;
      for (let x = pad + 6; x <= R - ww - 6; x += 4) {
        let hi = 1e9, lo = -1e9;
        for (let q = -8; q <= ww + 8; q += 4) { const y = Y(topAt(x + q).invested); hi = Math.min(hi, y); lo = Math.max(lo, y); }
        if (onEuro(x, hi - 22, hi)) continue;
        if (whole && (onFlag(x, lo) || [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].some((q) => !under(x - 8 + q * (ww + 16), hi - 23).ink))) continue;
        const score = (lo - hi) * 3 + Math.abs(x + ww / 2 - W * 0.5) / W;
        if (score < flat) (flat = score), (best = { x, y: hi - 6.5, tab: [x - 7, hi - 21, ww + 14, lo - hi + 20.5] });
      }
      if (!whole) best ??= { x: R - ww, y: Y(topAt(R - ww).invested) - 6.5, tab: [R - ww - 7, Y(topAt(R - ww).invested) - 21, ww + 14, 20.5] };
    }
    const named = `<g class="own">${best.tab ? `<rect class="tab" x="${n2(best.tab[0])}" y="${n2(best.tab[1])}" width="${n2(best.tab[2])}" height="${n2(best.tab[3])}" rx="2"/>` : ''}<text x="${n2(best.x)}" y="${n2(best.y)}">${word}</text></g>`;

    /* today, as fields: as tall as each age is worth, with its name wherever that fits */
    const field = (b) => {
      const y = Y(b.hi.at(-1)), h = Y(b.lo.at(-1)) - y, x = end + 3, gap = h > 4 ? 1 : h > 2 ? 0.5 : 0, name = `${b.years || '<\u00a01'} ${b.years > 1 ? c.t('years', 'anos') : c.t('year', 'ano')}`;
      return h < 0.2 ? '' : `<g class="${tone(b.years)}"><rect x="${n2(x)}" y="${n2(y + gap)}" width="${n2(W - x)}" height="${n2(h - gap)}"/>${h >= 12.8 ? `<text data-on x="${n2(x + 7)}" y="${n2(y + gap / 2 + h / 2 + 4.6)}">${name}</text>` : ''}</g>`;
    };
    const wall = end < W ? `<g class="wall">${C.bands.map(field).join('')}<text x="${n2((end + 3 + W) / 2)}" y="${base + 20}" text-anchor="middle">${M.late ? c.f.date(M.asOf, { short: true, noYear: true }) : c.t('Today', 'Hoje')}</text></g>` : '';

    /* numbered days, listed in words under the large chart */
    let marks = '';
    if (o.big) {
      S.events = [];
      for (const e of o.events ?? []) {
        if (e.date < r.from || e.date > r.to) continue;
        const x = X(e.date), was = S.events.at(-1);
        if (was && x - was.x < 19) was.list.push(e); else S.events.push({ x: within(x, 10, W - 10), list: [e] });
      }
      marks = S.events.map((e, i) => `<g class="flag"><circle cx="${n2(e.x)}" cy="${base}" r="9"/><text x="${n2(e.x)}" y="${base + 4.4}" text-anchor="middle">${i + 1}</text></g>`).join('');
    }

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g class="grid">${grid}</g><g class="bands">${bands}</g><g class="seams">${seams}</g>
      <path class="halo" d="${line}"/>${named}<path class="put" d="${line}"/>${wall}<path class="floor" d="M0 ${base}H${W}"/><g class="euros">${euros}</g><g class="days">${days.join('')}</g>${peak}
      <rect class="veil" y="0" height="${base}" width="0"/><g class="hand"><path class="hair" d=""/><circle class="dot2" r="4"/><circle class="dot" r="5.5"/></g>${marks}</svg>`;
    host.style.height = H + 'px';
  }
  const pointAt = (i) => S.r.series[i];
  function show(i) {
    const s = pointAt(i), x = S.X(s.date), y = S.Y(s.value), g = $('.hand', host);
    $('.hair', g).setAttribute('d', `M${n2(snap(x))} 0V${S.base}`);
    $('.dot', g).setAttribute('cx', n2(x)); $('.dot', g).setAttribute('cy', n2(y));
    $('.dot2', g).setAttribute('cx', n2(x)); $('.dot2', g).setAttribute('cy', n2(S.Y(s.invested)));
    const v = $('.veil', host);
    v.setAttribute('x', n2(x)); v.setAttribute('width', n2(Math.max(0, S.W - x)));
    /* the line never runs through a word: the note on the highest day is away while a finger reads, any other word while it is under the line */
    S.words ??= $$('.own, .euro', host).map((el) => [el, el.getBBox()]);
    for (const [el, b] of S.words) el.classList.toggle('is-crossed', x > b.x - 6 && x < b.x + b.width + 6);
    host.classList.add('is-read');
    o.follow.show(s);
  }
  function wire() {
    hand?.destroy();
    hand = null;
    if (!o.follow) return;
    const near = (x) => { const d = S.X.invert(x); let b = 0, m = 1e9; S.r.series.forEach((s, i) => { const q = Math.abs(POC.diff(s.date, d)); if (q < m) (m = q), (b = i); }); return b; };
    hand = follow(host, { points: S.r.series.length, at: near, label: o.follow.label, say: (i) => o.follow.say(pointAt(i)), show, rest: () => { host.classList.remove('is-read'); o.follow.rest(); }, big: 12 });
  }
  draw();
  wire();
  document.fonts.ready.then(() => host.isConnected && (draw(), hand?.index != null && show(hand.index)));
  const go = (date) => { let b = 0, m = 1e9; S.r.series.forEach((s, i) => { const q = Math.abs(POC.diff(s.date, date)); if (q < m) (m = q), (b = i); }); hand?.set(b); };
  const unwatch = onResize(host, () => { const was = hand?.index != null ? pointAt(hand.index).date : null; draw(); wire(); if (was) go(was); });
  return {
    host,
    get state() { return S; },
    range(k) { key = k; hand?.clear(); draw(); wire(); },
    /** Stands on a day that is told in the notes. */
    go,
    clear: () => hand?.clear(),
    destroy() { hand?.destroy(); unwatch(); },
  };
}
