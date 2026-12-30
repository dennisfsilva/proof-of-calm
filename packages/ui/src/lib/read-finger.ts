// Where a finger reads a picture (docs/UX.md §10): the strip and the chart share it, and each says what a place means.

export type FingerReading = {
  /** A place from the window's left, as an event gives it; `lifted` once the finger has chosen it. */
  read(x: number, lifted: boolean): void;
  /** The page took the touch to scroll. */
  back(): void;
};

/** A finger that scrolls the page reads nothing: it follows after this long, or this far to a side. */
const WAIT_MS = 130;
const SLIDE_PX = 6;

/** A pen counts as a finger; a mouse is the caller's. */
export function readFinger(target: HTMLElement, { read, back }: FingerReading, end: AbortSignal): void {
  let finger: { readonly from: number; at: number; follows: boolean } | null = null;
  let wait: ReturnType<typeof setTimeout> | undefined;

  const lift = () => {
    clearTimeout(wait);
    finger = null;
  };

  const heard = { signal: end };
  target.addEventListener(
    'pointerdown',
    ({ pointerType, clientX }) => {
      if (pointerType === 'mouse') return;
      lift();
      const down = { from: clientX, at: clientX, follows: false };
      finger = down;
      wait = setTimeout(() => {
        down.follows = true;
        read(down.at, false);
      }, WAIT_MS);
    },
    heard,
  );
  target.addEventListener(
    'pointermove',
    ({ pointerType, clientX }) => {
      if (pointerType === 'mouse' || !finger) return;
      finger.at = clientX;
      finger.follows ||= Math.abs(clientX - finger.from) > SLIDE_PX;
      if (finger.follows) read(clientX, false);
    },
    heard,
  );
  target.addEventListener(
    'pointerup',
    ({ clientX }) => {
      if (finger) read(clientX, true);
      lift();
    },
    heard,
  );
  target.addEventListener(
    'pointercancel',
    () => {
      lift();
      back();
    },
    heard,
  );
  end.addEventListener('abort', lift);
}
