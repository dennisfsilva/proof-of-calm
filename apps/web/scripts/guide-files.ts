// The Markdown files of the guide to tax, one a language, for the prerender (scripts/build.ts): product code reads no file.
// They do not come through Vite: the compiler of the Learn modules (packages/config/vite/learn-plugin.ts) takes every
// `.md` file, `?raw` or not, and refuses the links a guide has.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const FOLDER = 'packages/content/guides';

/** The text of each file under its path from the repository's root; nothing while neither text is there. */
export function guideFiles(root = resolve(import.meta.dirname, '../../..')): Record<string, string> {
  const folder = join(root, FOLDER);
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => /^portugal\..+\.md$/.test(name)) : [];
  return Object.fromEntries(names.map((name) => [`${FOLDER}/${name}`, readFileSync(join(folder, name), 'utf8')]));
}
