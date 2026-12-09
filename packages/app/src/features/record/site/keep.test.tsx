// @vitest-environment jsdom
import { type Coin, type CoinId, CoinSchema } from '@proofofcalm/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import record from '../../../messages/en/record.json';
import settings from '../../../messages/en/settings.json';
import recordPt from '../../../messages/pt-PT/record.json';
import settingsPt from '../../../messages/pt-PT/settings.json';
import { SiteKeepPage } from './index';
import { type KeepCountries, KeepCountriesSchema } from './keep-file';

// The keep page's markup (docs/ROADMAP.md M3 Done when 8), rendered as the web host's prerender renders it: the file
// first, then installing, then restoring (on an iPhone the installed app keeps its own storage, so a restore made in
// Safari before installing is lost). With no script the download control and its status stay hidden and the
// noScript line shows; every word is a `record.keep` string or the door line with its Risk link.

const LINKS = { risk: '/risk', record: '/en/record', app: '/today' };
const COINS: Coin[] = [{ id: 'BTC' as CoinId, name: 'Bitcoin', geckoId: 'bitcoin', decimals: 8 }];
const COUNTRIES: KeepCountries = {
  PT: { code: 'PT', ruleVersion: 3, holdingRule: { kind: 'days', days: 365, effect: 'exempt' } },
  XX: { code: 'XX', ruleVersion: 1, holdingRule: { kind: 'none' } },
};
const doc = new DOMParser().parseFromString(
  renderToStaticMarkup(<SiteKeepPage links={LINKS} coins={COINS} countries={COUNTRIES} language="en" />),
  'text/html',
);
const keep = record.keep;

/** Every string under `record.keep`, nested objects flattened. */
const strings = (node: unknown): string[] =>
  typeof node === 'string' ? [node] : Object.values(node as Record<string, unknown>).flatMap(strings);
/** The text outside every `<template>`, one entry per text node, trimmed. */
const visibleTexts = (root: Node): string[] => {
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: string[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? '';
    if (text !== '') texts.push(text);
  }
  return texts;
};
const isHidden = (element: Element | null) => element?.closest('[hidden]') != null;

