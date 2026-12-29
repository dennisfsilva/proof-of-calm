import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { faviconSvg, icons, rgba } from './generate.ts';
import { MARKS, type Mark, MONO_SHARE, markColours, partAt, type Rgba, renderMark } from './mark.ts';
import { encodeIco, encodePng } from './png.ts';

/** Width, height and the RGBA pixels of a PNG this module wrote (filter 0 on every row). */
function decode(png: Buffer): { width: number; height: number; pixels: Buffer } {
  expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const idatLength = png.readUInt32BE(33);
  const rows = inflateSync(png.subarray(41, 41 + idatLength));
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1)
    rows.copy(pixels, y * width * 4, y * (width * 4 + 1) + 1, (y + 1) * (width * 4 + 1));
  return { width, height, pixels };
}

describe('the PNG and ICO writers', () => {
  it('write a PNG that decodes to the pixels given', () => {
    const pixels = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 10, 20, 30, 40]);
    const decoded = decode(encodePng(2, 2, pixels));
    expect([decoded.width, decoded.height]).toEqual([2, 2]);
    expect([...decoded.pixels]).toEqual([...pixels]);
    expect(() => encodePng(2, 2, new Uint8Array(3))).toThrow('does not match');
  });

  it('write an ICO directory that points at each PNG', () => {
    const small = encodePng(1, 1, new Uint8Array([0, 0, 0, 255]));
    const ico = encodeIco([
      { size: 16, png: small },
      { size: 256, png: small },
    ]);
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 2]);
    expect([ico.readUInt8(6), ico.readUInt8(22)]).toEqual([16, 0]);
    expect(ico.readUInt32LE(6 + 12)).toBe(38);
    expect(ico.subarray(38, 38 + small.length)).toEqual(small);
  });
});

const tokens = readFileSync(new URL('../../packages/ui/src/styles/tokens.css', import.meta.url), 'utf8');
const WHITE = [255, 255, 255, 255];
const { day, night } = markColours(tokens);
const DAY = day.map((hex) => [...rgba(hex)]);

/** The colour at (x, y) of a decoded file. */
const pixelOf =
  ({ width, pixels }: { width: number; pixels: Buffer }) =>
  (x: number, y: number) => [...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];

/** The middle of each stripe and of each gap, along the mark's box. */
const stripeMiddles = (mark: Mark) => mark.stripes.map(([x, width]) => x + width / 2);
const gapMiddles = ({ stripes }: Mark) =>
  stripes.slice(1).map(([x], index) => {
    const [before, width] = stripes[index] ?? [0, 0];
    return (before + width + x) / 2;
  });

describe('the mark (docs/BRAND.md §4)', () => {
  it.each(Object.entries(MARKS))('is four stripes, the oldest widest: %s', (_name, mark) => {
    const middle = mark.box / 2;
    expect(stripeMiddles(mark).map((x) => partAt(mark, x, middle))).toEqual([0, 1, 2, 3]);
    expect(gapMiddles(mark).map((x) => partAt(mark, x, middle))).toEqual(['gap', 'gap', 'gap']);
    expect(Math.max(...mark.stripes.map(([, width]) => width))).toBe(mark.stripes[0]?.[1]);
    expect(partAt(mark, -1, middle)).toBeNull();
    expect(partAt(mark, middle, mark.box + 1)).toBeNull();
    // A rounded mark leaves its four corners out; a square one runs into them.
    const near = mark.box / 100;
    for (const x of [near, mark.box - near])
      for (const y of [near, mark.box - near])
        expect(partAt(mark, x, y)).toBe(mark.corner > 0 ? null : x === near ? 0 : 3);
  });

  it('takes the mark’s colours from the tokens, by day and by night', () => {
    const css = (values: string[]) => values.map((value, index) => `--mark-${index + 1}: ${value};`).join('\n');
    const light = ['#111111', '#222222', '#333333', '#444444'];
    const dark = ['#555555', '#666666', '#777777', '#888888'];
    const sheet = `/* [data-theme="dark"] { --mark-1: #000000; } */\n:root {\n${css(light)}\n}\n:root[data-theme="dark"] {\n${css(dark)}\n}`;
    expect(markColours(sheet)).toEqual({ day: light, night: dark });
    expect(day).not.toEqual(night);
  });

  it('throws when one of the mark’s colours is missing', () => {
    expect(() => markColours(tokens.replaceAll('--mark-3:', '--mark-x:'))).toThrow('--mark-3');
    const lastOnly = tokens.lastIndexOf('--mark-2:');
    expect(() => markColours(`${tokens.slice(0, lastOnly)}--mark-x:${tokens.slice(lastOnly + 9)}`)).toThrow(
      '--mark-2 by night',
    );
  });

  it('refuses a colour that is not #rrggbb', () => {
    expect(() => rgba('red')).toThrow('is not a #rrggbb colour');
  });

  it('blends an edge that falls between two pixels, by the share each part covers', () => {
    const black: Rgba = [0, 0, 0, 255];
    const pixels = renderMark(16, MARKS.plain, { stripes: [black, black, black, black], gap: null, ground: null });
    const alpha = (x: number) => pixels[(8 * 16 + x) * 4 + 3];
    // The first stripe ends at 5.2 px and the second begins at 5.8: four tenths of the pixel are inked.
    expect([alpha(4), alpha(5), alpha(6)]).toEqual([255, 102, 255]);
  });
});

