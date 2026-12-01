// @vitest-environment jsdom
import type { Coin, CoinId, Plan } from '@proofofcalm/core';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { userEvent } from 'storybook/test';
import { afterEach, describe, expect, it } from 'vitest';
import { createNumberInput } from '../../../lib/format';
import { I18nProvider, type UiLanguage } from '../../../lib/i18n';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import planDe from '../../../messages/de/plan.json';
import errors from '../../../messages/en/errors.json';
import plan from '../../../messages/en/plan.json';
import planPt from '../../../messages/pt-PT/plan.json';
import { type CoinSplitValue, coinSplit, MAX_COINS } from '../lib/split';
import { CoinEditor } from './coin-editor';

// The coin editor as a host holds it: the value in state, the issues from coinSplit in en-GB. Adding a
// coin offers only the catalogue's coins not in the plan, found by the search field or under Show all
// (ADR-0052, "The picker"); the sum message sits on the split.

afterEach(cleanup);

const thePlan = fixtureSnapshot().plan as Plan;
const [BTC, ETH] = thePlan.coins as [Coin, Coin];
const SOL = { id: 'SOL', name: 'Solana', geckoId: 'solana', decimals: 4 } as Coin;
const english = createNumberInput('en-GB');
const shares = (entries: Record<string, string>) => entries as Record<CoinId, string>;
const SUM = 'Make the shares add up to 100 %.';

function Host({
  initial,
  catalogue,
  requestAddress,
  reviewed,
}: {
  initial: CoinSplitValue;
  catalogue: readonly Coin[];
  requestAddress?: string | undefined;
  reviewed?: string | null | undefined;
}) {
  const [value, setValue] = useState(initial);
  const result = coinSplit(thePlan, value, english);
  return (
    <CoinEditor
      value={value}
      catalogue={catalogue}
      issues={result.ok ? [] : result.error}
      onChange={setValue}
      {...(requestAddress === undefined ? {} : { requestAddress })}
      {...(reviewed === undefined ? {} : { reviewed })}
    />
  );
}

function mount(
  initial: CoinSplitValue = { coins: [BTC, ETH], shares: shares({ BTC: '70', ETH: '30' }) },
  catalogue: readonly Coin[] = [BTC, ETH, SOL],
  requestAddress?: string,
  { reviewed, messages = plan, locale }: { reviewed?: string | null; messages?: typeof plan; locale?: UiLanguage } = {},
) {
  render(
    <I18nProvider messages={{ plan: messages, errors }} {...(locale === undefined ? {} : { locale })}>
      <Host initial={initial} catalogue={catalogue} requestAddress={requestAddress} reviewed={reviewed} />
    </I18nProvider>,
  );
}

const coin = (ticker: string, name: string) => ({ ...SOL, id: ticker as CoinId, name });
// "bit" starts a word of Bitcoin, Bitcoin Cash and Bittensor, and sits inside Arbitrum and WhiteBIT Coin.
const FINDABLE = [
  coin('WBT', 'WhiteBIT Coin'),
  coin('TAO', 'Bittensor'),
  BTC,
  coin('ARB', 'Arbitrum'),
  coin('BCH', 'Bitcoin Cash'),
  coin('ECL', 'Éclair'),
  ETH,
];
const addButtons = () =>
  screen
    .queryAllByRole('button')
    .flatMap((button) => (button.textContent?.startsWith('Add ') ? [button.textContent] : []));
const search = () => screen.getByRole('searchbox', { name: 'Find a coin' });
const find = (text: string) => fireEvent.change(search(), { target: { value: text } });
const results = () => screen.getByRole('list', { name: 'Matching coins' });

const share = (coin: string) => screen.getByRole('textbox', { name: `${coin} share (%)` });
const type = (coin: string, text: string) => fireEvent.change(share(coin), { target: { value: text } });

