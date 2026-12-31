import { RECORD_MESSAGES } from '@proofofcalm/app/features/record/site';
import { THEME_BEFORE_PAINT } from '@proofofcalm/app/lib/theme';
import { BOOT_SCRIPT } from '@proofofcalm/config/vite';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { DOOR_SLUGS, OFFERS } from '../../lib/counts/fields';
import { notAvailableHtml } from '../../lib/geo/uk-block';
import { PAGES, type PageName, pageLink } from '../../lib/site/pages';
import { wholeSiteData } from '../../scripts/whole-site-data';
import { siteDocument } from './document';
import { headAssets, pageHead, pageTitle } from './head';
import { isPublic, manifestJson, renderSitePage, SITE_PAGES, sitePages } from './render';

const PRELOAD =
  '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/calm-sans-latin-eWyuMJI9.woff2">';
const STYLESHEET = '<link rel="stylesheet" crossorigin href="/assets/planner-CxquZUos.css">';
/** The page for a visitor from the United Kingdom, in its two languages. */
const UK_PAGES = ['not-available', 'pt/not-available'] as const;
const isUkPage = (name: string) => (UK_PAGES as readonly string[]).includes(name);
const THEME_SCRIPT = `<script>${THEME_BEFORE_PAINT}</script>`;
// The day the pages are rendered at, before every module's review date, as the e2e builds pin it.
const data = await wholeSiteData('2026-10-20' as CalendarDate);
const SITE_PRELOAD =
  '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/calm-text-latin-Bq1.woff2">';
const SITE_STYLESHEET = '<link rel="stylesheet" crossorigin href="/assets/next-D4f.css">';
const BUILT = `<!doctype html>\n<html lang="en">\n<head>\n${PRELOAD}\n<meta charset="utf-8">\n<script data-entry="/assets/planner-1.js">boot</script>\n${STYLESHEET}\n</head>\n<body></body>\n</html>\n`;

describe('headAssets', () => {
  it('copies the font preload and the stylesheet of a built document, nothing else', () => {
    expect(headAssets(BUILT, 'planner.html')).toEqual([PRELOAD, STYLESHEET]);
  });

  it('fails the build when either is missing, naming the document', () => {
    expect(() => headAssets(BUILT.replace(PRELOAD, ''), 'planner.html')).toThrow(/planner\.html has no font preload/);
    expect(() => headAssets(BUILT.replace(STYLESHEET, ''), 'app.html')).toThrow(/app\.html has no stylesheet/);
  });
});

