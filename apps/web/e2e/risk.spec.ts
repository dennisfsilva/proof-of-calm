import { expect } from '@playwright/test';
import { test } from './support';

const TARGET = 44;

// The Risk page's layout on every project of the matrix (docs/LEGAL.md §5), in both languages: site-frame.spec.ts runs
// on fewer of them, and what these check breaks on the narrowest screen (android-small) and at 125 % text (zoom-125).
const PAGES = [
  {
    path: '/risk',
    table: 'Falls from each high to the low that followed',
    fall: 'Fall',
    checked: /^Links checked .+\.$/,
    index: 'On this page',
  },
  {
    path: '/pt/risco',
    table: 'Quedas de cada máximo até ao mínimo que se seguiu',
    fall: 'Queda',
    checked: /^Ligações verificadas a .+\.$/,
    index: 'Nesta página',
  },
];

for (const { path, table, fall, checked, index } of PAGES) {
  // A site table puts its main figure right after the row header (docs/DESIGN.md §8), so the narrowest screen and the
  // largest text read each fall before the table scrolls.
  test(`${path} shows the Fall column without scrolling`, async ({ page }) => {
    await page.goto(path);
    const region = page.getByRole('region', { name: table, exact: true });
    const column = region.getByRole('columnheader', { name: fall, exact: true });
    const [outer, header] = await Promise.all([region.boundingBox(), column.boundingBox()]);
    expect(outer).not.toBeNull();
    expect(header).not.toBeNull();
    if (outer === null || header === null) return;
    expect(header.x + header.width).toBeLessThanOrEqual(outer.x + outer.width);
  });

  // A day cut at the edge reads as another one, "2011" as "201".
  test(`${path}: every day in the table of falls is whole without scrolling`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const region = page.getByRole('region', { name: table, exact: true });
    const hidden = await region.evaluate((box) => box.scrollWidth - box.clientWidth);
    expect(hidden, 'px of the table out of sight').toBeLessThanOrEqual(0);
  });

  // A link target that wraps takes padding instead of a minimum height (docs/DESIGN.md §8): a one-line label fills the
  // target and a wrapped one is taller. matrix.spec.ts leaves the links of a list out of its target check.
  test(`${path}: every official warning is a target of the full height, and the checked line stands under them`, async ({
    page,
  }) => {
    await page.goto(path);
    const section = page.locator('section[aria-labelledby="warnings"]');
    const links = section.getByRole('listitem').getByRole('link');
    await expect(links).toHaveCount(3);
    const boxes = await links.evaluateAll((items) =>
      items.map((item) => {
        const { top, bottom, height } = item.getBoundingClientRect();
        return { top, bottom, height };
      }),
    );
    for (const [at, box] of boxes.entries()) {
      expect(box.height, `warning ${at + 1}`).toBeGreaterThanOrEqual(TARGET - 0.5);
      const above = boxes[at - 1];
      if (above !== undefined) expect(box.top, `warning ${at + 1}`).toBeGreaterThanOrEqual(above.bottom);
    }
    const line = section.getByText(checked);
    await expect(line).toHaveCount(1);
    const under = await line.boundingBox();
    const last = await links.last().boundingBox();
    expect(under).not.toBeNull();
    expect(last).not.toBeNull();
    if (under === null || last === null) return;
    expect(under.y).toBeGreaterThanOrEqual(last.y + last.height);
  });

  // The page runs no script, so the list is written twice: a closed fold up to 900 px, and an open list from there on.
  test(`${path}: “${index}” leads to every section, from a fold on a phone and from the left column on a computer`, async ({
    page,
  }) => {
    await page.goto(path);
    const wide = (page.viewportSize()?.width ?? 0) >= 900;
    const fold = page.locator('main details');
    const list = page.getByRole('navigation', { name: index, exact: true });
    await expect(fold).toHaveCount(1);
    if (wide) {
      await expect(fold).toBeHidden();
    } else {
      await expect(list).toHaveCount(0);
      await fold.locator('summary').click();
    }
    await expect(list).toHaveCount(1);
    const links = list.getByRole('link');
    await expect(links).toHaveCount(9);
    const headings = page.locator('main section > h2');
    for (const [at, link] of (await links.all()).entries()) {
      const heading = headings.nth(at);
      await expect(link).toHaveAttribute('href', `#${await heading.getAttribute('id')}`);
      await link.click();
      await expect(heading).toBeInViewport({ ratio: 1 });
      const hidden = await heading.evaluate((element) => {
        const { left, top, height } = element.getBoundingClientRect();
        const over = document.elementFromPoint(left + 4, top + height / 2);
        return over === null || !element.contains(over);
      });
      expect(hidden, `nothing lies over heading ${at + 1}`).toBe(false);
    }
  });

  // On a low window the list scrolls in itself, and a box that scrolls cuts whatever lies outside it (docs/DESIGN.md §6).
  test(`${path}: every link of the list in the left column keeps its whole focus ring`, async ({ page }) => {
    await page.goto(path);
    for (const height of [800, 360]) {
      await page.setViewportSize({ width: 1280, height });
      const links = page.getByRole('navigation', { name: index, exact: true }).getByRole('link');
      await expect(links).toHaveCount(9);
      for (const [at, link] of (await links.all()).entries()) {
        await link.focus();
        const cut = await link.evaluate((element) => {
          const probe = document.createElement('div');
          probe.style.width = 'calc(var(--focus-offset) + var(--focus-width))';
          document.body.append(probe);
          const ring = probe.getBoundingClientRect().width;
          probe.remove();
          const inner = element.getBoundingClientRect();
          const outer = element.closest('nav')?.getBoundingClientRect();
          if (ring === 0 || outer === undefined) return Number.NaN;
          return Math.max(
            outer.top - (inner.top - ring),
            outer.left - (inner.left - ring),
            inner.right + ring - outer.right,
            inner.bottom + ring - outer.bottom,
          );
        });
        expect(cut, `px of the ring of link ${at + 1} out of the list, ${height} px high`).toBeLessThanOrEqual(0.05);
      }
    }
  });
}

// The drawing keeps «perder-se» whole (docs/design-reference/kit/legal-words.js), and a browser breaks at its hyphen.
test('/pt/risco: at 1280 px the verb of the first sentence stands on one line, its pronoun with it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/pt/risco');
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.locator('h1 + p').evaluate((lead) => {
    const text = document.createTreeWalker(lead, NodeFilter.SHOW_TEXT);
    for (let node = text.nextNode(); node; node = text.nextNode()) {
      const start = node.textContent?.indexOf('perder-se') ?? -1;
      if (start < 0) continue;
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + 'perder-se'.length);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    }
    return 0;
  });
  expect(lines).toBe(1);
});
