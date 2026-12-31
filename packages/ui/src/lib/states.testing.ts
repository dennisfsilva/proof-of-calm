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

/**
 * A story's `beforeEach`: the page's rules for a pointer that can hover do not apply while the story is up, as under a
 * finger. The browser's touch emulation is no way to do this. Switched off again it leaves the pointer of the machine
 * and not the one its flags gave it, so on a machine without a mouse every later story in that browser lost its hover.
 */
export function underAFinger(): () => void {
  return setMedia(/^.*hover:\s*hover.*$/, 'not all');
}

/**
 * A story's `beforeEach`: while the story is up, the page's rules for paper apply on the screen and its rules for
 * screens do not, the dark look's colours among them.
 */
export function onPaper(): () => void {
  const undo = [setMedia(/^screen\b.*$/, 'not all'), setMedia(/^print\b/, 'all')];
  return () => {
    for (const each of undo) each();
  };
}

/** Rewrites what this finds in the condition of every `@media`, until the function it returns is called. */
function setMedia(asks: RegExp, condition: string): () => void {
  const asked = [...document.styleSheets].flatMap((sheet) => mediaRules(sheet.cssRules, asks));
  const before = asked.map((rule) => rule.media.mediaText);
  for (const rule of asked) rule.media.mediaText = rule.media.mediaText.replace(asks, condition);
  return () => {
    for (const [at, rule] of asked.entries()) rule.media.mediaText = before[at] ?? '';
  };
}

/** Every `@media` that asks for this, at any depth. */
function mediaRules(rules: CSSRuleList, asks: RegExp): CSSMediaRule[] {
  return [...rules].flatMap((rule) => {
    const inner =
      rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule ? mediaRules(rule.cssRules, asks) : [];
    return rule instanceof CSSMediaRule && asks.test(rule.media.mediaText) ? [rule, ...inner] : inner;
  });
}

/** A colour token of the look and theme on screen, written as a computed style writes it. */
export function token(name: `--${string}`): string {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
}
