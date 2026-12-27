/* The strip: a stripe for each purchase still held, oldest at the left. As wide as what was paid for it, in the shade of its
   whole years. It always fills the width, and it holds no price: on the worst day it looks exactly as it did on the best. */
const LIFT = 14;
/** The record as stripes. A sale has already made `cost` smaller; the shade is the age and nothing else. */
const stripesOf = (M) => (M.held.length > CROWD ? monthsHeld(M) : M.held).map((p) => ({ id: p.id, p, coin: p.coin, date: p.date, year: p.year, cost: p.cost, years: p.age.years, turns: p.turns }));
/** From four hundred purchases on a stripe would be thinner than a line can be, so there a stripe is a month: the purchases of one month that
    are the same number of years old. It opens the list on that month's year. */
const CROWD = 400;
function monthsHeld(M) {
  const out = [];
  for (const p of M.held) {
    const was = out.at(-1);
    if (was && was.date.slice(0, 7) === p.date.slice(0, 7) && was.age.years === p.age.years) { was.group.push(p); was.cost += p.cost; was.paid += p.cost; was.turns = Math.max(was.turns, p.turns); }
    else out.push({ id: 'g' + p.id, group: [p], coin: p.coin, date: p.date, year: p.year, cost: p.cost, paid: p.cost, age: p.age, turns: p.turns });
  }
  return out;
}

/** Where every stripe lies. A wider gap where a new calendar year begins; a stripe with `min` never gets thinner than that. */
function layStripes(list, W, yearGap) {
  const turns = list.filter((s, i) => i && s.year !== list[i - 1].year).length;
  const gap = turns ? Math.max(1, Math.min(yearGap, (W * 0.12) / turns)) : 0;
  const free = W - gap * turns;
  const d = list.find((s) => s.min), sum = list.reduce((n, s) => n + s.cost, 0);
  const dw = !d ? 0 : list.length === 1 ? free : (d.open ?? 1) * Math.max(d.min, sum ? (d.cost / sum) * free : 0);
  const others = sum - (d ? d.cost : 0), room = free - dw;
  let x = 0, prev = null;
  return list.map((s) => {
    if (prev !== null && s.year !== prev) x += gap;
    prev = s.year;
    const w = s === d ? dw : others ? (s.cost / others) * room : 0;
    const cell = { s, x0: snap(x), x1: snap(x + w), gap };
    x += w;
    return cell;
  });
}
/** What parts two stripes of one year: ground between wide ones, a finer line between narrow ones, and where a stripe is
    thinner than a line can be, every second one in a slightly lighter tone, so that each purchase can still be seen. */
function seam(w) {
  const p = px();
  if (w >= 16) return { g: Math.max(p, snap(2)), a: 1 };
  if (w >= 5) return { g: Math.max(p, snap(1.3)), a: 1 };
  if (w >= 2.6) return { g: Math.max(p, snap(0.7)), a: 0.62 };
  if (w * (1 / p) >= 3) return { g: p, a: 0.34 };
  return { g: 0, a: 0 };
}

/**
 * The years under the strip. A name stands under its own year's stripes and never under another's; where ’17 names more of them than
 * 2017 does, all of them are written so. A year too narrow for its name keeps its tick.
 */
