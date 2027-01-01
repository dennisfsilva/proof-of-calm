import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { frontPage, pageLink } from '../lib/site/pages';
import { printed, tornHeadings } from './sheets';
import { brokenWords, cspViolations, recordCspViolations, strandedSigns, test } from './support';

// The public site's header and foot (docs/UX.md §3) on the pages that have them, the one for a wrong address, the five
// legal pages in both languages (docs/ROADMAP.md M4, AS5), Pricing, What to keep, whose own flows are in keep.spec.ts, its script
// among them, the guide to tax from the day it is built, whose flows are in guide.spec.ts, and the two answers about
// shares and ETFs, whose flows are in question.spec.ts, Help and About. The others answer with no
// script. At 320 px with the text at 200 % nothing scrolls sideways and every link can be reached, by day and by night.

const TARGET = 44;
const CONTACT = ['/contact', '/pt/contacto'];
const WRONG = ['/no-such-page', '/pt/nada-aqui'];
const TERMS = ['/terms', '/pt/termos'];
const COOKIES = ['/cookies', '/pt/cookies'];
const PRIVACY = ['/privacy', '/pt/privacidade'];
const LEGAL_PAGES = ['/risk', '/pt/risco', ...TERMS, ...PRIVACY, ...COOKIES, ...CONTACT];
const PRICING = { en: '/en/pricing', pt: '/pt/preco' };
/** The sample of a year as a document, on Pricing. */
const SHEETS = [
  { path: PRICING.en, title: 'Crypto record of 2025' },
  { path: PRICING.pt, title: 'Registo de cripto de 2025' },
];
const KEEP = { en: '/en/what-to-keep', pt: '/pt/o-que-guardar-para-o-irs' };
const HELP = { en: '/en/help', pt: '/pt/ajuda' };
const ABOUT = { en: '/en/about', pt: '/pt/sobre' };
const ANSWERS = ['/pt/acoes-e-etfs/sim', '/pt/acoes-e-etfs/nao'];
const guide = (language: 'en' | 'pt-PT') => pageLink('guide', language) ?? [];
const GUIDE = [guide('en'), guide('pt-PT')].flat();
const LANDING = (['en', 'pt-PT'] as const).flatMap((language) => pageLink('landing', language) ?? []);
const PAGES = [
  ...LANDING,
  ...WRONG,
  ...LEGAL_PAGES,
  PRICING.en,
  PRICING.pt,
  KEEP.en,
  KEEP.pt,
  HELP.en,
  HELP.pt,
  ...GUIDE,
  ...ANSWERS,
  ABOUT.en,
  ABOUT.pt,
];

/** Opens every list that the text folds away, so what it holds is measured too. */
const openFolds = (page: Page) =>
  page.locator('main details').evaluateAll((folds) => {
    for (const fold of folds) (fold as HTMLDetailsElement).open = true;
  });

/** The size of all text, as a reader sets it. */
const textAt = (page: Page, size: string) =>
  page.evaluate((fontSize) => {
    document.documentElement.style.fontSize = fontSize;
  }, size);

const NOTHING_EN = {
  lang: 'en',
  title: 'Nothing here',
  ways: 'Where to go next',
  next: [KEEP.en, guide('en'), frontPage('en')].flat(),
};
const NOTHING_PT = {
  lang: 'pt-PT',
  title: 'Aqui não há nada',
  ways: 'Por onde seguir',
  next: [KEEP.pt, guide('pt-PT'), frontPage('pt-PT')].flat(),
};
for (const { path, lang, title, ways, next } of [
  { path: '/no-such-page', ...NOTHING_EN },
  { path: '/pt/nada-aqui', ...NOTHING_PT },
])
  test(`${path}, a wrong address, answers 404 with the page in the new look, no script and no broken policy rule`, async ({
    page,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(response?.headers()['content-security-policy']).toContain("'strict-dynamic'");
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(`${title} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    const links = page.getByRole('navigation', { name: ways }).getByRole('link');
    await expect(links).toHaveCount(next.length);
    for (const [index, href] of next.entries()) await expect(links.nth(index)).toHaveAttribute('href', href);
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-look');
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });

const RISK = { en: '/risk', pt: '/pt/risco' };
const CONTACT_PAGE = { en: '/contact', pt: '/pt/contacto' };
const TERMS_PAGE = { en: '/terms', pt: '/pt/termos' };
const COOKIES_PAGE = { en: '/cookies', pt: '/pt/cookies' };
const PRIVACY_PAGE = { en: '/privacy', pt: '/pt/privacidade' };
const EN = { language: 'en', legal: 'Legal pages', privacy: '/privacy' } as const;
const PT = { language: 'pt', legal: 'Páginas legais', privacy: '/pt/privacidade' } as const;
/** `inFoot`: the foot names Risk, Contact and Privacy alone, so only those mark there the page being read. */
const LEGAL = [
  { ...EN, both: RISK, title: 'Risk', sibling: CONTACT_PAGE, inFoot: true },
  { ...PT, both: RISK, title: 'Risco', sibling: CONTACT_PAGE, inFoot: true },
  { ...EN, both: CONTACT_PAGE, title: 'Contact', sibling: RISK, inFoot: true },
  { ...PT, both: CONTACT_PAGE, title: 'Contacto', sibling: RISK, inFoot: true },
  { ...EN, both: TERMS_PAGE, title: 'Terms', sibling: RISK, inFoot: false },
  { ...PT, both: TERMS_PAGE, title: 'Termos', sibling: RISK, inFoot: false },
  { ...EN, both: COOKIES_PAGE, title: 'Cookies', sibling: RISK, inFoot: false },
  { ...PT, both: COOKIES_PAGE, title: 'Cookies', sibling: RISK, inFoot: false },
  { ...EN, both: PRIVACY_PAGE, title: 'Privacy', sibling: RISK, inFoot: true },
  { ...PT, both: PRIVACY_PAGE, title: 'Privacidade', sibling: RISK, inFoot: true },
];
for (const { both, language, title, legal, privacy, sibling, inFoot } of LEGAL) {
  const path = both[language];
  test(`${path} answers with the page in the new look, no script, and the way to the other legal pages`, async ({
    page,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page).toHaveTitle(`${title} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const [other, address] of Object.entries(both)) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${address}`,
      );
    }
    const names = page.getByRole('navigation', { name: legal });
    await expect(names.getByRole('link')).toHaveCount(4);
    await expect(names.locator('[aria-current="page"]')).toHaveText(title);
    const foot = page.getByRole('contentinfo');
    await expect(foot.locator('[aria-current="page"]')).toHaveText(inFoot ? [title] : []);
    for (const href of [sibling[language], privacy]) await expect(foot.locator(`a[href="${href}"]`)).toHaveCount(1);
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-look');
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });
}

for (const { language, title, asks, answers } of [
  { language: 'en', title: 'Help', asks: 'Can you recover it for me?', answers: 'Only your backup can.' },
  { language: 'pt', title: 'Ajuda', asks: 'Podem recuperá-lo por mim?', answers: 'Só a tua cópia' },
] as const) {
  const path = HELP[language];
  test(`${path} answers with its questions closed, a page of the public site that no search engine is given`, async ({
    page,
    request,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page).toHaveTitle(`${title} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const [other, address] of Object.entries(HELP))
      await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${address}`,
      );
    const lead = (await page.locator('main h1 + p').innerText()).replace(/\s/g, ' ');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', lead);
    // No sitemap is written while no page is open (lib/site/indexing.ts), and then the answer is the 404 page.
    for (const map of ['/sitemap-en.xml', '/sitemap-pt.xml'])
      expect(await (await request.get(map)).text(), map).not.toContain(`<loc>https://proofofcalm.com${path}</loc>`);
    // No script opens a question: the browser does.
    await expect(page.locator('main details')).toHaveCount(9);
    await expect(page.locator('main details[open]')).toHaveCount(0);
    await expect(page.getByText(answers)).toBeHidden();
    await page.locator('summary').filter({ hasText: asks }).click();
    await expect(page.getByText(answers)).toBeVisible();
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-look');
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });
}

