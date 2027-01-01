import { readFileSync } from 'node:fs';
import { createDateFormatter } from '@proofofcalm/app/lib/format';
import { localesFor, VISIBLE_LANGUAGES } from '@proofofcalm/app/lib/i18n';
import germanSettings from '@proofofcalm/app/messages/de/settings.json';
import englishSettings from '@proofofcalm/app/messages/en/settings.json';
import portugueseSettings from '@proofofcalm/app/messages/pt-PT/settings.json';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { LEGAL_PAGES } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import german from '../../messages/de.json';
import english from '../../messages/en.json';
import portuguese from '../../messages/pt-PT.json';
import { guideFiles } from '../../scripts/guide-files';
import { WORDED_OWNER_FIELDS } from './legal';
import { loadSiteData, renderSitePage, type SitePage, sitePages } from './render';
import { RISK_LINKS } from './risk-links';

/** The words as they are read: without the tags, and with plain spaces for those that keep a day on one line. */
const asRead = (html: string) => html.replaceAll(/<[^>]+>/g, '').replaceAll('\u{a0}', ' ');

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
// The Risk page's lead and tax section changed in English on 2026-12-10, and all of it but the sections on status, the
// register, an adviser and the warnings on 2026-12-30, so the German of the rest is deleted (ADR-0061 item 4).
const ENGLISH_ONLY = {
  'pt-PT': SHARED_OWNER,
  de: [
    ...LEGAL_ONLY,
    'site.trust.',
    'legal.risk.description',
    'legal.risk.lead',
    'legal.risk.falls.',
    'legal.risk.software.',
    'legal.risk.custody.',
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
    // Nor has the page for a wrong address, the first page of the public site, nor the landing page, Pricing, What to
    // keep, Help and About, the opening day, nor the question under it and its answers.
    'notFound.',
    'landing.',
    'pricing.',
    'keep.',
    'help.',
    'about.',
    'leaves.',
    'opening.',
    'question.',
  ],
} as const;
const englishOnlyIn = (language: keyof typeof ENGLISH_ONLY) => (key: string) =>
  ENGLISH_ONLY[language].some((prefix) => key.startsWith(prefix));

/** A message's ICU arguments and rich tags, sorted: the site messages use plain arguments only. */
const shape = (message: string) =>
  [...message.matchAll(/\{(\w+)[^}]*\}|<(\w+)>/g)].map(([, arg, tag]) => (arg ? `arg:${arg}` : `tag:${tag}`)).sort();

const ASSETS = { planner: ['<link rel="stylesheet" crossorigin href="/assets/app-1.css">'], site: [] };
const data = await loadSiteData('2026-11-15' as CalendarDate, undefined, undefined, guideFiles());
// The home page is the English record page alone (head.test.ts), so it is in no other language. The UK page has a page
// of its own in pt-PT, its words held in lib/geo/uk-block.test.ts, and none in German. A page in the public site's look
// has none in German either: a page asks for the planner's look or is in the new one (head.test.ts).
const PAGES = [...LEGAL_PAGES.map(({ slug }) => slug), '~offline', '404'] as const;
const oldLook = (name: SitePage) => renderSitePage(name, ASSETS, data).includes('data-look="planner"');
const COVERED = { 'pt-PT': PAGES, de: PAGES.filter(oldLook) } as const;
const NO_GERMAN = PAGES.filter((name) => !oldLook(name));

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
  });
});