function yearsOf(cells, W, { size, margin }) {
  const years = [];
  for (const k of cells) { const y = years.at(-1); if (y?.year === k.s.year) y.x1 = k.x1; else years.push({ year: k.s.year, x0: k.x0, x1: k.x1, gap: k.gap }); }
  const small = Math.max(15.5, size * 0.78), short = (y) => '’' + String(y).slice(2);
  const tries = [[String, size], [String, small], [short, size], [short, small]].map(([name, s]) => {
    const list = [];
    let used = -99;
    years.forEach((y, i) => {
      const text = name(y.year), w = widthOf(text, s), last = i > 0 && i === years.length - 1;
      /* the newest year ends the strip: where its name is a little too wide it starts just before its tick, and never on another name */
      const x = last ? Math.min(y.x0, Math.max(W - 5 - w, y.x0 - s * 0.5, used + s * 0.3)) : i ? y.x0 : Math.max(y.x0, margin);
      if (x + w <= (i === years.length - 1 ? W - 4.9 : y.x1 + y.gap - s * 0.3)) list.push({ text, x, y }), (used = x + w);
    });
    return { size: s, list };
  });
  const best = tries.reduce((a, b) => (b.list.length > a.list.length ? b : a));
  return { ...best, ticks: years.map((y, i) => ({ x: i ? y.x0 - y.gap / 2 - 0.75 : 0, first: !i, named: best.list.some((l) => l.y === y) })).filter((l) => !(l.first && l.named)) };
}

/**
 * While there are few, a stripe says itself what it is: what was paid, the day, the coin. One that is too narrow goes without, and a finger
 * reads it; once most of them are too narrow, none speaks and the years stand below. The one that is being typed keeps to its own room.
 */
function wordsIn(c, cells, h, { margin, body }) {
  if (!cells.length || cells.length > 9 || h < 72) return null;
  const now = c.M.today.slice(0, 4), noYear = cells.every((k) => String(k.s.year) === now);
  const at = (big, small) => cells.map((k) => {
    const cents = k.s.said ?? k.s.cost, sum = c.hidden ? '' : c.f.money(cents, { round: cents % 100 === 0 }), under = [c.f.date(k.s.date, { short: true, noYear }), POC.name[k.s.coin]];
    const need = Math.max(sum ? widthOf(sum, big, 'Besley', 650) : big * 2.6, ...under.map((x) => widthOf(x, small, 'sans', 500))), air = [[k.x0 < 1 ? margin : 11, 7], [10, 6], [7, 4]].find(([a, b]) => a + need + b <= body(k))?.[0];
    return air === undefined ? null : { id: k.s.id, cls: k.s.outline ? 'is-pale' : tone(k.s.years), x: k.x0 + air, sum, under, big, small };
  });
  const fits = (list) => cells.every((k, i) => k.s.outline || list[i]);
  const sizes = [[within(h * 0.22, 20, 38), within(h * 0.142, 14.5, 19)], [within(h * 0.16, 20, 28), within(h * 0.1, 14.5, 17)], [20, 14.5]].map(([a, b]) => at(a, b)), whole = sizes.find(fits), least = sizes.at(-1), most = least.filter(Boolean).length * 2 > cells.length;
  const said = (whole ?? (most ? least : sizes[0])).filter((w, i) => w && (whole || most || cells[i].s.outline));
  return said.length ? said : null;
}
const wordsHTML = (w, y0) => {
  const y = y0 + w.big * 1.3, step = w.small * 1.34, line = (text, i) => `<text data-on x="${n2(w.x)}" y="${n2(y + step * (i + 1.06))}" font-size="${n2(w.small)}">${text}</text>`;
  return `<g class="in ${w.cls}">${w.sum ? `<text data-on class="sum" x="${n2(w.x - 0.5)}" y="${n2(y)}" font-size="${n2(w.big)}">${w.sum}</text>` : `<rect class="bar" x="${n2(w.x)}" y="${n2(y - w.big * 0.72)}" width="${n2(w.big * 2.5)}" height="${n2(w.big * 0.72)}" rx="1.5"/>`}${w.under.map(line).join('')}</g>`;
};

/**
 * Puts a strip into `host` and keeps it at the width of the host.
 * o: c, list, height, labels (size of the years below, or 0), margin, year (gap), follow {show(p), rest(), open(p), link, say(p), label},
 *    raise (id that always stands taller), play (birthdays take their shade before the eyes, once), hollow (words in an empty strip),
 *    typing (a form lies under it, and nothing in that may move: the years keep one height, and with `bare` there are none at all)
 */
