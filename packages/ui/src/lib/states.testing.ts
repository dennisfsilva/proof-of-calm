// A story shows a control's states side by side, and a script cannot put a pointer or the focus on several elements
// at once. So the page's own rules are laid down a second time, answering to an attribute: an element with
// `data-shown="hover active"` is drawn as one under a pressed pointer. For stories only; no page imports it.

/** A story's `beforeEach`: `data-shown` stands for the pointer, the press and the focus while the story is up. */
export function showStates(): () => void {
  const layers = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => rule instanceof CSSLayerBlockRule);
  const style = document.createElement('style');
  // A class name such as `hover\:bg-wash` holds an escaped colon and stays; `(hover: hover)` holds a space.
  style.textContent = layers
    .map((rule) => rule.cssText)
    .join('\n')
    .replace(/(?<!\\):(hover|active|focus-visible|focus-within)\b/g, '[data-shown~="$1"]');
  document.head.append(style);
  return () => style.remove();
}

/** A colour token of the look and theme on screen, written as a computed style writes it. */
export function token(name: `--${string}`): string {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
}
