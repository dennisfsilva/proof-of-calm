// How the chart answers to a finger, a mouse, the keys and a screen reader (docs/UX.md §10). No React and no package: a
// page's own script reads a chart with it too, so it takes elements and functions and does not know how it was drawn.
import { readFinger } from './read-finger';
import type { Shape } from './shape';
import { pointAt, pointByKey, type WorthLayout } from './worth-layout';

export type WorthReading = {
  layout(): WorthLayout;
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

export function readWorth(root: HTMLElement, reading: WorthReading) {
  const end = new AbortController();
  const heard = { signal: end.signal };
  const input = root.querySelector<HTMLInputElement>('input[type="range"]');
  const picture = root.querySelector<HTMLElement>('[data-slot="worth-picture"]');
  const group = root.querySelector('[data-slot="worth-hand"]');

  /** The point that is read: null at rest. */
  let point: number | null = null;
  /** What a key, a screen reader or a lifted finger chose: it comes back after a mouse, or a touch that scrolled. */
  let chosen: number | null = null;

  const count = () => reading.layout().at.length;
  const there = (index: number | null) => (index !== null && index < count() ? index : null);

  function draw() {
    const at = point ?? count() - 1;
    if (input) {
      // The end first: the browser keeps the value inside it.
      input.max = String(Math.max(0, count() - 1));
      input.value = String(at);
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

  function read(index: number | null) {
    if (index === point) return;
    point = index;
    draw();
    reading.show(index);
  }

  function choose(index: number | null) {
    chosen = index;
    read(index);
  }

  const rest = () => choose(null);

  function under(x: number) {
    const index = pointAt(reading.layout(), x - (picture?.getBoundingClientRect().left ?? 0));
    return index === -1 ? null : index;
  }

  function refresh() {
    chosen = there(chosen);
    if (there(point) === null) rest();
    draw();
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

  input?.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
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
  input?.addEventListener('input', () => choose(there(input.valueAsNumber)), heard);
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
    /** After a redraw: keeps the point that is read, by its place among the points, and draws the hand anew. */
    refresh,
    /** For another range, whose points are other days. */
    rest,
    destroy: () => end.abort(),
  };
}
