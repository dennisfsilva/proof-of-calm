import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import messages from '../../messages/en.json';
import ptMessages from '../../messages/pt-PT.json';
import { guideFiles } from '../../scripts/guide-files';
import { sampleCloses } from '../../scripts/sample-closes';
import { loadSiteData, renderSitePage, sitePages } from './render';

// No page the build writes shows an `[Owner:` marker nobody left there on purpose (docs/LEGAL.md §5; docs/RELEASE.md,
// Before every release). While the identity fields under `legal.owner` are drafts, in en.json and, for the three worded
// ones, in pt-PT.json, a marker on a page is one of their values, and anything else fails, a trust line's for example.
// Once no field holds a marker, no page may hold one, and the failure names each page. The Privacy notice's
// host-retention placeholder is gone: its sentence is written from the host's facts (docs/LEGAL.md §9, L2).
// The pages render as links.test.ts renders them, without the built head's hashed assets.

const MARKER = '[Owner:';
type Owner = Readonly<Record<string, string>>;

/** The owner file as the pages read it: en.json's fields and pt-PT.json's worded ones, named `pt-PT.<field>`. */
const OWNER: Owner = {
  ...messages.legal.owner,
  ...Object.fromEntries(Object.entries(ptMessages.legal.owner).map(([field, value]) => [`pt-PT.${field}`, value])),
};
type Page = readonly [name: string, html: string];

/** React's escapes and `unbroken`'s spans (long-text.tsx) undone, so a marker reads as the owner's value does. */
const unescaped = (html: string) =>
  html
    .replace(/<span class="inline-block[^"]*">([^<]*)<\/span>/g, (_, words: string) => words.replaceAll(' ', '\u{a0}'))
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');

const ASSETS = { planner: [], site: [] };
const data = await loadSiteData('2026-10-20' as CalendarDate, undefined, undefined, guideFiles(), sampleCloses());
const PAGES: readonly Page[] = sitePages(data).map((name) => [name, unescaped(renderSitePage(name, ASSETS, data))]);

/** The markers a text holds, each from `[Owner:` to its closing bracket, or to the text's end when none closes it. */
function markersIn(text: string): string[] {
  return text
    .split(MARKER)
    .slice(1)
    .map((rest) => MARKER + (rest.includes(']') ? rest.slice(0, rest.indexOf(']') + 1) : rest));
}

/** Where each marker of a page starts. */
function markerStarts(html: string): number[] {
  const starts: number[] = [];
  for (let at = html.indexOf(MARKER); at !== -1; at = html.indexOf(MARKER, at + 1)) starts.push(at);
  return starts;
}

/** The marker at a position as a person would quote it: up to its bracket, a tag or 80 characters. */
const quoted = (html: string, at: number) => html.slice(at).match(/^\[Owner:[^\]<]{0,80}\]?/)?.[0] ?? MARKER;

/** Every marker on the pages that none of the owner's fields holds. */
function strayMarkers(owner: Owner, pages: readonly Page[]): string[] {
  const allowed = Object.values(owner).flatMap(markersIn);
  return pages.flatMap(([name, html]) =>
    markerStarts(html)
      .filter((at) => !allowed.some((marker) => html.startsWith(marker, at)))
      .map((at) => `${name}: ${quoted(html, at)}`),
  );
}

/** Each page still holding a marker once no owner field holds one, with what it holds; none while a field is a draft. */
function markedOnceFilled(owner: Owner, pages: readonly Page[]): string[] {
  if (Object.values(owner).some((value) => value.includes(MARKER))) return [];
  return pages.flatMap(([name, html]) => {
    const starts = markerStarts(html);
    return starts.length === 0 ? [] : [`${name}: ${starts.map((at) => quoted(html, at)).join(' ')}`];
  });
}

/** The pages a list of findings names, once each, for the failure message, which would otherwise cut the list short. */
const pageNames = (findings: readonly string[]) =>
  [...new Set(findings.map((finding) => finding.slice(0, finding.indexOf(':'))))].join(', ');

