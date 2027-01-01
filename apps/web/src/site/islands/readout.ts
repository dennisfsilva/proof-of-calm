import { holdRoom } from './room';

// The words over the pictures of the landing page (docs/UX.md §3): what is read in a picture stands for a while in the
// place of the text at rest, in the same cell, so nothing moves (`Readout` of landing/strip-data.tsx). A sample has two
// pictures and one such place, where one of them speaks at a time.

/** What the page's sentence says of one thing: its lines by name, and the words for its places. */
export type Said = {
  readonly sentence: ParentNode;
  readonly fill: Readonly<Record<string, string>>;
  /** The day of a chart, counted from 1970, which the strip beside it follows. */
  readonly day?: number;
};

/** Each has a cell of its own, with the lines of its sentences. */
export type SaidKind = 'stripe' | 'day';

/** Hears which day of a chart is read, and null once none is. */
type Follow = (day: number | null) => void;

type Voice = { readonly cell: Element; readonly rest: () => void };

/** What the pictures of one place share: its room, whose words stand there, and who follows the day in them. */
const shared = new WeakMap<HTMLElement, { hold?: () => void; speaks?: Voice | undefined; follow?: Follow }>();

/** Puts the words into every place for them inside `root`. */
export function fillPlaces(root: ParentNode, fill: Readonly<Record<string, string>>): void {
  for (const place of root.querySelectorAll<HTMLElement>('[data-fill]'))
    place.textContent = fill[place.dataset.fill ?? ''] ?? '';
}

/**
 * One picture's voice in `place`, the page's `[data-readout]`. The function it returns shows what is read, and at null
 * the text at rest. A picture that speaks puts the other to rest through that one's own `rest`, and nobody gets the
 * place back: the null of a picture that another has silenced counts for nothing. `follow` hears the day in the words.
 */
export function startReadout(
  place: HTMLElement,
  kind: SaidKind,
  rest: () => void,
  follow?: Follow,
): (said: Said | null) => void {
  const [still, cell] = ['rest', `said="${kind}"`].map((name) => place.querySelector(`[data-${name}]`));
  if (!still || !cell) throw new Error(`the page has no place for what is read: ${kind}`);
  const voice: Voice = { cell, rest };
  const ours = shared.get(place) ?? {};
  shared.set(place, ours);
  if (follow) ours.follow = follow;
  return (said) => {
    const before = ours.speaks;
    if (!said && before !== voice) return;
    ours.hold ??= holdRoom(place);
    ours.speaks = said ? voice : undefined;
    if (said) {
      if (before !== voice) before?.rest();
      for (const line of cell.querySelectorAll<HTMLElement>('[data-line]')) {
        const words = said.sentence.querySelector(`[data-line="${line.dataset.line}"]`)?.cloneNode(true);
        line.replaceChildren(...(words?.childNodes ?? []));
      }
      fillPlaces(cell, said.fill);
      // A line that never breaks takes its size from how long it is.
      for (const line of cell.querySelectorAll<HTMLElement>('[data-line]'))
        line.style.setProperty('--letters', String(line.textContent?.length));
    }
    for (const one of [still, before?.cell, cell]) one?.classList.toggle('invisible', one !== (said ? cell : still));
    ours.hold();
    ours.follow?.(said?.day ?? null);
  };
}
