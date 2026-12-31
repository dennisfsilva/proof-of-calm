import { readFileSync } from 'node:fs';
import { sha256 } from '@proofofcalm/config/vite';
import { describe, expect, it } from 'vitest';
import colours from '../site/colours.json';
import { LEGAL_PAGES, legalPath } from '../site/pages';
import { SYSTEM_SANS, SYSTEM_SERIF } from './rules';
import { escapeHtml, isBlockedCountry, isExemptPath, NOT_AVAILABLE_STYLE, notAvailableHtml } from './uk-block';

const PAGES = [
  {
    language: 'en',
    title: 'Not available in the United Kingdom',
    lead: 'The United Kingdom has its own rules on how crypto may be promoted, and Proof of Calm is not set up to meet them, so it is not offered there.',
    legal: 'Legal pages',
    ways: [
      ['Terms', 'What Proof of Calm is, and who provides it'],
      ['Privacy', 'What leaves your device, and who receives it'],
      ['Risk', 'What can go wrong with crypto'],
      ['Cookies', 'What your browser keeps'],
      ['Contact', 'How to write, and to whom'],
    ],
    foot: 'Not an exchange, a wallet or an adviser. Crypto can lose almost all its value.',
  },
  {
    language: 'pt-PT',
    title: 'Indisponível no\u00a0Reino Unido',
    lead: 'O Reino Unido tem regras próprias sobre a promoção de criptoativos, e o Proof of Calm não está preparado para as cumprir, por isso não está disponível lá.',
    legal: 'Páginas legais',
    ways: [
      ['Termos', 'O que é o Proof of Calm, e quem o fornece'],
      ['Privacidade', 'O que sai do dispositivo, e quem o recebe'],
      ['Risco', 'O que pode correr mal com a cripto'],
      ['Cookies', 'O que o navegador guarda'],
      ['Contacto', 'Como escrever, e a quem'],
    ],
    foot: 'Não é uma corretora, uma carteira nem um consultor. A cripto pode perder quase todo o valor.',
  },
] as const;

/** Each nav of the page: its name and its links, a link's own name apart from the line that says what is there. */
const navs = (html: string) =>
  [...html.matchAll(/<nav aria-label="([^"]*)">([\s\S]*?)<\/nav>/g)].map(([, name, inner = '']) => ({
    name,
    links: [...inner.matchAll(/<a href="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g)].map(([, href, attributes, text = '']) => {
      const [title = '', what] = text.split(/<\/b>\s*<span>/).map((part) => part.replace(/<[^>]+>/g, ''));
      return { href, attributes, name: title, what };
    }),
  }));

