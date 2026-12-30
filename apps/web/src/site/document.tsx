import type { CalendarDate } from '@proofofcalm/core';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { type PageLanguage, type PageName, pageLink } from '../../lib/site/pages';
import { type SiteLanguage, SiteLanguageContext } from '../../lib/site-messages';
import { type Look, pageHead } from './head';

// The whole document of a site page around what the page renders. A page names its look (docs/DESIGN.md §3): the
// planner's, which every page of before M4 keeps until its own is replaced, or the public site's.

/** The font preload and the stylesheet of each look, read from the document of the app that has it (`headAssets`). */
export type SiteAssets = Readonly<Record<Look, readonly string[]>>;

export type Rendered = {
  title: string | null;
  /** The page's own description; without one, the head's link preview reads the manifest's, the planner's look only. */
  description?: string;
  body: ReactNode;
  /** The planner's by default. */
  look?: Look;
  /** Its row in the table of public pages, which gives its canonical address and its address in the other language. */
  page?: PageName;
  themeScript?: boolean;
  /** The island the boot script loads at the end of the body. */
  island?: { boot: string; entry: string };
  /** The canonical path of a page that is not in the table. */
  canonical?: string;
};

type Setting = { assets: SiteAssets; language: SiteLanguage; indexable: boolean; buildDate?: CalendarDate };

/** Where search engines find the page: its own address, and both languages' when it is built in both. */
function addresses(page: PageName, language: SiteLanguage) {
  const link = (each: PageLanguage) => pageLink(page, each);
  const own = link(language === 'pt-PT' ? 'pt-PT' : 'en');
  const [en, pt] = [link('en'), link('pt-PT')];
  return { ...(own !== null && { canonical: own }), ...(en !== null && pt !== null && { alternates: { en, pt } }) };
}

export function siteDocument(name: string, rendered: Rendered, setting: Setting): string {
  const { title, description, body, look = 'planner', page, themeScript = false, island, canonical } = rendered;
  const { assets, language, indexable, buildDate } = setting;
  if (look === 'site' && description === undefined) throw new Error(`${name} has no description of its own`);
  return [
    '<!doctype html>',
    `<html lang="${language}"${look === 'planner' ? ' data-look="planner"' : ''}>`,
    '<head>',
    pageHead({
      title,
      look,
      assets: assets[look],
      themeScript,
      indexable,
      language,
      ...(description !== undefined && { description }),
      ...(canonical !== undefined && { canonical }),
      ...(page !== undefined && addresses(page, language)),
      ...(buildDate !== undefined && { buildDate }),
    }),
    '</head>',
    '<body>',
    renderToStaticMarkup(<SiteLanguageContext value={language}>{body}</SiteLanguageContext>),
    // Last in the body, so the page paints before the island loads; the entry is a hashed path the build wrote.
    ...(island === undefined ? [] : [`<script data-entry="${island.entry}">${island.boot}</script>`]),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
