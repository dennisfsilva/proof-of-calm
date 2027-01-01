// Draws and reads a strip that a server sent, on a page without React (docs/DESIGN.md §8). The markup is the one of
// components/strip.tsx, and that stays its only owner.
import { drawBefore, svgOf } from './draw-svg';
import { watchPrinted } from './picture-measure';
import { readStrip } from './read-strip';
import { measureStrip } from './strip-measure';
import {
  LIST_HEIGHTS,
  SERVER_FRAME,
  type StripeFace,
  type StripFrame,
  type StripPicture,
  stripPicture,
  veilBar,
  yearRow,
} from './strip-shapes';

type StripGiven = {
  /** Those the server drew. */
  readonly stripes: readonly StripeFace[];
  /** The id of the stripe that always stands taller. */
  readonly raised: string | null;
  /** No row for the years. */
  readonly bare: boolean;
  /** The stripe that somebody raises, and null once they rest. */
  show(index: number | null): void;
};

/** The purchases of a plain strip are words until a press on one is heard. */
function makeButtons(list: Element | null) {
  for (const words of list?.querySelectorAll('li > span') ?? []) {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...words.childNodes);
    words.replaceWith(button);
  }
}

/** `root` is what `Strip` renders. Out of sight it waits, and draws once it has a width. */
export function scriptStrip(root: HTMLElement, { stripes, raised, bare, show }: StripGiven) {
  const slot = (name: string) => root.querySelector(`[data-slot="strip-${name}"]`);
  const resting = stripes.findIndex(({ id }) => id === raised);
  let frame: StripFrame;
  let picture: StripPicture;
  let reading: ReturnType<typeof readStrip> | null = null;
  let bought: number | null = null;

  function layVeil() {
    for (const [name, value] of Object.entries(veilBar(picture, bought, frame)))
      slot('veil')?.firstElementChild?.setAttribute(name, String(value));
  }

  function draw(at: StripFrame) {
    frame = at;
    picture = stripPicture(stripes, frame, false);
    // The hollow of an empty strip is the server's, and fits every width.
    if (stripes.length > 0) drawBefore(slot('raised'), picture.stripes);
    const sum = slot('sum');
    while (sum?.nextSibling) sum.nextSibling.remove();
    sum?.after(svgOf(picture.words));

    const years = bare ? [] : yearRow(picture);
    slot('years')?.remove();
    slot('picture')?.after(svgOf(years));
    const [alone, withYears] = LIST_HEIGHTS;
    for (const over of [slot('list'), slot('veil')]) {
      over?.classList.toggle(alone, years.length === 0);
      over?.classList.toggle(withYears, years.length > 0);
    }
    layVeil();
  }

  function measure() {
    const measured = measureStrip(root);
    if (!measured) return;
    draw(measured);
    if (reading) return reading.refresh();
    makeButtons(slot('list'));
    reading = readStrip(root, { picture: () => picture, frame: () => frame, resting: () => resting, show });
  }

  /** In parts of the width, as the server drew it. Until the strip is measured, the server's drawing still stands. */
  function drawForPaper() {
    if (!reading) return;
    draw(SERVER_FRAME);
    reading.refresh();
  }

  /** Veils all but the first `count` stripes, those bought by a day that is read beside the strip; null lifts it. */
  function veil(count: number | null) {
    bought = count;
    if (reading) layVeil();
  }

  measure();
  const unwatch = watchPrinted(root, measure, drawForPaper, slot('line') ?? root);
  return {
    /** Puts down what somebody reads, where the page lets another picture speak. */
    rest: () => reading?.rest(),
    veil,
    destroy() {
      veil(null);
      unwatch();
      reading?.destroy();
    },
  };
}
