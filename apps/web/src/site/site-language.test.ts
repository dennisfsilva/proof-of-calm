import { readFileSync } from 'node:fs';
import { createDateFormatter } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import germanSettings from '@proofofcalm/app/messages/de/settings.json';
import portugueseSettings from '@proofofcalm/app/messages/pt-PT/settings.json';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { siteTranslator } from '../../lib/site-messages';
import german from '../../messages/de.json';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { WORDED_OWNER_FIELDS } from './legal';
import { loadSiteData, renderSitePage, type SitePage, sitePages } from './render';
import { RISK_LINKS } from './risk-links';

// The site pages in pt-PT and German before the native read (ADR-0045, the Deviations of 2026-11-18 and 2026-11-25):
// every site message but the four legal pages' own objects is translated in German, and every one but the owner's
// values without words in pt-PT (the Deviations of 2026-12-11); the pages render in the language with their English
// parts marked `lang="en"`, and no public page has a version in either. English stays as it was.

type Tree = { [key: string]: string | Tree };
const leaves = (node: string | Tree, path = ''): [string, string][] =>
  typeof node === 'string'
    ? [[path, node]]
    : Object.entries(node).flatMap(([key, value]) => leaves(value, path === '' ? key : `${path}.${key}`));

/**
 * The four legal pages whose German waits, the identity fields the owner fills in and the drafts' version line: their
 * objects stay English in German, and so does the record page's trust block, whose German is not written. In pt-PT
 * only the owner's values without words stay (`SHARED_OWNER`): the four pages, the version line and the worded owner
 * fields are written for `/pt/<slug>` (ADR-0045 Deviations of 2026-12-11).
 */
const LEGAL_ONLY = [
  'legal.terms.',
  'legal.privacy.',
  'legal.cookies.',
  'legal.contact.',
  'legal.owner.',
  'legal.version',
];
/** The owner's values without words, shared from en.json in every language; a page shows them unmarked once filled. */
const SHARED_OWNER = Object.keys(english.legal.owner)
  .filter((field) => !(WORDED_OWNER_FIELDS as readonly string[]).includes(field))
  .map((field) => `legal.owner.${field}`);
// The Risk page's lead and tax section changed in English on 2026-12-10, and its links and its section on scams on
// 2026-12-30, so their German is deleted (ADR-0061 item 4).
const ENGLISH_ONLY = {
  'pt-PT': SHARED_OWNER,
  de: [
    ...LEGAL_ONLY,
    'site.trust.',
    'legal.risk.lead',
    'legal.risk.tax.',
    'legal.risk.scams.',
    'legal.risk.links.esas',
    'legal.risk.links.bafin',
    // The UK page stands in English and pt-PT alone, so what only it says has no German.
    'site.frame.',
    'legal.names.',
    'legal.siblings',
    'unavailable.lead',
    'unavailable.ways.',
  ],
} as const;
const englishOnlyIn = (language: keyof typeof ENGLISH_ONLY) => (key: string) =>
  ENGLISH_ONLY[language].some((prefix) => key.startsWith(prefix));

/** A message's ICU arguments and rich tags, sorted: the site messages use plain arguments only. */
const shape = (message: string) =>
  [...message.matchAll(/\{(\w+)[^}]*\}|<(\w+)>/g)].map(([, arg, tag]) => (arg ? `arg:${arg}` : `tag:${tag}`)).sort();

const ASSETS = ['<link rel="stylesheet" crossorigin href="/assets/app-1.css">'];
const data = await loadSiteData('2026-11-15' as CalendarDate);
// The home page is the English record page alone (head.test.ts), so it is in no other language. The UK page has a page
// of its own in pt-PT, its words held in lib/geo/uk-block.test.ts, and none in German.
const COVERED = ['terms', 'privacy', 'risk', 'cookies', 'contact', '~offline', '404'] as const;

const unescaped = (html: string) =>
  html.replaceAll('&#x27;', "'").replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');

const VOID = new Set(['area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** The page with every element marked `lang="en"` emptied: what a pt-PT reader gets as Portuguese. */
function outsideEnglish(html: string): string {
  const open: boolean[] = [];
  let kept = '';
  let last = 0;
  for (const match of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g)) {
    const [tag, closing, name = '', attributes = ''] = match;
    if (!open.includes(true)) kept += html.slice(last, match.index) + tag;
    if (closing) open.pop();
    else if (!VOID.has(name) && !attributes.endsWith('/')) open.push(/\blang="en"/.test(attributes));
    last = match.index + tag.length;
  }
  return kept + html.slice(last);
}

/** The fixed words of the English messages, split at their arguments and tags. */
const fragments = (keys: (key: string) => boolean) =>
  leaves(english)
    .filter(([key]) => keys(key))
    .flatMap(([, message]) => message.split(/\{[^}]*\}|<\/?\w+>/))
    .map((part) => part.trim())
    .filter((part) => part.length >= 4);

