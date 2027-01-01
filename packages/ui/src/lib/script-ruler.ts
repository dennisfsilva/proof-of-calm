// Draws the ruler of another age on a page without React (docs/DESIGN.md §8). The markup is the one of
// components/age-ruler.tsx, and that stays its only owner.
import type { BandAge } from './band-geometry';
import { svgOf } from './draw-svg';
import { rulerShapes } from './ruler-shapes';

/** `root` is what `AgeRuler` renders. The picture fits any width, so nothing is measured and nothing has to end. */
export function scriptRuler(root: HTMLElement, age: BandAge): void {
  root.querySelector('svg')?.replaceChildren(svgOf(rulerShapes(age)));
}
