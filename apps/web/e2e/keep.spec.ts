import { expect, type Page } from '@playwright/test';
import { cspViolations, recordCspViolations, test } from './support';

// What to keep for crypto tax (docs/UX.md §12), the first page of the public site with something to tick: it works
// without a script but for the button that prints it, it remembers no tick, and it asks for nothing but its own files. It
// prints on two sheets, and it leads to the calendar file of the day the app opens. How it is laid out on a screen:
// site-frame.spec.ts.

const EN = {
  path: '/en/what-to-keep',
  lang: 'en',
  title: 'What to keep for crypto tax',
  first: 'The whole history, from the first day',
  reason: 'A sale takes the oldest purchases first, so the early years count too.',
  checked: 'The Portuguese tax rules behind this list were checked on 5 November 2026.',
  opens: 'The app opens on 1 April 2027.',
  keepIt: 'To keep the list, print it: two sheets.',
  print: 'Print the list',
  calendar: 'Add 1 April to a calendar',
  file: '/1-april-2027.ics',
  contact: 'Contact',
};
const PT = {
  path: '/pt/o-que-guardar-para-o-irs',
  lang: 'pt-PT',
  title: 'O que guardar da cripto para o IRS',
  first: 'O histórico completo, desde o primeiro dia',
  reason: 'Numa venda saem primeiro as compras mais antigas: os primeiros anos também contam.',
  checked: 'As regras do IRS em que esta lista se baseia foram verificadas a 5 de novembro de 2026.',
  opens: 'A aplicação abre a 1 de abril de 2027.',
  keepIt: 'Para ficares com a lista, imprime-a: são duas folhas.',
  print: 'Imprimir a lista',
  calendar: 'Pôr o 1 de abril no calendário',
  file: '/1-de-abril-de-2027.ics',
  contact: 'Contacto',
};
const ROWS = 16;

/** A4 with the margin of 12.7 mm that Firefox starts from, the widest of the three engines. */
const PAPER = { format: 'A4', margin: { top: '12.7mm', right: '12.7mm', bottom: '12.7mm', left: '12.7mm' } } as const;

const ticked = (page: Page) => page.getByRole('checkbox', { checked: true });

