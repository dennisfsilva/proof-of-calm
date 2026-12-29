import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { test } from './support';

// The new app's document (ADR-0071 item 2): `/app` and every address below it answer with app.html, which says in both
// languages that nothing is there to use yet. It stays out of search, installs nothing and stores nothing. Its policy
// is csp.spec.ts's, its offline copy pwa.spec.ts's.

for (const path of ['/app', '/app/holdings']) {
  test(`${path} says in both languages that the new app is being built, out of search`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page).toHaveTitle('Proof of Calm');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The new Proof of Calm app is being built here.');
    await expect(page.getByText('There is nothing to use yet.', { exact: true })).toBeVisible();
    const portuguese = page.locator('[lang="pt-PT"]');
    await expect(portuguese.getByRole('heading', { level: 2 })).toHaveText(
      'A nova aplicação do Proof of Calm está a ser feita aqui.',
    );
    await expect(portuguese.getByText('Ainda não há nada para usar.', { exact: true })).toBeVisible();
    await expect(page.locator('a, button')).toHaveCount(0);
  });
}

test('it links no manifest, registers no worker and makes no database', async ({ page }) => {
  await page.goto('/app', { waitUntil: 'networkidle' });
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(0);
  const left = await page.evaluate(async () => ({
    workers: (await navigator.serviceWorker.getRegistrations()).length,
    databases: (await indexedDB.databases()).length,
    stored: localStorage.length + sessionStorage.length,
  }));
  expect(left).toEqual({ workers: 0, databases: 0, stored: 0 });
});

test('it scrolls nothing sideways at 320 px, and axe finds nothing in light and dark', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/app');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${colorScheme}: no horizontal page scroll`).toBeLessThanOrEqual(0);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations.map((violation) => `${colorScheme} ${violation.id}: ${violation.help}`)).toEqual([]);
  }
});
