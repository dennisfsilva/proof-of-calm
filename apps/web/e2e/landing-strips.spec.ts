import { expect, type Locator, type Page } from '@playwright/test';
import { pageLink } from '../lib/site/pages';
import { firstScreen, moveMouse, test } from './support';

// The strips of the landing page (docs/UX.md §3 and §10): a list of words until the page's script has drawn them, and
// from then on read by a finger, a mouse and the keys, in the place of the text over them. What each stripe says is
// held by src/site/landing/strip-data.test.ts.

const PAGES = [
  {
    path: pageLink('landing', 'en'),
    raised: /^Bitcoin, held for .*\. Bought 13\sMarch\s2020 for €1,000\.00\.$/,
    before: /^This one is .* old\.$/,
    later: '15 years, 2 months',
    weeks: ['€50', '€25', '€50'],
    names: ['Three weeks', 'Three years', 'Eleven years'],
    // Where the three sentences, on Windows, take one line more or fewer by an age's width.
    edges: [344, 1131, 1143, 1152, 1155, 1158],
  },
  {
    path: pageLink('landing', 'pt-PT'),
    raised: /^Bitcoin, contigo há .*\. Compra de 13\sde\smarço\sde\s2020, por 1000,00\s€\.$/,
    before: /^Esta tem .*\.$/,
    later: '15 anos e 2 meses',
    weeks: ['50 €', '25 €', '50 €'],
    names: ['Três semanas', 'Três anos', 'Onze anos'],
    edges: [333, 344, 1105, 1124, 1128, 1133],
  },
] as const satisfies readonly { path: ReturnType<typeof pageLink>; [key: string]: unknown }[];

type Strips = { readonly strip: Locator; readonly place: Locator };
const firstOf = (page: Page): Strips => partsIn(firstScreen(page));
const sampleOf = (page: Page, name: string): Strips => partsIn(page.locator(`div[data-sample="${name}"]`));
const partsIn = (within: Locator): Strips => ({
  strip: within.locator('[data-slot="strip"]'),
  place: within.locator('[data-readout]'),
});
const rest = ({ place }: Strips) => place.locator('[data-rest]');
const said = ({ place }: Strips) => place.locator('[data-said="stripe"]');
const plain = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

const resting = async (strips: Strips, why: string) => {
  await expect(rest(strips), why).toBeVisible();
  await expect(said(strips), why).toBeHidden();
};
const reading = async (strips: Strips, why: string) => {
  await expect(said(strips), why).toBeVisible();
  await expect(rest(strips), why).toBeHidden();
};
/** The name of the stripe that the readout speaks of, in the three lines of a sample. */
const wordsRead = async ({ place }: Strips) => {
  const [name = '', age = '', bought = ''] = await place.locator('[data-said="stripe"] [data-line]').allTextContents();
  return plain(`${name} ${age}. ${bought}`);
};
const choose = (page: Page, name: string) =>
  page.locator('section[aria-labelledby="h-hard"] label').filter({ hasText: name }).click();
const taken = (strips: Strips) => expect(strips.strip.locator('li > button').first()).toBeAttached();

/** Every stripe of a strip read by turns: how far each moves the strip from where it stood at rest, and what is too wide. */
const readAll = ({ strip }: Strips) =>
  strip.evaluate((root) => {
    const readout = root.parentElement?.querySelector<HTMLElement>('[data-readout]');
    const lines = readout?.querySelector('[data-said="stripe"]');
    if (!readout || !lines) throw new Error('no readout');
    const top = () => root.getBoundingClientRect().top - readout.getBoundingClientRect().top;
    const start = top();
    const [moves, over] = [new Set([0]), new Set<string>()];
    for (const button of root.querySelectorAll('button')) {
      button.focus({ preventScroll: true });
      moves.add(Math.round(top() - start));
      if (lines.scrollWidth > lines.clientWidth + 1) over.add(button.textContent ?? '');
    }
    return { moved: [...moves].toSorted((a, b) => a - b), wide: [...over] };
  });

