// How a press outside puts a picture to rest (docs/UX.md §10): the strip and the chart share it.

/**
 * A mouse rests it as it comes down, and so does the page's own event, which has no pointer. A finger or a pen may be
 * about to scroll the page to the words of what is read, so it rests the picture only as it lifts: where the browser
 * takes the touch to scroll, no lift follows.
 */
export function readOutside(root: HTMLElement, rest: () => void, end: AbortSignal): void {
  /** The finger that came down outside last: none once another has come down in the picture. */
  let finger: number | null = null;
  document.addEventListener(
    'pointerdown',
    ({ target, pointerType, pointerId }) => {
      finger = null;
      if (root.contains(target as Node)) return;
      if (pointerType === 'touch' || pointerType === 'pen') finger = pointerId;
      else rest();
    },
    { signal: end },
  );
  document.addEventListener(
    'pointerup',
    ({ pointerId }) => {
      if (pointerId !== finger) return;
      finger = null;
      rest();
    },
    { signal: end },
  );
}