describe('pageHead', () => {
  const head = pageHead({ title: 'Terms of use', assets: [PRELOAD, STYLESHEET], indexable: false });

  it('carries the metadata of planner.html, the title and the copied assets, and no script', () => {
    expect(head).toContain('<meta charset="utf-8">');
    expect(head).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(head).toContain('<title>Terms of use · Proof of Calm</title>');
    expect(head).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    expect(head).toContain('<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f7f4ef">');
    expect(head).toContain('<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#151412">');
    expect(head).toContain(PRELOAD);
    expect(head).toContain(STYLESHEET);
    expect(head).not.toContain('<script');
  });

  it('carries the theme script byte for byte, before the stylesheet, only when asked (the offline page)', () => {
    expect(head).not.toContain('<script');
    const offline = pageHead({ title: 'Offline', assets: [PRELOAD, STYLESHEET], themeScript: true, indexable: false });
    expect(offline.match(/<script/g)).toHaveLength(1);
    expect(offline).toContain(THEME_SCRIPT);
    expect(offline.indexOf(THEME_SCRIPT)).toBeLessThan(offline.indexOf(STYLESHEET));
  });

  it('carries the Open Graph tags and a large card, the image at an absolute URL (docs/DESIGN.md §9)', () => {
    expect(head).toContain('<meta property="og:title" content="Terms of use · Proof of Calm">');
    expect(head).toContain(
      '<meta property="og:description" content="A planner and log for buying crypto on a fixed monthly schedule.">',
    );
    expect(head).toContain('<meta property="og:type" content="website">');
    expect(head).toContain('<meta property="og:image" content="https://proofofcalm.com/og.png">');
    expect(head).toContain('<meta property="og:image:width" content="1200">');
    expect(head).toContain('<meta property="og:image:height" content="630">');
    expect(head).toContain('<meta name="twitter:card" content="summary_large_image">');
    const image = /property="og:image" content="([^"]+)"/.exec(head)?.[1] ?? '';
    expect(new URL(image).href).toBe(image);
    expect(pageHead({ title: 'A & B', assets: [], indexable: false })).toContain(
      '<meta property="og:title" content="A &amp; B · Proof of Calm">',
    );
  });

  it('keeps a page out of search unless it is indexable, and names its canonical URL when given one', () => {
    const open = pageHead({ title: 'Noise', assets: [], indexable: true, canonical: '/en/learn/noise' });
    expect(open).not.toContain('name="robots"');
    expect(open).toContain('<link rel="canonical" href="https://proofofcalm.com/en/learn/noise">');
    expect(head).not.toContain('rel="canonical"');
  });

  it('describes a page with its own description when it has one, else the manifest’s', () => {
    const own = pageHead({ title: 'Noise', assets: [], indexable: false, description: 'A & B.' });
    expect(own).toContain('<meta property="og:description" content="A &amp; B.">');
    expect(own).toContain('<meta name="description" content="A &amp; B.">');
    expect(head).not.toContain('name="description"');
  });

  it('titles a page without a title of its own with the name alone and escapes a title', () => {
    expect(pageTitle(null)).toBe('Proof of Calm');
    expect(pageHead({ title: 'A & B', assets: [], indexable: false })).toContain(
      '<title>A &amp; B · Proof of Calm</title>',
    );
  });

  it('lets a title that begins with the product’s name stand alone, and no other title that holds it', () => {
    expect(pageTitle('Proof of Calm: your crypto, purchase by purchase')).toBe(
      'Proof of Calm: your crypto, purchase by purchase',
    );
    expect(pageTitle('About Proof of Calm')).toBe('About Proof of Calm · Proof of Calm');
  });

  // The daily rebuild's check (.github/workflows/daily-rebuild.yml) reads the day the build rendered at.
  it('names the build’s day in a build-date meta only when given one', () => {
    const dated = pageHead({ title: null, assets: [], indexable: false, buildDate: '2026-11-25' as CalendarDate });
    expect(dated).toContain('<meta name="build-date" content="2026-11-25">');
    expect(head).not.toContain('build-date');
  });
});