describe('the icon set (docs/DESIGN.md §9)', () => {
  const set = icons();
  const file = (name: string) => decode(set[name] as Buffer);

  it('has every size the manifest and the pages name', () => {
    const sizes = Object.fromEntries(
      Object.entries(set)
        .filter(([name]) => name.endsWith('.png'))
        .map(([name, content]) => [name, decode(content as Buffer).width]),
    );
    expect(sizes).toEqual({
      'icons/icon-192.png': 192,
      'icons/icon-512.png': 512,
      'icons/icon-maskable-192.png': 192,
      'icons/icon-maskable-512.png': 512,
      'icons/icon-monochrome-512.png': 512,
      'apple-touch-icon.png': 180,
      'og.png': 1200,
    });
    const ico = set['favicon.ico'] as Buffer;
    expect(ico.readUInt16LE(4)).toBe(3);
    expect([0, 1, 2].map((index) => ico.readUInt8(6 + 16 * index))).toEqual([16, 32, 48]);
  });

  it.each(['icons/icon-192.png', 'icons/icon-512.png'])(
    'puts white between the stripes of a coloured icon and leaves its corners clear: %s',
    (name) => {
      const icon = file(name);
      const at = pixelOf(icon);
      const column = (x: number) => at(Math.floor((x / MARKS.plain.box) * icon.width), icon.height / 2);
      expect(stripeMiddles(MARKS.plain).map(column)).toEqual(DAY);
      expect(gapMiddles(MARKS.plain).map(column)).toEqual([WHITE, WHITE, WHITE]);
      const last = icon.width - 1;
      for (const x of [0, last]) for (const y of [0, last]) expect(at(x, y)[3]).toBe(0);
    },
  );

  it.each(['icons/icon-maskable-192.png', 'icons/icon-maskable-512.png'])(
    'keeps a maskable icon opaque to its corners, its four stripes inside the central 80 %%: %s',
    (name) => {
      const icon = file(name);
      expect(icon.pixels.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true);
      const at = pixelOf(icon);
      const from = Math.ceil(icon.width * 0.1);
      const kept = Array.from({ length: icon.width - 2 * from }, (_, index) => at(from + index, icon.height / 2));
      // Each stripe keeps at least a twelfth of the icon's width inside the circle a phone never cuts.
      for (const colour of DAY)
        expect(kept.filter((pixel) => String(pixel) === String(colour)).length).toBeGreaterThan(icon.width / 12);
    },
  );

  it('gives the Home Screen icon a full, opaque square', () => {
    const icon = file('apple-touch-icon.png');
    expect(icon.pixels.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true);
    const at = pixelOf(icon);
    expect([at(0, 0), at(179, 179)]).toEqual([DAY[0], DAY[3]]);
    expect(gapMiddles(MARKS.apple).map((x) => at(Math.floor(x), 90))).toEqual([WHITE, WHITE, WHITE]);
  });

  it('keeps the monochrome icon clear around and between its stripes, and whole inside the central 80 %', () => {
    const icon = file('icons/icon-monochrome-512.png');
    const at = pixelOf(icon);
    const side = MONO_SHARE * 512;
    const column = (x: number) => at(Math.floor(256 - side / 2 + (x / MARKS.mono.box) * side), 256)[3];
    expect(stripeMiddles(MARKS.mono).map(column)).toEqual([255, 255, 255, 255]);
    expect(gapMiddles(MARKS.mono).map(column)).toEqual([0, 0, 0]);
    let farthest = 0;
    for (let y = 0; y < 512; y += 1)
      for (let x = 0; x < 512; x += 1)
        if (icon.pixels[(y * 512 + x) * 4 + 3] !== 0)
          farthest = Math.max(farthest, Math.hypot(x + 0.5 - 256, y + 0.5 - 256));
    expect(farthest).toBeGreaterThan(side / 2);
    expect(farthest).toBeLessThan(0.4 * 512);
  });

  it('gives the favicon the colours of the day and of the night, and a title', () => {
    const svg = faviconSvg();
    const [light = '', dark = ''] = svg.split('@media (prefers-color-scheme:dark)');
    const css = (hex: string) => `rgb(${rgba(hex).slice(0, 3).join(' ')})`;
    for (const [index, hex] of day.entries()) expect(light).toContain(`.s${index + 1}{fill:${css(hex)}}`);
    for (const [index, hex] of night.entries()) expect(dark).toContain(`.s${index + 1}{fill:${css(hex)}}`);
    for (const [index, [x, width]] of MARKS.plain.stripes.entries())
      expect(svg).toContain(`<rect class="s${index + 1}" x="${x}" width="${width}" height="32"/>`);
    expect(svg).toContain('<title>Proof of Calm</title>');
  });

  it('makes the link’s picture the mark in the middle of white', () => {
    const card = file('og.png');
    expect([card.width, card.height]).toEqual([1200, 630]);
    const at = pixelOf(card);
    // Half the card's height: 315 px, from 442.5 to 757.5 across and from 157.5 to 472.5 down.
    for (const [x, y] of [
      [0, 0],
      [1199, 629],
      [441, 315],
      [758, 315],
      [600, 156],
      [600, 473],
      [443, 158],
    ] as const)
      expect(at(x, y)).toEqual(WHITE);
    const column = (x: number) => at(Math.floor(442.5 + (x / MARKS.plain.box) * 315), 315);
    expect(stripeMiddles(MARKS.plain).map(column)).toEqual(DAY);
    expect(gapMiddles(MARKS.plain).map(column)).toEqual([WHITE, WHITE, WHITE]);
    expect(card.pixels.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true);
  });

  it('matches the committed files', () => {
    for (const [name, content] of Object.entries(set)) {
      const committed = readFileSync(new URL(`../../apps/web/public/${name}`, import.meta.url));
      expect(Buffer.compare(committed, Buffer.from(content)), name).toBe(0);
    }
  });
});
