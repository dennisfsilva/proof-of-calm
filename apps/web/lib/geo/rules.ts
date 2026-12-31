// The facts of the UK block that vercel.json carries (ADR-0029, ADR-0045 §4): the header, the country,
// the status and the not-available pages' one style text. This module imports only JSON, so the
// vercel.json writer loads it under plain `node`; uk-block.ts builds the page on top of it.
import colours from '../site/colours.json' with { type: 'json' };

/** Set by Vercel's edge from the client's IP address; a client cannot choose it in production. */
export const COUNTRY_HEADER = 'x-vercel-ip-country';
export const BLOCKED_COUNTRIES = ['GB'] as const;
/** The reason is legal (RFC 7725). */
export const BLOCKED_STATUS = 451;

/**
 * The system part of `--typeface-text` and `--typeface-serif` (packages/ui/src/styles/tokens.css): the page loads no
 * font file, so the web fonts' own names are left out. uk-block.test.ts holds each equal to its token.
 */
export const SYSTEM_SANS = '"Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';
export const SYSTEM_SERIF = 'Rockwell,"Iowan Old Style",Georgia,serif';

const palette = ({ ground, ink, ink2, rule }: typeof colours.light) =>
  `:root{--ground:${ground};--ink:${ink};--ink2:${ink2};--rule:${rule}}`;

// Sizes are in rem, so the reader's own text size counts; the side padding is not, so it takes no room from the words.
const BASE = [
  ':root{--pad:20px;color-scheme:light;-webkit-text-size-adjust:100%;text-size-adjust:100%}',
  '*{box-sizing:border-box;margin:0;padding:0}',
  'body{display:flex;flex-direction:column;min-height:100vh;background:var(--ground);color:var(--ink)}',
  // styles-lint-ignore: the page has no stylesheet, so its style names the token's stack itself
  `body{font-family:${SYSTEM_SANS};font-size:1.03125rem;line-height:1.42;font-variant-numeric:lining-nums}`,
  'body{-webkit-font-smoothing:antialiased;overflow-wrap:break-word}',
  // styles-lint-ignore: the page has no stylesheet, so its style names the token's stack itself
  `h1,b,header p,main>p{font-family:${SYSTEM_SERIF}}`,
  'a{color:inherit}',
  'a:focus-visible{outline:2.5px solid var(--ink);outline-offset:2px;border-radius:3px}',
];

const HEADER = [
  'header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 1rem}',
  'header{min-height:3.75rem;padding:4px var(--pad) 0}',
  'header p{display:inline-flex;align-items:center;gap:10px;min-height:max(2.75rem,44px)}',
  'header p{font-size:1.125rem;font-weight:650;line-height:1.1;letter-spacing:-.01em}',
  'header a{display:inline-flex;align-items:center;min-width:44px;min-height:max(2.75rem,44px)}',
  'header a{color:var(--ink2);font-size:.9375rem;font-weight:500;text-underline-offset:.24em}',
  'header a{text-decoration:underline 1.5px color-mix(in srgb,currentColor 42%,transparent)}',
  'header a:hover{color:var(--ink);text-decoration-color:currentColor}',
  '@media (max-width:371px){header p{gap:7px;font-size:1.03125rem}}',
];

const MAIN = [
  'main{flex:1;padding:26px var(--pad) 0}',
  // A tenth of the screen's width, as drawn; a reader's larger text takes it further, as far as the longest word fits.
  'h1{font-size:min(2.5rem,max(10vw,min(1.9rem,13.5vw)));font-weight:650;line-height:1.05}',
  'h1{margin-left:-.02em;letter-spacing:-.032em;text-wrap:balance}',
  'main>p{margin-top:1rem;font-size:1.25rem;line-height:1.4;letter-spacing:-.012em;text-wrap:pretty}',
  'main nav{margin-top:2.125rem}',
  'ul{list-style:none;border-bottom:1px solid var(--rule)}',
  'li a{display:block;padding:14px 0 15px;border-top:1px solid var(--rule);text-decoration:none}',
  'li b{display:block;font-size:1.25rem;font-weight:650;line-height:1.25;letter-spacing:-.012em}',
  'li a:hover b{text-decoration:underline 1.5px;text-underline-offset:.2em}',
  'li span{display:block;margin-top:2px;color:var(--ink2);line-height:1.4}',
];

const FOOTER = [
  'footer{margin-top:4rem;padding:24px var(--pad) 32px;border-top:1px solid var(--rule)}',
  'footer{color:var(--ink2);font-size:.9375rem}',
];

/** From 900 px, two columns of 5 to 7: the title over both, the words and the links in the second. */
const WIDE = [
  ':root{--pad:56px}',
  'header{min-height:5.25rem}',
  'header a{font-size:1.03125rem}',
  'main{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);align-content:start;padding-top:34px}',
  'h1{grid-column:1/-1;font-size:3.75rem;line-height:1}',
  'main>p{grid-column:2;max-width:27em;margin-top:1.625rem;font-size:1.5625rem;line-height:1.34}',
  'main nav{grid-column:2;margin-top:2.75rem}',
  'li a{display:grid;grid-template-columns:1fr 1fr;gap:0 20px;align-items:baseline;padding:18px 0 19px}',
  'li b{font-size:1.375rem}',
  'li span{margin-top:0}',
  'footer{margin-top:6rem;padding:30px var(--pad) 40px}',
];

/**
 * The style of the page in both languages, drawn in docs/design-reference (docs/DESIGN.md §5): the page has none of
 * the app's stylesheets, so its colours come from lib/site/colours.json. One text, so the CSP's `style-src` carries one
 * SHA-256 (ADR-0045 §3) and the pages are static.
 */
export const NOT_AVAILABLE_STYLE = [
  palette(colours.light),
  ...BASE,
  ...HEADER,
  ...MAIN,
  ...FOOTER,
  `@media (min-width:56.25rem){${WIDE.join('')}}`,
  // Paper is white whatever the screen wears, so the night's colours are for screens only.
  `@media screen and (prefers-color-scheme:dark){:root{color-scheme:dark}${palette(colours.dark)}}`,
].join('');
