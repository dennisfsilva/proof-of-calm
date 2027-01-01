import type { Shape } from './shape';

// A picture's shapes on a page without React; draw-shapes.ts draws the same ones with it. Element by element and never
// from a text of HTML, which the page's policy may refuse (docs/SECURITY.md §4).

export function svgOf(shapes: readonly Shape[]): DocumentFragment {
  const all = document.createDocumentFragment();
  for (const { tag, attrs, inside = '' } of shapes) {
    const one = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) one.setAttribute(name, String(value));
    one.append(typeof inside === 'string' ? inside : svgOf(inside));
    all.append(one);
  }
  return all;
}

/** Gives the shapes that stand in `group` these attributes, each in its order; with none they stay as they are. */
export function redraw(group: Element | null, all: readonly Shape['attrs'][] = []): void {
  for (const [at, attrs] of all.entries())
    for (const [name, value] of Object.entries(attrs)) group?.children[at]?.setAttribute(name, String(value));
}

/** Puts the shapes in the place of everything that stands before `mark`, which itself stays. */
export function drawBefore(mark: Element | null, shapes: readonly Shape[]): void {
  while (mark?.previousSibling) mark.previousSibling.remove();
  mark?.before(svgOf(shapes));
}