for (const words of [EN, PT]) {
  const { path, lang, title, first, reason, checked, opens, contact, keepIt, print, calendar, file } = words;
  test(`${path} answers with the list, noindex, its address in both languages and no line in a sitemap`, async ({
    page,
    request,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(`${title} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const [language, address] of [
      ['en', EN.path],
      ['pt', PT.path],
    ])
      await expect(page.locator(`link[rel="alternate"][hreflang="${language}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${address}`,
      );
    await expect(page.getByRole('checkbox')).toHaveCount(ROWS);
    for (const sentence of [checked, opens]) await expect(page.getByRole('main')).toContainText(sentence);
    // The boot script and the print island it loads.
    await expect(page.locator('script')).toHaveCount(2);
    expect(await page.evaluate(cspViolations)).toEqual([]);
    // No sitemap is written while no page is open (lib/site/indexing.ts), and then the answer is the 404 page.
    for (const map of ['/sitemap-en.xml', '/sitemap-pt.xml'])
      expect(await (await request.get(map)).text(), map).not.toContain(`<loc>https://proofofcalm.com${path}</loc>`);
  });

  test(`${path}: a reload, or a visit to another page and the way back, finds every box empty`, async ({ page }) => {
    await page.goto(path);
    const boxes = page.getByRole('checkbox');
    const tickAll = async () => {
      for (const box of await boxes.all()) await box.check();
      await expect(ticked(page)).toHaveCount(ROWS);
    };
    await expect(ticked(page)).toHaveCount(0);
    await tickAll();
    await page.reload();
    await expect(boxes).toHaveCount(ROWS);
    await expect(ticked(page)).toHaveCount(0);
    await tickAll();
    // The page is loaded again here: Playwright starts its browsers without the cache that keeps a left page in memory
    // (with it: keep-back.spec.ts).
    await page.getByRole('contentinfo').getByRole('link', { name: contact }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(contact);
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(boxes).toHaveCount(ROWS);
    await expect(ticked(page)).toHaveCount(0);
  });

  test(`${path}: a tick asks the network for nothing, and the browser is given nothing to keep`, async ({
    page,
    context,
    baseURL,
  }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.goto(path, { waitUntil: 'networkidle' });
    const { origin } = new URL(baseURL ?? page.url());
    for (const url of requests) expect(url === `${origin}${path}` || url.startsWith(`${origin}/`), url).toBe(true);
    // The page, its style sheet, its fonts, its icons and the print island.
    const own =
      /^\/(?:assets\/[^/]+\.(?:css|woff2)|assets\/islands\/print-[^/]+\.js|icons\/[^/]+|favicon\.ico|[^/]+\.(?:svg|png|ico|webmanifest))$/;
    expect(requests.map((url) => new URL(url).pathname).filter((name) => name !== path && !own.test(name))).toEqual([]);
    const before = requests.length;
    for (const box of await page.getByRole('checkbox').all()) await box.check();
    await page.waitForLoadState('networkidle');
    expect(requests.slice(before)).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    const kept = await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      databases: (await indexedDB.databases()).length,
      caches: (await caches.keys()).length,
      workers: (await navigator.serviceWorker.getRegistrations()).length,
      address: location.hash + location.search,
    }));
    expect(kept).toEqual({ local: 0, session: 0, databases: 0, caches: 0, workers: 0, address: '' });
  });

  test(`${path}: the button prints the page, once for each press`, async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => {
        document.documentElement.dataset.printed = `${Number(document.documentElement.dataset.printed ?? 0) + 1}`;
      };
    });
    await page.goto(path);
    await page.getByRole('button', { name: print, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-printed', '1');
    await page.getByRole('button', { name: print, exact: true }).press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-printed', '2');
  });

  test(`${path}: on paper stands the list and what dates it, in the light look's ink, by day and by night`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.getByRole('checkbox', { name: first, exact: true }).check();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ media: 'print', colorScheme });
      const banner = page.getByRole('banner');
      await expect(banner.getByRole('link', { name: 'Proof of Calm', exact: true })).toBeVisible();
      await expect(page.getByText(checked, { exact: true })).toBeVisible();
      await expect(page.getByRole('checkbox')).toHaveCount(ROWS);
      await expect(page.locator('[data-slot="tick-row-box"] svg:visible')).toHaveCount(1);
      for (const gone of [banner.getByRole('navigation'), page.getByRole('contentinfo'), page.getByRole('button')])
        await expect(gone).toHaveCount(0);
      for (const sentence of [keepIt, opens, calendar]) await expect(page.getByText(sentence)).toBeHidden();
      const faint = await page.evaluate(() => {
        const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        if (paint === null) throw new Error('no canvas');
        const linear = (part = 0) => (part <= 10 ? part / 3294.6 : ((part / 255 + 0.055) / 1.055) ** 2.4);
        const onWhite = (color: string) => {
          paint.fillStyle = '#fff';
          paint.fillRect(0, 0, 1, 1);
          paint.fillStyle = color;
          paint.fillRect(0, 0, 1, 1);
          const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
          return 1.05 / (0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) + 0.05);
        };
        const shown = [...document.querySelectorAll('body *')].filter(
          (element) =>
            element.checkVisibility() &&
            [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()),
        );
        if (shown.length < 40) throw new Error(`only ${shown.length} pieces of text on paper`);
        return shown.filter((element) => onWhite(getComputedStyle(element).color) < 15).map((each) => each.textContent);
      });
      expect(faint, colorScheme).toEqual([]);
    }
  });

  test(`${path}: where to find the file starts under the words of its row, whatever the size of the text`, async ({
    page,
  }) => {
    await page.goto(path);
    const words = page.getByText(first, { exact: true });
    const steps = page.getByRole('heading', { level: 3 });
    for (const media of ['screen', 'print'] as const) {
      await page.emulateMedia({ media });
      for (const size of ['16px', '20px', '32px']) {
        await page.evaluate((text) => {
          document.documentElement.style.fontSize = text;
        }, size);
        const [from, to] = await Promise.all([words.boundingBox(), steps.boundingBox()]);
        expect(Math.abs((from?.x ?? 0) - (to?.x ?? Number.NaN)), `${media}, ${size}`).toBeLessThan(0.5);
      }
    }
  });

  test(`${path}: prints on two sheets of A4, by day and by night, with no row cut`, async ({ page, browserName }) => {
    await page.goto(path);
    await page.emulateMedia({ media: 'print' });
    const mayBeCut = await page
      .locator('label')
      .evaluateAll((rows) => rows.filter((row) => getComputedStyle(row).breakInside !== 'avoid').length);
    expect(mayBeCut).toBe(0);
    // Playwright makes a PDF in Chromium alone, so WebKit is asked about the rows only.
    for (const colorScheme of browserName === 'chromium' ? (['light', 'dark'] as const) : []) {
      await page.emulateMedia({ media: 'print', colorScheme });
      const pdf = (await page.pdf(PAPER)).toString('latin1');
      expect(pdf.match(/\/Type\s*\/Page\b/g), colorScheme).toHaveLength(2);
    }
  });

  test(`${path}: the calendar's link saves the file and leaves the page where it is`, async ({ page }) => {
    await page.goto(path);
    const saved = page.waitForEvent('download');
    await page.getByRole('link', { name: calendar, exact: true }).click();
    expect((await saved).suggestedFilename()).toBe(file.slice(1));
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  });

  test(`${file} answers as a calendar, noindex`, async ({ request }) => {
    const response = await request.get(file);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^text\/calendar\b/);
    expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
    const text = await response.text();
    expect(text).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(text).toContain('DTSTART;VALUE=DATE:20270401\r\n');
  });

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false });

    test(`${path}: there is no button, and the sentence still says how to keep the list`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText(keepIt)).toBeVisible();
      await expect(page.getByText(print, { exact: true })).toBeHidden();
      await expect(page.getByRole('button')).toHaveCount(0);
      await expect(page.getByRole('link', { name: calendar, exact: true })).toBeVisible();
    });

    test(`${path}: a press anywhere on the row ticks it and clears it, and the steps to the file tick nothing`, async ({
      page,
    }) => {
      await page.goto(path);
      const box = page.getByRole('checkbox', { name: first, exact: true });
      await expect(box).toHaveAccessibleDescription(reason);
      await expect(box).not.toBeChecked();
      await page.getByText(reason).click();
      await expect(box).toBeChecked();
      await page.getByText(first, { exact: true }).click();
      await expect(box).not.toBeChecked();
      await box.press('Space');
      await expect(box).toBeChecked();
      await expect(ticked(page)).toHaveCount(1);
      for (const company of ['Kraken', 'Trade Republic'])
        await page.getByText(company, { exact: true }).first().click();
      await expect(ticked(page)).toHaveCount(1);
    });
  });
}
