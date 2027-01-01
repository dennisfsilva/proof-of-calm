// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchPicture, watchPrinted } from './picture-measure';
import { measureStrip } from './strip-measure';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, 'fonts');
});

describe('measureStrip', () => {
  it('takes whole dots from 1 to 3, and nothing without a width', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const strip = document.createElement('div');
    expect(measureStrip(strip)).toBeNull();
    strip.style.width = '390px';
    document.body.append(strip);
    const dots = [0.8, 1, 1.5, 2.6, 4].map((ratio) => {
      vi.stubGlobal('devicePixelRatio', ratio);
      return measureStrip(strip)?.box.dots;
    });
    strip.remove();
    expect(dots).toEqual([1, 1, 2, 3, 3]);
  });
});

describe('watchPrinted', () => {
  /** What is drawn when the browser tells these, each with the width that the page has then. */
  function drawnAt(told: readonly (readonly ['beforeprint' | 'afterprint' | 'asked', number])[]) {
    const fonts = Object.assign(new EventTarget(), { ready: new Promise(() => {}) });
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    const width = vi.spyOn(document.documentElement, 'getBoundingClientRect');
    const drawn: string[] = [];
    const end = watchPrinted(
      document.body,
      () => drawn.push(`for ${document.documentElement.getBoundingClientRect().width}`),
      () => drawn.push('for any'),
    );
    const tell = () => {
      for (const [type, page] of told) {
        width.mockReturnValue(new DOMRect(0, 0, page, 0));
        if (type === 'asked') fonts.dispatchEvent(new Event('loadingdone'));
        else window.dispatchEvent(new Event(type));
      }
    };
    tell();
    end();
    const all = [...drawn];
    tell();
    expect(drawn, 'nothing once it has ended').toEqual(all);
    return all;
  }

  it('draws for any width before paper, and measures again only on a page of another width, or after it', () => {
    const firefox = [
      ['beforeprint', 1280],
      ['asked', 1280],
      ['afterprint', 1280],
      ['asked', 1280],
    ] as const;
    expect(drawnAt(firefox)).toEqual(['for any', 'for 1280', 'for 1280']);
    const chromium = [
      ['beforeprint', 1280],
      ['asked', 718],
      ['asked', 1280],
      ['afterprint', 1280],
    ] as const;
    expect(drawnAt(chromium)).toEqual(['for any', 'for 718', 'for 1280', 'for 1280']);
  });
});

describe('watchPicture', () => {
  it('asks for a new picture when a typeface arrives, and no more once it has ended', async () => {
    const fonts = Object.assign(new EventTarget(), { ready: Promise.resolve() });
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    const redraw = vi.fn();
    const end = watchPicture(document.body, redraw);
    await fonts.ready;
    expect(redraw).toHaveBeenCalledTimes(1);
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(redraw).toHaveBeenCalledTimes(2);

    end();
    fonts.dispatchEvent(new Event('loadingdone'));
    watchPicture(document.body, redraw)();
    await fonts.ready;
    expect(redraw).toHaveBeenCalledTimes(2);
  });

  it('asks for one when the dots per pixel change and for paper, each time, and leaves nothing listening', () => {
    // As a browser answers: a query tells only when its own answer changes.
    let now = { dots: 1, print: false };
    const queries: { answer: (at: typeof now) => boolean; target: EventTarget }[] = [];
    vi.stubGlobal('matchMedia', (query: string) => {
      const target = new EventTarget();
      const [, min] = /^\(min-resolution: ([\d.]+)dppx\)$/.exec(query) ?? [];
      if (min === undefined && query !== 'print') throw new Error(`a question no browser was asked before: ${query}`);
      queries.push({ answer: ({ dots, print }) => (min === undefined ? print : dots >= Number(min)), target });
      return target;
    });
    const move = (to: Partial<typeof now>) => {
      const from = now;
      now = { ...now, ...to };
      for (const { answer, target } of queries)
        if (answer(from) !== answer(now)) target.dispatchEvent(new Event('change'));
    };
    const redraw = vi.fn();
    const end = watchPicture(document.body, redraw);
    const callsAfter = (to: Partial<typeof now>) => {
      move(to);
      return redraw.mock.calls.length;
    };
    expect([2, 3, 2, 1, 1.25].map((dots) => callsAfter({ dots }))).toEqual([1, 2, 3, 4, 4]);
    expect([true, false].map((print) => callsAfter({ print }))).toEqual([5, 6]);

    end();
    move({ dots: 3, print: true });
    expect(redraw).toHaveBeenCalledTimes(6);
  });
});
