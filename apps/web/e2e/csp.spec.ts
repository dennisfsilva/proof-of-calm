import { createHash } from 'node:crypto';
import { existsSync, globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, type Locator, type Page } from '@playwright/test';
import { fixtureNowMs, fixtureSnapshot } from '@proofofcalm/app/lib/services/fixtures';
import { THEME_BEFORE_PAINT } from '@proofofcalm/app/lib/theme';
import { COUNTRY_CODES, GENERIC_COUNTRY } from '@proofofcalm/content';
import { DOOR_SLUGS, OFFERS } from '../lib/counts/fields';
import { OLD_PATHS_PT, SITE_LINKS } from '../lib/site/old-pages';
import { builtPaths } from '../lib/site/pages';
import { seedPlan } from './seed';
import { cspViolations, recordCspViolations, SECURITY_HEADERS, test } from './support';

// The CSP assertion that exists from the first commit (docs/BUILD-PROMPT.md), as ADR-0045 §4 states it
// for a static host: the policy is hashed, not nonced. The app shell carries exactly two inline scripts
// (the theme before paint, the boot script), the policy names exactly their SHA-256 hashes with
// 'strict-dynamic', the site pages carry no script at all but the offline page, which carries the theme
// script alone (ADR-0045, the deviation of 2026-10-19), and the holding-date page, which carries the boot
// script, hashed, and the one module script under /assets/islands/ it appends (ADR-0045, the deviation of
// 2026-11-15), as the landing page, the record page (the deviation of 2026-12-09) and What to keep (the one of 2026-12-31) do, and loading any page violates nothing, the
// not-found page that a path that does not exist answers with status 404 included. Opening a
// popup violates nothing either: Base UI's Select would insert an inline <style> that the policy refuses,
// so the ui Select turns Base UI's style elements off (docs/SECURITY.md §4).

const APP_PAGES = ['/today', '/planner', '/app', '/app/holdings'];
/** The Learn modules, one file each, from the folder the prerender reads them in. */
const MODULES = globSync('*.mdx', {
  cwd: fileURLToPath(new URL('../../../packages/content/learn', import.meta.url)),
}).map((file) => file.replace(/\.mdx$/, ''));
// The public pages from before the table (lib/site/pages.ts), which no row names, until they leave. `/` is the English
// record page in place (ADR-0045 Deviations of 2026-12-11). /en/price and /pt/price are no pages: the middleware answers
// them with the week's offer, at a deployment alone (deployment.spec.ts), and every offer is here at its own address.
const OLD_PAGES = [
  '/',
  SITE_LINKS.learn,
  ...MODULES.map(SITE_LINKS.module),
  SITE_LINKS.countries,
  ...COUNTRY_CODES.filter((code) => code !== GENERIC_COUNTRY).map(SITE_LINKS.country),
  SITE_LINKS.holding,
  '/en/record',
  '/en/keep',
  ...DOOR_SLUGS.map((slug) => `/en/door/${slug}`),
  ...OFFERS.map((offer) => `/en/price/${offer}`),
  '/not-available',
  ...OLD_PATHS_PT.filter((path) => path !== '/pt/price'),
];
const SITE_PAGES = [...builtPaths('en'), ...builtPaths('pt-PT'), ...OLD_PAGES];
// The pages with a script, by hand: every other one must have none.
const ISLAND_PAGES = [
  '/',
  '/en',
  '/pt',
  '/en/holding-date',
  '/en/record',
  '/pt/record',
  '/en/keep',
  '/pt/keep',
  '/en/what-to-keep',
  '/pt/o-que-guardar-para-o-irs',
];
const OFFLINE_PAGE = '/~offline';
/** A wrong address in each language, and the file that answers it. */
const NOT_FOUND_PAGES: Readonly<Record<string, string>> = {
  '/no-such-page': '404.html',
  '/pt/no-such-page': 'pt/404.html',
};
const ADDRESSES = [...APP_PAGES, ...SITE_PAGES, OFFLINE_PAGE, ...Object.keys(NOT_FOUND_PAGES)];

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
/** The file the build writes for an address. */
const fileOf = (path: string) => NOT_FOUND_PAGES[path] ?? (path === '/' ? 'index.html' : `${path.slice(1)}.html`);