function mountStrip(host, o) {
  const { c } = o;
  let W = 0, cells = [], hand = null, list = o.list, veilOn = null, raf = 0, inside = null;
  const H = () => (typeof o.height === 'function' ? o.height() : o.height);
  host.classList.add('strip');
  host.innerHTML = '<div class="strip-touch"></div>';
  const box = host.firstChild;
  const margin = () => { const m = parseFloat(getComputedStyle(host).getPropertyValue('--pad')); return Number.isFinite(m) ? m : 20; };
  const body = (k) => { const g = k.s.year === k.next?.s.year ? seam(Math.min(k.x1 - k.x0, k.next.x1 - k.next.x0)) : { g: 0 }; return Math.max(px(), k.x1 - k.x0 - (g.a === 1 ? g.g : 0)); };

  function draw() {
    W = host.clientWidth || 390;
    const h = H(), top = LIFT, full = h + LIFT;
    cells = layStripes(list, W, o.year ?? (isWide() ? 5 : 3.5));
    cells.forEach((k, i) => (k.next = cells[i + 1]));
    let base = '', fine = '', mid = '', alt = '', over = '', run = null;
    const close = () => { if (run && run.x1 > run.x0) base += `<rect class="${tone(run.years)}" x="${n2(run.x0)}" y="${top}" width="${n2(run.x1 - run.x0)}" height="${h}"/>`; run = null; };
    cells.forEach((k, i) => {
      const { s } = k, w = k.x1 - k.x0;
      if (s.outline) { close(); over += outline(k, h); return; }
      if (!run || run.years !== s.years || run.year !== s.year) close(), (run = { x0: k.x0, x1: k.x1, years: s.years, year: s.year });
      run.x1 = Math.max(run.x1, k.x1);
      const cut = (g) => `M${n2(k.x1 - g)} ${top}h${n2(g)}v${h}h${n2(-g)}Z`;
      if (k.next && k.next.s.year === s.year) {
        const nw = k.next.x1 - k.next.x0, g = seam(Math.min(w, nw));
        if (g.a === 1) fine += cut(g.g);
        else if (g.a > 0.5) mid += cut(g.g);
        else if (Math.max(w, nw) >= 5) mid += cut(px()); // a wide stripe beside thin ones keeps its edge, and its own shade
        else if (g.a) alt += cut(g.g);
      }
      if (w < 2.6 && !seam(w).a && i % 2) alt += `M${n2(k.x0)} ${top}h${n2(w)}v${h}h${n2(-w)}Z`;
      if ((s.turns && !o.quiet) || s.up) { const bw = Math.max(body(k), 3), x = n2(within(k.x0 + (w - bw) / 2, 0, W - bw)); over += `<g class="born ${tone(s.years)}" data-turns="${s.turns}"><rect x="${w >= 3 ? n2(k.x0) : x}" y="${list.length > 1 ? 0 : top}" width="${n2(bw)}" height="${list.length > 1 ? full : h}"/></g>`; }
    });
    close();
    inside = wordsIn(c, cells, h, { margin: margin(), body });
    const L = o.labels && !inside && !o.bare && cells.length ? yearsOf(cells, W, { size: o.labels, margin: margin() }) : null;
    const below = L ? Math.round((o.typing ? o.labels : L.size) * 1.28 + 7) : 0;
    const words = L ? L.ticks.map((t) => `<rect class="tick${t.named ? ' is-named' : ''}" x="${n2(snap(t.x))}" y="${full}" width="1.5" height="${t.named ? 7 : 5}"/>`).join('') + L.list.map((t) => `<text x="${n2(t.x)}" y="${n2(full + 6 + L.size)}" font-size="${n2(L.size)}">${t.text}</text>`).join('') : '';
    if (!list.length) over = `<rect class="hollow" y="${top}" width="${W}" height="${h}"/>${o.hollow ? hollowSay(h) : ''}`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${full + below}" width="${W}" height="${full + below}" aria-hidden="true"><defs><clipPath id="${clip}"><rect width="${W}" height="${full}"/></clipPath></defs>
      <g class="base">${base}</g><path class="alt" d="${alt}"/><path class="mid" d="${mid}"/><path class="fine" d="${fine}"/>${over}<g class="ins">${(inside ?? []).map((w) => wordsHTML(w, top)).join('')}</g>
      <rect class="veil" y="0" width="0" height="${full + below}"/><g class="pick" clip-path="url(#${clip})"><rect class="halo" y="0" height="${full}"/><rect class="up" y="0" height="${full}"/><g class="up-in"></g></g>${words}</svg>`;
    box.style.height = full + below + 'px';
    if (veilOn) veil(veilOn);
    if (o.raise) lift(o.raise, true);
    if (hand?.index != null && cells[hand.index]) lift(cells[hand.index].s.id);
  }
  /* a purchase that is not yet one: the pale tint of the shade it will have, as tall as a stripe under a finger */
  const outline = (k, h) => { const w = body(k) - (k.next?.s.outline && k.x1 - k.x0 > 2.5 && body(k) >= k.x1 - k.x0 ? 1 : 0); return w < 1 ? '' : `<rect class="draft ${tone(k.s.years)}" x="${n2(k.x0)}" y="0" width="${n2(w)}" height="${h + LIFT}"/>`; };
  const hollowSay = (h) => { const m = margin(), size = Math.min(within(h * 0.19, 19, 26), (19 * (W - 2 * m)) / widthOf(o.hollow, 19)); return `<g class="in is-pale"><text data-on class="sum" x="${n2(m)}" y="${n2(LIFT + size * 1.55)}" font-size="${n2(size)}">${o.hollow}</text></g>`; };
  const cellOf = (id) => cells.find((k) => k.s.id === id || k.s.p?.group?.some((p) => p.id === id));
  /** The stripe under the finger stands above the others. A two-pixel stripe gets room to be seen. */
  function lift(id, calm) {
    const g = $('.pick', box), k = id && cellOf(id);
    if (!g) return;
    if (!k) { g.classList.remove('is-up'); return; }
    const w = Math.max(body(k), 5), x = within(k.x0 + Math.min(0, (body(k) - w) / 2), 0, W - w), edge = body(k) < 5 ? 2 : 0;
    const [halo, up, said] = g.children, words = inside?.find((q) => q.id === id);
    said.innerHTML = words ? wordsHTML(words, 0) : '';
    halo.setAttribute('x', n2(x - edge)); halo.setAttribute('width', n2(w + edge * 2));
    up.setAttribute('x', n2(x)); up.setAttribute('width', n2(w));
    up.setAttribute('class', 'up ' + tone(k.s.years));
    g.classList.toggle('is-still', !!calm);
    g.classList.add('is-up');
  }
  /** What had not been bought yet on a day in the past steps back. */
  function veil(date) {
    veilOn = date;
    const r = $('.veil', box), k = date && cells.find((q) => q.s.date > date);
    if (!r) return;
    r.setAttribute('x', k ? n2(k.x0 - (k === cells[0] ? 0 : k.gap / 2)) : W);
    r.setAttribute('width', k ? n2(W - k.x0 + k.gap) : 0);
  }
  const clip = 'sc' + ++ids;
  draw();
  if (!document.fonts.check('600 20px Besley') || !document.fonts.check('500 15px "Reference Sans"')) document.fonts.ready.then(() => host.isConnected && draw());
  const unwatch = onResize(host, draw);

  if (o.follow && list.length) {
    const F = o.follow, at = (x) => { let b = 0; cells.forEach((k, i) => { if (x >= k.x0 - k.gap / 2) b = i; }); return b; };
    hand = follow(box, { points: list.length, at, label: F.label, say: (i) => F.say(list[i].p), link: F.link, big: 10,
      show: (i) => { veil(null); lift(list[i].s?.id ?? list[i].id); F.show(list[i].p); },
      rest: () => { lift(o.raise ?? null, true); F.rest(); },
      open: F.open && ((i) => F.open(list[i].p)) });
    box.classList.toggle('is-link', !!F.open);
  }
  /* the day itself: yesterday's shade, then today's, from left to right, once */
  if (o.play && !still() && list.some((s) => s.turns)) {
    $$('.born', box).forEach((g, i) => {
      const r = g.firstChild, was = getComputedStyle(document.documentElement).getPropertyValue('--a' + within(g.dataset.turns - 1, 0, 11)).trim(), now = getComputedStyle(r).fill;
      const delay = 420 + i * 120;
      r.style.transformBox = 'fill-box'; r.style.transformOrigin = '50% 100%';
      const h = H();
      r.animate([{ fill: was, transform: `scaleY(${h / (h + LIFT)})` }, { fill: was, transform: `scaleY(${h / (h + LIFT)})`, offset: 0.12 }, { fill: now, transform: 'scaleY(1)' }], { duration: 900, delay, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
    });
  }

  return {
    host, draw, lift, veil, cellOf,
    get cells() { return cells; },
    clear: () => hand?.clear(),
    /** Whether the stripes carry their own words; and the promise that no years will stand below them either way. */
    get said() { return !!inside; },
    bare() { o.bare = true; draw(); },
    set(next) { list = next; draw(); },
    /** Follows a purchase that is being typed: its stripe opens and the others make room. */
    follow(next, ms = 260) {
      cancelAnimationFrame(raf);
      const was = list.find((s) => s.outline), to = next.find((s) => s.outline);
      if (still() || !to) { list = next; draw(); return; }
      const same = was && was.date === to.date;
      const a = same ? was.cost : 0, b = to.cost, oa = same ? was.open ?? 1 : 0, ob = to.open ?? 1, t0 = performance.now();
      const step = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / ms)), e = 1 - (1 - k) ** 3; to.cost = a + (b - a) * e; to.open = oa + (ob - oa) * e; list = next; if (!host.isConnected) return; draw(); if (k < 1) raf = requestAnimationFrame(step); };
      step(t0);
    },
    /** On Save the pale stripe fills with its colour from the ground up, stands for a moment and settles among the others. */
    fill(next, id) {
      cancelAnimationFrame(raf);
      list = next;
      o.raise = id;
      o.bare = false;
      draw();
      if (still()) return;
      const [, up, said] = $('.pick', box).children, k = cellOf(id), ghost = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      if (!k) return;
      const place = `x="${up.getAttribute('x')}" y="0" width="${up.getAttribute('width')}" height="${H() + LIFT}"`;
      ghost.innerHTML = `<rect class="room" ${place}/><rect class="draft ${tone(k.s.years)}" ${place}/>`;
      $('svg', box).insertBefore(ghost, $('.pick', box));
      up.style.transformBox = 'fill-box'; up.style.transformOrigin = '50% 100%';
      up.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 620, delay: 60, easing: 'cubic-bezier(.35,.1,.15,1)', fill: 'backwards' }).finished.then(() => ghost.remove(), () => {});
      said.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: 760, easing: 'linear' });
    },
    /** Where one stripe stands in the window. */
    place(id) { const k = cellOf(id), r = box.getBoundingClientRect(); return k ? { x: r.left + k.x0, y: r.top + LIFT, w: Math.max(body(k), 3), h: H() } : null; },
    /** A stand-in for one stripe that the browser can carry into the purchase's own page, and back. */
    carry(id) {
      const k = cellOf(id);
      if (!k) return;
      const i = document.createElement('i');
      i.className = 'carry ' + tone(k.s.years);
      i.style.cssText = `left:${k.x0}px;width:${Math.max(body(k), 3)}px;height:${H()}px;top:${LIFT}px;view-transition-name:field`;
      host.append(i);
      setTimeout(() => i.remove(), 700);
    },
    destroy() { cancelAnimationFrame(raf); hand?.destroy(); unwatch(); },
  };
}
