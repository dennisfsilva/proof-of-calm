import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { OFFERS, PRICE_PAGE } from '../../lib/counts/fields';
import { LEGAL_PATHS, pageLink, SECURITY_TXT_PATH } from '../../lib/site/pages';
import { guideFiles } from '../../scripts/guide-files';
import { calendarFiles, loadSiteData, renderSitePage, sitePages } from './render';

// No site page links a path that answers 404 (ADR-0045 §6 and the Deviations of 2026-11-15): every root-relative
// href on every page the build writes, query and fragment stripped, is one of those pages, a legal page, an app
// route the shell answers, security.txt, the manifest or a calendar file the build writes, or a file of public/. The head's hashed
// assets come from the built planner.html, so the pages render here without them.

const ASSETS = { planner: [], site: [] };
const data = await loadSiteData('2026-10-20' as CalendarDate, undefined, undefined, guideFiles());
const PUBLIC_DIR = resolve(import.meta.dirname, '../../public');

const written = new Set(sitePages(data).map((name) => (name === 'index' ? '/' : `/${name}`)));
const known = new Set<string>([
  ...written,
  ...LEGAL_PATHS,
  SECURITY_TXT_PATH,
  '/manifest.webmanifest',
  ...calendarFiles().map(({ file }) => `/${file}`),
  // The price page of each language, which the middleware answers with the week's offer page (lib/counts/fields.ts,
  // PRICE_PAGE and offerOfWeek), each of them written under it.
  ...['/en/price', '/pt/price'].filter(
    (path) => PRICE_PAGE.test(path) && OFFERS.every((offer) => written.has(`${path}/${offer}`)),
  ),
]);
const appRoute = (path: string) => APP_ROUTES.some((route) => path === `/${route}` || path.startsWith(`/${route}/`));
const staticFile = (path: string) => existsSync(resolve(PUBLIC_DIR, `.${path}`));
/**
 * Paths a page links before their page is written, each with its reason; the last test below fails once the build
 * writes one, so the entry goes when its page lands.
 */
const PLANNED = new Map<string, string>([
  [
    '/pt',
    'the UK page leads to its Portuguese: vercel.json answers a visitor from there with it, and nobody else has a page',
  ],
]);
const resolves = (path: string) => known.has(path) || appRoute(path) || staticFile(path) || PLANNED.has(path);

/** The root-relative hrefs of a document, without their query or fragment. */
function rootRelativeHrefs(html: string): string[] {
  return [...html.matchAll(/\bhref="([^"]*)"/g)]
    .map((match) => match[1] ?? '')
    .filter((href) => href.startsWith('/') && !href.startsWith('//'))
    .map((href) => href.replace(/[?#].*$/, ''));
}

describe('the site pages link only paths that exist', () => {
  for (const name of sitePages(data)) {
    it(`${name} links nothing that answers 404`, () => {
      const hrefs = rootRelativeHrefs(renderSitePage(name, ASSETS, data));
      expect(hrefs.filter((href) => !resolves(href))).toEqual([]);
    });
  }

  it('reads the links it checks: the Learn index links the countries page', () => {
    expect(rootRelativeHrefs(renderSitePage('en/learn', ASSETS, data))).toContain('/en/countries');
  });

  it('opens the holding-date page with its way back to the countries, and the country list links it', () => {
    const main = (html: string) => html.slice(html.indexOf('<main id="main">'));
    const holding = main(renderSitePage('en/holding-date', ASSETS, data));
    expect(rootRelativeHrefs(holding)[0]).toBe('/en/countries');
    expect(holding).toMatch(/<a href="\/en\/countries"[^>]*>Back to countries<\/a>/);
    expect(main(renderSitePage('en/countries', ASSETS, data))).toMatch(
      /<a href="\/en\/holding-date"[^>]*>Holding rules by country<\/a>/,
    );
  });

  // Every opening of an answer is counted as one, so nothing but the question leads there, and no crawler follows it.
  it('the two answers about shares and ETFs are linked from the question under the Portuguese What to keep and the guide, and nowhere else', () => {
    const answers = sitePages(data).flatMap((name) =>
      [...renderSitePage(name, ASSETS, data).matchAll(/<a\b([^>]*\bhref="[^"]*acoes-e-etfs[^"]*"[^>]*)>/g)].map(
        ([, attributes = '']) => [
          name,
          /\bhref="([^"]*)"/.exec(attributes)?.[1],
          /\brel="([^"]*)"/.exec(attributes)?.[1],
        ],
      ),
    );
    // The guide asks from the day the table has it built.
    const asking = (['keep', 'guide'] as const).flatMap((name) => pageLink(name, 'pt-PT') ?? []);
    expect(asking[0]).toBe('/pt/o-que-guardar-para-o-irs');
    expect(answers).toEqual(
      asking.flatMap((page) =>
        ['sim', 'nao'].map((answer) => [page.slice(1), `/pt/acoes-e-etfs/${answer}`, 'nofollow']),
      ),
    );
  });

  it('lets a planned path pass only while no page is written for it and a page links it', () => {
    const linked = new Set(sitePages(data).flatMap((name) => rootRelativeHrefs(renderSitePage(name, ASSETS, data))));
    for (const path of PLANNED.keys()) {
      expect(known.has(path) || appRoute(path) || staticFile(path), path).toBe(false);
      expect(linked.has(path), path).toBe(true);
    }
  });
});
