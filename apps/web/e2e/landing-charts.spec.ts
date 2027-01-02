import { expect, type Locator, type Page } from '@playwright/test';
import { pageLink } from '../lib/site/pages';
import { WIDTHS } from '../src/site/landing/letter-widths';
import { moveMouse, test } from './support';

// The charts of the landing page's samples (docs/UX.md §3 and §10): a picture with a name until the page's script has
// drawn them, and from then on a day of each is read by a finger, a mouse and the keys, in the place of the text over
// the sample's strip, where the strip speaks too. What each day says is held by src/site/landing/chart-data.test.ts,
// and the voices of the two by src/site/islands/readout.test.ts.

const PAGES = [
  {
    path: pageLink('landing', 'en'),
    names: { threeYears: 'Three years', elevenYears: 'Eleven years' },
    label: (name: string) => `${name}: what the purchases have been worth, over time`,
    drawn: ['€10,000', 'Jan 2024'],
    days: {
      // The newest day is the sample's own, so a key before it is the day before.
      before:
        'On 15 November 2026 it was worth €6,090.45 €104.69 less (−1.7%) than the €6,195.14 you had invested over 27 purchases.',
      first:
        'On 3 January 2024 it was worth €1,994.80 €5.20 less (−0.3%) than the €2,000.00 you had invested over 2 purchases.',
      oldest:
        'On 23 November 2015 it was worth €49.87 €0.13 less (−0.3%) than the €50.00 you had invested with one purchase.',
    },
    aloud: '15 November 2026. Invested €6,195.14. Value €6,090.45.',
    group: 'How far back',
    buttons: ['All', '5Y 5 years', '3Y 3 years', '1Y 1 year', '6M 6 months', '1M 1 month'],
    // The first day of the last year, and a date that only the axis of a year names.
    year: { begins: 'On 21 November 2025', axis: 'Jan 2026' },
  },
  {
    path: pageLink('landing', 'pt-PT'),
    names: { threeYears: 'Três anos', elevenYears: 'Onze anos' },
    label: (name: string) => `${name}: o valor das compras ao longo do tempo`,
    drawn: ['10 000 €', 'jan. 2024'],
    days: {
      before:
        'A 15 de novembro de 2026 valia 6090,45 € Eram 104,69 € a menos (−1,7%) do que os 6195,14 € que tinhas investido em 27 compras.',
      first:
        'A 3 de janeiro de 2024 valia 1994,80 € Eram 5,20 € a menos (−0,3%) do que os 2000,00 € que tinhas investido em 2 compras.',
      oldest:
        'A 23 de novembro de 2015 valia 49,87 € Eram 0,13 € a menos (−0,3%) do que os 50,00 € que tinhas investido numa só compra.',
    },
    aloud: '15 de novembro de 2026. Investido 6195,14 €. Valor 6090,45 €.',
    group: 'Período',
    buttons: ['Tudo', '5A 5 anos', '3A 3 anos', '1A 1 ano', '6M 6 meses', '1M 1 mês'],
    year: { begins: 'A 21 de novembro de 2025', axis: 'jan. 2026' },
  },
] as const satisfies readonly { path: ReturnType<typeof pageLink>; [key: string]: unknown }[];

type SampleName = 'threeYears' | 'elevenYears';
const plain = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

const partsOf = (page: Page, name: SampleName) => {
  const sample = page.locator(`div[data-sample="${name}"]`);
  return {
    rest: sample.locator('[data-rest]'),
    day: sample.locator('[data-said="day"]'),
    stripe: sample.locator('[data-said="stripe"]'),
    strip: sample.locator('[data-slot="strip-list"]'),
    buttons: sample.locator('[data-slot="strip"] li > button'),
    veil: sample.locator('[data-slot="strip-veil"] > rect').first(),
    chart: sample.locator('[data-slot="worth-chart"]'),
    picture: sample.locator('[data-slot="worth-picture"]'),
    hand: sample.locator('[data-slot="worth-hand"]'),
    slider: sample.locator('input[type="range"]'),
    row: sample.locator('[data-ranged]'),
    ranges: sample.locator('[data-ranged] button'),
    /** Everything of the sample that a range has no say in, and where its parts stand. */
    around: () =>
      sample.evaluate((one) => {
        const top = one.getBoundingClientRect().top;
        const row = one.querySelector('[data-ranged]');
        const parts = ['[data-rest]', '[data-slot="strip"]', '[data-slot="worth-chart"]', '[data-ranged] > *'];
        const places = [...parts.map((part) => one.querySelector(part)), row?.nextElementSibling, one].map((part) => {
          const box = part?.getBoundingClientRect() ?? new DOMRect();
          return [box.left, box.top - top, box.width, box.height].map(Math.round);
        });
        const words = [...parts.slice(0, 2).map((part) => one.querySelector(part)), row?.nextElementSibling];
        return { places, words: words.map((part) => part?.textContent) };
      }),
  };
};
type Parts = ReturnType<typeof partsOf>;

/** Who speaks over the strip: one of the three texts, and nobody else. */
const speaks = async (parts: Parts, who: 'rest' | 'day' | 'stripe', why: string) => {
  for (const one of ['rest', 'day', 'stripe'] as const)
    await expect(parts[one], `${why}: ${one}`).toBeVisible({ visible: one === who });
  // Each picture shows what is read in it, and nothing else.
  await expect(parts.hand, `${why}: the hand on the chart`).toHaveCount(1);
  expect(await parts.hand.evaluate((hand) => hand.hasAttribute('data-up')), `${why}: the hand`).toBe(who === 'day');
  // What was not bought yet steps back while a day is read, and with nothing else.
  if (who !== 'day') expect(await veilOf(parts), `${why}: the veil`).toBeNull();
};
/** Where the strip's veil lies, null while it is nowhere. */
const veilOf = ({ veil }: Parts) =>
  veil.evaluate((one) => {
    const { left, right, width } = one.getBoundingClientRect();
    return width === 0 || getComputedStyle(one).display === 'none' ? null : { left, right };
  });
