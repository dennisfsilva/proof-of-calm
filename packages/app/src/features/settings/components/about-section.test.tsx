// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../../lib/i18n';
import settings from '../../../messages/en/settings.json';
import { AboutSection } from './about-section';

afterEach(cleanup);

describe('AboutSection', () => {
  // The legal row has onboarding's look and rules: each label stays whole, and the row breaks only after a
  // separator's dot, never before it, so no line starts with the dot.
  it('keeps each legal label on one line and breaks the row only after a middle dot', () => {
    render(
      <I18nProvider messages={{ settings }}>
        <AboutSection />
      </I18nProvider>,
    );
    const row = within(screen.getByRole('region', { name: 'About' })).getByRole('navigation');
    const links = within(row).getAllByRole('link');
    expect(links).toHaveLength(4);
    for (const link of links) expect(link.className.split(' ')).toContain('whitespace-nowrap');
    const line = links[0]?.parentElement;
    const separators = [...(line?.childNodes ?? [])].filter((node) => node.nodeType === Node.TEXT_NODE);
    expect(separators.map((node) => node.textContent)).toEqual(Array(3).fill('\u00a0· '));
  });
});
