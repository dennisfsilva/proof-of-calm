import { flushSync } from 'react-dom';

// For the stories of the pictures that a script measures (picture-measure.ts); no page imports it.

/** By then a ResizeObserver has told what changed before. */
export const twoFrames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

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
