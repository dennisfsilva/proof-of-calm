/* Chart geometry and behaviour.
   It returns numbers, paths and words' positions. It sets no colour, no typeface and no size of its own.
   Needs data.js and core.js first (window.POC). Everything hangs on POC.g. */
(function (root) {
  'use strict';
  const P = root.POC;
  const { t, iso, addDays, diff } = P;
  const DAY = 86400000;
  const r1 = (n) => Math.round(n * 10) / 10;

  /** Round steps for a money axis from zero. Returns {step, top, list} in cents. `top` is the last tick at or above max. */
  function ticks(max, want = 4) {
    const m = Math.max(max, 100);
    const raw = m / want;
    const p = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw * 0.999) ?? 10 * p;
    const n = Math.ceil((m / step) * 0.9999);
    return { step, top: n * step, list: Array.from({ length: n + 1 }, (_, i) => i * step) };
  }

  /** Dates for a time axis. Years when the span is long, else months, else single days. `room` = how many labels fit. */
  function dates(from, to, room = 6) {
    const days = diff(from, to);
    const out = [];
    if (days > 700) {
      const a = +from.slice(0, 4) + (from.slice(5) === '01-01' ? 0 : 1), b = +to.slice(0, 4);
      const every = Math.max(1, Math.ceil((b - a + 1) / room));
      for (let y = b; y >= a; y -= every) out.unshift({ date: y + '-01-01', kind: 'year', year: y });
    } else if (days > 45) {
      const months = [];
      let y = +from.slice(0, 4), m = +from.slice(5, 7) + 1;
      for (;;) {
        if (m > 12) (m = 1), y++;
        const d = `${y}-${String(m).padStart(2, '0')}-01`;
        if (d > to) break;
        months.push({ date: d, kind: 'month', year: y, month: m });
        m++;
      }
      const every = [1, 2, 3, 4, 6].find((k) => months.length / k <= room) ?? 6;
      out.push(...months.filter((x) => (x.month - 1) % every === 0));
    } else {
      const every = Math.max(1, Math.ceil(days / room));
      for (let i = days; i >= 0; i -= every) out.unshift({ date: addDays(from, i), kind: 'day' });
    }
    return out;
  }

  /** date -> pixel, with .invert(pixel) -> date. */
  function scaleX(from, to, x0, x1) {
    const a = t(from), b = Math.max(t(to), a + DAY);
    const f = (d) => x0 + ((t(d) - a) / (b - a)) * (x1 - x0);
    f.invert = (px) => iso(a + Math.round(((Math.min(Math.max(px, Math.min(x0, x1)), Math.max(x0, x1)) - x0) / (x1 - x0)) * ((b - a) / DAY)) * DAY);
    f.from = from;
    f.to = to;
    return f;
  }
  /** cents -> pixel, zero at the bottom. */
  const scaleY = (top, yTop, yZero) => (v) => yZero - (v / top) * (yZero - yTop);

  /** The part of a record a range shows: 'all', '1m', '6m', '1y', '3y', '5y' or a calendar year such as '2017'.
      pace: 'day' keeps every close. 'calm' keeps every close up to about a year, the close of each week up to about five and
      a half years, and the last close of each month beyond that; the first and the latest day always stay. `every` in the
      answer says which ('day', 'week', 'month'), so that the page can say it in words. */
  function range(M, key = 'all', pace = 'day') {
    const last = M.asOf;
    let from = M.since, to = last;
    if (/^\d{4}$/.test(key)) {
      from = key + '-01-01';
      to = key + '-12-31' < last ? key + '-12-31' : last;
    } else if (key !== 'all') {
      const n = +key.slice(0, -1);
      from = key.endsWith('m') ? iso(Date.UTC(+last.slice(0, 4), +last.slice(5, 7) - 1 - n, +last.slice(8, 10))) : P.addYears(last, -n);
    }
    if (from < M.since) from = M.since;
    if (from > last) from = last;
    const all = M.series.filter((s) => s.date >= from && s.date <= to);
    const span = diff(from, to);
    const every = pace !== 'calm' || span <= 400 ? 'day' : span <= 2010 ? 'week' : 'month';
    const series = every === 'day' ? all : all.filter((s, i) => i === 0 || i === all.length - 1 || (every === 'week' ? new Date(t(s.date)).getUTCDay() === 0 : addDays(s.date, 1).endsWith('-01')));
    return { key, from, to, every, series, max: series.reduce((m, s) => Math.max(m, s.value, s.invested), 0) };
  }

  /** A line through the series. With more points than pixels it keeps each pixel's first, lowest, highest and last. */
  function line(series, X, Y, key = 'value') {
    if (!series.length) return '';
    const pts = [];
    let px = null, bucket = [];
    const flush = () => {
      if (!bucket.length) return;
      const lo = bucket.reduce((a, b) => (b[1] > a[1] ? b : a)), hi = bucket.reduce((a, b) => (b[1] < a[1] ? b : a));
      const keep = new Set([bucket[0], lo, hi, bucket.at(-1)]);
      pts.push(...bucket.filter((b) => keep.has(b)));
      bucket = [];
    };
    for (const s of series) {
      const x = X(s.date), y = Y(s[key]), k = Math.floor(x);
      if (k !== px) flush(), (px = k);
      bucket.push([x, y]);
    }
    flush();
    return pts.map(([x, y], i) => (i ? 'L' : 'M') + r1(x) + ' ' + r1(y)).join('');
  }
  /** A step line: level until the day it changes. */
  function steps(series, X, Y, key = 'invested', until = X.to) {
    let d = '', prev = null;
    for (const s of series) {
      if (prev === null) d = `M${r1(X(s.date))} ${r1(Y(s[key]))}`;
      else if (s[key] !== prev) d += `H${r1(X(s.date))}V${r1(Y(s[key]))}`;
      prev = s[key];
    }
    return series.length ? d + 'H' + r1(X(until)) : '';
  }
  /** Closes a line or a step path down to a level (cents), for a fill. */
  const close = (path, series, X, Y, level = 0) => (path ? `${path}V${r1(Y(level))}H${r1(X(series[0].date))}Z` : '');

  /** The layers of a record. Every purchase lies on the ones before it, from its day until today or until it was sold.
      A purchase keeps its shelf for good; a part that was sold ends on the day of the sale and stays in the picture.
      by: 'paid' (euros put in), 'one' (every purchase the same), 'value' (what is held, at today's close).
      Returns {total, list:[{id, p, from, to, sold, base, size, years, coin}]} with base and size in the same unit. */
  function layers(M, { by = 'paid', coin = null } = {}) {
    const list = [];
    let base = 0;
    for (const p of M.purchases) {
      if (coin && p.coin !== coin) continue;
      const parts = [...p.parts].sort((a, b) => (a.sold ? 1 : 0) - (b.sold ? 1 : 0));
      const whole = parts.reduce((n, x) => n + x.units, 0);
      for (const x of parts) {
        const size = by === 'one' ? x.units / whole : by === 'value' ? (x.sold ? 0 : P.cents(x.units, M.at[p.coin])) : x.cost;
        if (!size) continue;
        const last = list.at(-1);
        // parts of one purchase that lie at different places are one layer
        if (last && last.id === p.id && last.sold === x.sold) last.size += size;
        else list.push({ id: p.id, p, from: p.date, to: x.sold ?? M.today, sold: x.sold, base, size, years: P.age(p.date, x.sold ?? M.today).years, coin: p.coin });
        base += size;
      }
    }
    return { total: base, list };
  }

  /** The same, one layer for each year in which something was bought: for hundreds of purchases on a small screen. */
  function yearLayers(M) {
    let base = 0;
    const list = M.years.filter((y) => y.purchases).map((y) => {
      const ps = M.purchases.filter((p) => p.year === y.year);
      const l = { year: y.year, from: ps[0].date, to: M.today, base, size: y.cost, paid: y.paid, value: y.value, years: P.age(ps[0].date, M.today).years, purchases: y.purchases, sold: y.sold };
      base += y.cost;
      return l;
    });
    return { total: base, list };
  }

  /** The value itself, divided by when it was bought: what each purchase (or each year's purchases) was worth, day by day.
      The bands lie on each other, oldest at the bottom, and together they are exactly the value line; they fall when it falls.
      group: 'year' of purchase, 'age' in whole years held today, 'purchase', or 'auto' (a band for each purchase up to 40
      of them, else one for each year). A band's `years` is the whole years its first purchase has been held.
      Days are thinned to the highest and the lowest of each pixel, the same days for every band.
      Returns {days, total, bands:[{key, from, years, purchases, lo, hi}]} in cents. */
  function cake(M, r, X, { group = 'auto', coin = null } = {}) {
    const by = group === 'auto' ? (M.purchases.length <= 40 ? 'purchase' : 'year') : group;
    const keep = [];
    let px = null, b = [];
    const flush = () => {
      if (!b.length) return;
      const lo = b.reduce((a, s) => (s.value < a.value ? s : a)), hi = b.reduce((a, s) => (s.value > a.value ? s : a));
      keep.push(...[...new Set([lo, hi])].sort((x, y) => (x.date < y.date ? -1 : 1)).map((s) => s.date));
      b = [];
    };
    for (const s of r.series) { const k = Math.floor(X(s.date)); if (k !== px) flush(), (px = k); b.push(s); }
    flush();
    if (M.purchases.length <= 40) { const days = new Set(keep); for (const p of M.purchases) for (const d of [addDays(p.date, -1), p.date]) if (d >= r.from && d <= r.to) days.add(d); keep.splice(0, keep.length, ...[...days].sort()); }
    if (keep.at(-1) !== r.series.at(-1).date) keep.push(r.series.at(-1).date);
    if (keep[0] !== r.series[0].date) keep.unshift(r.series[0].date);
    // the picture runs on to today, so that a purchase made yesterday already has a width
    if (X.to > keep.at(-1) && r.to === M.asOf) keep.push(X.to);
    const bands = [];
    for (const p of M.purchases) {
      if (coin && p.coin !== coin) continue;
      const key = by === 'year' ? String(p.year) : by === 'age' ? 'a' + P.age(p.date, M.today).years : p.id;
      let k = bands.at(-1);
      if (!k || k.key !== key) bands.push((k = { key, from: p.date, purchases: [], years: P.age(p.date, M.today).years }));
      k.purchases.push(p);
    }
    const total = keep.map(() => 0);
    for (const k of bands) {
      k.lo = [...total];
      k.hi = keep.map((d, i) => {
        let v = 0;
        const on = d > M.asOf ? M.asOf : d; // today shows the latest close, which is yesterday's
        for (const c of ['BTC', 'ETH']) {
          let u = 0;
          for (const p of k.purchases) if (p.coin === c && p.date <= d) { for (const x of p.parts) if (!x.sold || x.sold > d) u += x.units; if (p.feeUnits && d < p.feeOn) u += p.feeUnits; }
          if (u) v += P.cents(u, P.close(c, on));
        }
        return (total[i] += v);
      });
    }
    return { days: keep, total, bands };
  }
  /** One band of the cake as a closed path. It rises straight up on its own first day. */
  function slice(C, k, X, Y) {
    const a = Math.max(0, C.days.findIndex((d) => d >= k.from));
    const x0 = r1(X(k.from > C.days[0] ? k.from : C.days[0]));
    let up = `M${x0} ${r1(Y(k.lo[a]))}V${r1(Y(k.hi[a]))}`, down = '';
    for (let i = a; i < C.days.length; i++) { const x = r1(X(C.days[i])); up += 'L' + x + ' ' + r1(Y(k.hi[i])); down = 'L' + x + ' ' + r1(Y(k.lo[i])) + down; }
    return up + down + 'Z';
  }
  /** The upper edges worth drawing between bands: only where a band is at least `min` pixels thick, so thin ones never turn to hatching. */
  function seams(C, X, Y, min = 5) {
    const out = [];
    for (const k of C.bands.slice(0, -1)) {
      let d = '', pen = false;
      const next = C.bands[C.bands.indexOf(k) + 1];
      for (let i = 0; i < C.days.length; i++) {
        const thick = Y(k.lo[i]) - Y(k.hi[i]), above = Y(next.lo[i]) - Y(next.hi[i]);
        if (C.days[i] >= next.from && thick >= min && above >= min) { d += (pen ? 'L' : 'M') + r1(X(C.days[i])) + ' ' + r1(Y(k.hi[i])); pen = true; } else pen = false;
      }
      if (d.includes('L')) out.push(d);
    }
    return out;
  }

  /** A band whose length is time held, with a notch in its upper edge for every whole year.
      The fifth notch is deeper and the tenth deeper still, as on a ruler. `year` = pixels for one year.
      Returns {d, width, notches:[{x, n, depth}]}. Put it at (x, y) with height h. */
  function band(age, { x = 0, y = 0, h = 12, year = 40, radius = 2, notch = 0.42, spread = 0.3 } = {}) {
    const exact = age.years + age.rest / 365.25;
    const w = Math.max(2, exact * year);
    const r = Math.min(radius, h / 2, w / 2);
    const notches = [];
    let d = `M${r1(x + r)} ${r1(y)}`;
    for (let n = 1; n <= age.years; n++) {
      const depth = h * (n % 10 === 0 ? Math.min(0.86, notch * 2) : n % 5 === 0 ? Math.min(0.72, notch * 1.6) : notch);
      const cx = x + n * year;
      const half = Math.min((h * spread) / 2 + depth * 0.18, year * 0.2, 9);
      notches.push({ x: cx, n, depth });
      // on the birthday itself the notch lies on the end of the band
      if (cx >= x + w - 0.5) d += `L${r1(x + w - half)} ${r1(y)}L${r1(x + w)} ${r1(y + depth)}`;
      else d += `L${r1(cx - half)} ${r1(y)}L${r1(cx)} ${r1(y + depth)}L${r1(Math.min(cx + half, x + w))} ${r1(y)}`;
    }
    const onEnd = notches.length && notches.at(-1).x >= x + w - 0.5;
    d += (onEnd ? '' : `L${r1(x + w - r)} ${r1(y)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + r)}`) + `V${r1(y + h - r)}Q${r1(x + w)} ${r1(y + h)} ${r1(x + w - r)} ${r1(y + h)}H${r1(x + r)}Q${r1(x)} ${r1(y + h)} ${r1(x)} ${r1(y + h - r)}V${r1(y + r)}Q${r1(x)} ${r1(y)} ${r1(x + r)} ${r1(y)}Z`;
    return { d, width: w, notches };
  }

  /** Strokes for years held, drawn as by a hand: one a year, every fifth across the four before it.
      Returns {w, h, strokes:[{d, n, across, part}]}; `part` below 1 is the year still running. */
  function strokes(age, { h = 28, gap = 8, lean = 1.2, running = true } = {}) {
    const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const part = Math.min(1, age.rest / 365.25);
    const n = age.years + (running && part > 0 ? 1 : 0);
    const out = [];
    const group = gap * 3 + gap * 1.9;
    let w = 0;
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 5), k = i % 5, q = i < age.years ? 1 : part, x0 = gap * 0.8 + g * group;
      if (k < 4) {
        const x = x0 + k * gap, j = (rnd(i + 3) - 0.5) * lean * 2, b = (rnd(i + 9) - 0.5) * lean * 2.4, a = 2 + rnd(i) * 1.6, z = h - 2 - rnd(i + 5) * 1.6;
        const end = a + (z - a) * Math.max(q, 0.06);
        out.push({ n: i + 1, across: false, part: q, d: `M${r1(x + j)} ${r1(a)}Q${r1(x + b)} ${r1((a + end) / 2)} ${r1(x - j * q)} ${r1(end)}` });
        w = Math.max(w, x + gap * 0.8);
      } else {
        const x1 = x0 - gap * 0.7, x2 = x0 + gap * 3.7, y1 = h * 0.74, y2 = h * 0.24;
        out.push({ n: i + 1, across: true, part: q, d: `M${r1(x1)} ${r1(y1)}Q${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2 + 1.4)} ${r1(x1 + (x2 - x1) * Math.max(q, 0.08))} ${r1(y1 + (y2 - y1) * Math.max(q, 0.08))}` });
        w = Math.max(w, x2 + gap * 0.5);
      }
    }
    return { w: Math.max(w, gap * 1.6), h, strokes: out };
  }

  /** A row for each year, a dot for each purchase: where in the year it was bought (0 to 1). Years without one stay, unmarked. */
  function calendar(M) {
    return M.years.map((y) => ({ year: y.year, purchases: M.purchases.filter((p) => p.year === y.year).map((p) => ({ p, at: (t(p.date) - t(y.year + '-01-01')) / DAY / 366 })) }));
  }

  /** Colour for an age in years from a list of stops, new to old, mixed in OKLab. `span` = the years the ramp covers. */
  function ramp(stops, span = 11) {
    const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
    const lab = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
    };
    const hex = ([L, a, b]) => {
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.round(Math.min(1, Math.max(0, gam(c))) * 255).toString(16).padStart(2, '0')).join('');
    };
    const L = stops.map(lab);
    return (years) => {
      const k = Math.min(1, Math.max(0, years / span)) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(k));
      return hex(L[i].map((v, j) => v + (L[i + 1][j] - v) * (k - i)));
    };
  }

  /** Makes a chart answer a finger, a mouse and the keys, in the same way.
      el: the element that takes the touch (it gets role="slider" and a tab stop). points: how many there are.
      at(x): the index for a pixel from the element's left edge. show(i): draw the marker and change the words. rest(): back to today.
      say(i): the same fact in words, for a screen reader. step: how far an arrow goes; big: Page Up and Page Down.
      A tap keeps the day until the next tap outside; a drag follows the finger; the page still scrolls up and down, and
      a thumb that scrolls past says nothing: a touch speaks when it taps, rests a moment or moves along the picture. */
  function finger(el, { points, at, show, rest, say, label, step = 1, big = 30, start }) {
    let i = null, held = false, touch = null;
    const set = (n) => {
      i = Math.max(0, Math.min(points - 1, n));
      show(i);
      el.setAttribute('aria-valuenow', i);
      el.setAttribute('aria-valuetext', say(i));
    };
    const clear = () => { i = null; held = false; el.setAttribute('aria-valuenow', points - 1); el.setAttribute('aria-valuetext', say(points - 1)); rest(); };
    Object.entries({ role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': points - 1, 'aria-valuenow': points - 1, 'aria-valuetext': say(points - 1) }).forEach(([k, v]) => el.setAttribute(k, v));
    el.style.touchAction = 'pan-y';
    const x = (e) => e.clientX - el.getBoundingClientRect().left;
    const begin = () => { if (touch) { clearTimeout(touch.wait); held = true; set(at(touch.px)); } };
    const on = {
      pointerdown: (e) => {
        el.setPointerCapture?.(e.pointerId);
        if (e.pointerType === 'mouse') { held = true; set(at(x(e))); return; }
        clearTimeout(touch?.wait);
        touch = { x: e.clientX, px: x(e), was: i, wait: setTimeout(begin, 130) };
      },
      pointermove: (e) => {
        if (e.pointerType === 'mouse' || held) set(at(x(e)));
        else if (touch) { touch.px = x(e); if (Math.abs(e.clientX - touch.x) > 6) begin(); }
      },
      pointerup: () => { if (touch && !held) begin(); touch = null; held = false; },
      pointercancel: () => {
        // the page took the touch over to scroll: whatever was said before it, is said again
        const t = touch, spoke = held;
        clearTimeout(t?.wait); touch = null; held = false;
        if (t && spoke) t.was === null ? clear() : set(t.was);
      },
      pointerleave: (e) => { if (e.pointerType === 'mouse' && document.activeElement !== el) clear(); },
      keydown: (e) => {
        const from = i ?? start ?? points - 1;
        const go = { ArrowLeft: from - step, ArrowDown: from - step, ArrowRight: from + step, ArrowUp: from + step, PageDown: from - big, PageUp: from + big, Home: 0, End: points - 1 }[e.key];
        if (go !== undefined) e.preventDefault(), set(go);
        else if (e.key === 'Escape') clear();
      },
      blur: () => clear(),
    };
    for (const k in on) el.addEventListener(k, on[k]);
    const outside = (e) => { if (i !== null && !el.contains(e.target)) clear(); };
    document.addEventListener('pointerdown', outside);
    return { set, clear, get index() { return i; }, destroy() { clearTimeout(touch?.wait); for (const k in on) el.removeEventListener(k, on[k]); document.removeEventListener('pointerdown', outside); } };
  }

  P.g = { ticks, dates, scaleX, scaleY, range, line, steps, close, layers, yearLayers, cake, slice, seams, band, strokes, calendar, ramp, finger };
})(typeof window === 'undefined' ? globalThis : window);