describe('renderSitePage (ADR-0045 §6)', () => {
  const assets = { planner: [PRELOAD, STYLESHEET], site: [SITE_PRELOAD, SITE_STYLESHEET] };

  it('writes thirty pages: the home page, the landing page, Pricing, What to keep, the guide, Help, About and the five legal pages, each again in pt-PT with the two answers, offline, then 404 and not-available in both languages', () => {
    expect(SITE_PAGES).toEqual([
      'index',
      'en',
      'en/pricing',
      'en/what-to-keep',
      'en/crypto-tax-portugal',
      'en/help',
      'en/about',
      'terms',
      'privacy',
      'risk',
      'cookies',
      'contact',
      'pt',
      'pt/preco',
      'pt/o-que-guardar-para-o-irs',
      'pt/irs-cripto',
      'pt/acoes-e-etfs/sim',
      'pt/acoes-e-etfs/nao',
      'pt/ajuda',
      'pt/sobre',
      'pt/termos',
      'pt/privacidade',
      'pt/risco',
      'pt/cookies',
      'pt/contacto',
      '~offline',
      '404',
      'pt/404',
      'not-available',
      'pt/not-available',
    ]);
  });

  it('adds the Learn pages, the country pages, the holding-date page, the record page and the keep page under /en/, then the record and keep pages under /pt/, then the doors and offers in both, written as nested files', () => {
    expect(sitePages(data).slice(SITE_PAGES.length)).toEqual([
      'en/learn',
      ...data.learn.modules.map((module) => `en/learn/${module.slug}`),
      'en/countries',
      ...data.countries.entries.map((entry) => `en/countries/${entry.code.toLowerCase()}`),
      'en/holding-date',
      'en/record',
      'en/keep',
      'pt/record',
      'pt/keep',
      ...['en', 'pt'].flatMap((prefix) => [
        ...DOOR_SLUGS.map((slug) => `${prefix}/door/${slug}`),
        ...OFFERS.map((offer) => `${prefix}/price/${offer}`),
      ]),
    ]);
    // Every profile but the generic one (docs/JURISDICTIONS.md §2).
    expect(data.countries.entries.map((entry) => entry.code).sort()).toEqual([
      'DE',
      'ES',
      'FR',
      'GB',
      'IE',
      'IT',
      'NL',
      'PT',
      'US',
    ]);
    expect(data.learn.modules.map((module) => module.slug)).toEqual(
      expect.arrayContaining([
        'start-here',
        'risk-honestly',
        'cycles',
        'noise',
        'when-the-market-drops',
        'taxes-where-you-live',
        'simulator',
      ]),
    );
    expect(data.learn.modules).toHaveLength(7);
  });

  for (const name of sitePages(data)) {
    const scripts = name === '~offline' ? 'the theme script alone' : 'no script element';
    it(`${name} is a whole document with ${scripts}`, () => {
      const html = renderSitePage(name, assets, data);
      // A page under /pt/ takes pt-PT from its prefix (record-pt.test.ts).
      const lang = /^pt(?:\/|$)/.test(name) ? 'pt-PT' : 'en';
      expect(html.startsWith(`<!doctype html>\n<html lang="${lang}"`)).toBe(true);
      // The offline page replaces the app for a session that may have chosen a theme (ADR-0045, the
      // deviation of 2026-10-19); every other site page follows the system theme and carries no script.
      expect(html.match(/<script/gi) ?? []).toHaveLength(name === '~offline' ? 1 : 0);
      if (name === '~offline') expect(html).toContain(THEME_SCRIPT);
      expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(html).toContain('<h1');
      // The UK page shares no head with the site, so no preview card of it is offered (ADR-0029).
      expect(html.includes('og:image'), name).toBe(!isUkPage(name));
    });
  }

  it('gives the site pages the footer with the disclaimer, the risk link and the legal links', () => {
    for (const name of ['en/learn', 'en/learn/noise', 'en/countries'] as const) {
      const html = renderSitePage(name, assets, data);
      expect(html, name).toContain('Data and tools, not advice. Crypto-assets can lose all their value.');
      expect(html, name).toContain('<a href="/risk">Read the risk disclosure</a>');
      expect(html, name).toContain('<nav aria-label="Legal information">');
      expect(html, name).toContain(STYLESHEET);
    }
  });

  // As in the app's legal rows (#747): each item is one inline-block box, its link and the dot a no-break space glues
  // after it, and a plain space joins the items, so no line break can separate a dot from its item.
  it('glues each dot of the footer’s legal row to the item before it', () => {
    for (const name of ['en/learn', 'en/record'] as const) {
      const html = renderSitePage(name, assets, data);
      const row = html.slice(html.indexOf('<nav aria-label="Legal information">'), html.indexOf('</nav>'));
      const items = row.match(/<span class="inline-block"><a [^>]*>[^<]+<\/a>(\u00a0·)?<\/span>/g) ?? [];
      expect(items, name).toHaveLength(6);
      expect(
        items.filter((item) => item.includes('\u00a0·</span>')),
        name,
      ).toHaveLength(5);
      expect(items.at(-1), name).not.toContain('·');
      expect(row, name).toContain(`</span> <span class="inline-block">`);
      expect(row, name).not.toMatch(/ ·|· /);
    }
  });

  // The home page is the English record page in place (docs/ROADMAP.md M3 Done when 12; ADR-0045 Deviations of
  // 2026-12-11): the document of /en/record, its island included, but for the canonical link, which names /en/record.
  it('renders / as the English record page with its boot script and no canonical link', () => {
    const entry = '/assets/islands/record-ABCDEFGH.js';
    const built = {
      ...data,
      islands: {
        boot: BOOT_SCRIPT,
        entries: { 'holding-date': '/assets/islands/holding-date-ABCDEFGH.js', record: entry },
      },
    };
    const home = renderSitePage('index', assets, built);
    const record = renderSitePage('en/record', assets, built);
    const canonical = '<link rel="canonical" href="https://proofofcalm.com/en/record">\n';
    expect(record).toContain(canonical);
    expect(home).toBe(record.replace(canonical, ''));
    expect(home).toContain(
      '<h1 class="text-28">A record of what you put into crypto and how long you have held it</h1>',
    );
    expect(home).toContain(`<script data-entry="${entry}">${BOOT_SCRIPT}</script>\n</body>`);
    expect(home).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(home).not.toContain('rel="canonical"');
    // The domain's link preview is the record page's own sentence (ADR-0045 Deviations of 2026-12-11).
    const { description } = RECORD_MESSAGES.en.page;
    expect(home).toContain(`<meta name="description" content="${description}">`);
    expect(home).toContain(`<meta property="og:description" content="${description}">`);
  });

  it('has no home page in another language', () => {
    for (const language of ['pt-PT', 'de'] as const) {
      expect(() => renderSitePage('index', assets, data, language)).toThrow(`index has no ${language} page`);
    }
  });

  it('renders Contact at both addresses, each with its own description, and the section security.txt names', () => {
    const said = [
      ['contact', 'Contact', 'A person reads what you write and answers it, in Portuguese or in English.'],
      ['pt/contacto', 'Contacto', 'Uma pessoa lê o que escreves e responde, em português ou em inglês.'],
    ] as const;
    for (const [name, title, description] of said) {
      const contact = renderSitePage(name, assets, data);
      expect(contact).toContain('<section aria-labelledby="security"><h2 id="security"');
      expect(contact).toContain('<a href="/.well-known/security.txt">security.txt</a>');
      expect(contact).toContain(`<title>${title} · Proof of Calm</title>`);
      expect(contact).toContain(`<meta name="description" content="${description}">`);
      expect(contact).toContain(`<link rel="canonical" href="https://proofofcalm.com/${name}">`);
      expect(contact).toContain('<link rel="alternate" hreflang="en" href="https://proofofcalm.com/contact">');
      expect(contact).toContain('<link rel="alternate" hreflang="pt" href="https://proofofcalm.com/pt/contacto">');
      expect(contact).toContain(SITE_STYLESHEET);
      expect(contact).not.toContain(STYLESHEET);
    }
  });

  it('puts the landing page out of search, and names each language’s on both', () => {
    for (const name of ['en', 'pt'] as const) {
      const landing = renderSitePage(name, assets, data);
      expect(landing, name).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(landing, name).toContain(`<link rel="canonical" href="https://proofofcalm.com/${name}">`);
      expect(landing, name).toContain('<link rel="alternate" hreflang="en" href="https://proofofcalm.com/en">');
      expect(landing, name).toContain('<link rel="alternate" hreflang="pt" href="https://proofofcalm.com/pt">');
    }
  });

  it('renders the offline page as the Next host did', () => {
    const offline = renderSitePage('~offline', assets, data);
    expect(offline).toContain('<h1 class="text-28">Offline</h1>');
    expect(offline).not.toContain('<footer');
  });

  it('renders the Learn pages under /en/ with their canonical URL and no live figure (ADR-0045 Deviations of 2026-11-15)', () => {
    const index = renderSitePage('en/learn', assets, data);
    expect(index).toContain('<title>Learn · Proof of Calm</title>');
    expect(index).toContain('<link rel="canonical" href="https://proofofcalm.com/en/learn">');
    expect(index).toContain('href="/en/learn/risk-honestly"');
    expect(index).toContain('href="/en/learn/taxes-where-you-live"');
    expect(index).toContain('href="/en/countries"');
    const risk = renderSitePage('en/learn/risk-honestly', assets, data);
    expect(risk).toContain('<title>Risk honestly · Proof of Calm</title>');
    expect(risk).toContain('<link rel="canonical" href="https://proofofcalm.com/en/learn/risk-honestly">');
    expect(risk).toContain('<main id="main">');
    expect(risk).toContain('href="/en/learn"');
    expect(risk).toContain('intraday highs and lows in US dollars');
    const drops = renderSitePage('en/learn/when-the-market-drops', assets, data);
    expect(drops).toContain('When the market drops');
    expect(drops).not.toContain('href="/learn');
  });

  it('ends Taxes with every country row and renders each country and the holding rules as pages', () => {
    const taxes = renderSitePage('en/learn/taxes-where-you-live', assets, data);
    // A visitor has no plan, so one line before the body says which sections describe the app with one.
    const lead = taxes.indexOf(
      'The sections before “How fast rules change” describe what the app shows once a plan is set up. The list at the end links to each country&#x27;s page.',
    );
    expect(lead).toBeGreaterThan(taxes.indexOf('a local accountant knows your situation'));
    expect(lead).toBeLessThan(taxes.indexOf('What Proof of Calm shows'));
    expect(renderSitePage('en/learn/risk-honestly', assets, data)).not.toContain('once a plan is set up');
    const rows = taxes.slice(taxes.lastIndexOf('<h2 class="text-20">Countries</h2>'));
    for (const entry of data.countries.entries) {
      expect(rows).toContain(`href="/en/countries/${entry.code.toLowerCase()}"`);
    }
    const pt = renderSitePage('en/countries/pt', assets, data);
    // The head names the question a search asks (docs/GROWTH.md §4.1); the h1 stays the card's name.
    expect(pt).toContain('<title>Crypto tax in Portugal · Proof of Calm</title>');
    expect(pt).toMatch(/<h1[^>]*>Portugal<\/h1>/);
    expect(pt).toContain('<link rel="canonical" href="https://proofofcalm.com/en/countries/pt">');
    expect(pt).toContain('href="/en/countries"');
    // A dated rule links the holding-date tool with the country chosen; a rule with no period does not.
    expect(pt).toContain('href="/en/holding-date#country=pt"');
    expect(renderSitePage('en/countries/fr', assets, data)).not.toContain('href="/en/holding-date');
    // The three names that take the article in English.
    for (const [code, name] of [
      ['gb', 'the United Kingdom'],
      ['us', 'the United States'],
      ['nl', 'the Netherlands'],
      ['de', 'Germany'],
    ]) {
      expect(renderSitePage(`en/countries/${code}`, assets, data)).toContain(
        `<title>Crypto tax in ${name} · Proof of Calm</title>`,
      );
    }
    const list = renderSitePage('en/countries', assets, data);
    expect(list).toContain('<title>Crypto tax rules by country · Proof of Calm</title>');
    expect(list).toContain(
      '<h1 class="text-28">Countries</h1><p class="text-16">Tax and holding rules by country, with their sources and the date each was last reviewed.</p>',
    );
    const holding = renderSitePage('en/holding-date', assets, data);
    expect(holding).toContain('<title>Holding rules by country · Proof of Calm</title>');
    // A visitor has seen no card, so the intro names none (docs/CONTENT-STYLE.md §1).
    expect(holding).toContain(
      '<p class="text-16">Each country&#x27;s holding rule with every condition, its sources, and the date it was last reviewed.</p>',
    );
    expect(pt).toContain('>Sources for Portugal</h2>');
    expect(holding).toContain('href="/en/countries/pt"');
    expect(() => renderSitePage('en/countries/xx', assets, data)).toThrow('no listed country XX');
  });

  // The holding-date tool's island (ADR-0045 Deviations of 2026-11-15): with the build's islands, its page alone
  // carries the boot script, at the end of the body, its entry the island; without them it is the static half.
  it('puts the holding-date tool and its boot script on that page only, once the build gives the island', () => {
    const entry = '/assets/islands/holding-date-ABCDEFGH.js';
    const built = {
      ...data,
      islands: { boot: BOOT_SCRIPT, entries: { 'holding-date': entry, record: '/assets/islands/record-ABCDEFGH.js' } },
    };
    const holding = renderSitePage('en/holding-date', assets, built);
    expect(holding.match(/<script/g)).toHaveLength(1);
    expect(holding).toContain(`<script data-entry="${entry}">${BOOT_SCRIPT}</script>\n</body>`);
    expect(holding).toMatch(/<form [^>]*method="dialog"/);
    expect(holding.indexOf('<form')).toBeLessThan(holding.indexOf('href="/en/countries/de"'));
    for (const name of sitePages(built).filter(
      (page) => !['en/holding-date', 'index', 'en/record', 'pt/record', '~offline'].includes(page),
    )) {
      expect(renderSitePage(name, assets, built), name).not.toContain('<script');
    }
    const plain = renderSitePage('en/holding-date', assets, data);
    expect(plain).not.toContain('<form');
    expect(plain).not.toContain('<script');
  });

  it('dates every page rendered from the site data with its day, in the head (the daily rebuild’s check)', () => {
    for (const name of sitePages(data).filter((page) => !isUkPage(page) && page !== '~offline')) {
      const html = renderSitePage(name, assets, data);
      const head = html.slice(0, html.indexOf('</head>'));
      expect(head, name).toContain('<meta name="build-date" content="2026-10-20">');
      expect(html.match(/name="build-date"/g), name).toHaveLength(1);
    }
  });

  // The worker precaches the offline page by its content (scripts/bundle-worker.ts): a dated page would make every
  // daily rebuild a new worker, and every installed app would offer an update each day.
  it('leaves the precached offline page undated, the same on every day', () => {
    const on = (today: string) => renderSitePage('~offline', assets, { ...data, today: today as CalendarDate });
    expect(on('2026-11-25')).toBe(on('2026-11-26'));
    expect(on('2026-11-25')).not.toContain('build-date');
  });

  // ADR-0071 item 3 and ADR-0045, Deviations recorded on 2026-12-30: a page names its look, and the wrong address is the
  // first in the look of the public site.
  it('a page of the new look takes the new app’s stylesheet and font, no manifest and no look attribute', () => {
    const html = renderSitePage('404', assets, data);
    expect(html).toMatch(/^<!doctype html>\n<html lang="en">\n/);
    expect(html).toContain(`${SITE_PRELOAD}\n${SITE_STYLESHEET}`);
    for (const absent of [PRELOAD, STYLESHEET, 'rel="manifest"', 'data-look', '<script', ' style='])
      expect(html).not.toContain(absent);
    expect(html).toContain('<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">');
    expect(html).toContain('<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1c1422">');
    expect(html).toContain('<meta name="build-date" content="2026-10-20">');
  });

  it('an old page asks for the planner’s look and its assets', () => {
    const html = renderSitePage('en/learn', assets, data);
    expect(html).toMatch(/^<!doctype html>\n<html lang="en" data-look="planner">\n/);
    expect(html).toContain(`${PRELOAD}\n${STYLESHEET}`);
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    for (const absent of [SITE_PRELOAD, SITE_STYLESHEET]) expect(html).not.toContain(absent);
  });

  it('says at a wrong address that nothing is there and leads to the front page', () => {
    const html = renderSitePage('404', assets, data);
    const lead = 'The address may have a typo, or the page has moved.';
    expect(html).toContain('<title>Nothing here · Proof of Calm</title>');
    expect(html).toContain(`<meta name="description" content="${lead}">`);
    expect(html).toMatch(new RegExp(`<main id="main"[^>]*><h1[^>]*>Nothing here</h1><p[^>]*>${lead}</p>`));
    const ways = (page: string, name: string) =>
      [
        ...(new RegExp(`<nav aria-label="${name}">(.*?)</nav>`).exec(page)?.[1] ?? '').matchAll(/<a href="([^"]*)"/g),
      ].map(([, href]) => href);
    const guide = (language: 'en' | 'pt-PT') => pageLink('guide', language) ?? [];
    expect(ways(html, 'Where to go next')).toEqual(['/en/what-to-keep', guide('en'), '/'].flat());
    const portuguese = renderSitePage('pt/404', assets, data);
    expect(portuguese).toBe(renderSitePage('404', assets, data, 'pt-PT'));
    expect(portuguese).toContain('<html lang="pt-PT">');
    expect(portuguese).toContain('<title>Aqui não há nada · Proof of Calm</title>');
    expect(ways(portuguese, 'Por onde seguir')).toEqual(
      ['/pt/o-que-guardar-para-o-irs', guide('pt-PT'), '/pt/record'].flat(),
    );
    for (const page of [html, portuguese]) expect(page).not.toMatch(/rel="(canonical|alternate)"/);
  });

  // ADR-0071 item 3: M3's pages keep the planner's look, asked for in fixed text, so none waits for a script to get
  // it. The UK page loads no stylesheet, so it asks for none.
  it('every site page but the UK page and those in the public site’s look asks for the planner’s look', () => {
    const asks = sitePages(data).filter((name) =>
      /^<!doctype html>\n<html lang="[\w-]+" data-look="planner">\n/.test(renderSitePage(name, assets, data)),
    );
    // Which look a page has is read from the stylesheet it takes, never from the mark this case is about.
    const takes = (stylesheet: string) =>
      sitePages(data).filter((name) => renderSitePage(name, assets, data).includes(stylesheet));
    expect(asks).toEqual(takes(STYLESHEET));
    expect([...asks, ...takes(SITE_STYLESHEET)].sort()).toEqual(
      sitePages(data)
        .filter((name) => !isUkPage(name))
        .sort(),
    );
    expect(takes(SITE_STYLESHEET)).toEqual(
      expect.arrayContaining([
        '404',
        'pt/404',
        'en',
        'pt',
        'en/pricing',
        'pt/preco',
        'en/what-to-keep',
        'pt/o-que-guardar-para-o-irs',
        'pt/acoes-e-etfs/sim',
        'pt/acoes-e-etfs/nao',
        'en/help',
        'pt/ajuda',
        'en/about',
        'pt/sobre',
        'terms',
        'privacy',
        'risk',
        'contact',
        'pt/termos',
        'pt/privacidade',
        'pt/risco',
        'pt/contacto',
      ]),
    );
    expect(asks).toEqual(expect.arrayContaining(['index', 'en/record', 'pt/record', '~offline', 'en/learn']));
    for (const name of UK_PAGES) expect(renderSitePage(name, assets, data)).not.toContain('data-look');
  });

  it('takes no site page for a public page, the two under /pt/ included', () => {
    expect(SITE_PAGES.filter(isPublic)).toEqual([]);
    expect(isPublic('pt/record')).toBe(true);
    // So it has a public page's head and foot in neither language: no canonical link, and one sentence at its end.
    for (const name of UK_PAGES) {
      const html = renderSitePage(name, assets, data);
      expect(html, name).not.toContain('rel="canonical"');
      expect(html.slice(html.indexOf('<footer')), name).not.toContain('<a ');
    }
  });

  it('writes the not-available page as the UK block defines it, in both languages', () => {
    expect(renderSitePage('not-available', assets, data)).toBe(notAvailableHtml('en'));
    expect(renderSitePage('pt/not-available', assets, data)).toBe(notAvailableHtml('pt-PT'));
  });

  it('writes the manifest as JSON', () => {
    const parsed: unknown = JSON.parse(manifestJson());
    expect(parsed).toMatchObject({ start_url: '/today', display: 'standalone', name: 'Proof of Calm' });
  });
});

