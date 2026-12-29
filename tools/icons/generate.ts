// Writes the app icons and the OG image of docs/DESIGN.md §9 into apps/web/public from the mark (mark.ts)
// and its colours (packages/ui/src/styles/tokens.css, --mark-1 to --mark-4). Deterministic: run it again
// after a change to either, and review the images.
//   node tools/icons/generate.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND } from '../../packages/app/src/lib/brand/index.ts';
import { MARKS, type Mark, MONO_SHARE, markColours, type Rgba, renderMark } from './mark.ts';
import { encodeIco, encodePng } from './png.ts';

export function rgba(hex: string): Rgba {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (match === null) throw new RangeError(`${hex} is not a #rrggbb colour`);
  return [
    Number.parseInt(match[1] ?? '', 16),
    Number.parseInt(match[2] ?? '', 16),
    Number.parseInt(match[3] ?? '', 16),
    255,
  ];
}

const { day, night } = markColours(
  readFileSync(new URL('../../packages/ui/src/styles/tokens.css', import.meta.url), 'utf8'),
);
const WHITE = rgba('#ffffff');
const BLACK = rgba('#000000');
/** The colours of the day, with white between the stripes and nothing around them. */
const COLOUR = { stripes: [rgba(day[0]), rgba(day[1]), rgba(day[2]), rgba(day[3])], gap: WHITE, ground: null } as const;
/** A monochrome icon is read for its alpha only: the system paints it. */
const INK = { stripes: [BLACK, BLACK, BLACK, BLACK], gap: null, ground: null, share: MONO_SHARE } as const;

/** The picture a link to any site page shows (apps/web/src/site/head.ts): the mark at half the card's height, on white. */
function linkPicture(): Buffer {
  const size = { width: 1200, height: 630 };
  return encodePng(size.width, size.height, renderMark(size, MARKS.plain, { ...COLOUR, ground: WHITE, share: 0.5 }));
}

/** The adaptive favicon: the mark in the colours of the day and of the night, clear between the stripes. */
export function faviconSvg(): string {
  const { box, corner, stripes } = MARKS.plain;
  // rgb() of the same colours: the styling lint allows colour functions, not hex, in markup.
  const fills = (colours: readonly string[]) =>
    colours.map((hex, index) => `.s${index + 1}{fill:rgb(${rgba(hex).slice(0, 3).join(' ')})}`).join('');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}">`,
    `<title>${BRAND.name}</title>`,
    `<style>${fills(day)}@media (prefers-color-scheme:dark){${fills(night)}}</style>`,
    `<clipPath id="corners"><rect width="${box}" height="${box}" rx="${corner}"/></clipPath>`,
    '<g clip-path="url(#corners)">',
    ...stripes.map(([x, width], index) => `<rect class="s${index + 1}" x="${x}" width="${width}" height="${box}"/>`),
    '</g>',
    '</svg>',
    '',
  ].join('\n');
}

export function icons(): Record<string, Buffer | string> {
  const png = (size: number, mark: Mark, paint: Parameters<typeof renderMark>[2] = COLOUR) =>
    encodePng(size, size, renderMark(size, mark, paint));
  return {
    'icons/icon-192.png': png(192, MARKS.plain),
    'icons/icon-512.png': png(512, MARKS.plain),
    'icons/icon-maskable-192.png': png(192, MARKS.maskable),
    'icons/icon-maskable-512.png': png(512, MARKS.maskable),
    'icons/icon-monochrome-512.png': png(512, MARKS.mono, INK),
    'apple-touch-icon.png': png(180, MARKS.apple),
    'favicon.ico': encodeIco([16, 32, 48].map((size) => ({ size, png: png(size, MARKS.plain) }))),
    'favicon.svg': faviconSvg(),
    'og.png': linkPicture(),
  };
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const publicDir = fileURLToPath(new URL('../../apps/web/public/', import.meta.url));
  for (const [name, content] of Object.entries(icons())) {
    writeFileSync(resolve(publicDir, name), content);
    console.log(`wrote apps/web/public/${name}`);
  }
}
