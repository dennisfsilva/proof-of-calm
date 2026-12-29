import { readFileSync } from 'node:fs';
import { THEME_BEFORE_PAINT } from '@proofofcalm/app/lib/theme';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('../../../packages/ui/src/styles/tokens.css', import.meta.url), 'utf8');

describe('app.html', () => {
  it('carries the theme script and one module, and asks for no look: the approved one is the default', () => {
    expect(html).toMatch(/^<!doctype html>\n<html lang="en">\n/);
    expect(html).not.toContain('data-look');
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, tag, text]) => [tag, text]);
    expect(scripts).toEqual([
      ['', THEME_BEFORE_PAINT],
      [' type="module" src="/src/next.ts"', ''],
    ]);
  });

  it('is kept out of search and installs nothing', () => {
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(html).not.toMatch(/rel="manifest"/);
  });

  it('gives the browser bar the page’s own two colours', () => {
    const backgrounds = new Set([...tokens.matchAll(/--background: (#[0-9a-f]{6});/g)].map(([, colour]) => colour));
    const bars = [...html.matchAll(/name="theme-color" media="([^"]+)" content="([^"]+)"/g)].map(([, , c]) => c);
    expect(bars).toHaveLength(2);
    expect(new Set(bars)).toEqual(backgrounds);
  });

  it('says in both languages that there is nothing to use yet, and leads nowhere', () => {
    expect(html).toContain('<title>Proof of Calm</title>');
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<h1\b[^>]*>The new Proof of Calm app is being built here\.<\/h1>/);
    expect(html).toContain('>There is nothing to use yet.</p>');
    const portuguese = /<section\b[^>]*\blang="pt-PT"[^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
    expect(portuguese).toMatch(/<h2\b[^>]*>A nova aplicação do Proof of Calm está a ser feita aqui\.<\/h2>/);
    expect(portuguese).toContain('>Ainda não há nada para usar.</p>');
    expect(html).not.toMatch(/<(a|button|form|img|svg)\b/);
  });
});
