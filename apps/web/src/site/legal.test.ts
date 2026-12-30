import { readFileSync } from 'node:fs';
import { createDateFormatter } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COUNTED, DOOR_SLUGS, PRICE_PAGE } from '../../lib/counts/fields';
import { legalPath } from '../../lib/site/pages';
import messages from '../../messages/en.json';
import ptMessages from '../../messages/pt-PT.json';
import { ProviderFields } from './contact';
import { emptyOwnerValue, legalValues, OPTIONAL_OWNER_FIELDS, ownerValues, WORDED_OWNER_FIELDS } from './legal';
import { loadSiteData, renderSitePage, type SitePage } from './render';
import { linkUrl, RISK_LINKS } from './risk-links';

const ASSETS = { planner: ['<link rel="stylesheet" crossorigin href="/assets/app-1.css">'], site: [] };
const data = await loadSiteData('2026-11-15' as CalendarDate);

type LegalName = 'terms' | 'privacy' | 'risk' | 'cookies' | 'contact';
const LEGAL = ['terms', 'privacy', 'risk', 'cookies', 'contact'] as const;

/** React's escapes undone, so a test reads the copy as a person does. */
const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&lt;', '<');

/** The file name of a legal page in pt-PT (legal-pt.test.ts). */
const inPt = (name: LegalName) => legalPath(name, 'pt-PT').slice(1) as SitePage;

/** The page's main element. */
function main(name: SitePage): string {
  const html = renderSitePage(name, ASSETS, data);
  return unescaped(html.slice(html.indexOf('<main'), html.indexOf('</main>')));
}

/** Markup as the text a person reads: tags dropped, spaces joined. */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');

/** What names a section: in the new look its heading carries its own id (long-text.tsx), on an old page a longer one. */
const titleId = (name: LegalName, id: string) => (name === 'risk' || name === 'contact' ? id : `${name}-${id}-title`);
/** One section of a legal page by its id. */
const pageSection = (name: LegalName, page: string, id: string) =>
  page.match(new RegExp(`<section[^>]*aria-labelledby="${titleId(name, id)}"[^>]*>(.*?)</section>`))?.[1] ?? '';

/** One section of the Risk page by its id. */
const section = (page: string, id: string) => pageSection('risk', page, id);

type Owner = typeof messages.legal.owner;
type OwnerState =
  | { state: 'draft' }
  | { state: 'filled' }
  | { state: 'half'; placeholders: string[]; missing: string[] };

/** A value that holds this anywhere still holds a placeholder, whole or as a fragment left inside a filled value. */
const PLACEHOLDER = '[Owner:';
/** The log period a filled `mailHost` states, as its placeholder asks: "keeps its mail logs for 30 days". */
const MAIL_LOG_PERIOD = /\bkeeps its mail logs for \d+ (hours?|days?|months?)\b/;
const optional = (field: string) => (OPTIONAL_OWNER_FIELDS as readonly string[]).includes(field);

/**
 * Where the owner file stands: every field a placeholder (the draft), every field filled but the optional ones, which
 * may be empty (signed), or anything between, with the fields still holding a placeholder and the required ones left
 * empty.
 */
function ownerState(owner: Owner): OwnerState {
  const entries = Object.entries(owner);
  const placeholders = entries.filter(([, value]) => value.includes(PLACEHOLDER)).map(([field]) => field);
  if (placeholders.length === entries.length) return { state: 'draft' };
  const missing = entries
    .filter(([field, value]) => emptyOwnerValue(value) && !optional(field))
    .map(([field]) => field);
  const mailHost = owner.mailHost;
  if (!mailHost.includes(PLACEHOLDER) && !emptyOwnerValue(mailHost) && !MAIL_LOG_PERIOD.test(mailHost)) {
    missing.push('mailHost: mail-log period');
  }
  return placeholders.length === 0 && missing.length === 0
    ? { state: 'filled' }
    : { state: 'half', placeholders, missing };
}

/** A signed owner file of fictional values, with the three optional fields empty. */
const FILLED: Owner = {
  name: 'Filled name',
  legalForm: 'Filled legal form',
  address: 'Rua Exemplo 1, 0000-000 Exemplo',
  email: 'hello@example.test',
  nif: 'Filled NIF',
  privacyEmail: 'privacy@example.test',
  dsaEmail: 'dsa@example.test',
  mailHost: 'Example Mail, in Exampleland under SCCs; it keeps its mail logs for 30 days',
  date: 'Filled date',
  vat: '',
  register: '',
  manager: '',
};

