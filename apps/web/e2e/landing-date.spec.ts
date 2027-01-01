import { expect, type Page } from '@playwright/test';
import { pageLink } from '../lib/site/pages';
import { cspViolations, recordCspViolations, test } from './support';

// "Try it with one date" on the landing page (docs/UX.md §3): the reader gives the day of a purchase and reads how old it
// is. Here: the field in real browsers, what stands there without its script, on paper and after a reload, and that no
// part under it moves. What each value is, and the wait for who is typing: src/site/islands/landing-date.test.ts.

/** The reader's day, later than any build's, so no answer here depends on the day of the build. */
const TODAY = '2035-06-01';
const LANGUAGES = [
  {
    language: 'en',
    label: 'The day you bought',
    example: [
      'This is an example: a purchase of 5 May 2021.',
      'To try a date of your own, this page needs JavaScript.',
    ],
    answers: [
      ['2033-06-01', '1 June 2033', ['Held for', '2 years', 'Bought 1 June 2033']],
      ['2031-02-14', '14 February 2031', ['Held for', '4 years, 3 months', 'Bought 14 February 2031']],
      ['2035-06-01', '1 June 2035', ['Bought', 'today', '1 June 2035']],
      ['2009-01-03', '3 January 2009', ['Held for', '26 years, 4 months', 'Bought 3 January 2009']],
    ],
    none: {
      '2035-06-02': 'That day has not come yet.',
      '2009-01-02': 'Bitcoin did not exist yet.',
      '': 'Choose the day you bought.',
    },
  },
  {
    language: 'pt-PT',
    label: 'O dia em que compraste',
    example: [
      'Isto é um exemplo: uma compra de 5 de maio de 2021.',
      'Para experimentares com a tua data, esta página precisa de JavaScript.',
    ],
    answers: [
      ['2033-06-01', '1 de junho de 2033', ['Contigo há', '2 anos', 'Compra de 1 de junho de 2033']],
      [
        '2031-02-14',
        '14 de fevereiro de 2031',
        ['Contigo há', '4 anos e 3 meses', 'Compra de 14 de fevereiro de 2031'],
      ],
      ['2035-06-01', '1 de junho de 2035', ['Compra de', 'hoje', '1 de junho de 2035']],
      ['2009-01-03', '3 de janeiro de 2009', ['Contigo há', '26 anos e 4 meses', 'Compra de 3 de janeiro de 2009']],
    ],
    none: {
      '2035-06-02': 'Esse dia ainda não chegou.',
      '2009-01-02': 'A Bitcoin ainda não existia.',
      '': 'Escolhe o dia em que compraste.',
    },
  },
] as const;
/** A day whose words are the longest of the language: "30 September 2021", «23 de novembro de 2015». */
const LONGEST: Record<string, string> = { en: '2021-09-30', pt: '2015-11-23' };
const PAGES = LANGUAGES.flatMap((words) => {
  const path = pageLink('landing', words.language);
  return path == null ? [] : [{ ...words, path }];
});

const parts = (page: Page) => ({
  field: page.locator('#tried'),
  words: page.locator('#tried-words'),
  answer: page.locator('[data-bought]'),
  none: page.locator('#tried-none'),
  example: page.locator('[data-tried] + p'),
});
/** What the answer says, line by line, without the places that have nothing to say. */
const said = (page: Page) =>
  parts(page)
    .answer.locator('p')
    .evaluateAll((lines) =>
      lines.map((line) => {
        const copy = line.cloneNode(true) as HTMLElement;
        for (const hidden of copy.querySelectorAll('[hidden]')) hidden.remove();
        return copy.textContent.replace(/\s+/g, ' ').trim();
      }),
    );
const open = async (page: Page, path: string, today = TODAY) => {
  await page.clock.setFixedTime(new Date(`${today}T12:00:00Z`));
  await page.goto(path, { waitUntil: 'networkidle' });
  await expect(parts(page).field).toBeVisible();
};
/** Where the part begins, its answer and the next part, down the page. */
const places = (page: Page) =>
  page.evaluate(() => {
    const top = (part: Element | null | undefined) =>
      Math.round((part?.getBoundingClientRect().top ?? Number.NaN) + window.scrollY);
    const section = document.querySelector('section[aria-labelledby="h-date"]');
    return [top(section), top(section?.querySelector('[data-room]')), top(section?.nextElementSibling)];
  });

