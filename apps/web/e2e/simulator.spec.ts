import { expect, type Locator, type Page } from '@playwright/test';
import { fixtureSnapshot } from '@proofofcalm/app/lib/services/fixtures';
import learn from '../../../packages/app/src/features/learn/messages/en.json' with { type: 'json' };
import { seedPlan } from './seed';
import {
  SIMULATOR_ANY_CREDIT,
  SIMULATOR_CREDIT,
  SIMULATOR_DATA_FROM,
  SIMULATOR_DATASET,
  SIMULATOR_ETH,
  SIMULATOR_INDEX_PATH,
  SIMULATOR_PATH,
  SIMULATOR_SOL,
  simulatorIndex,
  simulatorPath,
} from './simulator-fixture';
import { test } from './support';

// The simulator's route on the viewport matrix (docs/EDUCATION.md §7). With the publish switch's `display` on, the
// build serves the real reference closes at /data/prices/, so each test sends every path there it does not route
// itself to a 404 (decision P6): a published coin is a synthetic file served by page.route (simulator-fixture.ts),
// and a coin left unrouted, the index included unless a test routes it, shows the unpublished state. The service
// worker is blocked, so no request of its own passes the page's routes by.

test.use({ serviceWorkers: 'block' });

// Registered before each test's own routes: Playwright tries the most recently registered matching route first, so
// a test's synthetic file wins over this catch-all.
test.beforeEach(async ({ page }) => {
  await page.route('**/data/prices/**', (route) => route.fulfill({ status: 404 }));
});

const words = learn.simulator;
const RUN = { name: words.form.run };

/** Serves the synthetic files of the coins given; every other coin's path answers the catch-all's 404. */
async function serve(page: Page, files: readonly { readonly coin: string }[]) {
  for (const file of files) {
    await page.route(`**${simulatorPath(file.coin)}`, (route) => route.fulfill({ json: file }));
  }
}

/** The screen's h1, and its area no longer busy. */
async function ready(page: Page) {
  await page.goto('/learn/simulator');
  await expect(page.getByRole('heading', { level: 1, name: words.title, exact: true })).toBeVisible();
  await expect(page.locator('[data-testid="simulator-result"][aria-busy="false"]')).toHaveCount(1);
}

const share = (page: Page, coin: string) => page.getByRole('textbox', { name: `${coin} share (%)` });
const amount = (page: Page) => page.getByRole('textbox', { name: 'Monthly amount (EUR)' });
const search = (page: Page) => page.getByRole('searchbox', { name: 'Find a coin' });
// The coin list stays folded (ADR-0052): type the name, then click the exact button, since "Add Bitcoin"
// would also match "Add Bitcoin Cash".
async function addCoin(page: Page, name: string, ticker: string) {
  await search(page).fill(name);
  await page.getByRole('button', { name: `Add ${name} (${ticker})`, exact: true }).click();
}
const result = (page: Page) => page.getByRole('heading', { level: 2, name: words.result.heading });
const multiple = (page: Page) =>
  page.locator('dt', { hasText: words.result.multiple }).locator('xpath=following-sibling::dd[1]');

/** Runs and reads the multiple, after the result heading has taken the focus. */
async function run(page: Page): Promise<string> {
  await page.getByRole('button', RUN).click();
  await expect(result(page)).toBeFocused();
  return (await multiple(page).textContent()) ?? '';
}

/** Presses Tab, a bounded number of times, until `target` holds the focus. */
async function tabTo(page: Page, target: Locator) {
  const focused = () => target.evaluate((element) => element === document.activeElement);
  for (let step = 0; step < 80 && !(await focused()); step += 1) await page.keyboard.press('Tab');
  await expect(target).toBeFocused();
}

