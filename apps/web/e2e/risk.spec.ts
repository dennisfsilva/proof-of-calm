import { expect } from '@playwright/test';
import { test } from './support';

const TARGET = 44;

// The Risk page's layout on every project of the matrix (docs/LEGAL.md §5): site.spec.ts runs on desktop only, and
// what these check breaks on the narrowest screen (android-small) and at 125 % text (zoom-125).

// A site table puts its main figure right after the row header (docs/DESIGN.md §8), so the narrowest screen and the
// largest text read each fall before the table scrolls.
test('the Risk page shows the Fall column without scrolling', async ({ page }) => {
  await page.goto('/risk');
  const region = page.getByRole('region', { name: /^Falls from each high/ });
  const fall = region.getByRole('columnheader', { name: 'Fall', exact: true });
  const [outer, header] = await Promise.all([region.boundingBox(), fall.boundingBox()]);
  expect(outer).not.toBeNull();
  expect(header).not.toBeNull();
  if (outer === null || header === null) return;
  expect(header.x + header.width).toBeLessThanOrEqual(outer.x + outer.width);
});

// A link target that wraps takes padding instead of a minimum height (docs/DESIGN.md §8): a one-line label fills the
// target and a wrapped one is taller. matrix.spec.ts leaves the links of a list out of its target check.
test('every official warning is a target of the full height, and the checked line stands under them', async ({
  page,
}) => {
  await page.goto('/risk');
  const section = page.locator('section[aria-labelledby="risk-warnings-title"]');
  const links = section.getByRole('listitem').getByRole('link');
  await expect(links).toHaveCount(3);
  const boxes = await links.evaluateAll((items) =>
    items.map((item) => {
      const { top, bottom, height } = item.getBoundingClientRect();
      return { top, bottom, height };
    }),
  );
  for (const [index, box] of boxes.entries()) {
    expect(box.height, `warning ${index + 1}`).toBeGreaterThanOrEqual(TARGET - 0.5);
    const above = boxes[index - 1];
    if (above !== undefined) expect(box.top, `warning ${index + 1}`).toBeGreaterThanOrEqual(above.bottom);
  }
  const checked = section.getByText(/^Links checked .+\.$/);
  await expect(checked).toHaveCount(1);
  const line = await checked.boundingBox();
  const last = await links.last().boundingBox();
  expect(line).not.toBeNull();
  expect(last).not.toBeNull();
  if (line === null || last === null) return;
  expect(line.y).toBeGreaterThanOrEqual(last.y + last.height);
});