for (const { path, label, example, answers, none } of PAGES) {
  test(`${path}: the field takes one date and the answer is its age, and nothing of it leaves the page or is kept`, async ({
    page,
  }) => {
    await page.addInitScript(recordCspViolations);
    await open(page, path);
    const { field, words, answer, none: sentence, example: line } = parts(page);
    await expect(page.getByLabel(label)).toHaveValue('2021-05-05');
    await expect(field).toHaveAttribute('max', TODAY);
    await expect(line).toBeHidden();
    const [address, opening] = [page.url(), await said(page)];
    const asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));

    const shades = new Set<string>();
    for (const [date, day, lines] of answers) {
      await field.fill(date);
      await expect.poll(() => said(page), date).toEqual([...lines]);
      await expect(words).toHaveText(day);
      await expect(field).not.toHaveAttribute('aria-invalid');
      shades.add(await answer.evaluate((it) => getComputedStyle(it).backgroundColor));
    }
    expect(shades.size, 'the shade goes with the age').toBeGreaterThan(2);
    for (const [date, why] of Object.entries(none)) {
      await field.fill(date);
      await expect(sentence).toHaveText(why);
      await expect(sentence).toBeVisible();
      await expect(answer).toBeHidden();
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(field).toHaveAccessibleDescription(why);
    }
    await field.fill('2021-05-05');
    await expect(answer).toBeVisible();
    await expect(sentence).toBeHidden();
    expect(await said(page), 'the example as it opened').toEqual(opening);

    expect(asked, 'no request').toEqual([]);
    expect(page.url()).toBe(address);
    expect(await page.context().cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    expect(await page.evaluate(cspViolations)).toEqual([]);

    // Nor after a reload, which opens with the example.
    await field.fill('2031-02-14');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(field).toBeVisible();
    await expect(field).toHaveValue('2021-05-05');
    expect(await said(page)).toEqual(opening);
  });

  test(`${path}: a day to come has its answer once the reader comes back on it`, async ({ page }) => {
    await open(page, path);
    const { field, answer, none: sentence } = parts(page);
    await field.fill('2035-06-02');
    await expect(sentence).toHaveText(none['2035-06-02']);
    await page.clock.setFixedTime(new Date('2035-06-02T12:00:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(sentence).toBeHidden();
    await expect(answer).toBeVisible();
    await expect(answer.locator('[data-answer="first"]')).toHaveText(/^(today|hoje)$/);
    await expect(field).toHaveValue('2035-06-02');
  });

  test(`${path}: a date typed digit by digit is answered once, and no sentence comes before`, async ({
    page,
    browserName,
    hasTouch,
  }) => {
    // biome-ignore lint/suspicious/noSkippedTests: a runtime skip where no digit can be typed into a date, not a disabled test
    test.skip(browserName !== 'chromium' || hasTouch, 'here a date is only chosen, in the browser’s own picker');
    await open(page, path);
    const { field, none: sentence, answer } = parts(page);
    await page.evaluate(() => {
      const told: string[] = [];
      Object.assign(window, { told });
      const place = document.querySelector('#tried-none');
      if (place) new MutationObserver(() => told.push(place.textContent)).observe(place, { childList: true });
      const answer = document.querySelector<HTMLElement>('[data-bought]');
      const count = () => told.push(answer?.dataset.bought ?? '');
      if (answer) new MutationObserver(count).observe(answer, { attributeFilter: ['data-bought'] });
    });
    // The same in whatever order the browser writes a date. The answer comes when no digit has come for a while.
    await field.focus();
    await field.pressSequentially('11112031', { delay: 60 });
    await expect(field).toHaveValue('2031-11-11');
    await expect(answer).toHaveAttribute('data-bought', '2031-11-11');
    const told = await page.evaluate(() => (window as unknown as { told: string[] }).told);
    expect(told, 'one answer, and no sentence').toEqual(['2031-11-11']);
    // Who clears a part first and then types hears of no missing date either.
    await page.keyboard.press('Backspace');
    await page.keyboard.type('2033', { delay: 60 });
    await expect(answer).toHaveAttribute('data-bought', '2033-11-11');
    expect(await page.evaluate(() => (window as unknown as { told: string[] }).told)).toEqual([
      '2031-11-11',
      '2033-11-11',
    ]);
    // And a date left without its year is no date.
    await page.keyboard.press('Backspace');
    await expect(sentence).toHaveText(none['']);
  });

  test(`${path}: no part under the answer moves, whatever the date, also with large text on a narrow page`, async ({
    page,
  }) => {
    test.slow();
    const sequence = [
      '2031-02-14',
      '',
      '2033-06-01',
      '2035-06-02',
      TODAY,
      '2009-01-02',
      '2009-01-03',
      '',
      '2021-05-05',
    ];
    for (const { width, size, spacing } of [
      { width: 320, size: '100%', spacing: '0' },
      { width: 320, size: '200%', spacing: '0' },
      // The letters of another system are 2 to 3 % wider.
      { width: 320, size: '100%', spacing: '0.5px' },
      { width: 320, size: '200%', spacing: '0.5px' },
      { width: 390, size: '100%', spacing: '0.5px' },
      { width: 1280, size: '100%', spacing: '0.5px' },
      { width: 1280, size: '200%', spacing: '0.5px' },
    ]) {
      const at = `${width} px, text at ${size}, letters ${spacing} apart`;
      await page.setViewportSize({ width, height: 800 });
      await open(page, path);
      await page.evaluate(
        ({ size, spacing }) => {
          document.documentElement.style.fontSize = size;
          document.body.style.letterSpacing = spacing;
          // As a page that opens with this text: what is held is measured anew.
          window.dispatchEvent(new Event('resize'));
        },
        { size, spacing },
      );
      const before = await places(page);
      const moved: unknown[] = [];
      for (const date of sequence) {
        await parts(page).field.fill(date);
        // The sentence for no date waits while the field has the focus.
        if (date === '') await expect(parts(page).none).not.toBeEmpty();
        const now = await places(page);
        if (now.join() !== before.join()) moved.push({ date, before, now });
      }
      expect(moved, at).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), at).toBeLessThan(1);
    }
  });

  test(`${path}: the field's calendar and the longest day never lie over each other, at any width and text size`, async ({
    page,
  }) => {
    test.slow();
    const { field, words } = parts(page);
    // As a reader leaves it. Chromium's blur() only reaches the digits inside a date field, and a phone shows none of them.
    const leave = async () => {
      await page.locator('#h-date').click();
      await expect(field).not.toBeFocused();
    };
    await open(page, path);
    await field.fill(LONGEST[path.slice(1)] ?? '');
    await leave();
    // The words, the mark and its part, which has no height where the words need the whole line.
    const drawn = () =>
      words.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const mark = element.parentElement?.querySelector('svg');
        const box = (of: Element | null | undefined) => of?.getBoundingClientRect().toJSON() as DOMRect;
        return {
          lines: [...range.getClientRects()].map((line) => line.toJSON() as DOMRect),
          mark: box(mark),
          stands: box(mark?.parentElement).height > 0,
          box: box(document.querySelector('#tried')),
        };
      });
    for (const spacing of ['0', '0.5px']) {
      for (const size of [100, 125, 150, 200]) {
        for (const width of [300, 320, 360, 390, 1280]) {
          const at = `${width} px, text at ${size} %, letters ${spacing} apart`;
          await page.setViewportSize({ width, height: 800 });
          await page.evaluate(
            ({ size, spacing }) => {
              document.documentElement.style.fontSize = `${size}%`;
              document.body.style.letterSpacing = spacing;
            },
            { size, spacing },
          );
          const { lines, mark, stands, box } = await drawn();
          expect(lines.length, at).toBeGreaterThan(0);
          for (const line of lines) {
            expect(line.left, at).toBeGreaterThan(box.left);
            expect(line.right, at).toBeLessThan(stands ? mark.left : box.right);
            expect(line.top, at).toBeGreaterThan(box.top);
            expect(line.bottom, at).toBeLessThan(box.bottom);
          }
          // At the usual text size there is room for both on every phone.
          if (size === 100 || width === 1280) expect(stands, at).toBe(true);
          if (stands) expect(mark.right, at).toBeLessThan(box.right);
        }
      }
    }

    // Under the focus of a mouse or the keys the words are away, so the calendar stands there on a page too narrow for
    // both, in a field as high as at rest. Under a finger the words stay.
    await page.setViewportSize({ width: 320, height: 800 });
    await leave();
    const rest = await drawn();
    expect(rest.stands).toBe(false);
    await field.focus();
    const focused = await drawn();
    expect(focused.stands).toBe(await page.evaluate(() => matchMedia('(hover: hover)').matches));
    expect(focused.box.height).toBeCloseTo(rest.box.height, 1);
    if (focused.stands) {
      expect(focused.mark.height).toBeGreaterThan(20);
      expect(focused.mark.right).toBeLessThan(focused.box.right);
      expect(focused.mark.right).toBeGreaterThan(focused.box.right - 20);
    }

    // A press on the mark is one on the field. The mouse does not scroll to it by itself.
    await page.setViewportSize({ width: 1280, height: 800 });
    await leave();
    await field.scrollIntoViewIfNeeded();
    const { mark } = await drawn();
    await page.mouse.click(mark.left + mark.width / 2, mark.top + mark.height / 2);
    await expect(field).toBeFocused();
  });

  // The example is exactly twelve years old. Of the other date the first line is as large as one gets, and the day as long.
  const [WHOLE_YEARS, MONTHS, NONE] = ['2033-05-10', '2031-11-30', '2009-01-02'];

  test(`${path}: no part moves either where the page opens with years alone and a date with months comes first`, async ({
    page,
  }) => {
    for (const { width, size } of [
      // A long day in Portuguese takes a second row on the first three.
      { width: 290, size: '100%' },
      { width: 320, size: '110%' },
      { width: 320, size: '100%' },
      { width: 390, size: '100%' },
      { width: 768, size: '100%' },
    ]) {
      await page.setViewportSize({ width: width + 1, height: 844 });
      await open(page, path, WHOLE_YEARS);
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = size;
      }, size);
      // The build's day may have two lines, and their room is held. A new width starts over, as a page built on this day.
      await page.setViewportSize({ width, height: 844 });
      await expect.poll(() => page.evaluate(() => document.documentElement.clientWidth)).toBe(width);
      expect((await said(page))[1]).toMatch(/^12 (years|anos)$/);
      const before = await places(page);
      for (const date of [MONTHS, NONE, MONTHS]) {
        await parts(page).field.fill(date);
        expect.soft(await places(page), `${date} at ${width} px, text at ${size}`).toEqual(before);
      }
    }
  });

  test(`${path}: no part moves where the phone is turned while a sentence stands and a date with months follows`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, path, WHOLE_YEARS);
    for (const turned of [
      { width: 844, height: 390 },
      { width: 390, height: 844 },
    ]) {
      await parts(page).field.fill(NONE);
      await expect(parts(page).none).not.toBeEmpty();
      await page.setViewportSize(turned);
      // What is held starts over with the new width.
      await expect.poll(() => page.evaluate(() => document.documentElement.clientWidth)).toBe(turned.width);
      const before = await places(page);
      await parts(page).field.fill(MONTHS);
      await expect(parts(page).answer).toBeVisible();
      expect(await places(page), `turned to ${turned.width} px`).toEqual(before);
    }
  });

  test(`${path}: paper has no field and no word about a script, and calls the example one, and no other day`, async ({
    page,
  }) => {
    await open(page, path);
    const { field, example: line, answer } = parts(page);
    await page.emulateMedia({ media: 'print' });
    await expect(field).toBeHidden();
    await expect(line).toBeVisible();
    expect((await line.innerText()).replace(/\s+/g, ' ').trim()).toBe(example[0]);

    await page.emulateMedia({ media: 'screen' });
    await field.fill('2031-02-14');
    await page.emulateMedia({ media: 'print' });
    await expect(field).toBeHidden();
    await expect(line).toBeHidden();
    await expect(answer).toBeVisible();
    expect(await said(page)).toEqual([...answers[1][2]]);
  });

  test(`${path}: paper keeps the last answer, with its day, while the field holds none`, async ({ page }) => {
    const { field, example: line, answer, none: sentence } = parts(page);
    for (const own of [false, true]) {
      await open(page, path);
      if (own) await field.fill('2031-02-14');
      const lines = await said(page);
      for (const [date, why] of Object.entries(none)) {
        const at = `"${date}" after ${own ? 'a date of one’s own' : 'the example'}`;
        await field.fill(date);
        await expect(sentence, at).toHaveText(why);
        await expect(sentence, at).toBeVisible();
        await expect(answer, at).toBeHidden();
        await page.emulateMedia({ media: 'print' });
        await expect(sentence, at).toBeHidden();
        await expect(answer, at).toBeVisible();
        await expect(line, at).toBeVisible({ visible: !own });
        expect(await said(page), at).toEqual(lines);
        await page.emulateMedia({ media: 'screen' });
      }
    }
  });

  test(`${path}: where the script fails or never comes, the page says what the answer is, after a while`, async ({
    page,
  }) => {
    test.slow();
    for (const way of ['fails', 'never comes']) {
      await page.unrouteAll();
      await page.route(/\.js$/, (route) => (way === 'fails' ? route.abort() : undefined));
      await page.goto(path, { waitUntil: 'commit' });
      const { field, example: line, answer } = parts(page);
      await expect(answer).toBeVisible();
      await expect(line, `${way}: not at once`).toBeHidden();
      const before = await answer.boundingBox();
      await expect(line, way).toBeVisible({ timeout: 15_000 });
      await expect(line).toHaveText(new RegExp(example[1]));
      await expect(field).toBeHidden();
      expect(await answer.boundingBox(), 'and nothing moves for it').toEqual(before);
      await page.emulateMedia({ media: 'print' });
      expect((await line.innerText()).replace(/\s+/g, ' ').trim()).toBe(example[0]);
      await page.emulateMedia({ media: 'screen' });
    }
  });

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false });

    test(`${path}: the page says what the answer is and has no field`, async ({ page }) => {
      await page.goto(path);
      const { field, example: line, answer } = parts(page);
      // Chromium and WebKit say at once that no script runs; the sentence comes by itself where a browser does not.
      await expect(line).toBeVisible({ timeout: 10_000 });
      await expect(line).toHaveText(new RegExp(example[1]));
      await expect(field).toBeHidden();
      await expect(answer).toBeVisible();
    });
  });
}

