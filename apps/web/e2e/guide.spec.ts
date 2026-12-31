import { expect, type Page } from '@playwright/test';
import { type PageLanguage, pageLink } from '../lib/site/pages';
import { brokenWords, cspViolations, recordCspViolations, test } from './support';

// The guide to tax in Portugal (docs/UX.md §12), in each language the table of pages has it built in, so this file holds
// no test until then. It asks for what holds whatever the guide says: its words are checked where they are written
// (packages/content). How the frame is laid out on a screen: site-frame.spec.ts.

const LANGUAGES = [
  { language: 'en', lang: 'en', index: 'On this page', shares: false },
  { language: 'pt-PT', lang: 'pt-PT', index: 'Nesta página', shares: true },
] as const satisfies readonly { language: PageLanguage; lang: string; index: string; shares: boolean }[];
const GUIDES = LANGUAGES.flatMap((words) => {
  const path = pageLink('guide', words.language);
  return path == null ? [] : [{ ...words, path }];
});

/** The line with the three ways on: a part of the page of its own, as the text and its end are not. */
const WAYS = 'main > div > p:has(a[href^="#"])';

/** Follows a link to a heading of the page, and says which it is once it stands in the window. */
const arrives = async (page: Page, target: string) => {
  await expect(page).toHaveURL(new RegExp(`${target}$`));
  await expect(page.locator(target)).toBeInViewport();
  await expect(page.locator(`:is(h2, h3)${target}`)).toHaveCount(1);
};

/** Every link to a heading among those found, once each. */
const targets = async (page: Page, within: string) => [
  ...new Set(
    await page.locator(`${within} a[href^="#"]`).evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? '')),
  ),
];

for (const { path, lang, index, shares } of GUIDES) {
  test(`${path} answers with the guide, noindex, its address in both languages and no script`, async ({ page }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(`${await page.getByRole('heading', { level: 1 }).innerText()} · Proof of Calm`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const other of GUIDES)
      await expect(page.locator(`link[rel="alternate"][hreflang="${other.language.slice(0, 2)}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${other.path}`,
      );
    await expect(page.locator('#shares')).toHaveCount(shares ? 1 : 0);
    await expect(page.locator('script')).toHaveCount(0);
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });

  test(`${path}: each of the three ways, and each link of the list, leads to its heading`, async ({ page }) => {
    await page.goto(path);
    const wide = (page.viewportSize()?.width ?? 0) >= 900;
    const ways = await targets(page, WAYS);
    expect(ways).toHaveLength(3);
    for (const target of ways) {
      await page.locator(`${WAYS} a[href="${target}"]`).click();
      await arrives(page, target);
    }
    const listed = await targets(page, `nav[aria-label="${index}"]`);
    expect(listed.length).toBeGreaterThan(ways.length);
    const list = page.getByRole('navigation', { name: index, exact: true });
    if (!wide) await page.locator('main summary').filter({ hasText: index }).click();
    for (const target of listed) {
      await list.locator(`a[href="${target}"]`).click();
      await arrives(page, target);
    }
  });

  test(`${path}: the ways on stand close under the answer, on a wide screen in its column`, async ({ page }) => {
    await page.goto(path);
    const box = async (selector: string) => {
      const { x, y, height } = (await page.locator(selector).first().boundingBox()) ?? { x: 0, y: 0, height: 0 };
      return { x, top: y, end: y + height };
    };
    // The page is spaced in rem, so the limits grow with the text: 8 and 24 px at a root of 16 px, 10 and 30 at zoom-125.
    const rem = await page.evaluate(() =>
      Number(getComputedStyle(document.documentElement).fontSize.replace('px', '')),
    );
    for (const width of [360, 900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const [answer, day, ways] = [await box('main > h1 + p'), await box('main > h1 + p + div'), await box(WAYS)];
      const above = width < 900 ? day : answer;
      expect(ways.x, `at ${width} px`).toBe(answer.x);
      expect(ways.top - above.end, `at ${width} px`).toBeGreaterThanOrEqual(0.5 * rem);
      expect(ways.top - above.end, `at ${width} px`).toBeLessThanOrEqual(1.5 * rem);
      if (width >= 900) expect(day.x, `at ${width} px the day stands in the left column`).toBeLessThan(answer.x);
    }
  });

  test(`${path}: on a narrow screen its tables stay inside the page and break no word`, async ({ page }) => {
    await page.goto(path);
    const tables = page.getByRole('table');
    await expect(tables).toHaveCount(2);
    for (const { width, size } of [
      { width: 360, size: '100%' },
      { width: 320, size: '200%' },
    ]) {
      await page.setViewportSize({ width, height: 640 });
      await page.evaluate((text) => {
        document.documentElement.style.fontSize = text;
      }, size);
      await expect(tables.locator('tbody tr').first()).toHaveCSS('display', 'block');
      const wider = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(wider, `at ${width} px nothing scrolls sideways`).toBeLessThanOrEqual(0);
      expect(await tables.locator('caption, tbody').evaluateAll(brokenWords), `at ${width} px`).toEqual([]);
    }
  });

  test(`${path}: on paper stands the text, without the list of its sections and the question`, async ({ page }) => {
    await page.goto(path);
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(2);
    await expect(page.getByText(index, { exact: true }).filter({ visible: true })).toHaveCount(0);
    for (const gone of [
      page.locator('nav'),
      page.getByRole('contentinfo'),
      page.locator('section', { has: page.locator('#shares') }),
    ])
      await expect(gone.filter({ visible: true })).toHaveCount(0);
  });
}