describe('the UK block (ADR-0029)', () => {
  it('blocks GB, whatever its case or padding, and nothing else', () => {
    expect([isBlockedCountry('GB'), isBlockedCountry('gb'), isBlockedCountry(' GB ')]).toEqual([true, true, true]);
    expect([isBlockedCountry('PT'), isBlockedCountry('IE'), isBlockedCountry(''), isBlockedCountry(null)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it('leaves the legal pages and security.txt reachable, with or without a trailing slash', () => {
    for (const path of [
      '/terms',
      '/privacy',
      '/risk',
      '/cookies',
      '/contact',
      '/contact/',
      '/pt/risco',
      '/.well-known/security.txt',
    ]) {
      expect(isExemptPath(path), path).toBe(true);
    }
    for (const path of ['/', '/today', '/learn', '/terms/extra', '/Terms'])
      expect(isExemptPath(path), path).toBe(false);
  });

  it.each(PAGES)('says in $language that it is not offered there and why, and asks not to be indexed', (page) => {
    const html = notAvailableHtml(page.language);
    expect(html).toContain(`<html lang="${page.language}">`);
    expect(html).toContain(`<title>${page.title}</title>`);
    expect(html).toContain(`<h1>${page.title}</h1>`);
    expect(html).toContain(`<p>${page.lead}</p>`);
    expect(html).toContain(`<footer><p>${page.foot}</p></footer>`);
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
  });

  it.each(PAGES)('links the five legal pages in $language, each with one line on what is there', (page) => {
    const nav = navs(notAvailableHtml(page.language)).find(({ name }) => name === page.legal);
    expect(nav?.links.map(({ name, what }) => [name, what])).toEqual(page.ways);
    expect(nav?.links.map(({ href }) => href)).toEqual(LEGAL_PAGES.map(({ slug }) => legalPath(slug, page.language)));
    // Each of the five stands in both languages, so no link leads to a page in another one.
    for (const { attributes, href } of nav?.links ?? []) {
      expect(attributes, href).toBe('');
      expect(href?.startsWith('/pt/'), href).toBe(page.language === 'pt-PT');
    }
  });

  it('leads to the same page in the other language, named in that language', () => {
    expect(navs(notAvailableHtml('en'))[0]).toMatchObject({
      name: 'Language',
      links: [{ href: '/pt', attributes: ' lang="pt-PT" hreflang="pt-PT"', name: 'Português' }],
    });
    expect(navs(notAvailableHtml('pt-PT'))[0]).toMatchObject({
      name: 'Idioma',
      links: [{ href: '/', attributes: ' lang="en" hreflang="en"', name: 'English' }],
    });
  });

  it.each(PAGES)('shows the mark and the name in $language, and neither is a link', ({ language }) => {
    const html = notAvailableHtml(language);
    expect(html).toContain('<header><p><img src="/favicon.svg" alt="" width="30" height="30">Proof of Calm</p>');
    // The language and the five legal pages, and nothing that leads to a tool, a price or the app (ADR-0029).
    expect(html.match(/<a /g)).toHaveLength(6);
  });

  it.each(PAGES)('has no script, no stylesheet, no form and no style attribute in $language', ({ language }) => {
    const html = notAvailableHtml(language);
    expect(html).not.toMatch(/<script|<link|<form|<input|<button|@import|@font-face|url\(/i);
    expect(html).not.toMatch(/\sstyle=/i);
  });

  it.each(PAGES)('has one style element in $language, the one the policy hashes', ({ language }) => {
    const html = notAvailableHtml(language);
    expect(html.match(/<style[^>]*>/g)).toEqual(['<style>']);
    expect(html).toContain(`<style>${NOT_AVAILABLE_STYLE}</style>`);
  });

  // The night's colours are for screens only: paper is white whatever the screen wears.
  it('takes its colours from the approved tokens, by day, on paper and by night, and has no other', () => {
    const [day = '', night = '', ...more] = NOT_AVAILABLE_STYLE.split('@media screen and (prefers-color-scheme:dark)');
    expect(more).toEqual([]);
    expect(day).not.toContain('prefers-color-scheme');
    expect(day.match(/color-scheme:[^;}]+/g)).toEqual(['color-scheme:light']);
    expect(night.match(/color-scheme:[^;}]+/g)).toEqual(['color-scheme:dark']);
    const names = (style: string) =>
      Object.fromEntries([...style.matchAll(/--(\w+):(#[0-9a-f]+)/g)].map(([, name, hex]) => [name, hex]));
    expect(names(day)).toEqual(colours.light);
    expect(names(night)).toEqual(colours.dark);
    expect(NOT_AVAILABLE_STYLE.match(/#[0-9a-f]{3,8}\b/g)).toHaveLength(
      [colours.light, colours.dark].flatMap(Object.values).length,
    );
  });

  it('sizes its letters in rem, so the reader’s own text size counts', () => {
    const sizes = [...NOT_AVAILABLE_STYLE.matchAll(/font-size:([^;}]+)/g)].map(([, size]) => size);
    expect(sizes.length).toBeGreaterThan(0);
    for (const size of sizes) expect(size).toMatch(/rem/);
    expect(NOT_AVAILABLE_STYLE).not.toMatch(/font-size:[^;}]*px|font:/);
  });

  // The page loads no font file (docs/DESIGN.md §5).
  it.each([
    ['serif', SYSTEM_SERIF, ['"Besley"']],
    ['text', SYSTEM_SANS, ['"Calm Text"', '"Calm Text Fallback"']],
  ])('sets its %s in the system part of the token’s stack', (token, stack, web) => {
    const tokens = readFileSync(new URL('../../../../packages/ui/src/styles/tokens.css', import.meta.url), 'utf8');
    const families = (new RegExp(`--typeface-${token}:\\s*([^;]+);`).exec(tokens)?.[1] ?? '')
      .split(',')
      .map((family) => family.trim());
    expect(families.slice(0, web.length)).toEqual(web);
    expect(stack).toBe(families.slice(web.length).join(','));
    expect(NOT_AVAILABLE_STYLE).toContain(`font-family:${stack}`);
  });

  it('has its style hash in the committed vercel.json, on the documents, on the two UK routes and on the one for a wrong address under /pt', () => {
    const json = readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8');
    const source = `style-src 'self' '${sha256(NOT_AVAILABLE_STYLE)}'`;
    expect(json.split(source).length - 1).toBe(4);
  });

  it('escapes text before it goes into the page', () => {
    expect(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;',
    );
  });
});
