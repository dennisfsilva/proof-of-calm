'use client';

import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { type ReactNode, useState } from 'react';
import { cn } from '#lib/utils';

// One of a few (docs/DESIGN.md §8), on Base UI's ToggleGroup: toggle buttons with exactly one pressed. A plain toggle
// group empties when the pressed one is pressed again; this one keeps it. Each option takes its longest word's width and
// an equal share of the rest, so words break inside it before it moves to a further row. It draws the line at its top
// and at its left, over its neighbour's edge; the outer ones lie under the group's own, which cuts them, and the
// least height and width make up for them. The group fills its column, since its own width would be its longest words';
// a word longer than the group breaks. The group cuts its corners too, so an option's focus ring lies inside it.
// `even` is for words as short as "5Y": there a longer word breaks before the options of a row lose their equal widths,
// and four to six options with no room for one row stand in two, as even as they can be (`SHARE`).

type ChoiceProps<Value extends string> = {
  /** Names the group, such as "How far back". */
  'aria-label': string;
  options: readonly { readonly value: Value; readonly label: ReactNode }[];
  value?: Value;
  /** Without it, or a `value`, the first option starts chosen. */
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  /** Options of equal width in each row, in smaller type, at most 420 px in all: the chart's ranges. */
  even?: boolean;
  className?: string;
};

const OPTION =
  '-mt-[1.25px] -ml-[1.25px] min-h-[calc(var(--target)+1.25px)] min-w-[calc(var(--target)+1.25px)] cursor-pointer wrap-break-word border-ink border-t-[1.25px] border-l-[1.25px] py-1 font-medium text-ink rounded-none not-data-pressed:hover:bg-wash focus-visible:-outline-offset-5 data-pressed:bg-ink data-pressed:font-semibold data-pressed:text-on-ink data-pressed:focus-visible:outline-on-ink';

/** By the number of `even` options: in a group narrower than their least widths together, the share of a row for each. */
const SHARE: Readonly<Record<number, string>> = {
  4: '@max-[11rem]:basis-1/2',
  5: '@max-[13.75rem]:basis-1/3',
  6: '@max-[16.5rem]:basis-1/3',
};

function Choice<Value extends string>({
  'aria-label': label,
  options,
  value,
  defaultValue,
  onValueChange,
  even = false,
  className,
}: ChoiceProps<Value>) {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value);
  const chosen = value ?? own;
  return (
    <ToggleGroup
      data-slot="choice"
      aria-label={label}
      value={chosen === undefined ? [] : [chosen]}
      onValueChange={(pressed) => {
        const next = options.find((option) => option.value === pressed[0]);
        if (next === undefined) return;
        setOwn(next.value);
        onValueChange?.(next.value);
      }}
      className={cn(
        'flex w-full flex-wrap overflow-hidden rounded-control border-[1.25px] border-ink',
        // In rem, so that large text takes a further row only where the page has no room.
        even && '@container max-w-[26.25rem]',
        className,
      )}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          data-slot="choice-option"
          className={cn(
            OPTION,
            even ? cn('grow basis-0 px-1 text-small', SHARE[options.length]) : 'w-min flex-auto px-2.5 text-body',
          )}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export { Choice, type ChoiceProps };
