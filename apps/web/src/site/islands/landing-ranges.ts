// The row under a sample's chart that says how far back it goes (docs/UX.md §3): the markup of `Choice`, driven as
// React drives it in the app (docs/DESIGN.md §8).

/** Where a key takes the focus in a row of `count`, or null for a key that is the browser's. */
function placeByKey(key: string, from: number, count: number): number | null {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (key === 'ArrowRight') return (from + 1) % count;
  if (key === 'ArrowLeft') return (from + count - 1) % count;
  return null;
}

/** Shows the row, its first range chosen as in the chart. `choose` hears the place of another one that is pressed. */
export function startRanges(row: HTMLElement, choose: (place: number) => void): void {
  const buttons = [...row.querySelectorAll('button')];
  const stopAt = (place: number) => {
    for (const [at, button] of buttons.entries()) button.tabIndex = at === place ? 0 : -1;
  };
  for (const [place, button] of buttons.entries()) {
    button.addEventListener('focus', () => stopAt(place));
    button.addEventListener('click', () => {
      // Safari gives a pressed button no focus.
      stopAt(place);
      if (button.hasAttribute('data-pressed')) return;
      for (const one of buttons) {
        one.setAttribute('aria-pressed', String(one === button));
        one.toggleAttribute('data-pressed', one === button);
      }
      choose(place);
    });
    button.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const to = placeByKey(event.key, place, buttons.length);
      if (to === null) return;
      event.preventDefault();
      buttons[to]?.focus();
    });
  }
  stopAt(0);
  row.dataset.ready = '';
}
