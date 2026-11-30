// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider, type UiLanguage } from '../../../lib/i18n';
import planDe from '../../../messages/de/plan.json';
import plan from '../../../messages/en/plan.json';
import planPt from '../../../messages/pt-PT/plan.json';
import { CoinRule } from './coin-rule';

// The rule the coin list follows (ADR-0052, "Missing a coin?"): a disclosure whose trigger says what tapping it does,
// `Show the rule` while closed and `Hide the rule` while open, as the coin picker's list of coins does.

afterEach(cleanup);

const MESSAGES = { en: plan, de: planDe, 'pt-PT': planPt } as const;

function mount(locale: UiLanguage = 'en') {
  render(
    <I18nProvider locale={locale} messages={{ plan: MESSAGES[locale] }}>
      <CoinRule query="FLOW" requestAddress={null} reviewed={null} />
    </I18nProvider>,
  );
}

describe('CoinRule', () => {
  it('reads Show the rule while closed and Hide the rule, expanded, once opened', () => {
    mount();
    const trigger = screen.getByRole('button', { name: 'Show the rule' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    expect(screen.queryByRole('button', { name: 'Show the rule' })).toBeNull();
    const open = screen.getByRole('button', { name: 'Hide the rule' });
    expect(open.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/^The list holds about 100 crypto-assets/u)).toBeDefined();
    fireEvent.click(open);
    expect(screen.getByRole('button', { name: 'Show the rule' }).getAttribute('aria-expanded')).toBe('false');
  });

  it.each([
    ['de', 'Regel anzeigen', 'Regel ausblenden'],
    ['pt-PT', 'Mostrar a regra', 'Ocultar a regra'],
  ] as const)('words the open trigger in %s as the list of coins does', (locale, show, hide) => {
    mount(locale);
    fireEvent.click(screen.getByRole('button', { name: show }));
    expect(screen.getByRole('button', { name: hide }).getAttribute('aria-expanded')).toBe('true');
  });
});