const dayRead = async ({ day }: Parts) => plain((await day.locator('[data-line]').allTextContents()).join(' '));
const choose = async (page: Page, name: string) =>
  await page.locator('section[aria-labelledby="h-hard"] label').filter({ hasText: name }).click();

/** The page once its script has drawn the sample it opens with. */
const open = async (page: Page, path: string) => {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  const parts = partsOf(page, 'threeYears');
  await expect(parts.buttons.first()).toBeAttached();
  await expect(parts.slider).toBeVisible();
  return parts;
};
const boxOf = async (one: Locator) => {
  await one.scrollIntoViewIfNeeded();
  const box = await one.boundingBox();
  if (!box) throw new Error('not in the window');
  return box;
};
/** The middle of the strip and the middle of the chart, both in the window at once. */
const middles = async (parts: Parts) => {
  await parts.strip.evaluate((strip) => strip.scrollIntoView({ block: 'start' }));
  await parts.chart.evaluate((chart) => chart.scrollIntoView({ block: 'nearest' }));
  return Promise.all(
    [parts.strip, parts.picture].map(async (one) => {
      const { x = 0, y = 0, width = 0, height = 0 } = (await one.boundingBox()) ?? {};
      return [x + width / 2, y + height / 2] as const;
    }),
  );
};
const tell = (page: Page, type: string) => page.evaluate((one) => window.dispatchEvent(new Event(one)), type);

/** A touch of the screen, or the events of one where the window has none. */
const tap = (page: Page, hasTouch: boolean, at: number, down: number) =>
  hasTouch
    ? page.touchscreen.tap(at, down)
    : page.evaluate(
        ([clientX = 0, clientY = 0]) => {
          const touch = { clientX, clientY, pointerType: 'touch', pointerId: 7, isPrimary: true, bubbles: true };
          const target = document.elementFromPoint(clientX, clientY);
          for (const type of ['pointerdown', 'pointerup']) target?.dispatchEvent(new PointerEvent(type, touch));
        },
        [at, down],
      );

/** A finger that goes `by` px down the window, which scrolls the page up: a real one, or what a page hears of one. */
async function swipeDown(page: Page, isReal: boolean, [x, y]: readonly [number, number], by: number) {
  if (isReal) {
    const session = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', to?: number) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: to === undefined ? [] : [{ x, y: to }] });
    await touch('touchStart', y);
    for (let step = 1; step <= 10; step++) await touch('touchMove', y + (by * step) / 10);
    // At rest before it lifts, or the page would go on by itself.
    await page.waitForTimeout(150);
    await touch('touchMove', y + by);
    await touch('touchEnd');
    return session.detach();
  }
  await page.evaluate(
    ([clientX = 0, clientY = 0, by = 0]) => {
      const touch = { clientX, clientY, pointerType: 'touch', pointerId: 8, isPrimary: true, bubbles: true };
      const target = document.elementFromPoint(clientX, clientY);
      target?.dispatchEvent(new PointerEvent('pointerdown', touch));
      target?.dispatchEvent(new PointerEvent('pointercancel', touch));
      scrollBy({ top: -by, behavior: 'instant' });
    },
    [x, y, by],
  );
}

// The page picks the words that hold the room of the others while it is built, by these.
test('the widths of the words are those of the page’s typefaces', async ({ page }) => {
  await open(page, '/pt');
  const drawn = await page.evaluate((words) => {
    const probe = document.createElement('span');
    document.body.append(probe);
    return words.map((word) => {
      probe.textContent = word;
      const widths = ['400 1000px var(--font-serif)', '650 1000px var(--font-serif)', '400 1000px var(--font-sans)'];
      return widths.map((font) => {
        probe.style.cssText = `position: absolute; white-space: pre; font: ${font}; font-variant-numeric: lining-nums`;
        return probe.getBoundingClientRect().width;
      });
    });
  }, Object.keys(WIDTHS));
  // Chromium on Linux sets each letter on a whole pixel, here one of a thousand, so a long word is off by more there.
  const far = Object.entries(WIDTHS).filter(([word, widths], at) =>
    widths.some((width, type) => Math.abs(width - (drawn[at]?.[type] ?? 0)) > 1 + word.length),
  );
  expect(far.map(([word]) => word)).toEqual([]);
});

/** The places of the pressed buttons of a row, as they are told and as they are drawn. */
const pressed = ({ ranges }: Parts) =>
  ranges.evaluateAll((all) => [
    all.flatMap((one, at) => (one.getAttribute('aria-pressed') === 'true' ? [at] : [])),
    all.flatMap((one, at) => (one.hasAttribute('data-pressed') ? [at] : [])),
  ]);
const daysOf = async ({ slider }: Parts) => Number(await slider.getAttribute('max')) + 1;
/** The place of the last year in the row of three years. Of eleven years it is the fourth. */
const YEAR = 1;