for (const { language, name, title, sale, open, closed } of [
  {
    language: 'en',
    name: 'Pricing',
    title: 'The record is free.',
    sale: 'Not on sale yet. Nothing here can be bought today.',
    open: 'We take no money from exchanges',
    closed: 'One payment, and it does not renew.',
  },
  {
    language: 'pt',
    name: 'Preço',
    title: 'O registo é grátis.',
    sale: 'Ainda não está à venda. Hoje não se pode comprar nada aqui.',
    open: 'Não recebemos dinheiro de corretoras',
    closed: 'É um só pagamento, e não se renova.',
  },
] as const) {
  const path = PRICING[language];
  test(`${path} answers with two offers and nothing to buy, a page that no search engine is given`, async ({
    page,
    request,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(response?.headers()['set-cookie']).toBeUndefined();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page).toHaveTitle(`${name} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const [other, address] of Object.entries(PRICING))
      await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${address}`,
      );
    for (const map of ['/sitemap-en.xml', '/sitemap-pt.xml'])
      expect(await (await request.get(map)).text(), map).not.toContain(`<loc>https://proofofcalm.com${path}</loc>`);
    // The offers stand one under the other on a phone, and side by side from 900 px at one height, with text of the usual size.
    await textAt(page, '100%');
    const offers = page.locator('main div:has(> h2)');
    await expect(offers).toHaveCount(2);
    await expect(offers.nth(1)).toContainText(sale);
    for (const { width, beside } of [
      { width: 390, beside: false },
      { width: 899, beside: false },
      { width: 900, beside: true },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const [free, plus] = [await offers.nth(0).boundingBox(), await offers.nth(1).boundingBox()];
      expect(free?.y === plus?.y, `at ${width} px`).toBe(beside);
      if (beside) expect(plus?.height).toBeCloseTo(free?.height ?? 0, 0);
    }
    await expect(page.locator('main').locator('button, form, input, a')).toHaveCount(0);
    // The browser opens a question, with no script.
    await expect(page.locator('main details')).toHaveCount(4);
    await expect(page.getByText(open)).toBeVisible();
    await expect(page.getByText(closed)).toBeHidden();
    await page.locator('main summary').nth(2).click();
    await expect(page.getByText(closed)).toBeVisible();
    await expect(page.locator('script')).toHaveCount(0);
    expect(await page.evaluate(cspViolations)).toEqual([]);
    // With the text at 200 % the price breaks into lines of its own and stays in its frame.
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const wider = await offers.evaluateAll((frames) => frames.map((frame) => frame.scrollWidth - frame.clientWidth));
    expect(wider).toEqual([0, 0]);
    expect(await page.locator('main').evaluateAll(strandedSigns), 'no sign alone on a line').toEqual([]);
    // Where the word breaks differs from machine to machine; that it breaks without its hyphen does not.
    expect(await page.locator('main summary').evaluateAll(brokenWords), 'no word of a question is broken').toEqual([]);
  });

  test(`${path}: the free offer's list has two columns from 900 px only where its text has room for them`, async ({
    page,
  }) => {
    await page.goto(path);
    const items = page.locator('main div:has(> h2)').first().getByRole('listitem');
    // The size of the text is set in each case, so the project with larger text measures the same as the others.
    for (const { width, text, columns } of [
      { width: 899, text: '100%', columns: 1 },
      { width: 900, text: '100%', columns: 2 },
      // Larger text first puts the offers one under the other, where the list has the whole page, then side by side.
      { width: 908, text: '125%', columns: 2 },
      { width: 1000, text: '125%', columns: 1 },
      { width: 1280, text: '100%', columns: 2 },
      { width: 1280, text: '125%', columns: 2 },
      { width: 1920, text: '100%', columns: 2 },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const starts = await items.evaluateAll((all, size) => {
        document.documentElement.style.fontSize = size;
        return all.map((item) => Math.round(item.getBoundingClientRect().left));
      }, text);
      expect(new Set(starts).size, `at ${width} px with the text at ${text}`).toBe(columns);
    }
  });
}

// What a screen reader is told of the header, which the markup alone does not say: a link may be hidden at a width.
for (const { path, title } of SHEETS)
  test(`${path}: the sample of a year stands beside its text from 900 px and under it before, and its table scrolls in a box of its own`, async ({
    page,
  }) => {
    await page.goto(path);
    await textAt(page, '100%');
    const text = page.locator('main div:has(> h3)');
    const sheet = page.locator('main div:has(> h3) + div');
    const box = page.getByRole('region', { name: title });
    await expect(page.getByRole('table', { name: title })).toBeVisible();
    const wider = () => box.evaluate((element) => element.scrollWidth - element.clientWidth);
    for (const { width, beside } of [
      { width: 320, beside: false },
      { width: 899, beside: false },
      { width: 900, beside: true },
      { width: 1280, beside: true },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const [words, paper] = [await text.boundingBox(), await sheet.boundingBox()];
      if (!words || !paper) throw new Error('the text or its sheet is missing');
      if (beside) {
        expect(paper.y, `at ${width} px`).toBeCloseTo(words.y, 0);
        expect(paper.x - words.x - words.width).toBeCloseTo(56, 0);
        expect(paper.width / words.width).toBeCloseTo(7 / 5, 1);
      } else expect(paper.y - words.y - words.height, `at ${width} px`).toBeCloseTo(16, 0);
      expect(await wider(), `the whole table is seen at ${width} px`).toBe(0);
    }
    // Letters are some pixels wider on one machine than on another, so the narrowest phone has room to spare.
    await page.setViewportSize({ width: 320, height: 800 });
    const spare = await box.evaluate((element) => {
      const table = element.querySelector('table');
      if (!table) throw new Error('the table is missing');
      // It fills its box, and a table too wide for it has no room at all.
      const filled = table.getBoundingClientRect().width;
      table.style.width = 'max-content';
      const needs = table.getBoundingClientRect().width;
      table.style.width = '';
      return filled - needs;
    });
    expect(spare, 'the room beside the table at 320 px').toBeGreaterThanOrEqual(6);
    await page.setViewportSize({ width: 320, height: 640 });
    await textAt(page, '200%');
    expect(await wider(), 'the table is wider than its box').toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await box.focus();
    await expect(box).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => box.evaluate((element) => element.scrollLeft), 'an arrow key moves it').toBeGreaterThan(0);
  });

for (const { path, name, home, phone, wide } of [
  {
    path: '/pt/acoes-e-etfs/sim',
    name: 'Este site',
    home: frontPage('pt-PT'),
    phone: ['Preço'],
    wide: ['Preço', 'Ajuda'],
  },
  {
    path: '/pt/acoes-e-etfs/nao',
    name: 'Este site',
    home: frontPage('pt-PT'),
    phone: ['Preço'],
    wide: ['Preço', 'Ajuda'],
  },
  {
    path: HELP.pt,
    name: 'Este site',
    home: frontPage('pt-PT'),
    phone: ['Preço', 'English'],
    wide: ['Preço', 'Ajuda', 'English'],
  },
  {
    path: HELP.en,
    name: 'This site',
    home: frontPage('en'),
    phone: ['Pricing', 'Português'],
    wide: ['Pricing', 'Help', 'Português'],
  },
])
  test(`${path}: the header has its row of links exactly where one of them is seen`, async ({ page }) => {
    await page.goto(path);
    const header = page.getByRole('banner');
    for (const { width, links } of [
      { width: 390, links: phone },
      { width: 899, links: phone },
      { width: 900, links: wide },
      { width: 1280, links: wide },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const row = header.getByRole('navigation', { name });
      await expect(row, `at ${width} px`).toHaveCount(links.length > 0 ? 1 : 0);
      if (links.length > 0) await expect(row.getByRole('link'), `at ${width} px`).toHaveText(links);
      // Nothing beside the name and that row, and no landmark without a link.
      const said = await header.ariaSnapshot();
      expect(said.match(/^ *- navigation.*$/gm) ?? [], `at ${width} px`).toEqual(
        links.length > 0 ? [expect.stringMatching(new RegExp(`- navigation "${name}":$`))] : [],
      );
      await expect(header.getByRole('link').first()).toHaveAttribute('href', home);
    }
  });

for (const path of PAGES)
  test(`${path}: no line begins with a comma or a closing bracket, or ends with an opening one, at any width`, async ({
    page,
  }) => {
    // Seventy-one widths, each reading every line: the guide and the landing page have the most.
    test.slow([...GUIDE, ...LANDING].includes(path));
    await page.goto(path);
    await openFolds(page);
    await page.evaluate(() => document.fonts.ready);
    const found: string[] = [];
    // An engine may break the line at the edge of a box, so words kept together by one can leave the sign beside alone.
    for (let width = 320; width <= 1300; width += 14) {
      await page.setViewportSize({ width, height: 800 });
      const lines = await page.locator('main').evaluateAll(strandedSigns);
      found.push(...lines.map((line) => `${width} px: ${line}`));
    }
    expect(found).toEqual([]);
  });

for (const path of PAGES)
  test(`${path}: every link outside a sentence is a target of 44 × 44 px, and no two of them overlap`, async ({
    page,
  }) => {
    await page.goto(path);
    await openFolds(page);
    await page.evaluate(() => document.fonts.ready);
    const boxes = await page.locator('a:not(p a)').evaluateAll((links) =>
      links
        .filter((link) => link.checkVisibility())
        .map((link) => {
          const { left, right, top, bottom, width, height } = link.getBoundingClientRect();
          return { label: link.textContent, left, right, top, bottom, width, height };
        }),
    );
    expect(boxes.length).toBeGreaterThan(5);
    for (const { label, width, height } of boxes) {
      expect(width, `the width of ${label}`).toBeGreaterThanOrEqual(TARGET);
      expect(height, `the height of ${label}`).toBeGreaterThanOrEqual(TARGET);
    }
    // Two boxes may share an edge, whose place is a fraction of a pixel.
    const EDGE = 0.05;
    const overlaps = boxes.flatMap((a, index) =>
      boxes
        .slice(index + 1)
        .filter(
          (b) =>
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > EDGE &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > EDGE,
        )
        .map((b) => `${a.label} and ${b.label}`),
    );
    expect(overlaps).toEqual([]);
  });

/** What the owner fills in later: an address has no space to break at, as its mark has. */
const ADDRESS = 'contact@proofofcalm.com';
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const MARK = /\[Owner: [^\]]*e-mail\]/g;
/** The pages that name an address, how many times each must show one, and in how many places: Contact has them in one. */
const ADDRESSES = [
  ...CONTACT.map((path) => ({ path, count: 4, places: 1 })),
  ...TERMS.map((path) => ({ path, count: 1, places: 1 })),
  ...PRIVACY.map((path) => ({ path, count: 2, places: 2 })),
  ...Object.values(HELP).map((path) => ({ path, count: 1, places: 1 })),
  ...Object.values(ABOUT).map((path) => ({ path, count: 1, places: 1 })),
];
/** A page with its addresses: the marks filled in, or the owner's own once they stand there. */
function withAddresses(html: string, count: number): string {
  const body = html.replace(MARK, ADDRESS);
  const shown = body.replace(/<[^>]*>/g, ' ').match(EMAIL) ?? [];
  expect(shown.length, 'the addresses of the page').toBeGreaterThanOrEqual(count);
  return body;
}
async function fillAddresses(page: Page, path: string, count: number) {
  await page.route(`**${path}`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: withAddresses(await response.text(), count) });
  });
}

