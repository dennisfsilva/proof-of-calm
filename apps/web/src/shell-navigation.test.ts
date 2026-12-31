import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { describe, expect, it } from 'vitest';
import { APP_PATHS, COUNTED_PAGES, PUBLIC_PAGES, shellRoutes } from './shell-navigation';

// The navigations the worker answers from the precached shell (ADR-0045 §5), the way Serwist's navigation route
// reads its lists: the denylist first, then the allowlist.
const fromShell = (path: string) => !PUBLIC_PAGES.test(path) && shellRoutes(APP_ROUTES).test(path);

describe('the worker’s shell navigations', () => {
  it('answers every product route from the shell', () => {
    for (const path of ['/today', '/learn', '/learn/risk-honestly', '/plan/review', '/settings?x=1']) {
      expect(fromShell(path), path).toBe(true);
    }
  });

  it('never answers a public page under /en/ or /pt/ from the shell', () => {
    for (const path of ['/en', '/pt', '/en/', '/en/learn', '/en/learn/risk-honestly', '/en/learn?x=1', '/en/today']) {
      expect(fromShell(path), path).toBe(false);
    }
    for (const path of ['/pt/record', '/pt/keep', '/pt/keep?x=1']) expect(PUBLIC_PAGES.test(path), path).toBe(true);
    expect(PUBLIC_PAGES.source).toBe('^\\/(?:en|pt)\\/');
  });

  it('leaves the site pages to the network', () => {
    for (const path of ['/', '/terms', '/risk', '/learning', '/~offline']) expect(fromShell(path), path).toBe(false);
  });
});

// ADR-0071 item 2: `/app` and everything under it is the new app's document, and no path of the planner's is.
describe('the new app’s paths', () => {
  it('are /app and what is below it, and nothing that only begins with it', () => {
    for (const path of ['/app', '/app/', '/app/holdings', '/app/holdings/BTC']) {
      expect(APP_PATHS.test(path), path).toBe(true);
      expect(fromShell(path), path).toBe(false);
    }
    for (const path of ['/apple', '/app.html', '/today', '/planner', '/en/app', '/'])
      expect(APP_PATHS.test(path), path).toBe(false);
  });
});

// The landing page, the counted doors, the old price page, Pricing and the two answers about shares and ETFs
// (docs/research/measurement-2026-12.md §2): the worker never answers them from a cache, so every visit reaches the
// middleware that counts it; offline they get the offline page.
describe('the counted pages', () => {
  it('are the landing page, the door and price paths and Pricing in both languages and the two answers in Portuguese, and nothing else', () => {
    for (const path of ['/en', '/pt', '/en/', '/pt/']) expect(COUNTED_PAGES.test(path), path).toBe(true);
    for (const path of ['/english', '/ptx', '/en/x', '/de', '/']) expect(COUNTED_PAGES.test(path), path).toBe(false);
    for (const path of ['/en/price', '/pt/price', '/en/price/once', '/pt/door/bitpanda', '/en/door/other-assets'])
      expect(COUNTED_PAGES.test(path), path).toBe(true);
    for (const path of ['/en/pricing', '/pt/preco']) expect(COUNTED_PAGES.test(path), path).toBe(true);
    for (const path of ['/pt/pricing', '/en/preco', '/en/pricings', '/pt/precos'])
      expect(COUNTED_PAGES.test(path), path).toBe(false);
    for (const path of ['/pt/acoes-e-etfs/sim', '/pt/acoes-e-etfs/nao'])
      expect(COUNTED_PAGES.test(path), path).toBe(true);
    for (const path of ['/en/record', '/pt/keep', '/en/doors', '/en/pricey', '/price', '/door/x', '/de/price'])
      expect(COUNTED_PAGES.test(path), path).toBe(false);
    for (const path of ['/pt/acoes-e-etfs', '/pt/acoes-e-etfs/simples', '/en/acoes-e-etfs/sim'])
      expect(COUNTED_PAGES.test(path), path).toBe(false);
  });

  // It is counted too, and keeps its copy, as "Keep this record" (/pt/keep above) does: the list is worth more
  // offline, with the papers in hand, than one opening in the count (ADR-0045, Deviations recorded on 2026-12-31).
  it('are neither What to keep nor the guide, whose copies stay for a reader without a network', () => {
    const guide = ['/en/crypto-tax-portugal', '/pt/irs-cripto'];
    for (const path of ['/en/what-to-keep', '/pt/o-que-guardar-para-o-irs', ...guide])
      expect(COUNTED_PAGES.test(path), path).toBe(false);
  });
});
