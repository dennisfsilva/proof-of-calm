import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { type CalendarDate, type Prefs, PrefsSchema } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { STORE_NAMES, type StoreName } from '../../../../packages/app/src/lib/adapters/idb/database';
import learn from '../../../../packages/app/src/messages/en/learn.json';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { loadSiteData, renderSitePage } from './render';

// Every kind of thing the code keeps in the browser, and the message of the Cookies page that says so (docs/LEGAL.md §5,
// "a new kind of thing kept in the browser gets its sentence in the pull request that adds it"). What the code keeps is
// read from the sources' text, by the ways of keeping they use and the usual others, so a new thing fails here until the
// page names it. Text is not the running code: a way of keeping that this file does not know has to be added to it.

type Message = Extract<keyof typeof english.legal.cookies, `stores${string}`> | 'keeps.p1' | 'keeps.p2';

/** The stores of the earlier version's database. The type makes a new store fail the typecheck too. */
const DATABASE: Record<StoreName, readonly Message[]> = {
  plans: ['storesOffline', 'storesRecords'],
  entries: ['storesOffline', 'storesRecords'],
  prefs: ['storesSettings'],
  prices: ['storesOffline'],
  history: ['storesOffline'],
  // Emptied at each open until the sync comes (`clearBeforeSync`), so nothing stays in it.
  outbox: [],
  meta: ['storesSync'],
};

/** What the store `prefs` holds, field by field, with the words of `storesSettings` that name it. */
const PREFS: Record<keyof Prefs, string> = {
  theme: 'theme',
  motion: 'reduced motion',
  chartRange: 'chart range',
  logShowAll: 'the Log’s view',
  lastBackupAt: 'your last JSON backup',
  changedAt: 'your last change',
  dismissedBanners: 'the banners and lines you dismissed',
  reviewedAt: 'your last annual review',
};

/** Each key of localStorage and sessionStorage, as the sources write it. */
const KEYS: Record<string, readonly Message[]> = {
  'poc.appearance': ['storesSettings'],
  'poc.language': ['storesSettings'],
  'poc.preload-reload': ['storesTab'],
  'poc.page-record': ['storesRecordPage', 'keeps.p1'],
  'poc.page-kept': ['storesRecordPage', 'keeps.p1'],
};

/** Each write to the browser's storage: its file, the key as the call writes it, and the key or the prefix behind it. */
const WRITES = [
  ['apps/web/src/chunk-reload.ts', 'CHUNK_RELOAD_KEY', 'poc.preload-reload'],
  ['packages/app/src/features/record/site/kept.ts', 'KEPT_KEY', 'poc.page-kept'],
  ['packages/app/src/features/record/site/record.ts', 'RECORD_KEY', 'poc.page-record'],
  ['packages/app/src/lib/adapters/drafts.ts', 'keyOf(form, entity)', ':draft:'],
  ['packages/app/src/lib/i18n/language.ts', 'LANGUAGE_STORAGE_KEY', 'poc.language'],
  ['packages/app/src/lib/theme/before-paint.ts', 'APPEARANCE_STORAGE_KEY', 'poc.appearance'],
] as const;

/** The worker's caches, each with its age and the words that give it, and the messages that name it. */
const CACHES: Record<string, { seconds: number; messages: readonly Message[] }> = {
  prices: { seconds: 24 * 60 * 60, messages: ['storesOffline'] },
  pages: { seconds: 7 * 24 * 60 * 60, messages: ['storesOffline', 'keeps.p2'] },
  assets: { seconds: 30 * 24 * 60 * 60, messages: ['storesOffline', 'keeps.p2'] },
};

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
/** Every source file of the product and of the web host, by its path; no test, no story. */
const SOURCES = Object.fromEntries(
  ['packages/app/src', 'packages/ui/src', 'apps/web/src', 'apps/web/lib']
    .flatMap((folder) => readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !/\.(?:test|stories)\.tsx?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path) => [relative(ROOT, path).replaceAll('\\', '/'), readFileSync(path, 'utf8')]),
);
const source = (path: string) => {
  const code = SOURCES[path];
  if (code === undefined) throw new Error(`${path} is not among the sources`);
  return code;
};
/** The files whose code matches, in order; a line that is only a comment does not count. */
const filesWith = (pattern: RegExp) =>
  Object.entries(SOURCES)
    .filter(([, code]) => pattern.test(code.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '')))
    .map(([path]) => path)
    .sort();
/** Every match in the code of every source, with its file, in order. */
const matchesOf = (pattern: RegExp) =>
  Object.entries(SOURCES)
    .flatMap(([path, code]) => [...code.matchAll(pattern)].map((match) => [path, ...match.slice(1)]))
    .sort(([a = ''], [b = '']) => a.localeCompare(b));
