/// <reference types="vite/client" />
import { type Guide, guideLanguage, parseGuide } from '@proofofcalm/content/guides';
import type { PageLanguage } from '../../lib/site/pages';

// The texts of the guide to tax, read at build time (docs/CONTENT-OPS.md): one Markdown file a language, by the reader
// `pnpm validate:content` uses. No file reaches a browser, only the page written from it.

export type Guides = Partial<Record<PageLanguage, Guide>>;

/** The guide of each file. A file with a mistake stops the build and names it, and so does one language alone. */
export function readGuides(files: Record<string, string>): Guides {
  const guides: Guides = {};
  for (const [path, source] of Object.entries(files)) {
    const read = parseGuide(path, source);
    if (!read.ok) throw new Error(read.error.map(({ code, detail }) => `${path}: ${code}: ${detail}`).join('\n'));
    guides[guideLanguage(path) as PageLanguage] = read.value;
  }
  const [only, second] = Object.keys(guides);
  if (only !== undefined && second === undefined) {
    throw new Error(`the guide is written in ${only} alone: it is one page in Portuguese and English`);
  }
  return guides;
}

/** Nothing while neither text is in the repository. */
export const guides = (): Guides =>
  readGuides(
    import.meta.glob<string>('../../../../packages/content/guides/portugal.*.md', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  );
