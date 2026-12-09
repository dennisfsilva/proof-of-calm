import { readFileSync } from 'node:fs';
import { BOOT_SCRIPT } from '@proofofcalm/config/vite';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { loadSiteData, renderSitePage, sitePages } from './render';

const assets = [
  '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/calm-sans-latin-eWyuMJI9.woff2">',
  '<link rel="stylesheet" crossorigin href="/assets/app-CxquZUos.css">',
];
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
    expect(sitePages(data).slice(-3)).toEqual(['en/holding-date', 'en/record', 'en/keep']);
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
});
