'use client';

import type { Coin, CoinId } from '@proofofcalm/core';
import { Button } from '@proofofcalm/ui/components/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@proofofcalm/ui/components/field';
import { Input, NumericInput } from '@proofofcalm/ui/components/input';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import { COIN_REQUEST_ADDRESS } from '../../../lib/contact';
import { addCoin, type CoinSplitValue, MAX_COINS, removeCoin, type SplitIssue, setShare } from '../lib/split';
import { CoinRule } from './coin-rule';

// The coins of a plan and their split (docs/DOMAIN.md §2.1), controlled by the host: Settings' Coins
// & split tab, onboarding's coins step and the simulator. The catalogue is a plain list of the coins
// not in the plan, never a suggestion (ADR-0009): a search field finds a coin by a prefix of its
// ticker or of a word of its name, folded for case and accents, and the full list stays folded behind
// Show all; neither shows a rank, price or change (ADR-0052, "The picker"). Under it, at all times, the
// rule the list follows, its last sentence dated once a review ran, and an email link only once a
// request address is set (`CoinRule`). Each share is a numeric field (ADR-0034) that shows its own
// reading or precision message; the sum message sits on the split and describes every share. Adding a coin clears the search and moves focus to its share, removing
// one to the first share (to the search field when none is left), so the keyboard never lands on a
// button that is gone. A row is the label across its width and, under it, the share at one width on
// every row (room for "100" in tabular figures, 5rem) with Remove after it, so the field never narrows
// to make room for a longer Remove label. A coin the host keeps (`kept`) shows no Remove. A host's line under a
// coin to add (`describe`, the simulator's closes) describes its button.

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/gu, ' ').trim();

/** A prefix of the ticker, or of the name from the start of any of its words. */
function matches(coin: Coin, query: string): boolean {
  if (fold(coin.id).startsWith(query)) return true;
  const name = fold(coin.name);
  for (let at = 0; at < name.length; at += 1) {
    const start = at === 0 || /[^\p{L}\p{N}]/u.test(name.charAt(at - 1));
    if (start && name.startsWith(query, at)) return true;
  }
  return false;
}

/**
 * A coin named once when its name is exactly its ticker (XRP), else with the ticker in brackets:
 * a case-blind match would name common words once, as "Stable is in your plan.".
 */
const naming = (coin: Coin) => ({
  coin: coin.name,
  ticker: coin.id,
  named: coin.name === coin.id ? 'once' : 'other',
});

export type CoinEditorProps = {
  readonly value: CoinSplitValue;
  readonly catalogue: readonly Coin[];
  /** From `coinSplit`: the issues of the coins and the split. */
  readonly issues: readonly SplitIssue[];
  readonly onChange: (value: CoinSplitValue) => void;
  /** `hidden` under a host's own heading (onboarding): the legend still names the group for screen readers. */
  readonly legend?: 'shown' | 'hidden' | undefined;
  /** A host's line under a coin's row, in its share's description (the simulator's line on a coin's closes). */
  readonly notes?: Readonly<Partial<Record<CoinId, string>>> | undefined;
  /** A sole coin offers Remove too, for a host whose split may be empty (the simulator); a plan's never is. */
  readonly allowEmpty?: boolean | undefined;
  /** Where "Missing a coin?" asks for a coin; no email link while null (`lib/contact.ts`). */
  readonly requestAddress?: string | null | undefined;
  /** The catalogue's last quarterly review, which the rule's last sentence dates (`CoinRule`); undated while null. */
  readonly reviewed?: string | null | undefined;
  /** Coins that stay in the plan, so with no Remove (Settings: a coin off the list with live entries, DOMAIN §6). */
  readonly kept?: ReadonlySet<CoinId> | undefined;
  /** A host's line under a coin to add, its button's description (the simulator's closes); none while undefined. */
  readonly describe?: ((coin: Coin) => string | undefined) | undefined;
};

