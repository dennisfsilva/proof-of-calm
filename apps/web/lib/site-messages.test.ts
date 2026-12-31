import { readFileSync } from 'node:fs';
import { COINS } from '@proofofcalm/content';
import { describe, expect, it } from 'vitest';
import { englishLang, siteTranslator } from './site-messages';

describe('siteTranslator', () => {
  it('words the site pages from the English site messages, with their values', () => {
    expect(siteTranslator('legal')('terms.title')).toBe('Terms of use');
    expect(siteTranslator('unavailable')('lead', { product: 'Product' })).toBe(
      'The United Kingdom has its own rules on how crypto may be promoted, and Product is not set up to meet them, so it is not offered there.',
    );
  });

  it('words them in pt-PT, the owner fields without words falling back to English key by key', () => {
    const legal = siteTranslator('legal', 'pt-PT');
    expect(legal('risk.title')).toBe('Aviso sobre riscos');
    expect(legal('terms.title')).toBe('Termos de utilização');
    expect(legal('owner.address')).toBe(siteTranslator('legal')('owner.address'));
    expect(siteTranslator('unavailable', 'pt-PT')('lead', { product: 'Product' })).toBe(
      'O Reino Unido tem regras próprias sobre a promoção de criptoativos, e o Product não está preparado para as cumprir, por isso não está disponível lá.',
    );
  });

  it('words them in German, the four legal pages’ objects falling back to English key by key', () => {
    const legal = siteTranslator('legal', 'de');
    expect(legal('risk.title')).toBe('Risikohinweise');
    expect(legal('terms.title')).toBe('Terms of use');
    expect(siteTranslator('unavailable', 'de')('title')).toBe('Im Vereinigten Königreich nicht verfügbar');
  });

  it('has what nobody sees in a file, a no-break space or a soft hyphen, written as an escape', () => {
    for (const name of ['en', 'pt-PT', 'de']) {
      const file = readFileSync(new URL(`../messages/${name}.json`, import.meta.url), 'utf8');
      expect(file.match(/.{0,20}[\u00a0\u00ad\u200b-\u200d\u202f\u2060]/g) ?? [], name).toEqual([]);
    }
  });

  it('marks as English only what a language leaves in English', () => {
    expect(englishLang('pt-PT', 'legal.owner.address')).toBe('en');
    expect(englishLang('pt-PT', 'legal.terms.title')).toBeUndefined();
    expect(englishLang('pt-PT', 'legal.cookies.storesTab')).toBeUndefined();
    expect(englishLang('pt-PT', 'legal.risk.title')).toBeUndefined();
    expect(englishLang('en', 'legal.terms.title')).toBeUndefined();
  });

  it('reads German’s own file for what German leaves in English', () => {
    expect(englishLang('de', 'legal.terms.title')).toBe('en');
    expect(englishLang('de', 'legal.contact.security')).toBe('en');
    expect(englishLang('de', 'legal.risk.title')).toBeUndefined();
    expect(englishLang('de', 'offline.body')).toBeUndefined();
  });

  it('says at a wrong address that nothing is there and why, and names the front page', () => {
    const english = siteTranslator('notFound');
    expect(english('title')).toBe('Nothing here');
    expect(english('lead')).toBe('The address may have a typo, or the page has moved.');
    expect(english('front.line')).toBe('What Proof of Calm is');
    const portuguese = siteTranslator('notFound', 'pt-PT');
    expect(portuguese('title')).toBe('Aqui não há nada');
    expect(portuguese('lead')).toBe('O endereço pode ter uma gralha, ou a página mudou de sítio.');
    expect(portuguese('front.line')).toBe('O que é o Proof of Calm');
  });

  it('takes only the namespaces and keys of those messages', () => {
    // Compiled, never called: `pnpm typecheck` holds the marked lines to being errors.
    const unknown = () => {
      // @ts-expect-error: no namespace of that name
      siteTranslator('nowhere');
      // @ts-expect-error: no key of that name in legal
      siteTranslator('legal')('terms.nothing');
    };
    expect(unknown).toBeTypeOf('function');
  });

  it('names no coin of the catalogue in the manifest description, every page’s og:description (LEGAL §3)', () => {
    const description = [
      siteTranslator('manifest')('description'),
      siteTranslator('manifest', 'pt-PT')('description'),
      siteTranslator('manifest', 'de')('description'),
    ].join(' ');
    const named = COINS.flatMap((coin) => [coin.name, coin.id]).filter((word) =>
      new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(description),
    );
    expect(named).toEqual([]);
  });
});
