import type { Page } from '@playwright/test';

// Where the sheets of a printed page end, read from the PDF that Chromium prints: the one place that says what the browser
// did with `break-inside` and `break-after`. A tagged PDF lists its headings, paragraphs and lists, each with the pages
// its words are on, in plain text. Only Chromium prints to a file.

/** A heading (H1 to H6), a paragraph (P), a list (L), one of its items (LI) or another part, as Text is that no tag holds, and the sheets it is on. */
export type Printed = { readonly kind: string; readonly sheets: readonly number[] };

type Tag = { kind: string; sheet: string | undefined; inside: readonly string[] };

/** The parts of the page in their order, each before what it holds. The first sheet is 1. */
function printedParts(pdf: Buffer): Printed[] {
  const objects = new Map(
    Array.from(pdf.toString('latin1').matchAll(/(\d+) 0 obj\s(.*?)\sendobj/gs), ([, id = '', body = '']) => [id, body]),
  );
  const refs = (body: string, key: string) => {
    const [, list = '', one = ''] = new RegExp(`/${key} (?:\\[([^\\]]*)\\]|(\\d+ 0 R))`).exec(body) ?? [];
    return Array.from(`${list}${one}`.matchAll(/(\d+) 0 R/g), ([, id = '']) => id);
  };
  const tags = new Map<string, Tag>();
  const held = new Set<string>();
  for (const [id, body] of objects) {
    if (!body.includes('/Type /StructElem')) continue;
    const inside = refs(body, 'K');
    for (const part of inside) held.add(part);
    tags.set(id, { kind: /\/S \/(\w+)/.exec(body)?.[1] ?? '', sheet: refs(body, 'Pg')[0], inside });
  }
  // The pages hang from one root, a long document's in branches of their own.
  const leaves = (id: string): string[] => {
    const kids = refs(objects.get(id) ?? '', 'Kids');
    return kids.length > 0 ? kids.flatMap(leaves) : [id];
  };
  const root = [...objects].find(([, body]) => /\/Type \/Pages\b/.test(body) && !body.includes('/Parent'));
  if (!root) throw new Error('a PDF without pages');
  const sheets = leaves(root[0]);
  const on = (id: string): number[] => {
    const tag = tags.get(id);
    if (!tag) return [];
    const own = tag.sheet === undefined ? [] : [sheets.indexOf(tag.sheet) + 1];
    return [...new Set([...own, ...tag.inside.flatMap(on)])].sort((a, b) => a - b);
  };
  const walk = (id: string, loose: boolean): Printed[] => {
    const tag = tags.get(id);
    if (!tag) return [];
    const plain = tag.kind === 'NonStruct';
    const parts = tag.inside.flatMap((part) => walk(part, loose && (plain || tag.kind === 'Document')));
    if (!plain) return [{ kind: tag.kind, sheets: on(id) }, ...parts];
    // The names and values of a list of facts have no tag of their own.
    return loose && tag.sheet !== undefined ? [{ kind: 'Text', sheets: on(id) }, ...parts] : parts;
  };
  return [...tags.keys()].filter((id) => !held.has(id)).flatMap((id) => walk(id, true));
}

type Paper = {
  readonly format?: string;
  readonly landscape?: boolean;
  readonly width?: string;
  readonly height?: string;
};

/** The parts of the page on sheets of one size, with the same margin on all four sides. */
export const printed = async (page: Page, paper: Paper, margin: string): Promise<Printed[]> =>
  printedParts(
    await page.pdf({
      ...paper,
      printBackground: true,
      tagged: true,
      margin: { top: margin, right: margin, bottom: margin, left: margin },
    }),
  );

/**
 * Prints the page on sheets as wide as A4 and of many heights, without margins and with the 0.4 inch a browser leaves: where
 * the first sheet ends moves through the page, whatever the letters and the length of the text are today.
 */
export async function onManySheets(page: Page, read: (parts: Printed[], at: string) => void): Promise<void> {
  for (const margin of ['0', '0.4in'])
    for (let height = 900; height <= 1160; height += 20)
      read(
        await printed(page, { width: '210mm', height: `${height}px` }, margin),
        `${height} px high, margins of ${margin}`,
      );
}

/** Each heading that is on two sheets, or on another sheet than the start of what follows it. */
export const tornHeadings = (parts: readonly Printed[]) =>
  parts.flatMap(({ kind, sheets }, index) => {
    if (!/^H\d$/.test(kind)) return [];
    const next = parts[index + 1]?.sheets[0];
    return sheets.length === 1 && (next === undefined || next === sheets[0])
      ? []
      : [`${kind} on ${sheets.join(' and ')}, then ${next}`];
  });
