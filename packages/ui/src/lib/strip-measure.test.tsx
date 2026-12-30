// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchPicture } from './picture-measure';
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

  it('asks for one when the dots per pixel change, each time, and leaves nothing listening', () => {
    // As a browser answers: a query tells only when its own answer changes.
    let ratio = 1;
    const queries: { min: number; target: EventTarget }[] = [];
    vi.stubGlobal('matchMedia', (query: string) => {
      const target = new EventTarget();
      queries.push({ min: Number(/^\(min-resolution: ([\d.]+)dppx\)$/.exec(query)?.[1]), target });
      return target;
    });
    const move = (to: number) => {
      const from = ratio;
      ratio = to;
      for (const { min, target } of queries) if (from >= min !== to >= min) target.dispatchEvent(new Event('change'));
    };
    const redraw = vi.fn();
    const end = watchPicture(document.body, redraw);
    const calls = [2, 3, 2, 1, 1.25].map((to) => {
      move(to);
      return redraw.mock.calls.length;
    });
    expect(calls).toEqual([1, 2, 3, 4, 4]);

    end();
    move(3);
    expect(redraw).toHaveBeenCalledTimes(4);
  });
});
