import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type Request } from '@playwright/test';
import { test } from './support';

// The keep page (docs/ROADMAP.md M3 Done when 8; .claude/rules/record-page.md): the record file first, then
// installing, then restoring, prerendered with no island yet, so the download control stays hidden and the page says
// its script did not run. Its foot is the record page's: the Risk link and the legal pages' links, no site line
// (docs/LEGAL.md §5). Nothing leaves the device but the page's own static files. Desktop and iphone.

const PATH = '/en/keep';
const DOOR =
  'Crypto can lose all its value. Proof of Calm writes down your purchases on this device; it gives no financial or tax advice and places no orders.';
const SITE_LINE = 'Data and tools, not advice.';
const LEGAL_PAGES = ['/terms', '/privacy', '/risk', '/cookies', '/contact'];

let requests: Request[] = [];

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this page leaves out, not a disabled test
  test.skip(!['desktop', 'iphone'].includes(testInfo.project.name), 'the page is the same on every viewport');
  requests = [];
  page.on('request', (request) => requests.push(request));
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { violations: string[] }).violations = seen;
    document.addEventListener('securitypolicyviolation', (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
});

const violations = (page: Page) => page.evaluate(() => (window as unknown as { violations: string[] }).violations);

test('the page shows its title, the door line once under it, and the record page’s foot', async ({ page }) => {
  const response = await page.goto(PATH);
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page).toHaveTitle(/^Keep this record/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep this record');
  await expect(page.getByText(DOOR)).toHaveCount(1);
  await expect(page.locator('main p').filter({ hasText: DOOR }).getByRole('link')).toHaveAttribute('href', '/risk');
  const headings = page.getByRole('heading', { level: 2 });
  await expect(headings).toHaveText(['1. The record file', '2. Installing the app', '3. Restoring it in the app']);
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Read the risk disclosure' })).toHaveAttribute('href', '/risk');
  const legal = page.getByRole('navigation', { name: 'Legal information' });
  for (const link of LEGAL_PAGES) await expect(legal.locator(`a[href="${link}"]`)).toHaveCount(1);
  await expect(footer).not.toContainText(SITE_LINE);
  expect(await violations(page)).toEqual([]);
});

test('with no island the download control stays hidden and the page says its script did not run', async ({ page }) => {
  await page.goto(PATH);
  await expect(page.getByRole('button', { name: 'Download the record file' })).toBeHidden();
  await expect(page.getByText(/^Making the file needs this page's script, which did not run\./)).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test('at 360 px nothing scrolls sideways, and axe finds nothing in light and dark', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(PATH);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${colorScheme}: no horizontal page scroll`).toBeLessThanOrEqual(0);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations.map((violation) => `${colorScheme} ${violation.id}: ${violation.help}`)).toEqual([]);
  }
  expect(await violations(page)).toEqual([]);
});

test('every outside link opens a new tab, and the back link reaches the record page', async ({ page }) => {
  await page.goto(PATH);
  const origin = new URL(page.url()).origin;
  const hrefs = await page.locator('a[href]').evaluateAll((links) =>
    links.map((link) => ({
      href: (link as HTMLAnchorElement).href,
      target: link.getAttribute('target'),
      rel: link.getAttribute('rel'),
    })),
  );
  expect(hrefs.length).toBeGreaterThan(0);
  for (const link of hrefs.filter((each) => new URL(each.href).origin !== origin)) {
    expect(link.target, link.href).toBe('_blank');
    expect(link.rel, link.href).toContain('noopener');
  }
  await page.getByRole('link', { name: 'Back to the record' }).click();
  await expect(page).toHaveURL(/\/en\/record$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A record of what you put into crypto and how long you have held it',
  );
});

test('the request log carries nothing but the page’s own static files', async ({ page }) => {
  await page.goto(PATH);
  await page.waitForLoadState('networkidle');
  const origin = new URL(page.url()).origin;
  expect(requests.length).toBeGreaterThan(0);
  for (const request of requests) {
    const url = new URL(request.url());
    expect(url.origin, request.url()).toBe(origin);
    expect(request.method(), request.url()).toBe('GET');
    expect(url.search, request.url()).toBe('');
    expect(url.pathname, request.url()).not.toMatch(/^\/(?:api|data)\//);
    expect(request.resourceType(), request.url()).not.toMatch(/^(?:script|fetch|xhr)$/);
  }
});
