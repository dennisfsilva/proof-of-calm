import { expect, it } from 'vitest';
import { reached } from './reached.testing';

// Real pictures, drawn and read in a browser, are in components/script-pictures.stories.tsx.

it.each(['script-strip', 'script-worth', 'script-ruler'])(
  '%s brings no React and no other package to a page',
  (script) => {
    const files = reached(script);
    expect(files).toContain('draw-svg');
    expect(files.filter((file) => file.startsWith('package '))).toEqual([]);
  },
);