test('with no dataset on the server, the screen says the price history is not published yet', async ({ page }) => {
  const answer = page.waitForResponse((response) => new URL(response.url()).pathname === SIMULATOR_PATH);
  await ready(page);
  expect((await answer).status()).toBe(404);
  await expect(page.getByText(words.unpublished, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', RUN)).toHaveCount(0);
  await expect(page.getByText(SIMULATOR_ANY_CREDIT)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reload' })).toHaveCount(0);
  await expect(page).toHaveURL(/\/learn\/simulator$/);
});

test("with BTC's dataset, the form gives the data's first day under the start, and no credit before a run", async ({
  page,
}) => {
  await serve(page, [SIMULATOR_DATASET]);
  await ready(page);
  await expect(page.getByText(SIMULATOR_DATA_FROM, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', RUN)).toBeVisible();
  await expect(page.getByText(SIMULATOR_ANY_CREDIT)).toHaveCount(0);
});

test('a run, then a changed split and changed dates, each run again, give different multiples', async ({ page }) => {
  await serve(page, [SIMULATOR_DATASET, SIMULATOR_SOL]);
  await ready(page);
  await addCoin(page, 'Bitcoin', 'BTC');
  await share(page, 'Bitcoin').fill('100');
  await amount(page).fill('100');
  const first = await run(page);
  // BTC's file holds Kraken's closes alone, so the credit names Kraken alone; SOL's two-source days add the clause.
  await expect(page.getByText(SIMULATOR_CREDIT.kraken, { exact: true })).toHaveCount(1);

  await addCoin(page, 'Solana', 'SOL');
  await expect(result(page)).toHaveCount(0);
  await share(page, 'Bitcoin').fill('50');
  await share(page, 'Solana').fill('50');
  const second = await run(page);
  expect(second).not.toBe(first);
  await expect(page.getByText(SIMULATOR_CREDIT.mixed, { exact: true })).toHaveCount(1);
  await expect(page.getByText(SIMULATOR_ANY_CREDIT)).toHaveCount(1);

  await page.getByLabel(words.form.start, { exact: true }).fill('2024-10-01');
  await expect(result(page)).toHaveCount(0);
  const third = await run(page);
  expect(third).not.toBe(second);
});

test('a coin whose file answers 404 at a share above 0 is marked on its row and takes the focus', async ({ page }) => {
  await serve(page, [SIMULATOR_DATASET]);
  const answer = page.waitForResponse((response) => new URL(response.url()).pathname === simulatorPath('ETH'));
  await ready(page);
  await addCoin(page, 'Bitcoin', 'BTC');
  await addCoin(page, 'Ethereum', 'ETH');
  expect((await answer).status()).toBe(404);
  await share(page, 'Bitcoin').fill('50');
  await share(page, 'Ethereum').fill('50');
  await amount(page).fill('100');
  await expect(page.getByText(/^No reference closes for Ethereum yet\. Set/)).toBeVisible();
  await page.getByRole('button', RUN).click();
  await expect(share(page, 'Ethereum')).toBeFocused();
  await expect(result(page)).toHaveCount(0);
});

test("with the dataset's index, the picker gives each coin's first close, and Decred alone runs to its own line", async ({
  page,
}) => {
  await serve(page, [SIMULATOR_DATASET]);
  await page.route(`**${SIMULATOR_INDEX_PATH}`, (route) =>
    route.fulfill({ json: simulatorIndex([SIMULATOR_DATASET]) }),
  );
  await ready(page);
  await search(page).fill('Bitcoin');
  await expect(page.getByRole('button', { name: 'Add Bitcoin (BTC)', exact: true })).toHaveAccessibleDescription(
    /^Reference closes from 4\sMar\s2024$/,
  );
  await search(page).fill('Decred');
  await expect(page.getByRole('button', { name: 'Add Decred (DCR)', exact: true })).toHaveAccessibleDescription(
    words.form.coinNone,
  );
  await addCoin(page, 'Decred', 'DCR');
  await share(page, 'Decred').fill('100');
  await amount(page).fill('100');
  await page.getByRole('button', RUN).click();
  await expect(page.getByText(/^No reference closes for Decred yet\. Set/)).toBeVisible();
  await expect(page.getByText('Choose a full date: day, month, and year.')).toHaveCount(0);
  await expect(share(page, 'Decred')).toBeFocused();
});

test('Fill in from your plan copies the stored plan, and the result says the purchases are on Portfolio', async ({
  page,
}) => {
  await seedPlan(page, fixtureSnapshot());
  await serve(page, [SIMULATOR_DATASET, SIMULATOR_ETH]);
  await ready(page);
  await page.getByRole('button', { name: words.form.fill }).click();
  await expect(share(page, 'Bitcoin')).toHaveValue('70');
  await expect(share(page, 'Ethereum')).toHaveValue('30');
  // The seeded plan's number format writes the decimal separator (ADR-0034).
  await expect(amount(page)).toHaveValue(/^100[.,]00$/);
  await run(page);
  await expect(page.getByText(words.result.portfolio, { exact: true })).toBeVisible();
});

// Decision P5: the result's Why? opens the Simulator module in its sheet on the section about what it leaves out,
// and closing the sheet gives the focus back to the Why? (as why.spec.ts checks the other links).
test("after a run, the result's Why? opens the Simulator module on what it leaves out", async ({ page }) => {
  await serve(page, [SIMULATOR_DATASET]);
  await ready(page);
  await addCoin(page, 'Bitcoin', 'BTC');
  await share(page, 'Bitcoin').fill('100');
  await amount(page).fill('100');
  await run(page);

  const link = page.getByRole('button', { name: words.result.why, exact: true });
  await link.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'What monthly buying would have done, including the years it hurt.' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { level: 2, name: 'What this does not show' })).toBeFocused();
  await expect(page).toHaveURL(/\/learn\/simulator$/);

  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();
  await expect(link).toBeFocused();
});

test('the form and Run work by keyboard alone, and the result heading takes the focus', async ({ page }) => {
  await serve(page, [SIMULATOR_DATASET]);
  await ready(page);
  await tabTo(page, search(page));
  await page.keyboard.type('Bitcoin');
  await tabTo(page, page.getByRole('button', { name: 'Add Bitcoin (BTC)', exact: true }));
  await page.keyboard.press('Enter');
  await expect(share(page, 'Bitcoin')).toBeFocused();
  await page.keyboard.type('100');
  await tabTo(page, amount(page));
  await page.keyboard.type('100');
  await tabTo(page, page.getByRole('button', RUN));
  await page.keyboard.press('Enter');
  await expect(result(page)).toBeFocused();
  await expect(multiple(page)).not.toBeEmpty();
});
