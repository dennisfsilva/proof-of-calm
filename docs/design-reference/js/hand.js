/* The movements between screens, made by hand.
   The browser's own view transitions bring WebKit down (27.2: the page's process ends) when the page they leave holds a strip,
   or a button that is still springing back. The kit takes them away on Apple's engine, so there the few movements that matter
   are made here, out of plain animations of place and opacity. Everywhere else the browser does it, with the names in frame.css. */
const APPLE = /^Apple/.test(navigator.vendor);
const smooth = () => !APPLE && !still() && !!document.startViewTransition;
document.documentElement.classList.toggle('is-by-hand', APPLE);

const EASE = 'cubic-bezier(.3,.75,.2,1)', UP = [{ opacity: 0 }, { opacity: 1 }], RISE = [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }];
const go = (el, frames, o) => el?.animate(frames, { duration: 320, easing: EASE, fill: 'backwards', ...o });
const rectOf = (el) => { const r = el?.getBoundingClientRect(); return r && r.width && r.height ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
const shadeOf = (el) => el?.className.match(/\ba\d+\b/)?.[0] ?? '';
const stripNow = () => live.find((x) => x?.strip)?.strip ?? live.find((x) => x?.carry);
/** Where a purchase stands on the page that is open: the band of its row, or its stripe. */
const placeOf = (id) => rectOf($(`main [data-purchase="${id}"] .band`)) ?? stripNow()?.place(id) ?? null;
/** Everything on the page comes up, but for the one piece that is on its way. */
const comeUp = (root, keep) => { for (const x of root?.children ?? []) { if (x === keep) continue; if (keep && x.contains(keep)) comeUp(x, keep); else go(x, UP, { duration: 200, easing: 'linear' }); } };

/** Asked before a screen is left; gives back what is to be done once the next one stands at its place. */
function byHand(was, c) {
  if (still() || smooth() || !was.screen || !c.changed.includes('screen') || (isSheet(was.screen) && isSheet(c.screen))) return null; // from one form to another nothing travels
  const opens = c.screen === 'purchase' && !isSheet(was.screen), shuts = was.screen === 'purchase' && !isSheet(c.screen);
  const old = $('main .one .field'), shade = shadeOf(old), start = opens ? placeOf(c.arg) : shuts ? rectOf(old) : null;
  const strip = rectOf($('main .strip.is-shared')), sheet = isSheet(was.screen) ? $('.sheet') : null, stood = rectOf(sheet);
  return () => {
    const main = $('main'), away = { transform: isWide() ? 'translateX(100%)' : 'translateY(100%)' }, here = { transform: 'none' };
    if (isSheet(c.screen)) {
      go($('.scrim'), UP, { duration: 200, easing: 'linear' });
      go(main, [away, here], { duration: 340 });
      return;
    }
    if (sheet && stood) {
      const box = document.createElement('div'), veil = document.createElement('i');
      box.className = 'leaving';
      veil.className = 'leaving is-veil';
      box.inert = true;
      for (const x of [box, veil]) x.setAttribute('aria-hidden', 'true');
      box.style.cssText = `left:${stood.x}px;top:${stood.y}px;width:${stood.w}px;height:${stood.h}px`;
      sheet.style.margin = 0;
      box.append(sheet);
      document.body.append(veil, box);
      const end = () => { box.remove(); veil.remove(); };
      go(veil, [...UP].reverse(), { duration: 220, easing: 'linear', fill: 'both' });
      go(box, [here, away], { duration: 260, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'both' }).finished.then(end, end);
      return;
    }
    const field = $('main .one .field'), to = opens ? rectOf(field) : shuts ? placeOf(was.arg) : null;
    if (start && to) {
      /* a stripe, or the band of a row, grows into the field of its purchase; on the way back the field shrinks into it */
      const big = opens ? to : start, small = opens ? start : to, i = document.createElement('i');
      const near = { transform: `translate(${small.x - big.x}px,${small.y - big.y}px) scale(${small.w / big.w},${small.h / big.h})` };
      comeUp(main, opens ? field : null);
      i.className = `carry ${opens ? shadeOf(field) : shade}`;
      i.style.cssText = `position:fixed;left:${big.x}px;top:${big.y}px;width:${big.w}px;height:${big.h}px;transform-origin:0 0${opens ? '' : ';z-index:1'}`;
      if (opens) {
        field.before(i);
        field.classList.add('is-landing');
        go($('.field-in', field), RISE, { delay: 140, duration: 300 });
        go($('.ruler', field), UP, { delay: 260, duration: 200 });
      } else $('.app > .page').append(i);
      const end = () => { i.remove(); field?.classList.remove('is-landing'); };
      go(i, opens ? [near, here] : [here, near], { duration: 400, fill: 'both' }).finished.then(end, end);
      return;
    }
    const host = $('main .strip.is-shared'), now = rectOf(host), stays = strip && now && strip.y + strip.h > 0;
    comeUp(main, stays ? host : null);
    if (stays) go(host, [{ transform: `translateY(${strip.y - now.y}px)` }, here]);
  };
}

/** After Save: the strip opens to its larger size, and the words come up beneath it. */
function settle(host, before) {
  if (still()) return;
  const end = () => host.classList.remove('is-opening');
  host.classList.add('is-opening');
  go(host, [{ height: before + 'px' }, { height: host.offsetHeight + 'px' }]).finished.then(end, end);
  go($('.saved'), RISE, { duration: 300 });
}
