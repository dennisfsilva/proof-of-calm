import { holdRoom } from './room';

// The words over a picture of the landing page (docs/UX.md §3): what is read in the picture stands for a while in the
// place of the text at rest, in the same cell, so nothing moves (`Readout` of landing/strip-data.tsx).

/** What the page's sentence says of one thing: its lines by name, and the words for its places. */
export type Said = { readonly sentence: ParentNode; readonly fill: Readonly<Record<string, string>> };

/** Puts the words into every place for them inside `root`. */
export function fillPlaces(root: ParentNode, fill: Readonly<Record<string, string>>): void {
  for (const place of root.querySelectorAll<HTMLElement>('[data-fill]'))
    place.textContent = fill[place.dataset.fill ?? ''] ?? '';
}

/** `place` is the page's `[data-readout]`. The function it returns shows what is read, and at null the text at rest. */
export function startReadout(place: HTMLElement): (said: Said | null) => void {
  const [rest, reading] = ['rest', 'said'].map((name) => place.querySelector(`[data-${name}]`));
  if (!rest || !reading) throw new Error('the page has no place for what is read');
  let hold: (() => void) | undefined;
  return (said) => {
    hold ??= holdRoom(place);
    if (said) {
      for (const line of reading.querySelectorAll<HTMLElement>('[data-line]')) {
        const words = said.sentence.querySelector(`[data-line="${line.dataset.line}"]`)?.cloneNode(true);
        line.replaceChildren(...(words?.childNodes ?? []));
      }
      fillPlaces(reading, said.fill);
      // A line that never breaks takes its size from how long it is.
      for (const line of reading.querySelectorAll<HTMLElement>('[data-line]'))
        line.style.setProperty('--letters', String(line.textContent?.length));
    }
    rest.classList.toggle('invisible', said !== null);
    reading.classList.toggle('invisible', said === null);
    hold();
  };
}
