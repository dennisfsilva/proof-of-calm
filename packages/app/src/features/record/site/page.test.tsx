// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { countryRules, loadProfiles } from '@proofofcalm/content';
import type { CalendarDate, CoinId } from '@proofofcalm/core';
import { buttonVariants } from '@proofofcalm/ui/components/button';
import { within } from '@testing-library/dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { type CountryCardModel, countryCardModel } from '../../../lib/services';
import { type PageCoin, RECORD_MESSAGES, SiteRecordPage, type SiteRecordPageProps } from './index';
import type { HoldingRules } from './rules';

// The record page's markup, rendered as the web host's prerender renders it: no script, a form shown only with
// script and posting nowhere, and the templates the page's script fills. Its legal lines are LEGAL §4's words and
// its credit lines DATA-LICENSE's.

const TODAY = '2026-12-08' as CalendarDate;
/** More than twelve months past Portugal's `nextReviewDue`: its card is under review. */
const LATE = '2031-01-01' as CalendarDate;
const COINS: readonly PageCoin[] = [
  {
    id: 'BTC' as CoinId,
    name: 'Bitcoin',
    first: '2014-01-07' as CalendarDate,
    last: '2026-12-03' as CalendarDate,
    decimals: 8,
  },
  {
    id: 'ETH' as CoinId,
    name: 'Ethereum',
    first: '2015-08-07' as CalendarDate,
    last: '2026-12-03' as CalendarDate,
    decimals: 8,
  },
];
const DOORS = ['bitcoin-address', 'bitpanda', 'other-assets', 'my-exchange', 'tax-figures', 'projection'] as const;
/** The links as the web host gives them for a language's prefix (apps/web/src/site/record.tsx). */
const linksOf = (prefix: '/en/' | '/pt/') => ({
  risk: '/site/risk',
  otherAssets: `${prefix}door/other-assets`,
  keep: `${prefix}keep`,
  doors: DOORS.map((slug) => ({ slug, href: `${prefix}door/${slug}` })),
  price: `${prefix}price`,
  otherLanguage: prefix === '/en/' ? '/pt/record' : '/en/record',
});
const LINKS = linksOf('/en/');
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
    <SiteRecordPage coins={COINS} portugal={{ rules, card }} today={TODAY} links={LINKS} language="en" {...props} />,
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
/** LEGAL §4's meaning sentence for Portugal. */
const legalMeaning = () => {
  const legal = readFileSync(resolve(ROOT, 'docs/LEGAL.md'), 'utf8').replace(/\s+/g, ' ');
  const match = /meaning sentence for Portugal: "(Under Portugal's rule, [^"]+)"/.exec(legal);
  if (match?.[1] === undefined) throw new Error('LEGAL §4 has no meaning sentence for Portugal');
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
    expect(h1.textContent).toBe('A record of what you put into crypto and how long you have held it');
    const door = h1.nextElementSibling;
    expect(plain(door?.textContent)).toContain(
      'Crypto can lose all its value. Proof of Calm writes down your purchases on this device; it gives no financial or tax advice and places no orders.',
    );
    expect(door?.querySelector('a')?.getAttribute('href')).toBe('/site/risk');
  });

  it('says what was written down above the form’s fields, so a phone shows it with the keyboard open', () => {
    const { doc } = render();
    const status = one(doc, 'form [role="status"]');
    expect(status.compareDocumentPosition(one(doc, '#record-coin')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      status.compareDocumentPosition(one(doc, 'button[type="submit"]')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  // The owner's choice of 2026-12-11: a visitor on one language's page reaches the other's by one link at the top,
  // named in its own language and marked with it, outside the form so it shows without script.
  it.each([
    ['en', '/en/', '/pt/record', 'Português', 'pt-PT'],
    ['pt-PT', '/pt/', '/en/record', 'English', 'en'],
  ] as const)(
    'in %s opens with the link to the other language’s page, before the headline',
    (language, prefix, href, name, lang) => {
      const { doc } = render({ language, links: linksOf(prefix) });
      const link = one(doc, `a[hreflang="${lang}"]`);
      expect(link.getAttribute('href')).toBe(href);
      expect(link.textContent).toBe(name);
      expect(link.getAttribute('lang')).toBe(lang);
      expect(link.hasAttribute('target')).toBe(false);
      expect(link.closest('form')).toBeNull();
      expect(link.querySelector('svg, img')).toBeNull();
      expect(link.className).toContain('min-h-target');
      expect(link.compareDocumentPosition(one(doc, 'h1')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(doc.body.querySelector('a')).toBe(link);
    },
  );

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
    expect(options.map((option) => option.dataset.name)).toEqual(['Bitcoin', 'Ethereum']);
    expect(options[0]?.dataset.first).toBe('2014-01-07');
    expect(options[0]?.dataset.last).toBe('2026-12-03');
    for (const option of options) expect(option.getAttribute('aria-selected')).toBe('false');
  });

  it('gives each coin option its decimals, 0 included, for the page script’s estimate', () => {
    const coins: readonly PageCoin[] = [
      { id: 'LUNC' as CoinId, name: 'Terra Classic', first: '2022-05-28' as CalendarDate, last: TODAY, decimals: 0 },
      { id: 'AAVE' as CoinId, name: 'Aave', first: '2020-10-02' as CalendarDate, last: TODAY, decimals: 4 },
    ];
    const options = all(render({ coins }).doc, '#record-coins [role="option"]');
    expect(options.map((option) => [option.dataset.coin, option.dataset.decimals])).toEqual([
      ['LUNC', '0'],
      ['AAVE', '4'],
    ]);
  });

  it('starts the date field empty, from 3 Jan 2009 to the build day, and says so in its hint', () => {
    const { doc } = render();
    const date = one(doc, '#record-date') as HTMLInputElement;
    expect(date.type).toBe('date');
    expect(date.hasAttribute('value')).toBe(false);
    expect(date.min).toBe('2009-01-03');
    expect(date.max).toBe(TODAY);
    const hint = one(doc, '#record-range');
    expect(hint.hidden).toBe(true);
    expect(plain(hint.textContent)).toBe('Choose a date from 3 Jan 2009 to 8 Dec 2026.');
  });

  it('offers Portugal and Another country as chips, none chosen, and no Germany', () => {
    const { html, doc } = render();
    const radios = all(doc, 'input[type="radio"]') as HTMLInputElement[];
    expect(radios.map((radio) => radio.value)).toEqual(['pt', 'other']);
    for (const radio of radios) expect(radio.hasAttribute('checked')).toBe(false);
    expect(html).not.toMatch(/Germany|value="de"/);
    expect(plain(one(doc, 'fieldset legend').textContent)).toBe('Holding-period dates are shown for Portugal only.');
    expect(radios[0]?.dataset.rule).toBeDefined();
    for (const chip of all(doc, 'fieldset label > span')) {
      expect(chip.classList.contains('rounded-md')).toBe(true);
      expect(chip.classList.contains('rounded-full')).toBe(false);
    }
  });

  it('under review, the legend says no holding-period dates are shown', () => {
    const { doc } = render({ portugal: { rules, card: lateCard } });
    expect(plain(one(doc, 'fieldset legend').textContent)).toBe(
      "No holding-period dates are shown while Proof of Calm's reading of Portugal's rule awaits review.",
    );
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
    expect(parts[0]).toBe(`p:${legalMeaning()}`);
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

  it('writes the meaning sentence as LEGAL §4 does, its days from the profile’s rule', () => {
    const days = rules.rule.kind === 'days' ? rules.rule.days : Number.NaN;
    const sentence = `Under Portugal's rule, gains and losses on crypto held ${days} days or more are excluded from tax, under the conditions below.`;
    expect(sentence).toBe(legalMeaning());
    expect(plain(one(render().doc, '[data-portugal]').firstElementChild?.textContent)).toBe(sentence);
    const longer = { ...rules, rule: { ...rules.rule, days: 400 } } as HoldingRules;
    const block = one(render({ portugal: { rules: longer, card } }).doc, '[data-portugal]');
    expect(plain(block.firstElementChild?.textContent)).toContain('crypto held 400 days or more');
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
    expect(templateText(row, 'template[data-units="estimate"]')).toBe(" (estimated from the day's reference close)");
    expect(templateText(row, 'template[data-units="none"]')).toBe(' has no reference close on .');
    expect(templateText(row, 'template[data-held="one"]')).toBe(' day held');
    expect(templateText(row, 'template[data-held="other"]')).toBe(' days held');
    expect(plain(row.querySelector('[data-holding]')?.textContent)).toBe("Out of Portugal's holding period from ");
    const status = one(doc, '[role="status"]');
    expect(templateText(status, 'template[data-count="one"]')).toBe(
      'Written down:  purchase,  put in on ; the record is kept in this tab only.',
    );
    expect(templateText(status, 'template[data-count="other"]')).toBe(
      'Written down:  purchases,  put in from  to ; the record is kept in this tab only.',
    );
    const slots = (selector: string) =>
      all((one(status, selector) as HTMLTemplateElement).content, '[data-slot]').map((slot) => slot.dataset.slot);
    expect(slots('template[data-count="one"]')).toEqual(['count', 'paid', 'date']);
    expect(slots('template[data-count="other"]')).toEqual(['count', 'paid', 'first', 'last']);
  });

  it('fills the one-day status form with one date for several purchases on one day', () => {
    const status = one(render().doc, '[role="status"]');
    const day = one(status, 'template[data-count="day"]') as HTMLTemplateElement;
    expect(templateText(status, 'template[data-count="day"]')).toBe(
      'Written down:  purchases,  put in on ; the record is kept in this tab only.',
    );
    expect(all(day.content, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['count', 'paid', 'date']);
  });

  it('holds the removal sentence the status says once, before the remaining total', () => {
    const status = one(render().doc, '[role="status"]');
    const removed = one(status, 'template[data-removed]') as HTMLTemplateElement;
    expect(templateText(status, 'template[data-removed]')).toBe('Removed: the purchase of  on .');
    expect(all(removed.content, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['coin', 'date']);
    expect(status.firstElementChild).toBe(removed);
  });

  it('holds typed units with no estimate mark, and a line’s Type the units and Remove buttons that submit nothing', () => {
    const row = (one(render().doc, 'template[data-line]') as HTMLTemplateElement).content;
    expect(templateText(row, 'template[data-units="typed"]')).toBe(' (typed by you)');
    const edit = one(row, 'button[data-edit]');
    expect(edit.getAttribute('type')).toBe('button');
    expect(edit.getAttribute('aria-expanded')).toBe('false');
    // Each line's buttons name their purchase to a screen reader, as Remove does, so a list's buttons differ.
    expect(plain(edit.textContent)).toBe('Type the units of the purchase of  on ');
    expect(plain(one(edit, '.sr-only').textContent)).toBe('of the purchase of  on ');
    expect(all(edit, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['coin', 'date']);
    const panel = one(row, '[data-units-form]');
    expect(panel.hidden).toBe(true);
    expect(plain(one(panel, 'label').textContent)).toBe('Units bought');
    const input = one(panel, 'input');
    expect([input.getAttribute('type'), input.getAttribute('inputmode')]).toEqual(['text', 'decimal']);
    const hint = one(panel, '[data-units-hint]');
    expect(hint.hidden).toBe(true);
    expect(plain(hint.textContent)).toBe('Type the units bought, more than 0, with no more decimal places than .');
    expect(all(hint, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['places']);
    const save = one(panel, 'button[data-save]');
    expect([save.getAttribute('type'), plain(save.textContent)]).toEqual([
      'button',
      'Save units of the purchase of  on ',
    ]);
    expect(plain(one(save, '.sr-only').textContent)).toBe('of the purchase of  on ');
    expect(all(save, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['coin', 'date']);
    const remove = one(row, 'button[data-remove]');
    expect(remove.getAttribute('type')).toBe('button');
    expect(plain(remove.textContent)).toBe('Remove the purchase of  on ');
    expect(plain(one(remove, '.sr-only').textContent)).toBe('the purchase of  on ');
    expect(all(remove, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['coin', 'date']);
  });

  // The page's script fills the hint's places slot with the coin's decimals (String(decimals)), and coins.json holds
  // coins with 1 and 0 decimal places: the sentence reads for every count, the singular and zero included.
  it('reads the units hint as a sentence once its places slot holds 1 or 0', () => {
    const row = (one(render().doc, 'template[data-line]') as HTMLTemplateElement).content;
    const filled = (decimals: number) => {
      const hint = one(row.cloneNode(true) as DocumentFragment, '[data-units-hint]');
      for (const slot of all(hint, '[data-slot]')) slot.textContent = String(decimals);
      return plain(hint.textContent);
    };
    expect(filled(1)).toBe('Type the units bought, more than 0, with no more decimal places than 1.');
    expect(filled(0)).toBe('Type the units bought, more than 0, with no more decimal places than 0.');
  });

  // A cloned template cannot hold a fixed id: the page's script sets each line's ids from its purchase. The units field
  // is the ui package's, which always renders a generated id; the script replaces it on every clone (record.spec.ts).
  it('holds no fixed id, label target or description inside the line template but the field’s replaced one', () => {
    const row = (one(render().doc, 'template[data-line]') as HTMLTemplateElement).content;
    expect(all(row, '[id]:not([data-units-form] > input), [for], [aria-describedby], [aria-controls]')).toEqual([]);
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

  it('holds the Keep bar, hidden, after the credit line, with its three states as templates and no live region', () => {
    const { doc } = render();
    const bar = one(doc, 'section[data-keep-bar]');
    expect(bar.hidden).toBe(true);
    expect(bar.closest('[aria-live], [role="status"]')).toBeNull();
    expect(bar.hasAttribute('aria-live')).toBe(false);
    const credit = one(doc, '[data-credit-line]');
    expect(credit.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(all(bar, 'template').map((each) => each.dataset.keep)).toEqual(['never', 'current', 'changed']);
    // Each state's words as block paragraphs, so the eye and a screen reader take two sentences, not one run-on line.
    const paragraphs = (state: string) =>
      [...(one(bar, `template[data-keep="${state}"]`) as HTMLTemplateElement).content.children].map(
        (each) => `${each.tagName} ${plain(each.textContent)}`,
      );
    expect(paragraphs('never')).toEqual(['P Keep this record', 'P Closing this tab can erase it.']);
    expect(paragraphs('current')).toEqual(['P The record file was handed to your browser at  on .']);
    expect(paragraphs('changed')).toEqual([
      'P The record changed after the file was handed to your browser.',
      'P Keep the changed record',
    ]);
    const current = (one(bar, 'template[data-keep="current"]') as HTMLTemplateElement).content;
    expect(all(current, 'time').map((each) => each.dataset.slot)).toEqual(['time', 'date']);
    expect(all(current, 'a')).toEqual([]);
  });

  it('links the Keep bar’s never and changed states to the keep page, in the same tab', () => {
    const { doc } = render();
    for (const state of ['never', 'changed']) {
      const content = (one(doc, `template[data-keep="${state}"]`) as HTMLTemplateElement).content;
      const links = all(content, 'a');
      expect(links.map((link) => link.getAttribute('href'))).toEqual(['/en/keep']);
      expect(links[0]?.hasAttribute('target')).toBe(false);
    }
  });

  it('has a hidden hint beside Write down for a price file that could not be read', () => {
    const { doc } = render();
    const hint = one(doc, '#record-file-failed');
    expect(hint.hidden).toBe(true);
    expect(hint.previousElementSibling?.matches('button[type="submit"]')).toBe(true);
    // Above Read a file, "could not be read" reads as the person's file failing; this is the network.
    expect(hint.textContent).toBe("The coin's reference closes did not load. Check the connection, then try again.");
  });

  it('gives Write down no description until the page’s script shows the hint', () => {
    document.body.innerHTML = render().html;
    const page = within(document.body);
    expect(page.getAllByRole('button', { name: 'Write down' })).toHaveLength(1);
    expect(page.queryByRole('button', { name: 'Write down', description: '' })).not.toBeNull();
    document.body.innerHTML = '';
  });

  // A hidden node that aria-describedby names is still read (accname 2A), so a fresh page would announce every hint.
  it('names no hint from the coin, amount and date fields until the page’s script shows one', () => {
    const { doc } = render();
    for (const id of ['record-coin', 'record-paid', 'record-date']) {
      expect(one(doc, `#${id}`).hasAttribute('aria-describedby')).toBe(false);
    }
    document.body.innerHTML = render().html;
    const page = within(document.body);
    expect(page.queryByRole('combobox', { description: '' })).not.toBeNull();
    expect(page.queryByRole('textbox', { description: '' })).not.toBeNull();
    document.body.innerHTML = '';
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

// The file part's settled copy (#770, "Settled copy"), word for word: a slot is written `<name></name>`, and a number
// and its unit are joined by a no-break space.
const PROBLEMS: Record<string, string> = {
  'too-large':
    'This file is larger than <max></max> MB, so it was not read. Export shorter periods, then read each file.',
  'zip-no-csv':
    "This ZIP file holds no CSV file, so it was not read. Read the ZIP of your exchange's export, or the CSV file inside it.",
  'zip-several-csv':
    "This ZIP file holds more than one CSV file, so it was not read. Open it, then read the CSV file of your exchange's export.",
  'zip-unsupported':
    'This ZIP file cannot be opened here, so it was not read. Open it on your device, then read the CSV file inside it, or export it again from the exchange.',
  'zip-too-large':
    'The CSV file in this ZIP is larger than <max></max> MB, so it was not read. Export a shorter period from the exchange, then read the new file.',
  'not-recognised':
    'This file is not a Kraken ledger or a Trade Republic transaction export, so it was not read. If you edited the file, export it again, then read the new file.',
  'kraken-trades':
    "This is Kraken's Trades export, so it was not read. Export the Ledgers from Kraken, then read that file.",
  columns:
    "This file's columns differ from the export this page reads, so it was not read. If you edited the file, export it again from the exchange, then read the new file.",
  'no-rows': 'This file holds no rows, so it was not read. Export a period with transactions, then read the new file.',
  'too-many':
    'With this file the record would hold <count></count> purchases. The page keeps at most <max></max>, so the file was not read. Export a shorter period, then read the new file.',
  failed: 'The file could not be read. Reload the page, then read it again.',
};
const GROUPS: Record<string, string> = {
  received: 'Coins received with no purchase, such as rewards or coins sent in',
  sent: 'Coins sent out',
  sales: 'Sales',
  cash: 'Money with no coin, such as deposits, withdrawals, card payments, or interest',
  within: 'Moves within the exchange, such as between its wallets',
  conversion: 'Coin-for-coin trades, which give no amount in euros',
  cancelled: 'Trades and their cancellations',
  unmatched: 'Rows of a trade whose other row is not in the file',
  unreadable: 'Rows that could not be read',
  other: 'Rows of other types',
  currency: 'Purchases paid in a currency other than euros, which the page does not convert',
  notListed: 'Purchases of a coin the page does not list',
};
const VENUES = /kraken|trade republic|bitpanda|bitvavo|coinbase|binance/i;
const bare = (copy: string) => copy.replace(/<(\w+)><\/\1>/g, '');
const slotsOf = (copy: string) => [...copy.matchAll(/<(\w+)><\/\1>/g)].map((match) => match[1]);
/** A template's raw text, no-break spaces kept, and the slots it holds in order. */
const filled = (root: ParentNode, selector: string) => {
  const content = (one(root, selector) as HTMLTemplateElement).content;
  return { text: content.textContent, slots: all(content, '[data-slot]').map((slot) => slot.dataset.slot) };
};
const expectCopy = (root: ParentNode, selector: string, copy: string) =>
  expect(filled(root, selector), selector).toEqual({ text: bare(copy), slots: slotsOf(copy) });

describe('the file part', () => {
  it('is hidden, between Write down and the country chips', () => {
    const { doc } = render();
    const part = one(doc, 'section#record-file');
    expect(part.hidden).toBe(true);
    const follows = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(follows(one(doc, 'button[type="submit"]'), part)).toBe(true);
    expect(follows(part, one(doc, 'fieldset'))).toBe(true);
  });

  it('reads a CSV or ZIP file through an input inside its label, with no select and no description', () => {
    const { doc } = render();
    const part = one(doc, '#record-file');
    const input = one(part, '#record-file-input') as HTMLInputElement;
    expect(input.type).toBe('file');
    expect(input.getAttribute('accept')).toBe('.csv,.zip');
    expect(input.classList.contains('sr-only')).toBe(true);
    const label = input.closest('label');
    expect(label?.textContent).toBe('Read a file');
    expect(label?.className).toContain('has-[:focus-visible]:outline-2');
    expect(all(part, 'select')).toEqual([]);
    expect(all(part, '[aria-describedby]')).toEqual([]);
    expect(plain(label?.nextElementSibling?.textContent)).toBe(
      'A Kraken ledger (Ledgers) or a Trade Republic transaction export, as a CSV or ZIP file. The file is read on this device and never sent.',
    );
  });

  // DESIGN §3: one accent fill per form, and Write down has it; §8: the secondary button is an outline.
  it('draws Read a file as the secondary button, not the accent fill Write down carries', () => {
    const label = one(render().doc, '#record-file-input').closest('label');
    const classes = label?.className.split(' ') ?? [];
    const secondary = buttonVariants({ variant: 'secondary' }).split(' ');
    for (const name of secondary) expect(classes).toContain(name);
    const fill = buttonVariants()
      .split(' ')
      .filter((name) => !secondary.includes(name));
    expect(fill.length).toBeGreaterThan(0);
    for (const name of fill) expect(classes).not.toContain(name);
  });

  it('holds one template per refusal, each saying it was not read or what to do, in the live region', () => {
    const { doc } = render();
    const result = one(doc, '#record-file-result');
    // An output's implicit role is status; the record's own status line stays the form's first [role="status"].
    expect(result.tagName).toBe('OUTPUT');
    expect(result.getAttribute('aria-live')).toBe('polite');
    expect(one(doc, 'form [role="status"]').querySelector('template[data-count="one"]')).not.toBeNull();
    expect(all(result, 'template[data-file-problem]').map((node) => node.dataset.fileProblem)).toEqual(
      Object.keys(PROBLEMS),
    );
    for (const [code, copy] of Object.entries(PROBLEMS))
      expectCopy(result, `template[data-file-problem="${code}"]`, copy);
  });

  it('holds the reading line, the summary, the exchanges’ names and the time zone line', () => {
    const result = one(render().doc, '#record-file-result');
    expectCopy(result, 'template[data-file-reading]', 'Reading the file.');
    expectCopy(
      result,
      'template[data-file-summary]',
      'Your <exchange></exchange> file was read. Purchases written down: <added></added>. Already in this record, not written down again: <already></already>.',
    );
    expectCopy(result, 'template[data-exchange="kraken"]', 'Kraken');
    expectCopy(result, 'template[data-exchange="trade-republic"]', 'Trade Republic');
    expectCopy(result, 'template[data-file-zone]', "Each date is the day in this device's time zone, <zone></zone>.");
  });

  it('lists the rows left out in a closed, hidden details, one template per group in display order', () => {
    const { doc } = render();
    const left = one(doc, 'details#record-file-left');
    expect(left.hidden).toBe(true);
    expect(left.hasAttribute('open')).toBe(false);
    expect(one(left, 'summary').classList.contains('min-h-target')).toBe(true);
    expect(left.querySelector('ul')).not.toBeNull();
    expectCopy(left, 'template[data-left-count]', 'Rows left out: <count></count>');
    expectCopy(left, 'template[data-left-item="one"]', '<label></label>: row <lines></lines>.');
    expectCopy(left, 'template[data-left-item="other"]', '<label></label>: rows <lines></lines>.');
    expectCopy(left, 'template[data-left-more]', '<count></count> more');
    expect(all(left, 'template[data-left-group]').map((node) => node.dataset.leftGroup)).toEqual(Object.keys(GROUPS));
    for (const [group, copy] of Object.entries(GROUPS)) expectCopy(left, `template[data-left-group="${group}"]`, copy);
    const note = one(left, 'p[data-sales-note]');
    expect(note.hidden).toBe(true);
    expect(note.textContent).toBe(
      'The page writes down purchases only, so its lines and its chart still count the units these sales took as held.',
    );
  });

  it('leaves each summary’s display to the browser, so its disclosure marker shows, in a 44 px row', () => {
    // A flex or grid summary is no list item, so Chromium draws no marker and nothing shows that it opens. The island
    // replaces the file part's summary's children, so the marker is the browser's, not an icon inside it.
    const summaries = all(render().doc, 'summary');
    expect(summaries).toHaveLength(2);
    for (const summary of summaries) {
      expect(
        [...summary.classList].filter((name) => /^(inline-)?(flex|grid|block|table|contents)$/.test(name)),
      ).toEqual([]);
      expect(summary.classList.contains('list-none')).toBe(false);
      expect(summary.classList.contains('min-h-target')).toBe(true);
    }
  });

  it('opens the other-assets door in the same tab at its fixed address, naming no venue', () => {
    const { doc } = render();
    const other = one(doc, 'p#record-file-other');
    expect(other.hidden).toBe(true);
    const link = one(other, 'a');
    expect(link.getAttribute('href')).toBe('/en/door/other-assets');
    expect(link.hasAttribute('target')).toBe(false);
    expect(link.textContent).toBe('Other assets in my file, not only crypto (not built yet)');
    expect(all(other, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['count']);
    expect(plain(other.textContent)).toBe(
      'This file also holds purchases of assets other than crypto: . The page reads crypto only. Other assets in my file, not only crypto (not built yet)',
    );
    expect(other.textContent).not.toMatch(VENUES);
  });

  it('gives a line read from a file its exchange’s units form', () => {
    const row = (one(render().doc, 'template[data-line]') as HTMLTemplateElement).content;
    expectCopy(row, 'template[data-units="kraken"]', '<units></units> (from your Kraken file)');
    expectCopy(row, 'template[data-units="trade-republic"]', '<units></units> (from your Trade Republic file)');
  });
});

// The counted doors and the price page (docs/ROADMAP.md M3 Done when 11; #772's decisions 1 to 5): a list after the
// Keep bar, outside the form so it shows without script, each a plain link in the same tab under the page's prefix.
describe('the not-built list', () => {
  it.each([
    ['en', '/en/'],
    ['pt-PT', '/pt/'],
  ] as const)('in %s links the six doors and the price page under %s, in the same tab', (language, prefix) => {
    const { doc } = render({ language, links: linksOf(prefix) });
    const list = one(doc, 'section[data-doors]');
    expect(list.closest('form')).toBeNull();
    const keep = one(doc, '[data-keep-bar]');
    expect(keep.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const links = all(list, 'a');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      ...DOORS.map((slug) => `${prefix}door/${slug}`),
      `${prefix}price`,
    ]);
    for (const link of links) expect(link.hasAttribute('target')).toBe(false);
  });

  it('shows exactly the doors the host gives, in its order, each with its label', () => {
    const doors = [
      { slug: 'projection', href: '/en/door/projection' },
      { slug: 'bitpanda', href: '/en/door/bitpanda' },
    ] as const;
    const list = one(render({ links: { ...LINKS, doors } }).doc, 'section[data-doors]');
    expect(all(list, 'a').map((link) => [link.getAttribute('href'), plain(link.textContent)])).toEqual([
      ['/en/door/projection', RECORD_MESSAGES.en.doors.label.projection],
      ['/en/door/bitpanda', RECORD_MESSAGES.en.doors.label.bitpanda],
      ['/en/price', RECORD_MESSAGES.en.doors.price.link],
    ]);
  });

  it('names no venue but Bitpanda, shows no price, and says each is not built yet', () => {
    const list = one(render().doc, 'section[data-doors]');
    expect(plain(one(list, 'h2').textContent)).toBe('Not built yet');
    const labels = all(list, 'a').map((link) => plain(link.textContent));
    expect(labels).toEqual([
      'A Bitcoin address, read on this device',
      'My Bitpanda purchases, read on this device',
      'Other assets in my file, not only crypto',
      "Another exchange's file, read on this device",
      "The year's figures I logged, listed for my tax return",
      'Where this goes if I keep going, on my own assumptions',
      'What the app would cost',
    ]);
    expect(labels.filter((label) => VENUES.test(label))).toEqual(['My Bitpanda purchases, read on this device']);
    expect(plain(list.textContent)).not.toMatch(/€|\d/);
  });
});

// The dated copy (#771's settled copy; #800's findings): the lines' days held name the day they count to, and the
// credit line names the last close, both filled by the page's script from the device's day and the dataset's index.
describe('the dated copy', () => {
  it('says once, above the lines, which day the time held counts to, for every country case', () => {
    for (const portugal of [{ rules, card }, { rules, card: lateCard }, null]) {
      const { doc } = render({ portugal });
      const lines = all(doc, '[data-held-to]');
      expect(lines).toHaveLength(1);
      const [line] = lines as [HTMLElement];
      expect(line.hidden).toBe(true);
      expect(line.nextElementSibling?.matches('ol')).toBe(true);
      expect(line.closest('[data-portugal]')).toBeNull();
      expect(plain(line.textContent)).toBe('Time held is counted to .');
      expect(all(line, 'time')).toHaveLength(1);
    }
  });

  it('ends the credit line with a full stop and the last close’s day, around DATA-LICENSE’s words', () => {
    const credit = one(render().doc, '[data-credit-line]');
    const sentence = (one(credit, 'template[data-credit-sentence]') as HTMLTemplateElement).content;
    expect(plain(sentence.textContent)).toBe('. The reference closes end on .');
    expect(all(sentence, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['credit', 'last']);
    expect(sentence.firstChild).toBe(sentence.querySelector('[data-slot="credit"]'));
  });

  it('gives the credit words a full stop of their own when no day is named', () => {
    const credit = one(render().doc, '[data-credit-line]');
    const only = (one(credit, 'template[data-credit-only]') as HTMLTemplateElement).content;
    expect(plain(only.textContent)).toBe('.');
    expect(all(only, '[data-slot]').map((slot) => slot.dataset.slot)).toEqual(['credit']);
    expect(only.firstChild).toBe(only.querySelector('[data-slot="credit"]'));
  });

  it('sizes every heading as the site pages do, with one size utility each', () => {
    const sizes = { H1: 'text-28', H2: 'text-20' } as Record<string, string>;
    const headings = all(render().doc, 'h1, h2, h3, h4, h5, h6');
    expect(headings.length).toBeGreaterThan(0);
    for (const heading of headings) {
      const size = [...heading.classList].filter((name) => /^text-\d+$/.test(name));
      expect(size, heading.tagName).toEqual([sizes[heading.tagName]]);
    }
  });
});
