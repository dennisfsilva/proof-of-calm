import { expect, type Page } from '@playwright/test';
import { type PageLanguage, pageLink } from '../lib/site/pages';
import { brokenWords, cspViolations, recordCspViolations, test } from './support';

// The landing page (docs/UX.md §3), in each language the table of pages has it built in, so this file holds no test
// until then. Here: how its first screen fills the window, and its headings. Its words: src/site/landing/landing.test.ts;
// how the frame is laid out around it: site-frame.spec.ts.

const LANGUAGES = [
  {
    language: 'en',
    title: 'Proof of Calm: your crypto, purchase by purchase',
    list: 'The sample’s purchases, oldest first',
    // Where the first screen ends at 320, 360 and 390 px: with the window where it fits, under it where it does not.
    ends: [843, 780, 844],
    description:
      'A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it. The record is kept on your own device, with no account.',
  },
  {
    language: 'pt-PT',
    title: 'Proof of Calm: a tua cripto, compra a compra',
    list: 'As compras do exemplo, da mais antiga à mais recente',
    ends: [873, 820, 844],
    description:
      'Um registo privado da cripto que compras: quanto pagaste, quanto vale e há quanto tempo a tens. O registo fica no teu dispositivo, sem conta.',
  },
] as const satisfies readonly {
  language: PageLanguage;
  title: string;
  description: string;
  list: string;
  ends: readonly number[];
}[];
const FRONTS = LANGUAGES.flatMap((words) => {
  const path = pageLink('landing', words.language);
  return path == null ? [] : [{ ...words, path }];
});

const textAt = (page: Page, size: string) =>
  page.evaluate((fontSize) => {
    document.documentElement.style.fontSize = fontSize;
  }, size);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const firstScreen = (page: Page) => page.locator('main > :has(h1)');
/** How many lines each part that matches takes, told apart by their middles: a box inside is taller than its words. */
const lines = (page: Page, parts: string) =>
  firstScreen(page)
    .locator(parts)
    .evaluateAll((elements) =>
      elements.map((element) => {
        const drawn = document.createRange();
        drawn.selectNodeContents(element);
        return new Set([...drawn.getClientRects()].map(({ top, bottom }) => Math.round((top + bottom) / 2))).size;
      }),
    );
/** What is said of a purchase, its coin, its day and what was paid, and the last of these alone: in both copies. */
const BOUGHT = 'p > b + span';
const PAID = `${BOUGHT} > span:last-child`;
const picture = (page: Page) => page.locator('[data-slot="strip-picture"]');

for (const { path, language, title, description, list, ends } of FRONTS) {
  test(`${path} answers with the landing page, noindex, its strip named and no script`, async ({ page }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    const purchases = page.getByRole('list', { name: list, exact: true });
    await expect(purchases).toHaveCount(1);
    expect(await purchases.getByRole('button').count()).toBeGreaterThan(100);
    await expect(page.locator('script')).toHaveCount(0);
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });

  test(`${path}: the first screen ends where the window does, and holds its picture where it cannot`, async ({
    page,
  }) => {
    await page.goto(path);
    await textAt(page, '100%');
    await page.evaluate(() => document.fonts.ready);
    for (const { width, height, end } of [
      { width: 320, height: 640, end: ends[0] },
      { width: 360, height: 780, end: ends[1] },
      { width: 390, height: 844, end: ends[2] },
      { width: 1280, height: 800, end: 800 },
      // Past 900 px it grows no more: the next heading shows under it.
      { width: 1920, height: 1080, end: 984 },
    ]) {
      await page.setViewportSize({ width, height });
      const at = `${width} × ${height} px`;
      const box = await firstScreen(page).boundingBox();
      expect(Math.abs((box?.y ?? 0) + (box?.height ?? 0) - end), `its end at ${at}`).toBeLessThanOrEqual(2);
      const drawn = (await picture(page).boundingBox())?.height ?? 0;
      expect(drawn, `the picture at ${at}`).toBeGreaterThanOrEqual(width < 900 ? 128 : 204);
      expect(await sideways(page), `nothing sideways at ${at}`).toBeLessThanOrEqual(0);
      if (width > 320) expect(await lines(page, BOUGHT), `what was bought is one line at ${at}`).toEqual([1, 1]);
    }
  });

  test(`${path}: with larger text nothing goes sideways and no heading breaks a word`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const headings = page.locator('main :is(h1, h2)');
    await expect(headings).toHaveCount(4);
    for (const { widths, sizes } of [
      { widths: [320, 360, 390, 430], sizes: ['100%', '200%'] },
      { widths: [900, 1024, 1133, 1280], sizes: ['150%', '175%', '200%'] },
    ])
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 });
        for (const size of sizes) {
          const at = `${width} px with the text at ${size}`;
          await textAt(page, size);
          expect(await sideways(page), `nothing sideways at ${at}`).toBeLessThanOrEqual(0);
          expect(await headings.evaluateAll(brokenWords), `no word broken at ${at}`).toEqual([]);
          expect(await lines(page, PAID), `what was paid stays on one line at ${at}`).toEqual([1, 1]);
          // Chromium on Linux sets each letter on a whole pixel, so a word may be half a pixel a letter wider there.
          await headings.evaluateAll((elements) => {
            for (const element of elements as HTMLElement[])
              element.style.letterSpacing = `calc(${getComputedStyle(element).letterSpacing} + 0.5px)`;
          });
          expect(await headings.evaluateAll(brokenWords), `nor with wider letters at ${at}`).toEqual([]);
          await headings.evaluateAll((elements) => {
            for (const element of elements as HTMLElement[]) element.style.letterSpacing = '';
          });
        }
      }
  });

  test(`${path}: the strip appears and its purchase is spoken of for a reader with motion on, and never on paper`, async ({
    page,
  }) => {
    await page.goto(path);
    const moving = () =>
      firstScreen(page).evaluate((screen) =>
        [...screen.querySelectorAll('*')]
          .map((part) => getComputedStyle(part).animationName)
          .filter((n) => n !== 'none'),
      );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await moving()).toEqual(['tell', 'tell', 'unveil']);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await moving()).toEqual([]);
    await page.emulateMedia({ reducedMotion: 'no-preference', media: 'print' });
    expect(await moving()).toEqual([]);
    const [brand = Number.NaN, ...headings] = await page.evaluate(() =>
      [...document.querySelectorAll('header a svg, main h2')].map((element) => {
        const drawn = document.createRange();
        drawn.selectNodeContents(element);
        return (element.matches('svg') ? element : drawn).getBoundingClientRect().x;
      }),
    );
    expect(headings).toHaveLength(3);
    for (const heading of headings)
      expect(Math.abs(heading - brand), 'on paper the text starts where the mark does').toBeLessThanOrEqual(1);
  });
}