describe('CoinEditor', () => {
  it('adds a coin found by the search, offering only the coins not in the plan', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) });
    find('sol');
    fireEvent.click(screen.getByRole('button', { name: 'Add Solana (SOL)' }));
    expect(share('Solana')).toHaveProperty('value', '');
    expect(document.activeElement).toBe(share('Solana'));
    expect(search()).toHaveProperty('value', '');
    expect(screen.queryByRole('button', { name: 'Add Solana (SOL)' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show 1 coin' }));
    expect(addButtons()).toEqual(['Add Ethereum (ETH)']);
  });

  it('keeps the list folded: no coin to add until a search or Show all, and Hide folds it again', () => {
    const catalogue = [BTC, coin('AAVE', 'Aave'), coin('ADA', 'Cardano'), coin('ARB', 'Arbitrum'), ETH, SOL];
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) }, catalogue);
    expect(addButtons()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 5 coins' }));
    // Alphabetical by name, never in the catalogue order.
    expect(addButtons()).toEqual([
      'Add Aave (AAVE)',
      'Add Arbitrum (ARB)',
      'Add Cardano (ADA)',
      'Add Ethereum (ETH)',
      'Add Solana (SOL)',
    ]);
    const hide = screen.getByRole('button', { name: 'Hide the list of coins' });
    expect(hide.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(hide);
    expect(addButtons()).toEqual([]);
    expect(screen.getByRole('button', { name: 'Show all 5 coins' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('finds a coin by a prefix of a word of its name or of its ticker, folded for case and accents', () => {
    mount({ coins: [ETH], shares: shares({ ETH: '100' }) }, FINDABLE);
    find('bit');
    expect(addButtons()).toEqual(['Add Bitcoin (BTC)', 'Add Bitcoin Cash (BCH)', 'Add Bittensor (TAO)']);
    find('btc');
    expect(addButtons()).toEqual(['Add Bitcoin (BTC)']);
    find('CASH');
    expect(addButtons()).toEqual(['Add Bitcoin Cash (BCH)']);
    find('ecl');
    expect(addButtons()).toEqual(['Add Éclair (ECL)']);
    find('Écl');
    expect(addButtons()).toEqual(['Add Éclair (ECL)']);
    find('  bitcoin c');
    expect(addButtons()).toEqual(['Add Bitcoin Cash (BCH)']);
  });

  it('shows no rank, price or percentage beside a coin', () => {
    mount({ coins: [ETH], shares: shares({ ETH: '100' }) }, FINDABLE);
    find('b');
    const lines = within(results())
      .getAllByRole('listitem')
      .map((item) => item.textContent ?? '');
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).not.toMatch(/[\d%€$#]/u);
  });

  it('says politely how many coins match, and names a chosen coin as a line', () => {
    mount({ coins: [BTC, ETH], shares: shares({ BTC: '70', ETH: '30' }) }, FINDABLE);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('');
    find('bit');
    expect(status.textContent).toBe('3 coins match.');
    expect(screen.getByText('Bitcoin (BTC) is in your plan.')).toBeDefined();
    expect(addButtons()).toEqual(['Add Bitcoin Cash (BCH)', 'Add Bittensor (TAO)']);
    find('eth');
    expect(status.textContent).toBe('1 coin matches.');
    expect(addButtons()).toEqual([]);
  });

  // Brand's rule (CONTENT-STYLE §1 rules 3 and 10): a coin whose name is exactly its ticker is named
  // once; every other coin keeps its ticker in brackets, a name that differs only in case too, so
  // that a common word such as Stable never reads as a sentence of its own.
  const STABLE = coin('STABLE', 'Stable');
  const SAME = [coin('XRP', 'XRP'), coin('SUI', 'Sui'), coin('BNB', 'BNB'), BTC, ETH, STABLE];

  it('names a coin once only when its name is exactly its ticker, on the button and the line', () => {
    const plan = shares({ ETH: '40', XRP: '30', STABLE: '30' });
    mount({ coins: [ETH, SAME[0] as Coin, STABLE], shares: plan }, SAME);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3 coins' }));
    expect(addButtons()).toEqual(['Add Bitcoin (BTC)', 'Add BNB', 'Add Sui (SUI)']);
    find('xrp');
    expect(screen.getByText('XRP is in your plan.')).toBeDefined();
    find('stable');
    expect(screen.getByText('Stable (STABLE) is in your plan.')).toBeDefined();
    find('eth');
    expect(screen.getByText('Ethereum (ETH) is in your plan.')).toBeDefined();
  });

  it.each([
    ['pt-PT', planPt, 'Mostrar as 2 moedas', ['Adicionar Bitcoin (BTC)', 'Adicionar BNB'], 'XRP está no seu plano.'],
    ['de', planDe, 'Alle 2 Coins anzeigen', ['Bitcoin (BTC) hinzufügen', 'BNB hinzufügen'], 'XRP ist in Ihrem Plan.'],
  ] as const)('names such a coin once in %s too', (locale, messages, show, buttons, line) => {
    const catalogue = [SAME[0] as Coin, SAME[2] as Coin, BTC, ETH];
    mount({ coins: [ETH, SAME[0] as Coin], shares: shares({ ETH: '50', XRP: '50' }) }, catalogue, undefined, {
      messages,
      locale,
    });
    fireEvent.click(screen.getByRole('button', { name: show }));
    const labels = screen.queryAllByRole('button').map((button) => button.textContent ?? '');
    for (const label of buttons) expect(labels).toContain(label);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'xrp' } });
    expect(screen.getByText(line)).toBeDefined();
  });

  it('says no coin matches, and shows the rule line under the results at all times', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) });
    expect(screen.getByText('Missing a coin? The list follows one rule.')).toBeDefined();
    find('xmr');
    expect(screen.getByRole('status').textContent).toBe('No coin in the list matches “xmr”.');
    expect(screen.getByText('Missing a coin? The list follows one rule.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Show the rule' }));
    expect(screen.getByText(/^The list holds about 100 crypto-assets/u)).toBeDefined();
  });

  it('names the results list apart from the search field', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) });
    find('sol');
    expect(results()).toBeDefined();
    expect(search()).toBeDefined();
    expect(screen.queryByRole('list', { name: 'Find a coin' })).toBeNull();
  });

  it('names the typed results Matching coins and the unfolded list Coins to add', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) });
    fireEvent.click(screen.getByRole('button', { name: 'Show all 2 coins' }));
    expect(screen.getByRole('list', { name: 'Coins to add' })).toBeDefined();
    expect(screen.queryByRole('list', { name: 'Matching coins' })).toBeNull();
    find('sol');
    expect(screen.getByRole('list', { name: 'Matching coins' })).toBeDefined();
    expect(screen.queryByRole('list', { name: 'Coins to add' })).toBeNull();
  });

  // CONTENT-STYLE §1 rule 1: a rule carries its date, once the list has had a review.
  it('dates the quarterly review once the list has had one, and keeps it undated before', () => {
    const rule = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Show the rule' }));
      return screen.getByText(/^The list holds about 100 crypto-assets/u).textContent;
    };
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) }, undefined, undefined, { reviewed: '2027-01-05' });
    expect(rule()).toMatch(/left out\. The list is reviewed every quarter, most recently on 5\sJan\s2027\.$/u);
    cleanup();
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) }, undefined, undefined, { reviewed: null });
    expect(rule()).toMatch(/left out\. The list is reviewed every quarter\.$/u);
  });

  it('dates the review in German too', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) }, undefined, undefined, {
      reviewed: '2027-03-01',
      messages: planDe,
      locale: 'de',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Regel anzeigen' }));
    expect(screen.getByText(/^Die Liste umfasst/u).textContent).toMatch(
      /Die Liste wird jedes Quartal überprüft, zuletzt am 1\.\sMärz\s2027\.$/u,
    );
  });

  // LEGAL §6 question 4: Kraken and Bitstamp appear only as the source of the closes, never as a
  // market the reader could buy on; German writes Kryptowerte and überprüft (CONTENT-STYLE §10).
  it('names the exchanges in the rule only as the source of the closes, in every language', () => {
    expect(`${plan.coins.rule.text} ${plan.coins.rule.review}`).toBe(
      'The list holds about 100 crypto-assets, the largest by market value on CoinGecko. Each has daily ' +
        'closes in euros or US dollars from Kraken or Bitstamp, the source of the reference closes. ' +
        'Stablecoins and wrapped, bridged, or staked tokens are left out. The list is reviewed every quarter.',
    );
    for (const text of [plan.coins.rule.text, planPt.coins.rule.text, planDe.coins.rule.text]) {
      expect(text).toMatch(/Kraken/u);
      expect(text).not.toMatch(/market on|mercado em|Markt bei/iu);
    }
    expect(planDe.coins.rule.text).toMatch(/gestakte Kryptowerte/u);
    expect(planDe.coins.rule.text).not.toMatch(/Token|geprüft/u);
    expect(planDe.coins.rule.text).toMatch(
      /^Die Liste umfasst die etwa 100 nach Marktwert auf CoinGecko größten Kryptowerte\./u,
    );
    expect(planDe.coins.rule.review).toBe('Die Liste wird jedes Quartal überprüft.');
    expect(planDe.coins.rule.reviewed).toBe('Die Liste wird jedes Quartal überprüft, zuletzt am {date}.');
    expect(planPt.coins.rule.review).toBe('A lista é revista todos os trimestres.');
    expect(planPt.coins.rule.reviewed).toBe('A lista é revista todos os trimestres, a última vez a {date}.');
  });

  it('offers no email link while the request address is null', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) });
    find('xmr');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('with an address, links a mailto with the query as its subject and no body', () => {
    mount({ coins: [BTC], shares: shares({ BTC: '100' }) }, [BTC, ETH, SOL], 'coins@example.org');
    const link = () => screen.getByRole('link', { name: 'Ask for a coin by email (coins@example.org)' });
    expect(link().getAttribute('href')).toBe('mailto:coins@example.org?subject=Coin%20request');
    find('xmr & co');
    expect(link().getAttribute('href')).toBe('mailto:coins@example.org?subject=Coin%20request%3A%20xmr%20%26%20co');
  });

  it('at 20 coins offers no search and says the plan holds at most 20', () => {
    const coins = Array.from({ length: MAX_COINS }, (_, n) => coin(`C${n}`, `Coin ${n}`));
    const full = { coins, shares: shares(Object.fromEntries(coins.map((c) => [c.id, '5']))) };
    mount(full, [...coins, SOL]);
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(addButtons()).toEqual([]);
    expect(screen.getByText('A plan holds at most 20 coins.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Coin 0' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show all 2 coins' }));
    expect(addButtons()).toEqual(['Add Coin 0 (C0)', 'Add Solana (SOL)']);
    expect(screen.queryByText('A plan holds at most 20 coins.')).toBeNull();
  });

  it('shows the sum message on the split while the shares are off 100, and clears it when fixed', () => {
    mount();
    expect(screen.queryByText(SUM)).toBeNull();
    type('Ethereum', '20');
    const message = screen.getByText(SUM);
    // The sign never wraps from its number (docs/CONTENT-STYLE.md §4): the line holds a no-break space.
    expect(message.textContent).toBe('Make the shares add up to 100\u00a0%.');
    for (const coin of ['Bitcoin', 'Ethereum']) {
      expect(share(coin).getAttribute('aria-invalid')).toBe('true');
      expect(share(coin).getAttribute('aria-describedby')?.split(' ')).toContain(message.id);
    }
    expect(screen.getByRole('group', { name: 'Coins & split' }).getAttribute('aria-describedby')).toBe(message.id);
    type('Ethereum', '30');
    expect(screen.queryByText(SUM)).toBeNull();
    expect(share('Bitcoin').getAttribute('aria-invalid')).not.toBe('true');
  });

  it('shows the precision and reading messages on the share they belong to', () => {
    mount();
    type('Bitcoin', '69.99999');
    type('Ethereum', '30.00001');
    const precision = screen.getAllByText('Use at most 4 decimal places.');
    expect(precision).toHaveLength(2);
    expect(share('Bitcoin').getAttribute('aria-describedby')?.split(' ')).toContain(precision[0]?.id);
    type('Ethereum', 'thirty');
    expect(screen.getByText('Enter a number such as 1,234.56.')).toBeDefined();
    expect(share('Ethereum').getAttribute('aria-invalid')).toBe('true');
  });

  it('removes a coin and offers it again; the last coin cannot be removed', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Ethereum' }));
    expect(screen.queryByRole('textbox', { name: 'Ethereum share (%)' })).toBeNull();
    find('eth');
    expect(addButtons()).toEqual(['Add Ethereum (ETH)']);
    expect(screen.queryByRole('button', { name: 'Remove Bitcoin' })).toBeNull();
    expect(document.activeElement).toBe(share('Bitcoin'));
  });

  it('works with the keyboard only: Tab through the fields, Enter adds, Space removes', async () => {
    mount();
    // No timer between keys: each key otherwise waits on a setTimeout, which under parallel load queues behind
    // the worker's other work, where this test failed; the events and their order stay the same.
    const user = userEvent.setup({ document, delay: null });
    await user.tab();
    expect(document.activeElement).toBe(share('Bitcoin'));
    await user.keyboard('{Control>}a{/Control}50');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Bitcoin' }));
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(search());
    await user.keyboard('sol');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add Solana (SOL)' }));
    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(share('Solana'));
    await user.keyboard('20');
    expect(screen.queryByText(SUM)).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Solana' }));
    await user.keyboard(' ');
    expect(screen.queryByRole('textbox', { name: 'Solana share (%)' })).toBeNull();
    expect(screen.getByText(SUM)).toBeDefined();
  });
});

