// The guide to tax in Portugal, held to what the app computes and to the sentences the owner approved. The days and
// figures are read out of the text and never written here: a second copy would prove only that somebody changed both.
import { readFileSync } from 'node:fs';
import {
  addYearsClamped,
  type CalendarDate,
  calendarDate,
  daysBetween,
  eligibleFrom,
  type LotScope,
  matchLots,
  minus,
} from '@proofofcalm/core';
import { anEntry, instant, money, units } from '@proofofcalm/core/testing';
import { describe, expect, it } from 'vitest';
import { type GuideBlock, type GuideLanguage, type GuideText, parseGuide } from './loaders/guides.ts';

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
/** Plain spaces for the ones that do not break, nothing for the invisible joiner, and one space for a line's end. */
const plain = (text: string) => text.replaceAll('\u2060', '').replace(/\s+/g, ' ').trim();
const words = (text: GuideText) =>
  plain(text.map((piece) => (typeof piece === 'string' ? piece : piece.text)).join(''));

const DAY = { en: /(\d+) (\p{L}+) (\d{4})/gu, 'pt-PT': /(\d+) de (\p{L}+) de (\d{4})/gu };
const EUROS = { en: /€(\d+)/g, 'pt-PT': /(\d+) €/g };
const monthNames = (language: GuideLanguage) =>
  Array.from({ length: 12 }, (_, month) =>
    new Date(Date.UTC(2026, month, 1)).toLocaleDateString(language, { month: 'long', timeZone: 'UTC' }),
  );

/** The days a text names, in its order. */
const daysIn = (language: GuideLanguage, text: string): CalendarDate[] =>
  [...text.matchAll(DAY[language])].map(([, day, month = '', year]) =>
    calendarDate(Number(year), monthNames(language).indexOf(month) + 1, Number(day)),
  );
const eurosIn = (language: GuideLanguage, text: string) =>
  [...text.matchAll(EUROS[language])].map(([, euros = '']) => money(euros));

function guide(language: GuideLanguage) {
  const path = `packages/content/guides/portugal.${language}.md`;
  const parsed = parseGuide(path, read(path));
  if (!parsed.ok) throw new Error(parsed.error.map(({ detail }) => detail).join('\n'));
  const parts = parsed.value.sections.flatMap((section) => [section, ...section.under]);
  return (id: string): readonly GuideBlock[] => {
    const part = parts.find((each) => each.id === id);
    if (!part) throw new Error(`the guide has no heading #${id}`);
    return part.blocks;
  };
}
function only<T>(found: readonly T[], what: string): T {
  const [first] = found;
  if (first === undefined || found.length > 1) throw new Error(`${what}: one was expected, not ${found.length}`);
  return first;
}
const texts = (blocks: readonly GuideBlock[]) => blocks.flatMap((block) => (block.kind === 'text' ? [block] : []));

describe.each(['en', 'pt-PT'] as const)('the guide to tax in Portugal in %s', (language) => {
  const at = guide(language);
  const text = (id: string, index: number) => words(texts(at(id))[index]?.text ?? []);

  it('counts the days of its two purchases as the app does', () => {
    const rule = { kind: 'days', days: 365, effect: 'exempt' } as const;
    const counted = texts(at('g-count')).flatMap((block) => daysIn(language, words(block.text)));
    const [bought, turned, leapBought, leapTurned, ...more] = counted;
    if (!bought || !turned || !leapBought || !leapTurned) throw new Error('#g-count names fewer than four days');
    expect(more).toEqual([]);
    expect(turned).toBe(eligibleFrom(bought, rule));
    expect(leapTurned).toBe(eligibleFrom(leapBought, rule));
    // A year after the first purchase, and one day before it with a 29 February in between, as the text says.
    expect(daysBetween(turned, addYearsClamped(bought, 1))).toBe(0);
    expect(daysBetween(leapTurned, addYearsClamped(leapBought, 1))).toBe(1);
  });

  it('works out its example with two exchanges as the app does', () => {
    const table = at('g-order').find((block) => block.kind === 'table');
    if (!table) throw new Error('#g-order has no table');
    // The first word of a filled cell says what was done; the sale is the last line.
    const entries = table.rows.flatMap(([day, ...cells], row) =>
      cells.flatMap((cell, column) =>
        cell.length === 0
          ? []
          : anEntry({
              kind: row === table.rows.length - 1 ? 'sell' : 'dca',
              date: only(daysIn(language, words(day)), 'the day of a line'),
              createdAt: instant('2026-10-01T12:00:00+01:00'),
              venue: table.head[column + 1] ?? null,
              units: units('1'),
              amount: only(eurosIn(language, words(cell)), 'the euros of a cell'),
              fee: null,
            }),
      ),
    );
    const sale = entries.at(-1);
    if (!sale?.amount) throw new Error('the example has no sale');
    const taken = (scope: LotScope) => {
      const { lots, sales } = matchLots(entries, sale.coin, scope, 'fifo');
      const lot = lots.find(({ id }) => id === sales[0]?.takes[0]?.lot);
      const left = lots.filter(({ remainingUnits }) => remainingUnits !== '0');
      if (!lot?.cost || !left[0] || left.length > 1) throw new Error('the sale does not take one of two purchases');
      return { lot, cost: lot.cost, left: left[0] };
    };
    const { lot, cost, left } = taken('per-venue');
    // Counted together, the exchanges would give up the other purchase: the example shows that they are not.
    expect(taken('global').lot.id).toBe(left.id);

    const result = text('g-order', 2);
    expect(daysIn(language, result)).toEqual([lot.date]);
    expect(eurosIn(language, result)).toEqual([minus(sale.amount, cost)]);
    const [held, older, ...more] = [...result.matchAll(/(\d+) (?:days|dias)/g)].map(([, days]) => Number(days));
    expect(held).toBe(daysBetween(lot.date, sale.date));
    expect(more).toEqual([]);
    // The purchase that is left is named by its exchange, and is older than the days the text gives it.
    const named = table.head.slice(1).filter((venue) => result.toLowerCase().includes(venue.toLowerCase()));
    expect(named).toEqual([left.venue]);
    expect(daysBetween(left.date, sale.date)).toBeGreaterThan(older ?? Number.NaN);
  });

  it('gives the approved sentences as docs/LEGAL.md §4 has them', () => {
    const [, approved = ''] = /\n## 4\. ([\s\S]*?)\n### As built/.exec(read('docs/LEGAL.md')) ?? [];
    const sentences = [
      text('g-days', 0),
      text('g-form', 1),
      text('g-conditions', 1),
      // The document goes on where the guide stops, and has the number of the paragraph alone behind the last one.
      text('g-order', 0).replace(/\.$/, ''),
      text('g-move', 0).replace(/ \(.+$/, ''),
    ];
    expect(sentences.filter((sentence) => sentence === '' || !plain(approved).includes(sentence))).toEqual([]);
  });
});
