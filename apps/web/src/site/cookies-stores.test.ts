import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { type CalendarDate, type Prefs, PrefsSchema } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { STORE_NAMES, type StoreName } from '../../../../packages/app/src/lib/adapters/idb/database';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { loadSiteData, renderSitePage } from './render';

// Every kind of thing the code keeps in the browser, and the message of the Cookies page that says so (docs/LEGAL.md §5,
// "a new kind of thing kept in the browser gets its sentence in the pull request that adds it"). What the code keeps is
// read from the code, so a thing kept and missing from the tables below fails here until the page names it.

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
  logShowAll: "the Log's view",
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

/** Each file that writes to the browser's storage, with what it writes: a key of `KEYS`, or a prefix of its own. */
const WRITERS: Record<string, string> = {
  'apps/web/src/chunk-reload.ts': 'poc.preload-reload',
  'packages/app/src/features/record/site/kept.ts': 'poc.page-kept',
  'packages/app/src/features/record/site/record.ts': 'poc.page-record',
  'packages/app/src/lib/adapters/drafts.ts': ':draft:',
  'packages/app/src/lib/i18n/language.ts': 'poc.language',
  'packages/app/src/lib/theme/before-paint.ts': 'poc.appearance',
};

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
const WORKER = source('apps/web/src/sw.ts');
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
    expect(page, message).toContain(words);
  }
}

describe('each thing the code keeps in the browser has its sentence on the Cookies page', () => {
  it('the stores of the one database, which one file opens', () => {
    expect(Object.keys(DATABASE).sort()).toEqual([...STORE_NAMES].sort());
    for (const message of Object.values(DATABASE).flat()) shows(message);
    // The new app's own database (ADR-0071 item 6) fails this until the page names it.
    expect(filesWith(/\bopenDB\b|\bindexedDB\s*\.\s*open\b/)).toEqual([
      'packages/app/src/lib/adapters/idb/database.ts',
    ]);
  });

  it('what the store meta holds: the data that failed its check, and nothing else', () => {
    const written = Object.values(SOURCES).flatMap((code) =>
      [...code.matchAll(/objectStore\('meta'\)\s*\.put\([^,()]+,\s*([^)]+)\)/g)].map(([, key]) => key),
    );
    expect(new Set(written)).toEqual(new Set(['CORRUPT_KEY']));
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
    expect(filesWith(/\.setItem\(|\b(?:local|session)Storage\s*\[/)).toEqual(Object.keys(WRITERS).sort());
    for (const [path, key] of Object.entries(WRITERS)) expect(source(path), path).toContain(key);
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
    // The precache, and the date Serwist keeps of each copy to know its age.
    expect(WORKER).toContain('precacheEntries: self.__SW_MANIFEST');
    expect(english.legal.cookies.storesOffline).toContain("It keeps the app's files");
    expect(english.legal.cookies.storesOffline).toContain('It keeps the date each copy was saved');
    expect(filesWith(/\bcaches\s*\.\s*open\b|\bnew Cache(?:First|Only)\b|\bStaleWhileRevalidate\(/)).toEqual([
      'apps/web/src/sw.ts',
    ]);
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

  it('no cookie: no source writes one', () => {
    expect(filesWith(/\bdocument\s*\.\s*cookie\b|\bcookieStore\b|set-cookie/i)).toEqual([]);
  });
});
