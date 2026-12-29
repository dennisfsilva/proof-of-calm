// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { measureStrip, watchStrip } from './strip-measure';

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

describe('watchStrip', () => {
  it('asks for a new picture when a typeface arrives, and no more once it has ended', async () => {
    const fonts = Object.assign(new EventTarget(), { ready: Promise.resolve() });
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    const redraw = vi.fn();
    const end = watchStrip(document.body, redraw);
    await fonts.ready;
    expect(redraw).toHaveBeenCalledTimes(1);
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(redraw).toHaveBeenCalledTimes(2);

    end();
    fonts.dispatchEvent(new Event('loadingdone'));
    watchStrip(document.body, redraw)();
    await fonts.ready;
    expect(redraw).toHaveBeenCalledTimes(2);
  });
});
