import { expect } from '@playwright/test';
import { pageLink } from '../lib/site/pages';
import { cspViolations, recordCspViolations, test } from './support';

// The question about shares and ETFs under the Portuguese What to keep, and its two answers (docs/UX.md §12): two links
// to two pages, which work without a script, and nothing about the reader is sent or kept. How the pages are laid out:
// site-frame.spec.ts. That the United Kingdom is not served them: uk-block.spec.ts.

const KEEP = '/pt/o-que-guardar-para-o-irs';
const QUESTION = 'Também tens ações ou ETFs?';
const ANSWERS = [
  {
    path: '/pt/acoes-e-etfs/sim',
    label: 'Sim',
    lead: 'Contámos um sim, sem saber de quem é. Ajuda-nos a decidir.',
  },
  {
    path: '/pt/acoes-e-etfs/nao',
    label: 'Não',
    lead: 'Contámos um não, sem saber de quem é. Um não também conta.',
  },
];

test('the English What to keep asks no question', async ({ page }) => {
  await page.goto('/en/what-to-keep');
  // Its links are the calendar file of the day the app opens and, from the day that page is built, the guide to tax.
  const guide = pageLink('guide', 'en') === null ? [] : ['the guide to tax in Portugal'];
  await expect(page.getByRole('main').getByRole('link')).toHaveText(['Add 1 April to a calendar', ...guide]);
  await expect(page.locator(ANSWERS.map(({ path }) => `a[href="${path}"]`).join(', '))).toHaveCount(0);
  await expect(page.getByText('ETF')).toHaveCount(0);
});

test('robots.txt refuses the two answers and nothing else', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toContain('text/plain');
  const refused = (await robots.text()).split('\n').filter((line) => line.startsWith('Disallow'));
  expect(refused).toEqual(ANSWERS.map(({ path }) => `Disallow: ${path}`));
});

for (const { path, label, lead } of ANSWERS) {
  test(`${path}: the answer is one plain request, closed to search, and keeps nothing in the browser`, async ({
    page,
    context,
  }) => {
    await page.addInitScript(recordCspViolations);
    await page.goto(KEEP);
    const asked: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'document') asked.push(`${request.method()} ${request.url()}`);
    });
    const opened = page.waitForResponse((response) => new URL(response.url()).pathname === path);
    await page.getByRole('region', { name: QUESTION }).getByRole('link', { name: label, exact: true }).click();
    const response = await opened;
    expect(response.status()).toBe(200);
    expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(response.headers()['set-cookie']).toBeUndefined();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.getByRole('main').locator('p')).toHaveText([lead]);
    const { origin } = new URL(page.url());
    await page.waitForLoadState('networkidle');
    expect(asked, 'one request for the answer, with no query').toEqual([`GET ${origin}${path}`]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false });

    test(`${path}: the way from the question to the answer, and on to the record`, async ({ page }) => {
      await page.goto(KEEP);
      const question = page.getByRole('region', { name: QUESTION });
      await expect(question.getByRole('link')).toHaveText(['Sim', 'Não']);
      await question.getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(path);
      await expect(page).toHaveTitle('Obrigado · Proof of Calm');
      await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Obrigado');
      await expect(page.getByRole('main').locator('p')).toHaveText([lead]);
      // The page exists in Portuguese alone, so it offers no other language.
      await expect(page.getByRole('link', { name: 'English' })).toHaveCount(0);
      await page.getByRole('main').getByRole('link', { name: 'Ver o que é o registo', exact: true }).click();
      await expect(page).toHaveURL('/pt/record');
    });
  });
}