const sha256 = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}`;
const inlineScripts = (html: string) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attributes]) => !/\bsrc=/.test(attributes ?? ''))
    .map(([, , body]) => body ?? '');
const scriptSources = (csp: string) => /(?:^|;\s*)script-src ([^;]+)/.exec(csp)?.[1]?.trim().split(/\s+/) ?? [];

// Every page of the site, each opened alone: one worker would take them one after the other.
test.describe.configure({ mode: 'parallel' });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(recordCspViolations);
});

for (const path of ['/today', '/app']) {
  test(`the document at ${path} names the hashes of its two inline scripts, and nothing else inline`, async ({
    request,
  }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const csp = response.headers()['content-security-policy'] ?? '';
    const scripts = inlineScripts(await response.text());
    expect(scripts, 'the theme script and the boot script').toHaveLength(2);

    const sources = scriptSources(csp);
    expect(sources).toContain("'self'");
    expect(sources).toContain("'strict-dynamic'");
    const hashes = sources.filter((source) => source.startsWith("'sha256-")).map((source) => source.slice(1, -1));
    expect(hashes.sort()).toEqual(scripts.map(sha256).sort());
    expect(csp).not.toMatch(/nonce-|unsafe-inline|unsafe-eval/);
  });
}

test('every HTML file the build wrote is opened here', () => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip against a deployment, which has no build beside it
  test.skip(!existsSync(DIST), 'no build to compare with');
  const opened = new Set(ADDRESSES.map(fileOf));
  const built = globSync('**/*.html', { cwd: DIST }).map((file) => file.replaceAll('\\', '/'));
  expect(built.filter((file) => !opened.has(file)).sort()).toEqual([]);
});

for (const path of ADDRESSES) {
  test(`${path} is served with the hashed CSP and loads without violations`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(path in NOT_FOUND_PAGES ? 404 : 200);
    const csp = response?.headers()['content-security-policy'] ?? '';
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toMatch(/nonce-|unsafe-inline|unsafe-eval/);
    if (ISLAND_PAGES.includes(path)) {
      // The boot script, hashed in the policy, and the one module script it appends.
      await expect(page.locator('script')).toHaveCount(2);
      await expect(page.locator('script[type="module"][src^="/assets/islands/"]')).toHaveCount(1);
      const boot = await page.locator('script:not([src])').evaluate((e) => e.textContent ?? '');
      expect(scriptSources(csp)).toContain(`'${sha256(boot)}'`);
    } else if (SITE_PAGES.includes(path) || path in NOT_FOUND_PAGES) {
      await expect(page.locator('script')).toHaveCount(0);
    }
    if (path === OFFLINE_PAGE) {
      await expect(page.locator('script')).toHaveCount(1);
      expect(await page.locator('script').evaluate((e) => e.textContent)).toBe(THEME_BEFORE_PAINT);
    }
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });
}

/** Waits for the popup and its opening animations, then reads the violations the page recorded. */
async function violationsWith(page: Page, popup: Locator): Promise<string[]> {
  await expect(popup).toBeVisible();
  await popup.evaluate((element) => Promise.all(element.getAnimations().map((each) => each.finished)));
  return page.evaluate(cspViolations);
}

async function openSettingsTab(page: Page, tab: 'Plan' | 'Hold & sell' | 'Currency & data') {
  await page.clock.setFixedTime(new Date(fixtureNowMs('buy')));
  await seedPlan(page, fixtureSnapshot());
  await page.goto('/settings');
  await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('tab', { name: tab }).click();
}

async function deletePlan(page: Page): Promise<Locator> {
  await openSettingsTab(page, 'Currency & data');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  return page.getByRole('dialog', { name: /^Delete this plan and its \d+ entries\?$/ });
}

test.describe('opening a popup violates nothing', () => {
  test('the onboarding Country select, opened by keyboard', async ({ page }) => {
    await page.clock.setFixedTime(new Date(fixtureNowMs('buy')));
    await page.goto('/onboarding');
    await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    await page.getByRole('combobox', { name: 'Country' }).focus();
    await page.keyboard.press('Enter');
    expect(await violationsWith(page, page.getByRole('option', { name: 'Germany', exact: true }))).toEqual([]);
  });

  test('the Buy day select on the Plan tab of Settings', async ({ page }) => {
    await openSettingsTab(page, 'Plan');
    await page.getByRole('combobox', { name: 'Buy day' }).click();
    expect(await violationsWith(page, page.getByRole('option', { name: '6', exact: true }))).toEqual([]);
  });

  test('the Rule select of an own rule on the Hold & sell tab of Settings', async ({ page }) => {
    await openSettingsTab(page, 'Hold & sell');
    await page.getByRole('radio', { name: 'Your own rule' }).click();
    await page.getByRole('combobox', { name: 'Rule' }).click();
    expect(await violationsWith(page, page.getByRole('option', { name: 'A number of years' }))).toEqual([]);
  });

  test('the delete-plan dialog', async ({ page }) => {
    expect(await violationsWith(page, await deletePlan(page))).toEqual([]);
  });

  test('the log entry sheet', async ({ page }) => {
    await page.clock.setFixedTime(new Date(fixtureNowMs('buy')));
    await seedPlan(page, fixtureSnapshot());
    await page.goto('/log');
    await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    await page.getByRole('button', { name: 'Record a purchase' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toContainText('Log the monthly buy');
    expect(await violationsWith(page, sheet)).toEqual([]);
  });

  test('the undo toast', async ({ page }) => {
    const dialog = await deletePlan(page);
    await dialog.getByRole('button', { name: 'Delete everything' }).click();
    await expect(dialog).toBeHidden();
    const toast = page.locator('[data-slot="toast"]:not([hidden])');
    await expect(toast).toContainText('Plan deleted.');
    expect(await violationsWith(page, toast.getByRole('button', { name: 'Undo' }))).toEqual([]);
  });
});

test('the app shell and its assets carry the static security headers', async ({ request }) => {
  const shell = await request.get('/today');
  expect(shell.headers()).toMatchObject(SECURITY_HEADERS);
  expect(shell.headers()['x-powered-by']).toBeUndefined();

  const entry = /\bdata-entry="(\/assets\/[^"]+)"/.exec(await shell.text())?.[1];
  expect(entry, 'the boot script names the entry module').toBeTruthy();
  const asset = await request.get(entry ?? '');
  expect(asset.status()).toBe(200);
  expect(asset.headers()).toMatchObject(SECURITY_HEADERS);
  expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  expect(asset.headers()['content-security-policy']).toBeUndefined();
});

test('the home page asks not to be indexed', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A record of what you put into crypto and how long you have held it',
  );
});
