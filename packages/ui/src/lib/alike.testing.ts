import { expect, waitFor } from 'storybook/test';

// For the stories that hold one picture against another, drawn in a second way; no page imports it.

const said = (value: string | null) => (value === null ? 'nothing' : value || '""');

/** "li 3", or "ol" where its parent has one. */
function nameOf(part: Element) {
  const tag = part.tagName.toLowerCase();
  const same = [...(part.parentElement?.children ?? [])].filter(({ tagName }) => tagName === part.tagName);
  return same.length > 1 ? `${tag} ${same.indexOf(part) + 1}` : tag;
}

/**
 * The first place where two parts of a page differ, in a tag, an attribute, a text or a part that only one of them has,
 * with both values: "ol > li 3 > a, style: left: 10px against left: 11px". Null when they hold the same.
 */
export function difference(one: Element, other: Element, path = ''): string | null {
  const at = path || 'itself';
  if (one.tagName !== other.tagName)
    return `${at}, tag: ${one.tagName.toLowerCase()} against ${other.tagName.toLowerCase()}`;
  for (const name of new Set([...one.getAttributeNames(), ...other.getAttributeNames()])) {
    const values = [one.getAttribute(name), other.getAttribute(name)] as const;
    if (values[0] !== values[1]) return `${at}, ${name}: ${said(values[0])} against ${said(values[1])}`;
  }
  const count = Math.max(one.childElementCount, other.childElementCount);
  if (count === 0 && one.textContent !== other.textContent)
    return `${at}, text: ${said(one.textContent)} against ${said(other.textContent)}`;
  for (let index = 0; index < count; index += 1) {
    const [mine, its] = [one.children[index], other.children[index]];
    const there = [path, nameOf((mine ?? its) as Element)].filter(Boolean).join(' > ');
    if (!mine || !its) return `${there}: ${said(mine?.outerHTML ?? null)} against ${said(its?.outerHTML ?? null)}`;
    const found = difference(mine, its, there);
    if (found) return found;
  }
  return null;
}

/** Waits until both hold the same; else the first line of the failure says where they differ. */
export const drawnAlike = (one: Element, other: Element) =>
  waitFor(() => {
    const found = difference(one, other);
    // As the message, since a value that is compared is cut after 40 letters.
    expect(found === null, found ?? '').toBe(true);
  });
