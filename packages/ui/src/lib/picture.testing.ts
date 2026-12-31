import { flushSync } from 'react-dom';

// For the stories of the pictures that a script measures (picture-measure.ts); no page imports it.

/** By then a ResizeObserver has told what changed before. */
export const twoFrames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/**
 * Keeps the machine's own mouse from the page until the returned function is called: one that rests where a picture is
 * drawn enters it, and the picture answers. The events that a play makes and real touches still arrive.
 */
export function withoutOwnMouse(): () => void {
  const end = new AbortController();
  for (const type of [
    'pointerover',
    'pointerenter',
    'pointermove',
    'pointerdown',
    'pointerout',
    'pointerleave',
  ] as const)
    window.addEventListener(
      type,
      (event) => {
        if (event.isTrusted && event.pointerType === 'mouse') event.stopImmediatePropagation();
      },
      { capture: true, signal: end.signal },
    );
  return () => end.abort();
}

/**
 * Tells every picture twice, moves the page before React draws and moves it back after. All in one task, so whatever
 * the machine's speed no observer sees the move. A picture that measures only while React draws keeps what it saw.
 */
export async function movedWhileDrawing(move: () => void, back: () => void) {
  await twoFrames();
  flushSync(() => {
    // Twice: React may run the first update at once, and the second waits for the drawing.
    document.fonts.dispatchEvent(new Event('loadingdone'));
    document.fonts.dispatchEvent(new Event('loadingdone'));
    move();
  });
  back();
  await twoFrames();
}