/** Where the digits of the day end in the field, from its left: what changes in a picture once they have no colour. */
const digitsEnd = async (page: Page) => {
  const { field } = parts(page);
  const over = field.locator('+ span');
  await field.scrollIntoViewIfNeeded();
  const box = await field.boundingBox();
  if (box === null) throw new Error('no field');
  // Inside the border, and the picture without what lies over the browser's own date.
  const clip = { x: box.x + 4, y: box.y + 4, width: box.width - 8, height: box.height - 8 };
  await over.evaluate((part) => part.style.setProperty('visibility', 'hidden'));
  const drawn = await page.screenshot({ clip, scale: 'css' });
  await field.evaluate((input) => input.style.setProperty('color', 'transparent'));
  const empty = await page.screenshot({ clip, scale: 'css' });
  await field.evaluate((input) => input.style.removeProperty('color'));
  await over.evaluate((part) => part.style.removeProperty('visibility'));
  const end = await page.evaluate(
    async (pictures) => {
      const [one, other] = await Promise.all(
        pictures.map(async (picture) => {
          const bytes = Uint8Array.from(atob(picture), (letter) => letter.charCodeAt(0));
          const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
          const paint = canvas.getContext('2d');
          paint?.drawImage(image, 0, 0);
          return paint?.getImageData(0, 0, image.width, image.height);
        }),
      );
      if (!one || !other) throw new Error('no picture');
      let last = -1;
      for (let at = 0; at < one.data.length; at += 4)
        if (Math.abs((one.data[at] ?? 0) - (other.data[at] ?? 0)) > 24) last = Math.max(last, (at / 4) % one.width);
      return last;
    },
    [drawn, empty].map((picture) => picture.toString('base64')),
  );
  return box.x + 4 + end;
};