for (const { path, raised, before, later, weeks, names, edges } of PAGES) {
  if (path == null) throw new Error('the landing page has no address');

  test.describe(`${path} without a script`, () => {
    test.use({ javaScriptEnabled: false });
    test('names every purchase in a list, with no button, no stop of the Tab key and one text', async ({ page }) => {
      await page.goto(path);
      for (const strips of [firstOf(page), sampleOf(page, 'threeYears')]) {
        await expect(strips.strip.getByRole('list')).toHaveCount(1);
        expect(await strips.strip.getByRole('listitem').count()).toBeGreaterThan(20);
        await expect(strips.strip.locator('button, a, [tabindex]')).toHaveCount(0);
        await resting(strips, 'the text at rest stands alone');
        expect(await said(strips).evaluate((one) => getComputedStyle(one).display)).toBe('none');
      }
      await expect(firstOf(page).strip.getByRole('listitem').filter({ hasText: raised })).toHaveCount(1);
    });
  });

  test(`${path}: the script takes the strips over and moves nothing outside them`, async ({ page }) => {
    // A clock behind the build: the page's day is the build's, so no age changes either. Of the field for one date only the
    // words that lie in it come now: its box is there before.
    await page.clock.setFixedTime(new Date('2019-06-01T12:00:00Z'));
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
    await page.locator('[data-slot="foot"], footer').last().waitFor();
    // Not `fonts.ready`, which waits in WebKit for a page that has loaded.
    await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
    const places = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('main *')]
          .filter((one) => !one.closest('[data-slot="strip-list"], [data-slot="strip"] svg, template'))
          .filter((one) => !one.closest('.is-one, #tried-words'))
          // Drawn again in a box that stays, by landing-charts.ts (landing-charts.spec.ts).
          .filter((one) => !one.closest('[data-slot="worth-picture"] > *'))
          .map((one) => {
            const { left, top, width, height } = one.getBoundingClientRect();
            return `${one.tagName} ${[left, top + window.scrollY, width, height].map(Math.round).join(' ')}`;
          }),
      );
    const first = firstOf(page);
    await expect(first.strip.locator('button')).toHaveCount(0);
    const was = await places();
    release();
    await taken(first);
    await taken(sampleOf(page, 'threeYears'));
    expect(await places()).toEqual(was);
    // One stop of the Tab key in each, and the first one's is the purchase that stands up.
    await expect(first.strip.locator('[tabindex="0"]')).toHaveCount(1);
    expect(plain(await first.strip.locator('[tabindex="0"]').textContent())).toMatch(raised);
  });

  test(`${path}: the first strip's names are counted to the reader's day`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2035-06-01T12:00:00Z'));
    await page.goto(path);
    const first = firstOf(page);
    await taken(first);
    await expect(first.strip.locator('[tabindex="0"]')).toContainText(later);
  });

  test(`${path}: a mouse reads the stripe under it, and leaves the text as it was`, async ({ page }) => {
    await page.goto(path);
    const first = firstOf(page);
    await taken(first);
    await first.strip.scrollIntoViewIfNeeded();
    // Its picture is uncovered from the left, and answers where it can be seen.
    await page.evaluate(() => Promise.all(document.getAnimations().map(({ finished }) => finished)));
    const was = await rest(first).innerHTML();
    const list = first.strip.locator('[data-slot="strip-list"]');
    const { x = 0, y = 0, width = 0 } = (await list.boundingBox()) ?? {};
    const spoken = new Set<string>();
    for (const part of [0.3, 0.6, 0.97]) {
      await moveMouse(page, x + width * part, y + 40);
      await reading(first, `at ${part} of the strip`);
      const name = plain(await first.strip.locator('button[data-over]').textContent());
      const [, age = '', bought = ''] = (await said(first).locator('div > *').allTextContents()).map(plain);
      expect(age).toMatch(before);
      const held = plain(await said(first).locator('[data-fill="age"]').textContent());
      const day = plain(await said(first).locator('[data-fill="day"]').textContent());
      expect(name).toContain(held);
      expect(name).toContain(day);
      expect(bought).toContain(day);
      spoken.add(name);
    }
    expect(spoken.size).toBe(3);
    // The field for one date sends this at every digit, while the mouse may lie on a strip.
    await page.locator('#tried').evaluate((field: HTMLInputElement) => {
      field.value = '2020-02-03';
      for (const type of ['input', 'change']) field.dispatchEvent(new Event(type, { bubbles: true }));
    });
    await reading(first, 'while a date is typed');
    // The mouse stands still, and the focus is not in the strip.
    await page.keyboard.press('Escape');
    await resting(first, 'after Escape');
    await moveMouse(page, x + width * 0.6, y + 40);
    await reading(first, 'when the mouse moves again');
    await page.mouse.move(x + width / 2, 1);
    await resting(first, 'once the mouse has left');
    expect(await rest(first).innerHTML()).toBe(was);
  });

  test(`${path}: the keys walk a sample's stripes, and Escape, paper and another sample end it`, async ({ page }) => {
    await page.goto(path);
    const sample = sampleOf(page, 'threeYears');
    await taken(sample);
    const buttons = sample.strip.locator('button');
    const count = await buttons.count();
    const nameOf = async (at: number) => plain(await buttons.nth(at).textContent());
    await expect(buttons.nth(count - 1)).toHaveAttribute('tabindex', '0');
    await buttons.nth(count - 1).focus();
    await reading(sample, 'the newest has the focus');
    expect(await wordsRead(sample)).toBe(await nameOf(count - 1));
    await page.keyboard.press('ArrowLeft');
    await expect(buttons.nth(count - 2)).toBeFocused();
    expect(await wordsRead(sample)).toBe(await nameOf(count - 2));
    await page.keyboard.press('Escape');
    await resting(sample, 'after Escape');

    await page.keyboard.press('Home');
    expect(await wordsRead(sample)).toBe(await nameOf(0));
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await resting(sample, 'on paper');

    await page.keyboard.press('ArrowRight');
    await reading(sample, 'a key again');
    // Changed without a press or a focus, as by a script or a voice.
    await page.getByRole('radio', { name: names[2], exact: true }).evaluate((one: HTMLInputElement) => one.click());
    await expect(sampleOf(page, 'elevenYears').place).toBeVisible();
    await page.getByRole('radio', { name: names[1], exact: true }).evaluate((one: HTMLInputElement) => one.click());
    await resting(sample, 'after another sample');
  });

  test(`${path}: a finger chooses a stripe, and a press elsewhere puts it down`, async ({ page, hasTouch }) => {
    await page.goto(path);
    const first = firstOf(page);
    await taken(first);
    const list = first.strip.locator('[data-slot="strip-list"]');
    await list.scrollIntoViewIfNeeded();
    await page.evaluate(() => Promise.all(document.getAnimations().map(({ finished }) => finished)));
    const { x = 0, y = 0, width = 0 } = (await list.boundingBox()) ?? {};
    /** A touch of the screen, or the events of one where the window has none. */
    const tap = (at: number, down: number) =>
      hasTouch
        ? page.touchscreen.tap(at, down)
        : page.evaluate(
            ([clientX = 0, clientY = 0]) => {
              const touch = { clientX, clientY, pointerType: 'touch', bubbles: true };
              const target = document.elementFromPoint(clientX, clientY);
              for (const type of ['pointerdown', 'pointerup']) target?.dispatchEvent(new PointerEvent(type, touch));
            },
            [at, down],
          );
    await tap(x + width * 0.3, y + 40);
    await reading(first, 'after a tap');
    const one = plain(await said(first).textContent());
    await tap(x + width * 0.7, y + 40);
    await expect.poll(async () => plain(await said(first).textContent())).not.toBe(one);
    await reading(first, 'after the next tap');
    await tap(x + width / 2, y - 40);
    await resting(first, 'after a tap elsewhere');
  });

  for (const { widths, sizes } of [
    { widths: [300, 320], sizes: ['125%', '200%'] },
    { widths: [340, 360], sizes: ['100%', '200%'] },
    { widths: [430, 768], sizes: ['100%', '200%'] },
    { widths: [900, 1440], sizes: ['125%', '150%'] },
  ])
    test(`${path}: no stripe says more than the room over its strip holds at ${widths.join(' and ')} px`, async ({
      page,
    }) => {
      // Every stripe of the four strips, each time.
      test.slow();
      for (const width of widths)
        for (const size of sizes) {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(path);
          // Chromium on Linux sets each letter on a whole pixel, so a word may be half a pixel a letter wider there.
          await page.evaluate((fontSize) => {
            document.documentElement.style.fontSize = fontSize;
            for (const one of document.querySelectorAll<HTMLElement>('[data-readout]'))
              one.style.letterSpacing = '0.5px';
          }, size);
          await page.evaluate(() => document.fonts.ready);
          for (const [name, sample] of [
            [null, null],
            [names[0], 'weeks'],
            [names[1], 'threeYears'],
            [names[2], 'elevenYears'],
          ] as const) {
            if (name !== null)
              await page.getByRole('radio', { name, exact: true }).evaluate((one: HTMLInputElement) => one.click());
            const strips = sample === null ? firstOf(page) : sampleOf(page, sample);
            await taken(strips);
            const { moved, wide } = await readAll(strips);
            const at = `${sample ?? 'the first strip'}, ${width} px with the text at ${size}`;
            expect(wide, `nothing sideways, ${at}`).toEqual([]);
            // With the text at twice its size on the narrowest windows one line may be added, once.
            const line = sample === null ? 44 : 56;
            if (width < 360 && size === '200%') {
              expect(moved.length, `one move at most, ${at}`).toBeLessThanOrEqual(2);
              expect(moved.at(-1), `of one line, ${at}`).toBeLessThanOrEqual(line + 1);
            } else expect(moved, `nothing moves, ${at}`).toEqual([0]);
          }
        }
    });

  test(`${path}: on a page that was built ten months ago too, no stripe moves the first strip`, async ({ page }) => {
    test.slow();
    const html = await (await page.request.get(path)).text();
    const built = /<meta name="build-date" content="([^"]+)"/.exec(html)?.[1];
    if (!built) throw new Error('the page does not say when it was built');
    const [year = 0, month = 0, day = 0] = built.split('-').map(Number);
    await page.clock.setFixedTime(new Date(Date.UTC(year, month - 1 + 10, day, 12)));
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const first = firstOf(page);
    await taken(first);
    for (const width of [320, 390, 768, ...edges]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.dispatchEvent(new Event('pointerdown')));
      await resting(first, 'before a stripe is read');
      const { moved, wide } = await readAll(first);
      expect({ moved, wide }, `${width} px`).toEqual({ moved: [0], wide: [] });
    }
  });

  test(`${path}: the strips are drawn as wide as the sheet, and as wide as the screen after it`, async ({
    page,
    browserName,
  }) => {
    // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on WebKit, not a disabled test
    test.skip(browserName !== 'chromium', 'only Chromium prints to a file');
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const strips of [firstOf(page), sampleOf(page, 'threeYears')]) await taken(strips);
    // Chromium asks the media questions again while the page is as wide as the sheet, and tells no observer of a size.
    const widths = await page.evaluateHandle(() => {
      const seen: { paper: boolean; strips: number[][] }[] = [];
      const note = (paper: boolean) => {
        const shown = [...document.querySelectorAll('[data-slot="strip"]')].filter((strip) => strip.clientWidth > 0);
        const strips = shown.map((strip) => {
          const { left, width } = strip.getBoundingClientRect();
          const drawn = strip.querySelectorAll('[data-slot="strip-picture"] > svg > :not([data-slot])');
          const end = Math.max(...Array.from(drawn, (stripe) => stripe.getBoundingClientRect().right));
          return [Math.round(width), Math.round(end - left)];
        });
        seen.push({ paper, strips });
      };
      note(false);
      matchMedia('print').addEventListener('change', ({ matches }) => note(matches));
      return seen;
    });
    await page.pdf({ format: 'A4' });
    await expect.poll(() => widths.evaluate((seen) => seen.map(({ paper }) => paper))).toEqual([false, true, false]);
    const [before, paper, after] = await widths.jsonValue();
    for (const { strips } of [before, paper, after].flatMap((one) => one ?? [])) {
      expect(strips).toHaveLength(2);
      for (const [width = 0, drawn = 0] of strips)
        expect(Math.abs(drawn - width), `${drawn} of ${width} px`).toBeLessThan(2);
    }
    expect(paper?.strips).not.toEqual(before?.strips);
    expect(after).toEqual(before);
  });

  test(`${path}: what Firefox and Safari copy for paper is drawn for any width`, async ({ page }) => {
    // Before the build, so the strips are on the page's own day.
    await page.clock.setFixedTime(new Date('2019-06-01T12:00:00Z'));
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const [first, sample] = [firstOf(page), sampleOf(page, 'threeYears')];
    for (const strips of [first, sample]) await taken(strips);
    const html = await (await page.request.get(path)).text();
    const server = await page.evaluateHandle((text) => new DOMParser().parseFromString(text, 'text/html'), html);
    const at = ['main > :has(h1)', 'div[data-sample="threeYears"]'];
    /** Every shape of the two strips, without the bars of a stripe that nobody raises: on the page, or in `from`. */
    const shapes = (from?: typeof server) =>
      page.evaluate(
        ([at, from]) =>
          at.map((one) =>
            Array.from(
              (from ?? document).querySelectorAll(
                `${one} [data-slot="strip"] svg *:not([data-slot="strip-raised"]:not([data-up]) > rect)`,
              ),
              ({ tagName, attributes, textContent }) => ({
                name: tagName,
                text: textContent,
                attrs: Object.fromEntries(Array.from(attributes, ({ name, value }) => [name, value])),
              }),
            ),
          ),
        [at, from] as const,
      );
    const lists = () => page.locator('[data-slot="strip-list"]').evaluateAll((all) => all.map((one) => one.outerHTML));
    const tell = (type: string) => page.evaluate((one) => window.dispatchEvent(new Event(one)), type);
    const places = (all: Awaited<ReturnType<typeof shapes>>) => all.flat().flatMap(({ attrs: { x } }) => x ?? []);

    const sent = await shapes(server);
    const [screen, names] = [await shapes(), await lists()];
    expect(places(screen).filter((x) => x.endsWith('%'))).toEqual([]);
    await tell('beforeprint');
    expect(await shapes()).toEqual(sent);
    // Firefox asks for paper before it makes the copy, and the page is still as wide as the window.
    await page.emulateMedia({ media: 'print' });
    expect(await page.evaluate(() => matchMedia('print').matches)).toBe(true);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const paper = await shapes();
    expect(paper).toEqual(sent);
    expect(places(paper).filter((x) => x !== '0' && !x.endsWith('%'))).toEqual([]);
    await tell('afterprint');
    await page.emulateMedia({ media: null });
    await expect.poll(async () => JSON.stringify(await shapes()) === JSON.stringify(screen)).toBe(true);
    expect(await shapes()).toEqual(screen);
    expect(await lists()).toEqual(names);

    // While somebody reads: the page puts the stripe down for paper, and the keys go on from it on the screen.
    for (const strips of [first, sample]) {
      const buttons = strips.strip.getByRole('button');
      await buttons.nth(5).focus();
      await reading(strips, 'a stripe is read');
      await tell('beforeprint');
      await resting(strips, 'on paper');
      expect(await shapes()).toEqual(sent);
      await tell('afterprint');
      await resting(strips, 'after paper');
      expect(await shapes()).toEqual(screen);
      await page.keyboard.press('ArrowRight');
      await expect(buttons.nth(6)).toBeFocused();
      await reading(strips, 'a key again');
      await page.keyboard.press('Escape');
    }
  });

  test(`${path}: printed past midnight on a page in view, the first strip is drawn for the sheet, on the day it says`, async ({
    page,
  }) => {
    const first = firstOf(page);
    const day = page.locator('[data-page-day]');
    const ages = () => first.strip.getByRole('listitem').allTextContents();
    await page.clock.setFixedTime(new Date('2035-03-12T12:00:00Z'));
    await page.goto(path);
    await taken(first);
    const [counted, said] = [await ages(), await day.textContent()];
    expect(said).toMatch(/^12 (March|de março de) 2035$/);
    // Nothing but the print comes: the page stayed in view, and nobody wrote in its field. An age turns on this day.
    await page.clock.setFixedTime(new Date('2035-03-13T12:00:00Z'));
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const places = await first.strip
      .locator('[data-slot="strip-picture"] > svg > rect')
      .evaluateAll((all) => all.flatMap((one) => [one.getAttribute('x') ?? '0', one.getAttribute('width') ?? '']));
    expect(places.length).toBeGreaterThan(0);
    expect(places.filter((place) => place !== '0' && !place.endsWith('%'))).toEqual([]);
    expect([await ages(), await day.textContent()]).toEqual([counted, said]);
  });

  test(`${path}: on a phone the age is smaller the longer it is`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    const sample = sampleOf(page, 'threeYears');
    await taken(sample);
    const sizes = await sample.strip.evaluate((root) => {
      const line = root.parentElement?.querySelector('[data-said="stripe"] [data-line="age"]');
      if (!line) throw new Error('no line for an age');
      const all = [...root.querySelectorAll('button')].map((button) => {
        button.focus({ preventScroll: true });
        return {
          letters: line.textContent?.length ?? 0,
          size: line.firstElementChild?.getBoundingClientRect().height ?? 0,
        };
      });
      return all.toSorted((a, b) => a.letters - b.letters).map(({ size }) => size);
    });
    expect(sizes.length).toBeGreaterThan(1);
    expect(sizes[0], 'the shortest beside the longest').toBeGreaterThan(1.1 * (sizes.at(-1) ?? 0));
  });

  test(`${path}: the three stripes of three weeks keep their words with larger text`, async ({ page }) => {
    for (const { width, size, said } of [
      { width: 390, size: '100%', said: weeks },
      // The stripe of the smaller purchase has no room for a word of this size in such a window.
      { width: 390, size: '200%', said: [weeks[0], weeks[2]] },
      { width: 1280, size: '200%', said: weeks },
    ]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize;
      }, size);
      await choose(page, names[0]);
      const { strip } = sampleOf(page, 'weeks');
      await expect(strip.locator('li > button')).toHaveCount(3);
      const sums = strip.locator('svg text').filter({ hasText: /€/ });
      const at = `${width} px with the text at ${size}`;
      await expect.poll(async () => (await sums.allTextContents()).map(plain), at).toEqual([...said]);
    }
  });

  test(`${path}: a page left open counts to the reader’s new day, as a page opened on it`, async ({ page }) => {
    test.slow();
    const first = firstOf(page);
    const noonOf = (day: string) => page.clock.setFixedTime(new Date(`${day}T12:00:00Z`));
    const open = async (day: string) => {
      await noonOf(day);
      await page.goto(path, { waitUntil: 'networkidle' });
      await taken(first);
      await taken(sampleOf(page, 'threeYears'));
      await expect(page.locator('#tried')).toBeVisible();
    };
    /** All that a day changes: every age, name and shade, the answer with its ruler, the rule and the field. */
    const counted = () =>
      page.evaluate(() => {
        const texts = (selector: string) => [...document.querySelectorAll(selector)].map((one) => one.textContent);
        const answer = document.querySelector('[data-bought]');
        return {
          ages: texts('[data-since]'),
          names: texts('[data-slot="strip"] li'),
          // Without the Tab stop, which stays where the reader stands.
          shades: [...document.querySelectorAll('[data-slot="strip-picture"]')].map((one) =>
            one.innerHTML.replace(/ tabindex="-?\d"/g, ''),
          ),
          answer: [answer?.className, answer?.innerHTML.replace(/ aria-(live|atomic)="\w+"/g, '')],
          rule: texts('[data-rule-line]:not([hidden])'),
          max: document.querySelector<HTMLInputElement>('#tried')?.max,
          none: texts('#tried-none'),
        };
      });
    const [opened, next, later, given] = ['2035-06-01', '2035-06-02', '2036-03-13', '2036-03-15'];
    const expected: Record<string, Awaited<ReturnType<typeof counted>>> = {};
    for (const day of [opened, next, later]) {
      await open(day);
      expected[day] = await counted();
    }
    expect(expected[later]?.ages, 'an age changes').not.toEqual(expected[next]?.ages);
    expect(expected[later]?.shades, 'and a shade').not.toEqual(expected[next]?.shades);

    await open(opened);
    expect(await counted()).toEqual(expected[opened]);
    await first.strip.locator('li > button').nth(2).focus();
    await reading(first, 'on the first day');
    await noonOf(next);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await resting(first, 'on the next day');
    expect(await counted(), 'the next day').toEqual(expected[next]);
    await noonOf(later);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    expect(await counted(), 'a day on which ages change').toEqual(expected[later]);

    // The focus stayed on its stripe, which keeps the one Tab stop: the next Tab leaves the strip.
    const stops = () =>
      first.strip
        .locator('li > button')
        .evaluateAll((all) =>
          all.flatMap((one, at) => ((one as HTMLElement).tabIndex === 0 ? [[at, one === document.activeElement]] : [])),
        );
    expect(await stops(), 'one Tab stop, and the focus on it').toEqual([[2, true]]);
    await page.keyboard.press('Tab');
    expect(await first.strip.evaluate((strip) => strip.contains(document.activeElement)), 'out of the strip').toBe(
      false,
    );

    // One press is one reading: each puts its age into the line once.
    await page.evaluate(() => {
      const shown: number[] = [];
      Object.assign(window, { shown });
      const age = document.querySelector('main > :has(h1) [data-said="stripe"] [data-fill="age"]');
      if (age) new MutationObserver((changes) => shown.push(changes.length)).observe(age, { childList: true });
    });
    await first.strip
      .locator('li > button')
      .nth(4)
      .evaluate((button) => button.focus({ preventScroll: true }));
    await reading(first, 'after the days');
    expect(await page.evaluate(() => (window as unknown as { shown: number[] }).shown)).toEqual([1]);

    // Past midnight on a page in view: the day that is given moves the page's own first.
    await noonOf(given);
    await page.locator('#tried').fill(given);
    await expect(page.locator('#tried-none')).toBeEmpty();
    await expect(page.locator('[data-answer="first"]')).toHaveText(/^(today|hoje)$/);
    await expect(page.locator('#tried')).toHaveAttribute('max', given);
    await resting(first, 'the strip is on the new day too');
  });
}