describe('siteDocument', () => {
  const setting = { assets: { planner: [], site: [] }, language: 'en', indexable: true } as const;
  const rendered = { title: 'Privacy', body: 'words', look: 'site' } as const;

  it('a page of the new look without a description of its own stops the build', () => {
    expect(() => siteDocument('pricing', rendered, setting)).toThrow('pricing has no description of its own');
    expect(siteDocument('pricing', { ...rendered, description: 'Free.' }, setting)).toContain('content="Free."');
    expect(siteDocument('terms', { ...rendered, look: 'planner' }, setting)).toContain('A planner and log');
  });

  it('names both languages and the default, both ways, by full address', () => {
    const links = (page: PageName, language: 'en' | 'pt-PT') =>
      siteDocument(page, { ...rendered, description: 'What leaves.', page }, { ...setting, language })
        .split('\n')
        .filter((line) => /rel="(canonical|alternate)"/.test(line));
    const both = [
      '<link rel="alternate" hreflang="en" href="https://proofofcalm.com/privacy">',
      '<link rel="alternate" hreflang="pt" href="https://proofofcalm.com/pt/privacidade">',
      '<link rel="alternate" hreflang="x-default" href="https://proofofcalm.com/privacy">',
    ];
    expect(links('privacy', 'en')).toEqual(['<link rel="canonical" href="https://proofofcalm.com/privacy">', ...both]);
    expect(links('privacy', 'pt-PT')).toEqual([
      '<link rel="canonical" href="https://proofofcalm.com/pt/privacidade">',
      ...both,
    ]);
    // A page built in one language alone names no other.
    const privacy = PAGES.find(({ name }) => name === 'privacy') as { built: readonly string[] };
    const { built } = privacy;
    try {
      privacy.built = ['en'];
      expect(links('privacy', 'en')).toEqual(['<link rel="canonical" href="https://proofofcalm.com/privacy">']);
    } finally {
      privacy.built = built;
    }
  });
});