test('Contact, Terms, Privacy, Help and About are read with their addresses whether they are marks or the real ones, and never with one missing', async ({
  request,
}) => {
  for (const { path, count } of ADDRESSES) {
    const html = await (await request.get(path)).text();
    const real = html.replace(MARK, 'hello@proofofcalm.com');
    expect(withAddresses(real, count)).toBe(real);
    expect(withAddresses(html, count)).not.toContain('e-mail]');
    expect(() => withAddresses(real.replace(new RegExp(`${EMAIL.source}(?=[^<>]*<)`), ''), count)).toThrow();
  }
});

for (const { language, title, opens, maker, first, leads } of [
  {
    language: 'en',
    title: 'About Proof of Calm',
    opens: 'made by one person, and the app opens on 1 April 2027.',
    maker: 'Who makes it',
    first: 'What it is not',
    leads: { '/terms': 'Terms', '/risk': 'Risk', '/privacy': 'The privacy notice has the full list.' },
  },
  {
    language: 'pt',
    title: 'Sobre o Proof of Calm',
    opens: 'feito por uma só pessoa, e a aplicação abre a 1 de abril de 2027.',
    maker: 'Quem o faz',
    first: 'O que não é',
    leads: {
      '/pt/termos': 'Termos',
      '/pt/risco': 'Risco',
      '/pt/privacidade': 'O aviso de privacidade tem a lista completa.',
    },
  },
] as const) {
  const path = ABOUT[language];
  test(`${path} answers with its maker first, a page of the public site that no search engine is given`, async ({
    page,
    request,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page).toHaveTitle(`${title} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const [other, address] of Object.entries(ABOUT))
      await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${address}`,
      );
    // Its own words and not the lead's, the day in them with the spaces of any other text.
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain(opens);
    for (const map of ['/sitemap-en.xml', '/sitemap-pt.xml'])
      expect(await (await request.get(map)).text(), map).not.toContain(`<loc>https://proofofcalm.com${path}</loc>`);
    await expect(
      page.getByRole('contentinfo').getByText('Proof of work. Proof of stake. Proof of calm.'),
    ).toBeVisible();
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-look');
    expect(await page.evaluate(cspViolations)).toEqual([]);
  });

  test(`${path}: the maker stands over the rest on a phone and beside it from 900 px, and each way on is a target`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const heading = async (name: string) => {
      const box = await page.getByRole('heading', { level: 2, name }).boundingBox();
      return box ?? { x: 0, y: 0 };
    };
    const main = page.locator('main');
    for (const { width, beside } of [
      { width: 390, beside: false },
      { width: 899, beside: false },
      { width: 900, beside: true },
      { width: 1280, beside: true },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const [who, what] = [await heading(maker), await heading(first)];
      if (beside) {
        expect(Math.abs(who.y - what.y), `at ${width} px`).toBeLessThan(1);
        expect(who.x, `at ${width} px`).toBeLessThan(what.x);
      } else {
        expect(who.x, `at ${width} px`).toBe(what.x);
        expect(who.y, `at ${width} px`).toBeLessThan(what.y);
      }
      // The way to Privacy stands in a paragraph, which the test of targets passes by.
      for (const [href, name] of Object.entries(leads)) {
        const link = main.locator(`a[href="${href}"]`);
        await expect(link).toHaveText(name);
        const box = await link.boundingBox();
        expect(box?.width, `the width of ${name} at ${width} px`).toBeGreaterThanOrEqual(TARGET);
        expect(box?.height, `the height of ${name} at ${width} px`).toBeGreaterThanOrEqual(TARGET);
      }
    }
  });
}

/** What each line of an element says. */
const linesOf = (element: Element) => {
  const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const lines = new Map<number, string[]>();
  for (let node = text.nextNode(); node; node = text.nextNode())
    for (const { 0: word, index } of (node.textContent ?? '').matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const top = Math.round(range.getBoundingClientRect().top);
      lines.set(top, [...(lines.get(top) ?? []), word]);
    }
  return [...lines.values()].map((words) => words.join(' '));
};
const MOTTO = ['Proof of work.', 'Proof of stake.', 'Proof of calm.'];
for (const { path, title, foot } of [
  { path: ABOUT.en, title: ['About', 'Proof of Calm'], foot: 'Not an exchange' },
  { path: ABOUT.pt, title: ['Sobre o', 'Proof of Calm'], foot: 'Não é uma corretora' },
])
  test(`${path}: the title breaks before the name and the motto after a sentence, and inside one only where no line holds it`, async ({
    page,
  }) => {
    const textAt = (size: string) =>
      page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize;
      }, size);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    // The lines a phone draws at the usual size of text, which one project does not have.
    await textAt('100%');
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole('heading', { level: 1, name: title.join(' '), exact: true });
    const motto = page.getByRole('contentinfo').locator('p[lang="en"]');
    await expect(motto).toHaveText(MOTTO.join(' '));
    expect(await heading.evaluate(linesOf), 'the title on a phone').toEqual(title);
    expect(await motto.evaluate(linesOf), 'the motto on a phone').toEqual([`${MOTTO[0]} ${MOTTO[1]}`, MOTTO[2]]);
    // Nothing but their own lines stands between the motto and the sentence under it.
    const [above, under] = [await motto.boundingBox(), await page.getByText(foot).last().boundingBox()];
    expect((under?.y ?? 0) - (above?.y ?? 0) - (above?.height ?? 0)).toBeCloseTo(0, 0);
    /** The words of an element that stand on more than one line although one line of it would hold them. */
    const split = (element: Element, all: readonly string[]) => {
      const probe = element.cloneNode() as HTMLElement;
      probe.style.cssText = 'position: absolute; visibility: hidden; white-space: nowrap; width: max-content';
      element.after(probe);
      const found = all.filter((words) => {
        probe.textContent = words;
        const { width } = probe.getBoundingClientRect();
        const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const letters: { node: Node; at: number }[] = [];
        for (let node = text.nextNode(); node; node = text.nextNode())
          for (let at = 0; at < (node.textContent ?? '').length; at += 1) letters.push({ node, at });
        const said = letters.map(({ node, at }) => node.textContent?.[at]).join('');
        const [first, last] = [letters[said.indexOf(words)], letters[said.indexOf(words) + words.length - 1]];
        if (!first || !last) return true;
        const range = document.createRange();
        range.setStart(first.node, first.at);
        range.setEnd(last.node, last.at + 1);
        const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));
        // Half a pixel of room: a line that holds the words to a fraction may break them.
        return lines.size > 1 && width <= element.clientWidth - 0.5;
      });
      probe.remove();
      return found;
    };
    for (const size of ['100%', '200%']) {
      await textAt(size);
      for (const width of [320, 360, 390, 600, 899, 900, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        const at = `${width} px with the text at ${size}`;
        expect(await heading.evaluate(split, ['Proof of Calm']), `the title at ${at}`).toEqual([]);
        for (const wider of [0.5, 0]) {
          await motto.evaluateAll(widen, wider);
          expect(await motto.evaluate(split, MOTTO), `the motto at ${at}, letters ${wider} px wider`).toEqual([]);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `no horizontal page scroll at ${at}`).toBeLessThanOrEqual(0);
      }
    }
    await textAt('100%');
    await page.setViewportSize({ width: 1280, height: 844 });
    expect(await heading.evaluate(linesOf), 'the title on a computer').toEqual([title.join(' ')]);
  });

