// @vitest-environment jsdom
import {
  type EntityId,
  type Entry,
  type EstimateLine,
  type ExchangeId,
  type ExchangeImportPlan,
  type ImportRemedies,
  type Instant,
  importRemedies,
  type Plan,
  planExchangeImport,
  readExchangeFile,
} from '@proofofcalm/core';
import { anEntry, date, instant, units } from '@proofofcalm/core/testing';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../../lib/i18n';
import { ServicesProvider } from '../../../lib/services';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { KRAKEN_LEFT_OUT, KRAKEN_OCTOBER, krakenLedger, ONE_TAP_OCTOBER } from '../../../lib/services/kraken.testing';
import { createTestServices } from '../../../lib/services/testing';
import { TRADE_REPUBLIC_OCTOBER } from '../../../lib/services/trade-republic.testing';
import planMessages from '../../../messages/en/plan.json';
import settings from '../../../messages/en/settings.json';
import settingsPt from '../../../messages/pt-PT/settings.json';
import { previewModel } from '../model/exchange-preview';
import { exchangeContext } from '../model/import';
import { ExchangeSections, ExchangeSummary } from './exchange-import-sections';

// The exchange import's preview, worded (CONTENT-STYLE §3 "Import an exchange's file"): the summary, then one
// collapsed section per kind of entry with one sentence each, the rows left out with their reasons, and the counted
// lines, from plans that planExchangeImport makes of synthetic Kraken ledgers (ADR-0056). The fixture plan is
// Portugal's, so its amounts read in pt-PT, as they do in production, with or without its rules (ADR-0023).

afterEach(cleanup);

const CONTEXT = exchangeContext(date('2026-10-20'), '2026-10-20T10:00:00.000Z' as Instant, 'Europe/Lisbon');
const fixture = fixtureSnapshot();
const PLAN = fixture.plan as Plan;
const planOf = (csv: string, entries: readonly Entry[], plan = PLAN, venue = 'Kraken') => {
  const read = readExchangeFile(csv);
  if (!read.ok) throw new Error('the synthetic ledger reads');
  return planExchangeImport(read.value, { plan, entries }, { venue, addHeld: false }, CONTEXT);
};
const remediesOf = (csv: string, entries: readonly Entry[], plan = PLAN) => {
  const read = readExchangeFile(csv);
  if (!read.ok) throw new Error('the synthetic ledger reads');
  return importRemedies(read.value, { plan, entries }, false, CONTEXT);
};
const BTC = 'BTC' as Entry['coin'];
/** October's monthly BTC buy typed by hand for €120.00 and 0.002 BTC, dated `on`. */
const typed120 = (on: string) =>
  anEntry({
    id: 'aaaaaaaa-0000-4000-8000-000000000031' as EntityId,
    kind: 'dca',
    coin: BTC,
    date: date(on),
    slot: '2026-10' as Entry['slot'],
    amount: '120' as Entry['amount'],
    units: units('0.002'),
    venue: 'Bitvavo',
    source: 'manual',
  });
/** A Kraken ledger of BTC purchases, each `[refid, time, euros, units, fee]`. */
const btcBuys = (buys: readonly (readonly [string, string, string, string, string])[]) =>
  krakenLedger(
    buys.flatMap(([refid, time, euros, bought, fee]) => [
      [refid, time, 'trade', 'EUR', `-${euros}`, fee] as const,
      [refid, time, 'trade', 'BTC', bought, '0.0000000000'] as const,
    ]),
  );

async function mount(
  shown: ExchangeImportPlan,
  plan = PLAN,
  exchange: ExchangeId = 'kraken',
  remedies?: ImportRemedies,
  locale: 'en' | 'pt-PT' = 'en',
) {
  const language = locale === 'pt-PT' ? { language: locale } : {};
  const services = createTestServices({ snapshot: { ...fixture, plan }, ...language });
  await act(() => services.start());
  const model = previewModel(shown, shown, remedies);
  render(
    <ServicesProvider services={services}>
      <I18nProvider
        locale={locale}
        messages={{ settings: locale === 'pt-PT' ? settingsPt : settings, plan: planMessages }}
      >
        <ExchangeSummary model={model} plan={plan} />
        <ExchangeSections model={model} plan={plan} exchange={exchange} />
      </I18nProvider>
    </ServicesProvider>,
  );
}

/** The text a person reads, with the formatters' no-break spaces as plain ones. */
const plain = (text: string | null) => (text ?? '').replace(/[  ]/g, ' ');
const texts = () => [...document.querySelectorAll('p')].map((line) => plain(line.textContent));
/** The estimate lines' facts: each paragraph's first text, before its instruction's line. */
const facts = () =>
  [...document.querySelectorAll('p')]
    .map((line) => plain(line.firstChild?.textContent ?? null))
    .filter((text) => text.startsWith('Your '));
const sections = () => screen.queryAllByRole('button').map((button) => plain(button.textContent));
/** Opens the section named `heading` and reads its sentences. */
const lines = (heading: string) => {
  fireEvent.click(screen.getByRole('button', { name: heading }));
  const items = screen.getByRole('list', { name: heading });
  return [...items.querySelectorAll('li')].map((item) => plain(item.textContent));
};