/** Identity data that only the owner's values may put on a page. */
const IDENTITY: readonly (readonly [string, RegExp])[] = [
  ['e-mail', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  ['street address', /\b(Rua|Avenida|Travessa|Largo|Stra(ss|ß)e|Street)\b/],
  ['postal code', /\b\d{4}-\d{3}\b/],
  ['9-digit number', /\b(PT ?)?\d{9}\b/],
];

/**
 * The legal pages' text with `owner` as the owner file and `stray` appended to Contact's DSA paragraph, the messages
 * restored after.
 */
function legalTexts(owner: Owner, stray = ''): (readonly [LegalName, string])[] {
  const saved = { ...messages.legal.owner };
  const dsa = messages.legal.contact.dsa.p1;
  Object.assign(messages.legal.owner, owner);
  messages.legal.contact.dsa.p1 = dsa + stray;
  try {
    return LEGAL.map((name) => [name, text(main(name))] as const);
  } finally {
    Object.assign(messages.legal.owner, saved);
    messages.legal.contact.dsa.p1 = dsa;
  }
}

/**
 * Each page and kind of identity data it shows outside the owner's values, as `page: kind`. The pages render with one
 * neutral token in place of every value the owner filled (an empty one stays empty, so Contact drops its line as it
 * would), so what the values hold can neither add to the text read nor hide anything in it.
 */
function strayIdentity(owner: Owner, stray = ''): string[] {
  const neutral = Object.fromEntries(
    Object.entries(owner).map(([field, value]) => [field, emptyOwnerValue(value) ? value : 'Owner value']),
  ) as Owner;
  return legalTexts(neutral, stray).flatMap(([name, page]) =>
    IDENTITY.filter(([, pattern]) => pattern.test(page)).map(([kind]) => `${name}: ${kind}`),
  );
}

describe('the Risk disclosure (docs/LEGAL.md §5)', () => {
  const risk = messages.legal.risk;

  it('opens with the loss, in one sentence', () => {
    expect(risk.lead).toBe('Most crypto-assets are highly volatile; you could lose all the money you put in.');
    expect(main('risk')).toMatch(new RegExp(`</h1><p[^>]*>${risk.lead}</p>`));
  });

  it('no page keeps the pre-launch placeholder', () => {
    expect(messages.legal).not.toHaveProperty('placeholder');
    for (const name of LEGAL) {
      expect(text(main(name)), name).not.toMatch(/published in full before|not available and collects nothing/);
    }
  });

  it("has §5's sections in order under one h1", () => {
    const page = main('risk');
    expect(page.match(/<h1/g) ?? []).toHaveLength(1);
    const ids = [...page.matchAll(/<section[^>]*aria-labelledby="([a-z]+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(['falls', 'software', 'custody', 'status', 'tax', 'scams', 'register', 'adviser', 'warnings']);
    const headings = [...page.matchAll(/<h2 id="([a-z]+)"[^>]*>(.*?)<\/h2>/g)];
    expect(headings.map((match) => match[1])).toEqual(ids);
    const titles = headings.map((match) => match[2]);
    expect(titles.map((title) => text(title ?? ''))).toEqual([
      'How far coins have fallen',
      'What Proof of Calm does not do',
      'Where the coins are',
      'No supervisor and no compensation scheme',
      'Tax',
      'Scams',
      'Check a provider',
      'Finding an adviser',
      'Official warnings',
    ]);
    // The name stays on one line in the title.
    expect(titles[1]).toContain('<span class="inline-block">Proof of Calm</span>');
  });

  it('says that the falls so far are no limit, above the table', () => {
    const falls = section(main('risk'), 'falls');
    expect(paragraphs(falls.slice(0, falls.indexOf('<table')))).toEqual([
      'Each row is one fall, from a high to the lowest price that followed. The falls since the last highs are not in the table yet. The deepest falls so far are not a limit: a coin can fall further, to zero.',
    ]);
  });

  it('says in one paragraph what the software is and does not do, and nothing about a plan', () => {
    const page = main('risk');
    expect(paragraphs(section(page, 'software'))).toEqual([
      'Proof of Calm is software for a record of the crypto you bought and how long you have held it. It places no orders and gives no financial, investment, or tax advice. What you buy is your own choice.',
    ]);
    expect(text(page)).not.toMatch(/\bplans?\b/i);
  });

  it('lists every row of the cycles file with coin, fall, high and low', () => {
    const falls = section(main('risk'), 'falls');
    const rows = [...falls.matchAll(/<tbody>(.*?)<\/tbody>/g)].flatMap((match) =>
      [...(match[1] ?? '').matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map((row) => text(row[1] ?? '')),
    );
    expect(data.learn.falls.length).toBeGreaterThan(0);
    expect(rows).toHaveLength(data.learn.falls.length);
    // The cycles file (packages/content/cycles/drawdowns.json): Bitcoin's first fall, Solana's, and Chainlink's last.
    for (const row of [
      /^Bitcoin94 ?%8 Jun 201122 Nov 2011$/,
      /^Ethereum94 ?%13 Jan 201814 Dec 2018$/,
      /^Solana97 ?%6 Nov 202129 Dec 2022$/,
      /^Chainlink91 ?%10 May 202110 Jun 2023$/,
    ]) {
      expect(
        rows.some((candidate) => row.test(candidate)),
        String(row),
      ).toBe(true);
    }
  });

  it('sets the source line right after the falls: which prices, who published them and whose computation', () => {
    const falls = section(main('risk'), 'falls');
    const after = [...falls.slice(falls.indexOf('</table>')).matchAll(/<p[^>]*>(.*?)<\/p>/g)].map((match) =>
      text(match[1] ?? ''),
    );
    expect(after).toHaveLength(1);
    expect(after[0]).toMatch(
      /^Highest and lowest prices within the day, in US dollars, from \S.*\. The falls are Proof of Calm’s own computation\.$/,
    );
    for (const { publisher } of data.learn.falls) {
      for (const name of publisher.split(' and ')) expect(after[0]).toContain(name);
    }
  });

  it('carries the register sentence as §5 words it', () => {
    const register = section(main('risk'), 'register');
    expect(text(register)).toContain(
      'ESMA keeps a public register of the providers authorised under MiCA: ESMA’s register of crypto-asset service providers. Check any provider there before sending money. Proof of Calm is not a provider and is not listed.',
    );
    const esma = RISK_LINKS.find((link) => link.id === 'esma-register');
    expect(register).toContain(`href="${esma?.url}"`);
    expect(risk.links['esma-register']).not.toMatch(/authoris|authoriz|regulat|licens|approved/i);
  });

  it('links the official warnings over https in order, one line under the list giving their day', () => {
    const page = main('risk');
    expect(RISK_LINKS.map((link) => link.id)).toEqual(['esma-register', 'cmvm', 'esas', 'bafin']);
    for (const link of RISK_LINKS) {
      for (const url of [linkUrl(link, 'en'), linkUrl(link, 'pt-PT')]) {
        expect(url, link.id).toMatch(/^https:\/\/[^/]+\.[^/]+\//);
      }
      expect(link.accessed, link.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    // CMVM's page on crypto-assets itself, not the portal's front page; the menu's other address shows no content.
    expect(RISK_LINKS.find((link) => link.id === 'cmvm')?.url).toBe(
      'https://investidor.cmvm.pt/PInvestidor/Content?Input=67395E0A73EB6228177F6CF6F359650D89FBDF569843E496EFE3D18D38B626E7',
    );
    const date = createDateFormatter(localesFor('en', null).ui);
    const warnings = section(page, 'warnings');
    const items = [...warnings.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((match) => match[1] ?? '');
    expect(items).toHaveLength(RISK_LINKS.length - 1);
    for (const [index, link] of RISK_LINKS.slice(1).entries()) {
      const item = items[index] ?? '';
      expect(item, link.id).toContain(`href="${linkUrl(link, 'en')}"`);
      expect(item, link.id).toContain('target="_blank"');
      expect(item, link.id).toContain('rel="noopener noreferrer"');
      expect(text(item), link.id).toBe(risk.links[link.id]);
    }
    // The one line speaks for every warning, so they share the day it gives.
    const days = [...new Set(RISK_LINKS.slice(1).map((link) => link.accessed))];
    expect(days).toHaveLength(1);
    const under = text(warnings.slice(warnings.indexOf('</ul>')));
    expect(under).toBe(`Links checked ${text(date(days[0] as CalendarDate))}.`);
    expect(under).toContain('15 Nov 2026');
    expect(text(section(page, 'register'))).toContain('Link checked 15 Nov 2026.');
  });

  it('links the European supervisors’ factsheet in the page’s language', () => {
    const page = (name: SitePage) => renderSitePage(name, ASSETS, data);
    const files = (html: string) => [...html.matchAll(/href="([^"]+)\.pdf"/g)].map((match) => match[1]?.slice(-3));
    expect(files(page('risk'))).toEqual(['_EN']);
    expect(files(page(inPt('risk')))).toEqual(['_PT']);
  });

  it("states ADR-0039's promise in the scams section", () => {
    const scams = text(section(main('risk'), 'scams'));
    expect(scams).toContain(
      'Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange’s API key or login, or for coins or money to buy them.',
    );
    expect(paragraphs(section(main('risk'), 'scams')).slice(1)).toEqual([
      'A message that does is not from Proof of Calm, whoever it seems to come from.',
      'Signs of a scam:',
    ]);
  });

  it('holds the promise as a message of its own, and the signs of a scam as a list of three', () => {
    expect(risk.scams.p1.replace('{product}', 'Proof of Calm')).toBe(
      'Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange’s API key or login, or for coins or money to buy them.',
    );
    const items = [...section(main('risk'), 'scams').matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((match) =>
      text(match[1] ?? ''),
    );
    expect(items).toEqual([
      'a promise that money will grow fast with little risk',
      'a stranger who turns the talk to investing',
      'any request for your seed phrase, a private key, or an exchange’s API key or login',
    ]);
  });

  it('says on tax that rules differ, what this site shows and who can answer, and nothing of the app', () => {
    const tax = section(main('risk'), 'tax');
    expect(paragraphs(tax)).toEqual([
      'Selling, swapping, or spending coins can mean tax to pay, and each country’s rules differ and change.',
      'This site shows Portugal’s rule, with its source and the day it was checked.',
      'A tax adviser or your tax authority can tell you what applies to you.',
    ]);
    // The app at /app is not open, so no sentence says what it shows.
    expect(text(tax)).not.toMatch(/\bapp\b|Proof of Calm shows/);
  });

  it('throws for risk without site data', () => {
    expect(() => renderSitePage('risk', ASSETS)).toThrow('risk renders from the loaded site data');
  });

  // The first section speaks of the table's rows, so the page is never built without rows.
  it('throws for risk when the site data has no falls', () => {
    const empty = { ...data, learn: { ...data.learn, falls: [] } };
    expect(() => renderSitePage('risk', ASSETS, empty)).toThrow('risk needs the falls of the cycles file');
  });
});

describe('the Cookie-free statement (docs/LEGAL.md §5)', () => {
  it('has one h1 and names the display settings the browser keeps and the drafts', () => {
    const page = main('cookies');
    expect(page.match(/<h1/g) ?? []).toHaveLength(1);
    const stored = page.split(/(?<=\.) /).find((sentence) => sentence.includes('display settings'));
    expect(stored).toBeDefined();
    for (const setting of ['theme', 'reduced motion', 'chart range', "the Log's view", 'the language']) {
      expect(stored).toContain(setting);
    }
    // Production offers one language and stores none, so the statement names it only where there is a choice.
    expect(stored).toContain('the language, where the app offers a choice');
    expect(page).toContain('until the tab closes');
    expect(page).toContain('Delete everything in Settings clears this data too.');
    expect(text(page)).toContain(
      'There is no cookie banner, because the browser keeps nothing for tracking, advertising, or analytics.',
    );
  });

  it('says there is no banner after the lead, then lists what the browser keeps, how visits are counted and the references', () => {
    const page = main('cookies');
    const paragraphs = page.match(/<p>[^<]*<\/p>/g) ?? [];
    const starts = [
      'Proof of Calm sets no advertising or analytics cookies',
      'There is no cookie banner',
      'Your browser keeps your plan',
      'Your browser also keeps your display settings',
      'Your browser keeps a record of the entries you deleted',
      'Your browser keeps any stored data that failed its check',
      'Your browser keeps form drafts until the tab closes',
      'Proof of Calm counts visits to some pages at its server',
      'The rules on storing information in your browser',
    ];
    const first = paragraphs.findIndex((p) => p.includes(starts[0] ?? ''));
    expect(paragraphs.slice(first, first + starts.length).map((p) => p.slice(3, 3 + 60))).toEqual(
      starts.map((start) => expect.stringContaining(start)),
    );
    // The Privacy notice is linked right after how visits are counted.
    const visits = page.indexOf('counts visits to some pages at its server');
    expect(page.indexOf(href('/privacy'))).toBeGreaterThan(visits);
    expect(page.indexOf(href('/privacy'))).toBeLessThan(page.indexOf('The rules on storing information'));
  });

  // Everything M1 keeps in the browser, each in a sentence that also says why (§5's outline).
  it.each([
    ['your plan, your entries, and the prices fetched for your coins', 'so the app works offline'],
    ["the app's files", 'so the app opens offline'],
    ['the pages you opened for up to 7 days and the latest price data for 24 hours', 'so they show offline'],
    ['the date each copy was saved', 'so copies past their limit are cleared'],
    ['your display settings', 'so they stay as you chose them'],
    ['the dates of your last JSON backup and your last change', 'so the app can remind you to export a copy'],
    ['the banners and lines you dismissed or that showed once', 'so they stay hidden'],
    ['the date of your last annual review', 'so the next review shows when it is due'],
    ['the entries you deleted on this device', 'so an import with Add missing entries only cannot bring them back'],
    [
      'the plan and entries that Replace everything removed, in full and marked as deleted',
      'so that import cannot bring the entries back either',
    ],
    ['These records stay', "until you choose Delete everything in Settings or clear this site's data in your browser"],
    [
      'any stored data that failed its check when read',
      'set aside instead of deleted, so a failed check erases nothing',
    ],
    ['form drafts until the tab closes', 'so what you typed comes back when you return to the form'],
    ['the tab keeps a short note until it closes', 'so it reloads only once'],
    [
      'Your browser keeps your purchases on the public record page, typed or read from a file, and the country you chose',
      'so reloading keeps both',
    ],
    [
      'It keeps when the record file was last handed to it, and a short digest of the record',
      // "the record", not "it": the two before mean the browser (brand, #255).
      'to tell whether the record changed since.',
    ],
    ["The record page's data stays until its tab closes", 'unless the browser reopens the tab with its data.'],
    [
      'counts visits to some pages at its server',
      "the door pages, the price page, the keep page, and the record page's price files",
    ],
    ['A count reads only', "the request's method, its path, and the day in UTC"],
    ['There is no cookie banner', 'nothing for tracking, advertising, or analytics'],
    [
      'Article 5(3) of the ePrivacy Directive',
      "Article 5 of Portugal's Lei 41/2004, Germany's § 25 TDDDG, and the UK's PECR",
    ],
  ])('names %s and why', (item, why) => {
    const sentence = main('cookies')
      .split(/(?<=\.) |<\/?p>/)
      .find((s) => s.includes(item));
    expect(sentence).toBeDefined();
    expect(sentence).toContain(why);
  });

  // The record page's session storage can outlive a closed tab when the browser restores it, as Terms and Privacy say.
  it("gives the record page's tab the reopened-tab clause Terms and Privacy use, and never a bare end at its close", () => {
    const tab = messages.legal.cookies.storesTab;
    const record = tab.slice(tab.indexOf('public record page'));
    expect(record).toContain(
      "The record page's data stays until its tab closes, unless the browser reopens the tab with its data.",
    );
    expect(record).not.toMatch(/until (that|its) tab closes(?!, unless the browser reopens the tab with its data)/);
  });

  // No write keeps a copy for the sync before M3 (ADR-0019 Readings, 2026-11-24).
  it('names no copy kept for syncing', () => {
    const page = main('cookies');
    expect(page).not.toContain('a copy of each change');
    expect(page).not.toContain('syncing between devices');
  });

  // Every row carries one fixed id until M3's sync, the same in every browser (ADR-0019 Readings, 2026-11-24).
  it('names no device identifier', () => {
    const page = main('cookies');
    // The one "identifier" left is the visits paragraph's "no script, cookie, or identifier".
    expect(page.split('identifier')).toHaveLength(2);
    expect(page).toContain('Counting adds no script, cookie, or identifier to your browser.');
    expect(page).not.toContain('the order you made them');
  });

  // LEGAL §9's L1 default: the statement says what the count reads, never that the law exempts it.
  it('says what the count reads and never that the law exempts it', () => {
    const visits = messages.legal.cookies.visits;
    expect(visits).not.toMatch(/exempt|consent|law|does not count/i);
    expect(visits).not.toMatch(/request totals of its host/);
    // The door and price pages' own words: one number a day, nothing about you (brand, #772).
    expect(visits).toMatch(/ Each count is one number a day, with nothing about you\.$/);
    expect(visits).not.toContain('It keeps nothing about you.');
  });
});

/** The ids of a page's sections, in order. */
const sectionIds = (name: LegalName) =>
  [...main(name).matchAll(/<section[^>]*aria-labelledby="([^"]+)"/g)].map(([, title = '']) =>
    title.replace(new RegExp(`^${name}-([a-z]+)-title$`), '$1'),
  );

const href = (path: string) => `href="${path}"`;

/** The Terms' launch sections, in order (docs/LEGAL.md §5). */
const LEGAL_TERMS_SECTIONS = [
  'who',
  'what',
  'age',
  'countries',
  'data',
  'use',
  'prices',
  'risk',
  'changes',
  'liability',
  'law',
];

describe('the launch drafts of Terms, Privacy and Contact (docs/LEGAL.md §5)', () => {
  it("Terms has §5's launch sections in order and none of the account or Plus sections", () => {
    const page = main('terms');
    expect(page.match(/<h1/g) ?? []).toHaveLength(1);
    expect(sectionIds('terms')).toEqual(LEGAL_TERMS_SECTIONS);
    expect(text(page)).not.toMatch(/\bPlus\b|passkey|sign-in code|subscription|withdrawal form|refund|\btips?\b/i);
    expect(text(page)).toContain(
      'Proof of Calm is not registered with or supervised by any financial supervisor, and no investor-compensation or deposit-protection scheme covers crypto-assets.',
    );
    expect(text(page)).toContain(
      'Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange’s API key or login, or for coins or money to buy them.',
    );
    expect(text(page)).toMatch(/CoinGecko/);
    expect(page).toContain(href('/risk'));
  });

  it('Terms links Contact after who provides it and after the law, and states liability without a cap', () => {
    const page = main('terms');
    expect(pageSection('terms', page, 'who')).toContain(href('/contact'));
    const law = pageSection('terms', page, 'law');
    expect(law).toContain(href('/contact'));
    expect(text(law)).toContain(
      'Proof of Calm charges for nothing yet. Before it charges for anything, the Contact page will name the alternative dispute resolution entities a consumer can use.',
    );
    expect(text(pageSection('terms', page, 'liability'))).toContain(
      'Proof of Calm is liable under the law that applies to these terms. Nothing in these terms limits your rights as a consumer.',
    );
    expect(text(page)).not.toMatch(/no further|stays that way/);
    // ADR-0060 item 9 publishes no "free forever", and LEGAL §4's price offer names prices for the reworked app.
    const changes = text(pageSection('terms', page, 'changes'));
    expect(changes).not.toMatch(/later carry a charge|free forever|always free|stays free/);
  });

  it("Terms neither limits nor excludes liability for a lost record (LEGAL §9's lost-data default)", () => {
    const page = main('terms');
    // CoinGecko's own exclusion, which its terms §7 require, is CoinGecko's, not Proof of Calm's.
    const own = LEGAL_TERMS_SECTIONS.filter((id) => id !== 'prices')
      .map((id) => text(pageSection('terms', page, id)))
      .join(' ');
    expect(own).not.toMatch(
      /liab\p{L}* for (a |any )?(lost|loss)|not (be )?(liable|responsible)|no liability|exclud|at your own risk/iu,
    );
    expect(text(pageSection('terms', page, 'data'))).toContain(
      'Proof of Calm holds no copy of either and cannot restore them.',
    );
  });

  it('Terms says who provides it in two sentences', () => {
    const page = main('terms');
    const owner = messages.legal.owner;
    expect(text(pageSection('terms', page, 'who'))).toContain(
      `${owner.name}, ${owner.legalForm}, ${owner.address}, provides Proof of Calm. The Contact page lists every way to reach them.`,
    );
  });

  it('Terms names the record page and the app, where each keeps its data, and where each figure comes from', () => {
    const page = main('terms');
    expect(text(page)).toContain(
      'Proof of Calm is software for keeping a record of your crypto purchases and, in its app, a plan you design. These terms apply to the record page and to the app.',
    );
    expect(text(page)).not.toContain('recording and visualising');
    const data = text(pageSection('terms', page, 'data'));
    expect(data).toContain(
      'The Keep page offers a record file to download, your own copy of the purchases that have their units.',
    );
    expect(data).toContain(
      'In the app, your plan and your entries stay in your browser on this device, and the export in Settings makes your own copy.',
    );
    const prices = text(pageSection('terms', page, 'prices'));
    expect(prices).toContain(
      "In the app, the latest prices and the price history come from CoinGecko's API, which is the property of CoinGecko.",
    );
    expect(prices).toContain("the European Central Bank's reference rates");
    expect(prices).toContain('Any of these figures can be late, incomplete, or wrong.');
    // The publishers are named as the figures' source, unlinked (LEGAL §6 Q4).
    expect(pageSection('terms', page, 'prices')).not.toMatch(/href="https?:\/\/[^"]*(kraken|bitstamp)/i);
  });

  it('Privacy links Contact after the controller and names what the requests and the mail host keep', () => {
    const page = main('privacy');
    expect(pageSection('privacy', page, 'controller')).toContain(href('/contact'));
    expect(text(page)).not.toContain('server sees only');
    const requests = text(pageSection('privacy', page, 'requests'));
    // The record page's one request: pageClosesPath in packages/app/src/lib/closes/reference-closes.ts, sent with no
    // cookie, through the page-only path the server counts (ADR-0063 decision 1; the owner's no of 2026-12-10).
    expect(requests).toContain(
      "To show prices, the record page asks Proof of Calm's site for one file of daily reference closes in euros per coin, such as /data/p/BTC-EUR.json for Bitcoin. " +
        'Proof of Calm counts these requests together, as one number a day for all price files, and never records which coin.',
    );
    expect(requests).not.toContain('/data/prices/');
    expect(requests).toContain(
      "The app asks Proof of Calm's server for the latest prices in your currency and for the price history of the coins in your plan, and asks the site for the reference closes and exchange rates its screens use.",
    );
    expect(requests).toContain(
      'These requests name at most a coin and a currency. They carry no identifier that Proof of Calm sets, and none of your purchases or entries: no amount, units, date, or row of a file.',
    );
    expect(text(pageSection('privacy', page, 'requests'))).toContain(
      'with no page, internet address, or browser name.',
    );
    const hosting = pageSection('privacy', page, 'hosting');
    // Brand's BB2 (#787): the host's retention right after the purpose, written from the host's facts on 2026-12-11
    // (#858): "up to 1 day" holds on Hobby (1 hour) and on Pro (1 day). The runtime-log figure is not the host's whole
    // retention (LEGAL §9's L2), so Vercel's own notice still covers the rest.
    expect(text(hosting)).toContain(
      'Vercel Inc., in the United States, hosts the site and the server, whose API runs in Frankfurt. ' +
        'It receives each request your browser sends, with its internet address and browser name, to answer it and to secure the site. ' +
        'Vercel keeps its runtime logs, which record some of these requests, for up to 1 day. ' +
        'Its network serves the pages and price files from a location near you; the count also runs on that network, not only in Frankfurt. ' +
        "Vercel's own privacy notice, linked below, covers anything else it keeps.",
    );
    expect(messages.legal.privacy.hosting.p1).toContain('up to 1\u00a0day');
    expect(text(hosting)).not.toContain('[Owner:');
    expect(text(hosting)).toContain(
      "The legal basis is Proof of Calm's legitimate interest in serving the site and protecting it from abuse",
    );
    const notice = hosting.match(/<a [^>]*href="https:\/\/vercel\.com\/legal\/privacy-policy"[^>]*>(.*?)<\/a>/);
    expect(notice?.[1]).toBe("Vercel's privacy notice");
    expect(notice?.[0]).toContain('target="_blank"');
    expect(notice?.[0]).toContain('rel="noopener noreferrer"');
    // "linked below": the link follows the paragraph that points at it.
    expect(hosting.indexOf(notice?.[0] ?? '<none>')).toBeGreaterThan(hosting.indexOf('linked below'));
    // The mail-log period is the owner's to state in mailHost; the notice's own words name none.
    expect(messages.legal.privacy.mail.p1).not.toMatch(/\d+ (hours?|days?)\b/);
    expect(text(pageSection('privacy', page, 'rights'))).toContain('You can also object to its use.');
    expect(text(pageSection('privacy', page, 'rights'))).toContain(
      'Proof of Calm makes no automated decision about you and builds no profile of you.',
    );
  });

  it('Privacy names Vercel and CoinGecko and links the Cookie-free statement', () => {
    const page = main('privacy');
    expect(page.match(/<h1/g) ?? []).toHaveLength(1);
    expect(text(page)).toContain('Vercel');
    expect(text(page)).toContain('CoinGecko');
    expect(text(page)).not.toMatch(/Supabase|Sentry|Resend/);
    expect(page).toContain(href('/cookies'));
    expect(text(page)).toContain(
      'Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange’s API key or login, or for coins or money to buy them.',
    );
  });

  // LEGAL §9's L2 default, with brand's BB1 (#787): no absolute claim, the address named with the host's purpose.
  it('Privacy opens with what keeps no internet address and what receives it, and never says it collects nothing', () => {
    const page = main('privacy');
    const lead = text(page.match(/<h1[^>]*>.*?<\/h1>\s*<p[^>]*>(.*?)<\/p>/)?.[1] ?? '');
    expect(lead).toBe(
      "Proof of Calm's own code, which runs the counts, the app, and these pages, keeps no internet address. " +
        'The host, Vercel, receives your internet address with each request, to answer it and to secure the site. ' +
        'Proof of Calm never sells or shares anything about you for advertising.',
    );
    for (const sentence of sentences(text(page))) {
      expect(sentence).not.toMatch(/collects? (nothing|only)|no personal data about you is|keeps? nothing at all/i);
    }
    // Decision 10's placeholder is gone: the host's retention and locations are written (#858).
    expect(text(page)).not.toContain("[Owner: the host's retention and locations]");
  });

  // ADR-0063 decision 1 and LEGAL §9's L1 default, in agreement with the door and offer pages' counted lines.
  it('Privacy names every count, what a count reads, and what it never keeps', () => {
    const counts = paragraphs(pageSection('privacy', main('privacy'), 'counts'));
    expect(counts).toEqual([
      'At its server, Proof of Calm counts visits to the six door pages under /en/door/ and /pt/door/, and to the price page, /en/price and /pt/price. ' +
        'It counts visits to the keep page, /en/keep and /pt/keep. ' +
        "It counts the record page's requests for price files under /data/p/. " +
        "Each counted visit adds one to that day's number for its page, and the price files share one number. " +
        'The numbers are kept for 24 months.',
      'Proof of Calm uses the counts to decide what to build next: they show which of these pages people open. ' +
        "A count reads only the request's method, its path, and the day in UTC. " +
        'It reads no internet address, header, cookie, or query string, and nothing about you. ' +
        "A price file's path names a coin; the count keeps one number for all price files and never records which coin. " +
        'Counting adds nothing to your browser or to the request, and each page is the same whether it is counted or not.',
    ]);
    // Every path the middleware counts is one the paragraphs name: a table that counts more (a new language, a new
    // row, a wider price page) fails here until the text names it. The widened copy proves the check fails then.
    const table = [...COUNTED.map(({ pattern }) => pattern), PRICE_PAGE];
    expect(unnamedPaths(table, counts)).toEqual([]);
    expect(unnamedPaths([...table, /^\/en\/record$/, /^\/(en|pt|de)\/price$/, /^\/de\/keep$/], counts)).toEqual([
      '/en/record',
      '/de/price',
      '/de/keep',
    ]);
    // Every path the paragraphs name is one the middleware's table counts.
    expect(DOOR_SLUGS).toHaveLength(6);
    const named = [
      '/en/door/x',
      '/pt/door/x',
      '/en/price',
      '/pt/price',
      '/en/keep',
      '/pt/keep',
      '/data/p/BTC-EUR.json',
    ];
    const covered = (path: string) =>
      PRICE_PAGE.test(path) || COUNTED.some(({ pattern }) => pattern.test(path.replace('/x', `/${DOOR_SLUGS[0]}`)));
    for (const path of named) expect(covered(path), path).toBe(true);
    const fields = new Set(COUNTED.map(({ field }) => field.split(':')[0]));
    expect([...fields].sort()).toEqual(['door', 'keep', 'prices']);
  });

  it('the owner file is either every field a placeholder or every required field filled, in en and pt-PT together', () => {
    const owner = messages.legal.owner;
    // pt-PT holds the worded fields only; the others are shared from en.json (ADR-0045 Deviations of 2026-12-11).
    expect(Object.keys(ptMessages.legal.owner)).toEqual([...WORDED_OWNER_FIELDS]);
    expect(ownerState(ownerValues('pt-PT')).state).toBe(ownerState(owner).state);
    const ptPages = (['terms', 'privacy', 'cookies', 'contact'] as const)
      .map((name) => text(main(inPt(name))))
      .join(' ');
    for (const [field, value] of Object.entries(ownerValues('pt-PT'))) {
      if (!emptyOwnerValue(value)) expect(ptPages, `pt-PT ${field}`).toContain(value.replace(/\s+/g, ' '));
    }
    expect(Object.keys(owner)).toEqual([
      'name',
      'legalForm',
      'address',
      'email',
      'nif',
      'privacyEmail',
      'dsaEmail',
      'mailHost',
      'date',
      'vat',
      'register',
      'manager',
    ]);
    expect(OPTIONAL_OWNER_FIELDS).toEqual(['vat', 'register', 'manager']);
    expect(['draft', 'filled']).toContain(ownerState(owner).state);
    const pages = LEGAL.map((name) => text(main(name))).join(' ');
    // The page text joins every run of white space, the date's no-break spaces too, so the value is read the same way.
    for (const [field, value] of Object.entries(owner)) {
      if (!emptyOwnerValue(value)) expect(pages, field).toContain(value.replace(/\s+/g, ' '));
    }
  });

  it('refuses a half-filled owner file and a filled one missing a required field', () => {
    const draft = Object.fromEntries(Object.keys(FILLED).map((field) => [field, `[Owner: ${field}]`])) as Owner;
    expect(ownerState(draft)).toEqual({ state: 'draft' });
    expect(ownerState(FILLED)).toEqual({ state: 'filled' });
    expect(
      ownerState({ ...FILLED, vat: 'Filled VAT', register: 'Filled register', manager: 'Filled manager' }),
    ).toEqual({
      state: 'filled',
    });
    expect(ownerState({ ...draft, name: 'Filled name' })).toEqual({
      state: 'half',
      placeholders: Object.keys(draft).filter((field) => field !== 'name'),
      missing: [],
    });
    expect(ownerState({ ...FILLED, vat: draft.vat })).toEqual({ state: 'half', placeholders: ['vat'], missing: [] });
    expect(ownerState({ ...FILLED, email: '', date: ' ' })).toEqual({
      state: 'half',
      placeholders: [],
      missing: ['email', 'date'],
    });
  });

  it('refuses a filled owner file with a placeholder left inside a value', () => {
    expect(ownerState({ ...FILLED, address: 'Rua Exemplo 1, [Owner: postal code] Exemplo' })).toEqual({
      state: 'half',
      placeholders: ['address'],
      missing: [],
    });
    expect(ownerState({ ...FILLED, name: 'Filled name [Owner:' })).toEqual({
      state: 'half',
      placeholders: ['name'],
      missing: [],
    });
  });

  it('refuses a filled mailHost that states no mail-log period', () => {
    const host = 'Example Mail, in Exampleland under SCCs';
    const noPeriod = { state: 'half', placeholders: [], missing: ['mailHost: mail-log period'] };
    expect(ownerState({ ...FILLED, mailHost: host })).toEqual(noPeriod);
    expect(ownerState({ ...FILLED, mailHost: `${host}; it keeps its mail logs for thirty days` })).toEqual(noPeriod);
    expect(ownerState({ ...FILLED, mailHost: `${host}; it keeps its mail logs for 30 weeks` })).toEqual(noPeriod);
    expect(ownerState({ ...FILLED, mailHost: `${host}; it keeps mail for 30 days` })).toEqual(noPeriod);
    for (const period of ['1 day', '48 hours', '1 hour', '12 months', '1 month', '30 days']) {
      expect(ownerState({ ...FILLED, mailHost: `${host}; it keeps its mail logs for ${period}` }), period).toEqual({
        state: 'filled',
      });
    }
  });

  /** A field's line: its name, then its value. */
  const line = (name: string, value: string) => new RegExp(`<dt[^>]*>${name}</dt><dd[^>]*>${value}</dd>`);

  it('Contact drops the line of an empty optional field', () => {
    // The last line, on authorisation, stands whatever the owner fills in.
    const fields = messages.legal.contact.fields;
    const markup = (owner: Owner) =>
      unescaped(renderToStaticMarkup(createElement(ProviderFields, { values: legalValues(owner) })));
    const full = markup({ ...FILLED, vat: 'Filled VAT', register: 'Filled register', manager: 'Filled manager' });
    expect(full.match(/<dt/g) ?? []).toHaveLength(9);
    expect(full).toMatch(line(fields.vat, 'Filled VAT'));
    const noVat = markup({ ...FILLED, vat: '', register: 'Filled register', manager: 'Filled manager' });
    expect(noVat.match(/<dt/g) ?? []).toHaveLength(8);
    expect(noVat.match(/<dd/g) ?? []).toHaveLength(8);
    expect(noVat).not.toContain(fields.vat);
    expect(noVat).toMatch(line(fields.register, 'Filled register'));
    const signed = markup(FILLED);
    expect(signed.match(/<dt/g) ?? []).toHaveLength(6);
    for (const field of OPTIONAL_OWNER_FIELDS) expect(signed).not.toContain(fields[field]);
    // A required field keeps its line whatever it holds; the owner-file test refuses it empty.
    expect(markup({ ...FILLED, email: '' }).match(/<dt/g) ?? []).toHaveLength(6);
  });

  it('Contact drops the line of an optional field that holds only spaces', () => {
    const fields = messages.legal.contact.fields;
    const spaces: Owner = { ...FILLED, vat: ' ', register: '  ', manager: 'Filled manager' };
    expect(ownerState(spaces)).toEqual({ state: 'filled' });
    const markup = unescaped(renderToStaticMarkup(createElement(ProviderFields, { values: legalValues(spaces) })));
    expect(markup.match(/<dt/g) ?? []).toHaveLength(7);
    expect(markup).not.toContain(fields.vat);
    expect(markup).not.toContain(fields.register);
    expect(markup).toMatch(line(fields.manager, 'Filled manager'));
  });

  it("no page shows an e-mail, street address, postal code or 9-digit number outside the owner's values", () => {
    expect(strayIdentity(messages.legal.owner)).toEqual([]);
    expect(strayIdentity(FILLED)).toEqual([]);
  });

  it("a short owner value cannot hide an e-mail, street address, postal code or 9-digit number outside the owner's values", () => {
    const short: Owner = { ...FILLED, vat: 'a', register: '-', manager: '1' };
    const stray = ' Write to help@calm-mail.pt at Rua Nova 2, 1000-001 Lisboa, NIF 123456789.';
    expect(strayIdentity(short, stray)).toEqual([
      'contact: e-mail',
      'contact: street address',
      'contact: postal code',
      'contact: 9-digit number',
    ]);
  });

  it('Contact keeps #security, which security.txt names, and says what each section promises', () => {
    const page = main('contact');
    expect(page).toMatch(/<h2 id="security"[^>]*>Security<\/h2>/);
    const security = pageSection('contact', page, 'security');
    expect(security).toContain(href('/.well-known/security.txt'));
    expect(text(security)).toContain('We confirm within 72 hours that it arrived.');
    expect(text(security)).toContain('we take no legal action.');
    expect(pageSection('contact', page, 'provider')).toMatch(
      /<dt[^>]*>Authorisation<\/dt><dd[^>]*>None is needed to keep a record<\/dd><\/div><\/dl>/,
    );
    expect(pageSection('contact', page, 'privacy')).toContain(href('/privacy'));
    expect(text(pageSection('contact', page, 'write'))).toContain('We cannot answer questions about your own taxes');
    expect(sectionIds('contact')).toEqual(['write', 'messages', 'provider', 'privacy', 'security', 'dsa']);
  });
});

/** A section's paragraphs as the text a person reads. */
const paragraphs = (html: string) => [...html.matchAll(/<p>(.*?)<\/p>/g)].map((match) => text(match[1] ?? ''));

/** A paragraph's sentences: each ends at a full stop followed by a space and a capital letter. */
// A placeholder stands for a sentence the owner writes, so it starts one as a capital does (and ends one after "]").
const sentences = (paragraph: string) => paragraph.split(/(?<=[.\]]) (?=[A-Z[])/);

/** The concrete paths a pattern matches: each alternative of a group, and a coin for a character class. */
const expandPath = (path: string): string[] => {
  const group = /\(([^()]*)\)/.exec(path);
  if (!group) return [path];
  return (group[1] ?? '').split('|').flatMap((choice) => expandPath(path.replace(group[0], choice)));
};

const examplePaths = (pattern: RegExp) => {
  const source = pattern.source.replace(/^\^|\$$/g, '').replace(/\[[^\]]*\]\+/g, 'BTC');
  const paths = expandPath(source.replace(/\\(.)/g, '$1'));
  for (const path of paths) expect(pattern.test(path), `${pattern.source} ${path}`).toBe(true);
  return paths;
};

/**
 * The counted paths no paragraph names: a path is named when the text holds it, or holds a folder it sits in
 * (`/en/door/` names each door page).
 */
const unnamedPaths = (patterns: readonly RegExp[], texts: readonly string[]) => {
  const named = texts.join(' ').match(/(?<![\w/])\/[a-z]+(?:\/[\w-]+(?:\.[a-z]+)?)*\/?/g) ?? [];
  const isNamed = (path: string) =>
    named.some((name) => name === path || (name.endsWith('/') && path.startsWith(name)));
  return patterns.flatMap(examplePaths).filter((path) => !isNamed(path));
};

/** Closing the tab erases the record page's purchases unless the browser reopens the tab with its data. */
const REOPENED = 'unless the browser reopens the tab with its data';

describe('the wordings the review of the legal drafts changed (#255)', () => {
  it("Privacy names CoinGecko as the source of the app's prices only, under the title Price data", () => {
    const page = main('privacy');
    const prices = pageSection('privacy', page, 'prices');
    expect(prices).toMatch(/<h2[^>]*>Price data<\/h2>/);
    expect(text(prices)).toContain(
      "The app's latest prices and price history come from CoinGecko. Only Proof of Calm's server asks CoinGecko for them, so CoinGecko receives no personal data about you.",
    );
    // The record page's closes are the site's own files (the requests section), never CoinGecko's.
    const fromCoinGecko = sentences(text(page)).filter((sentence) => /from CoinGecko/.test(sentence));
    expect(fromCoinGecko.length).toBeGreaterThan(0);
    for (const sentence of fromCoinGecko) expect(sentence).toMatch(/\bapp's\b/);
  });

  it('Privacy says how a person exports or deletes the data on the record page and in the app', () => {
    const rights = paragraphs(pageSection('privacy', main('privacy'), 'rights'));
    expect(rights[1]).toBe(
      'In the app, your plan and your entries are on your device only, and you export or delete them yourself in Settings. ' +
        'For the record page, the Keep page gives you your own copy: a file of the purchases that have their units. ' +
        `The record page's Remove button deletes a purchase. Closing the tab erases the record, ${REOPENED}.`,
    );
    // No primary source says clearing the site's data erases an open tab's session storage.
    expect(rights.join(' ')).not.toMatch(/Clearing the site's data/);
    // The automated-decision sentence stands alone, before the complaint paragraph.
    expect(rights[2]).toBe('Proof of Calm makes no automated decision about you and builds no profile of you.');
    expect(rights[3]).toMatch(/^You can complain to the Portuguese data protection authority, the CNPD/);
    expect(rights).toHaveLength(4);
  });

  it("Terms and Privacy name the page's browser tab and never promise that closing it erases the purchases", () => {
    const terms = main('terms');
    const privacy = main('privacy');
    expect(paragraphs(pageSection('terms', terms, 'data'))[0]).toContain(
      `On the record page, your purchases stay in the page's browser tab until you close it, ${REOPENED}.`,
    );
    const device = paragraphs(pageSection('privacy', privacy, 'device'));
    expect(device[0]).toBe(
      "Proof of Calm has no accounts. On the record page, your purchases, typed or read from a file, and the country you chose stay in the page's browser tab. " +
        `They stay until you close the tab, ${REOPENED}. The page reads a file on this device and never sends it.`,
    );
    expect(device[1]).toBe(
      'In the app, your plan, your entries, and your settings stay in your browser on this device. ' +
        'Each price request names at most a coin and a currency. The Hosting section says what else reaches Vercel.',
    );
    for (const page of [terms, privacy]) expect(text(page)).not.toMatch(/that browser tab|closing the tab erases them/);
    expect(messages.legal.terms.data.p1).not.toContain(';');
    expect(`${messages.legal.privacy.device.p1} ${messages.legal.privacy.device.p2}`).not.toContain(';');
  });

  it('Terms gives the units a sentence of their own and states the holding day without reading the law', () => {
    const what = paragraphs(pageSection('terms', main('terms'), 'what'));
    expect(what[0]).toBe(
      "On the record page, Proof of Calm writes down each purchase you type or read from an exchange's file: its date, amount paid, and units. " +
        "The units are typed, read from the file, or estimated from that day's reference close. The page shows how long you have held each one.",
    );
    // LEGAL §9's R3 default: the page applies the rule to the person's dates and never says what the rule means for them.
    expect(what[1]).toBe(
      'In the app, Proof of Calm keeps a plan you set and each purchase you log with its date, amount, and units. It shows where you are in that plan. ' +
        "The record page and the app both show the day each purchase leaves a covered country's holding period, with the rule's sources. " +
        // LEGAL §4: under review neither shows the sources; the record page drops the day, and the app's M2 Log keeps it
        // until M4 (packages/core/src/log/transactions.ts has no review check).
        "While a country's rule is under review, the record page and the app do not show its sources. " +
        'The record page then shows no such day, and the app still shows it.',
    );
    expect(what[1]).not.toMatch(/\bneither\b/);
    expect(what.join(' ')).not.toMatch(/what the holding rules mean/);
    expect(what[2]).toContain('It is not an exchange, a wallet, a broker, or an adviser.');
  });

  it('Terms names the reference closes and the ECB rates in short sentences', () => {
    const prices = paragraphs(pageSection('terms', main('terms'), 'prices'));
    expect(prices[0]).toBe(
      "In the app, the latest prices and the price history come from CoinGecko's API, which is the property of CoinGecko. " +
        'The record page and the app also use reference closes, daily closes in euros. ' +
        "Proof of Calm derives them from Kraken's and Bitstamp's public data, or uses Kraken's own close where only Kraken has one. " +
        'No one can trade at these closes.',
    );
    expect(prices[1]).toBe(
      "Where Kraken lists a coin in US dollars only, Proof of Calm converts its closes at the European Central Bank's reference rates. " +
        'It does the same for the closes the app shows in another currency. Any of these figures can be late, incomplete, or wrong.',
    );
    expect(prices[2]).toContain('CoinGecko accepts no liability for any use of its API or its data');
  });

  it('Terms says nothing in the service is for sale, never that nothing can be bought', () => {
    const changes = text(pageSection('terms', main('terms'), 'changes'));
    expect(changes).toContain('Proof of Calm costs nothing to use, and nothing in it is for sale.');
    expect(changes).not.toMatch(/can be bought/);
  });

  it('Contact and security.txt name Portuguese and English, the languages the owner works in', () => {
    const dsa = text(pageSection('contact', main('contact'), 'dsa'));
    expect(dsa).toContain(
      `about the Digital Services Act at ${messages.legal.owner.dsaEmail}, in Portuguese or English.`,
    );
    expect(dsa).not.toMatch(/German/);
    const securityTxt = readFileSync(new URL('../../public/.well-known/security.txt', import.meta.url), 'utf8');
    expect(securityTxt).toMatch(/^Preferred-Languages: en, pt$/m);
  });

  it('Privacy keeps support mail until the January clean-up of the third year after the last message', () => {
    expect(paragraphs(pageSection('privacy', main('privacy'), 'mail'))[0]).toBe(
      'If you write to Proof of Calm, its mail host keeps your e-mail address and messages, to answer follow-up questions (GDPR art. 6(1)(b) and (f)). ' +
        'Proof of Calm deletes them in January of the third year after the year of your last message. ' +
        'For example, after a last message in 2027, Proof of Calm deletes them in January 2030. ' +
        'For a last message in any year, that is 24 to 37 months later. ' +
        `The mail host is ${messages.legal.owner.mailHost}.`,
    );
  });

  it.each(['en', 'pt-PT'] as const)(
    'keeps every paragraph the review changed to five sentences, and in English every sentence to about 25 words, in %s',
    (language) => {
      const pt = language === 'pt-PT';
      const page = (name: Exclude<LegalName, 'risk'>) => main(pt ? inPt(name) : name);
      const cookiesStart = pt ? ptMessages.legal.cookies.storesTab.slice(0, 20) : 'Your browser keeps form drafts';
      // In pt-PT a sentence may open with an accented capital (É, À). The settled pt-PT text holds four sentences over
      // 25 words, counted outside a parenthesized legal citation such as "(art. 6.º, n.º 1, alíneas b) e f), do RGPD)"
      // (terms prices p1 and p2, privacy counts p1, contact dsa p1; #858): the word limit stays English's until a
      // review of the Portuguese settles them, and the text is never reworded to pass a test.
      const split = (paragraph: string) => (pt ? paragraph.split(/(?<=[.\]]) (?=[\p{Lu}[])/u) : sentences(paragraph));
      // Each changed paragraph by its section and index; CoinGecko's own disclaimer (terms prices p3) keeps its words.
      const changed = [
        ['terms', 'what', [0, 1]],
        ['terms', 'data', [0]],
        ['terms', 'prices', [0, 1]],
        ['terms', 'changes', [0]],
        ['privacy', 'device', [0, 1]],
        ['privacy', 'hosting', [0]],
        ['privacy', 'counts', [0, 1]],
        ['privacy', 'prices', [0]],
        ['privacy', 'mail', [0]],
        ['privacy', 'rights', [1, 2]],
        ['contact', 'dsa', [0]],
        ['cookies', 'storesTab', [0]],
      ] as const;
      for (const [name, id, indexes] of changed) {
        // The Cookie-free statement has no sections: its paragraph is the message itself, rendered.
        const all =
          name === 'cookies'
            ? paragraphs(page('cookies')).filter((p) => p.startsWith(cookiesStart))
            : paragraphs(pageSection(name, page(name), id));
        for (const index of indexes) {
          const paragraph = all[index] ?? '';
          expect(paragraph, `${name} ${id} p${index + 1}`).not.toBe('');
          expect(split(paragraph).length, paragraph).toBeLessThanOrEqual(5);
          // An owner value counts as one word: the owner writes it, and the draft's placeholder describes it.
          for (const sentence of pt ? [] : split(paragraph)) {
            expect(sentence.replace(/\[Owner: [^\]]*\]/g, 'owner').split(' ').length, sentence).toBeLessThanOrEqual(25);
          }
        }
      }
    },
  );
});
