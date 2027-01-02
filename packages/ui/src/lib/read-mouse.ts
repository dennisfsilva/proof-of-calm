// How a mouse reads a picture (docs/UX.md §10): the strip and the chart share it, and each says what a place means. A
// place is counted from the window's left, as an event gives it.

export type MouseReading = {
  /** It is here now and has not moved yet: the page may have scrolled the picture under it. */
  enter?(x: number): void;
  read(x: number): void;
  /** `hasRead` while what stands there is its own: not where it lay still, or a finger came down after it. */
  leave(hasRead: boolean): void;
};

/**
 * Where the page scrolls a picture under a mouse that lies still, WebKit tells a move at the same place, and Chromium
 * none. So a move reads only somewhere else than where the mouse was heard last. A press always reads.
 */
export function readMouse(target: HTMLElement, { enter, read, leave }: MouseReading, end: AbortSignal): void {
  let last: PointerEvent | null = null;
  let hasRead = false;
  const on = (type: 'pointerenter' | 'pointerdown' | 'pointermove' | 'pointerleave', hear?: (x: number) => void) =>
    target.addEventListener(
      type,
      (event) => {
        if (event.pointerType !== 'mouse') {
          if (type === 'pointerdown') hasRead = false;
          return;
        }
        const isStill = event.clientX === last?.clientX && event.clientY === last.clientY;
        last = event;
        if (!isStill || type !== 'pointermove') hear?.(event.clientX);
      },
      { signal: end },
    );
  on('pointerenter', enter);
  const readHere = (x: number) => {
    hasRead = true;
    read(x);
  };
  on('pointerdown', readHere);
  on('pointermove', readHere);
  on('pointerleave', () => {
    leave(hasRead);
    hasRead = false;
  });
}
