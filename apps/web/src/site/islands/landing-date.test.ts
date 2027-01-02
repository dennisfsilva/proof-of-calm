// @vitest-environment jsdom
import { type CountryProfile, loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { AgeWords } from '../landing/age-words';
import { Answer } from '../landing/answer';
import { DateSection } from '../landing/date';
import { EXAMPLE } from '../landing/example';
import { longDate } from '../long-date';
import { judge, startDate } from './landing-date';
import { readAgeWords } from './landing-today';

// The field for the reader's own date (docs/UX.md §3). Chromium sends `input` and `change` at every digit, so neither
// says that a date is finished; in a real browser: e2e/landing-date.spec.ts.

const day = (date: string) => date as CalendarDate;
const [MIN, TODAY] = [day('2009-01-03'), day('2026-12-31')];

describe('what a date in the field is', () => {
  it.each([
    ['nothing', '', 'empty'],
    ['a date without its year', '--01-03', 'empty'],
    ['what WebKit gives on Windows', '0506202', 'empty'],
    ['a year half typed', '0202-01-03', 'empty'],
    ['the last year that is half typed', '0999-12-31', 'empty'],
    ['the first year that is whole', '1000-01-01', 'before'],
    ['a day that no calendar has', '2023-02-29', 'empty'],
    ['the day before the first block', '2009-01-02', 'before'],
    ['tomorrow', '2027-01-01', 'ahead'],
  ])('%s', (_, value, kind) => expect(judge(value, MIN, TODAY)).toEqual({ kind }));

  it.each(['2009-01-03', '2024-02-29', '2026-12-31'])('%s has an answer', (date) =>
    expect(judge(date, MIN, TODAY)).toEqual({ kind: 'answer', date }),
  );
});

const SAID = {
  en: {
    empty: 'Choose the day you bought.',
    ahead: 'That day has not come yet.',
    before: 'Bitcoin did not exist yet.',
    words: '30 November 2015',
  },
  'pt-PT': {
    empty: 'Escolhe o dia em que compraste.',
    ahead: 'Esse dia ainda não chegou.',
    before: 'A Bitcoin ainda não existia.',
    words: '30 de novembro de 2015',
  },
} as const;
const profiles = {} as Record<PageLanguage, CountryProfile>;
for (const language of ['en', 'pt-PT'] as const) {
  const own = await loadProfile('PT', language);
  if (own === null) throw new Error('no profile');
  profiles[language] = {
    ...own,
    holdingRuleWords: { sentence: 'The rule.', conditions: ['A condition.'], checked: '2026-12-24' },
    status: { ...own.status, nextReviewDue: '2027-12-24' },
  };
}

const at = <T extends HTMLElement = HTMLElement>(selector: string) => {
  const part = document.querySelector<T>(selector);
  if (part === null) throw new Error(`nothing at ${selector}`);
  return part;
};
const input = () => at<HTMLInputElement>('#tried');
/** The sentence in the answer's place, or the day that is answered. */
const told = () => {
  const [answer, none] = [at('[data-bought]'), at('#tried-none')];
  // On the screen; on paper the last answer stands, with its rule (the classes of landing/date.tsx and rule.tsx).
  const unanswered = at('[data-room]').hasAttribute('data-unanswered');
  expect(unanswered, 'the answer or a sentence, never both').toBe(none.textContent !== '');
  return none.textContent || answer.dataset.bought;
};
const press = (key: string) => input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const click = () => input().dispatchEvent(new Event('pointerdown', { bubbles: true }));
/** One step in the browser's field: the key, where one was pressed, the value it has then, and its two events. */
function give(value: string, key?: string) {
  if (key !== undefined) press(key);
  input().value = value;
  for (const event of ['input', 'change']) input().dispatchEvent(new Event(event, { bubbles: true }));
}
function open(language: PageLanguage = 'en', value?: string, today = TODAY) {
  document.body.innerHTML = renderToStaticMarkup([
    createElement(DateSection, { key: 'date', language, data: { portugal: profiles, today: TODAY } }),
    createElement(AgeWords, { key: 'words', language }),
  ]);
  if (value !== undefined) input().value = value;
  return startDate(today, readAgeWords(document));
}

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the field on the page', () => {
  it('appears with the example and its day in words, and up to the page’s today', () => {
    open('en', undefined, day('2027-01-05'));
    expect(at('[data-tried]').hasAttribute('data-ready')).toBe(true);
    expect(at('[data-tried]').hasAttribute('data-own')).toBe(false);
    expect(input().max).toBe('2027-01-05');
    // In the field the day may break between its words.
    expect(at('#tried-words').textContent).toBe(longDate('en')(EXAMPLE).replace(/\s/g, ' '));
    expect(told()).toBe(EXAMPLE);
  });

  it('answers for what a browser kept in it', () => {
    open('en', '2015-11-30');
    expect(told()).toBe('2015-11-30');
    expect(at('[data-tried]').hasAttribute('data-own')).toBe(true);
  });

  for (const language of ['en', 'pt-PT'] as const)
    it(`answers, or says why not, and answers again, in ${language}`, () => {
      const said = SAID[language];
      open(language);
      give('2015-11-30');
      expect(told()).toBe('2015-11-30');
      expect(at('#tried-words').textContent).toBe(said.words);
      const server = document.createElement('div');
      server.innerHTML = renderToStaticMarkup(
        createElement(Answer, { language, date: day('2015-11-30'), today: TODAY }),
      );
      // What the script adds for a screen reader stands on the lines, and not in the markup of the server.
      const lines = at('[data-bought] > :first-child').cloneNode(true) as HTMLElement;
      expect([lines.getAttribute('aria-live'), lines.getAttribute('aria-atomic')]).toEqual(['polite', 'true']);
      expect(lines.innerHTML).toBe(server.querySelector('[data-bought] > :first-child')?.innerHTML);
      for (const [date, sentence, words] of [
        ['2027-01-01', said.ahead, language === 'en' ? '1 January 2027' : '1 de janeiro de 2027'],
        ['2009-01-02', said.before, language === 'en' ? '2 January 2009' : '2 de janeiro de 2009'],
        ['', said.empty, ''],
      ] as const) {
        give(date);
        expect(told()).toBe(sentence);
        expect(at('#tried-words').textContent).toBe(words);
        expect(input().getAttribute('aria-invalid')).toBe('true');
        expect(input().getAttribute('aria-describedby')).toBe('tried-error tried-none');
      }
      give('2009-01-03');
      expect(told()).toBe('2009-01-03');
      expect(input().hasAttribute('aria-invalid')).toBe(false);
      expect(input().getAttribute('aria-describedby')).toBe('tried-error');
    });

  /** What is answered after each step, 250 ms apart: a key, and the value the field has then where it sends its events. */
  const typed = (steps: readonly (readonly [key: string, value?: string])[]) => {
    input().focus();
    return steps.map(([key, value]) => {
      if (value === undefined) press(key);
      else give(value, key);
      vi.advanceTimersByTime(250);
      return told();
    });
  };
  // The values below begin at the example, 5 May 2021: the part being typed is new, and the others are still its own.

  it.each([
    [
      'over another, in Chromium',
      '2024-03-15',
      [
        ['0', EXAMPLE],
        ['3', '2021-03-05'],
        ['1', '2021-03-01'],
        ['5', '2021-03-15'],
        ['2', '0002-03-15'],
        ['0', '0020-03-15'],
        ['2', '0202-03-15'],
        ['4', '2024-03-15'],
      ],
    ],
    [
      'with a day of one digit in Firefox, which sends it with the Tab and the year with its last digit',
      '2024-03-02',
      [['3', '2021-03-05'], ['2'], ['Tab', '2021-03-02'], ['2'], ['0'], ['2'], ['4', '2024-03-02']],
    ],
    [
      'over one that does not exist',
      '2024-11-30',
      [
        ['1'],
        ['1', '2021-11-05'],
        ['3'],
        ['1', ''],
        ['2'],
        ['0'],
        ['2'],
        ['4', ''],
        ['ArrowLeft'],
        ['3', '2024-11-03'],
      ].concat([['0', '2024-11-30']]),
    ],
    [
      'where the year comes first',
      '2024-03-15',
      [
        ['2', '0002-05-05'],
        ['0', '0020-05-05'],
        ['2', '0202-05-05'],
        ['4', '2024-05-05'],
        ['0', '2024-05-05'],
        ['3', '2024-03-05'],
        ['1', '2024-03-01'],
        ['5', '2024-03-15'],
      ],
    ],
    ['as a day alone', '2021-05-03', [['ArrowRight'], ['0', ''], ['3', '2021-05-03']]],
    ['as a part that is cleared', '', [['Backspace', '']]],
    ['as a part that is cleared forwards', '', [['Delete', '']]],
    [
      'after the old one was cleared',
      '2024-03-15',
      [
        ['Backspace', ''],
        ['0'],
        ['3', '2021-03-05'],
        ['1', '2021-03-01'],
        ['5', '2021-03-15'],
        ['2', '0002-03-15'],
        ['0', '0020-03-15'],
        ['2', '0202-03-15'],
        ['4', '2024-03-15'],
      ],
    ],
  ] as [string, string, [string, string?][]][])('answers once a date typed %s', (_, last, steps) => {
    open();
    expect(new Set(typed(steps))).toEqual(new Set([EXAMPLE]));
    vi.advanceTimersByTime(649);
    expect(told(), '899 ms after the last key').toBe(EXAMPLE);
    vi.advanceTimersByTime(1);
    expect(told()).toBe(last || SAID.en.empty);
  });

  it('follows at once with the day in words, and with the answer when who types leaves', () => {
    open();
    typed([['3', '2021-03-05']]);
    expect(at('#tried-words').textContent).toBe('5 March 2021');
    expect(told()).toBe(EXAMPLE);
    input().blur();
    expect(told()).toBe('2021-03-05');
  });

  it('answers at once what is not typed: a step with a key, the picker, a wheel, and a paste', () => {
    open();
    input().focus();
    for (const [index, key] of ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].entries()) {
      give('2024-04-04', '4');
      give(`2024-05-0${index + 1}`, key);
      expect(told(), `${key} after a digit`).toBe(`2024-05-0${index + 1}`);
    }
    for (const [index, key] of [' ', 'Enter', 'F4'].entries()) {
      give('2024-04-04', '4');
      press(key);
      give(`2024-06-0${index + 1}`);
      expect(told(), `a day chosen after "${key}"`).toBe(`2024-06-0${index + 1}`);
    }
    click();
    give('2024-07-01');
    expect(told(), 'the picker under a pointer').toBe('2024-07-01');
    vi.advanceTimersByTime(5000);
    expect(told(), 'and no digit’s wait comes after it').toBe('2024-07-01');
    give('2024-07-02');
    expect(told(), 'a wheel').toBe('2024-07-02');
    press('Control');
    give('2024-07-03', 'v');
    expect(told(), 'a paste').toBe('2024-07-03');
    give('');
    expect(told(), 'the picker’s own "Clear"').toBe(SAID.en.empty);
  });

  it.each([
    ['Tab', () => press('Tab')],
    ['a click on the year', click],
  ])('waits for the year when a day of one digit, which Firefox held back, comes with %s', (_, leave) => {
    for (const [pause, answered] of [
      [250, EXAMPLE],
      [1000, '2021-03-05'],
    ] as const) {
      open();
      typed([['3', '2021-03-05'], ['2']]);
      vi.advanceTimersByTime(pause - 250);
      expect(told(), `${pause} ms after the 2`).toBe(answered);
      leave();
      give('2021-03-02');
      const after = [told(), ...typed([['2'], ['0'], ['2'], ['4', '2024-03-02']])];
      expect(new Set(after), 'no answer on the way').toEqual(new Set([answered]));
      vi.advanceTimersByTime(650);
      expect(told()).toBe('2024-03-02');
      document.body.replaceChildren();
    }
  });

  it('answers a date chosen with a pointer 900 ms after it where digits came before, and at once in a new visit', () => {
    open();
    typed([['3', '2021-03-05']]);
    vi.advanceTimersByTime(5000);
    click();
    give('2021-07-01');
    expect(told()).toBe('2021-03-05');
    vi.advanceTimersByTime(900);
    expect(told()).toBe('2021-07-01');
    input().blur();
    input().focus();
    click();
    give('2021-07-02');
    expect(told()).toBe('2021-07-02');
  });

  it('still counts as typing over the keys that only move', () => {
    open();
    input().focus();
    for (const key of ['Tab', 'Shift', 'ArrowLeft', 'ArrowRight', '/', '.', '-']) {
      give('2021-03-05', '3');
      give('2021-03-02', key);
      expect(told(), key).toBe(EXAMPLE);
    }
  });

  it('puts a sentence in once, and the state of the field with it, whatever the browser sends after', () => {
    open();
    const seen = new MutationObserver(() => {});
    seen.observe(at('#tried-none'), { childList: true, characterData: true, subtree: true });
    seen.observe(input(), { attributeFilter: ['aria-invalid', 'aria-describedby'] });
    const changes = () => seen.takeRecords().map(({ attributeName }) => attributeName ?? 'sentence');
    const visit = () => {
      input().focus();
      input().blur();
    };
    const all = ['aria-describedby', 'aria-invalid', 'sentence'];
    visit();
    expect(changes(), 'a visit to the example').toEqual([]);
    for (const date of ['2027-01-01', '2009-01-02', '']) {
      input().focus();
      give('2015-11-30');
      changes();
      give(date);
      // No date waits for the next digit, or for who leaves.
      input().blur();
      expect(changes().toSorted(), `"${date}": input, change and blur`).toEqual(all);
      visit();
      give(date);
      expect(changes(), `"${date}": a visit, and the same again`).toEqual([]);
    }
    give('2015-11-30');
    visit();
    expect(changes().toSorted(), 'a date with an answer').toEqual(all);
  });

  it('says it at once to who leaves the field', () => {
    open();
    input().focus();
    give('0202-05-05', '2');
    expect(told()).toBe(EXAMPLE);
    input().blur();
    expect(told()).toBe(SAID.en.empty);
  });

  it('no longer calls the answer an example on paper, until it is the example’s again', () => {
    open();
    const own = () => at('[data-tried]').hasAttribute('data-own');
    give('2015-11-30');
    expect(own()).toBe(true);
    give(EXAMPLE);
    expect(own()).toBe(false);
    // A value that has no answer leaves the last one on paper, and the line that is true of it.
    for (const none of ['', '2027-01-01', '2009-01-02']) {
      give(none);
      expect(own(), `"${none}" after the example`).toBe(false);
    }
    give('2015-11-30');
    give('');
    expect([own(), at('[data-bought]').dataset.bought]).toEqual([true, '2015-11-30']);
  });

  it('counts the last answer to a new day under a sentence too, and its rule with it, for paper', () => {
    const count = open();
    give('2026-01-01');
    give('');
    count(day('2027-01-02'));
    expect(told()).toBe(SAID.en.empty);
    expect(at('[data-rule-line="past"]').hidden).toBe(false);
    expect(at('[data-rule-line="ahead"]').hidden).toBe(true);
  });

  it('measures the room of the answer and of the rule again when the fonts come, unless a text has changed', async () => {
    let natural = 0;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: 300, height: Math.max(natural, Number(this.style.minHeight.replace('px', ''))) } as DOMRect;
    });
    const rooms = () => ['[data-room]', '[data-rule-day]'].map((place) => at(place).style.minHeight);
    for (const changed of [false, true]) {
      let resolve = () => {};
      const promise = new Promise<void>((done) => {
        resolve = done;
      });
      Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: promise } });
      natural = 330;
      open();
      expect(rooms()).toEqual(['330px', '330px']);
      if (changed) give('2026-06-01');
      natural = 300;
      resolve();
      await promise;
      expect(rooms(), changed ? 'after a change' : 'at a start').toEqual(Array(2).fill(changed ? '330px' : '300px'));
    }
  });

  it('reads out the day of the rule and not its long sentence', () => {
    open();
    expect([...document.querySelectorAll('[aria-live]')]).toEqual([
      at('[data-bought] > :first-child'),
      at('[data-rule-day]'),
    ]);
    give('2026-06-01');
    expect(at('[data-rule-day]').dataset.ruleDay).toBe('2027-06-01');
  });
});
