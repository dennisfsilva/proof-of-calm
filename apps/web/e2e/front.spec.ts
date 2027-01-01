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
/** What is said of the raised purchase, its coin, its day and what was paid, and the last of these alone. */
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
      if (width > 320) expect(await lines(page, BOUGHT), `what was bought is one line at ${at}`).toEqual([1]);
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
          expect(await lines(page, PAID), `what was paid stays on one line at ${at}`).toEqual([1]);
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

test.describe('with one date', () => {
  /** Ages of every length of the large line, each with its part of the field (src/site/landing/answer.tsx). */
  const AGES = [
    '1 day',
    '1 dia',
    '1 year',
    '8 anos',
    '1 month',
    '8 years',
    '30 days',
    '11 years',
    '11 meses',
    '11 months',
  ];
  const PARTS: Readonly<Record<number, string>> = {
    5: '31.2cqi',
    6: '26cqi',
    7: '22.2cqi',
    8: '19.5cqi',
    9: '17.3cqi',
  };

  for (const { path } of FRONTS) {
    test(`${path}: the age fits on its field, and the field beside its text or under it`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const part = page.locator('section[aria-labelledby="h-date"]');
      const [title, lead, field] = [
        part.locator('h2'),
        part.locator('h2 + div'),
        part.locator('h2 + div + div > div').first(),
      ];
      const box = async (of: typeof part) => {
        const { x, y, width, height } = (await of.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
        return { left: x, right: x + width, top: y, bottom: y + height, height };
      };
      for (const { widths, sizes } of [
        { widths: [320, 360, 390, 430], sizes: ['100%', '200%'] },
        { widths: [900, 1024, 1280], sizes: ['100%', '150%', '200%'] },
      ])
        for (const width of widths) {
          await page.setViewportSize({ width, height: 800 });
          for (const size of sizes) {
            const at = `${width} px with the text at ${size}`;
            await textAt(page, size);
            // What is left at the right of each line of the age, on the field without its sides: each age in its turn.
            const room = await field
              .locator('p')
              .nth(1)
              .evaluate(
                (line, { ages, parts }) => {
                  const spans = [...line.querySelectorAll('span:not(.sr-only)')];
                  const [large] = spans;
                  if (large === undefined) return [];
                  // Each line is a block as wide as the field, so its words are measured and not its box.
                  const left = (span: Element) => {
                    const words = document.createRange();
                    words.selectNodeContents(span);
                    return Math.floor(line.getBoundingClientRect().right - words.getBoundingClientRect().right);
                  };
                  const { className, textContent } = large;
                  const all = [{ age: 'its own', left: Math.min(...spans.map(left)) }];
                  for (const age of ages) {
                    large.textContent = age;
                    large.className = className.replace(/[\d.]+cqi/, parts[age.length] ?? '');
                    all.push({ age, left: left(large) });
                  }
                  Object.assign(large, { className, textContent });
                  return all;
                },
                { ages: AGES, parts: PARTS },
              );
            expect(room).toHaveLength(AGES.length + 1);
            expect(
              room.filter(({ left }) => left < 6),
              `each age has room at ${at}`,
            ).toEqual([]);

            const [heading, text, answer] = [await box(title), await box(lead), await box(field)];
            expect(answer.height, `the field at ${at}`).toBeGreaterThanOrEqual(width < 900 ? 300 : 330);
            // 12 px in the size of the text, and little more where the field is the taller of the two.
            const gap = (await box(lead.locator('p').first())).top - heading.bottom;
            expect(gap, `the text follows its heading at ${at}`).toBeLessThanOrEqual(
              (12 * parseInt(size, 10)) / 100 + 8,
            );
            if (width >= 900 && size === '100%') {
              expect(Math.abs(answer.top - heading.top), `beside its heading at ${at}`).toBeLessThanOrEqual(1);
              expect(answer.left, `and beside its text at ${at}`).toBeGreaterThanOrEqual(text.right);
              const words = await title.locator('span').evaluate((span) => {
                const drawn = document.createRange();
                drawn.selectNodeContents(span);
                return drawn.getBoundingClientRect().right;
              });
              expect(answer.left - words, `clear of the heading at ${at}`).toBeGreaterThanOrEqual(6);
            } else if (width < 900) {
              expect(answer.top, `under its text at ${at}`).toBeGreaterThan(text.bottom);
              expect([answer.left, answer.right], `as wide as the page at ${at}`).toEqual([0, width]);
            }
          }
        }
    });

    // Portugal's rule stands on the page from the day its profile has the words for it; until then no fold is here.
    test(`${path}: the conditions, once they are here, keep two thirds of a narrow page`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(path);
      for (const size of ['100%', '200%']) {
        await textAt(page, size);
        const narrow = await page.locator('section[aria-labelledby="h-date"] details').evaluateAll((folds) =>
          folds.flatMap((fold) => {
            (fold as HTMLDetailsElement).open = true;
            return [...fold.querySelectorAll('p')]
              .map((words) => words.clientWidth)
              .filter((width) => width < 320 * (2 / 3));
          }),
        );
        expect(narrow, `with the text at ${size}`).toEqual([]);
        expect(await sideways(page), `nothing sideways with the text at ${size}`).toBeLessThanOrEqual(0);
      }
    });

    test(`${path}: the field is printed with its shade, so the light words on it are read`, async ({ page }) => {
      await page.goto(path);
      await page.emulateMedia({ media: 'print' });
      const field = page.locator('section[aria-labelledby="h-date"] h2 + div + div > div').first();
      await expect(field).toHaveCSS('print-color-adjust', 'exact');
      await expect(field).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    });
  }
});
