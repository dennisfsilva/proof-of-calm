/**
 * Keeps what stands under a changing text where it is: `place` stays as tall as it has been at its width, which must
 * come from the page and not from the text. Call the function it returns after each change of the text. The count
 * starts over when the width changes and once the page's fonts are ready.
 */
export function holdRoom(place: HTMLElement): () => void {
  let width = Number.NaN;
  const hold = () => {
    const now = place.getBoundingClientRect().width;
    if (now !== width) place.style.minHeight = '';
    width = now;
    // Never less than the least height it has already: the box is measured with it.
    place.style.minHeight = `${place.getBoundingClientRect().height}px`;
  };
  window.addEventListener('resize', hold);
  document.fonts.ready.then(() => {
    width = Number.NaN;
    hold();
  });
  hold();
  return hold;
}