export function CoinEditor({
  value,
  catalogue,
  issues,
  onChange,
  legend = 'shown',
  notes,
  allowEmpty = false,
  requestAddress = COIN_REQUEST_ADDRESS,
  reviewed,
  kept,
  describe,
}: CoinEditorProps) {
  const t = useTranslations('plan.coins');
  const input = useTranslations('errors.input');
  const locale = useLocale();
  const sumId = useId();
  const listId = useId();
  const fields = useRef(new Map<CoinId, HTMLInputElement>());
  const searchField = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  // A coin's share, or 'add' for the search field once no share is left.
  const focusNext = useRef<CoinId | 'add' | null>(null);

  useEffect(() => {
    const id = focusNext.current ?? null;
    if (id === null) return;
    focusNext.current = null;
    if (id === 'add') searchField.current?.focus();
    else fields.current.get(id)?.focus();
  });

  const full = value.coins.length >= MAX_COINS;
  const offSum = issues.some((issue) => issue.code === 'split-sum');
  const inPlan = (coin: Coin) => value.coins.some((current) => current.id === coin.id);
  // A listed coin whose ticker the plan holds as another coin (another CoinGecko id) says so, never "in your plan".
  const held = (coin: Coin) => {
    const own = value.coins.find((current) => current.id === coin.id);
    if (own === undefined || own.geckoId === coin.geckoId) return t('in-plan', naming(coin));
    const same = own.name === coin.name ? 'yes' : 'other';
    return t('sharesTicker', { listed: coin.name, ticker: coin.id, coin: own.name, same });
  };
  // Alphabetical by the name shown, in the UI locale's collation (docs/LEGAL.md §3 item 3).
  const byName = new Intl.Collator(locale).compare;
  const sorted = [...catalogue].sort((a, b) => byName(a.name, b.name));
  const available = sorted.filter((coin) => !inPlan(coin));
  const typed = query.trim();
  const folded = fold(query);
  const found = folded === '' ? [] : sorted.filter((coin) => matches(coin, folded));
  const shown = folded === '' ? (open ? available : []) : found;
  // A plural writes the figure, never ICU's '#' (docs/CONTENT-STYLE.md §4). The list holds about 100 coins, so a
  // count never reaches a group separator and its digits read the same in every country's format.
  const counted = (count: number) => ({ count, figure: String(count) });
  const status =
    folded === '' ? '' : found.length === 0 ? t('none', { query: typed }) : t('count', counted(found.length));
  const message = (id: CoinId) => {
    const issue = issues.find((candidate) => candidate.path[0] === 'split' && candidate.path[1] === id);
    if (issue === undefined) return null;
    if (issue.code === 'split-precision') return t('issue.split-precision');
    if (issue.code === 'number-invalid') return input('number-invalid', { example: issue.example });
    if (issue.code === 'number-empty' || issue.code === 'number-negative') return input(issue.code);
    return null;
  };
  const add = (coin: Coin) => {
    focusNext.current = coin.id;
    setQuery('');
    onChange(addCoin(value, coin));
  };
  const remove = (id: CoinId) => {
    const next = removeCoin(value, id);
    focusNext.current = next.coins[0]?.id ?? 'add';
    onChange(next);
  };

  return (
    <fieldset className="flex min-w-0 flex-col gap-stack-md" aria-describedby={offSum ? sumId : undefined}>
      <legend className={legend === 'hidden' ? 'sr-only' : 'mb-stack-sm font-medium text-16 text-ink'}>
        {t('legend')}
      </legend>
      <ul className="flex flex-col gap-stack-sm">
        {value.coins.map((coin) => {
          const own = message(coin.id);
          const note = notes?.[coin.id];
          return (
            <li key={coin.id}>
              <Field invalid={offSum || own !== null} className="min-w-0">
                <FieldLabel>{t('share', { coin: coin.name })}</FieldLabel>
                <div className="flex flex-wrap items-center gap-target-gap">
                  <div className="w-20 shrink-0">
                    <NumericInput
                      ref={(element: HTMLInputElement | null) => {
                        if (element === null) fields.current.delete(coin.id);
                        else fields.current.set(coin.id, element);
                      }}
                      value={value.shares[coin.id] ?? ''}
                      onChange={(event) => onChange(setShare(value, coin.id, event.currentTarget.value))}
                      aria-describedby={offSum ? sumId : undefined}
                    />
                  </div>
                  {(allowEmpty || value.coins.length > 1) && kept?.has(coin.id) !== true && (
                    <Button variant="secondary" onClick={() => remove(coin.id)}>
                      {t('remove', { coin: coin.name })}
                    </Button>
                  )}
                </div>
                {own !== null && <FieldError>{own}</FieldError>}
                {note !== undefined && <FieldDescription>{note}</FieldDescription>}
              </Field>
            </li>
          );
        })}
      </ul>
      {offSum && (
        <p id={sumId} className="text-13 text-negative">
          {t('issue.split-sum')}
        </p>
      )}
      {full && <p className="text-14 text-ink-2">{t('limit', { max: MAX_COINS })}</p>}
      {!full && (
        <div className="flex flex-col gap-stack-sm">
          <Field className="min-w-0">
            <FieldLabel>{t('search')}</FieldLabel>
            <Input
              ref={searchField}
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
            <FieldDescription>{t('description')}</FieldDescription>
          </Field>
          {/* Polite, and kept in the tree while empty, so the count is read as it changes. */}
          <p role="status" aria-live="polite" className="text-14 text-ink-2 empty:sr-only">
            {status}
          </p>
          {shown.length > 0 && (
            <ul
              aria-label={folded === '' ? t('results') : t('matching')}
              className="flex flex-wrap items-center gap-target-gap"
            >
              {shown.map((coin) => {
                const line = inPlan(coin) ? undefined : describe?.(coin);
                const lineId = `${listId}-${coin.id}`;
                return (
                  <li key={coin.id} className={describe && 'flex flex-col items-start gap-stack-xs'}>
                    {inPlan(coin) ? (
                      <p className="text-14 text-ink-2">{held(coin)}</p>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => add(coin)}
                        aria-describedby={line === undefined ? undefined : lineId}
                      >
                        {t('addCoin', naming(coin))}
                      </Button>
                    )}
                    {line !== undefined && (
                      <p id={lineId} className="text-14 text-ink-2">
                        {line}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {folded === '' && available.length > 0 && (
            <Button variant="secondary" className="self-start" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? t('fold.hide') : t('fold.show', counted(available.length))}
            </Button>
          )}
        </div>
      )}
      <CoinRule query={typed} requestAddress={requestAddress} reviewed={reviewed} />
    </fieldset>
  );
}