for (const path of [PRICING.en, PRICING.pt, ABOUT.en, ABOUT.pt])
  test(`${path}: with larger text the links of the foot go under the motto before a sentence of it breaks`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const motto = page.getByRole('contentinfo').locator('p[lang="en"]');
    const foot = motto.locator('+ p');
    const links = page.getByRole('contentinfo').getByRole('navigation').first();
    for (const { width, size, beside } of [
      { width: 900, size: '100%', beside: true },
      { width: 908, size: '125%', beside: false },
      { width: 1280, size: '100%', beside: true },
      { width: 1600, size: '125%', beside: true },
    ]) {
      const at = `${width} px with the text at ${size}`;
      await textAt(page, size);
      await page.setViewportSize({ width, height: 800 });
      const lines = await motto.evaluate(linesOf);
      expect(
        lines.filter((line) => !line.startsWith('Proof') || !line.endsWith('.')),
        `the motto at ${at}`,
      ).toEqual([]);
      const [words, row] = [await foot.boundingBox(), await links.boundingBox()];
      expect((row?.y ?? 0) < (words?.y ?? 0) + (words?.height ?? 0), `the links beside it at ${at}`).toBe(beside);
    }
  });

for (const { path, count, places } of ADDRESSES)
  for (const width of [360, 375])
    test(`${path}: at ${width} px the address in the list, or in its sentence, stands on one line`, async ({
      page,
    }) => {
      await fillAddresses(page, path, count);
      await page.setViewportSize({ width, height: 740 });
      await page.goto(path);
      const holder = CONTACT.includes(path) ? 'dd' : 'main p';
      const row = page.locator(holder).filter({ hasText: '@' });
      await expect(row).toHaveCount(places);
      // A word of the sentence may end a line at its own hyphen («faz-se»). An address may not, hyphen or none.
      const broken = (await row.evaluateAll(brokenWords)).filter((word) => !/^\p{L}+-\p{L}+$/u.test(word));
      expect(broken, 'no address is broken').toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, 'no horizontal page scroll').toBeLessThanOrEqual(0);
    });

for (const path of CONTACT)
  test(`${path}: at 320 px with the text at 200 % no name and no value runs past the list`, async ({ page }) => {
    await page.goto(path);
    await page.setViewportSize({ width: 320, height: 640 });
    await textAt(page, '200%');
    const past = await page.locator('main dl').evaluate((list) => {
      const edge = list.getBoundingClientRect().right + 0.05;
      return [...list.querySelectorAll('dt, dd')]
        .filter((part) => part.getBoundingClientRect().right > edge || part.scrollWidth > part.clientWidth)
        .map((part) => part.textContent);
    });
    expect(past).toEqual([]);
  });

for (const { path, caption, columns } of [
  { path: '/privacy', caption: 'What leaves your device', columns: ['What', 'Who receives it', 'Kept for'] },
  {
    path: '/pt/privacidade',
    caption: 'O que sai do dispositivo',
    columns: ['O quê', 'Quem o recebe', 'Durante quanto tempo'],
  },
])
  test(`${path}: on a narrow screen the table stays a table to a screen reader, stays inside the page and breaks no word`, async ({
    page,
    browserName,
  }) => {
    await page.goto(path);
    const table = page.getByRole('table', { name: caption });
    for (const { width, size } of [
      { width: 360, size: '100%' },
      { width: 320, size: '200%' },
    ]) {
      await page.setViewportSize({ width, height: 640 });
      await page.evaluate((text) => {
        document.documentElement.style.fontSize = text;
      }, size);
      await expect(table.locator('tbody tr').first()).toHaveCSS('display', 'block');
      await expect(table.getByRole('columnheader')).toHaveText(columns);
      await expect(table.getByRole('row')).toHaveCount(6);
      await expect(table.getByRole('rowheader')).toHaveCount(5);
      await expect(table.getByRole('cell')).toHaveCount(10);
      // The column's name before each cell is for the eye alone: it is seen, and no cell is called by it.
      for (const column of columns.slice(1)) {
        await expect(table.locator('td span', { hasText: `${column}:` })).toHaveCount(5);
        await expect(table.locator('td span', { hasText: `${column}:` }).first()).toBeVisible();
        await expect(table.getByRole('cell', { name: `${column}:` })).toHaveCount(0);
      }
      const { edge, wider } = await table.evaluate((element) => ({
        edge: element.getBoundingClientRect().right - window.innerWidth,
        wider: element.scrollWidth - element.clientWidth,
      }));
      expect(edge, `at ${width} px the table ends inside the page`).toBeLessThanOrEqual(0);
      expect(wider, `at ${width} px nothing in the table is wider than it`).toBeLessThanOrEqual(0);
      expect(await table.locator('tbody').evaluateAll(brokenWords), `at ${width} px`).toEqual([]);
    }
    if (browserName !== 'chromium') return;
    // The roles above are Playwright's reading of the markup; these are the ones the browser hands to a screen reader.
    const session = await page.context().newCDPSession(page);
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    const count = (role: string) => nodes.filter((node) => !node.ignored && node.role?.value === role).length;
    expect(['table', 'row', 'columnheader', 'rowheader', 'cell'].map(count)).toEqual([1, 6, 3, 5, 10]);
  });

/**
 * A long date in the owner's mark, whose own example ends it ("as 1 Dec 2026]"): only the example's words change, so the
 * date keeps the spaces and the elements the page gives it. A real date, once it stands there, stays as it is.
 */
const fillDate = (line: Element) => {
  const text = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  for (let node = text.nextNode(); node; node = text.nextNode())
    node.textContent = (node.textContent ?? '')
      .replace(/\[Owner: .*, (?:as|como) /, '')
      .replace(/^(.*)\b1(\s.*)\]$/, '$128$2')
      .replace('Dec', 'Sept')
      .replace('dezembro', 'fevereiro')
      .replace('2026', '2027');
};
for (const path of LEGAL_PAGES)
  test(`${path}: at 320 and 360 px with the text at 200 % the date of the version is not broken inside a word`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const line = page.locator('p').filter({ hasText: /^(?:Version of|Versão de) / });
    await line.evaluate(fillDate);
    await expect(line).toHaveText(/^(?:Version of|Versão de) \d{1,2}\s\D+\s\d{4}$/);
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 640 });
      expect(await line.evaluateAll(brokenWords), `at ${width} px`).toEqual([]);
    }
  });

/**
 * The words with a soft hyphen that stand on more than one line, each with the sign that touches it and a bar at every
 * place it is cut; `fits` says that the whole word is no wider than a line there.
 */
const cutWords = (elements: Element[]) =>
  elements.flatMap((element) => {
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const found: { cut: string; fits: boolean }[] = [];
    for (let node = text.nextNode(); node; node = text.nextNode())
      for (const { 0: word, index } of (node.textContent ?? '').matchAll(/[^\s\u00a0]+\u00ad[^\s\u00a0]+/gu)) {
        let last: number | undefined;
        let cut = '';
        for (const [at, sign] of [...word].entries()) {
          if (sign === '\u00ad') continue;
          const range = document.createRange();
          range.setStart(node, index + at);
          range.setEnd(node, index + at + 1);
          // By its last box: Chromium gives the letter after a hyphen the hyphen's box too.
          const top = [...range.getClientRects()].at(-1)?.top;
          if (top === undefined) continue;
          cut += last !== undefined && top - last > 5 ? `|${sign}` : sign;
          last = top;
        }
        if (!cut.includes('|')) continue;
        let block = node.parentElement as HTMLElement;
        while (getComputedStyle(block).display.startsWith('inline')) block = block.parentElement as HTMLElement;
        const whole = document.createElement('span');
        whole.style.cssText = 'position: absolute; white-space: nowrap; hyphens: none';
        whole.textContent = word;
        const line = document.createElement('div');
        block.append(whole, line);
        const width = whole.getBoundingClientRect().width;
        const room = line.getBoundingClientRect().width;
        whole.remove();
        line.remove();
        found.push({ cut, fits: width < room - 1 });
      }
    return found;
  });