test.describe('a finger on a small phone with its text at 200 %', () => {
  test.use({ viewport: { width: 320, height: 800 }, isMobile: true, hasTouch: true });
  for (const from of ['above the chart', 'on the chart'] as const)
    test(`scrolls up to the words of a day from ${from}, and they stay until a tap elsewhere`, async ({
      page,
      browserName,
    }) => {
      const parts = await open(page, '/pt');
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      await expect.poll(async () => (await parts.day.boundingBox())?.height).toBeGreaterThan(500);
      await parts.picture.evaluate((one) =>
        scrollBy({ top: one.getBoundingClientRect().top - 300, behavior: 'instant' }),
      );
      // As wide as the window here, so nothing is beside it.
      const { y } = await boxOf(parts.picture);
      await page.touchscreen.tap(160, y + 90);
      await speaks(parts, 'day', 'after a tap');
      const read = await dayRead(parts);
      const words = parts.day.locator('[data-line]').first();
      await expect(words, 'the words begin above the window').not.toBeInViewport();
      const start = from === 'on the chart' ? y + 30 : y - 100;
      const isOnChart = await parts.chart.evaluate(
        (one, at) => one.contains(document.elementFromPoint(100, at)),
        start,
      );
      expect(isOnChart).toBe(from === 'on the chart');
      for (let swipes = 0; swipes < 6 && ((await words.boundingBox())?.y ?? 0) < 0; swipes++) {
        // The chart goes down with the page, and the next finger comes down above it.
        await swipeDown(page, browserName === 'chromium', [100, swipes === 0 ? start : y - 100], 400);
        await speaks(parts, 'day', `after ${swipes + 1} swipes`);
      }
      await expect(words).toBeInViewport();
      expect(await dayRead(parts)).toBe(read);
      await page.touchscreen.tap(160, 400);
      await speaks(parts, 'rest', 'after a tap elsewhere');
    });
});

