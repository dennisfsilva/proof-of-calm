// Draws and reads a chart that a server sent, on a page without React (docs/DESIGN.md §8). The markup is the one of
// components/worth-chart.tsx with its `reading`, and that stays its only owner.
import { drawBefore } from './draw-svg';
import { watchPrinted } from './picture-measure';
import { readWorth } from './read-worth';
import type { WorthShape } from './worth-layout';
import { measureWorth, seenIn } from './worth-measure';
import { handShapes, WORTH_SERVER_FRAME, type WorthPicture, worthParts, worthPicture } from './worth-shapes';
import type { WorthFrame, WorthWords } from './worth-words';

export type WorthGiven = {
  readonly shape: WorthShape;
  readonly words: WorthWords;
  /** The date of a point, by which a redraw finds it again. */
  day(index: number): string;
  /** A point in words, for a screen reader. */
  say(index: number): string;
  /** Null at rest. */
  show(index: number | null): void;
};

/** `root` is what `WorthChart` renders. Out of sight it waits, and draws once it has a width. */
export function scriptWorth(root: HTMLElement, first: WorthGiven) {
  let given = first;
  let frame: WorthFrame | null = null;
  let picture: WorthPicture;
  let reading: ReturnType<typeof readWorth> | null = null;
  let seen = '';
  let isOver = false;

  function draw(at: WorthFrame) {
    frame = at;
    picture = worthPicture(given.shape, at, given.words, false);
    drawBefore(root.querySelector('[data-slot="worth-hand"]'), worthParts(picture, at));
    if (reading) reading.refresh();
    else
      reading = readWorth(root, {
        layout: () => picture.layout,
        day: (index) => (isOver ? '' : given.day(index)),
        hand: (index) => handShapes(picture, given.shape, index, frame ?? at),
        say: (index) => (isOver ? '' : given.say(index)),
        show: (index) => given.show(index),
      });
    // It asks the page for its days and words, and there the page may have ended this, and is asked for no more.
    if (isOver) reading.destroy();
  }

  function measure() {
    const measured = measureWorth(root);
    if (!measured) return;
    // Told several times at the start, mostly of nothing new.
    const now = seenIn(measured, root);
    if (now === seen) return;
    seen = now;
    draw(measured);
  }

  /** In parts of the width, as the server drew it. Until the chart is measured, the server's drawing still stands. */
  function drawForPaper() {
    if (!reading) return;
    // The hand is in px of the measured frame. Told that it rests, the page may end this.
    reading.rest();
    if (isOver) return;
    // Or nothing new would be seen after the print, and this drawing would stay.
    seen = '';
    draw(WORTH_SERVER_FRAME);
  }

  measure();
  const unwatch = watchPrinted(root, measure, drawForPaper);
  return {
    /** Another range, or other points of this one, in the same place. */
    change(next: WorthGiven) {
      given = next;
      if (frame && !isOver) draw(frame);
    },
    /** Puts to rest the day that somebody reads, where the page lets another picture speak. */
    rest: () => reading?.rest(),
    destroy() {
      isOver = true;
      unwatch();
      reading?.destroy();
    },
  };
}
