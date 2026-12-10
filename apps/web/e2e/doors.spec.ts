import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import recordEn from '../../../packages/app/src/messages/en/record.json' with { type: 'json' };
import recordPt from '../../../packages/app/src/messages/pt-PT/record.json' with { type: 'json' };
import { DOOR_SLUGS, OFFERS } from '../lib/counts/fields';
import { test } from './support';

// The counted doors and the price page's offers (docs/ROADMAP.md M3, Done when 11; ADR-0060's Reading of 2026-12-10):
// each page in both languages, on every project, shows its label, "not built yet" and its counted line, scrolls
// nothing sideways, passes axe, sets no cookie and carries no script. The offer pages open at their own addresses:
// locally nothing rewrites /en/price to the week's offer (the middleware runs only at a deployment; deployment.spec.ts).
// Every word expected here is the merged message files', never typed.

const LANGUAGES = [
  { prefix: 'en', words: recordEn.doors },
  { prefix: 'pt', words: recordPt.doors },
] as const;

for (const { prefix, words } of LANGUAGES) {
  const pages = [
    ...DOOR_SLUGS.map((slug) => ({
      path: `/${prefix}/door/${slug}`,
      lines: [words.label[slug], words.counted],
      notBuilt: words.counted,
    })),
    ...OFFERS.map((offer) => ({
      path: `/${prefix}/price/${offer}`,
      lines: [words.price.title, words.price.nothing, words.price.counted.replace('{path}', `/${prefix}/price`)],
      notBuilt: words.notBuilt,
    })),
  ];

  test(`the /${prefix}/ door and offer pages say not built yet and counted, with no cookie, no script and no axe finding`, async ({
    page,
  }) => {
    for (const { path, lines, notBuilt } of pages) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      expect(response?.headers()['set-cookie'], `${path}: no Set-Cookie`).toBeUndefined();
      const main = page.locator('main');
      for (const line of lines) await expect(main.getByText(line, { exact: false }).first(), path).toBeVisible();
      await expect(main.getByText(notBuilt, { exact: false }).first(), `${path}: not built yet`).toBeVisible();
      if (path.includes('/price/')) await expect(page.locator('[data-offer]'), path).toContainText(words.notBuilt);
      expect(await page.locator('script').count(), `${path}: no script`).toBe(0);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path}: no horizontal page scroll`).toBeLessThanOrEqual(0);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(axe.violations.map((violation) => `${path} ${violation.id}: ${violation.help}`)).toEqual([]);
    }
  });
}
