/**
 * Keeps what stands under a changing text where it is: `place` stays as tall as it has been at its width, which must
 * come from the page and not from the text. Call the function it returns after each change of the text. The count
 * starts over when the width changes and, until the text first changes, once the page's fonts are ready.
 */
export function holdRoom(place: HTMLElement): () => void {
  let width = Number.NaN;
  let changed = false;
  const hold = () => {
    const now = place.getBoundingClientRect().width;
    if (now !== width) place.style.minHeight = '';
    width = now;
    // Never less than the least height it has already: the box is measured with it.
    place.style.minHeight = `${place.getBoundingClientRect().height}px`;
  };
  window.addEventListener('resize', hold);
  hold();
  // `ready` answers late, and also when all fonts were there. What was held for a text that is gone is not measured again.
  document.fonts.ready.then(() => {
    if (!changed) width = Number.NaN;
    hold();
  });
  return () => {
    changed = true;
    hold();
  };
}
