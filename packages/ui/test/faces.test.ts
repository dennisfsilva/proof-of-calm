import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

// The approved look's faces (src/styles/faces.css) and the two files behind them. How the files and the
// fallback's values were made: src/fonts/README.md.

const at = (path: string) => fileURLToPath(new URL(`../src/${path}`, import.meta.url));
const FILES = ['besley-latin.woff2', 'calm-text-latin.woff2'] as const;

const sheet = existsSync(at('styles/faces.css')) ? readFileSync(at('styles/faces.css'), 'utf8') : '';
const faces = [...sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@font-face\s*\{([^}]*)\}/g)].map(
  ([, body = '']) =>
    new Map(
      body
        .split(';')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line): [string, string] => {
          const colon = line.indexOf(':');
          return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
        }),
    ),
);
const named = (family: string) => faces.filter((face) => face.get('font-family') === `"${family}"`);
const source = (file: string) => `url("../fonts/${file}") format("woff2")`;

/** The name records of a WOFF2 file, by name ID (W3C WOFF2 §4.1 and §5; OpenType `name`). */
function nameRecords(file: string): [id: number, text: string][] {
  const bytes = readFileSync(at(`fonts/${file}`));
  let cursor = 48;
  const base128 = () => {
    let value = 0;
    for (;;) {
      const byte = bytes.readUInt8(cursor++);
      value = value * 128 + (byte & 0x7f);
      if (byte < 0x80) return value;
    }
  };
  let offset = 0;
  let nameAt = -1;
  for (let table = 0; table < bytes.readUInt16BE(12); table++) {
    const flags = bytes.readUInt8(cursor++);
    const tag = flags & 0x3f;
    if (tag === 0x3f) cursor += 4;
    const original = base128();
    // Only glyf (10) and loca (11) are transformed at version 0; every other table at any version but 0.
    const transformed = tag === 10 || tag === 11 ? flags >> 6 !== 3 : flags >> 6 !== 0;
    if (tag === 5) nameAt = offset;
    offset += transformed ? base128() : original;
  }
  const font = brotliDecompressSync(bytes.subarray(cursor, cursor + bytes.readUInt32BE(20)));
  const strings = nameAt + font.readUInt16BE(nameAt + 4);
  return Array.from({ length: font.readUInt16BE(nameAt + 2) }, (_, index) => {
    const record = nameAt + 6 + index * 12;
    const start = strings + font.readUInt16BE(record + 10);
    const text = Buffer.from(font.subarray(start, start + font.readUInt16BE(record + 8)));
    return [font.readUInt16BE(record + 6), text.swap16().toString('utf16le')];
  });
}

describe('the faces of the approved look', () => {
  it('declares both families from 400 to 650 with swap', () => {
    for (const [family, file] of [
      ['Besley', 'besley-latin.woff2'],
      ['Calm Text', 'calm-text-latin.woff2'],
    ] as const) {
      const face = named(family)[0];
      expect(face?.get('src'), family).toBe(source(file));
      expect(face?.get('font-weight'), family).toBe('400 650');
      expect(face?.get('font-display'), family).toBe('swap');
      expect(face?.has('unicode-range'), family).toBe(false);
    }
  });

  it('takes the narrow space and the arrow from Calm Text', () => {
    expect(named('Besley')).toHaveLength(2);
    const signs = named('Besley')[1];
    expect(signs?.get('src')).toBe(source('calm-text-latin.woff2'));
    expect(signs?.get('unicode-range')).toBe('U+202F, U+2192');
    expect(signs?.get('font-weight')).toBe('400 650');
    expect(signs?.get('font-display')).toBe('swap');
  });

  // Each system has one of the three: Windows and Apple, Linux, Android. Roboto's full name is "Roboto" in Android's
  // file and "Roboto Regular" in Google Fonts', its PostScript name the same in both.
  it('stands in with the system face of Windows, Apple, Linux and Android until Calm Text arrives', () => {
    expect(named('Calm Text Fallback')).toHaveLength(1);
    const names = named('Calm Text Fallback')[0]?.get('src')?.split(/,\s*/);
    expect(names).toEqual(['local("Arial")', 'local("Liberation Sans")', 'local("Roboto")', 'local("Roboto-Regular")']);
  });

  it("takes the stand-in's four values from the metrics, for every face it names", () => {
    const [fallback] = named('Calm Text Fallback');
    // The mean advance of the sample in src/fonts/README.md, over the units per em.
    const calm = 429.814 / 1000;
    const widths = { Arial: 934.512 / 2048, 'Liberation Sans': 934.512 / 2048, Roboto: 938 / 2048 };
    const size = calm / widths.Arial;
    const percent = (share: number) => `${Math.round(share * 10_000) / 100}%`;
    expect(fallback?.get('size-adjust')).toBe(percent(size));
    for (const [face, width] of Object.entries(widths)) {
      expect(Math.abs((width * size) / calm - 1), face).toBeLessThan(0.01);
    }
    // Calm Text's ascent of 1.024 em and descent of 0.4 em, whatever the size is adjusted to.
    expect(fallback?.get('ascent-override')).toBe(percent(1.024 / size));
    expect(fallback?.get('descent-override')).toBe(percent(0.4 / size));
    expect(fallback?.get('line-gap-override')).toBe('0%');
  });

  it('neither file is larger than 35,000 bytes', () => {
    for (const file of FILES) expect(statSync(at(`fonts/${file}`)).size, file).toBeLessThanOrEqual(35_000);
  });

  it('no family name contains Source', () => {
    expect(faces.map((face) => face.get('font-family')).join()).not.toContain('Source');
    // The copyright record (0) is the one that keeps the reserved name; 7, 13 and 14 are not in the files.
    const records = FILES.map(nameRecords);
    for (const record of records.flat().filter(([id]) => id !== 0)) expect(record[1]).not.toContain('Source');
    expect(records.map((names) => names.find(([id]) => id === 1)?.[1])).toEqual(['Besley', 'Calm Text']);
  });
});
