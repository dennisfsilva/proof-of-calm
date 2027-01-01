import { expect, type Locator, type Page } from '@playwright/test';
import { type PageLanguage, pageLink } from '../lib/site/pages';
import { onManySheets, printed, tornHeadings } from './sheets';
import { brokenWords, cspViolations, firstScreen, recordCspViolations, test } from './support';

// The landing page (docs/UX.md §3), in each language the table of pages has it built in. Here: what a visit asks for,
// that it is out of search, how its first screen fills the window, and its headings. Its words: src/site/landing/landing.test.ts;
// how the frame is laid out around it: site-frame.spec.ts.

const LANGUAGES = [
  {
    language: 'en',
    title: 'Proof of Calm: your crypto, purchase by purchase',
    list: 'The sample’s purchases, oldest first',
    // Its headline, as it breaks where it takes three lines, and its height on two lines at 1280 px.
    headline: ['Your crypto,', 'purchase', 'by purchase.'],
    tall: 137,
    // How far apart three lines stand, in parts of their size; and how wide the page is where the third goes away, with
    // what two lines have from there: in one column, beside the second one, and in one column with wider sides.
    three: 1.16,
    narrows: [
      { size: '100%', edge: 603, two: 1.04 },
      { size: '100%', edge: 1011, two: 1 },
      { size: '150%', edge: 1013, two: 1.04 },
    ],
    // On A4 and on A5, with the 0.4 inch a browser leaves.
    onSheets: [
      { lines: 2, apart: 1.04 },
      { lines: 3, apart: 1.16 },
    ],
    // Where the first screen ends at 320, 360 and 390 px: with the window where it fits, under it where it does not.
    ends: [865, 780, 844],
    // The same where a finger reads the strip, with the line under it that says so.
    touched: [877, 790, 844],
    touch: 'Touch a stripe to see which purchase it is.',
    // The seven ages on 1 June 2035, in the page's order.
    later: [
      '15 years, 2 months',
      '19 years, 6 months',
      '17 years, 5 months',
      '15 years, 5 months',
      '13 years, 5 months',
      '11 years, 5 months',
      '9 years, 5 months',
    ],
    answers: ['Held for', '6 years', '6 years, 1 month', 'Bought 3 January 2024'],
    description:
      'A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it. The record is kept on your own device, with no account.',
  },
  {
    language: 'pt-PT',
    title: 'Proof of Calm: a tua cripto, compra a compra',
    list: 'As compras do exemplo, da mais antiga à mais recente',
    ends: [873, 842, 844],
    headline: ['A tua cripto,', 'compra', 'a compra.'],
    tall: 172,
    // No letter of these words reaches the line under it, so the lines stand as close on three as on two.
    three: 1,
    narrows: [],
    onSheets: [
      { lines: 2, apart: 1 },
      { lines: 3, apart: 1 },
    ],
    touched: [885, 854, 844],
    touch: 'Toca numa risca para veres que compra é.',
    later: [
      '15 anos e 2 meses',
      '19 anos e 6 meses',
      '17 anos e 5 meses',
      '15 anos e 5 meses',
      '13 anos e 5 meses',
      '11 anos e 5 meses',
      '9 anos e 5 meses',
    ],
    answers: ['Contigo há', '6 anos', '6 anos e 1 mês', 'Compra de 3 de janeiro de 2024'],
    description:
      'Um registo privado da cripto que compras: quanto pagaste, quanto vale e há quanto tempo a tens. O registo fica no teu dispositivo, sem conta.',
  },
] as const satisfies readonly {
  language: PageLanguage;
  title: string;
  description: string;
  list: string;
  headline: readonly [string, string, string];
  tall: number;
  three: number;
  narrows: readonly { size: string; edge: number; two: number }[];
  onSheets: readonly { lines: number; apart: number }[];
  ends: readonly number[];
  touched: readonly number[];
  touch: string;
  later: readonly string[];
  answers: readonly [string, string, string, string];
}[];
const FRONTS = LANGUAGES.flatMap((words) => {
  const path = pageLink('landing', words.language);
  return path == null ? [] : [{ ...words, path }];
});

/** Whether the project's device has a finger for its main pointer. */
const byFinger = (page: Page) => page.evaluate(() => matchMedia('(hover: none)').matches);
const textAt = (page: Page, size: string) =>
  page.evaluate((fontSize) => {
    document.documentElement.style.fontSize = fontSize;
  }, size);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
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
const picture = (page: Page) => firstScreen(page).locator('[data-slot="strip-picture"]');

