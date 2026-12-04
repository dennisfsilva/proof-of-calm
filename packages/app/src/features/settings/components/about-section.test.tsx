// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../../lib/i18n';
import settings from '../../../messages/en/settings.json';
import { AboutSection } from './about-section';

afterEach(cleanup);

describe('AboutSection', () => {
  // The legal row has onboarding's look and rules: an item is one inline-block box holding its link and, but for
  // the last, its dot glued by a no-break space; the items are joined by a plain space. So an item that does not fit
  // moves to the next line whole, only an item wider than the line wraps inside its own box, and no line starts
  // with a dot.
  it('wraps the legal row between whole items, each a link with its dot glued after it', () => {
    render(
      <I18nProvider messages={{ settings }}>
        <AboutSection />
      </I18nProvider>,
    );
    const row = within(screen.getByRole('region', { name: 'About' })).getByRole('navigation');
    const links = within(row).getAllByRole('link');
    expect(links).toHaveLength(4);
    const line = links[0]?.parentElement?.parentElement;
    const nodes = [...(line?.childNodes ?? [])];
    expect(nodes).toHaveLength(7);
    nodes.forEach((node, index) => {
      if (index % 2 === 1) {
        expect(node.nodeType).toBe(Node.TEXT_NODE);
        expect(node.textContent).toBe(' ');
        return;
      }
      const item = node as HTMLElement;
      expect(item.tagName).toBe('SPAN');
      expect(item.className.split(' ')).toContain('inline-block');
      const link = links[index / 2];
      expect(item.firstChild).toBe(link);
      expect(link?.className.split(' ')).not.toContain('whitespace-nowrap');
      const rest = [...item.childNodes].slice(1).map((child) => child.textContent);
      expect(rest).toEqual(index === nodes.length - 1 ? [] : ['\u00a0·']);
    });
  });
});