describe('SiteKeepPage', () => {
  it('holds the file, then installing, then restoring', () => {
    const headings = [...doc.querySelectorAll('h2')].map((heading) => heading.textContent);
    expect(headings).toEqual([keep.file.heading, keep.install.heading, keep.restore.heading]);
  });

  it('names the restore steps by the app’s own labels, the plan case last (data-section.tsx)', () => {
    const { title, tabs, data } = settings;
    const labels = [title, tabs.data, data.import.choose, data.import.importThis, data.import.addMissing];
    expect(keep.restore.text).toBe(
      `In the app: ${labels[0]}, ${labels[1]}, ${labels[2]}, then ${labels[3]}, or, when the app already holds a plan, ${labels[4]}.`,
    );
  });

  it('names the same labels in pt-PT, each control in guillemets and Settings first and bare (docs/CONTENT-STYLE.md §9)', () => {
    const { title, tabs, data } = settingsPt;
    const text = recordPt.keep.restore.text;
    const quoted = [...text.matchAll(/«([^»]*)»/gu)].map(([, label]) => label);
    expect(quoted).toEqual([tabs.data, data.import.choose, data.import.importThis, data.import.addMissing]);
    expect(text.startsWith(`Na aplicação: ${title}, «`)).toBe(true);
  });

  it('sizes its headings as the other site pages do: the title at 28, each step at 20 (docs/DESIGN.md §5)', () => {
    expect(doc.querySelector('h1')?.className).toBe('text-28');
    for (const heading of doc.querySelectorAll('h2'))
      expect(heading.className, heading.textContent ?? '').toBe('text-20');
  });

  it('shows the title and the lead, then the door line once with its Risk link', () => {
    expect(doc.querySelector('h1')?.textContent).toBe(keep.title);
    const paragraphs = [...doc.querySelectorAll('p')].map((each) => each.textContent ?? '');
    expect(paragraphs.filter((text) => text.includes(record.page.door))).toHaveLength(1);
    expect(paragraphs.findIndex((text) => text === keep.lead)).toBeLessThan(
      paragraphs.findIndex((text) => text.includes(record.page.door)),
    );
    const risk = doc.querySelector(`a[href="${LINKS.risk}"]`);
    expect(risk?.textContent).toBe(record.page.risk);
  });

  it('keeps the download control and its status templates hidden, and shows the noScript line', () => {
    const save = [...doc.querySelectorAll('button')].find((button) => button.textContent === keep.file.save);
    expect(save).toBeDefined();
    expect(isHidden(save ?? null)).toBe(true);
    for (const name of ['handed', 'left-out', 'none', 'empty']) {
      const template = doc.querySelector(`template[data-keep-status="${name}"]`);
      expect(template, name).not.toBeNull();
      expect(isHidden(template), name).toBe(true);
    }
    const noScript = [...doc.querySelectorAll('p')].find((each) => each.textContent === keep.noScript);
    expect(noScript).toBeDefined();
    expect(isHidden(noScript ?? null)).toBe(false);
  });

  it('shows no word but a record.keep string, the door line and its Risk link', () => {
    const allowed = [...strings(keep), record.page.door, record.page.risk];
    for (const text of visibleTexts(doc.body)) {
      expect(
        allowed.some((each) => each.includes(text)),
        text,
      ).toBe(true);
    }
  });

  it('carries every record.keep string, in the markup or a template', () => {
    const templates = [...doc.querySelectorAll('template')].flatMap((each) => visibleTexts(each.content));
    const shown = [...visibleTexts(doc.body), ...templates].join(' ');
    for (const value of strings(keep)) {
      for (const piece of value.split(/<\w+><\/\w+>/)) expect(shown, value).toContain(piece.trim());
    }
  });

  it('lets the handed file name wrap anywhere and names the page’s links', () => {
    const handed = doc.querySelector<HTMLTemplateElement>('template[data-keep-status="handed"]');
    expect(handed?.content.querySelector('[data-slot="file"]')?.className).toContain('wrap-anywhere');
    const links = (href: string) => [...doc.querySelectorAll(`a[href="${href}"]`)].map((each) => each.textContent);
    expect(links(LINKS.record)).toEqual([keep.back]);
    expect(links(LINKS.app)).toEqual([keep.restore.open]);
    const empty = doc.querySelector<HTMLTemplateElement>('template[data-keep-status="empty"]');
    expect(empty?.content.querySelector(`a[href="${LINKS.record}"]`)?.textContent).toBe(keep.file.add);
  });

  // Counsel and brand on #771's keep island: the left-out count covers every purchase the file cannot hold, and a tab
  // whose every purchase is left out gets the none line, which says no file was written, and no handed line.
  it('words the left-out line for every purchase the file leaves out, with its count slot', () => {
    const leftOut = doc.querySelector<HTMLTemplateElement>('template[data-keep-status="left-out"]')?.content;
    expect(leftOut?.querySelector('[data-slot="count"]')).not.toBeNull();
    expect(leftOut?.textContent).toBe(keep.file.leftOut.replace('<count></count>', ''));
    expect(keep.file.leftOut).toBe(
      'Purchases not in the file: <count></count>. A purchase without units is left out: type its units on the record page to include it.',
    );
  });

  it('says in the none line that no file was written, with no slot and no link', () => {
    const none = doc.querySelector<HTMLTemplateElement>('template[data-keep-status="none"]')?.content;
    expect(none?.textContent).toBe(keep.file.none);
    expect(none?.querySelector('[data-slot], a')).toBeNull();
    expect(keep.file.none).toBe(
      'No file was written: no purchase in this tab can go in it. A purchase without units is left out: type its units on the record page to include it.',
    );
  });

  // Decision A of #771: the island reads the page's coins and the two profiles from the root, as the build wrote them.
  it('carries the page’s coins and the Portugal and generic profiles on its root for the island', () => {
    const root = doc.querySelector<HTMLElement>('[data-coins]');
    expect(root?.querySelector('#keep-file-control')).not.toBeNull();
    const coins = JSON.parse(root?.dataset.coins ?? 'null') as unknown[];
    expect(coins.map((each) => CoinSchema.parse(each))).toEqual(COINS);
    expect(KeepCountriesSchema.parse(JSON.parse(root?.dataset.countries ?? 'null'))).toEqual(COUNTRIES);
  });
});