/** How many times each source matches, for those that do. */
const countsOf = (pattern: RegExp) => {
  const counts: Record<string, number> = {};
  for (const [path = ''] of matchesOf(pattern)) counts[path] = (counts[path] ?? 0) + 1;
  return counts;
};
const WORKER = source('apps/web/src/sw.ts');
/** What the worker makes that keeps copies of answers. */
const KEEPERS = ['StaleWhileRevalidate', 'NetworkFirst', 'CacheFirst'];
/** And the rest of what it makes, which keeps none. */
const OTHERS = ['Serwist', 'ExpirationPlugin', 'NetworkOnly', 'URL', 'Date'];
/** The value of a number in the worker's source: `DAY`, or a count of them. */
const DAY = 24 * 60 * 60;
const seconds = (written: string) => (written === 'DAY' ? DAY : Number(/^(\d+) \* DAY$/.exec(written)?.[1]) * DAY);

const data = await loadSiteData('2026-12-30' as CalendarDate);
const read = (name: 'cookies' | 'pt/cookies') =>
  renderSitePage(name, { planner: [], site: [] }, data)
    .replace(/<[^>]+>/g, '')
    .replaceAll('&#x27;', "'")
    .replace(/\s+/g, ' ');
const PAGES = [
  [read('cookies'), english.legal.cookies],
  [read('pt/cookies'), portuguese.legal.cookies],
] as const;
/** The page shows the message, in both languages. */
function shows(message: Message) {
  for (const [page, cookies] of PAGES) {
    const words =
      message === 'keeps.p1' ? cookies.keeps.p1 : message === 'keeps.p2' ? cookies.keeps.p2 : cookies[message];
    expect(words.length, message).toBeGreaterThan(0);
    expect(page, message).toContain(words.replace(/<\/?en>/g, ''));
  }
}

