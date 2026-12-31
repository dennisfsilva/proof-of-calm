import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

// What a file of this folder loads with it, for the tests of what a page without React may load.

export const ownText = (file: string) =>
  file.startsWith('package ') ? '' : readFileSync(join(import.meta.dirname, `${file}.ts`), 'utf8');

/** Every file that an import leads to, by name, and a package by its own; `read` gives a file's text. */
export function reached(from: string, read = ownText): string[] {
  const queue = [from];
  for (const file of queue) {
    for (const [, path = ''] of read(file).matchAll(/(?:from |import |import\()'([^']+)'/g)) {
      const next = /^(?:\.|#lib)\//.test(path) ? basename(path) : `package ${path}`;
      if (!queue.includes(next)) queue.push(next);
    }
  }
  return queue.slice(1).sort();
}