/** The words of these with a soft hyphen in them, with a bar for it. */
const softHyphens = (elements: Element[]) =>
  elements.flatMap((element) =>
    Array.from((element.textContent ?? '').matchAll(/[^\s\u00a0]+\u00ad[^\s\u00a0]+/gu), ([word]) =>
      word.replace('\u00ad', '|'),
    ),
  );
for (const { path, words } of [
  { path: PRICING.en, words: ['subscrip|tion?'] },
  { path: PRICING.pt, words: ['dispositi|vos?'] },
  { path: '/pt/termos', words: ['disponi|bilidade', 'Responsa|bilidade'] },
])
  test(`${path}: a word breaks at its soft hyphen, and only where it is wider than its line`, async ({ page }) => {
    await page.goto(path);
    await openFolds(page);
    await page.evaluate(() => document.fonts.ready);
    const main = page.locator('main');
    const headings = main.locator('h2, details:not(:has(nav)) summary');
    expect(await headings.evaluateAll(softHyphens)).toEqual(expect.arrayContaining(words));
    // From 900 px the text stands beside a column, so a wide window leaves a heading a short line too.
    for (const size of ['100%', '150%', '175%', '200%'])
      for (const width of [320, 342, 360, 366, 390, 900, 1024, 1133, 1280]) {
        await textAt(page, size);
        await page.setViewportSize({ width, height: 740 });
        const wrong = (await main.evaluateAll(cutWords)).filter(({ cut, fits }) => fits || !words.includes(cut));
        expect(wrong, `${width} px with the text at ${size}`).toEqual([]);
      }
    await page.setViewportSize({ width: 320, height: 740 });
    const cut = (await headings.evaluateAll(cutWords)).map((word) => word.cut);
    expect(cut, 'at 320 px with the text at 200 %').toEqual(await headings.evaluateAll(softHyphens));
  });

/** Every letter of these a little wider, or as it was. Chromium on Linux sets each letter on a whole pixel, so a word may be half a pixel a letter wider there. */
const widen = (elements: Element[], by: number) => {
  for (const element of elements as HTMLElement[]) {
    element.style.letterSpacing = '';
    if (by > 0)
      element.style.letterSpacing = `calc(${getComputedStyle(element).letterSpacing.replace('normal', '0px')} + ${by}px)`;
  }
};

for (const path of PAGES) {
  test(`${path}: with larger text no heading and no line of the contents list breaks a word on a computer`, async ({
    page,
  }) => {
    await page.goto(path);
    await openFolds(page);
    await page.evaluate(() => document.fonts.ready);
    const headings = page.locator('main :is(h1, h2, h3)');
    expect(await headings.count()).toBeGreaterThan(0);
    const words = headings.or(page.locator('main nav a > span'));
    // Letters half a pixel wider stand for the machines that draw them wider; narrower ones have more room.
    for (const width of [900, 940, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const size of ['150%', '200%']) {
        await textAt(page, size);
        await words.evaluateAll(widen, 0.5);
        const at = `${width} px with the text at ${size}, letters 0.5 px wider`;
        expect.soft(await words.evaluateAll(brokenWords), `no word broken at ${at}`).toEqual([]);
      }
    }
  });

  test(`${path}: with the text at 200 % nothing scrolls sideways at any width`, async ({ page }) => {
    await page.goto(path);
    await openFolds(page);
    await page.evaluate(() => document.fonts.ready);
    await textAt(page, '200%');
    // Small steps where a layout has just changed and is tightest, wide ones between.
    const tight = [600, 900, 980, 1200].flatMap((start) => [-1, 0, 10, 30].map((step) => start + step));
    const sideways: string[] = [];
    for (const width of [320, 360, 430, 768, 1100, 1280, 1440, 1920, ...tight]) {
      await page.setViewportSize({ width, height: 800 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 0) sideways.push(`${width} px: ${over}`);
    }
    expect(sideways).toEqual([]);
  });
}

for (const path of [PRICING.en, PRICING.pt])
  test(`${path}: with larger text the two offers stand side by side only where both have room, and are equally wide`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const offers = page.locator('main div:has(> h2):has(ul)');
    await expect(offers).toHaveCount(2);
    const seen = new Set<boolean>();
    for (const size of ['125%', '150%', '200%'])
      for (const width of [900, 980, 1200, 1280, 1570, 1920]) {
        await textAt(page, size);
        await page.setViewportSize({ width, height: 800 });
        const at = `${width} px with the text at ${size}`;
        // What holds the two offers is as wide as the page's column, in the page's own size of text.
        const [room, column] = await offers.first().evaluate((card) => {
          const { width, right } = (card.parentElement ?? card).getBoundingClientRect();
          return [width / Number(getComputedStyle(document.documentElement).fontSize.replace('px', '')), right];
        });
        const [free, paid] = await offers.evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect()));
        if (!free || !paid) throw new Error('an offer is not drawn');
        const beside = free.top === paid.top;
        seen.add(beside);
        expect.soft(beside, `side by side at ${at}`).toBe(room >= 42);
        expect.soft(Math.abs(free.width - paid.width), `equally wide at ${at}`).toBeLessThanOrEqual(0.5);
        expect.soft(paid.right, `inside the column at ${at}`).toBeLessThanOrEqual(column + 0.5);
        const words = offers.locator(':is(h2, p, small, li span, a)');
        await words.evaluateAll(widen, 0.5);
        expect.soft(await offers.evaluateAll(brokenWords), `no word broken at ${at}, letters 0.5 px wider`).toEqual([]);
        await words.evaluateAll(widen, 0);
      }
    expect(seen.size, 'both ways are seen').toBe(2);
  });

for (const { path, title } of SHEETS) {
  test(`${path}: the title of the sample of a year is one line from 360 px on, and the sheet holds all its words in large text`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const sheet = page.locator('main div:has(> h3) + div');
    const heading = sheet.getByText(title, { exact: true });
    const words = sheet.locator('p, td, th');
    await textAt(page, '100%');
    for (const width of [360, 390, 430, 899, 900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await words.evaluateAll(widen, 0.5);
      const lines = await heading.evaluate(
        (element) =>
          element.getBoundingClientRect().height / Number(getComputedStyle(element).lineHeight.replace('px', '')),
      );
      expect.soft(lines, `lines at ${width} px, letters 0.5 px wider`).toBeCloseTo(1, 1);
    }
    for (const { width, size } of [
      { width: 320, size: '100%' },
      { width: 320, size: '200%' },
      { width: 360, size: '200%' },
    ]) {
      await page.setViewportSize({ width, height: 640 });
      await textAt(page, size);
      await words.evaluateAll(widen, 0.5);
      // The table scrolls in a box of its own, so the box is measured and not its cells.
      const past = await sheet.evaluate((element) => {
        const { left, right } = element.getBoundingClientRect();
        return [...element.querySelectorAll('p, p *, [role="region"]')]
          .filter((part) => {
            const box = part.getBoundingClientRect();
            return (
              box.left < left || box.right > right || (part.tagName === 'P' && part.scrollWidth > part.clientWidth)
            );
          })
          .map((part) => part.textContent);
      });
      const at = `${width} px with the text at ${size}, letters 0.5 px wider`;
      expect.soft(past, `nothing wider than the sheet at ${at}`).toEqual([]);
      expect.soft(await sheet.locator('p').evaluateAll(brokenWords), `no word broken at ${at}`).toEqual([]);
    }
  });

  test(`${path}: the sample of a year is a shade lighter than the page by night, and as white as it by day`, async ({
    page,
  }) => {
    const sheet = page.locator('main div:has(> h3) + div');
    const ground = (element: Element) => getComputedStyle(element).backgroundColor;
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      const same = (await sheet.evaluate(ground)) === (await page.locator('body').evaluate(ground));
      expect(same, colorScheme).toBe(colorScheme === 'light');
    }
  });
}

for (const path of [KEEP.en, KEEP.pt])
  test(`${path}: with larger text where each exchange keeps its file has room beside its name or stands under it`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const where = page.locator('main dd');
    for (const size of ['125%', '150%', '200%'])
      for (const width of [900, 980, 1024, 1280]) {
        await textAt(page, size);
        await page.setViewportSize({ width, height: 800 });
        // A word with a hyphen of its own, as «Livro-razão», may break there.
        const broken = (await where.evaluateAll(brokenWords)).filter((word) => !word.includes('-'));
        expect.soft(broken, `${width} px with the text at ${size}`).toEqual([]);
      }
  });

