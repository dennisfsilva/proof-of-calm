import { RECORD_MESSAGES } from '@proofofcalm/app/features/record/site';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { DOOR_SLUGS, OFFERS, PRICE_PAGE } from '../../lib/counts/fields';
import { loadSiteData, renderSitePage, type SitePage, sitePages } from './render';

// The counted doors and the price page's offers (docs/ROADMAP.md M3 Done when 11; ADR-0063 decisions 1 and 2): one
// prerendered page per door and per offer, in English under /en/ and in pt-PT under /pt/, each saying it is not built
// yet and that visits to it are counted, with no script, no form and no field.

const ASSETS = { planner: [], site: [] };
const data = await loadSiteData('2026-10-20' as CalendarDate);
const LANGUAGES = [
  { prefix: 'en', language: 'en' },
  { prefix: 'pt', language: 'pt-PT' },
] as const;
// The prerendered markup read by its tags (apps/web carries no DOM types in its node tests): the elements the cases
// read, each with its attributes and its text, entities decoded.
type Element = { textContent: string; getAttribute: (name: string) => string | null };
const ELEMENTS = {
  main: /<main([^>]*)>([\s\S]*?)<\/main>/,
  h1: /<h1([^>]*)>([\s\S]*?)<\/h1>/,
  '[data-offer]': /<p( data-offer="[^"]*"[^>]*)>([\s\S]*?)<\/p>/,
} as const;
const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" };
const decode = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot|#x27);/g, (_, name: string) => ENTITIES[name] ?? '');
const element = (html: string, pattern: RegExp): Element | null => {
  const match = pattern.exec(html);
  if (match === null) return null;
  const attributes = match[1] ?? '';
  return {
    textContent: decode(match[2] ?? ''),
    getAttribute: (name) => new RegExp(` ${name}="([^"]*)"`).exec(attributes)?.[1] ?? null,
  };
};
const doc = (name: SitePage) => {
  const html = renderSitePage(name, ASSETS, data);
  return {
    querySelector: (selector: keyof typeof ELEMENTS) => element(html, ELEMENTS[selector]),
    body: element(html, /<body([^>]*)>([\s\S]*?)<\/body>/),
  };
};
const text = (node: Element | null) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('the door and offer pages', () => {
  it('are written in both languages, six doors and three offers each', () => {
    const pages = sitePages(data);
    for (const { prefix } of LANGUAGES) {
      for (const slug of DOOR_SLUGS) expect(pages).toContain(`${prefix}/door/${slug}`);
      for (const offer of OFFERS) expect(pages).toContain(`${prefix}/price/${offer}`);
    }
    expect(pages.filter((name) => /^(en|pt)\/(door|price)\//.test(name))).toHaveLength(18);
  });

  it('say the door pages’ counted line as the practice, since a count can fail or not happen (#840)', () => {
    expect(text(doc('en/door/bitpanda').querySelector('main'))).toContain(
      'Not built yet. Proof of Calm counts visits to this page: one number a day, with nothing about you.',
    );
    expect(text(doc('pt/door/bitpanda').querySelector('main'))).toContain(
      'Ainda por desenvolver. A Proof of Calm conta as visitas a esta página: um número por dia, sem nada sobre si.',
    );
  });

  it('say the offer pages’ title, nothing-to-buy and counted lines with the price page’s path of their language', () => {
    const en = text(doc('en/price/once').querySelector('main'));
    expect(text(doc('en/price/once').querySelector('h1'))).toBe('What the app would cost');
    expect(en).toContain('The paid app is not built yet, so there is nothing to buy.');
    expect(en).toContain(
      'Proof of Calm counts visits to the price page, /en/price: one number a day, with nothing about you.',
    );
    const pt = text(doc('pt/price/once').querySelector('main'));
    expect(text(doc('pt/price/once').querySelector('h1'))).toBe('Quanto custaria a aplicação');
    expect(pt).toContain('A aplicação paga ainda não está desenvolvida, por isso não há nada para comprar.');
    expect(pt).toContain(
      'A Proof of Calm conta as visitas à página de preços, /pt/price: um número por dia, sem nada sobre si.',
    );
    expect(pt).not.toContain('/en/price');
    for (const path of ['/en/price', '/pt/price']) expect(PRICE_PAGE.test(path)).toBe(true);
  });

  for (const { prefix, language } of LANGUAGES) {
    const words = RECORD_MESSAGES[language].doors;

    for (const slug of DOOR_SLUGS) {
      it(`${prefix}/door/${slug} holds its label, not built yet and the counted line`, () => {
        const page = doc(`${prefix}/door/${slug}`);
        expect(text(page.querySelector('h1'))).toBe(words.label[slug]);
        const main = text(page.querySelector('main'));
        expect(main.toLowerCase()).toContain(words.title.toLowerCase());
        expect(main).toContain(words.counted);
      });
    }

    for (const offer of OFFERS) {
      it(`${prefix}/price/${offer} holds its price and not built yet in one element, and says there is nothing to buy`, () => {
        const page = doc(`${prefix}/price/${offer}`);
        const line = page.querySelector('[data-offer]');
        expect(line?.getAttribute('data-offer')).toBe(offer);
        expect(text(line)).toMatch(/\d+\s?€|€\d+/);
        expect(text(line).split(words.notBuilt)).toHaveLength(2);
        const main = text(page.querySelector('main'));
        expect(main).toContain(words.price.nothing);
        expect(main).toContain(words.price.counted.replace('{path}', `/${prefix}/price`));
      });
    }

    it(`/${prefix}/ pages carry no script, no form and no field, in ${language}`, () => {
      for (const name of [
        ...DOOR_SLUGS.map((slug) => `${prefix}/door/${slug}` as const),
        ...OFFERS.map((offer) => `${prefix}/price/${offer}` as const),
      ]) {
        const html = renderSitePage(name, ASSETS, data);
        expect(html).not.toMatch(/<script|<form|<input|<select|<textarea/);
        expect(html).toContain(`<html lang="${language}"`);
        expect(html).toContain(`<link rel="canonical" href="https://`);
      }
    });
  }

  it('set both counted lines in one class, and the price line as body text (brand, #772’s fix round)', () => {
    const classOf = (html: string, start: string) => new RegExp(`<p class="([^"]*)">${start}`).exec(html)?.[1];
    expect(classOf(renderSitePage('en/door/bitpanda', ASSETS, data), 'Not built yet\\.')).toBe('text-16 text-ink-2');
    expect(classOf(renderSitePage('en/price/once', ASSETS, data), 'Proof of Calm counts')).toBe('text-16 text-ink-2');
    expect(doc('en/price/once').querySelector('[data-offer]')?.getAttribute('class')).toBe('text-16');
  });

  it('price each offer once, in euros, with no word on VAT', () => {
    expect(text(doc('en/price/yearly-pass').querySelector('[data-offer]'))).toBe(
      '€29 a year (not built yet), with the record free',
    );
    expect(text(doc('en/price/after-60-days').querySelector('[data-offer]'))).toBe(
      '€49 a year, the first 60 days at no charge (not built yet)',
    );
    expect(text(doc('pt/price/yearly-pass').querySelector('[data-offer]'))).toBe(
      '29 € por ano (ainda por desenvolver), com o registo gratuito',
    );
    expect(text(doc('pt/price/after-60-days').querySelector('[data-offer]'))).toBe(
      '49 € por ano, sem custo nos primeiros 60 dias (ainda por desenvolver)',
    );
    expect(text(doc('en/price/once').querySelector('[data-offer]'))).toBe('€79 once (not built yet)');
    for (const { prefix } of LANGUAGES)
      for (const offer of OFFERS) expect(text(doc(`${prefix}/price/${offer}`).body)).not.toMatch(/VAT|IVA/);
  });
});
