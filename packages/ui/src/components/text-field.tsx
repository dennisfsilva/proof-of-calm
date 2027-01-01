import type { ComponentProps, ReactNode } from 'react';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// One field for a text, an amount or a date (docs/DESIGN.md §8). Plain HTML and no Base UI Field, whose
// `aria-describedby` comes only once React runs: a page of the site has no React, and its script finds the parts by
// their ids, writes the words and the error, and sets `aria-invalid`. So the places of both are always there, hidden
// while empty, and `aria-invalid` alone draws a wrong field.
//
// A date's words lie over the browser's own field in one grid cell, in the flow, so the box grows with them. They
// cover its text and leave its border and its calendar free; presses go through them. The places are those of the
// input's text: its padding and its border of 1.25 px. A wrong field's border is 2 px, shadow included.
// The padding is the drawing's 14 px and grows with the text, but not past 6 % of the field: in a narrow box Chromium
// cuts the first digit of its own date, and "31/12/2026" then reads as another real day.
//
// Chromium's calendar button takes the focus inside the input, which then matches `:focus-within` and neither `:focus`
// nor `:focus-visible`. So `:focus-within` marks the box and hides the words, and the box names the whole line itself.

const INPUT =
  'peer col-start-1 row-start-1 min-h-action w-full min-w-0 appearance-none rounded-control border-[1.25px] border-line-2 bg-background px-[clamp(14px,6%,0.875rem)] text-left text-body text-ink placeholder:text-ink-3 placeholder:opacity-100 focus-within:border-ink focus-within:outline-[1.5px] focus-within:outline-ink focus-within:outline-solid focus-within:outline-offset-0 aria-invalid:border-ink aria-invalid:shadow-[inset_0_0_0_0.75px_var(--ink)] forced-colors:aria-invalid:border-2 [&::-webkit-date-and-time-value]:text-left';

// The room at the right is the drawing's 42 px, until large text makes the browser's calendar button need more.
// Under a finger the day is turned on a wheel and not typed, so there the words stay and turn with it.
const WORDS =
  'pointer-events-none col-start-1 row-start-1 my-[2.25px] mr-[calc(max(42px,clamp(14px,6%,0.875rem)+--spacing(4.5))+1.25px)] ml-[calc(clamp(14px,6%,0.875rem)+1.25px)] flex min-w-0 items-center bg-background py-0.5 text-body text-ink leading-[1.25] wrap-anywhere empty:hidden max-[372px]:mr-[7.25px] [@media(hover:hover)]:peer-focus-within:invisible';

type TextFieldProps = Omit<WithClassName<ComponentProps<'input'>>, 'id'> & {
  /** Names the parts too: `<id>-words`, `<id>-error` and `<id>-note`. */
  id: string;
  label: ReactNode;
  /** Stands under the field and is always read out with it. */
  note?: ReactNode;
  /** Marks the field as wrong, and is read out while it stands. */
  error?: ReactNode;
  /**
   * With `type="date"` only: the day in words, shown over the browser's own way to write it. A page without React
   * leaves it out, and its script writes the words at load and at each change.
   */
  words?: string;
};

function TextField({
  id,
  label,
  note,
  error,
  words,
  className,
  type,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...props
}: TextFieldProps) {
  return (
    <div data-slot="text-field" className={cn('w-full min-w-0', className)}>
      <label htmlFor={id} className="block pb-1.25 font-semibold text-ink text-small">
        {label}
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)]">
        <input
          id={id}
          type={type}
          aria-describedby={cn(describedBy, `${id}-error`, note && `${id}-note`)}
          aria-invalid={error ? true : invalid}
          className={INPUT}
          {...props}
        />
        {type === 'date' && (
          <span id={`${id}-words`} aria-hidden="true" className={WORDS}>
            {words}
          </span>
        )}
      </div>
      <p id={`${id}-error`} role="alert" className="pt-1.25 font-semibold text-ink text-small empty:hidden">
        {error}
      </p>
      {note && (
        <p id={`${id}-note`} className="mt-1.75 text-balance text-ink-2 text-small">
          {note}
        </p>
      )}
    </div>
  );
}

export { TextField, type TextFieldProps };
