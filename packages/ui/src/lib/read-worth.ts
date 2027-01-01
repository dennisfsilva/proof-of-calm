// How the chart answers to a finger, a mouse, the keys and a screen reader (docs/UX.md §10). No React and no package: a
// page's own script reads a chart with it too, so it takes elements and functions and does not know how it was drawn.
import { readFinger } from './read-finger';
import type { Shape } from './shape';
import { pointAt, pointByKey, type WorthLayout } from './worth-layout';

export type WorthReading = {
  layout(): WorthLayout;
  /** The date of a point, by which a redraw finds it again. */
  day(index: number): string;
  /**
   * What lies over the picture while a point is read, the same tags with the same attributes in the same order for every
   * point, and the names of the words that give way to it.
   */
  hand(index: number): { readonly shapes: readonly Shape[]; readonly away: readonly string[] };
  /** The point in words, for a screen reader. */
  say(index: number): string;
  /** Null at rest. */
  show(index: number | null): void;
};

/** With a modifier a key is the browser's. */
const isHeld = (event: KeyboardEvent) => event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

export function readWorth(root: HTMLElement, reading: WorthReading) {
  const end = new AbortController();
  const heard = { signal: end.signal };
  const input = root.querySelector<HTMLInputElement>('input[type="range"]');
  const picture = root.querySelector<HTMLElement>('[data-slot="worth-picture"]');
  const group = root.querySelector('[data-slot="worth-hand"]');

  /** The point that is read: null at rest. */
  let point: number | null = null;
  /** The point that the page was told last. */
  let shown: number | null = null;
  /** What a key, a screen reader or a lifted finger chose: it comes back after a mouse, or a touch that scrolled. */
  let chosen: number | null = null;
  /** Of the points as they were drawn last: after a redraw another day may stand at the same place. */
  let days: readonly string[] = [];

  const count = () => reading.layout().at.length;

  function draw() {
    const at = point ?? count() - 1;
    if (input) {
      // The end first: the browser keeps the value inside it.
      input.max = String(Math.max(0, count() - 1));
      input.value = String(at);
      // The server sends it hidden: without a script it moves nothing, and without a point there is nothing to read.
      input.hidden = at < 0;
      if (at < 0) input.removeAttribute('aria-valuetext');
      else input.setAttribute('aria-valuetext', reading.say(at));
    }
    const hand = point === null ? null : reading.hand(point);
    group?.toggleAttribute('data-up', hand !== null);
    hand?.shapes.forEach(({ attrs }, place) => {
      for (const [name, value] of Object.entries(attrs)) group?.children[place]?.setAttribute(name, String(value));
    });
    for (const words of root.querySelectorAll('[data-word]'))
      words.toggleAttribute('data-away', hand?.away.includes(words.getAttribute('data-word') ?? '') ?? false);
  }

  /** Asked for its words while this draws, the page may have ended it, and has heard the last then. */
  function tell() {
    if (point === shown) return;
    shown = point;
    reading.show(point);
  }

  function read(index: number | null) {
    if (index === point) return;
    point = index;
    draw();
    tell();
  }

  function choose(index: number | null) {
    chosen = index;
    read(index);
  }

  const rest = () => choose(null);

  function under(x: number) {
    const { left = 0, width = 0 } = picture?.getBoundingClientRect() ?? {};
    // A mouse stands on whole px, the last of them one short of the edge, where the last point is.
    const stretch = width > 1 ? width / (width - 1) : 1;
    const index = pointAt(reading.layout(), (x - left) * stretch);
    return index === -1 ? null : index;
  }

  function refresh() {
    const [before, was] = [days, point];
    days = Array.from({ length: count() }, (_, index) => reading.day(index));
    if (end.signal.aborted) return;
    // Another first day is another range, and what was read in the old one is over.
    const isSameRange = before[0] === days[0];
    const found = (index: number | null) => {
      const at = index === null || !isSameRange ? -1 : days.indexOf(before[index] ?? '');
      return at === -1 ? null : at;
    };
    point = found(point);
    chosen = was !== null && point === null ? null : found(chosen);
    draw();
    tell();
  }

  const hover = ({ pointerType, clientX }: PointerEvent) => {
    if (pointerType === 'mouse') read(under(clientX));
  };
  picture?.addEventListener('pointerdown', hover, heard);
  picture?.addEventListener('pointermove', hover, heard);
  picture?.addEventListener(
    'pointerleave',
    ({ pointerType }) => {
      if (pointerType !== 'mouse') return;
      // The input takes no presses, so only a key or a screen reader brings the focus there.
      if (document.activeElement === input) read(chosen);
      else rest();
    },
    heard,
  );
  if (picture)
    readFinger(
      picture,
      { read: (x, lifted) => (lifted ? choose : read)(under(x)), back: () => read(chosen) },
      end.signal,
    );
  document.addEventListener(
    'pointerdown',
    ({ target }) => {
      if (!root.contains(target as Node)) rest();
    },
    heard,
  );
  // What a mouse called up goes without moving it (WCAG 2.2, 1.4.13), so Escape is heard wherever the focus is, before
  // another part can keep it. The slider answers it itself, and keeps it; here it goes on to whoever it was for.
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !isHeld(event) && event.target !== input) rest();
    },
    { ...heard, capture: true },
  );

  input?.addEventListener(
    'keydown',
    (event) => {
      if (isHeld(event)) return;
      if (event.key === 'Escape' && point !== null) {
        event.stopPropagation();
        return rest();
      }
      const to = pointByKey(event.key, point, count());
      if (to === null) return;
      event.preventDefault();
      choose(to);
    },
    heard,
  );
  // What a screen reader causes, and a key with a modifier.
  input?.addEventListener('input', () => choose(count() === 0 ? null : input.valueAsNumber), heard);
  // A press on the picture has read already when it takes the focus to nothing, or to a panel around the chart.
  root.addEventListener(
    'focusout',
    ({ relatedTarget }) => {
      const to = relatedTarget as Node | null;
      if (to && !root.contains(to) && !to.contains(root)) rest();
    },
    heard,
  );

  refresh();
  return {
    /** After a redraw: the hand stays on its day, and rests when that is no point any more or the range is another. */
    refresh,
    rest,
    /** Whoever says the day may stay on the page without the chart, so it is put to rest first. */
    destroy() {
      rest();
      // At rest already, in the middle of a redraw that has not told it yet.
      tell();
      end.abort();
      if (input) input.hidden = true;
    },
  };
}
