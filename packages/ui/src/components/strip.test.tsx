// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AmountsHidden } from './amount';
import { Strip } from './strip';

// jsdom measures nothing and has no canvas and no ResizeObserver, and the app's screens are tested in it.

afterEach(cleanup);

const WORDS = { sum: '€50', day: '3 Jan', coin: 'Ether' };
const OPEN = 'Open this purchase';

type Said = { words?: typeof WORDS | undefined; onShow?: (id: string | null) => void };

const strip = (raised = '', bare = false, { words, onShow = () => {} }: Said = {}) => (
  <Strip
    stripes={[
      {
        id: 'a',
        year: 2025,
        years: 1,
        share: 0.5,
        name: () => 'Bitcoin',
        href: '#a',
        open: OPEN,
        ...(words && { words }),
      },
      {
        id: 'b',
        year: 2026,
        years: 0,
        share: 0.5,
        name: () => 'Ether',
        href: '#b',
        open: OPEN,
        ...(words && { words }),
      },
    ]}
    label="Your purchases, oldest first"
    line={<p>A stripe for each purchase: wider for more money, deeper for longer held.</p>}
    raised={raised}
    bare={bare}
    onShow={onShow}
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

  it('says the look of its links once, on their list, since a page can hold hundreds', () => {
    const { container } = render(strip());
    const links = [...container.querySelectorAll('[data-slot="strip-list"] a')];
    expect(links.map((link) => link.getAttribute('class'))).toEqual([null, null]);
  });

  it('has its one Tab stop on the stripe that always stands taller, else on the newest', () => {
    const stops = (page: ReturnType<typeof strip>) => {
      const server = document.createElement('div');
      server.innerHTML = renderToString(page);
      const { container, unmount } = render(page);
      const both = [server, container].map((at) => [...at.querySelectorAll('a')].map(({ tabIndex }) => tabIndex));
      unmount();
      return both;
    };
    const [onFirst, onNewest] = [
      [0, -1],
      [-1, 0],
    ];
    expect(stops(strip('a'))).toEqual([onFirst, onFirst]);
    expect(stops(strip())).toEqual([onNewest, onNewest]);
    expect(stops(strip('gone'))).toEqual([onNewest, onNewest]);
  });

  it('is words while it is plain, with no button and no Tab stop', () => {
    const page = document.createElement('div');
    page.innerHTML = renderToString(
      <Strip
        plain
        stripes={['a', 'b'].map((id) => ({ id, year: 2026, years: 0, share: 1, name: () => `Bitcoin ${id}` }))}
        label="The sample’s purchases, oldest first"
        line={<p />}
        raised="a"
      />,
    );
    expect([...page.querySelectorAll('ol > li')].map(({ innerHTML }) => innerHTML)).toEqual([
      '<span>Bitcoin a</span>',
      '<span>Bitcoin b</span>',
    ]);
    expect(page.querySelector('button, a, [tabindex]')).toBeNull();
  });

  it('has a row of years, and none when it is bare', () => {
    const { container, rerender } = render(strip());
    expect([...container.querySelectorAll('text')].map((name) => name.textContent)).toEqual(['2025', '2026']);
    rerender(strip('', true));
    expect(container.querySelectorAll('text')).toHaveLength(0);
  });

  it('says what each purchase is, and no year below', () => {
    const { container } = render(strip('', false, { words: WORDS }));
    const said = [...container.querySelectorAll('text')].map((name) => name.textContent);
    expect(said).toEqual(['€50', '3 Jan', 'Ether', '€50', '3 Jan', 'Ether']);
    expect(container.querySelectorAll('svg:not([data-slot="strip-veil"])')).toHaveLength(1);
  });

  it('raises the words of the raised stripe, and no others', () => {
    const { container, rerender } = render(strip('b', false, { words: WORDS }));
    const up = () =>
      [...container.querySelectorAll('[data-words][data-up]')].map((at) => at.getAttribute('data-words'));
    expect(up()).toEqual(['1']);
    rerender(strip('gone', false, { words: WORDS }));
    expect(up()).toEqual([]);
  });

  it('leaves one stripe’s words up when a redraw takes them away or brings them back', () => {
    const { container, rerender } = render(strip('b', false, { words: WORDS }));
    const up = () =>
      [...container.querySelectorAll('[data-words][data-up]')].map((at) => at.getAttribute('data-words'));
    act(() => screen.getByRole('link', { name: 'Bitcoin' }).focus());
    expect(up()).toEqual(['0']);
    rerender(strip('b'));
    expect(up()).toEqual([]);
    rerender(strip('b', false, { words: WORDS }));
    expect(up()).toEqual(['0']);
    // At rest again it is the one that always stands taller, also when that is another by now.
    rerender(strip('a', false, { words: WORDS }));
    act(() => screen.getByRole('link', { name: 'Ether' }).focus());
    expect(up()).toEqual(['1']);
    act(() =>
      screen
        .getByRole('link', { name: 'Ether' })
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    );
    expect(up()).toEqual(['0']);
  });

  it('holds no figure of an amount while amounts are hidden, on the server either', () => {
    const page = (
      <AmountsHidden hidden word="hidden">
        {strip('', false, { words: { ...WORDS, sum: '€98765' } })}
      </AmountsHidden>
    );
    const { container } = render(page);
    for (const html of [container.innerHTML, renderToString(page)]) {
      expect(html).toContain('Ether');
      expect(html).not.toMatch(/€|98765/);
    }
  });

  it('names no list while there is no purchase', () => {
    render(<Strip stripes={[]} label="Your purchases, oldest first" line={<p />} />);
    expect(screen.queryByRole('list')).toBeNull();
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

  it('names what is raised, opens it from the line, and rests on what always stands taller', () => {
    const onShow = vi.fn();
    const group = () => document.querySelector('[data-slot="strip-raised"]');
    const shade = () => group()?.lastElementChild?.getAttribute('class');
    const { rerender } = render(strip('b', false, { onShow }));
    expect([shade(), screen.queryByText(OPEN)]).toEqual(['fill-age-0', null]);

    act(() => screen.getByRole('link', { name: 'Bitcoin' }).focus());
    expect(shade()).toBe('fill-age-1');
    expect(screen.getByText(OPEN).getAttribute('href')).toBe('#a');
    // A stripe raised by somebody stays when the page draws the strip again.
    rerender(strip('gone', false, { onShow }));
    expect(shade()).toBe('fill-age-1');

    act(() =>
      screen
        .getByRole('link', { name: 'Bitcoin' })
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    );
    expect(group()?.hasAttribute('data-up')).toBe(false);
    expect(screen.queryByText(OPEN)).toBeNull();
    expect(onShow.mock.calls).toEqual([['a'], [null]]);
  });
});
