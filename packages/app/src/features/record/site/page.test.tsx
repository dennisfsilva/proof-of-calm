// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { countryRules, loadProfiles } from '@proofofcalm/content';
import type { CalendarDate, CoinId } from '@proofofcalm/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { type CountryCardModel, countryCardModel } from '../../../lib/services';
import { type PageCoin, SiteRecordPage, type SiteRecordPageProps } from './index';
import type { HoldingRules } from './rules';

// The record page's markup (#769, feat/record-page-markup and its design check of 2026-12-08), rendered as the web
// host's prerender renders it: no script, a form shown only with script and posting nowhere, and the templates the
// page's script fills. Its legal lines are LEGAL §4's words and its credit lines DATA-LICENSE's.

const TODAY = '2026-12-08' as CalendarDate;
/** More than twelve months past Portugal's `nextReviewDue`: its card is under review. */
const LATE = '2031-01-01' as CalendarDate;
const COINS: readonly PageCoin[] = [
  { id: 'BTC' as CoinId, name: 'Bitcoin', first: '2014-01-07' as CalendarDate, last: '2026-12-03' as CalendarDate },
  { id: 'ETH' as CoinId, name: 'Ethereum', first: '2015-08-07' as CalendarDate, last: '2026-12-03' as CalendarDate },
];
const LINKS = { risk: '/site/risk' };
const ROOT = resolve(import.meta.dirname, '../../../../../..');

let rules: HoldingRules;
let card: CountryCardModel;
let lateCard: CountryCardModel;
beforeAll(async () => {
  const pt = (await loadProfiles()).find((profile) => profile.code === 'PT');
  if (pt === undefined) throw new Error('no Portugal profile');
  const { holdingRule, holdingRuleOverrides } = countryRules(pt);
  rules = { rule: holdingRule, overrides: holdingRuleOverrides };
  [card, lateCard] = [countryCardModel(pt, TODAY), countryCardModel(pt, LATE)];
});

const render = (props: Partial<SiteRecordPageProps> = {}) => {
  const html = renderToStaticMarkup(
    <SiteRecordPage coins={COINS} portugal={{ rules, card }} today={TODAY} links={LINKS} {...props} />,
  );
  return { html, doc: new DOMParser().parseFromString(html, 'text/html') };
};
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
const one = (root: ParentNode, selector: string) => {
  const found = root.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found;
};
/** The text as LEGAL.md writes it: the no-break joins read as plain spaces and hyphens. */
const plain = (text: string | null | undefined) =>
  (text ?? '').replaceAll(' ', ' ').replaceAll('‑', '-').replaceAll('⁠', '');
const templateText = (root: ParentNode, selector: string) =>
  plain((one(root, selector) as HTMLTemplateElement).content.textContent);

/** LEGAL §4's sentence for Portugal, read from the document that owns it. */
const legalPortugal = () => {
  const legal = readFileSync(resolve(ROOT, 'docs/LEGAL.md'), 'utf8').replace(/\s+/g, ' ');
  const match = /For Portugal: "(Computed from your dates under [^"]+)"/.exec(legal);
  if (match?.[1] === undefined) throw new Error('LEGAL §4 has no sentence for Portugal');
  return match[1];
};
/** DATA-LICENSE's three credit lines and its FX suffix, read from its Credit section. */
const licence = () => {
  const text = readFileSync(resolve(ROOT, 'packages/data/DATA-LICENSE.md'), 'utf8');
  const credit = text.slice(text.indexOf('## Credit'));
  const quotes = credit
    .split(/\n(?=- )/)
    .slice(1, 4)
    .map((item) =>
      item
        .split('\n')
        .filter((line) => line.trim().startsWith('>'))
        .map((line) => line.trim().slice(1).trim())
        .join(' '),
    );
  const fx = /adds "([^"]+)"/.exec(credit)?.[1];
  return { both: quotes[0], kraken: quotes[1], mixed: quotes[2], fx };
};