for (const { path, names, label, drawn, days, aloud, group, buttons, year } of PAGES) {
  if (path == null) throw new Error('the landing page has no address');

  test.describe(`${path} without a script`, () => {
    test.use({ javaScriptEnabled: false });
    test('has a chart that is a picture with a name, and no slider', async ({ page }) => {
      await page.goto(path);
      const { chart, slider, hand, day, rest, row } = partsOf(page, 'threeYears');
      await expect(row).toHaveCount(1);
      expect(await row.evaluate((one) => getComputedStyle(one).display), 'no room for the ranges').toBe('none');
      await expect(page.getByRole('img', { name: label(names.threeYears), exact: true })).toHaveCount(1);
      await expect(chart).toBeVisible();
      await expect(slider).toBeHidden();
      await expect(hand).toBeHidden();
      await expect(rest).toBeVisible();
      expect(await day.evaluate((one) => getComputedStyle(one).display)).toBe('none');
    });
  });

  test(`${path}: the chart is a slider with the picture's name, drawn with its words`, async ({ page }) => {
    const { chart, slider, hand } = await open(page, path);
    await expect(page.getByRole('slider', { name: label(names.threeYears), exact: true })).toHaveCount(1);
    await expect(page.getByRole('img', { name: label(names.threeYears) })).toHaveCount(0);
    for (const words of drawn)
      await expect(chart.locator('text').filter({ hasText: words.replaceAll(' ', '\u00a0') })).toBeVisible();
    await expect(slider).toHaveAttribute('aria-valuetext', /\d/);
    await expect(hand).toBeHidden();
  });

  test(`${path}: a sample that nobody chose is not drawn, and is read once it is chosen`, async ({ page }) => {
    const html = await (await page.request.get(path)).text();
    await open(page, path);
    const parts = partsOf(page, 'elevenYears');
    // The script has started it: its box is no picture any more.
    await expect(parts.chart.locator('xpath=..')).not.toHaveAttribute('role');
    const sent = await page.evaluate(
      (text) =>
        new DOMParser()
          .parseFromString(text, 'text/html')
          .querySelector('div[data-sample="elevenYears"] [data-slot="worth-chart"]')?.innerHTML,
      html,
    );
    expect(await parts.chart.innerHTML()).toBe(sent);
    await choose(page, names.elevenYears);
    await expect(parts.slider).toBeVisible();
    await parts.slider.press('Home');
    await speaks(parts, 'day', 'chosen');
    expect(await dayRead(parts)).toBe(days.oldest);
    await choose(page, names.threeYears);
    await choose(page, names.elevenYears);
    await speaks(parts, 'rest', 'after another sample');
  });

  test(`${path}: a mouse reads the day under it, and leaves the text as it was`, async ({ page }) => {
    const parts = await open(page, path);
    const was = await parts.rest.innerHTML();
    const { x, y, width, height } = await boxOf(parts.picture);
    const read = new Set<string>();
    for (const part of [0.01, 0.5, 0.97]) {
      await moveMouse(page, x + width * part, y + height / 2);
      await speaks(parts, 'day', `at ${part} of the chart`);
      read.add(await dayRead(parts));
    }
    expect(read.size).toBe(3);
    await page.keyboard.press('Escape');
    await speaks(parts, 'rest', 'after Escape, with the focus elsewhere');
    await moveMouse(page, x + width * 0.3, y + height / 2);
    await speaks(parts, 'day', 'when the mouse moves again');
    await page.getByRole('heading', { level: 1 }).hover();
    await speaks(parts, 'rest', 'once the mouse has left');
    expect(await parts.rest.innerHTML()).toBe(was);
  });

  test(`${path}: a mouse that lies still while the page scrolls under it reads nothing`, async ({ page, isMobile }) => {
    const parts = await open(page, path);
    // On a wide screen the sample stands in a column of its own.
    const across = await parts.strip.evaluate((one) => {
      const { left, width } = one.getBoundingClientRect();
      return Math.round(left + width * 0.4);
    });
    /** Both pictures go past the mouse, by the wheel where the browser's page has one. */
    const scrollPast = async () => {
      for (const one of [parts.strip, parts.picture]) {
        const under = () => one.evaluate((at, x) => at.contains(document.elementFromPoint(x, 300)), across);
        await expect(async () => {
          const { top, height } = await one.evaluate((at) => at.getBoundingClientRect());
          const by = top + height / 2 - 300;
          if (isMobile) await page.evaluate((to) => scrollBy({ top: to, behavior: 'instant' }), by);
          else await page.mouse.wheel(0, by);
          await expect.poll(under, { timeout: 1000 }).toBe(true);
        }).toPass();
        // The browser's own move comes up to a tenth of a second after the page has come to rest.
        await page.waitForTimeout(300);
      }
    };
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await moveMouse(page, across, 300);
    await scrollPast();
    await speaks(parts, 'rest', 'scrolled past');
    await parts.slider.evaluate((one: HTMLInputElement) => one.focus({ preventScroll: true }));
    await page.keyboard.press('Home');
    await scrollPast();
    await speaks(parts, 'day', 'scrolled past with a day of the keys');
    expect(await dayRead(parts)).toBe(days.first);
    await moveMouse(page, across, 301);
    await expect.poll(() => dayRead(parts)).not.toBe(days.first);
  });

  test(`${path}: the keys walk the days, and the slider says each as the page does`, async ({ page }) => {
    const parts = await open(page, path);
    await parts.slider.focus();
    await speaks(parts, 'rest', 'the focus alone');
    await page.keyboard.press('ArrowLeft');
    await speaks(parts, 'day', 'a key');
    expect(await dayRead(parts)).toBe(days.before);
    expect(plain(await parts.slider.getAttribute('aria-valuetext'))).toBe(aloud);
    await page.keyboard.press('Home');
    expect(await dayRead(parts)).toBe(days.first);
    await page.keyboard.press('Escape');
    await speaks(parts, 'rest', 'after Escape on the slider');
    await expect(parts.slider).toBeFocused();
  });

  test(`${path}: a finger chooses a day, and a press elsewhere puts it down`, async ({ page, hasTouch }) => {
    const parts = await open(page, path);
    const { x, y, width, height } = await boxOf(parts.picture);
    await tap(page, hasTouch, x + width * 0.3, y + height / 2);
    await speaks(parts, 'day', 'after a tap');
    const one = await dayRead(parts);
    await tap(page, hasTouch, x + width * 0.7, y + height / 2);
    await expect.poll(() => dayRead(parts)).not.toBe(one);
    await speaks(parts, 'day', 'after the next tap');
    await tap(page, hasTouch, x + width / 2, y - 30);
    await speaks(parts, 'rest', 'after a tap elsewhere');
  });

  test(`${path}: a strip and its chart speak one at a time, whichever is read and however`, async ({
    page,
    hasTouch,
  }) => {
    const parts = await open(page, path);
    const [strip = [0, 0], chart = [0, 0]] = await middles(parts);
    /** How often the text at rest has come back. */
    const back = await parts.rest.evaluateHandle((rest) => {
      const seen = { times: 0 };
      new MutationObserver((changes) => {
        for (const { oldValue } of changes)
          if (oldValue?.includes('invisible') && !rest.classList.contains('invisible')) seen.times++;
      }).observe(rest, { attributeFilter: ['class'], attributeOldValue: true });
      return seen;
    });
    const hover = ([x, y]: readonly [number, number]) => moveMouse(page, x, y);
    const press = ([x, y]: readonly [number, number]) => tap(page, hasTouch, x, y);
    const aside = [strip[0], Math.max(strip[1], chart[1]) + 2000] as const;

    for (const [way, go] of [
      ['a press', press],
      ['a mouse', hover],
    ] as const) {
      await go(strip);
      await speaks(parts, 'stripe', `${way} on the strip`);
      await go(chart);
      await speaks(parts, 'day', `${way} on the chart after it`);
      await go(strip);
      await speaks(parts, 'stripe', `${way} on the strip again`);
      await page.keyboard.press('Escape');
      await speaks(parts, 'rest', `Escape after ${way}`);
    }
    await hover(aside);

    // The focus stays on a stripe, and a mouse reads the chart.
    await parts.buttons.nth(5).evaluate((one) => one.focus({ preventScroll: true }));
    await speaks(parts, 'stripe', 'the focus on a stripe');
    await hover(chart);
    await speaks(parts, 'day', 'a mouse on the chart');
    const before = await back.evaluate(({ times }) => times);
    await hover([chart[0], 1]);
    await speaks(parts, 'rest', 'the mouse has left the chart');
    await expect(parts.buttons.nth(5)).toBeFocused();
    expect((await back.evaluate(({ times }) => times)) - before, 'the text at rest comes back once').toBe(1);
    await page.keyboard.press('ArrowRight');
    await speaks(parts, 'stripe', 'the next key');

    // And the other way about.
    await parts.slider.evaluate((one: HTMLInputElement) => one.focus({ preventScroll: true }));
    await page.keyboard.press('ArrowLeft');
    await speaks(parts, 'day', 'a key on the chart');
    const [again = [0, 0]] = await middles(parts);
    await hover(again);
    await speaks(parts, 'stripe', 'a mouse on the strip');
    await hover([again[0], 1]);
    await speaks(parts, 'rest', 'the mouse has left the strip');
    await page.keyboard.press('ArrowLeft');
    await speaks(parts, 'day', 'the next key on the chart');
  });

  test(`${path}: a day read on the chart veils the stripes not bought by then, and moves nothing`, async ({ page }) => {
    await open(page, path);
    for (const name of ['threeYears', 'elevenYears'] as const) {
      await choose(page, names[name]);
      const parts = partsOf(page, name);
      await expect(parts.slider).toBeVisible();
      /** Every place from the strip to the foot of the page, the stripes and their names among them. */
      const places = () =>
        parts.strip.evaluate((strip) => {
          const { top } = document.body.getBoundingClientRect();
          const at = (one: Element) => {
            const { x, y, width, height } = one.getBoundingClientRect();
            return [x, y - top, width, height].map(Math.round);
          };
          const own = [...(strip.closest('[data-slot="strip"]')?.querySelectorAll('rect, text, li') ?? [])];
          const all = [...own.filter((one) => !one.closest('[data-slot="strip-veil"]')), strip, document.body];
          return JSON.stringify(all.map(at));
        });
      const was = await places();
      const last = Number(await parts.slider.getAttribute('max'));
      const seen: (number | null)[] = [];
      for (const part of [0, 0.15, 0.5, 0.85, 1]) {
        await parts.slider.fill(String(Math.round(last * part)));
        await speaks(parts, 'day', `${name} at ${part}`);
        const { bought, count, before, next, edge } = await parts.slider.evaluate((input) => {
          const sample = input.closest('[data-sample]');
          const data = sample?.querySelector<HTMLTemplateElement>('template[data-strip]');
          const say = new Intl.DateTimeFormat(data?.dataset.locale, { dateStyle: 'long', timeZone: 'UTC' });
          const aloud = input.getAttribute('aria-valuetext')?.replace(/\s/g, ' ') ?? '';
          let day = 0;
          const days = (JSON.parse(data?.dataset.strip ?? '[]') as number[][]).map(([after = 0]) => (day += after));
          let read = days[0] ?? 0;
          while (!aloud.startsWith(`${say.format(read * 864e5)}.`)) if (++read > day + 1000) throw new Error(aloud);
          const bought = days.filter((one) => one <= read).length;
          const stripes = [...(sample?.querySelectorAll('[data-slot="strip"] li > button') ?? [])];
          // A thin stripe's button is wider than the stripe, and has it in its middle. The thinnest take no pixel of their
          // own, and there the veil begins at that middle.
          const [before = 0, next = 0] = [stripes[bought - 1], stripes[bought]].map((one) => {
            const { left = 0, width = 0 } = one?.getBoundingClientRect() ?? {};
            return left + width / 2;
          });
          const edge = sample?.querySelector('[data-slot="strip"]')?.getBoundingClientRect().right ?? 0;
          return { bought, count: days.length, before, next, edge };
        });
        const veil = await veilOf(parts);
        seen.push(veil?.left ?? null);
        expect((await places()) === was, `${name} at ${part}: nothing moves`).toBe(true);
        if (bought === count) expect(veil, `${name} at ${part}: all were bought`).toBeNull();
        else {
          expect(veil?.left, `${name} at ${part}: after the last one bought`).toBeGreaterThanOrEqual(before);
          expect(veil?.left, `${name} at ${part}: before the next`).toBeLessThanOrEqual(next);
          expect(Math.abs((veil?.right ?? 0) - edge), `${name} at ${part}: to the edge`).toBeLessThan(1);
        }
      }
      // Each later day has more of them, and the last has them all.
      expect(new Set(seen).size).toBe(seen.length);
      expect(seen.at(-1)).toBeNull();

      await parts.slider.press('Home');
      expect(await veilOf(parts)).not.toBeNull();
      // A browser that prints a copy makes it after this event, and no day is read on it.
      await tell(page, 'beforeprint');
      expect(await veilOf(parts)).toBeNull();
      await tell(page, 'afterprint');
      await speaks(parts, 'rest', 'after a print');
    }
  });

  test(`${path}: a day in the middle of a year leaves the year's name whole`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await open(page, path);
    await choose(page, names.elevenYears);
    const { slider } = partsOf(page, 'elevenYears');
    await expect(slider).toBeVisible();
    const { across, wrong } = await slider.evaluate((input: HTMLInputElement) => {
      const strip = input.closest('[data-sample]')?.querySelector('[data-slot="strip"]');
      const [over, under] = strip?.querySelectorAll('[data-slot="strip-veil"] > rect') ?? [];
      const row = strip?.querySelector('[data-slot="strip-years"]');
      if (!over || !under || !row) throw new Error('no veil or no years');
      const marks = [...row.children];
      const across = new Set<string | null>();
      const wrong = new Set<string>();
      for (let at = 0; at <= Number(input.max); at++) {
        input.value = String(at);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const [edge, years] = [over, under].map((one) => one.getBoundingClientRect());
        if (!edge?.width || !years?.width) continue;
        for (const mark of marks) {
          const { left, right } = mark.getBoundingClientRect();
          const isCut = (x: number) => left + 0.5 < x && x < right - 0.5;
          const said = `${mark.textContent || 'a tick'} at ${left} on day ${at}`;
          if (isCut(years.left)) wrong.add(`${said} is cut`);
          // The day lies in the year of this name. Only the last name may start before its own year, off the edge.
          if (mark.textContent && mark !== marks.at(-1) && isCut(edge.left)) {
            across.add(mark.textContent);
            if (years.left < right - 0.5) wrong.add(`${said} is veiled`);
          }
        }
      }
      return { across: [...across], wrong: [...wrong] };
    });
    expect(wrong).toEqual([]);
    // 31 May 2021 is such a day.
    expect(across).toContain('’21');
  });

  test(`${path}: no day moves what stands under it`, async ({ page }) => {
    test.slow();
    for (const width of [360, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, path);
      // Chromium on Linux sets each letter on a whole pixel, so a word may be half a pixel a letter wider there.
      await page.evaluate(() => {
        for (const one of document.querySelectorAll<HTMLElement>('[data-readout]')) one.style.letterSpacing = '0.5px';
      });
      for (const name of ['threeYears', 'elevenYears'] as const) {
        await choose(page, names[name]);
        const { slider } = partsOf(page, name);
        await expect(slider).toBeVisible();
        const { moved, wide, read } = await slider.evaluate((input: HTMLInputElement) => {
          const sample = input.closest('[data-sample]');
          const readout = sample?.querySelector<HTMLElement>('[data-readout]');
          const lines = sample?.querySelector('[data-said="day"]');
          const strip = sample?.querySelector('[data-slot="strip"]');
          if (!readout || !lines || !strip) throw new Error('no readout');
          const top = () => strip.getBoundingClientRect().top - readout.getBoundingClientRect().top;
          const start = top();
          const [moved, wide] = [new Set([0]), new Set<string>()];
          let read = 0;
          // A shorter range draws days that the whole record leaves out.
          for (const range of sample?.querySelectorAll<HTMLElement>('[data-ranged] button') ?? []) {
            range.click();
            const last = Number(input.max);
            for (let at = 0; at < last + 10; at += 10) {
              input.value = String(Math.min(at, last));
              input.dispatchEvent(new Event('input', { bubbles: true }));
              if (!lines.classList.contains('invisible')) read++;
              moved.add(Math.round(top() - start));
              if (lines.scrollWidth > lines.clientWidth + 1) wide.add(lines.textContent ?? '');
            }
          }
          return { moved: [...moved], wide: [...wide], read };
        });
        expect({ moved, wide }, `${name} at ${width} px`).toEqual({ moved: [0], wide: [] });
        expect(read, `${name}: days read`).toBeGreaterThan(50);
      }
    }
  });

  // The days whose words once took a line more than the room had, though other days' words are wider in all. Each is so at
  // a few widths only, which are others where a browser sets its letters wider, so every width of a telephone is asked.
  test(`${path}: nor with larger text, at any width of a telephone`, async ({ page }, testInfo) => {
    // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on every project but desktop, not a disabled test
    test.skip(testInfo.project.name !== 'desktop', 'the widths and the sizes are the test’s own');
    test.slow();
    await page.setViewportSize({ width: 430, height: 800 });
    for (const size of ['150%', '200%']) {
      await open(page, path);
      await page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize;
      }, size);
      for (const [name, range, days] of [
        ['threeYears', 0, [92, 119, 142, 145]],
        ['elevenYears', 0, [73, 74, 98, 132]],
        // 15 December 2025 and 10 September 2026, which the whole record does not draw.
        ['elevenYears', 2, [156]],
        ['elevenYears', 3, [293]],
      ] as const) {
        await choose(page, names[name]);
        const { slider, ranges } = partsOf(page, name);
        await expect(slider).toBeVisible();
        await ranges.nth(range).evaluate((button: HTMLElement) => button.click());
        const moved = await slider.evaluate((input: HTMLInputElement, days: readonly number[]) => {
          const sample = input.closest<HTMLElement>('[data-sample]');
          const readout = sample?.querySelector('[data-readout]');
          const strip = sample?.querySelector('[data-slot="strip"]');
          if (!sample || !readout || !strip) throw new Error('no readout');
          // The other parts of the page would only be laid out again at each width.
          for (let part = sample.closest('section'); part && part !== document.body; part = part.parentElement as never)
            for (const other of part.parentElement?.children ?? [])
              if (other !== part) other.setAttribute('hidden', '');
          const top = () => Math.round(strip.getBoundingClientRect().top - readout.getBoundingClientRect().top);
          const moved: string[] = [];
          for (let width = 300; width <= 430; width++) {
            document.dispatchEvent(new Event('pointerdown'));
            sample.style.width = `${width}px`;
            window.dispatchEvent(new Event('resize'));
            const start = top();
            for (const day of days) {
              input.value = String(day);
              input.dispatchEvent(new Event('input', { bubbles: true }));
              if (top() !== start) moved.push(`day ${day} at ${width} px by ${top() - start}`);
            }
          }
          return moved;
        }, days);
        expect(moved, `${name}, range ${range}, with the text at ${size}`).toEqual([]);
      }
    }
  });

  test(`${path}: paper gets the chart for any width, with no day and no ring, and the screen gets it back`, async ({
    page,
  }) => {
    const parts = await open(page, path);
    const html = await (await page.request.get(path)).text();
    /** Every line, shape and word of the chart. The hand is none of them: nobody sees it at rest. */
    const shapes = (from: string | null = null) =>
      page.evaluate(
        ([text]) => {
          const root = text === null ? document : new DOMParser().parseFromString(text ?? '', 'text/html');
          const chart = root.querySelector('div[data-sample="threeYears"] [data-slot="worth-chart"] svg');
          return Array.from(chart?.querySelectorAll('*') ?? [])
            .filter((one) => !one.closest('[data-slot="worth-hand"]'))
            .map(({ tagName, attributes, children, textContent }) => [
              tagName,
              children.length === 0 ? textContent : '',
              ...Array.from(attributes, ({ name, value }) => `${name}=${value}`).toSorted(),
            ]);
        },
        [from],
      );
    const outline = () => parts.picture.evaluate((one) => getComputedStyle(one).outlineStyle);
    const [sent, screen] = [await shapes(html), await shapes()];
    expect(screen).not.toEqual(sent);
    await parts.slider.focus();
    await page.keyboard.press('ArrowLeft');
    await speaks(parts, 'day', 'a day is read');
    expect(await outline(), 'the ring of the keys').toBe('solid');

    await tell(page, 'beforeprint');
    await page.emulateMedia({ media: 'print' });
    await speaks(parts, 'rest', 'on paper');
    const paper = await shapes();
    const numbers = (drawing: string[][]) =>
      JSON.stringify(drawing)
        .match(/\d+(\.\d+)?/g)
        ?.map(Number) ?? [];
    const words = (drawing: string[][]) => JSON.stringify(drawing).replace(/\d+(\.\d+)?/g, '');
    expect(words(paper)).toBe(words(sent));
    // The script has a day in cents and its shades in thousandths, and each place in the drawing is a tenth of a unit.
    const [drawn, server] = [numbers(paper), numbers(sent)];
    expect(Math.max(...drawn.map((one, at) => Math.abs(one - (server[at] ?? Number.NaN))))).toBeLessThan(0.35);
    expect(await outline(), 'no ring on paper').toBe('none');
    await tell(page, 'afterprint');
    await page.emulateMedia({ media: null });
    await expect.poll(async () => JSON.stringify(await shapes()) === JSON.stringify(screen)).toBe(true);
    await speaks(parts, 'rest', 'after paper');
    await page.keyboard.press('ArrowLeft');
    await speaks(parts, 'day', 'a key again');
  });

  test(`${path}: how far back a chart goes is chosen under it, once its script has come`, async ({ page }) => {
    // Until then the row has its room, and nobody is offered a button that does nothing.
    let come = () => {};
    const scripts = new Promise<void>((resolve) => {
      come = resolve;
    });
    await page.route(/\.js$/, async (route) => {
      await scripts;
      await route.continue();
    });
    await page.goto(path, { waitUntil: 'commit' });
    await expect(page.locator('footer')).toBeAttached();
    // Each face by itself: WebKit's `document.fonts.ready` waits for the page, and so for the scripts held here.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const asked = [...document.fonts].filter(({ status }) => status !== 'unloaded');
          return asked.length > 0 && asked.every(({ status }) => status === 'loaded');
        }),
      )
      .toBe(true);
    const parts = partsOf(page, 'threeYears');
    await expect(parts.row).toHaveCount(1);
    await expect(parts.ranges.first()).toBeHidden();
    await expect(page.getByRole('group', { name: group, exact: true })).toHaveCount(0);
    const before = await parts.around();
    come();
    await expect(parts.ranges.first()).toBeVisible();
    expect(await parts.around()).toEqual(before);

    for (const [name, offered] of [
      ['threeYears', [buttons[0], ...buttons.slice(3)]],
      ['elevenYears', [...buttons]],
    ] as const) {
      await choose(page, names[name]);
      const row = page.getByRole('group', { name: group, exact: true });
      await expect(row).toHaveCount(1);
      for (const [at, one] of offered.entries())
        await expect(row.getByRole('button', { name: one, exact: true, pressed: at === 0 })).toHaveCount(1);
      await expect(row.getByRole('button')).toHaveCount(offered.length);
    }
  });

  for (const way of ['a finger', 'a mouse', 'a key'] as const)
    test(`${path}: ${way} changes the range of a chart, and nothing else of the sample`, async ({ page, hasTouch }) => {
      const parts = await open(page, path);
      const press = async (place: number) => {
        const button = parts.ranges.nth(place);
        if (way === 'a key') {
          await button.focus();
          return page.keyboard.press(place === 0 ? 'Space' : 'Enter');
        }
        const { x, y, width, height } = await boxOf(button);
        if (way === 'a finger') await tap(page, hasTouch, x + width / 2, y + height / 2);
        // A window without touch has the events of one, and no click comes of those.
        if (way === 'a mouse' || !hasTouch) await page.mouse.click(x + width / 2, y + height / 2);
      };
      const around = await parts.around();
      const all = { drawing: await parts.picture.innerHTML(), days: await daysOf(parts) };
      const seen = new Set([all.drawing]);
      for (const [place, count] of [
        [1, 366],
        [2, 185],
        [3, 32],
      ] as const) {
        await press(place);
        await expect.poll(() => pressed(parts)).toEqual([[place], [place]]);
        expect(await daysOf(parts), 'the reach of the slider').toBe(count);
        seen.add(await parts.picture.innerHTML());
        expect(await parts.around(), 'nothing else changes or moves').toEqual(around);
        await speaks(parts, 'rest', 'after a change of range');
        if (way === 'a key') await expect(parts.ranges.nth(place)).toBeFocused();
      }
      expect(seen.size, 'a picture for each range').toBe(4);
      await press(0);
      await expect.poll(() => pressed(parts)).toEqual([[0], [0]]);
      expect({ drawing: await parts.picture.innerHTML(), days: await daysOf(parts) }).toEqual(all);
    });

  test(`${path}: a day that was read rests when the range changes, and the next one is of the new range`, async ({
    page,
  }) => {
    const parts = await open(page, path);
    await parts.slider.press('Home');
    await speaks(parts, 'day', 'the first day of all');
    await parts.ranges.nth(YEAR).click();
    await speaks(parts, 'rest', 'a mouse');
    await parts.slider.press('Home');
    expect(await dayRead(parts)).toContain(year.begins);
    expect(plain(await parts.slider.getAttribute('aria-valuetext'))).toContain(year.begins.replace(/^\S+ /, ''));
    // The strip has every purchase of the record in any range: the veil begins after those the day's words count. So it is
    // in this sample of three years, where nothing was sold; what was sold since has no stripe (docs/UX.md §3).
    const bought = Number(/(\d+) \S+\.$/.exec(await dayRead(parts))?.[1]);
    const centres = await parts.buttons.evaluateAll((all) =>
      all.map((one) => one.getBoundingClientRect()).map(({ left, width }) => left + width / 2),
    );
    expect(bought).toBeGreaterThan(1);
    const veil = await veilOf(parts);
    expect(veil?.left, 'the veil, after the last one bought').toBeGreaterThanOrEqual(centres[bought - 1] ?? Infinity);
    expect(veil?.left, 'the veil, before the next').toBeLessThanOrEqual(centres[bought] ?? 0);
    await parts.ranges.nth(0).focus();
    await page.keyboard.press('Enter');
    // At rest no stripe is veiled.
    await speaks(parts, 'rest', 'the keys');
    await parts.slider.press('Home');
    expect(await dayRead(parts)).toBe(days.first);
    // As a screen reader presses: no pointer and no focus.
    await parts.ranges.nth(YEAR).evaluate((one: HTMLElement) => one.click());
    await speaks(parts, 'rest', 'a press of its own');
  });

  test(`${path}: a day rests too where the new range begins on the same one`, async ({ page }) => {
    // As in a record that is exactly a year old: its last year is the whole of it.
    await page.route(
      (url) => url.pathname === path,
      async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(/ data-ranges="([^"]*)"/, (_, sent: string) => {
          const [all, , ...shorter] = JSON.parse(sent.replaceAll('&quot;', '"').replaceAll('&#x27;', "'"));
          const ranges = JSON.stringify([all, all, ...shorter]);
          return ` data-ranges="${ranges.replaceAll('"', '&quot;')}"`;
        });
        await route.fulfill({ response, body });
      },
    );
    const parts = await open(page, path);
    await parts.slider.press('Home');
    await speaks(parts, 'day', 'the first day');
    await parts.ranges.nth(YEAR).evaluate((one: HTMLElement) => one.click());
    expect(await pressed(parts)).toEqual([[YEAR], [YEAR]]);
    await speaks(parts, 'rest', 'after the press');
  });

  test(`${path}: each sample keeps its own range, and a page that is loaded again shows all`, async ({ page }) => {
    const [three, eleven] = [await open(page, path), partsOf(page, 'elevenYears')];
    await three.ranges.nth(YEAR).click();
    await choose(page, names.elevenYears);
    await expect(eleven.slider).toBeVisible();
    expect(await pressed(eleven)).toEqual([[0], [0]]);
    await eleven.slider.press('Home');
    expect(await dayRead(eleven)).toBe(days.oldest);
    await eleven.ranges.last().click();
    expect(await daysOf(eleven)).toBe(32);
    await choose(page, names.threeYears);
    expect(await pressed(three)).toEqual([[YEAR], [YEAR]]);
    expect(await daysOf(three)).toBe(366);
    await page.reload();
    await expect(three.slider).toBeVisible();
    expect(await pressed(three)).toEqual([[0], [0]]);
  });

  test(`${path}: the row is one stop of Tab, and the arrows walk it without choosing`, async ({ page }) => {
    const parts = await open(page, path);
    const stops = () => parts.ranges.evaluateAll((all) => all.map((one) => (one as HTMLElement).tabIndex));
    expect(await stops()).toEqual([0, -1, -1, -1]);
    await parts.ranges.first().focus();
    for (const [key, place] of [
      ['ArrowRight', 1],
      ['ArrowRight', 2],
      ['End', 3],
      ['ArrowRight', 0],
      ['ArrowLeft', 3],
      ['Home', 0],
      ['ArrowRight', 1],
    ] as const) {
      await page.keyboard.press(key);
      await expect(parts.ranges.nth(place), key).toBeFocused();
    }
    expect(await pressed(parts)).toEqual([[0], [0]]);
    await page.keyboard.press('Space');
    expect(await pressed(parts)).toEqual([[YEAR], [YEAR]]);
    await expect(parts.ranges.nth(YEAR)).toBeFocused();
    expect(await stops()).toEqual([-1, 0, -1, -1]);
    const ring = await parts.ranges.nth(YEAR).evaluate((one) => getComputedStyle(one).outlineStyle);
    expect(ring, 'the ring of the keys').toBe('solid');
  });

  test(`${path}: paper gets the chosen range with its dates, and no button`, async ({ page }) => {
    const parts = await open(page, path);
    const axis = parts.chart.locator('text').filter({ hasText: year.axis.replaceAll(' ', '\u00a0') });
    await expect(axis).toHaveCount(0);
    await parts.ranges.nth(YEAR).click();
    await tell(page, 'beforeprint');
    await page.emulateMedia({ media: 'print' });
    await expect(axis).toBeVisible();
    for (const words of drawn.slice(1))
      await expect(parts.chart.locator('text').filter({ hasText: words.replaceAll(' ', '\u00a0') })).toHaveCount(0);
    expect(await parts.row.evaluate((one) => getComputedStyle(one).display)).toBe('none');
    await tell(page, 'afterprint');
    await page.emulateMedia({ media: null });
    await expect(parts.ranges.nth(YEAR)).toBeVisible();
    expect(await pressed(parts)).toEqual([[YEAR], [YEAR]]);
    expect(await daysOf(parts)).toBe(366);
  });

  test(`${path}: every button is whole and large enough, in a narrow window and in large text`, async ({ page }) => {
    // Both samples in each of four windows.
    test.slow();
    for (const [width, size, least] of [
      [320, '100%', 44],
      [320, '200%', 44],
      [360, '100%', 44],
      [1280, '100%', 44],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, path);
      // Chromium on Linux sets each letter on a whole pixel, so a word may be half a pixel a letter wider there.
      await page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize;
        for (const one of document.querySelectorAll<HTMLElement>('[data-ranged]')) one.style.letterSpacing = '0.5px';
      }, size);
      for (const name of ['threeYears', 'elevenYears'] as const) {
        await choose(page, names[name]);
        const { ranges, row } = partsOf(page, name);
        await expect(ranges.first()).toBeVisible();
        const at = `${name} at ${width} px with the text at ${size}`;
        const found = await ranges.evaluateAll((all) =>
          all.map((one) => {
            const words = document.createRange();
            words.selectNodeContents(one.firstChild ?? one);
            const [box, text] = [one.getBoundingClientRect(), words.getBoundingClientRect()];
            const isWhole = text.left >= box.left && text.right <= box.right && words.getClientRects().length === 1;
            return { isWhole, least: Math.min(box.width, box.height) };
          }),
        );
        expect(
          found.map(({ isWhole }) => isWhole),
          `whole words, ${at}`,
        ).toEqual(found.map(() => true));
        expect(Math.min(...found.map((one) => one.least)), `the least side, ${at}`).toBeGreaterThanOrEqual(least);
        const wide = await row.evaluate((one) => [
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
          (one.firstElementChild?.scrollWidth ?? 0) - (one.firstElementChild?.clientWidth ?? 0),
        ]);
        expect(Math.max(...wide), `nothing sideways, ${at}`).toBeLessThanOrEqual(1);
      }
    }
  });
}