for (const path of [KEEP.en, KEEP.pt])
  test(`${path}: with larger text the button that prints stands beside its sentence only where both have room, and in its column`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const button = page.locator('main button');
    await expect(button).toBeVisible();
    const seen = new Set<boolean>();
    for (const size of ['100%', '150%', '200%'])
      for (const width of [900, 940, 1024, 1280, 1920]) {
        await textAt(page, size);
        await page.setViewportSize({ width, height: 800 });
        const at = `${width} px with the text at ${size}`;
        // What the page ends with fills the right column, and says where it ends.
        const { room, past, beside } = await button.evaluate((element) => {
          const { left, right, top } = element.getBoundingClientRect();
          const [sentence, column] = [element.previousElementSibling, element.closest('main')?.lastElementChild];
          const page = element.closest('main')?.firstElementChild?.getBoundingClientRect().width ?? 0;
          return {
            room: page / Number(getComputedStyle(document.documentElement).fontSize.replace('px', '')),
            past: right - (column?.getBoundingClientRect().right ?? 0),
            beside:
              left >= (sentence?.getBoundingClientRect().right ?? 0) &&
              top < (sentence?.getBoundingClientRect().bottom ?? 0),
          };
        });
        seen.add(beside);
        expect.soft(beside, `beside its sentence at ${at}`).toBe(room >= 42);
        expect.soft(past, `inside its column at ${at}`).toBeLessThanOrEqual(0.5);
      }
    expect(seen.size, 'both ways are seen').toBe(2);
  });

// The day the app opens is in the button's own words, and a name of two or three short words reads badly on two lines.
for (const path of ['/en', '/pt', KEEP.en, KEEP.pt])
  test(`${path}: with larger text the calendar's button keeps the day and its month on one line`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const button = page.locator('main a[href$=".ics"]').last();
    await expect(button).toBeVisible();
    for (const size of ['100%', '150%', '200%'])
      for (const width of [320, 360, 390, 900, 1280]) {
        await textAt(page, size);
        await page.setViewportSize({ width, height: 800 });
        const lines = await button.evaluate((element) => {
          const text = element.firstChild;
          const day = /1[\s\u00a0](?:de[\s\u00a0])?\p{L}+/u.exec(text?.textContent ?? '');
          if (!text || !day) throw new Error('the button names no day');
          const range = document.createRange();
          range.setStart(text, day.index);
          range.setEnd(text, day.index + day[0].length);
          return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
        });
        expect.soft(lines, `${width} px with the text at ${size}`).toBe(1);
      }
  });

// A word with a soft hyphen is a box of its own, and an underline does not reach into one.
for (const { path, line } of [
  { path: PRICING.pt, line: 'summary' },
  { path: '/pt/termos', line: 'nav a' },
])
  test(`${path}: under the pointer the whole line is underlined, its word with a soft hyphen too`, async ({ page }) => {
    await page.goto(path);
    await openFolds(page);
    const word = page.locator(`main ${line} span > span`).filter({ hasText: '\u00ad', visible: true }).first();
    await word.hover();
    const underlined = await page.evaluate(() => matchMedia('(hover: hover)').matches);
    for (const part of [word, word.locator('xpath=..')]) {
      await expect(part).toHaveCSS('text-decoration-line', underlined ? 'underline' : 'none');
      await expect(part).toHaveCSS('text-decoration-thickness', '1.5px');
    }
  });

/** `whole`: what stands on the page and takes no hyphen, a heading, a cell of a table or a fact, wherever it stands. */
for (const { path, whole } of [
  { path: '/pt/preco', whole: 'h2' },
  { path: PRICING.en, whole: 'td' },
  { path: PRICING.pt, whole: 'td' },
  { path: '/pt/ajuda', whole: 'h2' },
  { path: '/pt/termos', whole: 'h2' },
  { path: '/privacy', whole: 'td' },
  { path: KEEP.pt, whole: 'li h3' },
  { path: '/contact', whole: 'dd' },
  ...GUIDE.map((path) => ({ path, whole: 'td' })),
  { path: ABOUT.pt, whole: 'h2' },
])
  test(`${path}: where large text leaves a line few letters, a long word takes a hyphen, but not in ${whole}, and a date breaks as other words do`, async ({
    page,
  }) => {
    const main = page.locator('main');
    /** How the running text, what takes no hyphen and the words kept together break, each value once. */
    const breaks = () =>
      main.evaluate((element) => {
        const all = (selector: string, property: string) => [
          ...new Set(
            [...element.querySelectorAll(selector)].map((each) => getComputedStyle(each).getPropertyValue(property)),
          ),
        ];
        const facts = 'table, table *, dl, dl *';
        return {
          text: all(`:is(p, li):not(${facts})`, 'hyphens'),
          // An address the owner filled in is a link that asks for none itself (mail.tsx).
          whole: all(`:is(h1, h2, h3, ${facts}):not([href^="mailto:"])`, 'hyphens'),
          // The domain on Contact is a box of its own at every width.
          together: all('p > span.inline-block:not(.hyphens-none)', 'display'),
        };
      });
    await page.goto(path);
    await openFolds(page);
    await expect(main.locator(whole)).not.toHaveCount(0);
    const together = (await breaks()).together.length > 0;
    for (const { width, size, large } of [
      { width: 320, size: '100%', large: false },
      { width: 390, size: '100%', large: false },
      { width: 320, size: '200%', large: true },
      { width: 1280, size: '200%', large: false },
    ]) {
      await page.setViewportSize({ width, height: 740 });
      await page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize;
      }, size);
      expect(await breaks(), `${width} px with the text at ${size}`).toEqual({
        text: [large ? 'auto' : 'manual'],
        whole: ['manual'],
        together: together ? [large ? 'inline' : 'inline-block'] : [],
      });
    }
  });

