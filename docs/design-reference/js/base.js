/* Small things every screen uses. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const G = POC.g;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isWide = () => matchMedia('(min-width: 900px)').matches;
/** The purchases of Holdings and of a coin stand in columns, as in css/screens.css. */
const isTable = () => matchMedia('(min-width: 1240px)').matches;
const isSmall = () => matchMedia('(max-width: 371px)').matches;
const within = (n, a, b) => Math.min(b, Math.max(a, n));
const Cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const tone = (years) => 'a' + within(years, 0, 11);
/** This version's own settings. They live as long as the page does. */
const own = { strip: true, countryOk: false, order: 'old', range: 'all', demo: 'steady', tried: '2024-01-03', played: new Set(), arrived: null, open: new Map(), keys: true, went: 'later', imported: null, exportYear: '', find: '', only: { kind: '', coin: '' }, loose: new Map(), toMonth: null, toList: false, evenly: true };

/** Text widths, for labels that must not collide. */
const pen = document.createElement('canvas').getContext('2d');
const widthOf = (text, size, face = 'Besley', weight = 600) => { pen.font = `${weight} ${size}px ${face === 'Besley' ? 'Besley' : '"Reference Sans"'}`; return pen.measureText(text).width; };
/** Lines sit on whole pixels of the screen in hand. */
const px = () => 1 / Math.min(3, Math.max(1, Math.round(devicePixelRatio || 1)));
const snap = (x) => { const p = px(); return Math.round(x / p) * p; };
const n2 = (x) => Math.round(x * 100) / 100;

/* ---------- drawings ---------- */
let ids = 0;
const mark = (size) => { const id = 'm' + ++ids; return `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true"><clipPath id="${id}"><rect width="32" height="32" rx="7.4"/></clipPath><g clip-path="url(#${id})"><rect width="10.4" height="32" style="fill:var(--i1)"/><rect x="11.6" width="7.4" height="32" style="fill:var(--i2)"/><rect x="20.2" width="5.6" height="32" style="fill:var(--i3)"/><rect x="27" width="5" height="32" style="fill:var(--i4)"/></g></svg>`; };
const gear = (() => {
  const n = 8, p = [];
  for (let i = 0; i < n; i++) for (const [a, r] of [[-0.29, 7], [-0.17, 9.4], [0.17, 9.4], [0.29, 7]]) { const t = ((i + a) / n) * 2 * Math.PI - Math.PI / 2; p.push(`${n2(12 + r * Math.cos(t))} ${n2(12 + r * Math.sin(t))}`); }
  return `M${p.join('L')}ZM12 15.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z`;
})();
const PATHS = {
  home: 'M4 10.8 12 4l8 6.8V20h-5.6v-5.4H9.6V20H4Z',
  holdings: 'M12 3.8 20.5 8 12 12.2 3.5 8ZM3.8 12.2 12 16.3l8.2-4.1M3.8 16.2 12 20.3l8.2-4.1',
  transactions: 'M8.4 6.5H20M8.4 12H20M8.4 17.5H20M4 6.5h.6M4 12h.6M4 17.5h.6',
  plan: 'M4 6.2h16V20H4ZM4 10.4h16M8.2 3.8v4M15.8 3.8v4',
  plus: 'M12 5v14M5 12h14',
  gear,
  eye: 'M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12ZM12 14.9a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8Z',
  shut: 'M4.2 4.2l15.6 15.6M9.6 6.1A8.9 8.9 0 0 1 12 5.8c5.8 0 9.2 6.2 9.2 6.2a15.6 15.6 0 0 1-2.7 3.4M6.2 7.6A15 15 0 0 0 2.8 12s3.4 6.2 9.2 6.2c1.5 0 2.8-.4 4-1M9.9 9.9a2.9 2.9 0 0 0 4.1 4.1',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  close: 'M6 6l12 12M18 6 6 18',
  down: 'M6 9.5l6 6 6-6',
  large: 'M14 4.5h5.5V10M19.5 4.5l-6.2 6.2M10 19.5H4.5V14M4.5 19.5l6.2-6.2',
  help: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8ZM9.6 9.7a2.4 2.4 0 1 1 3.6 2.1c-.8.5-1.2 1-1.2 1.9M12 16.5v.1',
  about: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8ZM12 11.2v5M12 8v.1',
  check: 'M5 12.6 10 17.5 19.5 7',
  next: 'M9.5 5.5 16 12l-6.5 6.5',
  turn: 'M8 19V5M8 5 4.5 8.5M8 5l3.5 3.5M16 5v14M16 19l-3.5-3.5M16 19l3.5-3.5',
  find: 'M10.8 17.2a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8ZM15.5 15.5 20 20',
};
const icon = (name, size = 24, weight = 1.8) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

