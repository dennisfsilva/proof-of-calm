import { readFileSync } from 'node:fs';
import {
  KeepCountriesSchema,
  keepFile,
  type PageRecord,
  type Purchase,
  readCoinNames,
  readKept,
  writeKept,
} from '@proofofcalm/app/features/record/site/island';
import { BOOT_SCRIPT } from '@proofofcalm/config/vite';
import { type CalendarDate, type CoinId, CoinSchema, type Instant, type Money, type Units } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { recordCoins } from './record';
import { loadSiteData, renderSitePage, sitePages } from './render';

const planner = [
  '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/calm-sans-latin-eWyuMJI9.woff2">',
  '<link rel="stylesheet" crossorigin href="/assets/app-CxquZUos.css">',
];
const assets = { planner, site: [] };
// The dataset's index as the build reads it (scripts/build.ts); product code reads no file.
const index: unknown = JSON.parse(
  readFileSync(new URL('../../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
);
const data = await loadSiteData('2026-10-20' as CalendarDate, undefined, index);
const SITE_LINE = 'Data and tools, not advice. Crypto-assets can lose all their value.';
const footerOf = (html: string) => html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));

// The record page (ADR-0045 Deviations of 2026-12-09): the site layout without the site line, since the page's own
// door line names what it is, its foot keeping the Risk link and the legal links.
describe('the record page', () => {
  it('is written after the holding-date page, and the keep page after it', () => {
    const pages = sitePages(data);
    expect(pages.slice(pages.indexOf('en/holding-date'), pages.indexOf('en/holding-date') + 3)).toEqual([
      'en/holding-date',
      'en/record',
      'en/keep',
    ]);
  });

  it('drops the site line from its foot and keeps the Risk link, which every other public page keeps with the line', () => {
    const record = footerOf(renderSitePage('en/record', assets, data));
    expect(record).not.toContain(SITE_LINE);
    expect(record).toContain('<a href="/risk">Read the risk disclosure</a>');
    expect(record).toContain('href="/terms"');
    const holding = footerOf(renderSitePage('en/holding-date', assets, data));
    expect(holding).toContain(SITE_LINE);
    expect(holding).toContain('<a href="/risk">Read the risk disclosure</a>');
  });

  it('carries the headline, the coins of the published closes and Portugal’s chip', () => {
    const html = renderSitePage('en/record', assets, data);
    expect(html).toContain('A record of what you put into crypto and how long you have held it');
    expect(html).toContain('data-coin="BTC"');
    expect(html).toMatch(/<input type="radio" data-rule="[^"]+" [^>]*value="pt"/);
    expect(html).toContain('<link rel="canonical"');
  });

  it('carries the file part hidden until the island wires it, and the other-assets door at its fixed address', () => {
    const html = renderSitePage('en/record', assets, data);
    const part = /<section [^>]*id="record-file"[^>]*>/.exec(html)?.[0];
    expect(part).toBeDefined();
    expect(part).toMatch(/ hidden(="")?[ >]/);
    const door = /<a [^>]*href="\/en\/door\/other-assets"[^>]*>/.exec(html)?.[0];
    expect(door).toBeDefined();
    expect(door).not.toContain('target=');
  });

  it('carries the boot script with the record island once the build gives it, and no script without it', () => {
    const entry = '/assets/islands/record-ABCDEFGH.js';
    const islands = {
      boot: BOOT_SCRIPT,
      entries: { 'holding-date': '/assets/islands/holding-date-ABCDEFGH.js', record: entry },
    };
    const built = renderSitePage('en/record', assets, { ...data, islands });
    expect(built.match(/<script/g)).toHaveLength(1);
    expect(built).toContain(`<script data-entry="${entry}">${BOOT_SCRIPT}</script>\n</body>`);
    expect(renderSitePage('en/record', assets, data)).not.toContain('<script');
  });

  // ADR-0036, the Reading of 2026-12-10: the coins Kraken lists in US dollars only leave the page, while the dataset
  // keeps publishing their files.
  it('offers none of the eight coins whose closes are converted from US dollars, and still offers Bitcoin', () => {
    const eight = ['DCR', 'FF', 'LIT', 'NEXO', 'OKB', 'PEARL', 'PIEVERSE', 'STABLE'];
    const published = (index as { coins: { coin: string }[] }).coins.map((each) => each.coin);
    expect(published).toEqual(expect.arrayContaining(eight));
    const offered = recordCoins(index).map((coin) => coin.id);
    expect(offered).toContain('BTC');
    expect(offered.filter((id) => eight.includes(id))).toEqual([]);
    const html = renderSitePage('en/record', assets, data);
    for (const id of eight) expect(html).not.toContain(`data-coin="${id}"`);
  });

  // A tab's record can still hold one of the eight (ADR-0036, the Reading of 2026-12-10): the island names its line and
  // cuts its units to the coin's decimals from these, never from the search, which lists none of them.
  it('names the eight coins and their decimals for the island, apart from the search', () => {
    const html = renderSitePage('en/record', assets, data);
    const text = unescaped(/ data-unlisted-coins="([^"]*)"/.exec(html)?.[1] ?? '');
    const named = new Map(readCoinNames(text).map(({ id, name, decimals }) => [id, { name, decimals }]));
    expect([...named.keys()].toSorted()).toEqual(['DCR', 'FF', 'LIT', 'NEXO', 'OKB', 'PEARL', 'PIEVERSE', 'STABLE']);
    expect(named.get('DCR' as CoinId)).toEqual({ name: 'Decred', decimals: 4 });
    expect(named.get('FF' as CoinId)).toEqual({ name: 'Falcon Finance', decimals: 1 });
    expect(named.get('NEXO' as CoinId)).toEqual({ name: 'NEXO', decimals: 2 });
    for (const id of named.keys()) expect(html).not.toContain(`data-coin="${id}"`);
  });
});

