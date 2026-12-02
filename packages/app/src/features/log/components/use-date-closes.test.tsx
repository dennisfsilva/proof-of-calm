// @vitest-environment jsdom
import type { CoinId, CurrencyCode } from '@proofofcalm/core';
import { act, cleanup, renderHook } from '@testing-library/react';
import { type ReactNode, StrictMode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import type { DayCloses } from '../../../lib/closes/file-closes';
import type { FormState } from '../lib/form';
import { type LoadDayCloses, useDateCloses } from './use-date-closes';

// The closes the Log form fills an earlier date with (docs/DOMAIN.md §6, Fill a form row): one read per open form, at
// its first earlier date, kept for the form's life; a failure is not kept, so the next date change asks again.

afterEach(cleanup);

type Answer = DayCloses | 'failed' | 'off';
type Call = { readonly coins: readonly CoinId[]; answer(result: Answer): Promise<void> };

/** A loader whose reads wait until the test answers them. */
function waitingLoad(): { readonly load: LoadDayCloses; readonly calls: Call[] } {
  const calls: Call[] = [];
  const load: LoadDayCloses = (_plan, coins) =>
    new Promise<Answer>((resolve) => {
      calls.push({ coins, answer: (result) => act(async () => resolve(result)) });
    });
  return { load, calls };
}

const BTC = 'BTC' as CoinId;
const coins = [BTC];
const plan = { coins: [{ id: BTC, geckoId: 'bitcoin' }] };
const initial: FormState = {
  kind: 'extra',
  date: '2026-10-20',
  slot: null,
  fee: '',
  venue: '',
  note: '',
  rows: [{ source: null, coin: BTC, decimals: 8, amount: '', units: '', price: '', derived: null }],
};
const closes: DayCloses = () => null;

type Props = { date: string; form?: FormState; currency?: CurrencyCode };

function mount(load: LoadDayCloses, strict = false) {
  const wrapper = ({ children }: { children: ReactNode }) => (strict ? <StrictMode>{children}</StrictMode> : children);
  return renderHook(
    ({ date, form = initial, currency = 'EUR' }: Props) =>
      useDateCloses({ date, initial: form, plan, coins, currency, load }),
    { wrapper, initialProps: { date: '2026-10-20' } as Props },
  );
}

describe('useDateCloses', () => {
  it('reads nothing on the opening day or later, nor for a partly typed date, a sale or no coin', () => {
    const { load, calls } = waitingLoad();
    const { result, rerender } = mount(load);
    rerender({ date: '2026-10-21' });
    rerender({ date: '2026-09' });
    rerender({ date: '2026-09-20', form: { ...initial, kind: 'sell' } });
    expect(result.current).toEqual({ closes: null, status: 'idle' });
    expect(calls).toEqual([]);
  });

  it('reads once at the first earlier date and keeps the answer across dates', async () => {
    const { load, calls } = waitingLoad();
    const { result, rerender } = mount(load);
    rerender({ date: '2026-09-20' });
    expect(result.current.status).toBe('loading');
    rerender({ date: '2026-09-19' });
    expect(calls.map((call) => call.coins)).toEqual([coins]);
    await calls[0]?.answer(closes);
    expect(result.current).toEqual({ closes, status: 'ready' });
    rerender({ date: '2026-10-20' });
    rerender({ date: '2026-08-01' });
    expect(result.current).toEqual({ closes, status: 'ready' });
    expect(calls).toHaveLength(1);
  });

  it('reads once under StrictMode', async () => {
    const { load, calls } = waitingLoad();
    const { result, rerender } = mount(load, true);
    rerender({ date: '2026-09-20' });
    expect(calls).toHaveLength(1);
    await calls[0]?.answer(closes);
    expect(result.current.status).toBe('ready');
  });

  it('asks again at the next date change after a failure, and keeps an answer that is off', async () => {
    const { load, calls } = waitingLoad();
    const { result, rerender } = mount(load);
    rerender({ date: '2026-09-20' });
    await calls[0]?.answer('failed');
    expect(result.current).toEqual({ closes: null, status: 'failed' });
    expect(calls).toHaveLength(1);
    rerender({ date: '2026-09-21' });
    expect(result.current.status).toBe('loading');
    expect(calls).toHaveLength(2);
    await calls[1]?.answer('off');
    rerender({ date: '2026-09-22' });
    expect(result.current).toEqual({ closes: null, status: 'off' });
    expect(calls).toHaveLength(2);
  });

  it('counts a loader that throws, as an import that cannot load offline, as a failure', async () => {
    const { result, rerender } = mount(() => Promise.reject(new Error('offline')));
    rerender({ date: '2026-09-20' });
    await act(async () => {});
    expect(result.current.status).toBe('failed');
  });
});
