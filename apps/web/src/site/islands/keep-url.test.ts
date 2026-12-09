import { describe, expect, it, vi } from 'vitest';
import { keptUrl } from './keep-url';

// The keep page's download URL (.claude/rules/record-page.md; docs/ROADMAP.md M3 Done when 8): on an iPhone Safari asks
// whether to download and reads the Blob URL only after the person answers, so no timer revokes it. The current
// file's URL stays until the next press makes a new one or the page is left.

function fakeUrls() {
  let made = 0;
  return {
    createObjectURL: vi.fn((_blob: Blob) => {
      made += 1;
      return `blob:file-${made}`;
    }),
    revokeObjectURL: vi.fn((_url: string) => undefined),
  };
}
const blob = () => new Blob(['{}'], { type: 'application/json' });

describe('keptUrl', () => {
  it('keeps the press’s URL: nothing is revoked after the press, even once every timer has run', () => {
    vi.useFakeTimers();
    try {
      const urls = fakeUrls();
      const url = keptUrl(urls, new EventTarget());
      expect(url.make(blob())).toBe('blob:file-1');
      vi.runAllTimers();
      expect(urls.revokeObjectURL).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('revokes the previous URL when the next press makes a new one, and only that one', () => {
    const urls = fakeUrls();
    const url = keptUrl(urls, new EventTarget());
    url.make(blob());
    expect(url.make(blob())).toBe('blob:file-2');
    expect(urls.revokeObjectURL.mock.calls).toEqual([['blob:file-1']]);
  });

  it('revokes the current URL once when the page is left', () => {
    const urls = fakeUrls();
    const page = new EventTarget();
    const url = keptUrl(urls, page);
    url.make(blob());
    url.make(blob());
    page.dispatchEvent(new Event('pagehide'));
    page.dispatchEvent(new Event('pagehide'));
    expect(urls.revokeObjectURL.mock.calls).toEqual([['blob:file-1'], ['blob:file-2']]);
  });

  it('revokes nothing when the page is left before any press', () => {
    const urls = fakeUrls();
    const page = new EventTarget();
    keptUrl(urls, page);
    page.dispatchEvent(new Event('pagehide'));
    expect(urls.revokeObjectURL).not.toHaveBeenCalled();
  });
});