// The keep page (docs/ROADMAP.md M3 Done when 8): the record page's foot, no script until its island exists, and out
// of search whatever the public pages' switch says, since it shows only what the tab holds.
describe('the keep page', () => {
  it('carries its title and the record page’s foot, without the site line', () => {
    const html = renderSitePage('en/keep', assets, data);
    expect(html).toContain('<title>Keep this record · ');
    const foot = footerOf(html);
    expect(foot).not.toContain(SITE_LINE);
    expect(foot).toContain('<a href="/risk">Read the risk disclosure</a>');
    expect(foot).toContain('href="/terms"');
  });

  it('carries no script, even when the build gives the islands, and stays out of search', () => {
    const islands = {
      boot: BOOT_SCRIPT,
      entries: { 'holding-date': '/assets/islands/holding-date-ABCDEFGH.js', record: '/assets/islands/record-A.js' },
    };
    const html = renderSitePage('en/keep', assets, { ...data, islands });
    expect(html).not.toContain('<script');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
  });

  // The record page lists none of the eight coins (ADR-0036, the Reading of 2026-12-10), but a tab's record can still
  // hold one, so the record file the keep page writes still holds it and restores in the app with the same purchases
  // (.claude/rules/record-page.md).
  describe('with a record holding a coin the record page no longer lists', () => {
    // The attributes the keep island parses (islands/keep.ts), as the build writes them.
    const html = renderSitePage('en/keep', assets, data);
    const attribute = (name: string): unknown =>
      JSON.parse(unescaped(new RegExp(` ${name}="([^"]*)"`).exec(html)?.[1] ?? 'null'));
    const coins = z.array(CoinSchema).parse(attribute('data-coins'));
    const countries = KeepCountriesSchema.parse(attribute('data-countries'));
    const now = '2026-12-10T10:00:00.000Z' as Instant;
    const purchase = (n: number, coin: string): Purchase => ({
      id: `00000000-0000-4000-8000-00000000000${n}`,
      coin: coin as CoinId,
      paid: '100' as Money,
      date: '2025-03-01' as CalendarDate,
      units: '0.5' as Units,
      estimated: true,
      krakenOnly: true,
      fromUsd: coin === 'NEXO',
    });
    const record = (purchases: Purchase[]): PageRecord => ({ v: 1, country: null, purchases });

    it('writes a file holding NEXO beside Bitcoin, leaves nothing out and stamps the record kept', () => {
      const both = record([purchase(1, 'NEXO'), purchase(2, 'BTC')]);
      const result = keepFile(both, coins, countries, now);
      if (!result.ok) throw new Error(result.error.code);
      expect(result.value.file.entries.map((each) => each.coin).sort()).toEqual(['BTC', 'NEXO']);
      expect(result.value.leftOut).toBe(0);
      const stored = new Map<string, string>();
      const storage = {
        setItem: (key: string, value: string) => stored.set(key, value),
        getItem: (key: string) => stored.get(key) ?? null,
      };
      writeKept(storage, both, now, result.value.leftOut);
      expect(readKept(storage)?.at).toBe(now);
    });

    it('writes a file for a record holding NEXO only', () => {
      const result = keepFile(record([purchase(1, 'NEXO')]), coins, countries, now);
      expect(result.ok && result.value.file.entries.map((each) => each.coin)).toEqual(['NEXO']);
    });
  });
});

/** React's escapes undone, so a test reads the copy as a person does. */
const unescaped = (html: string) => html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
const mainOf = (html: string) => unescaped(html.slice(html.indexOf('<main'), html.indexOf('</main>')));

// The trust block (issue #771, Settled copy; docs/LEGAL.md §4, The public record page): after the page, inside its
// main column, the six items in the settled order, the owner's two lines as the owner wrote them on 2026-12-10, and
// the source link opening the public repository in a new tab, as every outside link on the page does.
describe('the record page’s trust block', () => {
  const html = mainOf(renderSitePage('en/record', assets, data));
  const block = html.slice(html.indexOf('<section aria-labelledby="trust-title"'));
  const ITEMS = [
    'Proof of Calm is built by one person in Portugal.',
    'Its builder pays its costs. It has no investors and shows no ads.',
    'Source code',
    "What leaves this device: the pages you open, and a request for each coin's daily closes in euros, which names the coin. No amount, units, date, or row of a file is sent.",
    "The site's host receives your internet address with each request.",
    'A record file you download is a JSON file on your device: it stays there, and opens in a text editor, if Proof of Calm shuts down.',
  ];

  it('comes after the record page, last in the main column, under its heading', () => {
    expect(block).toMatch(
      /^<section aria-labelledby="trust-title"[^>]*><h2 id="trust-title"[^>]*>About Proof of Calm<\/h2>/,
    );
    expect(html.indexOf('id="record-file"')).toBeLessThan(html.indexOf('trust-title'));
    expect(block.match(/<\/section>/g)).toHaveLength(1);
    expect(block.endsWith('</section>')).toBe(true);
  });

  it('holds its items in the settled order', () => {
    const at = ITEMS.map((item) => block.indexOf(item));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("renders both owner lines in the owner's words, with no [Owner: marker left", () => {
    expect(block).not.toContain('[Owner:');
  });

  it('links the public repository in a new tab with noopener', () => {
    const link = /<a [^>]*>Source code<\/a>/.exec(block)?.[0] ?? '';
    expect(link).toContain('href="https://github.com/dennisfsilva/proof-of-calm"');
    expect(link).toContain('target="_blank"');
    expect(link).toMatch(/rel="[^"]*\bnoopener\b[^"]*"/);
  });
});