// Chromium cuts its own date before the place of its calendar and Firefox's is covered there. Safari keeps no such place:
// its digits run on, so under the focus the calendar stands only where they leave it room. Half a phone is 171 px wide.
test.describe('with a mouse', () => {
  test.use({ isMobile: false, hasTouch: false });

  test('the calendar never lies over the day being typed, in a narrow field with large text', async ({
    page,
    browserName,
  }) => {
    await open(page, PAGES[0]?.path ?? '');
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(true);
    const { field } = parts(page);
    await field.fill('2026-12-03');
    for (const size of [100, 200]) {
      for (const width of [162, 171, 200, 230, 264]) {
        const at = `${width} px, text at ${size} %`;
        await field.evaluate(
          (input, { size, width }) => {
            document.documentElement.style.fontSize = `${size}%`;
            input.parentElement?.style.setProperty('width', `${width}px`);
          },
          { size, width },
        );
        await field.focus();
        const end = await digitsEnd(page);
        const { icon, part, box } = await field.evaluate((input) => {
          const rect = (of: Element | null | undefined) => of?.getBoundingClientRect().toJSON() as DOMRect;
          const icon = input.parentElement?.querySelector('svg');
          return { icon: rect(icon), part: rect(icon?.parentElement), box: rect(input) };
        });
        expect(box.width, at).toBeCloseTo(width, 0);
        expect(end, at).toBeGreaterThan(box.left + 60);
        // The part cuts what it has no width for.
        const seen = part.width > 0;
        expect(seen, at).toBe(browserName !== 'webkit' || size === 100 || width >= 230);
        if (!seen) continue;
        expect(part.width, at).toBeGreaterThanOrEqual(icon.width);
        expect(icon.left, at).toBeGreaterThan(end);
        expect(icon.right, at).toBeLessThan(box.right);
        expect(icon.right, at).toBeGreaterThan(box.right - 20);
      }
    }
  });
});
