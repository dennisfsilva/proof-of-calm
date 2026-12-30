import { createElement, Fragment, type ReactElement } from 'react';
import type { Shape } from './shape';

// A picture's shapes in React. A page without it draws the same ones with its own script.

function draw({ tag, attrs, inside }: Shape): ReactElement {
  const { class: className, 'font-size': fontSize, ...rest } = attrs;
  return createElement(tag, { ...rest, className, fontSize }, typeof inside === 'object' ? drawAll(inside) : inside);
}

/** As children and not as a list, so that no shape needs a key. */
export const drawAll = (shapes: readonly Shape[]) => createElement(Fragment, null, ...shapes.map(draw));