const TRANSLATED = [
  ['pt-PT', portuguese],
  ['de', german],
] as const;
const style = readFileSync(new URL('../../../../docs/CONTENT-STYLE.md', import.meta.url), 'utf8');

describe.each(TRANSLATED)('the %s site messages', (language, messages) => {
  const translated = new Map(leaves(messages));
  const englishOnly = englishOnlyIn(language);

  it('translates every English key but those it leaves English, with the same arguments and tags', () => {
    const source = new Map(leaves(english));
    const problems = [...translated].flatMap(([key, message]) => {
      const original = source.get(key);
      if (original === undefined) return [`${key}: not an English key`];
      return shape(message).join() === shape(original).join()
        ? []
        : [`${key}: ${shape(message)} for ${shape(original)}`];
    });
    for (const key of source.keys()) {
      if (englishOnly(key) === translated.has(key))
        problems.push(`${key}: ${englishOnly(key) ? 'translated' : 'missing'}`);
    }
    expect(problems).toEqual([]);
  });
});

describe('the Risk page’s statement on status', () => {
  it('words it in pt-PT as CONTENT-STYLE §2 holds it', () => {
    const quoted = /The Risk page's statement on status[\s\S]*?«([^»]+)»/.exec(style)?.[1]?.replace(/\s+/g, ' ');
    expect(quoted).toBeDefined();
    expect(portuguese.legal.risk.status.p1).toBe(`O {product} ${quoted}.`);
    expect(unescaped(renderSitePage('risk', ASSETS, data, 'pt-PT'))).toContain(`O Proof of Calm ${quoted}.`);
  });

  it('words it in German with CONTENT-STYLE §10’s official text', () => {
    const bullet = /- \*\*Disclosures take the official German text\*\*[\s\S]*?\n- \*\*/.exec(style)?.[0] ?? '';
    const [investors, deposits] = [...bullet.matchAll(/the `([^`]+)`/g)].map(([, term]) => term?.replace(/\s+/g, ' '));
    const opening = /statement on status, which opens\s+`([^`]+)`/.exec(bullet)?.[1]?.replace(/\s+/g, ' ');
    expect([opening, investors, deposits]).toEqual([
      'Proof of Calm ist bei keiner Finanzaufsichtsbehörde registriert und unterliegt keiner Finanzaufsicht',
      'Systeme für die Entschädigung der Anleger',
      'Einlagensicherungssysteme',
    ]);
    const status = german.legal.risk.status.p1;
    expect(status.startsWith(opening?.replace('Proof of Calm', '{product}') ?? '-')).toBe(true);
    for (const term of [investors, deposits]) expect(status).toContain(term);
    expect(unescaped(renderSitePage('risk', ASSETS, data, 'de'))).toContain(opening);
  });
});

// The lead and the tax paragraph name the record page beside the plan (the owner's sitting of 2026-12-10, #772).
describe('the Risk page’s lead and tax paragraph', () => {
  it('speak of the record in pt-PT, the plan an option, with the loss sentence kept', () => {
    const { lead, tax } = portuguese.legal.risk;
    expect(lead).toMatch(
      /^A \{product\} é software para um registo do que comprou em cripto e de há quanto tempo o detém; um plano definido por si é opcional\. /,
    );
    expect(lead).toContain('Não dá aconselhamento financeiro, de investimento nem fiscal;');
    expect(lead).toContain(
      ' pode perder todo o dinheiro investido. Use apenas dinheiro de que não precise durante anos.',
    );
    expect(tax.p1).toContain(
      'Quando o país que escolheu tem um período de detenção, a página do registo e a aplicação mostram, para cada compra, o primeiro dia depois desse período; enquanto a regra está em revisão, a página do registo omite esse dia.',
    );
    expect(tax.p1).not.toMatch(/Quando o plano tem|Enquanto a regra está em revisão/);
    const html = unescaped(renderSitePage('risk', ASSETS, data, 'pt-PT'));
    expect(html).toContain('A Proof of Calm é software para um registo do que comprou em cripto');
    expect(html).toContain('enquanto a regra está em revisão, a página do registo omite esse dia.');
  });

  // ADR-0061 item 4: a German text the English change outdates is deleted, and the page shows the English, marked.
  it('are English on the German page, marked, with no German left', () => {
    expect(german.legal.risk).not.toHaveProperty('lead');
    expect(german.legal.risk).not.toHaveProperty('tax');
    const html = unescaped(renderSitePage('risk', ASSETS, data, 'de'));
    expect(html).toMatch(/<p lang="en">Proof of Calm is software for a record of the crypto you bought/);
    expect(html).toMatch(/<section[^>]*aria-labelledby="risk-tax-title"[^>]*lang="en"/);
  });
});

// The footer and Settings' About line are one disclaimer, and its loss clause is MiCA art. 6(5)(a)'s official text in
// the language (CONTENT-STYLE §10), never a translation back from English.
describe.each([
  ['pt-PT', portuguese, portugueseSettings, 'Os criptoativos podem perder parcial ou totalmente o seu valor.'],
  ['de', german, germanSettings, 'Kryptowerte können ihren Wert ganz oder teilweise verlieren.'],
] as const)('the %s footer', (language, site, settings, mica) => {
  it('is Settings’ About line, with MiCA’s loss clause', () => {
    expect(site.site.footer).toBe(settings.about.line);
    expect(site.site.footer.endsWith(` ${mica}`)).toBe(true);
    expect(unescaped(renderSitePage('terms', ASSETS, data, language))).toContain(mica);
  });
});

/** Whether the text holds the fragment as words of its own, not inside a longer word (`Contact` in `Contacto`). */
const holds = (text: string, part: string) =>
  new RegExp(`(?<!\\p{L})${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'u').test(text);

describe.each(TRANSLATED)('a site page in %s', (language, messages) => {
  const englishOnly = englishOnlyIn(language);
  // A message the language words as English does (`E-mail`) says nothing about which file a page read.
  const source = new Map(leaves(english));
  const same = new Set(leaves(messages).flatMap(([key, message]) => (source.get(key) === message ? [key] : [])));
  const translatedOnly = fragments((key) => !englishOnly(key) && !same.has(key));
  // The shared owner values are no language's words: a pt-PT page shows them unmarked (legal-pt.test.ts).
  const legalOnly = fragments((key) => englishOnly(key) && !SHARED_OWNER.includes(key));

  it.each(COVERED)(`%s is in ${language}, its English parts marked`, (name) => {
    const html = unescaped(renderSitePage(name, ASSETS, data, language));
    expect(html).toContain(`<html lang="${language}"`);
    // The owner's placeholders are notes to the owner, gone once the file is filled: their words are no page's copy.
    const translatedText = outsideEnglish(html.slice(html.indexOf('<html'))).replace(/\[Owner: [^\]]*\]/g, '');
    expect(translatedOnly.filter((part) => holds(translatedText, part))).toEqual([]);
    const body = outsideEnglish(html.slice(html.indexOf('<body>')));
    expect(legalOnly.filter((part) => body.includes(part))).toEqual([]);
  });

  it('marks the Risk page’s table of falls, read from the English Learn messages, as English', () => {
    const html = renderSitePage('risk', ASSETS, data, language);
    expect(html).toMatch(/<div lang="en" class="contents"><div[^>]*role="region"/);
  });

  it('Terms marks its link to the Risk page, whose title is translated, in the language', () => {
    const html = unescaped(renderSitePage('terms', ASSETS, data, language));
    const title = siteTranslator('legal', language)('risk.title');
    expect(html).toMatch(new RegExp(`<a href="/risk" lang="${language}"[^>]*>${title}</a>`));
  });

  it('writes the days the register and the warnings were read in the language', () => {
    const html = unescaped(renderSitePage('risk', ASSETS, data, language));
    const date = createDateFormatter(localesFor(language, null).ui);
    const checked = siteTranslator('legal', language);
    for (const [index, link] of RISK_LINKS.entries()) {
      const key = index === 0 ? 'risk.checked' : 'risk.checkedAll';
      const line = checked(key, { date: date(link.accessed) });
      expect(line, link.id).not.toBe(siteTranslator('legal')(key, { date: date(link.accessed) }));
      expect(html, link.id).toContain(line);
    }
  });

  it('exists for no public page and not for the English UK page', () => {
    for (const name of sitePages(data).filter((page) => page.startsWith('en/') || page === 'not-available')) {
      expect(() => renderSitePage(name, ASSETS, data, language), name).toThrow(`${name} has no ${language} page`);
    }
  });
});

it('writes the Portuguese checked lines, one for the register and one for all the warnings', () => {
  const html = renderSitePage('risk', ASSETS, data, 'pt-PT');
  const date = createDateFormatter(localesFor('pt-PT', null).ui);
  const [register, ...warnings] = RISK_LINKS;
  expect(html).toContain(`Ligação verificada a ${date(register?.accessed as CalendarDate)}.`);
  expect(warnings).toHaveLength(3);
  for (const link of warnings) expect(html, link.id).toContain(`Ligações verificadas a ${date(link.accessed)}.`);
});

describe('a site page in English', () => {
  // Byte for byte as on main: the branch's gate compares the built pages with main's (`diff -r`). The pages under
  // /pt/ take pt-PT from their prefix (record-pt.test.ts). The one pt-PT mark an English page carries is a link
  // to its Portuguese twin, the record page's (record-pt.test.ts) and the UK page's (lib/geo/uk-block.test.ts), marked in
  // the language it names and taken out before the check.
  const TWIN = /<a href="\/pt(?:\/record)?"[^>]*>Português<\/a>/;
  it.each(sitePages(data).filter((name) => !name.startsWith('pt/')))(
    '%s takes English by default and no pt-PT mark',
    (name: SitePage) => {
      const html = renderSitePage(name, ASSETS, data);
      expect(renderSitePage(name, ASSETS, data, 'en')).toBe(html);
      expect(html).toContain('<html lang="en"');
      expect(html.replace(TWIN, '')).not.toContain('pt-PT');
    },
  );
});