describe('the Risk page’s words in each language', () => {
  it('open with the loss in pt-PT, name the product in the masculine and speak to nobody', () => {
    const { lead, software, tax, custody } = portuguese.legal.risk;
    expect(lead).toBe('A maioria dos criptoativos é muito volátil; pode perder-se todo o dinheiro investido.');
    expect(software.p1).toMatch(/^O \{product\} é um software para o registo da cripto que se comprou /);
    // Under «O que o Proof of Calm não faz», a sentence says what it does not do.
    expect(software.p1).toContain(
      '. Não dá ordens de compra ou venda e não dá aconselhamento financeiro, de investimento nem fiscal. O que se compra é escolha de cada pessoa.',
    );
    expect(custody.p1).toMatch(/^O \{product\} nunca detém dinheiro nem moedas de ninguém\. /);
    expect(tax.p2).toBe('Este site mostra a regra de Portugal, com a fonte e o dia em que foi verificada.');
    const words = leaves(portuguese.legal.risk).map(([, message]) => message);
    for (const message of words) {
      expect(message).not.toMatch(/(?<!\p{L})(?:[aà]|d?as?|n?a) \{(?:product|unbrokenProduct)\}/iu);
      expect(message).not.toMatch(/(?<!\p{L})(?:você|lhe|tu|te|ti|teus?|tuas?|seu dinheiro|suas moedas)(?!\p{L})/iu);
    }
    const html = unescaped(renderSitePage('risk', ASSETS, data, 'pt-PT'));
    expect(html).toMatch(/O que o <span class="inline-block[^"]*">Proof of Calm<\/span> não faz/);
    // The verb and its pronoun stand on one line, so a tag holds them.
    expect(html).toContain(lead.replace('perder-se', '<span class="whitespace-nowrap">perder-se</span>'));
  });

  it('name the product in the masculine on every legal page', () => {
    for (const [key, message] of leaves(portuguese.legal)) {
      expect(message, key).not.toMatch(/(?<!\p{L})(?:[aà]|d?as?|n?a) \{(?:product|unbrokenProduct)\}/iu);
    }
  });

  // The drawing marks two paragraphs as open: they wait for the app at /app.
  it.each(['en', 'pt-PT'] as const)('leave out in %s what waits for the app', (language) => {
    const html = unescaped(renderSitePage('risk', ASSETS, data, language)).replace(/\s/g, ' ');
    for (const open of [
      'The app can also hold a plan',
      'A aplicação também pode guardar um plano',
      'shows the rule of each country it covers',
      'mostra a regra de cada país que abrange',
    ]) {
      expect(html).not.toContain(open);
    }
  });

  // ADR-0061 item 4: a German text the English change outdates is deleted. The page itself has no German any more.
  it('keep no German where the English changed', () => {
    for (const id of ['lead', 'falls', 'software', 'custody', 'tax', 'scams']) {
      expect(german.legal.risk).not.toHaveProperty(id);
    }
  });

  it('are all in the page’s language, the table of falls too', () => {
    const html = renderSitePage('risk', ASSETS, data, 'pt-PT');
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    expect(main).not.toMatch(/\slang="/);
    expect(main).toContain(`>${portuguese.legal.risk.falls.caption}</caption>`);
    expect(main).not.toContain(english.legal.risk.falls.caption);
  });
});

// Production offers the earlier version in English alone, so the legal pages name its controls as they stand there, in
// both languages; in Portuguese with their meaning beside them.
describe('the controls of the earlier version, on the legal pages', () => {
  const named = ({ title, data, delete: remove }: typeof englishSettings | typeof portugueseSettings) => [
    title,
    data.import.addMissing,
    data.import.replace,
    remove.open,
  ];
  const words = (value: unknown): string =>
    typeof value === 'string'
      ? `${value.replace(/<[^>]+>/g, '')}\n`
      : Object.values(value as object)
          .map(words)
          .join('');

  it('are named in English while English is the one language offered', () => {
    expect(VISIBLE_LANGUAGES).toEqual(['en']);
    for (const control of named(englishSettings)) {
      expect(words(english.legal), control).toContain(control);
      expect(words(portuguese.legal), control).toContain(`«${control}»`);
    }
  });

  it('have no Portuguese name on a Portuguese page, which says that the version is in English', () => {
    for (const control of named(portugueseSettings)) expect(words(portuguese.legal)).not.toContain(control);
    expect(portuguese.legal.versions.earlier).toMatch(/uma versão anterior em \/today, em inglês\.$/);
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
    // No page has the foot in German any more: its words are held against Settings' alone.
    if (language === 'pt-PT')
      expect(unescaped(renderSitePage('pt/door/bitcoin-address', ASSETS, data))).toContain(mica);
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
  // The name of the file at /.well-known/, the domain, which may break before its ending, and the name of the page
  // Cookies are the same in every language, each in a sentence of its own there.
  const translatedOnly = fragments((key) => !englishOnly(key) && !same.has(key)).filter(
    (part) => !['security.txt', 'proofofcalm', '.com.', 'Cookies'].includes(part),
  );
  // The shared owner values are no language's words: a pt-PT page shows them unmarked (legal-pt.test.ts).
  const legalOnly = fragments((key) => englishOnly(key) && !SHARED_OWNER.includes(key));

  it.each(COVERED[language])(`%s is in ${language}, its English parts marked`, (name) => {
    const html = unescaped(renderSitePage(name, ASSETS, data, language));
    expect(html).toContain(`<html lang="${language}"`);
    // The owner's placeholders are notes to the owner, gone once the file is filled: their words are no page's copy.
    const translatedText = outsideEnglish(html.slice(html.indexOf('<html'))).replace(/\[Owner: [^\]]*\]/g, '');
    expect(translatedOnly.filter((part) => holds(translatedText, part))).toEqual([]);
    const body = outsideEnglish(html.slice(html.indexOf('<body>')));
    expect(legalOnly.filter((part) => body.includes(part))).toEqual([]);
  });

  it('writes the days the register and the warnings were read in the language', () => {
    // German has the words and no Risk page to read them on.
    const html = language === 'de' ? null : asRead(unescaped(renderSitePage('risk', ASSETS, data, language)));
    const date = createDateFormatter(localesFor(language, null).ui);
    const checked = siteTranslator('legal', language);
    for (const [index, link] of RISK_LINKS.entries()) {
      const key = index === 0 ? 'risk.checked' : 'risk.checkedAll';
      const line = checked(key, { date: date(link.accessed) });
      expect(line, link.id).not.toBe(siteTranslator('legal')(key, { date: date(link.accessed) }));
      if (html !== null) expect(html, link.id).toContain(asRead(line));
    }
  });

  it('exists for no public page and not for the English UK page', () => {
    for (const name of sitePages(data).filter((page) => page.startsWith('en/') || page === 'not-available')) {
      expect(() => renderSitePage(name, ASSETS, data, language), name).toThrow(`${name} has no ${language} page`);
    }
  });
});

it('has pages with no German: the wrong address and every legal page', () => {
  expect(NO_GERMAN).toEqual([...LEGAL_PAGES.map(({ slug }) => slug), '404']);
});

it.each(NO_GERMAN)('has no %s page in German', (name) => {
  expect(() => renderSitePage(name, ASSETS, data, 'de')).toThrow(`${name} has no de page`);
});

it('writes the Portuguese checked lines, one for the register and one for all the warnings', () => {
  const html = asRead(renderSitePage('risk', ASSETS, data, 'pt-PT'));
  const date = createDateFormatter(localesFor('pt-PT', null).ui);
  const [register, ...warnings] = RISK_LINKS;
  expect(html).toContain(asRead(`Ligação verificada a ${date(register?.accessed as CalendarDate)}.`));
  expect(warnings).toHaveLength(3);
  for (const link of warnings)
    expect(html, link.id).toContain(asRead(`Ligações verificadas a ${date(link.accessed)}.`));
});

describe('a site page in English', () => {
  // Byte for byte as on main: the branch's gate compares the built pages with main's (`diff -r`). The pages under
  // /pt/ take pt-PT from their prefix (record-pt.test.ts). The guide quotes the law in Portuguese (guide.test.ts), and
  // its quotation is taken out before the check. The one other pt-PT mark an English page carries is a link
  // to its Portuguese twin, or in the new header and foot (frame.test.ts) to the Portuguese front page: the record
  // page's (record-pt.test.ts) and the UK page's (lib/geo/uk-block.test.ts), marked in
  // the language it names and taken out before the check.
  const TWIN = /<a [^>]*>Português<\/a>|<blockquote lang="pt-PT".*?<\/blockquote>/g;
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