for (const {
  path,
  language,
  title,
  description,
  list,
  headline,
  tall,
  three,
  narrows,
  onSheets,
  ends,
  touched,
  touch,
  later,
  answers,
} of FRONTS) {
  test(`${path} answers with the landing page, noindex, its strip named and one script`, async ({ page }) => {
    await page.addInitScript(recordCspViolations);
    const asked: { url: string; kind: string }[] = [];
    page.on('request', (request) => asked.push({ url: request.url(), kind: request.resourceType() }));
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    for (const [lang, other] of [
      ['en', '/en'],
      ['pt', '/pt'],
    ] as const)
      await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${other}`,
      );
    // No sitemap is written while no page is open (lib/site/indexing.ts), and then the answer is the 404 page.
    for (const map of ['/sitemap-en.xml', '/sitemap-pt.xml'])
      expect(await (await page.request.get(map)).text(), map).not.toContain(`proofofcalm.com${path}<`);
    // A visit asks this site alone, for the document, its sheet, its fonts, its icons and its one script.
    const { origin } = new URL(page.url());
    expect(asked.filter(({ url }) => new URL(url).origin !== origin)).toEqual([]);
    const kinds = ['document', 'stylesheet', 'font', 'image', 'other', 'script'];
    expect(asked.filter(({ kind }) => !kinds.includes(kind))).toEqual([]);
    expect(asked.filter(({ kind }) => kind === 'document')).toHaveLength(1);
    expect(asked.filter(({ kind }) => kind === 'script').map(({ url }) => new URL(url).pathname)).toEqual([
      expect.stringMatching(/^\/assets\/islands\/landing-[A-Z0-9]{8}\.js$/),
    ]);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    const purchases = firstScreen(page).getByRole('list', { name: list, exact: true });
    await expect(purchases).toHaveCount(1);
    expect(await purchases.getByRole('button').count()).toBeGreaterThan(100);
    // The boot script and the module it loads.
    await expect(page.locator('script')).toHaveCount(2);
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });

  // The page's day is the later of the build's and the reader's, so neither clock here depends on the day of the build.
  test(`${path}: the ages in the first screen and of the six purchases move together to the reader's day, and nothing else but the answer and the names in the strip does`, async ({
    page,
  }) => {
    const ages = page.locator('[data-since]');
    /** Every word of the page but the ages that are counted, and the answer to one date and the strip's names, which have tests of their own. */
    const rest = () =>
      page.locator('main').evaluate((main) => {
        const copy = main.cloneNode(true) as HTMLElement;
        for (const age of copy.querySelectorAll('[data-since], [data-bought], [data-slot="strip-list"]')) age.remove();
        return copy.textContent;
      });
    const html = await (await page.request.get(path)).text();
    const built = [...html.matchAll(/ data-since="[^"]*">([^<]*)</g)].map(([, age = '']) => age);
    expect(built).toHaveLength(7);

    await page.clock.setFixedTime(new Date('2019-06-01T12:00:00Z'));
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(ages, 'a clock behind the build').toHaveText(built);
    const before = await rest();

    await page.clock.setFixedTime(new Date('2035-06-01T12:00:00Z'));
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(ages).toHaveText(later);
    expect(await rest()).toBe(before);
  });

  // One shape of the answer is the build's, the other is not; the words of both for every day: landing-answer.test.ts.
  test(`${path}: the answer to one date is counted to the reader's day, on one line and on two`, async ({ page }) => {
    const answer = page.locator('[data-bought]');
    const said = () =>
      answer.locator('p').evaluateAll((lines) =>
        lines.map((line) => {
          const copy = line.cloneNode(true) as HTMLElement;
          for (const hidden of copy.querySelectorAll('[hidden]')) hidden.remove();
          return copy.textContent?.trim();
        }),
      );
    const [heldFor, oneLine, twoLines, bought] = answers;
    for (const { today, age, second } of [
      { today: '2030-01-03', age: oneLine, second: false },
      { today: '2030-02-03', age: twoLines, second: true },
    ]) {
      await page.clock.setFixedTime(new Date(`${today}T12:00:00Z`));
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect.poll(said, `on ${today}`).toEqual([heldFor, age, bought]);
      await expect(answer.locator('[data-answer="first"]')).toBeVisible();
      await expect(answer.locator('[data-answer="second"]')).toBeVisible({ visible: second });
    }
  });

  test(`${path}: the headline takes three lines where it cannot take two, and no letter of one touches the next`, async ({
    page,
  }) => {
    // The page's script would draw every strip anew at each width, which takes WebKit seconds. The style alone is asked.
    await page.route(/\.js$/, (route) => route.abort());
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const title = page.locator('h1');
    /** Its lines, and the smallest room between the lowest letter of one and the highest of the next. */
    const set = () =>
      title.evaluate((title) => {
        const { fontWeight, fontSize, fontFamily } = getComputedStyle(title);
        const pen = document.createElement('canvas').getContext('2d');
        if (!pen) throw new Error('no canvas');
        pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
        const range = document.createRange();
        const lines: { top: number; words: string }[] = [];
        for (const walk = document.createTreeWalker(title, NodeFilter.SHOW_TEXT); walk.nextNode(); ) {
          const text = walk.currentNode as Text;
          for (const { index, 0: word } of text.data.matchAll(/\S+/g)) {
            range.setStart(text, index);
            range.setEnd(text, index + word.length);
            // The box of its letters, which stands the same way on every line. WebKit sets the words that stay together
            // a part of a pixel off those beside them.
            const { top } = range.getBoundingClientRect();
            const line = lines.find((one) => Math.abs(one.top - top) < 1);
            if (line) line.words += ` ${word}`;
            else lines.push({ top, words: word });
          }
        }
        const rooms = lines.slice(1).map(({ top, words }, above) => {
          const before = lines[above] ?? { top: Number.NaN, words: '' };
          const down = pen.measureText(before.words).actualBoundingBoxDescent;
          return top - before.top - down - pen.measureText(words).actualBoundingBoxAscent;
        });
        const apart = Number(getComputedStyle(title).lineHeight.replace('px', '')) / Number(fontSize.replace('px', ''));
        return {
          lines: lines.map(({ words }) => words),
          room: Math.min(...rooms),
          apart: Math.round(apart * 100) / 100,
        };
      });
    for (const { width, size } of [
      { width: page.viewportSize()?.width ?? 0, size: '100%' },
      { width: 320, size: '100%' },
      { width: 360, size: '100%' },
      { width: 390, size: '100%' },
      { width: 430, size: '100%' },
      { width: 900, size: '100%' },
      { width: 900, size: '150%' },
      { width: 1280, size: '150%' },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      await textAt(page, size);
      const { lines, room } = await set();
      const at = `${width} px, text at ${size}`;
      if (lines.length === 2) expect(width, `two lines at ${at}`).toBeGreaterThan(600);
      else {
        expect(lines, at).toEqual(headline);
        expect(room, `between two lines at ${at}`).toBeGreaterThan(0.5);
        // The headline stands close under the links on a phone, and takes none of their height.
        const covered = await page.locator('header a').evaluateAll((links) =>
          links
            .filter((link) => link.getClientRects().length > 0)
            .filter((link) => {
              const box = link.getBoundingClientRect();
              const under = document.elementFromPoint(box.left + box.width / 2, box.bottom - 1);
              return under === null || !link.contains(under);
            })
            .map((link) => link.textContent),
        );
        expect(covered, `links under the headline at ${at}`).toEqual([]);
      }
    }
    // Its lines stand further apart where there are three of them, and nowhere else. Chromium on CI's Linux sets each
    // letter on a whole pixel, so the third line goes away some pixels off there.
    for (const { size, edge, two } of narrows)
      for (const width of [edge - 12, edge + 12]) {
        await page.setViewportSize({ width, height: 800 });
        await textAt(page, size);
        const { lines, apart } = await set();
        const expected = width < edge ? { lines: 3, apart: three } : { lines: 2, apart: two };
        expect({ lines: lines.length, apart }, `${width} px, text at ${size}`).toEqual(expected);
      }
    // On two lines it stands as it always did.
    await page.setViewportSize({ width: 1280, height: 800 });
    await textAt(page, '100%');
    expect((await set()).lines).toEqual([headline[0], `${headline[1]} ${headline[2]}`]);
    const box = await title.boundingBox();
    expect(Math.round(box?.y ?? 0)).toBe(98);
    expect(Math.abs((box?.height ?? 0) - tall)).toBeLessThanOrEqual(1);
  });

  test(`${path}: on paper too the headline's lines stand further apart only where there are three`, async ({
    page,
    browserName,
  }) => {
    // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on WebKit, not a disabled test
    test.skip(browserName !== 'chromium', 'only Chromium prints to a file');
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    // Chromium asks the media questions again while the page is as wide as the sheet.
    const sheets = await page.evaluateHandle(() => {
      const seen: { lines: number; apart: number }[] = [];
      matchMedia('print').addEventListener('change', ({ matches }) => {
        const title = document.querySelector('h1');
        if (!matches || !title) return;
        const { fontSize, lineHeight } = getComputedStyle(title);
        const line = Number(lineHeight.replace('px', ''));
        const apart = line / Number(fontSize.replace('px', ''));
        seen.push({ lines: Math.round(title.clientHeight / line), apart: Math.round(apart * 100) / 100 });
      });
      return seen;
    });
    const margin = { top: '0.4in', right: '0.4in', bottom: '0.4in', left: '0.4in' };
    for (const format of ['A4', 'A5']) await page.pdf({ format, margin });
    await expect.poll(() => sheets.jsonValue()).toEqual(onSheets);
  });

  test(`${path}: the first screen ends where the window does, and holds its picture where it cannot`, async ({
    page,
  }) => {
    // WebKit takes some four seconds to draw the strip's purchases anew at each of the five sizes.
    test.slow();
    await page.goto(path);
    await textAt(page, '100%');
    await page.evaluate(() => document.fonts.ready);
    const [small, middle, large] = (await byFinger(page)) ? touched : ends;
    for (const { width, height, end = 0 } of [
      { width: 320, height: 640, end: small },
      { width: 360, height: 780, end: middle },
      { width: 390, height: 844, end: large },
      { width: 1280, height: 800, end: 800 },
      // Past 900 px it grows no more: the next heading shows under it.
      { width: 1920, height: 1080, end: 984 },
    ]) {
      await page.setViewportSize({ width, height });
      const at = `${width} × ${height} px`;
      const box = await firstScreen(page).boundingBox();
      const bottom = (box?.y ?? 0) + (box?.height ?? 0);
      // Under the window its words decide, and where letters take whole pixels one or two of them take a line more.
      // At 390 px the Portuguese line at its foot has 2 % to spare: on a second line it leaves 10 px under the window.
      const more = end > height ? 48 : width === 390 && language === 'pt-PT' ? 10 : 0;
      expect(bottom, `its end at ${at}`).toBeGreaterThanOrEqual(end - 2);
      expect(bottom, `its end at ${at}`).toBeLessThanOrEqual(end + more + 2);
      const drawn = (await picture(page).boundingBox())?.height ?? 0;
      expect(drawn, `the picture at ${at}`).toBeGreaterThanOrEqual(width < 900 ? 128 : 204);
      expect(await sideways(page), `nothing sideways at ${at}`).toBeLessThanOrEqual(0);
      if (width > 320) expect(await lines(page, BOUGHT), `what was bought is one line at ${at}`).toEqual([1]);
    }
  });

  test(`${path}: where a finger reads the strip a line under it says so, and moves nothing when it comes`, async ({
    page,
  }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/assets/islands/landing-*.js', async (route) => {
      await held;
      await route.continue();
    });
    // The page is loaded only once its script is.
    await page.goto(path, { waitUntil: 'commit' });
    await page.locator('footer').last().waitFor();
    await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
    const hint = firstScreen(page).getByText(touch, { exact: true });
    const places = async () => [
      await hint.boundingBox(),
      await picture(page).boundingBox(),
      await page.locator('section[aria-labelledby="h-hard"]').boundingBox(),
    ];
    const finger = await byFinger(page);
    await expect(hint).toBeHidden();
    const was = await places();
    if (finger) expect(was[0]?.height, 'its room before the script').toBeGreaterThanOrEqual(20);
    else expect(was[0], 'no room under a mouse').toBeNull();
    release();
    await expect(firstScreen(page).locator('[data-slot="strip"] li > button').first()).toBeAttached();
    await expect(hint).toBeVisible({ visible: finger });
    expect(await places()).toEqual(was);
    // It stays once a stripe is read, and paper has no stripe to touch.
    if (finger) {
      await picture(page).tap({ position: { x: 120, y: 60 } });
      await expect(firstScreen(page).locator('[data-said="stripe"]')).toBeVisible();
      await expect(hint).toBeVisible();
    }
    await page.emulateMedia({ media: 'print' });
    await expect(hint).toBeHidden();
    expect(await hint.boundingBox()).toBeNull();
  });

  test.describe(`${path} without scripts`, () => {
    test.use({ javaScriptEnabled: false });
    test('nothing says that a stripe can be touched, and no room is left for it', async ({ page }) => {
      await page.goto(path);
      const hint = firstScreen(page).getByText(touch, { exact: true });
      await expect(hint).toBeAttached();
      await expect(hint).toBeHidden();
      expect(await hint.boundingBox()).toBeNull();
    });
  });

  test(`${path}: with larger text nothing goes sideways and no heading breaks a word`, async ({ page }) => {
    // Twenty settings of the page, each laid out twice: WebKit needs more than the usual time while other tests run.
    test.slow();
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const headings = page.locator('main :is(h1, h2)');
    await expect(headings).toHaveCount(7);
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

  test(`${path}: every part stands in the same two columns, its heading whole and clear of the second`, async ({
    page,
  }) => {
    await page.goto(path);
    await textAt(page, '100%');
    await page.evaluate(() => document.fonts.ready);
    // As drawn: five twelfths of the page without its right side, and the rest up to that side.
    for (const { width, starts, ends } of [
      { width: 900, starts: 351.7, ends: 844 },
      { width: 1024, starts: 403.3, ends: 968 },
      { width: 1280, starts: 510, ends: 1224 },
      { width: 1920, starts: 776.7, ends: 1864 },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const parts = await page.locator('main > section[aria-labelledby]').evaluateAll((sections) =>
        sections.map((section) => {
          const heading = section.querySelector('h2');
          if (!heading) throw new Error('a part without its heading');
          const side = heading.getBoundingClientRect().left + 1;
          const others = [...section.children].filter(
            (child) => child !== heading && child.getClientRects().length > 0,
          );
          // One box stands beside the heading, or several, in two columns of their own.
          const beside = others.filter((child) => child.getBoundingClientRect().left > side);
          const below = others.find((child) => !beside.includes(child));
          if (beside.length === 0) throw new Error('a part without its second column');
          const boxes = beside.map((child) => child.getBoundingClientRect());
          const box = {
            left: Math.min(...boxes.map(({ left }) => left)),
            right: Math.max(...boxes.map(({ right }) => right)),
            top: Math.min(...boxes.map(({ top }) => top)),
          };
          const sides = beside.map((child) => getComputedStyle(child));
          const words = () => {
            const drawn = document.createRange();
            drawn.selectNodeContents(heading);
            const boxes = [...drawn.getClientRects()].filter(({ width }) => width > 0);
            const middles = boxes.map(({ top, bottom }) => Math.round((top + bottom) / 2));
            return { right: Math.max(...boxes.map(({ right }) => right)), lines: new Set(middles).size };
          };
          const { right, lines } = words();
          // A line is 2 to 3 % wider where letters take whole pixels, so there has to be room for a little more.
          heading.style.letterSpacing = `calc(${getComputedStyle(heading).letterSpacing} + 0.1px)`;
          const wider = words().lines;
          heading.style.letterSpacing = '';
          return {
            part: heading.id,
            left: box.left,
            right: box.right,
            sides: [...new Set(sides.map(({ paddingLeft, paddingRight }) => `${paddingLeft} ${paddingRight}`))].join(),
            under: below ? below.getBoundingClientRect().top - heading.getBoundingClientRect().bottom : 0,
            top: box.top - heading.getBoundingClientRect().top,
            clear: box.left - right,
            lines: Math.max(lines, wider),
          };
        }),
      );
      expect(parts).toHaveLength(5);
      for (const { part, left, right, sides, under, top, clear, lines } of parts) {
        const at = `${part} at ${width} px`;
        expect(Math.abs(left - starts), `the second column of ${at} starts at ${left}`).toBeLessThanOrEqual(1);
        expect(Math.abs(right - ends), `the second column of ${at} ends at ${right}`).toBeLessThanOrEqual(1);
        expect(sides, `the page's side is the grid's alone, ${at}`).toBe('0px 0px');
        expect(Math.abs(top), `it starts with its heading, ${at}`).toBeLessThanOrEqual(1);
        // A tall second column leaves the heading's row as high as the heading.
        expect(Math.abs(under), `what follows the heading of ${at} is straight under it`).toBeLessThanOrEqual(1);
        // Built with 24 px or more; the rest is for letters that are wider elsewhere.
        expect(clear, `air beside the heading of ${at}`).toBeGreaterThanOrEqual(16);
        expect(lines, `the lines of the heading of ${at}`).toBeLessThanOrEqual(2);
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
    expect(headings).toHaveLength(6);
    for (const heading of headings)
      expect(Math.abs(heading - brand), 'on paper the text starts where the mark does').toBeLessThanOrEqual(1);
  });
}

test.describe('the samples on a hard day', () => {
  const HARD = {
    en: { label: 'Choose a sample', names: ['Three weeks', 'Three years', 'Eleven years'] },
    'pt-PT': { label: 'Escolher um exemplo', names: ['Três semanas', 'Três anos', 'Onze anos'] },
  } as const;
  const part = (page: Page) => page.locator('section[aria-labelledby="h-hard"]');
  const choose = (page: Page, name: string) => part(page).locator('label').filter({ hasText: name }).click();
  const boxes = (page: Page) => part(page).locator('div[data-sample]');
  /** The names a screen reader has for the page's lists and pictures, each kind in the page's order. */
  const spoken = async (page: Page) => {
    const tree = await page.locator('main').ariaSnapshot();
    // A name with a colon in it has its whole line in quotes.
    return ['list', 'img'].map((role) =>
      Array.from(tree.matchAll(new RegExp(`^ *- '?${role} "(.*?)"`, 'gm')), ([, name]) => name),
    );
  };
  /** Which samples show: of each the box with its figures and the sentence beside them. */
  const shown = (page: Page) =>
    part(page)
      .locator('[data-sample]')
      .evaluateAll((all) =>
        all.filter((one) => one.getClientRects().length > 0).map((one) => one.getAttribute('data-sample')),
      );
  /** Sets the letters this much wider apart: Chromium on Linux sets each on a whole pixel. */
  const letters = (parts: Locator, px: number) =>
    parts.evaluateAll((all, more) => {
      for (const one of all as HTMLElement[]) {
        one.style.letterSpacing = '';
        if (more > 0)
          one.style.letterSpacing = `calc(${getComputedStyle(one).letterSpacing.replace('normal', '0px')} + ${more}px)`;
      }
    }, px);
  /** The smallest distance from the words in the parts to the left and right sides of the box they must stay in. */
  const room = (page: Page, parts: string, within: string) =>
    part(page)
      .locator(parts)
      .evaluateAll((elements, box) => {
        const rooms = elements
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => {
            const words = document.createRange();
            words.selectNodeContents(element);
            // A button's own box fills its label.
            const button = element.querySelector('input');
            if (button) words.setStartAfter(button);
            const { left, right } = words.getBoundingClientRect();
            const sides = element.closest(box)?.getBoundingClientRect() ?? new DOMRect(Number.NaN);
            return Math.min(left - sides.left, sides.right - right);
          });
        return rooms.length > 0 ? Math.min(...rooms) : Number.NaN;
      }, within);

  for (const { path, language } of FRONTS) {
    const { label, names } = HARD[language];

    test(`${path}: with each sample every list and every picture has a name of its own`, async ({ page }) => {
      const LANDING = {
        en: {
          six: 'Six purchases and what each one cost. Sample data, not yours.',
          strip: (name: string) => `${name}: the purchases, oldest first`,
          chart: (name: string) => `${name}: what the purchases have been worth, over time`,
        },
        'pt-PT': {
          six: 'Seis compras e quanto custou cada uma. Dados de exemplo, não são os teus.',
          strip: (name: string) => `${name}: as compras, da mais antiga à mais recente`,
          chart: (name: string) => `${name}: o valor das compras ao longo do tempo`,
        },
      }[language];
      const first = LANGUAGES.find((each) => each.language === language)?.list;
      await page.goto(path);
      for (const name of names) {
        await choose(page, name);
        const [lists, pictures] = await spoken(page);
        expect(lists).toEqual([first, LANDING.strip(name), LANDING.six]);
        // The first weeks have a calendar, which is a group, and the script makes each chart a slider of the same name.
        expect(pictures).toEqual([]);
        await expect(page.getByRole('slider')).toHaveCount(name === names[0] ? 0 : 1);
        if (name !== names[0]) await expect(page.getByRole('slider', { name: LANDING.chart(name) })).toBeVisible();
      }
    });

    test(`${path}: the name of the choice stands over its buttons, with more air under them than over them`, async ({
      page,
    }) => {
      await page.goto(path);
      const group = page.getByRole('group', { name: label, exact: true });
      const name = group.getByText(label, { exact: true });
      await expect(name).toBeVisible();
      await expect(name).toHaveCSS('font-weight', '600');
      const places = () =>
        group.evaluate((choice) => {
          const box = (one?: Element | null) => one?.getBoundingClientRect() ?? new DOMRect(Number.NaN);
          // The frame round the buttons: the edge of a button lies on it.
          const [words, buttons] = [box(choice.querySelector('legend')), box(choice.querySelector('legend + div'))];
          const text = box(choice.previousElementSibling);
          const samples = [...(choice.closest('section')?.querySelectorAll('div[data-sample]') ?? [])];
          const sample = box(samples.find((one) => one.getClientRects().length > 0));
          return { over: words.top - text.bottom, gap: buttons.top - words.bottom, under: sample.top - buttons.bottom };
        });
      await page.setViewportSize({ width: 390, height: 844 });
      const { over, gap, under } = await places();
      expect(over, 'over the name').toBeGreaterThanOrEqual(19);
      expect(gap, 'between the name and its buttons').toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(6);
      expect(under, 'between the buttons and the sample').toBeGreaterThanOrEqual(23);
    });

    test(`${path}: a click and the arrow keys change the sample, one shown at a time`, async ({ page }) => {
      await page.goto(path);
      const group = page.getByRole('group', { name: label, exact: true });
      const radio = (name: string) => group.getByRole('radio', { name, exact: true });
      await expect(radio(names[1])).toBeChecked();
      expect(await shown(page)).toEqual(['threeYears', 'threeYears']);

      await choose(page, names[0]);
      expect(await shown(page)).toEqual(['weeks', 'weeks']);
      await choose(page, names[2]);
      expect(await shown(page)).toEqual(['elevenYears', 'elevenYears']);

      await page.goto(path);
      await radio(names[1]).focus();
      // Asked before the arrows: WebKit takes a radio button they lead to for one that was clicked, and draws no ring.
      const ring = group.locator('label', { has: page.locator(':focus') });
      await expect(ring).toHaveText(names[1]);
      await expect(ring).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press('ArrowRight');
      await expect(radio(names[2])).toBeChecked();
      expect(await shown(page)).toEqual(['elevenYears', 'elevenYears']);
      await page.keyboard.press('ArrowLeft');
      expect(await shown(page)).toEqual(['threeYears', 'threeYears']);
      // The three are one stop of the Tab key.
      await page.keyboard.press('Tab');
      await expect(group.locator(':focus')).toHaveCount(0);
    });

    test(`${path}: every sample fits, and no word of it is cut`, async ({ page }) => {
      // Three samples at seventeen sizes.
      test.slow();
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      // With its hyphens the page parts a long word well. Without them every word still has to fit.
      await part(page)
        .locator('*')
        .evaluateAll((all) => {
          for (const one of all as HTMLElement[]) one.style.hyphens = 'manual';
        });
      for (const { widths, sizes } of [
        { widths: [320, 360, 390, 430], sizes: ['100%', '200%'] },
        { widths: [900, 1024, 1280], sizes: ['100%', '150%', '200%'] },
      ])
        for (const width of widths) {
          await page.setViewportSize({ width, height: 800 });
          for (const size of sizes) {
            await textAt(page, size);
            for (const name of names) {
              await part(page)
                .getByRole('radio', { name, exact: true })
                .evaluate((one: HTMLInputElement) => one.click());
              const at = `${name}, ${width} px with the text at ${size}`;
              expect(await sideways(page), `nothing sideways at ${at}`).toBeLessThanOrEqual(0);
              const standing = 'div[data-sample] [data-rest] > p';
              expect(await room(page, standing, 'body'), `the figure at ${at}`).toBeGreaterThanOrEqual(6);
              if (name !== names[0])
                expect(
                  await room(page, '[data-slot="worth-chart"] text', 'body'),
                  `the chart at ${at}`,
                ).toBeGreaterThanOrEqual(0);
              const words = part(page).locator('label, div[data-sample] :is(p, h3)');
              expect(await words.evaluateAll(brokenWords), `no word broken at ${at}`).toEqual([]);
              const wider = part(page).locator('label, div[data-sample] h3');
              await letters(wider, 0.5);
              expect(await wider.evaluateAll(brokenWords), `nor with wider letters at ${at}`).toEqual([]);
              await letters(wider, 0);
            }
            expect(await room(page, 'label', 'label'), `the buttons at ${width} px and ${size}`).toBeGreaterThanOrEqual(
              3,
            );
          }
        }
    });

    test(`${path}: paper holds the chosen sample alone, and no buttons`, async ({ page }) => {
      await page.goto(path);
      await choose(page, names[2]);
      // The button of the first screen leads to the samples, and a sheet has nowhere to lead.
      const way = firstScreen(page).locator('a[href="#h-hard"]');
      await expect(way).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      expect(await shown(page)).toEqual(['elevenYears', 'elevenYears']);
      await expect(part(page).locator('fieldset')).toBeHidden();
      await expect(way).toBeHidden();
    });

    test(`${path}: paper cuts no picture of a sample in two`, async ({ page }) => {
      await page.goto(path);
      // A4, in the pixels of a page.
      await page.setViewportSize({ width: 794, height: 1123 });
      const cut: string[] = [];
      for (const [name, pictures] of [
        [names[0], ['strip', 'first-weeks']],
        [names[1], ['strip', 'worth-chart']],
      ] as const) {
        await page.emulateMedia({ media: 'screen' });
        await choose(page, name);
        await page.emulateMedia({ media: 'print' });
        for (const slot of pictures) {
          const drawn = boxes(page).locator(`[data-slot="${slot}"]:visible`);
          await expect(drawn, `${slot} of ${name}`).toHaveCount(1);
          // The strip holds its own lines, and the calendar's title is over it: what stays whole has to hold both.
          const whole = await drawn.evaluate((one) => {
            let holder: Element | null = one;
            while (holder && getComputedStyle(holder).breakInside !== 'avoid') holder = holder.parentElement;
            const title = one.matches('[data-slot="first-weeks"]') ? 'h3' : '*';
            return holder?.querySelector(title) != null;
          });
          if (!whole) cut.push(`${slot} of ${name}`);
        }
      }
      expect(cut).toEqual([]);
    });

    test(`${path}: a browser that lacks :has() shows all three, named, and no buttons`, async ({ page }) => {
      await page.route('**/*.css', async (route) => {
        const response = await route.fetch();
        const sheet = await response.text();
        expect(sheet).toContain('selector(:has(*))');
        await route.fulfill({ response, body: sheet.replaceAll('selector(:has(*))', 'selector(:lacks(*))') });
      });
      await page.goto(path);
      const all = ['weeks', 'threeYears', 'elevenYears'];
      expect(await shown(page)).toEqual([...all, ...all]);
      await expect(part(page).locator('fieldset')).toBeHidden();
      for (const [index, name] of names.entries())
        await expect(boxes(page).nth(index).getByRole('heading', { name, exact: true })).toBeVisible();
    });
  }
});

test.describe('with one date', () => {
  /** Ages of every length of the large line, each with its part of the field (src/site/landing/answer.tsx). */
  const AGES = [
    'hoje',
    'today',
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
    4: '36cqi',
    5: '31.2cqi',
    6: '26cqi',
    7: '22.2cqi',
    8: '19.5cqi',
    9: '17.3cqi',
  };

  for (const { path } of FRONTS) {
    test(`${path}: the age fits on its field, and the field beside its text or under it`, async ({ page }) => {
      // Seventeen settings, each laid out anew.
      test.slow();
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const part = page.locator('section[aria-labelledby="h-date"]');
      const [title, lead, field] = [part.locator('h2'), part.locator('h2 + div'), part.locator('[data-bought]')];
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
            expect(answer.height, `the field at ${at}`).toBeGreaterThanOrEqual(width < 900 ? 308 : 330);
            // 12 px in the size of the text, and little more where the field is the taller of the two.
            const gap = (await box(lead.locator('p').first())).top - heading.bottom;
            expect(gap, `the text follows its heading at ${at}`).toBeLessThanOrEqual(
              (12 * parseInt(size, 10)) / 100 + 8,
            );
            if (width >= 900 && size === '100%') {
              expect(Math.abs(answer.top - heading.top), `beside its heading at ${at}`).toBeLessThanOrEqual(1);
              expect(answer.left, `and beside its text at ${at}`).toBeGreaterThanOrEqual(text.right);
              const words = await title.evaluate((heading) => {
                const drawn = document.createRange();
                drawn.selectNodeContents(heading);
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
      const field = page.locator('[data-bought]');
      await expect(field).toHaveCSS('print-color-adjust', 'exact');
      await expect(field).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    });
  }
});

// What the app will do, where the record stays, who makes it, and the end (src/site/landing/plain.tsx and end.tsx).
test.describe('the landing page’s plain parts and its end', () => {
  const LARGEST: Record<PageLanguage, { age: string; paid: string }> = {
    en: { age: '8 years, 11 months', paid: '€1,500.00' },
    'pt-PT': { age: '8 anos e 11 meses', paid: '1500,00\u00a0€' },
  };
  const WIDTHS = [
    { widths: [320, 360, 390, 430], sizes: ['100%', '200%'] },
    { widths: [900, 1024, 1280], sizes: ['100%', '150%', '200%'] },
  ];
  const plain = (page: Page) => page.locator('section[aria-labelledby="h-plain"]');
  const end = (page: Page) => page.locator('main > :last-child');

  /** The relative luminance of a computed colour, as WCAG reckons it. */
  const luminance = (colour: string) => {
    const [red = 0, green = 0, blue = 0] = (colour.match(/[\d.]+/g) ?? []).map((part) => {
      const value = Number(part) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };

  /** Where the words of an element are drawn: their outer edges, and how many lines they take. */
  const words = (element: Element) => {
    const drawn = document.createRange();
    drawn.selectNodeContents(element);
    const boxes = [...drawn.getClientRects()].filter(({ width }) => width > 0);
    return {
      left: Math.min(...boxes.map(({ left }) => left)),
      right: Math.max(...boxes.map(({ right }) => right)),
      lines: new Set(boxes.map(({ top, bottom }) => Math.round((top + bottom) / 2))).size,
    };
  };

  /** What is seen between the large sentence, the one under it and the first line after both. */
  const spacesBetween = (column: Element) => {
    const [sentences, ...rest] = column.children;
    const [large, under, after] = [...(sentences?.children ?? []), ...rest].map((part) => {
      const drawn = document.createRange();
      drawn.selectNodeContents(part.querySelector('h3, a') ?? part);
      const boxes = [...drawn.getClientRects()];
      return {
        top: Math.min(...boxes.map(({ top }) => top)),
        bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
      };
    });
    if (!large || !under || !after) throw new Error('a part without its two sentences and what follows them');
    return [under.top - large.bottom, after.top - under.bottom];
  };

  for (const { path, language } of FRONTS) {
    test(`${path}: each purchase fits its row at the longest age and the largest sum there can be`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const rows = plain(page).getByRole('listitem');
      await expect(rows).toHaveCount(6);
      await rows.nth(1).evaluate((row, { age, paid }) => {
        const [title, value] = row.querySelectorAll('.font-strong > span');
        if (!title || !value) throw new Error('a row without its age and its sum');
        title.textContent = age;
        value.textContent = paid;
      }, LARGEST[language]);
      for (const { widths, sizes } of WIDTHS)
        for (const width of widths) {
          await page.setViewportSize({ width, height: 800 });
          for (const size of sizes) {
            const at = `${width} px with the text at ${size}`;
            await textAt(page, size);
            const spaces = await rows.evaluateAll((items) =>
              items.map((row) => {
                const [title, value] = [...row.querySelectorAll('.font-strong > span')].map((part) => {
                  const drawn = document.createRange();
                  // An age stands in an element of its own, whose box would count as a line more.
                  drawn.selectNodeContents(part.querySelector('[data-since]') ?? part);
                  return { lines: drawn.getClientRects().length, box: drawn.getBoundingClientRect() };
                });
                if (!title || !value) throw new Error('a row without its age and its sum');
                const beside = Math.abs(title.box.top - value.box.top) < 4;
                return {
                  age: title.lines,
                  sum: value.lines,
                  beside,
                  // Beside the age, the space between the two; under it, what the sum leaves of the row.
                  room: value.box.left - (beside ? title.box.right : row.getBoundingClientRect().left),
                  over: value.box.right - row.getBoundingClientRect().right,
                };
              }),
            );
            for (const { age, sum, beside, room, over } of spaces) {
              expect(sum, `a sum on one line at ${at}`).toBe(1);
              if (size === '100%') expect(age, `an age on one line at ${at}`).toBe(1);
              if (size === '100%' && width !== 900) expect(beside, `a sum beside its age at ${at}`).toBe(true);
              expect(room, `room before the sum at ${at}`).toBeGreaterThanOrEqual(6);
              expect(over, `no sum past its row at ${at}`).toBeLessThanOrEqual(0.5);
            }
          }
        }
    });

    test(`${path}: the end keeps its two lines with room to spare, and no sentence is larger than its heading or smaller than the text`, async ({
      page,
    }) => {
      // Every width at every size of text, each laid out anew and read in a dozen places.
      test.slow();
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const field = end(page).locator('> :first-child');
      const say = field.locator('p');
      const when = end(page).locator('> :last-child > p').first();
      const fontSize = (element: Element) => Number(getComputedStyle(element).fontSize.replace('px', ''));
      /** The lines that end in a word of one letter, as «a», or hold nothing else. */
      const dangling = (element: Element) => {
        const lines = new Map<number, string>();
        const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = text.nextNode(); node; node = text.nextNode())
          for (const [at, letter] of [...(node.textContent ?? '')].entries()) {
            const range = document.createRange();
            range.setStart(node, at);
            range.setEnd(node, at + 1);
            const top = Math.round([...range.getClientRects()].at(-1)?.top ?? Number.NaN);
            lines.set(top, (lines.get(top) ?? '') + letter);
          }
        return [...lines.values()].map((line) => line.trim()).filter((line) => /(?:^|\s)\p{L}$/u.test(line));
      };
      // Last, the page is only just wide enough for two columns: a heading is smallest there beside its first sentence,
      // and the button of the day is wider than its column unless it gives way.
      for (const { widths, sizes } of [...WIDTHS, { widths: [980, 1000], sizes: ['125%'] }])
        for (const width of widths) {
          await page.setViewportSize({ width, height: 800 });
          for (const size of sizes) {
            const at = `${width} px with the text at ${size}`;
            await textAt(page, size);
            expect(await sideways(page), `nothing sideways at ${at}`).toBeLessThanOrEqual(0);
            const { right, lines: taken } = await say.evaluate(words);
            const edge = await say.evaluate((p) => {
              const column = p.parentElement as HTMLElement;
              return (
                column.getBoundingClientRect().right - Number(getComputedStyle(column).paddingRight.replace('px', ''))
              );
            });
            const text = await page.locator('main').evaluate(fontSize);
            const sizeOf = { say: await say.evaluate(fontSize), when: await when.evaluate(fontSize) };
            expect(sizeOf.say, `the sentence is no smaller than the text at ${at}`).toBeGreaterThanOrEqual(text);
            expect(sizeOf.when, `the day is no smaller than the text at ${at}`).toBeGreaterThanOrEqual(text);
            // At the size of the text itself a small phone has no room for a whole half of the sentence.
            if (sizeOf.say > text) expect(taken, `two lines at ${at}`).toBe(2);
            else expect(taken, `at most four lines at ${at}`).toBeLessThanOrEqual(4);
            // Its break is written in, so a line that grows with its letters has nowhere to go, but for the one that wraps.
            const least = sizeOf.say > text ? 6 : 0;
            expect(edge - right, `room at the end of a line at ${at}`).toBeGreaterThanOrEqual(least);
            // The sentence with the day breaks by itself, a word earlier or later: two lines hold it, and wider letters too.
            for (const wider of [0.5, 0]) {
              await when.evaluate((p: HTMLElement, by) => {
                p.style.letterSpacing = '';
                p.style.letterSpacing = `calc(${getComputedStyle(p).letterSpacing} + ${by}px)`;
              }, wider);
              const { lines } = await when.evaluate(words);
              const most = sizeOf.when > text ? 2 : 4;
              expect(lines, `at most ${most} lines at ${at}, letters ${wider} px wider`).toBeLessThanOrEqual(most);
              expect(
                await when.evaluate(dangling),
                `no line ends in a lone letter at ${at}, ${wider} px wider`,
              ).toEqual([]);
            }
            const box = await field.boundingBox();
            expect(box?.x, `the field starts at the page's edge at ${at}`).toBe(0);
            const spaces: number[][] = [];
            for (const part of ['h-private', 'h-maker']) {
              const section = page.locator(`section[aria-labelledby="${part}"]`);
              const heading = await section.locator('h2').evaluate(fontSize);
              const large = await section.locator('p').first().evaluate(fontSize);
              expect(large, `the first sentence under ${part} is no larger than it at ${at}`).toBeLessThanOrEqual(
                heading,
              );
              spaces.push(await section.locator('> :last-child').evaluate(spacesBetween));
            }
            const [stays = [], makes = []] = spaces;
            // A link on two lines fills its 44 px, so its words stand nearer to what is over them than one line in the middle.
            const { lines: who } = await page.locator('section[aria-labelledby="h-maker"] a').evaluate(words);
            for (const [index, space] of (who > 1 ? makes.slice(0, 1) : makes).entries())
              expect(
                Math.abs((stays[index] ?? 0) - space),
                `both parts space their lines alike at ${at}`,
              ).toBeLessThanOrEqual(1);
          }
        }
    });

    test(`${path}: no smaller heading and no button breaks a word, and each link is 44 px high`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const parts = page.locator('main h3, main > :last-child > div > p:not(a + p), main > :last-child a');
      expect(await parts.count()).toBeGreaterThanOrEqual(10);
      const widen = (elements: Element[], by: string) => {
        for (const element of elements as HTMLElement[]) {
          element.style.letterSpacing = '';
          if (by)
            element.style.letterSpacing = `calc(${getComputedStyle(element).letterSpacing.replace('normal', '0px')} + ${by})`;
        }
      };
      for (const { widths, sizes } of WIDTHS)
        for (const width of widths) {
          await page.setViewportSize({ width, height: 800 });
          for (const size of sizes) {
            const at = `${width} px with the text at ${size}`;
            await textAt(page, size);
            expect(await parts.evaluateAll(brokenWords), `no word broken at ${at}`).toEqual([]);
            await parts.evaluateAll(widen, '0.5px');
            expect(await parts.evaluateAll(brokenWords), `nor with wider letters at ${at}`).toEqual([]);
            await parts.evaluateAll(widen, '');
          }
        }
      await textAt(page, '100%');
      const links = page.locator('main > section:not(:has(h1)) a, main > :last-child a');
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        const name = await link.textContent();
        expect(box?.height, `the height of «${name}»`).toBeGreaterThanOrEqual(44);
        expect(box?.width, `the width of «${name}»`).toBeGreaterThanOrEqual(44);
      }
    });

    test(`${path}: in one column what it will keep comes before the six purchases, to the eye and to a screen reader`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 390, 899]) {
        await page.setViewportSize({ width, height: 800 });
        const parts = await plain(page)
          .locator('> *')
          .evaluateAll((all) =>
            all.map((part) => ({
              is: part.querySelector('ul') ? 'purchases' : part.matches('h2') ? 'heading' : 'answer',
              top: part.getBoundingClientRect().top,
              bottom: part.getBoundingClientRect().bottom,
            })),
          );
        expect(parts.map(({ is }) => is)).toEqual(['heading', 'answer', 'purchases', 'answer', 'answer', 'answer']);
        for (const [index, { top }] of parts.entries())
          expect(top, `part ${index} under the one before it at ${width} px`).toBeGreaterThanOrEqual(
            (parts[index - 1]?.bottom ?? top) - 0.5,
          );
      }
      // The same order on a wide page, where the eye has two columns to choose from.
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        const heard = (await plain(page).ariaSnapshot()).match(/^ *- (?:heading(?=.*level=3)|list\b)/gm) ?? [];
        expect(
          heard.map((line) => line.trim().slice(2)),
          `heard at ${width} px`,
        ).toEqual(['heading', 'list', 'heading', 'heading', 'heading']);
      }
    });

    test(`${path}: the last line takes two lines on a phone and on a computer, with wider letters too`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await textAt(page, '100%');
      const say = end(page).locator('> :first-child p');
      for (const width of [320, 390, 900, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        // Half a pixel a letter is more than Chromium on Linux adds.
        for (const wider of [0.5, 0]) {
          await say.evaluate((p: HTMLElement, by) => {
            p.style.letterSpacing = '';
            p.style.letterSpacing = `calc(${getComputedStyle(p).letterSpacing} + ${by}px)`;
          }, wider);
          expect((await say.evaluate(words)).lines, `at ${width} px, letters ${wider} px wider`).toBe(2);
        }
      }
    });

    test(`${path}: the field at the end is the first shade by night too, its words read on it, and paper has the day's`, async ({
      page,
    }) => {
      const field = end(page).locator('> :first-child');
      const colours = async () => {
        const [ground = '', ink = '', around = ''] = await field.evaluate((element) => [
          getComputedStyle(element).backgroundColor,
          getComputedStyle(element.querySelector('p') as Element).color,
          getComputedStyle(document.body).backgroundColor,
        ]);
        return { ground, ink, around };
      };
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(path);
      const day = await colours();
      expect(day.ground).toBe('rgb(245, 222, 204)');
      await page.emulateMedia({ colorScheme: 'dark' });
      const night = await colours();
      // The first shade itself, as on the strips by night; the ink is dark, also while the page's words are light.
      expect(night.ground).toBe('rgb(252, 192, 136)');
      expect(luminance(night.ground)).toBeGreaterThan(luminance(night.around) + 0.4);
      for (const { ground, ink } of [day, night])
        expect((luminance(ground) + 0.05) / (luminance(ink) + 0.05), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      await page.emulateMedia({ colorScheme: 'dark', media: 'print' });
      expect((await colours()).ground, 'on paper').toBe(day.ground);
    });

    test(`${path}: two columns on a computer, one with larger text, and nothing tinted or cut on paper`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.setViewportSize({ width: 1280, height: 800 });
      await textAt(page, '100%');
      const box = async (at: string) => {
        const found = await page.locator(at).first().boundingBox();
        if (!found) throw new Error(`nothing drawn at ${at}`);
        return found;
      };
      const PLAIN = 'section[aria-labelledby="h-plain"]';
      const heading = await box('#h-plain');
      const sample = await box(`${PLAIN} ul`);
      const answers = async () => {
        const all = plain(page)
          .locator('> div')
          .filter({ has: page.locator('h3') });
        await expect(all).toHaveCount(4);
        return all.evaluateAll((found) => found.map((answer) => answer.getBoundingClientRect().toJSON() as DOMRect));
      };
      const [keep = heading, read = heading, leave = heading, cost = heading] = await answers();
      // The sample follows its heading and the answers start at the heading's height, whichever column is taller.
      expect(sample.y - heading.y - heading.height, 'the sample under its heading').toBeLessThan(100);
      for (const first of [keep, read])
        expect(Math.abs(first.y - heading.y), 'the answers beside the heading').toBeLessThanOrEqual(1);
      for (const left of [keep, leave]) expect(left.x).toBeGreaterThan(sample.x + sample.width);
      // Two by two: the second pair starts where the longer text of the first ends, and the six purchases push neither.
      for (const right of [read, cost]) expect(right.x).toBeGreaterThan(keep.x + keep.width);
      expect(Math.abs(cost.y - leave.y), 'the second pair on one line').toBeLessThanOrEqual(1);
      const ends = Math.max(keep.y + keep.height, read.y + read.height);
      expect(Math.abs(leave.y - ends), 'the second pair straight under the first').toBeLessThanOrEqual(1);
      expect(leave.y, 'beside the purchases and not under them').toBeLessThan(sample.y + sample.height / 2);
      const day = await box('main > :last-child > :last-child');
      const field = await box('main > :last-child > :first-child');
      expect(day.x, 'the day beside the field').toBeGreaterThanOrEqual(field.x + field.width - 1);
      await textAt(page, '200%');
      const [over = heading, ...under] = await answers();
      const list = await box(`${PLAIN} ul`);
      expect(over.y, 'one column with the text at 200%').toBeLessThan(list.y);
      for (const answer of under) expect(answer.y).toBeGreaterThanOrEqual(list.y + list.height - 1);
      await textAt(page, '100%');
      await page.emulateMedia({ media: 'print' });
      const cuts = await plain(page)
        .getByRole('listitem')
        .evaluateAll((rows) => rows.map((row) => getComputedStyle(row).breakInside));
      expect(cuts).toEqual(Array(6).fill('avoid'));
      // «Is not sent to us» stands only with what does leave, in the sentence under it (docs/LEGAL.md §4).
      for (const part of ['h-private', 'h-maker']) {
        const opening = page.locator(`section[aria-labelledby="${part}"] p`).first().locator('..');
        await expect(opening, `the sentences under ${part} are not parted`).toHaveCSS('break-inside', 'avoid');
        await expect(opening.locator('> p')).toHaveCount(2);
      }
      const headings = await page
        .locator('main > section[aria-labelledby] > h2')
        .evaluateAll((all) => all.map((heading) => getComputedStyle(heading).breakInside));
      expect(headings, 'no sheet ends inside a heading').toEqual(Array(5).fill('avoid'));
      const purchases = plain(page).getByRole('list').locator('..');
      await expect(purchases, 'the six purchases and the lines over them').toHaveCSS('break-inside', 'avoid');
      await expect(purchases.locator('> p')).toHaveCount(2);
    });

    test(`${path}: on sheets of any height headings, what a sample is worth and the six purchases stay whole`, async ({
      page,
      browserName,
    }) => {
      // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on WebKit, not a disabled test
      test.skip(browserName !== 'chromium', 'only Chromium prints to a file');
      // Twenty-eight files.
      test.slow();
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const torn: string[] = [];
      await onManySheets(page, (parts, at) => {
        torn.push(...tornHeadings(parts).map((heading) => `${heading}, ${at}`));
        const list = parts.findIndex(
          ({ kind }, index) => kind === 'L' && parts.slice(index + 1, index + 7).every((part) => part.kind === 'LI'),
        );
        const six = parts.slice(list - 2, list + 7);
        expect(six.map(({ kind }) => kind)).toEqual(['P', 'P', 'L', ...Array(6).fill('LI')]);
        const sheets = [...new Set(six.flatMap((part) => part.sheets))];
        if (sheets.length > 1) torn.push(`the six purchases on ${sheets.join(' and ')}, ${at}`);
        // Under the heading of the hard day two sentences, and then the four lines over the sample's strip.
        const hard = parts.findIndex(({ kind }) => kind === 'H2');
        const worth = parts.slice(hard + 3, hard + 7);
        expect(worth.map(({ kind }) => kind)).toEqual(['P', 'P', 'P', 'P']);
        const on = [...new Set(worth.flatMap((part) => part.sheets))];
        if (on.length > 1) torn.push(`what the sample is worth on ${on.join(' and ')}, ${at}`);
      });
      expect(torn).toEqual([]);
    });

    test(`${path}: a window of any width prints the same sheets, also while a stripe is read`, async ({
      page,
      browserName,
    }) => {
      // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on WebKit, not a disabled test
      test.skip(browserName !== 'chromium', 'only Chromium prints to a file');
      const first = firstScreen(page);
      const sheetsFrom = async (width: number, format: string, reader: 'nobody' | 'a mouse' | 'the keys') => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        // What the script lays over each strip is as wide as the window, and a sheet is not.
        for (const strip of await page.locator('[data-slot="strip"]:has(+ template)').all())
          if (await strip.isVisible()) await expect(strip.locator('li > button').first()).toBeAttached();
        if (reader === 'the keys') {
          // The focus stays on the stripe, and a ring round it would be printed as a part of its own.
          await first.locator('li > button').last().focus();
          await page.keyboard.press('ArrowLeft');
          await expect(first.locator('[data-said="stripe"]')).toBeVisible();
        }
        if (reader === 'a mouse') {
          const list = await first.locator('[data-slot="strip-list"]').boundingBox();
          const [x, y, wide] = [list?.x ?? 0, list?.y ?? 0, list?.width ?? 0];
          await expect(async () => {
            await page.mouse.move(x + wide * 0.6, y + 40);
            await page.mouse.move(x + wide * 0.5, y + 40);
            await expect(first.locator('[data-said="stripe"]')).toBeVisible({ timeout: 500 });
          }).toPass();
        }
        return printed(page, { format }, '0.4in');
      };
      for (const format of ['A4', 'Letter']) {
        const narrow = await sheetsFrom(390, format, 'nobody');
        expect(Math.max(...narrow.flatMap(({ sheets }) => sheets)), format).toBeGreaterThan(1);
        for (const reader of ['nobody', 'a mouse', 'the keys'] as const)
          expect(await sheetsFrom(1280, format, reader), `${format}, read by ${reader}`).toEqual(narrow);
      }
    });

    test(`${path}: on paper the words in a coloured field have room at its left, and the headings keep their place`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.emulateMedia({ media: 'print' });
      await page.setViewportSize({ width: 717, height: 1123 });
      const fields = await page.locator('main').evaluate((main) => {
        const words: Node[] = [];
        for (const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); walk.nextNode(); ) {
          const text = walk.currentNode;
          const holder = text.parentElement;
          if (text.textContent?.trim() && holder?.checkVisibility() && !holder.closest('.sr-only')) words.push(text);
        }
        return [...main.querySelectorAll('*')]
          .filter((field) => !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(getComputedStyle(field).backgroundColor))
          .flatMap((field) => {
            const lefts = words
              .filter((text) => field.contains(text))
              .flatMap((text) => {
                const range = document.createRange();
                range.selectNodeContents(text);
                return [...range.getClientRects()].map(({ left }) => left);
              });
            return lefts.length > 0
              ? [{ words: field.textContent, room: Math.min(...lefts) - field.getBoundingClientRect().left }]
              : [];
          });
      });
      expect(fields.length, 'the answer, and the field of the end').toBeGreaterThanOrEqual(2);
      // Twenty pixels; the large figure stands three further out, where its ink meets the line of the others.
      for (const { words, room } of fields) expect(room, words ?? '').toBeGreaterThanOrEqual(16);
      const lefts = await page
        .locator('main > section[aria-labelledby] > h2')
        .evaluateAll((all) => all.map((heading) => heading.getBoundingClientRect().left));
      expect(new Set(lefts).size).toBe(1);
    });

    test(`${path}: paper says when the app opens, and has no button for a calendar`, async ({ page }) => {
      await page.goto(path);
      const day = end(page).locator('a[href$=".ics"]');
      const under = day.locator('+ p');
      await expect(day).toBeVisible();
      await expect(under).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      await expect(day).toBeHidden();
      await expect(under).toBeHidden();
      // The sentence stays, and what already works comes straight after it.
      const opens = await end(page).locator('> :last-child > p').boundingBox();
      const works = await end(page).getByRole('heading', { level: 2 }).boundingBox();
      if (!opens || !works) throw new Error('the day or what already works is not printed');
      expect(works.y - opens.y - opens.height).toBeLessThanOrEqual(40);
    });
  }
});