const LARGE = [...PAGES.map((path) => ({ path, count: 0 })), ...ADDRESSES];
for (const { path, count } of LARGE)
  test(`${path}${count > 0 ? ' with its addresses filled in' : ''}: at 320 px with the text at 200 % nothing scrolls sideways and every link can be reached`, async ({
    page,
  }) => {
    // Twice over every link of the page: the guide has some fifty, where a legal page has twenty.
    test.slow(GUIDE.includes(path));
    if (count > 0) await fillAddresses(page, path, count);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    await openFolds(page);
    const headings = page.locator('h1, h2, h3');
    expect(await headings.evaluateAll(brokenWords), 'no word of a heading is broken').toEqual([]);
    // Chromium on Linux sets each letter on a whole pixel, so a word may be half a pixel a letter wider there.
    const widen = (elements: Element[], by: string) => {
      for (const element of elements)
        if (element instanceof HTMLElement)
          element.style.letterSpacing = by && `calc(${getComputedStyle(element).letterSpacing} + ${by})`;
    };
    await headings.evaluateAll(widen, '0.5px');
    expect(await headings.evaluateAll(brokenWords), 'nor where the letters are wider').toEqual([]);
    await headings.evaluateAll(widen, '');
    const sizes = await headings.evaluateAll((elements) =>
      elements.map((element) => Number(getComputedStyle(element).fontSize.replace('px', ''))),
    );
    const [title = 0, ...sections] = sizes;
    for (const size of sections) expect(size, 'a section under the title').toBeLessThanOrEqual(title);
    const lead = await page
      .locator('main :is(h1 + p, h1 + div > p:first-child)')
      .evaluate((element) => getComputedStyle(element).fontSize);
    expect(Number(lead.replace('px', '')), 'the sentence under the title').toBeLessThanOrEqual(title);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${colorScheme}: no horizontal page scroll`).toBeLessThanOrEqual(0);
      const links = page.getByRole('link');
      expect(await links.count()).toBeGreaterThan(5);
      for (const link of await links.all()) {
        await link.focus();
        await expect(link).toBeFocused();
        await link.scrollIntoViewIfNeeded();
        const { label, height, left, right, inSentence, hit } = await link.evaluate((element) => {
          // A link inside a sentence may break over two lines: its first line says whether it can be reached.
          const box = element.getClientRects()[0] ?? element.getBoundingClientRect();
          const top = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
          const { left, right, height } = element.getBoundingClientRect();
          const inSentence = element.closest('p') !== null;
          return {
            label: element.textContent,
            height,
            left,
            right,
            inSentence,
            hit: top !== null && element.contains(top),
          };
        });
        expect(hit, `${colorScheme}: nothing lies over ${label}`).toBe(true);
        if (!inSentence) expect(height, `${colorScheme}: the height of ${label}`).toBeGreaterThanOrEqual(TARGET);
        expect(left, `${colorScheme}: the left edge of ${label}`).toBeGreaterThanOrEqual(0);
        expect(right, `${colorScheme}: the right edge of ${label}`).toBeLessThanOrEqual(320);
      }
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(axe.violations.map((violation) => `${colorScheme} ${violation.id}: ${violation.help}`)).toEqual([]);
    }
  });

/** The answers of a page's questions that are seen: a closed fold is as high as its question alone. */
const seenAnswers = (folds: Element[]) =>
  folds
    .filter((fold) => {
      const height = (part: Element) => part.getBoundingClientRect().height;
      const answers = [...fold.children].slice(1);
      return answers.length > 0 && height(fold) >= [...fold.children].reduce((sum, part) => sum + height(part), 0) - 1;
    })
    .map((fold) => fold.querySelector('summary')?.textContent ?? '');
for (const { path, open } of [
  { path: HELP.en, open: [] },
  { path: HELP.pt, open: [] },
  { path: PRICING.en, open: ['Why is it free, then?'] },
  { path: PRICING.pt, open: ['Porque é grátis, então?'] },
])
  test(`${path}: on paper every question has its answer`, async ({ page }) => {
    await page.goto(path);
    const folds = page.locator('main details');
    const questions = await folds.locator('summary').allTextContents();
    expect(questions.length).toBeGreaterThan(3);
    const chevrons = folds.locator('summary svg').filter({ visible: true });
    expect(await folds.evaluateAll(seenAnswers), 'on the screen').toEqual(open);
    await expect(chevrons).toHaveCount(questions.length);
    await page.emulateMedia({ media: 'print' });
    expect(await folds.evaluateAll(seenAnswers), 'on paper').toEqual(questions);
    await expect(chevrons).toHaveCount(0);
  });

// The browser keeps to this only in a plain column: what holds a heading, or a card that is not cut, is no grid and no
// flex box.
for (const path of [HELP.en, HELP.pt, PRICING.en, PRICING.pt])
  test(`${path}: no heading and no question is the last line of a sheet`, async ({ page }) => {
    await page.goto(path);
    // A4, in the pixels of a page.
    await page.setViewportSize({ width: 794, height: 1123 });
    await page.emulateMedia({ media: 'print' });
    const alone = await page.locator('main').evaluate((main) =>
      [...main.querySelectorAll(':is(h1, h2, h3, h4, h5, h6), details')]
        .filter((part) => {
          let holder: Element | null = part;
          // A heading keeps to what follows it, or is in a card that is not cut.
          if (part.matches('details') || getComputedStyle(part).breakAfter !== 'avoid')
            while (holder && getComputedStyle(holder).breakInside !== 'avoid') holder = holder.parentElement;
          if (!holder) return true;
          while (holder !== main) {
            holder = holder.parentElement as Element;
            if (getComputedStyle(holder).display !== 'block') return true;
          }
          return false;
        })
        .map((part) => part.firstChild?.textContent),
    );
    expect(alone).toEqual([]);
  });

// Read from the styles: which of these headings takes two lines depends on the sheet. The landing page's is printed
// (front.spec.ts).
for (const path of PAGES.filter((each) => !LANDING.includes(each) && !WRONG.includes(each)))
  test(`${path}: no sheet of paper ends between two lines of a heading`, async ({ page }) => {
    await page.goto(path);
    await page.emulateMedia({ media: 'print' });
    const cut = await page.locator('main :is(h1, h2, h3):visible').evaluateAll((headings) =>
      headings
        .filter((heading) => {
          let holder: Element | null = heading;
          while (holder && getComputedStyle(holder).breakInside !== 'avoid') holder = holder.parentElement;
          return holder === null;
        })
        .map((heading) => heading.textContent),
    );
    expect(cut).toEqual([]);
  });

for (const path of [PRICING.en, PRICING.pt])
  test(`${path}: paper has the two offers under each other, in whole cards with the space between them`, async ({
    page,
  }) => {
    await page.goto(path);
    await textAt(page, '100%');
    // A4 on its side, where a screen as wide has the two beside each other.
    await page.setViewportSize({ width: 1123, height: 794 });
    await page.emulateMedia({ media: 'print' });
    const cards = page.locator('main div:has(> h2)');
    await expect(cards).toHaveCount(2);
    for (const card of await cards.all()) await expect(card).toHaveCSS('break-inside', 'avoid');
    const [free, plus] = await cards.evaluateAll((all) => all.map((card) => card.getBoundingClientRect().toJSON()));
    expect({ left: plus.left, width: plus.width, space: plus.top - free.bottom }).toEqual({
      left: free.left,
      width: free.width,
      space: expect.closeTo(14, 1),
    });
  });

for (const path of [PRICING.en, PRICING.pt])
  test(`${path}: paper has the sample of a year whole and under its text, with its lines and no shadow`, async ({
    page,
  }) => {
    await page.goto(path);
    await textAt(page, '100%');
    const sheet = page.locator('main div:has(> h3) + div');
    // Tailwind's word for none is a row of shadows with no size and no colour.
    const noShadow = /^(none|(rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?)+)$/;
    await expect(sheet, 'a screen has the shadow').not.toHaveCSS('box-shadow', noShadow);
    // A4 on its side, where a screen as wide has the sheet beside its text.
    await page.setViewportSize({ width: 1123, height: 794 });
    await page.emulateMedia({ media: 'print' });
    await expect(sheet).toHaveCSS('box-shadow', noShadow);
    await expect(sheet).toHaveCSS('break-inside', 'avoid');
    await expect(sheet).toHaveCSS('border-top-width', '1px');
    await expect(sheet.locator('tbody td').first()).toHaveCSS('border-top-width', '1px');
    await expect(sheet.locator('xpath=..')).toHaveCSS('display', 'block');
    const [words, paper] = [await page.locator('main div:has(> h3)').boundingBox(), await sheet.boundingBox()];
    expect((paper?.y ?? 0) - (words?.y ?? 0) - (words?.height ?? 0)).toBeCloseTo(16, 0);
    await expect(sheet, 'paper has one white').toHaveCSS('background-color', 'rgb(255, 255, 255)');
    // The height of A4 on its side, less the 0.4 inch a browser leaves at each end.
    expect(paper?.height, 'one sheet of A4 holds it').toBeLessThan(794 - 76);
  });

for (const path of LEGAL_PAGES)
  test(`${path}: paper has no list of the page's sections`, async ({ page }) => {
    await page.goto(path);
    const index = page.locator('main').getByText(/^(On this page|Nesta página)$/);
    const seen = page.locator('main :is(details, nav.sticky)').filter({ visible: true });
    // The two short pages have none.
    if (![...CONTACT, ...COOKIES].includes(path)) await expect(index.filter({ visible: true })).toHaveCount(1);
    await page.emulateMedia({ media: 'print' });
    await expect(index.filter({ visible: true })).toHaveCount(0);
    await expect(seen).toHaveCount(0);
  });

/** The pages whose sheets say at the top where they come from. */
const SOURCES = [...LANDING, ...GUIDE, ...[HELP, ABOUT, PRICING].flatMap((page) => Object.values(page))];

/** The line of the address, which on the landing page says the day it counts to as well. */
const sourceOn = (page: Page, address: string) => page.locator('body header > div').filter({ hasText: address });