describe('ExchangeSummary and ExchangeSections', () => {
  it('sum the kinds up and word each section, one sentence per entry, collapsed until opened', async () => {
    await mount(planOf(KRAKEN_OCTOBER, [...fixture.entries, ONE_TAP_OCTOBER]));
    expect(texts()).toEqual([
      'Adds 5 entries: 3 monthly buys, 1 sale, and 1 Coins added entry at no cost.',
      'Replaces 1 estimate from Bought as planned.',
    ]);
    expect(screen.queryByRole('list')).toBeNull();
    expect(sections()).toEqual([
      'Monthly buys (1)',
      'Estimates it replaces (1)',
      'Sales (1)',
      'Coins added at no cost (1)',
    ]);
    const replaced = lines('Estimates it replaces (1)');
    expect(replaced).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € becomes 2 purchases at Kraken, ' +
        '0,00200 BTC for 120,00 € in all, fees 0,31 €, on 5 Oct 2026 and 12 Oct 2026.',
    ]);
    // The sentence names the estimate once, as pt-PT's does: the piece does not say "estimated" again.
    expect(replaced[0]?.match(/estimate/g)).toEqual(['estimate']);
    // The way to keep an estimate is cut: typing its units in the Log turns it into a hand entry (docs/DOMAIN.md §3.13).
    expect(texts().some((text) => text.includes('To keep an estimate instead'))).toBe(false);
    expect(lines('Monthly buys (1)')).toEqual([
      'Monthly buy for October 2026: 0,012 ETH for 30,00 €, fee 0,08 €, on 5 Oct 2026.',
    ]);
    expect(lines('Sales (1)')).toEqual(['Sale: 0,01 ETH for 25,00 €, fee 0,07 €, on 15 Oct 2026.']);
    expect(lines('Coins added at no cost (1)')).toEqual(['Coins added: 0,00005 BTC at no cost, on 16 Oct 2026.']);
  });

  it('say "estimate" once in a pt-PT replacement, where «a estimativa de» names it as English\'s words do', async () => {
    const services = createTestServices({ snapshot: fixture, language: 'pt-PT' });
    await act(() => services.start());
    const shown = planOf(KRAKEN_OCTOBER, [...fixture.entries, ONE_TAP_OCTOBER]);
    const model = previewModel(shown, shown);
    render(
      <ServicesProvider services={services}>
        <I18nProvider locale="pt-PT" messages={{ settings: settingsPt }}>
          <ExchangeSections model={model} plan={PLAN} exchange="kraken" />
        </I18nProvider>
      </ServicesProvider>,
    );
    const [line] = lines('Estimativas que substitui (1)');
    expect(line).toMatch(/^Na compra mensal de .*, a estimativa de 0,00119 BTC em Bitvavo por 70,00 € passa a /);
    expect(line?.match(/estimad|estimativ/g)).toEqual(['estimativ']);
  });

  it('count the estimates replaced, not the months, with one sentence for each estimate', async () => {
    const second = {
      ...ONE_TAP_OCTOBER,
      id: 'aaaaaaaa-0000-4000-8000-000000000011' as EntityId,
      units: units('0.0011'),
    };
    await mount(planOf(KRAKEN_OCTOBER, [...fixture.entries, ONE_TAP_OCTOBER, second]));
    expect(texts()).toContain('Replaces 2 estimates from Bought as planned.');
    expect(lines('Estimates it replaces (2)')).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € becomes 2 purchases at Kraken, ' +
        '0,00200 BTC for 120,00 € in all, fees 0,31 €, on 5 Oct 2026 and 12 Oct 2026.',
      'Monthly buy for October 2026: the estimate of 0,0011 BTC at Bitvavo for 70,00 € becomes 2 purchases at Kraken, ' +
        '0,0020 BTC for 120,00 € in all, fees 0,31 €, on 5 Oct 2026 and 12 Oct 2026.',
    ]);
  });

  it('word one purchase that replaces an estimate as the piece it adds', async () => {
    const csv = btcBuys([['T1', '2026-10-05 09:00:00', '70.0000', '0.0012000000', '0.1800']]);
    await mount(planOf(csv, [...fixture.entries, ONE_TAP_OCTOBER]));
    expect(lines('Estimates it replaces (1)')).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € becomes 0,00120 BTC at Kraken ' +
        'for 70,00 €, fee 0,18 €, on 5 Oct 2026.',
    ]);
  });

  it('sum three purchases that replace an estimate, one fee as "fee", the dates with the serial comma', async () => {
    const csv = btcBuys([
      ['T1', '2026-10-05 09:00:00', '40.0000', '0.0007000000', '0.1000'],
      ['T2', '2026-10-12 09:00:00', '40.0000', '0.0006000000', '0.0000'],
      ['T3', '2026-10-19 09:00:00', '40.0000', '0.0007000000', '0.0000'],
    ]);
    await mount(planOf(csv, [...fixture.entries, ONE_TAP_OCTOBER]));
    expect(lines('Estimates it replaces (1)')).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € becomes 3 purchases at Kraken, ' +
        '0,00200 BTC for 120,00 € in all, fee 0,10 €, on 5 Oct 2026, 12 Oct 2026, and 19 Oct 2026.',
    ]);
  });

  it('leave the fees out of the sum when no purchase that replaces an estimate has one', async () => {
    const csv = btcBuys([
      ['T1', '2026-10-05 09:00:00', '70.0000', '0.0012000000', '0.0000'],
      ['T2', '2026-10-12 12:00:00', '50.0000', '0.0008000000', '0.0000'],
    ]);
    await mount(planOf(csv, [...fixture.entries, ONE_TAP_OCTOBER]));
    expect(lines('Estimates it replaces (1)')).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € becomes 2 purchases at Kraken, ' +
        '0,00200 BTC for 120,00 € in all, on 5 Oct 2026 and 12 Oct 2026.',
    ]);
  });

  it('word the months a file fills, every purchase date of the month its monthly buy', async () => {
    await mount(planOf(KRAKEN_OCTOBER, fixture.entries));
    expect(texts()).not.toContain('Replaces 1 estimate from Bought as planned.');
    expect(lines('Monthly buys (3)')).toEqual([
      'Monthly buy for October 2026: 0,0012 BTC for 70,00 €, fee 0,18 €, on 5 Oct 2026.',
      'Monthly buy for October 2026: 0,012 ETH for 30,00 €, fee 0,08 €, on 5 Oct 2026.',
      'Monthly buy for October 2026: 0,0008 BTC for 50,00 €, fee 0,13 €, on 12 Oct 2026.',
    ]);
  });

  it('word the purchases the Log records already, and how to import one instead only where deleting it does', async () => {
    const typed = anEntry({
      id: 'aaaaaaaa-0000-4000-8000-000000000030' as EntityId,
      kind: 'dca',
      coin: BTC,
      date: date('2026-10-06'),
      slot: '2026-10' as Entry['slot'],
      amount: '70' as Entry['amount'],
      units: units('0.00121'),
      venue: 'Bitvavo',
      source: 'manual',
    });
    // A starting amount's row never takes the sentence (docs/DOMAIN.md §3.13, "Lines that ask for a change").
    const lump = anEntry({
      id: 'aaaaaaaa-0000-4000-8000-000000000032' as EntityId,
      kind: 'lump',
      coin: 'ETH' as Entry['coin'],
      date: date('2026-10-06'),
      slot: null,
      amount: '30' as Entry['amount'],
      units: units('0.0121'),
      source: 'manual',
    });
    const entries = [...fixture.entries, typed, lump];
    await mount(planOf(KRAKEN_OCTOBER, entries), PLAN, 'kraken', remediesOf(KRAKEN_OCTOBER, entries));
    const sentence =
      "To import the file's transaction instead, delete that entry in the Log, then choose the file again.";
    expect(lines('Matching entries in the Log, not added (2)')).toEqual([
      "The file's 0,00120 BTC for 70,00 € on 5 Oct 2026 looks like your monthly buy for October 2026: 0,00121 BTC " +
        `at Bitvavo for 70,00 €.${sentence}`,
      "The file's 0,0120 ETH for 30,00 € on 5 Oct 2026 looks like your starting amount of 6 Oct 2026: 0,0121 ETH for " +
        '30,00 €.',
    ]);
    // Its own line at the end of the item, in the secondary ink (CONTENT-STYLE §3).
    const hint = screen.getByText(sentence);
    expect([hint.tagName, hint.className, hint.parentElement?.tagName]).toEqual(['SPAN', 'block text-ink-2', 'LI']);
  });

  it('count the transactions of an item of several dates in the sentence', async () => {
    const typed = typed120('2026-10-06');
    const entries = [...fixture.entries, typed];
    await mount(planOf(KRAKEN_OCTOBER, entries), PLAN, 'kraken', remediesOf(KRAKEN_OCTOBER, entries));
    fireEvent.click(screen.getByRole('button', { name: 'Matching entries in the Log, not added (1)' }));
    expect(
      screen.getByText(
        "To import the file's transactions instead, delete that entry in the Log, then choose the file again.",
      ),
    ).toBeTruthy();
  });

  it('count the transactions of an item of one date in the sentence, not its dates', async () => {
    const csv = btcBuys([
      ['B1', '2026-10-05 09:00:00', '70.0000', '0.0012000000', '0.0000'],
      ['B2', '2026-10-05 15:00:00', '50.0000', '0.0008000000', '0.0000'],
    ]);
    const entries = [...fixture.entries, typed120('2026-10-05')];
    await mount(planOf(csv, entries), PLAN, 'kraken', remediesOf(csv, entries));
    const sentence =
      "To import the file's transactions instead, delete that entry in the Log, then choose the file again.";
    // Counted by purchase, so two purchases of one date read as purchases in all.
    expect(lines('Matching entries in the Log, not added (1)')).toEqual([
      "The file's purchases of 0,002 BTC for 120,00 € in all, on 5 Oct 2026, look like your monthly buy for October " +
        `2026: 0,002 BTC at Bitvavo for 120,00 €.${sentence}`,
    ]);
    expect(screen.getByText(sentence)).toBeTruthy();
  });

  it('word a sale typed by hand whose date holds two of the file’s sales as sales in all', async () => {
    const csv = krakenLedger([
      ['B1', '2026-10-05 09:00:00', 'trade', 'EUR', '70.0000', '0.0000'],
      ['B1', '2026-10-05 09:00:00', 'trade', 'BTC', '-0.0012000000', '0.0000000000'],
      ['B2', '2026-10-05 15:00:00', 'trade', 'EUR', '50.0000', '0.0000'],
      ['B2', '2026-10-05 15:00:00', 'trade', 'BTC', '-0.0008000000', '0.0000000000'],
    ]);
    const sale = anEntry({
      id: 'aaaaaaaa-0000-4000-8000-000000000033' as EntityId,
      kind: 'sell',
      coin: BTC,
      date: date('2026-10-05'),
      slot: null,
      amount: '120' as Entry['amount'],
      units: units('0.002'),
      source: 'manual',
    });
    await mount(planOf(csv, [...fixture.entries, sale]));
    expect(lines('Matching entries in the Log, not added (1)')[0]).toMatch(
      /^The file's sales of 0,002 BTC for 120,00 € in all, on 5 Oct 2026, look like your /,
    );
  });

  // A one-tap entry's units are an estimate, as the Left out lines say of it (CONTENT-STYLE §3).
  describe('a one-tap starting amount matched by the file', () => {
    const tapped = anEntry({
      id: 'aaaaaaaa-0000-4000-8000-000000000034' as EntityId,
      kind: 'lump',
      coin: BTC,
      date: date('2026-04-05'),
      slot: null,
      amount: '1000' as Entry['amount'],
      units: units('0.01219512'),
      source: 'one-tap',
    });

    it('names its units as estimated, one date', async () => {
      const csv = btcBuys([['S1', '2026-04-06 09:00:00', '1000.0000', '0.0125000000', '0.0000']]);
      await mount(planOf(csv, [tapped]));
      expect(lines('Matching entries in the Log, not added (1)')).toEqual([
        "The file's 0,01250000 BTC for 1000,00 € on 6 Apr 2026 looks like your starting amount of 5 Apr 2026: " +
          '0,01219512 BTC (estimated) for 1000,00 €.',
      ]);
    });

    it('names its units as estimated, two dates', async () => {
      const csv = btcBuys([
        ['S1', '2026-04-06 09:00:00', '600.0000', '0.0075000000', '0.0000'],
        ['S2', '2026-04-07 09:00:00', '400.0000', '0.0050000000', '0.0000'],
      ]);
      await mount(planOf(csv, [tapped]));
      expect(lines('Matching entries in the Log, not added (1)')).toEqual([
        "The file's purchases of 0,01250000 BTC for 1000,00 € in all, on 6 Apr 2026 and 7 Apr 2026, look like your " +
          'starting amount of 5 Apr 2026: 0,01219512 BTC (estimated) for 1000,00 €.',
      ]);
    });
  });

  it('word a monthly buy typed by hand that records two of the file’s dates, with what they add up to', async () => {
    await mount(planOf(KRAKEN_OCTOBER, [...fixture.entries, typed120('2026-10-06')]));
    expect(lines('Matching entries in the Log, not added (1)')).toEqual([
      "The file's purchases of 0,002 BTC for 120,00 € in all, on 5 Oct 2026 and 12 Oct 2026, look like your monthly " +
        'buy for October 2026: 0,002 BTC at Bitvavo for 120,00 €.',
    ]);
  });

  // DOMAIN §3.13 step 5's gate: a month whose imported purchases come to less than half its estimate keeps it.
  it('say the estimates it keeps, one item each with the estimate and what the imported purchases come to', async () => {
    const csv = btcBuys([['K1', '2026-10-05 09:00:00', '30.0000', '0.0005000000', '0.0800']]);
    await mount(planOf(csv, [...fixture.entries, ONE_TAP_OCTOBER]));
    expect(texts()).toEqual([
      'Adds 1 entry: 1 monthly buy.',
      'Keeps 1 estimate from Bought as planned: the purchases imported for its coin and month come to less than ' +
        'half of it.',
    ]);
    expect(sections()).toEqual(['Monthly buys (1)', 'Estimates it keeps (1)']);
    expect(lines('Estimates it keeps (1)')).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € stays; the purchases ' +
        'imported for its coin and month come to 30,00 €.',
    ]);
  });

  it('word a claim under half of its entry as counted, with no sentence asking for a delete', async () => {
    const csv = btcBuys([['U1', '2026-10-05 09:00:00', '50.0000', '0.0008000000', '0.0000']]);
    const entries = [...fixture.entries, typed120('2026-10-06')];
    await mount(planOf(csv, entries), PLAN, 'kraken', remediesOf(csv, entries));
    expect(lines('Matching entries in the Log, not added (1)')).toEqual([
      "The file's 0,0008 BTC for 50,00 € on 5 Oct 2026 counts as recorded by your monthly buy for October 2026: " +
        "0,0020 BTC at Bitvavo for 120,00 €. 50,00 € is less than half of that entry's amount.",
    ]);
  });

  // DOMAIN §3.13 step 2: a plan month reaches 15 days either side of its due date, so the item names no date clause:
  // October's buy dated 10 Nov 2026 claims 5 Oct, 36 days from its date and in another month.
  it('word a claim under half by a monthly buy dated in a later month with no date clause', async () => {
    const csv = btcBuys([['U1', '2026-10-05 09:00:00', '50.0000', '0.0008000000', '0.0000']]);
    const entries = [...fixture.entries, typed120('2026-11-10')];
    await mount(planOf(csv, entries), PLAN, 'kraken', remediesOf(csv, entries));
    const [item] = lines('Matching entries in the Log, not added (1)') as [string];
    expect(item).toContain('on 5 Oct 2026 counts as recorded by your monthly buy for October 2026');
    expect(item).not.toMatch(/same month|within \d+ days/);
    expect(item).toMatch(/\. 50,00 € is less than half of that entry's amount\.$/);
  });

  // Two estimates of one month, 120 and 200, and a purchase of 60: both stay, and the plural names the largest.
  it('word two estimates kept for one month with the plural, by the largest estimate', async () => {
    const csv = btcBuys([['K1', '2026-10-05 09:00:00', '60.0000', '0.0006000000', '0.0000']]);
    const [first, second] = [
      { ...ONE_TAP_OCTOBER, amount: '120' as Entry['amount'] },
      { ...ONE_TAP_OCTOBER, id: 'aaaaaaaa-0000-4000-8000-000000000011' as EntityId, amount: '200' as Entry['amount'] },
    ];
    await mount(planOf(csv, [...fixture.entries, first, second]));
    expect(texts()).toContain(
      'Keeps 2 estimates from Bought as planned: for each coin and month, the purchases imported come to less than ' +
        'half the largest estimate.',
    );
    expect(sections()).toContain('Estimates it keeps (2)');
  });

  // CONTENT-STYLE §9: pt-PT names the coin and month as the English does, and the under-half item ends at the entry.
  it('word the kept estimates and a claim under half in pt-PT, one coin and month each', async () => {
    const kept = btcBuys([['K1', '2026-10-05 09:00:00', '30.0000', '0.0005000000', '0.0800']]);
    await mount(planOf(kept, [...fixture.entries, ONE_TAP_OCTOBER]), PLAN, 'kraken', undefined, 'pt-PT');
    expect(texts()).toContain(
      'Fica 1 estimativa de «Comprado como planeado»: as compras importadas da mesma moeda e do mesmo mês somam ' +
        'menos de metade dela.',
    );
    expect(lines('Estimativas que ficam (1)')).toEqual([
      expect.stringMatching(
        /^Na compra mensal de outubro de 2026, a estimativa de .+ mantém-se; as compras importadas da mesma moeda e do mesmo mês somam 30,00 €\.$/,
      ),
    ]);
    cleanup();
    const [first, second] = [
      { ...ONE_TAP_OCTOBER, amount: '120' as Entry['amount'] },
      { ...ONE_TAP_OCTOBER, id: 'aaaaaaaa-0000-4000-8000-000000000011' as EntityId, amount: '200' as Entry['amount'] },
    ];
    const sixty = btcBuys([['K1', '2026-10-05 09:00:00', '60.0000', '0.0006000000', '0.0000']]);
    await mount(planOf(sixty, [...fixture.entries, first, second]), PLAN, 'kraken', undefined, 'pt-PT');
    expect(texts()).toContain(
      'Ficam 2 estimativas de «Comprado como planeado»: para cada moeda em cada mês, as compras importadas somam ' +
        'menos de metade da maior estimativa.',
    );
    cleanup();
    const under = btcBuys([['U1', '2026-10-05 09:00:00', '50.0000', '0.0008000000', '0.0000']]);
    const entries = [...fixture.entries, typed120('2026-10-06')];
    await mount(planOf(under, entries), PLAN, 'kraken', remediesOf(under, entries), 'pt-PT');
    expect(lines('Movimentos correspondentes no Registo, não adicionados (1)')).toEqual([
      'Os 0,0008 BTC por 50,00 € do ficheiro, a 5 de outubro de 2026, contam como registados: a compra mensal de ' +
        'outubro de 2026 (0,0020 BTC em Bitvavo por 120,00 €). 50,00 € é menos de metade do montante desse movimento.',
    ]);
  });

  // DOMAIN §3.13 step 2: a date's amount is all the file's purchases of the coin on it, so the dates claimed are not
  // the purchases: three purchases on two dates are never "2 purchases".
  it('word three purchases on two dates claimed by one hand monthly buy without counting the dates as purchases', async () => {
    const csv = btcBuys([
      ['T1', '2026-10-05 09:00:00', '40.0000', '0.0007000000', '0.1000'],
      ['T2', '2026-10-05 10:00:00', '30.0000', '0.0005000000', '0.0800'],
      ['T3', '2026-10-12 12:00:00', '50.0000', '0.0008000000', '0.1300'],
    ]);
    await mount(planOf(csv, [...fixture.entries, typed120('2026-10-06')]));
    expect(lines('Matching entries in the Log, not added (1)')).toEqual([
      "The file's purchases of 0,002 BTC for 120,00 € in all, on 5 Oct 2026 and 12 Oct 2026, look like your monthly " +
        'buy for October 2026: 0,002 BTC at Bitvavo for 120,00 €.',
    ]);
  });

  it('word three dates claimed by one hand monthly buy with the serial comma inside the date list', async () => {
    const csv = btcBuys([
      ['T1', '2026-10-05 09:00:00', '40.0000', '0.0007000000', '0.0000'],
      ['T2', '2026-10-12 09:00:00', '40.0000', '0.0006000000', '0.0000'],
      ['T3', '2026-10-19 09:00:00', '40.0000', '0.0007000000', '0.0000'],
    ]);
    await mount(planOf(csv, [...fixture.entries, typed120('2026-10-12')]));
    expect(lines('Matching entries in the Log, not added (1)')).toEqual([
      "The file's purchases of 0,002 BTC for 120,00 € in all, on 5 Oct 2026, 12 Oct 2026, and 19 Oct 2026, look like " +
        'your monthly buy for October 2026: 0,002 BTC at Bitvavo for 120,00 €.',
    ]);
  });

  it('in the hold phase, words the purchases as extra buys', async () => {
    const hold = { ...PLAN, lastBuy: date('2026-09-05') };
    await mount(planOf(KRAKEN_OCTOBER, fixture.entries, hold), hold);
    expect(texts()[0]).toBe('Adds 5 entries: 3 extra buys, 1 sale, and 1 Coins added entry at no cost.');
    expect(sections()).toEqual(['Extra buys (3)', 'Sales (1)', 'Coins added at no cost (1)']);
  });

  it('over an empty Log, names each row left out with its reason, and nothing to add', async () => {
    await mount(planOf(KRAKEN_LEFT_OUT, []));
    expect(texts()).toEqual(['Nothing to add from this file.']);
    expect(sections()).toEqual(['Left out (11)']);
    expect(lines('Left out (11)')).toEqual([
      '1 purchase or sale in USD, not imported: amounts are never converted.',
      'This plan does not list XRP, so 1 XRP transaction was left out. If you want it in this plan, you can add ' +
        'XRP in Coins & split, then choose the file again.',
      '1 purchase dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,0006 BTC for 40,00 € on 10 Apr 2026. The file ' +
        'cannot show whether it is part of your starting amount. The Log holds no starting amount.',
      'Rewards paid in coins, not imported: 0,0001 ETH.',
      'Coins sent to Kraken from elsewhere, not imported: 0,01 BTC. Record a gift with Add coins you already have, ' +
        'and your own coins coming back with Log coins you moved.',
      'Coins sent out of Kraken with no matching move in the Log: 0,00502 BTC. Record each with Log coins you moved.',
      '1 exchange of one coin for another, not imported: the file gives no amount in EUR for it.',
      '1 row of money with no coin, such as a deposit or withdrawal, not imported.',
      '1 row within Kraken, such as a move between its wallets: it changes no entry.',
      'Lines 15, 16, and 17 could not be read or matched to the other rows of their trades, so they were left out.',
      '1 row of another type, not imported.',
    ]);
  });

  it('names the purchases left out for the starting amount, however long before the first buy, with the date they reach', async () => {
    const csv = btcBuys([
      ['T1', '2026-01-10 09:00:00', '40.0000', '0.0006000000', '0.1000'],
      ['T2', '2026-04-20 09:00:00', '40.0000', '0.0006000000', '0.1000'],
      ['T3', '2026-04-21 09:00:00', '40.0000', '0.0006000000', '0.1000'],
    ]);
    await mount(planOf(csv, []));
    expect(lines('Left out (1)')).toEqual([
      '2 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,0006 BTC for 40,00 € on 10 Jan 2026 and 0,0006 BTC ' +
        'for 40,00 € on 20 Apr 2026. The file cannot show whether they are part of your starting amount. The Log holds no ' +
        'starting amount.',
    ]);
  });

  it('names a sale the starting amount’s reach leaves out, after the starting line, as a fact', async () => {
    const csv = krakenLedger([
      ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', '-1000.0000', '0.0000'],
      ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', '0.0125000000', '0.0000000000'],
      ['S2', '2026-04-10 09:00:00', 'trade', 'BTC', '-0.0050000000', '0.0000000000'],
      ['S2', '2026-04-10 09:00:00', 'trade', 'EUR', '400.0000', '0.0000'],
    ]);
    const shown = planOf(csv, []);
    expect([shown.entries, shown.uncovered.map((item) => item.date)]).toEqual([[], ['2026-04-10']]);
    await mount(shown);
    expect(lines('Left out (2)')[1]).toBe(
      '0,005 BTC sold for 400,00 € on 10 Apr 2026, not imported. It is dated on or before 20 Apr 2026, 15 days after ' +
        'your first buy day. On 10 Apr 2026, the purchases this file imports and your own entries hold less BTC ' +
        'than the sale. Monthly estimates from Bought as planned do not count.',
    );
  });

  it('names a sale a Coins added entry’s reach leaves out by that entry, its units at the places both need', async () => {
    const held = anEntry({ kind: 'held', coin: BTC, date: date('2026-10-13'), amount: null, units: units('0.02') });
    const csv = krakenLedger([
      ['S1', '2026-10-12 13:00:00', 'trade', 'BTC', '-0.0230000000', '0.0000000000'],
      ['S1', '2026-10-12 13:00:00', 'trade', 'EUR', '1500.0000', '1.0000'],
    ]);
    await mount(planOf(csv, [...fixture.entries, held]));
    expect(lines('Left out (1)')).toEqual([
      '0,023 BTC sold for 1500,00 € on 12 Oct 2026, not imported. It is dated on or before your Coins added entry of ' +
        '0,020 BTC on 13 Oct 2026. On 12 Oct 2026, the purchases this file imports and your own entries hold less ' +
        'BTC than the sale. Monthly estimates from Bought as planned do not count.',
    ]);
  });

  describe('the estimate line: the coins whose estimate stays, the file’s pieces and the change', () => {
    const ETH = 'ETH' as Entry['coin'];
    const tapped = (coin: Entry['coin'], n: number) =>
      anEntry({
        id: `aaaaaaaa-0000-4000-8000-00000000005${n}` as EntityId,
        coin,
        slot: '2026-10' as Entry['slot'],
        date: date('2026-10-10'),
        source: 'one-tap',
      });
    const bought = (coin: Entry['coin'], held: string, amount: string, slot: string | null) =>
      anEntry({
        coin,
        kind: slot === null ? 'extra' : 'dca',
        slot: slot as Entry['slot'],
        date: date('2026-10-19'),
        units: units(held),
        amount: amount as Entry['amount'],
      });
    const line = (estimates: readonly Entry[], added: readonly Entry[], other: string | null) => ({
      estimates,
      month: '2026-10' as EstimateLine['month'],
      date: date('2026-10-19'),
      added,
      other: other as EstimateLine['other'],
    });
    const show = (lines: readonly EstimateLine[]) =>
      mount(
        planOf(btcBuys([['T1', '2026-10-05 09:00:00', '70.0000', '0.0012000000', '0.1800']]), fixture.entries),
        PLAN,
        'kraken',
        { recorded: new Set(), starting: null, estimates: lines },
      );

    it('one coin bought as a monthly buy, two coins bought as extra buys', async () => {
      await show([
        line([tapped(BTC, 1)], [bought(BTC, '0.0012', '100', '2026-11')], '2026-11'),
        line(
          [tapped(BTC, 2), tapped(ETH, 3)],
          [bought(BTC, '0.0011', '70', null), bought(ETH, '0.012', '20', null), bought(ETH, '0.002', '10', null)],
          null,
        ),
      ]);
      expect(facts()).toEqual([
        "Your BTC estimate from Bought as planned for October 2026 stays in the Log. This import adds the file's " +
          '0,0012 BTC for 100,00 € on 19 Oct 2026 as a monthly buy for November 2026.',
        'Your BTC and ETH estimates from Bought as planned for October 2026 stay in the Log. This import adds the ' +
          "file's 0,0011 BTC for 70,00 € and 0,014 ETH for 30,00 € on 19 Oct 2026 as extra buys.",
      ]);
      // The instruction is its own line in the secondary ink, as the starting line's is.
      const hints = [
        "If it was your monthly buy for October 2026, change the estimate's date, cost, and units in the Log to the " +
          "file's. Do this before you import, then choose the file again.",
        "If they were your monthly buys for October 2026, change the estimates' date, costs, and units in the Log to " +
          "the file's. Do this before you import, then choose the file again.",
      ];
      for (const text of hints) {
        const hint = screen.getByText(text);
        expect([hint.tagName, hint.className, hint.parentElement?.tagName]).toEqual(['SPAN', 'block text-ink-2', 'P']);
      }
    });

    it('one coin bought as an extra buy, two coins bought as monthly buys', async () => {
      await show([
        line([tapped(BTC, 1)], [bought(BTC, '0.0012', '100', null)], null),
        line(
          [tapped(BTC, 2), tapped(ETH, 3)],
          [bought(BTC, '0.0011', '70', '2026-11'), bought(ETH, '0.012', '30', '2026-11')],
          '2026-11',
        ),
      ]);
      // The facts; the instructions are the first test's, worded for one coin and for two.
      expect(facts()).toEqual([
        "Your BTC estimate from Bought as planned for October 2026 stays in the Log. This import adds the file's " +
          '0,0012 BTC for 100,00 € on 19 Oct 2026 as an extra buy.',
        'Your BTC and ETH estimates from Bought as planned for October 2026 stay in the Log. This import adds the ' +
          "file's 0,0011 BTC for 70,00 € and 0,012 ETH for 30,00 € on 19 Oct 2026 as monthly buys for November 2026.",
      ]);
    });
  });

  describe('the starting-amount line: every purchase, what the Log holds, and the change that imports the file’s', () => {
    /** A starting amount the person recorded (`manual`) or tapped (`one-tap`), dated the first buy, 5 Apr 2026. */
    const lump = (source: Entry['source'], amount: string, bought: string, coin = BTC) =>
      anEntry({
        id: `aaaaaaaa-0000-4000-8000-0000000000${coin === BTC ? '41' : '42'}` as EntityId,
        kind: 'lump',
        coin,
        date: date('2026-04-05'),
        slot: null,
        amount: amount as Entry['amount'],
        units: units(bought),
        source,
      });
    const march20 = btcBuys([['S1', '2026-03-20 09:00:00', '1000.0000', '0.0125000000', '0.0000']]);
    const ETH = 'ETH' as Entry['coin'];
    /** A Kraken ledger of a BTC purchase on 20 Mar 2026 and an ETH one on 21 Mar 2026, each `[euros, units]`. */
    const bothCoins = ([btcEuros, btc]: readonly [string, string], [ethEuros, eth]: readonly [string, string]) =>
      krakenLedger([
        ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', `-${btcEuros}`, '0.0000'],
        ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', btc, '0.0000000000'],
        ['S2', '2026-03-21 09:00:00', 'trade', 'EUR', `-${ethEuros}`, '0.0000'],
        ['S2', '2026-03-21 09:00:00', 'trade', 'ETH', eth, '0.0000000000'],
      ]);
    const startingLine = () => lines('Left out (1)')[0] ?? '';
    /** The preview of `csv` over `entries` with the remedies the core finds for it, as the import dialog mounts it. */
    const withRemedies = (csv: string, entries: readonly Entry[]) =>
      mount(planOf(csv, entries), PLAN, 'kraken', remediesOf(csv, entries));
    const change = (on: string) =>
      `If you bought your whole starting amount on ${on}, change its date, cost, and units in the Log to the file's. ` +
      'Then choose the file again.';
    const record = (on: string) =>
      `If you bought your whole starting amount on ${on}, record it in the Log with the file's date, cost, and units. ` +
      'Then choose the file again.';

    it('one purchase that matches the starting amount recorded by hand: asks to change it to the file’s', async () => {
      await withRemedies(march20, [lump('manual', '1000', '0.0125')]);
      expect(startingLine()).toBe(
        '1 purchase dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,0125 BTC for 1000,00 € on 20 Mar 2026. The file ' +
          'cannot show whether it is part of your starting amount. The Log holds your starting amount as 0,0125 BTC for ' +
          `1000,00 € on 5 Apr 2026.${change('20 Mar 2026')}`,
      );
      // Its own line at the end of the item, in the secondary ink, as the matching entries' sentence.
      const hint = screen.getByText(change('20 Mar 2026'));
      expect([hint.tagName, hint.className, hint.parentElement?.tagName]).toEqual(['SPAN', 'block text-ink-2', 'LI']);
    });

    it('the starting amount in two purchases on one day: their totals, and the change to that date and those totals', async () => {
      const csv = btcBuys([
        ['S1', '2026-03-20 09:00:00', '600.0000', '0.0075000000', '0.0000'],
        ['S2', '2026-03-20 15:00:00', '400.0000', '0.0050000000', '0.0000'],
      ]);
      await withRemedies(csv, [lump('manual', '1000', '0.0125')]);
      const instruction =
        'If you bought your whole starting amount on 20 Mar 2026, change it in the Log to that date and those totals. ' +
        'Then choose the file again.';
      expect(startingLine()).toBe(
        '2 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,0075 BTC for ' +
          '600,00 € on 20 Mar 2026 and 0,0050 BTC for 400,00 € on 20 Mar 2026. The file cannot show whether they are part ' +
          'of your starting amount. The Log holds your starting amount as 0,0125 BTC for 1000,00 € on 5 Apr 2026. ' +
          `The file's purchases on 20 Mar 2026 add up to 0,0125 BTC for 1000,00 €.${instruction}`,
      );
      const hint = screen.getByText(instruction);
      expect([hint.tagName, hint.className, hint.parentElement?.tagName]).toEqual(['SPAN', 'block text-ink-2', 'LI']);
    });

    it('both coins bought on one day, BTC in two purchases, none in the Log: both totals, and the record', async () => {
      const csv = krakenLedger([
        ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', '-420.0000', '0.0000'],
        ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', '0.0060000000', '0.0000000000'],
        ['S2', '2026-03-20 10:00:00', 'trade', 'EUR', '-280.0000', '0.0000'],
        ['S2', '2026-03-20 10:00:00', 'trade', 'BTC', '0.0040000000', '0.0000000000'],
        ['S3', '2026-03-20 11:00:00', 'trade', 'EUR', '-300.0000', '0.0000'],
        ['S3', '2026-03-20 11:00:00', 'trade', 'ETH', '0.1000000000', '0.0000000000'],
      ]);
      await withRemedies(csv, []);
      expect(startingLine()).toMatch(
        /The Log holds no starting amount\. The file's purchases on 20 Mar 2026 add up to 0,010 BTC for 700,00 € and 0,1 ETH for 300,00 €\./,
      );
      expect(
        screen.getByText(
          'If you bought your whole starting amount on 20 Mar 2026, record it in the Log with that date and those ' +
            'totals. Then choose the file again.',
        ),
      ).toBeTruthy();
    });

    it('both coins bought on one day as the plan splits its starting amount, none in the Log: asks to record it', async () => {
      const csv = krakenLedger([
        ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', '-700.0000', '0.0000'],
        ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', '0.0100000000', '0.0000000000'],
        ['S2', '2026-03-20 10:00:00', 'trade', 'EUR', '-300.0000', '0.0000'],
        ['S2', '2026-03-20 10:00:00', 'trade', 'ETH', '0.1000000000', '0.0000000000'],
      ]);
      await withRemedies(csv, []);
      expect(startingLine()).toMatch(/starting amount\. The Log holds no starting amount\./);
      expect(screen.getByText(record('20 Mar 2026'))).toBeTruthy();
    });

    it('purchases on two days and no lump: no day to record, so no change asked', async () => {
      await withRemedies(bothCoins(['700.0000', '0.0087500000'], ['300.0000', '0.1000000000']), []);
      expect(startingLine()).toMatch(/starting amount\. The Log holds no starting amount\.$/);
    });

    it('past five purchases, the day to record older than the five: it takes the earliest one’s place, and N more', async () => {
      const csv = krakenLedger([
        ['S1', '2026-03-01 09:00:00', 'trade', 'EUR', '-700.0000', '0.0000'],
        ['S1', '2026-03-01 09:00:00', 'trade', 'BTC', '0.0100000000', '0.0000000000'],
        ['S2', '2026-03-01 10:00:00', 'trade', 'EUR', '-300.0000', '0.0000'],
        ['S2', '2026-03-01 10:00:00', 'trade', 'ETH', '0.1000000000', '0.0000000000'],
        ...[2, 3, 4, 5, 6].flatMap((day) => [
          [`B${day}`, `2026-03-0${day} 09:00:00`, 'trade', 'EUR', '-40.0000', '0.0000'] as const,
          [`B${day}`, `2026-03-0${day} 09:00:00`, 'trade', 'BTC', '0.0010000000', '0.0000000000'] as const,
        ]),
      ]);
      await withRemedies(csv, []);
      const shown = [4, 5, 6].map((day) => `0,001 BTC for 40,00 € on ${day} Mar 2026`).join(', ');
      expect(startingLine()).toBe(
        '7 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,010 BTC for 700,00 € on 1 Mar 2026, 0,1 ETH for ' +
          `300,00 € on 1 Mar 2026, ${shown}, and 2 more. The file cannot show whether they are part of your starting ` +
          `amount. The Log holds no starting amount.${record('1 Mar 2026')}`,
      );
    });

    it('several purchases of one coin, the starting amount an estimate in two coins: that coin’s, named', async () => {
      const csv = btcBuys([
        ['S1', '2026-04-01 09:00:00', '500.0000', '0.0060000000', '0.0000'],
        ['S2', '2026-04-10 09:00:00', '200.0000', '0.0024000000', '0.0000'],
      ]);
      await mount(planOf(csv, [lump('one-tap', '700', '0.00875'), lump('one-tap', '300', '0.1', ETH)]));
      expect(startingLine()).toBe(
        '2 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,00600 BTC for 500,00 € on 1 Apr 2026 and 0,00240 ' +
          'BTC for 200,00 € on 10 Apr 2026. The file cannot show whether they are part of your starting amount. The Log holds the ' +
          'BTC part of your starting amount: 0,00875 BTC (estimated) for 700,00 € on 5 Apr 2026.',
      );
    });

    it('purchases of two coins of three, each named coin’s lump in the Log and the third’s too: their parts, named', async () => {
      const SOL = 'SOL' as Entry['coin'];
      const solana = { id: SOL, name: 'Solana', geckoId: 'solana', decimals: 6 } as Plan['coins'][number];
      const three = {
        ...PLAN,
        coins: [...PLAN.coins, solana],
        split: { BTC: '60', ETH: '30', SOL: '10' } as Plan['split'],
      };
      const sol = { ...lump('manual', '100', '0.5', SOL), id: 'aaaaaaaa-0000-4000-8000-000000000043' as EntityId };
      const entries = [lump('manual', '600', '0.0075'), lump('manual', '300', '0.12', ETH), sol];
      const csv = bothCoins(['600.0000', '0.0075000000'], ['300.0000', '0.1000000000']);
      await mount(planOf(csv, entries, three), three);
      expect(startingLine()).toBe(
        '2 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,0075 BTC for 600,00 € on 20 Mar 2026 and 0,10 ETH ' +
          'for 300,00 € on 21 Mar 2026. The file cannot show whether they are part of your starting amount. The Log holds the ' +
          'BTC and ETH parts of your starting amount: 0,0075 BTC for 600,00 € and 0,12 ETH for 300,00 €, both on 5 Apr 2026.',
      );
    });

    it('a purchase of one coin, a lump of the other coin only: the Log holds no starting amount of the first', async () => {
      const csv = btcBuys([['S1', '2026-03-10 09:00:00', '700.0000', '0.0087500000', '0.0000']]);
      await mount(planOf(csv, [lump('manual', '300', '0.12', ETH)]));
      expect(startingLine()).toBe(
        '1 purchase dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,00875 BTC for 700,00 € on 10 Mar 2026. The file ' +
          'cannot show whether it is part of your starting amount. The Log holds no starting amount of BTC.',
      );
    });

    it('purchases of both coins, each coin’s starting amount in the Log on one day: that day once', async () => {
      const csv = bothCoins(['700.0000', '0.0087500000'], ['300.0000', '0.1000000000']);
      await mount(planOf(csv, [lump('manual', '700', '0.00875'), lump('manual', '300', '0.12', ETH)]));
      expect(startingLine()).toBe(
        '2 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,00875 BTC for 700,00 € on 20 Mar 2026 and 0,10 ETH ' +
          'for 300,00 € on 21 Mar 2026. The file cannot show whether they are part of your starting amount. The Log holds your ' +
          'starting amount as 0,00875 BTC for 700,00 € and 0,12 ETH for 300,00 €, both on 5 Apr 2026.',
      );
    });

    it('purchases of both coins, one coin’s starting amount in the Log: part of it, then none of the other', async () => {
      const csv = bothCoins(['700.0000', '0.0087500000'], ['300.0000', '0.1000000000']);
      await mount(planOf(csv, [lump('manual', '700', '0.00875')]));
      expect(startingLine()).toBe(
        '2 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: 0,00875 BTC for 700,00 € on 20 Mar 2026 and 0,1 ETH ' +
          'for 300,00 € on 21 Mar 2026. The file cannot show whether they are part of your starting amount. The Log holds part of ' +
          'your starting amount as 0,00875 BTC for 700,00 € on 5 Apr 2026. It holds no starting amount of ETH.',
      );
    });

    it('past five purchases, the latest five and how many came earlier', async () => {
      const csv = btcBuys(
        [1, 2, 3, 4, 5, 6, 7].map((day) => [
          `S${day}`,
          `2026-03-0${day} 09:00:00`,
          '40.0000',
          '0.0010000000',
          '0.0000',
        ]),
      );
      await withRemedies(csv, []);
      const shown = [3, 4, 5, 6, 7].map((day) => `0,001 BTC for 40,00 € on ${day} Mar 2026`).join(', ');
      expect(startingLine()).toBe(
        `7 purchases dated on or before 20 Apr 2026, 15 days after your first buy day, not imported: ${shown}, and 2 earlier. The file cannot show ` +
          'whether they are part of your starting amount. The Log holds no starting amount.',
      );
    });

    it('never asks to record a purchase each or as an extra buy, nor to record it while the Log holds one', async () => {
      for (const entries of [[], [lump('manual', '1000', '0.0125')], [lump('one-tap', '1000', '0.01219512')]]) {
        await withRemedies(march20, entries);
        expect(startingLine()).not.toMatch(entries.length === 0 ? /record each|extra buy/i : /record|extra buy/i);
        cleanup();
      }
    });
  });

  it('word a purchase with a fee of 0 without a fee, and one with a fee with it', async () => {
    await mount(planOf(TRADE_REPUBLIC_OCTOBER, fixture.entries, PLAN, 'Trade Republic'), PLAN, 'trade-republic');
    expect(lines('Monthly buys (3)')).toEqual([
      'Monthly buy for October 2026: 0,0012 BTC for 70,00 €, fee 1,00 €, on 5 Oct 2026.',
      'Monthly buy for October 2026: 0,012 ETH for 30,00 €, fee 1,00 €, on 5 Oct 2026.',
      'Monthly buy for October 2026: 0,00005 BTC for 4,50 €, on 7 Oct 2026.',
    ]);
  });

  it('word one purchase with a fee of 0 that replaces an estimate without a fee', async () => {
    const csv = btcBuys([['T1', '2026-10-05 09:00:00', '70.0000', '0.0012000000', '0.0000']]);
    await mount(planOf(csv, [...fixture.entries, ONE_TAP_OCTOBER]));
    expect(lines('Estimates it replaces (1)')).toEqual([
      'Monthly buy for October 2026: the estimate of 0,00119 BTC at Bitvavo for 70,00 € becomes 0,00120 BTC at Kraken ' +
        'for 70,00 €, on 5 Oct 2026.',
    ]);
  });

  it('names a buy imported earlier that the file now shows as cancelled, and says to delete it', async () => {
    const rows = TRADE_REPUBLIC_OCTOBER.split('\n');
    const before = rows.filter((row) => !row.includes('BUY_CANCELLED')).join('\n');
    const first = planOf(before, fixture.entries, PLAN, 'Trade Republic');
    await mount(planOf(TRADE_REPUBLIC_OCTOBER, [...fixture.entries, ...first.entries], PLAN, 'Trade Republic'));
    expect(texts()).toContain(
      'Your Log has 1 entry imported earlier that this file shows as cancelled: 0,005 ETH for 15,00 € on ' +
        '13 Oct 2026. Delete it in the Log.',
    );
  });

  /** The plan of the whole October file over a Log that imported it before its two cancellations. */
  const twoCancelled = () => {
    const rows = TRADE_REPUBLIC_OCTOBER.split('\n');
    const cancel = rows.find((row) => row.includes('BUY_CANCELLED')) as string;
    const second = cancel
      .replace('2026-10-13T10:05', '2026-10-07T06:05')
      .replace('"ETH"', '"BTC"')
      .replace('"-0.005"', '"-0.00005"')
      .replace('"15.00"', '"4.50"')
      .replace(/000000000012"/, '000000000099"');
    const before = rows.filter((row) => !row.includes('BUY_CANCELLED')).join('\n');
    const first = planOf(before, fixture.entries, PLAN, 'Trade Republic');
    const whole = [...rows, second].join('\n');
    return planOf(whole, [...fixture.entries, ...first.entries], PLAN, 'Trade Republic');
  };

  it('names two buys imported earlier that the file now shows as cancelled, and says to delete them', async () => {
    await mount(twoCancelled());
    expect(texts()).toContain(
      'Your Log has 2 entries imported earlier that this file shows as cancelled: 0,00005 BTC for 4,50 € on ' +
        '7 Oct 2026 and 0,005 ETH for 15,00 € on 13 Oct 2026. Delete them in the Log.',
    );
  });

  // Review: "A Trade Republic export that ends before the cancellation is imported first: it stores buy B1 as May's
  // monthly buy and tombstones the estimate. ... Result: May has no live entry at all."
  it('says deleting a named monthly buy leaves its month without the estimate it replaced', async () => {
    const shown = twoCancelled();
    const tap = { ...ONE_TAP_OCTOBER, deletedAt: CONTEXT.now };
    const [one, two] = shown.cancelled as [
      ExchangeImportPlan['cancelled'][number],
      ExchangeImportPlan['cancelled'][number],
    ];
    await mount({ ...shown, cancelled: [{ ...one, estimates: [tap] }, two] });
    expect(texts()).toContain(
      'Your Log has 2 entries imported earlier that this file shows as cancelled: 0,00005 BTC for 4,50 € on ' +
        '7 Oct 2026 and 0,005 ETH for 15,00 € on 13 Oct 2026. Delete them in the Log. Deleting them leaves BTC for ' +
        'October 2026 without its estimate, which this import cannot bring back. Record that month again in the Log ' +
        'if you bought in it.',
    );
  });

  it('names each coin and month left without an estimate, and an entry with no amount by its units', async () => {
    const shown = twoCancelled();
    const [one] = shown.cancelled as [ExchangeImportPlan['cancelled'][number]];
    const tap = (coin: string, slot: string) =>
      anEntry({ coin: coin as Entry['coin'], slot: slot as Entry['slot'], source: 'one-tap', deletedAt: CONTEXT.now });
    const bare = { ...one.entry, id: 'aaaaaaaa-0000-4000-8000-000000000041' as EntityId, amount: null };
    const estimates = [tap('ETH', '2026-10'), tap('BTC', '2026-10'), tap('BTC', '2026-09')];
    await mount({
      ...shown,
      cancelled: [
        { entry: one.entry, estimates },
        { entry: bare, estimates: [] },
      ],
    });
    expect(texts()).toContain(
      'Your Log has 2 entries imported earlier that this file shows as cancelled: 0,00005 BTC for 4,50 € on ' +
        '7 Oct 2026 and 0,00005 BTC on 7 Oct 2026. Delete them in the Log. Deleting them leaves BTC for ' +
        'September 2026, BTC for October 2026, and ETH for October 2026 without their estimates, which this import ' +
        'cannot bring back. Record those months again in the Log if you bought in them.',
    );
  });

  // Brand: "formats each cancelled item's units alone, so one sentence shows one coin at different places".
  it('shows two cancelled entries of one coin at the places the most precise of them needs', async () => {
    const shown = twoCancelled();
    const [one] = shown.cancelled as [ExchangeImportPlan['cancelled'][number]];
    const wider = { ...one.entry, id: 'aaaaaaaa-0000-4000-8000-000000000042' as EntityId, units: units('0.001') };
    await mount({ ...shown, cancelled: [one, { entry: wider, estimates: [] }] });
    expect(texts()).toContain(
      'Your Log has 2 entries imported earlier that this file shows as cancelled: 0,00005 BTC for 4,50 € on ' +
        '7 Oct 2026 and 0,00100 BTC for 4,50 € on 7 Oct 2026. Delete them in the Log.',
    );
  });

  it('names a receipt imported earlier with fewer units in the Log than in the file, with both figures', async () => {
    const first = planOf(KRAKEN_OCTOBER, fixture.entries);
    const log = first.entries.map((entry) => (entry.kind === 'held' ? { ...entry, units: units('0.00003') } : entry));
    await mount(planOf(KRAKEN_OCTOBER, [...fixture.entries, ...log]));
    expect(texts()).toContain(
      'A Coins added entry of 16 Oct 2026 imported earlier holds 0,00003 BTC in the Log and 0,00005 BTC in this ' +
        "file. Change its units in the Log to the file's.",
    );
  });

  // Review: "A suffix export holding only the 3 Dec row is imported first; the whole file folds both rows at 1 Dec,
  // and the short line names only the units."
  it('names the date the file gives a receipt imported earlier when the Log holds another', async () => {
    const first = planOf(KRAKEN_OCTOBER, fixture.entries);
    const log = first.entries.map((entry) =>
      entry.kind === 'held' ? { ...entry, units: units('0.00003'), date: date('2026-10-18') } : entry,
    );
    await mount(planOf(KRAKEN_OCTOBER, [...fixture.entries, ...log]));
    expect(texts()).toContain(
      'A Coins added entry of 18 Oct 2026 imported earlier holds 0,00003 BTC in the Log and 0,00005 BTC in this ' +
        "file. The file dates it 16 Oct 2026. Change its units, and its date, in the Log to the file's.",
    );
  });

  // "Each line left out names Trade Republic for its export: coins received without a purchase with their count,
  // coins sent out, rows within it, the benefit credits apart from other money, and a cancelled trade by line."
  it("names each row of a Trade Republic export left out in Trade Republic's words", async () => {
    await mount(planOf(TRADE_REPUBLIC_OCTOBER, [], PLAN, 'Trade Republic'), PLAN, 'trade-republic');
    expect(lines('Left out (9)')).toEqual([
      'Staking rewards and coins sent in to Trade Republic, not imported: 0,00012 ETH in 1 row. Record rewards ' +
        'with Add coins you already have, and your own coins coming back with Log coins you moved.',
      'Coins sent out of Trade Republic that match no move of the same units in the Log: 0,0001 BTC. If you have ' +
        'not recorded them, record each with Log coins you moved.',
      '1 exchange of one coin for another, not imported: the file gives no amount in EUR for it.',
      '1 row of money with no coin, such as a card payment, interest, or a transfer, not imported.',
      '1 Saveback cash credit, not imported; any purchase made with it is read like your other purchases.',
      '2 rows within Trade Republic, part of migrations that cancel out at one moment: they change no entry.',
      'Lines 12 and 13 are a trade and its cancellation, so they were left out.',
      'Line 16 could not be read, so it was left out.',
      '1 row of another type, such as a share or a fund, not imported.',
    ]);
  });

  // "One cause per sentence, each naming its lines: a trade and the cancellation that pairs with it, a cancellation
  // of a buy, or of a sale, with no unpaired earlier trade of its side that could be read, and a row that could not
  // be read."
  // The pairs are counted as a figure; past the cap the list shows its first 6 lines and "N more". The reader's groups,
  // set by hand.
  it.each<[string, ExchangeImportPlan['leftOut'], string[]]>([
    [
      'one of each cause',
      [
        { reason: 'cancelled', count: 1, lines: [6, 7], by: [] },
        { reason: 'unpaired', count: 1, lines: [9], by: [] },
        { reason: 'unpaired-sale', count: 1, lines: [3], by: [] },
        { reason: 'unreadable', count: 1, lines: [11], by: [] },
      ],
      [
        'Lines 6 and 7 are a trade and its cancellation, so they were left out.',
        'Line 9 is the cancellation of a buy, so it was left out. No unpaired earlier buy of the same coin, units, ' +
          'and amount could be read from this file.',
        'Line 3 is the cancellation of a sale, so it was left out. No unpaired earlier sale of the same coin, units, ' +
          'and amount could be read from this file.',
        'Line 11 could not be read, so it was left out.',
      ],
    ],
    [
      'several of each cause',
      [
        { reason: 'cancelled', count: 3, lines: [2, 3, 4, 5, 6, 7], by: [] },
        { reason: 'unpaired', count: 2, lines: [9, 10], by: [] },
        { reason: 'unpaired-sale', count: 2, lines: [14, 15], by: [] },
        { reason: 'unreadable', count: 2, lines: [11, 12], by: [] },
      ],
      [
        'Lines 2, 3, 4, 5, 6, and 7 are 3 trades and their cancellations, so they were left out.',
        'Lines 9 and 10 are cancellations of buys, so they were left out. No unpaired earlier buys of the same ' +
          'coin, units, and amount could be read from this file.',
        'Lines 14 and 15 are cancellations of sales, so they were left out. No unpaired earlier sales of the same ' +
          'coin, units, and amount could be read from this file.',
        'Lines 11 and 12 could not be read, so they were left out.',
      ],
    ],
    [
      'pairs and lone cancellations past the cap',
      [
        { reason: 'cancelled', count: 4, lines: [2, 3, 4, 5, 6, 7, 8, 9], by: [] },
        { reason: 'unpaired', count: 7, lines: [20, 21, 22, 23, 24, 25, 26], by: [] },
      ],
      [
        'Lines 2, 3, 4, 5, 6, 7, and 2 more are 4 trades and their cancellations, so they were left out.',
        'Lines 20, 21, 22, 23, 24, and 2 more are cancellations of buys, so they were left out. No unpaired earlier ' +
          'buys of the same coin, units, and amount could be read from this file.',
      ],
    ],
  ])('names the lines of a Trade Republic export left out by cause: %s', async (_, leftOut, expected) => {
    const read = planOf(TRADE_REPUBLIC_OCTOBER, [], PLAN, 'Trade Republic');
    const shown = { ...read, leftOut, withdrawals: { logged: [], notLogged: [] } };
    await mount(shown, PLAN, 'trade-republic');
    expect(lines(`Left out (${expected.length})`)).toEqual(expected);
  });

  it('names a withdrawal the Log has as a move, and cuts a long list of lines short', async () => {
    const move = anEntry({
      id: 'aaaaaaaa-0000-4000-8000-000000000040' as EntityId,
      kind: 'move',
      coin: BTC,
      date: date('2026-10-07'),
      amount: null,
      units: units('0.00502'),
      slot: null,
      venue: 'Kraken',
      to: 'Ledger',
      received: units('0.005'),
      source: 'manual',
    });
    const triple = (refid: string): [string, string, string, string, string, string][] =>
      ['EUR', 'BTC', 'ETH'].map((asset) => [refid, '2026-10-12 09:00:00', 'trade', asset, '1.0000', '0.0000']);
    const withdrawal = KRAKEN_LEFT_OUT.split('\n').find((line) => line.includes('withdrawal')) as string;
    const csv = `${krakenLedger([...triple('T1'), ...triple('T2'), ...triple('T3')])}\n${withdrawal}`;
    await mount(planOf(csv, [move]));
    expect(lines('Left out (2)')).toEqual([
      'Coins sent out of Kraken that match a move in the Log: 0,00502 BTC.',
      'Lines 2, 3, 4, 5, 6, and 4 more could not be read or matched to the other rows of their trades, so they were left out.',
    ]);
  });

  it('with every section empty, says there is nothing to add and counts the rows imported or deleted earlier', async () => {
    const first = planOf(KRAKEN_OCTOBER, fixture.entries);
    const [one, ...rest] = first.entries as [Entry, ...Entry[]];
    const deleted = { ...one, deletedAt: instant('2026-10-20T11:00:00Z') };
    await mount(planOf(KRAKEN_OCTOBER, [...fixture.entries, deleted, ...rest]));
    expect(texts()).toEqual([
      'Nothing to add from this file.',
      'Imported earlier, not added: 4.',
      'Deleted earlier on this device, not added: 1.',
    ]);
    expect(sections()).toEqual([]);
  });

  it("names the file's currencies when none is the plan's, and still adds the coins received at no cost", async () => {
    const usd = KRAKEN_OCTOBER.replaceAll('"EUR"', '"USD"');
    await mount(planOf(usd, fixture.entries));
    expect(texts().slice(0, 2)).toEqual([
      'Adds 1 entry: 1 Coins added entry at no cost.',
      "No purchase or sale in this file is in EUR, this plan's currency: they are in USD. Amounts are never converted.",
    ]);
    expect(lines('Left out (1)')).toEqual(['4 purchases and sales in USD, not imported: amounts are never converted.']);
  });

  it('counts the units cut and the fees taken in the coin', async () => {
    const csv = krakenLedger([
      ['T1', '2026-10-05 09:00:00', 'trade', 'EUR', '-70.0000', '0.0000'],
      ['T1', '2026-10-05 09:00:00', 'trade', 'BTC', '0.00120000000001', '0.0000010000'],
    ]);
    await mount(planOf(csv, fixture.entries));
    expect(texts()).toEqual([
      'Adds 1 entry: 1 monthly buy.',
      'Units cut to 10 decimal places: 1 entry.',
      "Fees taken in the coin, valued at the trade's own price: 1 entry.",
    ]);
  });

  it('follows three coins outside the list with one rule, under the list', async () => {
    const csv = krakenLedger(
      ['FLOW', 'MINA', 'KAVA'].flatMap((asset, n) => [
        [`O${n}`, '2026-10-12 09:00:00', 'trade', 'EUR', '-10.0000', '0.0000'] as const,
        [`O${n}`, '2026-10-12 09:00:00', 'trade', asset, '2.0000000000', '0.0000000000'] as const,
      ]),
    );
    await mount(planOf(csv, fixture.entries));
    expect(lines('Left out (3)')).toEqual(
      ['FLOW', 'MINA', 'KAVA'].map((coin) => `${coin} is not in the coin list, so 1 ${coin} transaction was left out.`),
    );
    const list = screen.getByRole('list', { name: 'Left out (3)' });
    const [rule, ...more] = screen.getAllByRole('button', { name: 'Show the rule' });
    expect(more).toHaveLength(0);
    if (rule === undefined) throw new Error('the rule under the list');
    expect(list.contains(rule)).toBe(false);
    expect(list.compareDocumentPosition(rule) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
