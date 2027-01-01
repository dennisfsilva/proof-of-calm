// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Said, startReadout } from './readout';

// One place for the words of two pictures (docs/UX.md §3). jsdom shows no style, so what shows is read from the class.

beforeEach(() => {
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise(() => {}) } });
});

const line = (words: string) => `<div data-line="one">${words}</div>`;

function page() {
  const place = document.createElement('div');
  place.innerHTML = `<div data-rest="">at rest</div>
    <div data-said="stripe" class="invisible">${line('')}</div><div data-said="day" class="invisible">${line('')}</div>`;
  const shown = () =>
    [...place.children].filter((cell) => !cell.classList.contains('invisible')).map(({ textContent }) => textContent);
  return { place, shown };
}

const said = (name: string): Said => {
  const sentence = document.createElement('div');
  sentence.innerHTML = line('read: <b data-fill="name"></b>');
  return { sentence, fill: { name } };
};

/** A picture as `scriptStrip` and `scriptWorth` are: put to rest it says so once, if something was read. */
function picture(place: HTMLElement, kind: 'stripe' | 'day') {
  const rest = vi.fn(() => show(null));
  const say = startReadout(place, kind, rest);
  let isRead = false;
  const show = (name: string | null) => {
    if (name === null && !isRead) return;
    isRead = name !== null;
    say(name === null ? null : said(name));
  };
  return { show, rest };
}

describe('the readout of two pictures', () => {
  it('shows what one picture says, in the cell of its kind, and then the text at rest', () => {
    const { place, shown } = page();
    const day = picture(place, 'day');
    expect(shown()).toEqual(['at rest']);
    day.show('a day');
    expect(shown()).toEqual(['read: a day']);
    expect(place.querySelector('[data-said="day"]')?.textContent).toBe('read: a day');
    day.show('another');
    expect(shown()).toEqual(['read: another']);
    day.show(null);
    expect(shown()).toEqual(['at rest']);
    expect(day.rest).not.toHaveBeenCalled();
  });

  for (const [one, other] of [
    ['stripe', 'day'],
    ['day', 'stripe'],
  ] as const)
    it(`lets one picture speak at a time: a ${one}, then a ${other}`, () => {
      const { place, shown } = page();
      const [first, second] = [picture(place, one), picture(place, other)];
      first.show('the first');
      second.show('the second');
      expect(first.rest).toHaveBeenCalledTimes(1);
      expect(shown()).toEqual(['read: the second']);
      // Nobody gets the place back, and the first speaks again as soon as it is read anew.
      second.show(null);
      expect(shown()).toEqual(['at rest']);
      first.show('the first again');
      expect(shown()).toEqual(['read: the first again']);
      expect(second.rest).not.toHaveBeenCalled();
    });

  it('holds one room for both pictures, as tall as the tallest words so far', () => {
    const { place, shown } = page();
    // As tall as what shows has letters, and never less than the room that is held.
    place.getBoundingClientRect = () =>
      new DOMRect(0, 0, 300, Math.max(shown().join('').length, Number(place.style.minHeight.replace('px', ''))));
    const listens = vi.spyOn(window, 'addEventListener');
    const [stripe, day] = [picture(place, 'stripe'), picture(place, 'day')];
    day.show('a long name');
    expect(place.style.minHeight).toBe('17px');
    stripe.show('an even longer name');
    expect(place.style.minHeight).toBe('25px');
    stripe.show(null);
    expect(place.style.minHeight).toBe('25px');
    expect(listens.mock.calls.filter(([name]) => name === 'resize')).toHaveLength(1);
  });

  it('is not put to rest by a picture that speaks no more', () => {
    const { place, shown } = page();
    // One that is slow to say that it rests.
    const late = startReadout(place, 'stripe', () => {});
    const say = startReadout(place, 'day', () => {});
    late(said('a stripe'));
    say(said('a day'));
    late(null);
    expect(shown()).toEqual(['read: a day']);
  });

  it('tells the picture that follows which day is read, and when none is any more', () => {
    const { place } = page();
    const follow = vi.fn();
    const stripe = startReadout(place, 'stripe', () => {}, follow);
    const day = startReadout(place, 'day', () => {});
    day({ ...said('a day'), day: 20_000 });
    day({ ...said('another'), day: 20_001 });
    stripe(said('a stripe'));
    // The day that the stripe has silenced says so late, and lifts nothing a second time.
    day(null);
    day({ ...said('a day'), day: 20_000 });
    day(null);
    expect(follow.mock.calls).toEqual([[20_000], [20_001], [null], [20_000], [null]]);
  });

  it('refuses a page without the cell for what is read', () => {
    const { place } = page();
    place.querySelector('[data-said="day"]')?.remove();
    expect(() => startReadout(place, 'day', () => {})).toThrow('no place');
  });
});
