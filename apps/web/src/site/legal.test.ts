import { readFileSync } from 'node:fs';
import { createDateFormatter } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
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

/** One section of a legal page by its id, which its heading carries (long-text.tsx). */
const pageSection = (page: string, id: string) =>
  page.match(new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>(.*?)</section>`))?.[1] ?? '';

/** One section of the Risk page by its id. */
const section = (page: string, id: string) => pageSection(page, id);

type Owner = typeof messages.legal.owner;
type OwnerState =
  | { state: 'draft' }
  | { state: 'filled' }
  | { state: 'half'; placeholders: string[]; missing: string[] };

/** A value that holds this anywhere still holds a placeholder, whole or as a fragment left inside a filled value. */
const PLACEHOLDER = '[Owner:';
/** The log period a filled `mailHost` states, as each language's placeholder asks: "keeps its mail logs for 30 days". */
const MAIL_LOG_PERIOD = {
  en: /\bkeeps its mail logs for \d+ (hours?|days?|months?)\b/,
  'pt-PT': /\bconserva os registos de e-?mail durante \d+ (horas?|dias?|mês|meses)\b/,
} as const;
const optional = (field: string) => (OPTIONAL_OWNER_FIELDS as readonly string[]).includes(field);

/**
 * Where the owner file stands: every field a placeholder (the draft), every field filled but the optional ones, which
 * may be empty (signed), or anything between, with the fields still holding a placeholder and the required ones left
 * empty.
 */
function ownerState(owner: Owner, language: keyof typeof MAIL_LOG_PERIOD = 'en'): OwnerState {
  const entries = Object.entries(owner);
  const placeholders = entries.filter(([, value]) => value.includes(PLACEHOLDER)).map(([field]) => field);
  if (placeholders.length === entries.length) return { state: 'draft' };
  const missing = entries
    .filter(([field, value]) => emptyOwnerValue(value) && !optional(field))
    .map(([field]) => field);
  const mailHost = owner.mailHost;
  if (!mailHost.includes(PLACEHOLDER) && !emptyOwnerValue(mailHost) && !MAIL_LOG_PERIOD[language].test(mailHost)) {
    missing.push('mailHost: mail-log period');
  }
  return placeholders.length === 0 && missing.length === 0
    ? { state: 'filled' }
    : { state: 'half', placeholders, missing };
}

/** A signed owner file of fictional values, with the three optional fields empty. */
const FILLED: Owner = {
  name: 'Filled name',
  firstName: 'Filled first name',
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
    expect(titles[1]).toMatch(/<span class="inline-block[^"]*">Proof of Calm<\/span>/);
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

/** The ids of a page's sections, in order. */
const sectionIds = (name: LegalName) =>
  [...main(name).matchAll(/<section[^>]*aria-labelledby="([^"]+)"/g)].map(([, title = '']) =>
    title.replace(new RegExp(`^${name}-([a-z]+)-title$`), '$1'),
  );

const href = (path: string) => `href="${path}"`;

describe('the owner file and Contact (docs/LEGAL.md §5)', () => {
  it('the owner file is either every field a placeholder or every required field filled, in en and pt-PT together', () => {
    const owner = messages.legal.owner;
    // pt-PT holds the worded fields only; the others are shared from en.json (ADR-0045 Deviations of 2026-12-11).
    expect(Object.keys(ptMessages.legal.owner)).toEqual([...WORDED_OWNER_FIELDS]);
    expect(ownerState(ownerValues('pt-PT'), 'pt-PT').state).toBe(ownerState(owner).state);
    // The first name is on About, and every other field on a legal page.
    const ptPages = [...(['terms', 'privacy', 'cookies', 'contact'] as const).map(inPt), 'pt/sobre' as const]
      .map((name) => text(main(name)))
      .join(' ');
    for (const [field, value] of Object.entries(ownerValues('pt-PT'))) {
      if (!emptyOwnerValue(value)) expect(ptPages, `pt-PT ${field}`).toContain(value.replace(/\s+/g, ' '));
    }
    expect(Object.keys(owner)).toEqual([
      'name',
      'firstName',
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
    const pages = [...LEGAL, 'en/about' as const].map((name) => text(main(name))).join(' ');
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
    const pt = 'Example Mail, em Exemplo, ao abrigo de CCT';
    expect(ownerState({ ...FILLED, mailHost: pt }, 'pt-PT')).toEqual(noPeriod);
    expect(ownerState(FILLED, 'pt-PT')).toEqual(noPeriod);
    for (const period of ['1 dia', '48 horas', '1 mês', '12 meses', '30 dias']) {
      const mailHost = `${pt}; conserva os registos de e-mail durante ${period}`;
      expect(ownerState({ ...FILLED, mailHost }, 'pt-PT'), period).toEqual({ state: 'filled' });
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
    const security = pageSection(page, 'security');
    expect(security).toContain(href('/.well-known/security.txt'));
    expect(text(security)).toContain('We confirm within 72 hours that it arrived.');
    expect(text(security)).toContain('we take no legal action.');
    expect(pageSection(page, 'provider')).toMatch(
      /<dt[^>]*>Authorisation<\/dt><dd[^>]*>None is needed to keep a record<\/dd><\/div><\/dl>/,
    );
    expect(pageSection(page, 'privacy')).toContain(href('/privacy'));
    expect(text(pageSection(page, 'write'))).toContain('We cannot answer questions about your own taxes');
    expect(sectionIds('contact')).toEqual(['write', 'messages', 'provider', 'privacy', 'security', 'dsa']);
  });
});

/** A section's paragraphs as the text a person reads. */
const paragraphs = (html: string) => [...html.matchAll(/<p>(.*?)<\/p>/g)].map((match) => text(match[1] ?? ''));

/** A paragraph's sentences: each ends at a full stop followed by a space and a capital letter. */
// A placeholder stands for a sentence the owner writes, so it starts one as a capital does (and ends one after "]").
const sentences = (paragraph: string) => paragraph.split(/(?<=[.\]]) (?=[A-Z[])/);

describe('the wordings the review of the legal drafts changed (#255)', () => {
  it('Contact and security.txt name Portuguese and English, the languages the owner works in', () => {
    const dsa = text(pageSection(main('contact'), 'dsa'));
    expect(dsa).toContain(
      `about the Digital Services Act at ${messages.legal.owner.dsaEmail}, in Portuguese or English.`,
    );
    expect(dsa).not.toMatch(/German/);
    const securityTxt = readFileSync(new URL('../../public/.well-known/security.txt', import.meta.url), 'utf8');
    expect(securityTxt).toMatch(/^Preferred-Languages: en, pt$/m);
  });

  it.each(['en', 'pt-PT'] as const)(
    'keeps every paragraph the review changed to five sentences, and in English every sentence to about 25 words, in %s',
    (language) => {
      const pt = language === 'pt-PT';
      const page = (name: Exclude<LegalName, 'risk'>) => main(pt ? inPt(name) : name);
      // In pt-PT a sentence may open with an accented capital (É, À). The settled pt-PT text holds sentences over
      // 25 words, counted outside a parenthesized legal citation such as "(art. 6.º, n.º 1, alíneas b) e f), do RGPD)"
      // (contact dsa p1; #858): the word limit stays English's until a
      // review of the Portuguese settles them, and the text is never reworded to pass a test.
      const split = (paragraph: string) => (pt ? paragraph.split(/(?<=[.\]]) (?=[\p{Lu}[])/u) : sentences(paragraph));
      // Each changed paragraph by its section and index; the other pages' are held in their own tests.
      const changed = [['contact', 'dsa', [0]]] as const;
      for (const [name, id, indexes] of changed) {
        const all = paragraphs(pageSection(page(name), id));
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