describe('CoinEditor notes', () => {
  const NOTE = 'No reference closes for Solana yet. Set its share to 0 to simulate the other coins.';
  const show = (notes?: Readonly<Partial<Record<CoinId, string>>>) =>
    render(
      <I18nProvider messages={{ plan, errors }}>
        <CoinEditor
          value={{ coins: [BTC, SOL], shares: shares({ BTC: '70', SOL: '30' }) }}
          catalogue={[BTC, SOL]}
          issues={[]}
          onChange={() => undefined}
          notes={notes}
        />
      </I18nProvider>,
    );
  const describedBy = (coin: string) => share(coin).getAttribute('aria-describedby')?.split(' ') ?? [];

  it("puts a host's line under the coin's row and names it in that share's description", () => {
    show({ [SOL.id]: NOTE });
    const note = screen.getByText(NOTE);
    expect(note.closest('li')).toBe(share('Solana').closest('li'));
    expect(describedBy('Solana')).toContain(note.id);
    expect(describedBy('Bitcoin')).not.toContain(note.id);
  });

  it('shows no line without notes', () => {
    show();
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(describedBy('Solana')).toEqual([]);
  });
});

// The simulator's line under each coin to add (EDUCATION §7, Form): the host words it; onboarding and Settings pass none.
describe('CoinEditor describe', () => {
  const DCR = coin('DCR', 'Decred');
  const lines: Record<string, string> = { BTC: 'Reference closes from 10 Sept 2013', DCR: 'No reference closes yet' };
  const show = (describe?: (coin: Coin) => string | undefined) => {
    render(
      <I18nProvider messages={{ plan, errors }}>
        <CoinEditor
          value={{ coins: [ETH], shares: shares({ ETH: '100' }) }}
          catalogue={[BTC, ETH, DCR, SOL]}
          issues={[]}
          onChange={() => undefined}
          {...(describe === undefined ? {} : { describe })}
        />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Show all/ }));
  };
  const add = (name: RegExp) => screen.getByRole('button', { name });
  const described = (name: RegExp) => add(name).getAttribute('aria-describedby');

  it('puts the host’s line under each coin’s add button as its accessible description', () => {
    show((entry) => lines[entry.id]);
    for (const [name, text] of [
      [/^Add Bitcoin/, 'Reference closes from 10 Sept 2013'],
      [/^Add Decred/, 'No reference closes yet'],
    ] as const) {
      const line = screen.getByText(text);
      expect(described(name)).toBe(line.id);
      expect(line.id).not.toBe('');
      expect(line.closest('li')).toBe(add(name).closest('li'));
    }
    expect(described(/^Add Solana/)).toBeNull();
  });

  it('shows no line and no description without describe', () => {
    show();
    expect(screen.queryByText('No reference closes yet')).toBeNull();
    for (const name of [/^Add Bitcoin/, /^Add Decred/, /^Add Solana/]) expect(described(name)).toBeNull();
  });
});

