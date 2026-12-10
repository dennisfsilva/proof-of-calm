import { describe, expect, it } from 'vitest';

// The record and keep pages' Portuguese (docs/CONTENT-STYLE.md §9; M3 Done when 10): every English message of the
// record feature has a pt-PT value with the same arguments, plural branches and tags; each English word is gone from
// it, in any case, but the names that stay as they are, each read as a whole phrase (#283: word by word, never the
// whole string); and each no-break join of the English stays one (#326).

type Tree = { [key: string]: string | Tree };
const files = import.meta.glob<Tree>('../messages/*.json', { eager: true, import: 'default' });
const leaves = (node: string | Tree | undefined, path = ''): [string, string][] =>
  node === undefined
    ? []
    : typeof node === 'string'
      ? [[path, node]]
      : Object.entries(node).flatMap(([key, value]) => leaves(value, path === '' ? key : `${path}.${key}`));

const english = new Map(leaves(files['../messages/en.json']));
const portuguese = new Map(leaves(files['../messages/pt-PT.json']));

/** A message's arguments, plural or select branches and rich tags, sorted. */
function shape(message: string): string[] {
  const out: string[] = [];
  let i = 0;
  const branch = (): void => {
    while (i < message.length) {
      const rest = message.slice(i);
      const tag = /^<(\/?)(\w+)>/.exec(rest);
      if (tag) {
        out.push(`tag:${tag[1]}${tag[2]}`);
        i += tag[0].length;
      } else if (rest.startsWith('{')) argument();
      else if (rest.startsWith('}')) return;
      else i += 1;
    }
  };
  const argument = (): void => {
    const head = /^\{\s*(\w+)\s*(?:,\s*(\w+)\s*)?(,|\})/.exec(message.slice(i));
    if (!head) throw new Error(`unreadable argument at ${i}: ${message}`);
    i += head[0].length;
    if (head[3] === '}') {
      out.push(`arg:${head[1]}`);
      return;
    }
    const selectors: string[] = [];
    for (;;) {
      const next = /^\s*(}|=?\w+\s*\{)/.exec(message.slice(i));
      if (!next) throw new Error(`unreadable branch at ${i}: ${message}`);
      i += next[0].length;
      if (next[1] === '}') break;
      selectors.push(next[1]?.replace(/\s*\{$/, '') ?? '');
      branch();
      i += 1;
    }
    out.push(`${head[2]}:${head[1]}:${selectors.join('|')}`);
  };
  branch();
  return out.sort();
}

/** The words a message shows, outside its arguments and tags, branch texts included. */
const words = (message: string) =>
  message
    .replace(/\{\s*\w+\s*,\s*\w+\s*,/g, ' ')
    .replace(/\{\s*\w+\s*\}|<\/?\w+>|=?\b(?:one|other)\s*\{/g, ' ')
    .split(/[^\p{L}]+/u)
    .filter((word) => word !== '');

/**
 * The names a Portuguese value keeps as they are, each as a whole phrase with its reason (the design note of #821).
 * Each is taken out of the value before its words are compared, so a lone `of` or `Trades` elsewhere is reported.
 */
const NAMES: readonly [RegExp, string][] = [
  [/Proof of Calm/gu, 'the product’s name (ADR-0040)'],
  [/Trade Republic/gu, 'an exchange’s name'],
  // Kraken's exports as Kraken names them, only beside the Portuguese noun that names each export.
  [/Kraken \(Ledgers\)|extrato Ledgers/gu, 'Kraken’s ledger export as Kraken names it'],
  [/exportação Trades/gu, 'Kraken’s trades export as Kraken names it'],
  [/\b(?:Kraken|Bitstamp|Bitpanda)\b/gu, 'an exchange’s name'],
  [/\bBitcoin\b/gu, 'the network’s name, as in «a rede Bitcoin» (docs/CONTENT-STYLE.md §9)'],
  [/\biPhone\b/gu, 'a device’s name'],
  [/\bSafari\b/gu, 'a browser’s name'],
  [/\bJavaScript\b/gu, 'a language’s name'],
  [/\bPortugal\b/gu, 'a country’s name, the same in both'],
  [/\b(?:CSV|ZIP|JSON)\b/gu, 'a file format'],
  [/\bMB\b/gu, 'a unit'],
  [/art\.\s10\.º n\.º\s22 do CIRS/gu, 'the law’s citation, art. 10 n.º 22 of the CIRS'],
];

/** English words that are also Portuguese words with their own meaning there, lower-cased, each with its reason. */
const HOMOGRAPHS = new Map([
  ['a', 'Portuguese article and preposition'],
  ['as', 'Portuguese article'],
  ['no', 'Portuguese contraction, em + o'],
  ['do', 'Portuguese contraction, de + o'],
  ['euros', 'the currency’s plural in Portuguese too'],
  ['menu', 'Portuguese noun, a browser’s menu'],
  ['site', 'Portuguese noun, o site, the website JavaScript is turned on for'],
]);

/** A word in lower case, the same in every locale, so `Sources` and `sources` compare equal. */
const lower = (word: string) => word.toLowerCase();

/** The English words of `message` that its Portuguese value `translated` still shows, in any case, names aside. */
const leftover = (message: string, translated: string) => {
  const unnamed = NAMES.reduce((text, [name]) => text.replace(name, ' '), translated);
  const shown = new Set(words(unnamed).map(lower));
  return words(message).filter((word) => shown.has(lower(word)) && !HOMOGRAPHS.has(lower(word)));
};

/** The no-break joins of a message: U+00A0, and English's no-break hyphen U+2011, which Portuguese writes as a space. */
const NO_BREAK = /[\u00a0\u2011]/g;
const joins = (message: string) => message.match(NO_BREAK)?.length ?? 0;
/** The argument or tag each no-break join of the English follows, as `{days}` or `</count>`. */
const slotJoins = (message: string) =>
  [...message.matchAll(/(\{\w+\}|<\/\w+>)[\u00a0\u2011]/g)].map(([, slot]) => slot ?? '');

describe('the record messages in pt-PT', () => {
  it('reads the English messages', () => {
    expect(english.size).toBeGreaterThan(100);
  });

  it('give a value for every English key and no other', () => {
    expect([...portuguese.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it.each([...english])('%s keeps the arguments, branches and tags', (key, message) => {
    expect(shape(portuguese.get(key) ?? '')).toEqual(shape(message));
  });

  it.each([...english])('%s leaves no English word but the names', (key, message) => {
    expect(leftover(message, portuguese.get(key) ?? message)).toEqual([]);
  });

  it('reports a lone English word that is also part of a name', () => {
    const removed = english.get('page.status.removed') ?? '';
    expect(leftover(removed, 'Removida: a compra of <coin></coin> a <date></date>.')).toEqual(['of']);
    const cancelled = english.get('page.file.group.cancelled') ?? '';
    expect(leftover(cancelled, 'Trades e os respetivos cancelamentos')).toEqual(['Trades']);
  });

  it('reports an English word whatever its case', () => {
    expect(leftover(english.get('page.sources') ?? '', 'sources')).toEqual(['Sources']);
    expect(leftover(english.get('page.file.read') ?? '', 'read a file')).toEqual(['Read', 'file']);
  });

  it('keeps the names whole', () => {
    const formats = english.get('page.file.formats') ?? '';
    expect(formats).toContain('(Ledgers)');
    expect(leftover(formats, portuguese.get('page.file.formats') ?? '')).toEqual([]);
    expect(leftover('Proof of Calm', 'a Proof of Calm')).toEqual([]);
  });

  it('keeps the doors’ names whole and their price page’s path an argument (#772)', () => {
    for (const key of ['doors.label.bitcoin-address', 'doors.label.bitpanda']) {
      const message = english.get(key) ?? '';
      expect(message).toMatch(/Bitcoin|Bitpanda/);
      expect(leftover(message, portuguese.get(key) ?? '')).toEqual([]);
    }
    expect(leftover('My Bitpanda purchases', 'Bitpanda purchases')).toEqual(['purchases']);
    expect(english.get('doors.price.counted')).toContain('{path}');
    expect(portuguese.get('doors.price.counted')).toContain('{path}');
    for (const offer of ['yearly-pass', 'after-60-days', 'once'])
      for (const messages of [english, portuguese])
        expect(messages.get(`doors.price.offer.${offer}`)).toMatch(/^\{price\}.*\{notBuilt\}/);
  });

  it.each([...english].filter(([, message]) => joins(message) > 0))('%s keeps its no-break joins', (key, message) => {
    const translated = portuguese.get(key) ?? '';
    expect(translated.match(/\u00a0/g)?.length ?? 0).toBeGreaterThanOrEqual(joins(message));
    for (const slot of slotJoins(message)) expect(translated).toContain(`${slot}\u00a0`);
  });

  it('reads a number with each count', () => {
    expect(shape('Mostrar {count} {count, plural, one {condição} other {condições}}')).toEqual([
      'arg:count',
      'plural:count:one|other',
    ]);
    expect(words('Show {count} {count, plural, one {condition} other {conditions}}')).toEqual([
      'Show',
      'condition',
      'conditions',
    ]);
  });
});
