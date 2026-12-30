// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { AmountsHidden } from './amount';
import { Strip } from './strip';

// jsdom measures nothing and has no canvas and no ResizeObserver, and the app's screens are tested in it.

afterEach(cleanup);

const WORDS = { sum: '€50', day: '3 Jan', coin: 'Ether' };

const strip = (raised = '', bare = false, words?: typeof WORDS) => (
  <Strip
    stripes={[
      { id: 'a', year: 2025, years: 1, share: 0.5, ...(words && { words }) },
      { id: 'b', year: 2026, years: 0, share: 0.5, ...(words && { words }) },
    ]}
    line={<p>A stripe for each purchase: wider for more money, deeper for longer held.</p>}
    raised={raised}
    bare={bare}
  />
);

describe('Strip without a browser’s measures', () => {
  it('keeps the server’s picture, and ends without an error', () => {
    const { container, unmount } = render(strip());
    const server = document.createElement('div');
    server.innerHTML = renderToString(strip());
    expect(container.innerHTML).toBe(server.innerHTML);
    expect(container.querySelector('rect')?.getAttribute('width')).toMatch(/%$/);
    unmount();
  });

  it('has a row of years, and none when it is bare', () => {
    const { container, rerender } = render(strip());
    expect([...container.querySelectorAll('text')].map((name) => name.textContent)).toEqual(['2025', '2026']);
    rerender(strip('', true));
    expect(container.querySelectorAll('text')).toHaveLength(0);
  });

  it('says what each purchase is, and no year below', () => {
    const { container } = render(strip('', false, WORDS));
    const said = [...container.querySelectorAll('text')].map((name) => name.textContent);
    expect(said).toEqual(['€50', '3 Jan', 'Ether', '€50', '3 Jan', 'Ether']);
    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });

  it('raises the words of the raised stripe, and no others', () => {
    const { container, rerender } = render(strip('b', false, WORDS));
    const up = () =>
      [...container.querySelectorAll('[data-words][data-up]')].map((at) => at.getAttribute('data-words'));
    expect(up()).toEqual(['1']);
    rerender(strip('gone', false, WORDS));
    expect(up()).toEqual([]);
  });

  it('holds no figure of an amount while amounts are hidden, on the server either', () => {
    const page = (
      <AmountsHidden hidden word="hidden">
        {strip('', false, { ...WORDS, sum: '€98765' })}
      </AmountsHidden>
    );
    const { container } = render(page);
    for (const html of [container.innerHTML, renderToString(page)]) {
      expect(html).toContain('Ether');
      expect(html).not.toMatch(/€|98765/);
    }
  });

  it('holds the raised stripe’s two bars while none is raised, so that a script can raise one', () => {
    const group = () => document.querySelector('[data-slot="strip-raised"]');
    const { rerender } = render(strip());
    const bars = [...(group()?.querySelectorAll('rect') ?? [])];
    expect(bars).toHaveLength(2);
    expect(group()?.hasAttribute('data-up')).toBe(false);

    rerender(strip('b'));
    expect([...(group()?.querySelectorAll('rect') ?? [])]).toEqual(bars);
    expect(group()?.hasAttribute('data-up')).toBe(true);

    rerender(strip('gone'));
    expect(group()?.hasAttribute('data-up')).toBe(false);
  });
});