/* ---------- one finger, one mouse, one keyboard ----------
   The kit's `finger` with three things a strip of purchases needs: a touch says nothing until it is a tap or a move along the
   picture, so that scrolling the page past it leaves the words alone; a link beside the picture (`link`) may be pressed
   without the choice being lost; and Enter, or a mouse click, opens what is chosen. */
function follow(el, { points, at, show, rest, say, label, big = 30, open, link }) {
  let i = null, down = null, wait = 0, live = true, mouse = false;
  const aria = (n) => { el.setAttribute('aria-valuenow', n); el.setAttribute('aria-valuetext', say(n)); };
  const set = (n) => { clearTimeout(wait); n = within(n, 0, points - 1); if (n === i) return; i = n; show(n); aria(n); };
  const clear = () => { clearTimeout(wait); down = null; if (i === null) return; i = null; aria(points - 1); rest(); };
  const near = (node) => !!node && (el.contains(node) || !!link?.contains(node));
  Object.entries({ role: 'slider', tabindex: 0, 'aria-label': label, 'aria-orientation': 'horizontal', 'aria-valuemin': 0, 'aria-valuemax': Math.max(0, points - 1) }).forEach(([k, v]) => el.setAttribute(k, v));
  aria(points - 1);
  el.style.touchAction = 'pan-y';
  const x = (e) => e.clientX - el.getBoundingClientRect().left;
  const on = {
    pointerdown(e) {
      mouse = e.pointerType === 'mouse' && matchMedia('(hover: hover)').matches;
      if (e.pointerType === 'mouse') return set(at(x(e)));
      down = { x: e.clientX, y: e.clientY, px: x(e) };
      el.setPointerCapture?.(e.pointerId);
      wait = setTimeout(() => down && set(at(down.px)), 130);
    },
    pointermove(e) {
      if (e.pointerType === 'mouse') return set(at(x(e)));
      if (!down) return;
      down.px = x(e);
      if (i !== null || Math.abs(e.clientX - down.x) > 6) set(at(down.px));
    },
    pointerup(e) { if (e.pointerType !== 'mouse' && down) set(at(down.px)); down = null; },
    pointercancel: clear,
    pointerleave(e) { if (e.pointerType === 'mouse' && !el.matches(':focus-visible')) clear(); },
    /* a click opens for a mouse, which has read the words on its way there; a tap only chooses, and the link opens */
    click() { if (open && i !== null && mouse) open(i); },
    keydown(e) {
      const from = i ?? points;
      const go = { ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1, PageDown: from - big, PageUp: from + big, Home: 0, End: points - 1 }[e.key];
      if (go !== undefined) e.preventDefault(), set(go);
      else if (e.key === 'Escape' && i !== null) e.stopPropagation(), clear();
      else if (e.key === 'Enter' && open && i !== null) open(i);
    },
    focusout(e) { if (!near(e.relatedTarget)) clear(); },
  };
  for (const k in on) el.addEventListener(k, on[k]);
  const away = (e) => { if (!live || !el.isConnected) return; if (!near(e.target)) clear(); };
  document.addEventListener('pointerdown', away);
  /* pressing the link must not take the focus first, or the choice would be gone before the click lands */
  const holdFocus = (e) => e.preventDefault();
  link?.addEventListener('mousedown', holdFocus);
  return { set, clear, get index() { return i; }, destroy() { live = false; clearTimeout(wait); for (const k in on) el.removeEventListener(k, on[k]); document.removeEventListener('pointerdown', away); link?.removeEventListener('mousedown', holdFocus); } };
}

/** Redraws when the width changes, never on the first call. */
function onResize(el, fn) {
  let w = el.clientWidth;
  const ro = new ResizeObserver(() => { if (el.clientWidth > 60 && el.clientWidth !== w) { w = el.clientWidth; fn(); } });
  ro.observe(el);
  return () => ro.disconnect();
}