describe('each thing the code keeps in the browser has its sentence on the Cookies page', () => {
  it('the stores of the one database, which one file opens', () => {
    expect(Object.keys(DATABASE).sort()).toEqual([...STORE_NAMES].sort());
    for (const message of Object.values(DATABASE).flat()) shows(message);
    // The new app's own database (ADR-0071 item 6) fails this until the page names it: opened in another file, or here
    // under another name.
    expect(filesWith(/\bopenDB\b|\bindexedDB\s*\.\s*open\b/)).toEqual([
      'packages/app/src/lib/adapters/idb/database.ts',
    ]);
    expect(matchesOf(/\bopenDB(?:<\w+>)?\(\s*([\w.]+)/g)).toEqual([
      ['packages/app/src/lib/adapters/idb/database.ts', 'DATABASE_NAME'],
    ]);
  });

  it('what the store meta holds: the data that failed its check, and nothing else', () => {
    expect(matchesOf(/objectStore\('meta'\)(?:\s*(\.\w+\([^()]*\)))?/g)).toEqual([
      ['packages/app/src/lib/adapters/idb-store.ts', '.get(CORRUPT_KEY)'],
      ['packages/app/src/lib/adapters/idb-store.ts', '.put(kept, CORRUPT_KEY)'],
      ['packages/app/src/lib/adapters/idb/database.ts', '.delete(DEVICE_ID_KEY)'],
    ]);
    // Besides those three calls, the store's name stands in the lists of stores, where the database is made, and in the
    // record of what failed. Any other way to write to it (a transaction of its own, a constant) adds a place.
    expect(countsOf(/'meta'/g)).toEqual({
      'packages/app/src/lib/adapters/idb-store.ts': 3,
      'packages/app/src/lib/adapters/idb/database.ts': 4,
      'packages/app/src/lib/adapters/idb/quarantine.ts': 1,
    });
  });

  it('each field of the preferences', () => {
    expect(Object.keys(PREFS).sort()).toEqual(Object.keys(PrefsSchema.def.shape).sort());
    for (const words of Object.values(PREFS)) expect(english.legal.cookies.storesSettings).toContain(words);
    shows('storesSettings');
  });

  it('each key in localStorage and sessionStorage, and each file that writes one', () => {
    const keys = Object.values(SOURCES).flatMap((code) =>
      [...code.matchAll(/['"`](poc\.[\w.:-]+)/g)].map(([, key = '']) => key),
    );
    expect([...new Set(keys)].sort()).toEqual(Object.keys(KEYS).sort());
    for (const message of Object.values(KEYS).flat()) shows(message);
    expect(matchesOf(/\.setItem\(\s*((?:[^,()]|\([^()]*\))+),/g)).toEqual(WRITES.map(([path, key]) => [path, key]));
    expect(filesWith(/\.setItem\(/)).toEqual(WRITES.map(([path]) => path));
    for (const [path, , key] of WRITES) expect(source(path), path).toContain(key);
    // And no write by name, `localStorage.x = …` or `localStorage['x'] = …`.
    const METHODS = 'getItem|setItem|removeItem|clear|key|length';
    expect(filesWith(new RegExp(`\\b(?:local|session)Storage\\s*(?:\\[|\\.(?!(?:${METHODS})\\b))`))).toEqual([]);
  });

  it('the note on the last file: only a file that holds every purchase leaves one, and the words say so', () => {
    expect(source('packages/app/src/features/record/site/kept.ts')).toContain('if (leftOut > 0) return;');
    for (const words of [english.legal.cookies.keeps.p1, english.legal.cookies.storesRecordPage])
      expect(words).toMatch(/the last file (?:it made )?with every purchase in it/);
    for (const words of [portuguese.legal.cookies.keeps.p1, portuguese.legal.cookies.storesRecordPage])
      expect(words).toMatch(/o último ficheiro (?:que criou )?com todas as compras/);
  });

  it('the drafts of the forms, under one prefix', () => {
    const drafts = source('packages/app/src/lib/adapters/drafts.ts');
    expect(/const PREFIX = `([^`]*)`/.exec(drafts)?.[1]?.replace(['$', '{BRAND.slug}'].join(''), BRAND.slug)).toBe(
      `${BRAND.slug}:draft:`,
    );
    expect(filesWith(/:draft:/)).toEqual(['packages/app/src/lib/adapters/drafts.ts']);
    shows('storesTab');
  });

  it('each cache of the worker, with its age, and the files it keeps from the start', () => {
    const constants = Object.fromEntries(
      [...WORKER.matchAll(/^const (\w+) = '([^']*)';$/gm)].map(([, name = '', value = '']) => [name, value]),
    );
    const named = [...WORKER.matchAll(/cacheName: (?:'([^']+)'|(\w+))/g)].map(
      ([, literal, constant = '']) => literal ?? constants[constant] ?? constant,
    );
    const ages = [...WORKER.matchAll(/maxAgeSeconds: ([^,}]+?) \}/g)].map(([, written = '']) => seconds(written));
    // The caches with an age, in the order of the source: a cache without one would leave the two lists uneven.
    expect(named.map((name, at) => [name, ages[at]])).toEqual(
      Object.entries(CACHES).map(([name, cache]) => [name, cache.seconds]),
    );
    expect(ages).toHaveLength(named.length);
    for (const { messages } of Object.values(CACHES)) for (const message of messages) shows(message);
    // Without a name of its own, a strategy's copies go to a cache Serwist names, with no age.
    const made = [...WORKER.matchAll(/\bnew (\w+)\(/g)].map(([, name = '']) => name);
    expect(made.filter((name) => !OTHERS.includes(name)).sort()).toEqual([...KEEPERS].sort());
    expect(made.filter((name) => KEEPERS.includes(name))).toHaveLength(named.length);
    expect(WORKER).not.toMatch(/\bcaches\s*\.\s*open\b/);
    // The precache, and the date Serwist keeps of each copy to know its age.
    expect(WORKER).toContain('precacheEntries: self.__SW_MANIFEST');
    expect(english.legal.cookies.storesOffline).toContain('It keeps the app’s files');
    expect(english.legal.cookies.storesOffline).toContain('It keeps the date each copy was saved');
    // Copies are made by Serwist's strategies or by the Cache API itself, and no other file has either.
    expect(
      filesWith(
        new RegExp(`(?:from |import\\()'@?serwist|\\bnew (?:${KEEPERS.join('|')})\\b|\\bcaches\\s*\\.\\s*open\\b`),
      ),
    ).toEqual(['apps/web/src/sw.ts']);
  });

  it('the ages in the words are the worker’s own', () => {
    const days = (name: string) => (CACHES[name]?.seconds ?? Number.NaN) / DAY;
    const [en, pt] = [english.legal.cookies, portuguese.legal.cookies];
    expect(en.keeps.p2).toContain(`pages older than ${days('pages')} days and files older than ${days('assets')}.`);
    expect(pt.keeps.p2).toContain(
      `As páginas com mais de ${days('pages')} dias e os ficheiros com mais de ${days('assets')} são apagados`,
    );
    const hours = days('prices') * 24;
    expect(en.storesOffline).toContain(`up to ${days('pages')} days and the latest price data for ${hours} hours`);
    expect(pt.storesOffline).toMatch(new RegExp(`durante ${days('pages')} dias no máximo.* durante ${hours} horas`));
  });

  it('what a page writes into its own address, which the browser’s history can keep', () => {
    const CALLS =
      /\b(?:replaceState|pushState)\(|\blocation\s*\.\s*(?:assign|replace)\(|\bnavigation\s*\.\s*navigate\(/;
    // With a space before the sign, as an assignment is formatted, and not a component's `location="…"`.
    const SETS = /\blocation(?:\s*\.\s*(?:href|hash|search|pathname))?\s+\+?=(?!=)/;
    expect(filesWith(new RegExp(`${CALLS.source}|${SETS.source}`))).toEqual([
      'apps/web/src/site/islands/holding-date.ts',
    ]);
    // The page that island stands on, by its title (packages/app/src/messages/en/learn.json, `holding.title`).
    for (const { legal } of [english, portuguese]) expect(legal.cookies.keeps.p1).toContain(learn.holding.title);
    shows('keeps.p1');
  });

  it('no cookie: no source writes one', () => {
    expect(filesWith(/\bdocument\s*\.\s*cookie\b|\bcookieStore\b|set-cookie/i)).toEqual([]);
  });
});
