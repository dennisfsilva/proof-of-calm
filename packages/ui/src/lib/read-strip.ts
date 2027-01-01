// How a strip answers to a finger, a mouse and the keys (docs/UX.md §10). No React and no package: a page's own script
// reads a strip with it too, so it takes elements and functions and does not know how the strip was drawn.
import { readFinger } from './read-finger';
import { stripeAt, stripeByKey } from './strip-layout';
import { raisedShapes, type StripFrame, type StripPicture } from './strip-shapes';

export type StripReading = {
  picture(): StripPicture;
  frame(): StripFrame;
  /** The stripe that is raised at rest, else null. */
  resting(): number | null;
  /** Null at rest. */
  show(index: number | null): void;
};

/** The narrowest link in px: a screen reader's own cursor can still be seen on a stripe of 1 px. */
const LINK = 24;

/** With a modifier a key is the browser's. */
const isHeld = (event: KeyboardEvent) => event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

export function readStrip(root: HTMLElement, reading: StripReading) {
  const end = new AbortController();
  const list = root.querySelector<HTMLElement>('[data-slot="strip-list"]');
  // Asked for each time, since purchases come and go. The same goes for a stripe: it is known by its purchase.
  const links = () => [...(list?.querySelectorAll<HTMLElement>('a, button') ?? [])];
  const cells = () => reading.picture().layout.cells;
  const orNull = (index: number) => (index === -1 ? null : index);
  const placeOf = (id: string | null) => orNull(cells().findIndex((cell) => cell.id === id));

  /** What somebody raised, and the one Tab stop: null for the stripe raised at rest, else the newest. */
  let raised: string | null = null;
  let stop: string | null = null;
  /** Where the mouse stands on the strip: null once it has left, or a finger came down. */
  let mouse: number | null = null;

  function draw() {
    const index = placeOf(raised) ?? reading.resting();
    const bars = raisedShapes(reading.picture(), index, reading.frame());
    const group = root.querySelector('[data-slot="strip-raised"]');
    group?.toggleAttribute('data-up', bars !== null);
    bars?.forEach(({ attrs }, at) => {
      for (const [name, value] of Object.entries(attrs)) group?.children[at]?.setAttribute(name, String(value));
    });
    for (const words of root.querySelectorAll('[data-words]'))
      words.toggleAttribute('data-up', bars !== null && words.getAttribute('data-words') === String(index));
  }

  function raise(index: number | null) {
    const id = index === null ? null : (cells()[index]?.id ?? null);
    // A key raises twice, by the focus and by itself, and the first may have made the page end this.
    if (id === raised || end.signal.aborted) return;
    raised = id;
    draw();
    reading.show(index);
  }

  function setStop() {
    const at = placeOf(stop) ?? orNull(reading.resting() ?? -1) ?? cells().length - 1;
    links().forEach((link, index) => {
      link.tabIndex = index === at ? 0 : -1;
    });
  }

  function layLinks() {
    if (!reading.frame().measured) return;
    const all = cells();
    links().forEach(({ style }, index) => {
      const { x0 = 0, x1 = 0 } = all[index] ?? {};
      const width = Math.max(LINK, x1 - x0);
      // Past the strip's own edge too: a screen reader presses the middle, which has to be on the stripe.
      style.left = `${(x0 + x1 - width) / 2}px`;
      style.width = `${width}px`;
    });
  }

  const under = (x: number) => stripeAt(reading.picture().layout, x - (list?.getBoundingClientRect().left ?? 0));

  /** The link under the mouse lies over the whole picture, whatever is raised, so that a click is the browser's own. */
  function layOver() {
    const index = mouse === null ? null : under(mouse);
    links().forEach((link, at) => {
      link.toggleAttribute('data-over', at === index);
    });
  }

  /**
   * A screen reader's cursor on a phone focuses a link and then touches it, which has to open it. So the focused link
   * takes presses until a mouse or a key was used here: from then on a finger only chooses.
   */
  const markUsed = () => list?.setAttribute('data-used', '');

  function follow(x: number | null) {
    mouse = x;
    if (x !== null) markUsed();
    layOver();
  }

  function refresh() {
    setStop();
    layLinks();
    layOver();
    if (placeOf(raised) === null) raise(null);
    draw();
  }

  const indexOf = (target: EventTarget | null) => links().indexOf(target as HTMLElement);
  const rest = () => raise(null);
  /** Back to the stripe that the keys stand on. */
  const leave = () => raise(orNull(links().findIndex((link) => link.matches(':focus-visible'))));

  function on<Type extends keyof HTMLElementEventMap>(
    target: EventTarget | null,
    type: Type,
    hear: (event: HTMLElementEventMap[Type]) => void,
  ) {
    target?.addEventListener(type, hear as EventListener, { signal: end.signal });
  }

  const hover = (x: number) => {
    follow(x);
    raise(under(x));
  };

  // The page can scroll the strip under a mouse that stands still, and a click may be all that comes next.
  on(list, 'pointerenter', ({ pointerType, clientX }) => {
    if (pointerType === 'mouse') follow(clientX);
  });
  on(list, 'pointerdown', ({ pointerType, clientX }) => {
    if (pointerType === 'mouse') return hover(clientX);
    follow(null);
  });
  on(list, 'pointermove', ({ pointerType, clientX }) => {
    if (pointerType === 'mouse') hover(clientX);
  });
  if (list) readFinger(list, { read: (x) => raise(under(x)), back: leave }, end.signal);
  on(list, 'pointerleave', ({ pointerType }) => {
    if (pointerType !== 'mouse') return;
    follow(null);
    leave();
  });
  on(document, 'pointerdown', ({ target }) => {
    if (!root.contains(target as Node)) rest();
  });
  // What a mouse called up goes without moving it (WCAG 2.2, 1.4.13), so Escape is heard wherever the focus is, before
  // another part can keep it. The list answers it itself, and keeps it; here it goes on to whoever it was for.
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !isHeld(event) && !list?.contains(event.target as Node)) rest();
    },
    { capture: true, signal: end.signal },
  );

  // The Tab that leads here goes down elsewhere and comes up here.
  on(list, 'keyup', markUsed);
  on(list, 'keydown', (event) => {
    markUsed();
    if (isHeld(event)) return;
    if (event.key === 'Escape' && raised !== null) {
      event.stopPropagation();
      return rest();
    }
    const to = stripeByKey(event.key, indexOf(event.target), cells().length);
    if (to === null) return;
    event.preventDefault();
    links()[to]?.focus();
    // At an end the focus stays, and Escape may have put the stripe down.
    raise(to);
  });
  on(list, 'focusin', ({ target }) => {
    const index = indexOf(target);
    stop = cells()[index]?.id ?? null;
    setStop();
    raise(index);
  });
  // Safari reports a focus that goes to nothing when somebody presses a link.
  on(root, 'focusout', ({ relatedTarget }) => {
    if (relatedTarget && !root.contains(relatedTarget as Node)) rest();
  });
  on(list, 'click', ({ target }) => {
    if (target instanceof HTMLButtonElement) raise(indexOf(target));
  });

  // A page may end a reading and start another while somebody stands on the strip: the next Tab still leaves it.
  stop = cells()[indexOf(document.activeElement)]?.id ?? null;
  refresh();
  return {
    /** After a redraw: raises again what was raised. */
    refresh,
    rest,
    /** Whoever offers the raised purchase may stay on the page without the strip, so it is put down first. */
    destroy() {
      rest();
      end.abort();
    },
  };
}