for (const path of SOURCES) {
  const address = `proofofcalm.com${path}`;
  test(`${path}: paper has the page's address at the right of the site's name, which no screen reader meets`, async ({
    page,
  }) => {
    await page.goto(path);
    const source = sourceOn(page, address);
    await expect(source).toHaveCount(1);
    await expect(source, 'on the screen').toBeHidden();
    expect(await page.locator('body').ariaSnapshot()).not.toContain(address);
    await page.emulateMedia({ media: 'print' });
    await expect(source).toBeVisible();
    const row = source.locator('..');
    const placed = async (width: number, size: string, letters = '') => {
      await page.setViewportSize({ width, height: 1123 });
      await textAt(page, size);
      return row.evaluate((header, letterSpacing) => {
        const [name, line] = [header.querySelector('a'), header.querySelector<HTMLElement>(':scope > div')];
        if (!name || !line) throw new Error('the name or the address is not in the header');
        header.style.letterSpacing = letterSpacing;
        line.style.display = 'none';
        const alone = header.getBoundingClientRect().height;
        line.style.display = '';
        // A box without height stands on the line of the letters beside it.
        const foot = (text: Node) => {
          const words = document.createElement('span');
          const mark = document.createElement('span');
          mark.style.display = 'inline-block';
          text.parentNode?.replaceChild(words, text);
          words.append(text, mark);
          const { bottom } = mark.getBoundingClientRect();
          words.replaceWith(text);
          return bottom;
        };
        const lastText = (holder: Element) => {
          const text = [...holder.childNodes].findLast((node) => node.nodeType === Node.TEXT_NODE);
          if (!text) throw new Error('no words');
          return text;
        };
        const range = document.createRange();
        range.selectNodeContents(line);
        const [words, box, first] = [line, header, name].map((each) => each.getBoundingClientRect());
        if (!words || !box || !first) throw new Error('no boxes');
        return {
          higher: Math.round(box.height - alone),
          fromRight: Math.round(box.right - words.right),
          fromLeft: Math.round(words.left - first.left),
          under: words.top >= first.bottom - 1,
          lines: new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size,
          off: Math.round(foot(lastText(line)) - foot(lastText(name))),
        };
      }, letters);
    };
    // The width of A4 between margins of 0.4 inch, of 20 mm with letters a little wider than these, and on its side.
    for (const at of [
      await placed(717, '100%'),
      await placed(642, '100%', '0.02em'),
      await placed(1046, '150%'),
      await placed(1046, '200%'),
    ])
      expect(at).toMatchObject({ higher: 0, fromRight: 0, under: false, lines: 1, off: 0 });
    // Where the two do not fit, as with larger text on A5, the address goes under the name as a whole.
    expect(await placed(400, '150%')).toMatchObject({ fromLeft: 0, under: true, lines: 1 });
  });

  test(`${path}: the address beside the name costs no sheet, in larger text or on A5 on its side either`, async ({
    page,
  }, testInfo) => {
    // biome-ignore lint/suspicious/noSkippedTests: a runtime skip, not a disabled test
    test.skip(testInfo.project.name !== 'desktop', 'only Chromium prints to a file, on a sheet of its own size');
    // Forty-eight files.
    test.slow();
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const sheets = async () => {
      const counts: Record<string, number> = {};
      for (const size of ['100%', '150%']) {
        await textAt(page, size);
        for (const format of ['A4', 'Letter', 'A5'])
          for (const landscape of [false, true])
            for (const margin of ['0.4in', '20mm']) {
              const parts = await printed(page, { format, landscape }, margin);
              counts[`${format}${landscape ? ' on its side' : ''}, ${margin}, ${size}`] = Math.max(
                ...parts.flatMap((part) => part.sheets),
              );
            }
      }
      return counts;
    };
    const whole = await sheets();
    await sourceOn(page, address).evaluate((source) => source.remove());
    const without = await sheets();
    for (const [at, count] of Object.entries(whole)) {
      // On an upright A5 in this size the address stands under the name, as the guide's in English does there in the usual
      // size too, between wide margins: a line there can fill a sheet that was full to its last line, which depends on
      // how wide the letters of a machine are.
      const line = at.startsWith('A5, ') && at.endsWith('150%') ? 1 : 0;
      expect(count, at).toBeLessThanOrEqual((without[at] ?? 0) + line);
    }
  });
}

for (const path of LANDING) {
  test(`${path}: on paper the address is followed by the day the page counts to, the next one once the page reads the clock`, async ({
    page,
  }) => {
    const row = sourceOn(page, `proofofcalm.com${path}`);
    const printedOn = async (day: string) => {
      const long = new Date(day).toLocaleDateString(path === '/pt' ? 'pt-PT' : 'en-GB', {
        dateStyle: 'long',
        timeZone: 'UTC',
      });
      await expect(row).toHaveText(`proofofcalm.com${path} · ${long}`);
    };
    await page.clock.setFixedTime(new Date('2035-06-01T12:00:00Z'));
    await page.goto(path);
    await expect(row, 'on the screen').toBeHidden();
    await page.emulateMedia({ media: 'print' });
    await expect(row).toBeVisible();
    await printedOn('2035-06-01');
    await page.clock.setFixedTime(new Date('2035-06-02T12:00:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await printedOn('2035-06-02');
    // On a sheet too narrow for both, the day goes to the next line as a whole.
    await page.setViewportSize({ width: 300, height: 800 });
    await textAt(page, '150%');
    expect(await row.locator('[data-page-day]').evaluate((day) => day.getClientRects().length)).toBe(1);
  });
}

for (const path of PAGES.filter((each) => !SOURCES.includes(each)))
  test(`${path}: paper does not say the page's address`, async ({ page }) => {
    await page.goto(path);
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByText(`proofofcalm.com${path}`)).toHaveCount(0);
  });

for (const path of Object.values(ABOUT))
  test(`${path}: paper has no link to Terms or Risk`, async ({ page }) => {
    await page.goto(path);
    const links = page.locator('main').getByRole('link', { name: /^(Terms|Risk|Termos|Risco)$/ });
    await expect(links.filter({ visible: true })).toHaveCount(2);
    await page.emulateMedia({ media: 'print' });
    await expect(links.filter({ visible: true })).toHaveCount(0);
  });

for (const path of [...Object.values(ABOUT), ...LANDING])
  test(`${path}: on paper the way to the privacy notice takes the room of its line of text`, async ({ page }) => {
    await page.goto(path);
    const link = page.locator('main').getByRole('link', { name: /^(The privacy notice|O aviso de privacidade) / });
    expect((await link.boundingBox())?.height, 'a target on the screen').toBeGreaterThanOrEqual(44);
    await page.emulateMedia({ media: 'print' });
    const [room, line] = await link.evaluate((each) => [
      each.getBoundingClientRect().height,
      Number.parseInt(getComputedStyle(each).lineHeight, 10),
    ]);
    expect(room).toBeLessThanOrEqual((line ?? 0) + 1);
  });

for (const path of Object.values(PRICING))
  test(`${path}: every line of a card is inside the sheet, and no sheet begins with the room over a part`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.emulateMedia({ media: 'print' });
    // The width of A4 between margins of 0.4 inch, and of A4 on its side. The sheet's edge is where a fraction of a pixel is lost.
    for (const width of [717, 1046]) {
      await page.setViewportSize({ width, height: 900 });
      const ends = await page
        .locator('main div:has(> h2), main div:has(> h3) + div')
        .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().right));
      expect(ends).toHaveLength(3);
      for (const end of ends) expect(end).toBeLessThanOrEqual(width - 1);
    }
    // A browser drops a margin where a new sheet begins, and prints a padding: of the room over a part only what the accent
    // of «É justo perguntar» needs is a padding, or the accent stays on the sheet before.
    const parts = page.locator('main > section');
    await expect(parts).toHaveCount(2);
    await page.evaluate(() => document.fonts.ready);
    for (const size of ['100%', '150%', '200%']) {
      await textAt(page, size);
      for (const part of await parts.all()) {
        const { room, accent } = await part.evaluate((section) => {
          const rem = (length: string) =>
            Number.parseInt(length, 10) / Number.parseInt(getComputedStyle(document.documentElement).fontSize, 10);
          const heading = section.querySelector('h2');
          const pen = document.createElement('canvas').getContext('2d');
          if (!heading || !pen) throw new Error('a part without a heading');
          const { fontWeight, fontSize, fontFamily } = getComputedStyle(heading);
          const { marginTop, paddingTop } = getComputedStyle(section);
          pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
          const foot = document.createElement('span');
          foot.style.display = 'inline-block';
          heading.prepend(foot);
          const line = foot.getBoundingClientRect().bottom;
          foot.remove();
          const top = section.getBoundingClientRect().top;
          return {
            room: [rem(marginTop), rem(paddingTop), rem(getComputedStyle(heading).paddingTop)],
            accent: line - pen.measureText('É').actualBoundingBoxAscent - top,
          };
        });
        expect(room, 'four rem in all').toEqual([3.75, 0, 0.25]);
        expect(accent, `the accent with the text at ${size}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

for (const path of LEGAL_PAGES)
  test(`${path}: with larger text no heading ends a sheet of A5, or of A4 on its side`, async ({ page }, testInfo) => {
    // biome-ignore lint/suspicious/noSkippedTests: a runtime skip, not a disabled test
    test.skip(testInfo.project.name !== 'desktop', 'only Chromium prints to a file, on a sheet of its own size');
    // Twelve files.
    test.slow();
    await page.goto(path);
    const torn: string[] = [];
    for (const size of ['150%', '175%', '200%']) {
      await textAt(page, size);
      for (const paper of [{ format: 'A5' }, { format: 'A4', landscape: true }])
        for (const margin of ['0.4in', '20mm'])
          torn.push(
            ...tornHeadings(await printed(page, paper, margin)).map(
              (heading) => `${heading}, ${paper.format}, ${margin}, ${size}`,
            ),
          );
    }
    expect(torn).toEqual([]);
  });