// DOMAIN §6: a coin the list does not hold under its ticker's id stays while the Log has its entries.
describe('CoinEditor, a plan coin under a ticker the list holds as another coin', () => {
  const LITENTRY = { id: 'LIT', name: 'Litentry', geckoId: 'litentry', decimals: 2 } as Coin;
  const LIGHTER = { id: 'LIT', name: 'Lighter', geckoId: 'lighter', decimals: 3 } as Coin;
  const show = (held: Coin, kept?: ReadonlySet<CoinId>) =>
    render(
      <I18nProvider messages={{ plan, errors }}>
        <CoinEditor
          value={{ coins: [BTC, held], shares: shares({ BTC: '100', LIT: '0' }) }}
          catalogue={[BTC, LIGHTER]}
          issues={[]}
          onChange={() => undefined}
          kept={kept}
        />
      </I18nProvider>,
    );

  it('shows no Remove for a kept coin, and Remove for the others', () => {
    show(LITENTRY, new Set(['LIT' as CoinId]));
    expect(screen.queryByRole('button', { name: 'Remove Litentry' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Bitcoin' })).toBeDefined();
  });

  it('offers Remove on every coin with nothing kept', () => {
    show(LITENTRY);
    expect(screen.getByRole('button', { name: 'Remove Litentry' })).toBeDefined();
  });

  it('says the listed coin cannot be added while the plan’s coin holds its ticker, by name or as another coin', () => {
    show(LITENTRY);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a coin' }), { target: { value: 'lit' } });
    expect(
      screen.getByText('Lighter (LIT) cannot be added while Litentry, which has the same ticker, is in your plan.'),
    ).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Add Lighter (LIT)' })).toBeNull();
    cleanup();
    show({ ...LITENTRY, name: 'Lighter' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a coin' }), { target: { value: 'lit' } });
    expect(
      screen.getByText('Lighter (LIT) cannot be added while another coin with the same ticker is in your plan.'),
    ).toBeDefined();
  });

  it('says the list’s own coin is in your plan', () => {
    show(LIGHTER);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a coin' }), { target: { value: 'lit' } });
    expect(screen.getByText('Lighter (LIT) is in your plan.')).toBeDefined();
  });
});

describe('CoinEditor with an empty split allowed', () => {
  function EmptyHost() {
    const [value, setValue] = useState<CoinSplitValue>({ coins: [BTC], shares: shares({ BTC: '100' }) });
    return <CoinEditor value={value} catalogue={[BTC, ETH]} issues={[]} onChange={setValue} allowEmpty />;
  }

  it('offers Remove on a sole coin, and removing it moves focus to the search field', () => {
    render(
      <I18nProvider messages={{ plan, errors }}>
        <EmptyHost />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove Bitcoin' }));
    expect(screen.queryAllByRole('textbox')).toEqual([]);
    expect(document.activeElement).toBe(search());
    fireEvent.click(screen.getByRole('button', { name: 'Show all 2 coins' }));
    expect(addButtons()).toEqual(['Add Bitcoin (BTC)', 'Add Ethereum (ETH)']);
  });
});

describe('CoinEditor legend', () => {
  const show = (legend?: 'shown' | 'hidden') =>
    render(
      <I18nProvider messages={{ plan, errors }}>
        <CoinEditor
          value={{ coins: [BTC], shares: shares({ BTC: '100' }) }}
          catalogue={[BTC]}
          issues={[]}
          onChange={() => undefined}
          legend={legend}
        />
      </I18nProvider>,
    );
  const legend = () => screen.getByText('Coins & split', { selector: 'legend' });

  it('keeps the legend visible by default, as Settings shows it', () => {
    show();
    expect(legend().classList.contains('sr-only')).toBe(false);
    expect(screen.getByRole('group', { name: 'Coins & split' })).toBeDefined();
  });

  it('hides the legend for screen readers only, so the group keeps its name under a step heading', () => {
    show('hidden');
    expect(legend().className).toBe('sr-only');
    expect(screen.getByRole('group', { name: 'Coins & split' })).toBeDefined();
  });
});