/** A signed owner file of fictional values. */
const FILLED: Owner = Object.fromEntries(Object.keys(OWNER).map((field) => [field, `Filled ${field}`]));

/** Three pages in the shapes the build writes markers in: running text, an attribute, and none. */
const PRIVACY: Page = ['privacy', "<p>It receives each request. Vercel's own notice covers the rest.</p>"];
const SAMPLE: readonly Page[] = [
  PRIVACY,
  ['contact', '<a href="mailto:[Owner: contact e-mail]">[Owner: contact e-mail]</a>'],
  ['en/record', '<p>Nothing here.</p>'],
];

describe('the [Owner: markers on the site pages', () => {
  it('reads the pages as the owner values are written: the dated legal pages and the contact page', () => {
    const page = (name: string) => PAGES.find(([each]) => each === name)?.[1] ?? '';
    for (const name of ['terms', 'privacy', 'cookies']) expect(page(name), name).toContain(messages.legal.owner.date);
    expect(page('contact')).toContain(messages.legal.owner.email);
    expect(page('contact')).toContain(messages.legal.owner.address);
    for (const name of ['pt/termos', 'pt/privacidade', 'pt/cookies'])
      expect(page(name), name).toContain(ptMessages.legal.owner.date);
    expect(page('pt/contacto')).toContain(messages.legal.owner.email);
  });

  it("finds no marker in the Privacy notice but the owner fields' values", () => {
    const privacy = [messages.legal.privacy, ptMessages.legal.privacy].flatMap((notice) =>
      markersIn(JSON.stringify(notice)),
    );
    expect(privacy).toEqual([]);
  });

  it("shows no marker but an owner field's", () => {
    const stray = strayMarkers(OWNER, PAGES);
    expect(stray, `markers no owner field holds, on ${pageNames(stray)}`).toEqual([]);
  });

  it('shows no marker once no owner field holds one', () => {
    const marked = markedOnceFilled(OWNER, PAGES);
    expect(marked, `pages still holding an [Owner: marker: ${pageNames(marked)}`).toEqual([]);
  });

  it('refuses any other marker, a trust line or a fragment no field holds', () => {
    const trust: Page = ['en/record', '<li>[Owner: the trust line]</li><p>Rua Exemplo, [Owner: postal code] X</p>'];
    const draft: Owner = { ...FILLED, email: '[Owner: contact e-mail]', address: '[Owner: address]' };
    expect(strayMarkers(draft, [...SAMPLE, trust])).toEqual([
      'en/record: [Owner: the trust line]',
      'en/record: [Owner: postal code]',
    ]);
    expect(strayMarkers({ ...FILLED, address: 'Rua Exemplo, [Owner: postal code] X' }, [trust])).toEqual([
      'en/record: [Owner: the trust line]',
    ]);
    expect(strayMarkers(FILLED, SAMPLE)).toEqual([
      'contact: [Owner: contact e-mail]',
      'contact: [Owner: contact e-mail]',
    ]);
  });

  it('names each page still holding an identity marker once filled', () => {
    expect(markedOnceFilled(FILLED, SAMPLE)).toEqual(['contact: [Owner: contact e-mail] [Owner: contact e-mail]']);
    expect(pageNames(markedOnceFilled(FILLED, SAMPLE))).toBe('contact');
    expect(markedOnceFilled(FILLED, [PRIVACY, ['en/record', '<p>Nothing here.</p>']])).toEqual([]);
    const stray: Page = ['privacy', '<p>Run by [Owner: legal name].</p>'];
    expect(markedOnceFilled(FILLED, [stray])).toEqual(['privacy: [Owner: legal name]']);
    expect(markedOnceFilled({ ...FILLED, vat: '[Owner: VAT number]' }, SAMPLE)).toEqual([]);
    expect(markedOnceFilled({ ...FILLED, 'pt-PT.date': '[Owner: data]' }, SAMPLE)).toEqual([]);
    expect(markedOnceFilled({ ...FILLED, vat: '' }, [PRIVACY])).toEqual([]);
  });
});