describe('SiteRecordPage', () => {
  it('has no script and no style attribute, posts nowhere and is hidden without script', () => {
    const { html, doc } = render();
    expect(html).not.toContain('<script');
    expect(html).not.toContain('style=');
    const form = one(doc, 'form');
    expect(form.getAttribute('method')).toBe('dialog');
    expect(form.classList.contains('noscript:hidden')).toBe(true);
    expect(form.hasAttribute('action')).toBe(false);
  });

  it('opens with the headline, then the door line with the Risk link', () => {
    const { doc } = render();
    const h1 = one(doc, 'h1');
    const door = h1.nextElementSibling;
    expect(plain(door?.textContent)).toContain(
      'Crypto can lose all its value. Proof of Calm writes down your purchases on this device; it gives no financial or tax advice and places no orders.',
    );
    expect(door?.querySelector('a')?.getAttribute('href')).toBe('/site/risk');
  });

  it('offers the coins in one search field, with no select, no option chosen and the list hidden', () => {
    const { doc } = render();
    expect(all(doc, 'select')).toEqual([]);
    const field = one(doc, '#record-coin');
    expect(field.getAttribute('role')).toBe('combobox');
    expect(field.getAttribute('aria-expanded')).toBe('false');
    const list = one(doc, `#${field.getAttribute('aria-controls')}`);
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.hidden).toBe(true);
    const options = all(list, '[role="option"]');
    expect(options.map((option) => option.dataset.coin)).toEqual(['BTC', 'ETH']);
    expect(options[0]?.dataset.first).toBe('2014-01-07');
    expect(options[0]?.dataset.last).toBe('2026-12-03');
    for (const option of options) expect(option.getAttribute('aria-selected')).toBe('false');
  });

  it('starts the date field empty, from 3 Jan 2009 to the build day, and says so in its hint', () => {
    const { doc } = render();
    const date = one(doc, '#record-date') as HTMLInputElement;
    expect(date.type).toBe('date');
    expect(date.hasAttribute('value')).toBe(false);
    expect(date.min).toBe('2009-01-03');
    expect(date.max).toBe(TODAY);
    const hint = one(doc, `#${date.getAttribute('aria-describedby')}`);
    expect(hint.hidden).toBe(true);
    expect(plain(hint.textContent)).toBe('Choose a date from 3 Jan 2009 to 8 Dec 2026.');
  });

  it('offers Portugal and Another country as chips, none chosen, and no Germany', () => {
    const { html, doc } = render();
    const radios = all(doc, 'input[type="radio"]') as HTMLInputElement[];
    expect(radios.map((radio) => radio.value)).toEqual(['pt', 'other']);
    for (const radio of radios) expect(radio.hasAttribute('checked')).toBe(false);
    expect(html).not.toMatch(/Germany|value="de"/);
    expect(one(doc, 'fieldset legend').textContent).toContain('Portugal only');
    expect(radios[0]?.dataset.rule).toBeDefined();
  });

  it('places Portugal’s block, hidden, between the chips and the list, in LEGAL §4’s order', () => {
    const { doc } = render();
    const block = one(doc, '[data-portugal]');
    const list = one(doc, 'ol');
    expect(block.hidden).toBe(true);
    expect(one(doc, 'fieldset').compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(block.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const [first, ...rest] = card.holdingRuleConditions;
    const parts = [...block.children].map((child) => `${child.tagName.toLowerCase()}:${plain(child.textContent)}`);
    expect(parts[1]).toBe(`p:${plain(first)}`);
    expect(parts[2]).toMatch(/^details:/);
    for (const condition of rest) expect(parts[2]).toContain(plain(condition));
    expect(parts[3]).toBe(`p:${legalPortugal()}`);
    const sources = block.lastElementChild as HTMLAnchorElement;
    expect(sources.href).toBe(card.ruleSources.holdingRule);
    expect(sources.target).toBe('_blank');
    expect(sources.rel).toContain('noopener');
  });

  it('writes the computed-from line as LEGAL §4 does, its days from the profile’s rule', () => {
    expect(rules.rule).toMatchObject({ kind: 'days', days: 365 });
    const longer = { ...rules, rule: { ...rules.rule, days: 400 } } as HoldingRules;
    const { doc } = render({ portugal: { rules: longer, card } });
    expect(plain(one(doc, '[data-portugal]').textContent)).toContain("under Portugal's 400-day rule");
  });

  it('under review shows only the undated-review line: no date, no meaning, no conditions, no computed-from line', () => {
    const { doc } = render({ portugal: { rules, card: lateCard } });
    const block = one(doc, '[data-portugal]');
    expect([...block.children].map((child) => plain(child.textContent))).toEqual(['Not reviewed since 5 Nov 2026']);
    expect(plain(doc.body.textContent)).not.toContain('Computed from');
    expect(all(doc, 'input[data-rule]')).toEqual([]);
  });

  it('holds the line template with both forms of the units and a holding line, and the status in plural templates', () => {
    const { doc } = render();
    const row = (one(doc, 'template[data-line]') as HTMLTemplateElement).content;
    expect(row.firstElementChild?.tagName).toBe('LI');
    for (const selector of ['[data-coin]', 'time[data-bought]', '[data-paid]', '[data-holding] time'])
      expect(row.querySelector(selector), selector).not.toBeNull();
    expect(templateText(row, 'template[data-units="estimate"]')).toBe("≈  (estimate from that day's close)");
    expect(templateText(row, 'template[data-units="none"]')).toBe(' has no reference close on .');
    expect(templateText(row, 'template[data-held="one"]')).toBe(' day held');
    expect(templateText(row, 'template[data-held="other"]')).toBe(' days held');
    expect(plain(row.querySelector('[data-holding]')?.textContent)).toBe("Out of Portugal's holding period from ");
    const status = one(doc, '[role="status"]');
    expect(templateText(status, 'template[data-count="one"]')).toBe(
      'Written down:  purchase. It exists in this tab only.',
    );
    expect(templateText(status, 'template[data-count="other"]')).toBe(
      'Written down:  purchases. It exists in this tab only.',
    );
  });

  it('carries DATA-LICENSE’s credit lines as templates under the list, hidden while no line has units', () => {
    const { doc } = render();
    const credit = one(doc, '[data-credit-line]');
    expect(credit.hidden).toBe(true);
    expect(one(doc, 'ol').compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const words = licence();
    expect(templateText(credit, 'template[data-credit="mean"]')).toBe(words.both);
    expect(templateText(credit, 'template[data-credit="kraken"]')).toBe(words.kraken);
    expect(templateText(credit, 'template[data-credit="mixed"]')).toBe(words.mixed);
    expect(templateText(credit, 'template[data-credit-fx]')).toBe(words.fx);
  });

  it('has a hidden hint beside Write down for a price file that could not be read', () => {
    const { doc } = render();
    const submit = one(doc, 'button[type="submit"]');
    const hint = one(doc, `#${submit.getAttribute('aria-describedby')}`);
    expect(hint.hidden).toBe(true);
    expect(hint.textContent).not.toBe('');
  });

  it('cites no law with a plain hyphen that could break it', () => {
    const { html } = render();
    expect(plain(html)).not.toContain('24-D');
    expect(html).not.toContain('24-D');
  });

  it('without Portugal’s profile offers Another country only', () => {
    const { doc } = render({ portugal: null });
    expect((all(doc, 'input[type="radio"]') as HTMLInputElement[]).map((radio) => radio.value)).toEqual(['other']);
    expect(doc.querySelector('[data-portugal]')).toBeNull();
  });
});
