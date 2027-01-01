import { CalendarIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// One field for a text, an amount or a date (docs/DESIGN.md §8). Plain HTML and no Base UI Field, whose
// `aria-describedby` comes only once React runs: a page of the site has no React, and its script finds the parts by
// their ids, writes the words and the error, and sets `aria-invalid`. So the places of both are always there, hidden
// while empty, and `aria-invalid` alone draws a wrong field.
//
// A date's words and its small calendar lie over the browser's own field in one grid cell, in the flow, so the box
// grows with the words. They cover its text and leave its border free; presses go through them. The places are those
// of the input's text: its padding and its border of 1.25 px. A wrong field's border is 2 px, shadow included.
// The padding is the drawing's 14 px and grows with the text, but not past 6 % of the field: in a narrow box Chromium
// cuts the first digit of its own date, and "31/12/2026" then reads as another real day.
//
// The small calendar is ours in every browser, since a phone's draws none and each of the others another one. It is a
// picture and no button. Chromium's own button keeps its place under it, its press and its Tab stop. It loses only its
// picture, and its ring goes round ours. Firefox's cannot be reached by a page's styles, so there the mark's part covers
// it with the ground, and the box shows the focus.
//
// Chromium's calendar button takes the focus inside the input, which then matches `:focus-within` and neither `:focus`
// nor `:focus-visible`. So `:focus-within` marks the box and hides the words, and the box names the whole line itself.

const INPUT =
  'peer col-start-1 row-start-1 min-h-action w-full min-w-0 appearance-none rounded-control border-[1.25px] border-line-2 bg-background px-[clamp(14px,6%,0.875rem)] text-left text-body text-ink placeholder:text-ink-3 placeholder:opacity-100 focus-within:border-ink focus-within:outline-[1.5px] focus-within:outline-ink focus-within:outline-solid focus-within:outline-offset-0 aria-invalid:border-ink aria-invalid:shadow-[inset_0_0_0_0.75px_var(--ink)] forced-colors:aria-invalid:border-2 [&::-webkit-calendar-picker-indicator]:bg-none [&::-webkit-calendar-picker-indicator]:outline-offset-[5px] [&::-webkit-date-and-time-value]:text-left';

// The words and the mark share a line while it holds both. Where it does not, the mark's part goes to a line of its
// own, which has no height, and its cut hides the mark: so the words' own width decides, at any text size, and no
// width of the window. Under a finger the day is turned on a wheel and not typed, so there the words stay and turn
// with it; the mark always stays.
const OVER =
  'pointer-events-none col-start-1 row-start-1 mx-[calc(clamp(14px,6%,0.875rem)+1.25px)] my-[2.25px] flex min-w-0 flex-wrap content-center text-body text-ink leading-[1.25] forced-colors:peer-disabled:text-[GrayText] [@media(hover:hover)]:peer-focus-within:[&>:first-child]:invisible';

// Their shadow covers what the browser writes between them and the mark. While empty they keep the line's height,
// which the mark stands in.
const WORDS =
  'mr-[-8px] min-w-0 flex-auto bg-background py-0.5 shadow-[8px_0_0_var(--background)] wrap-anywhere empty:invisible empty:min-h-[calc(1lh+--spacing(1))]';
const MARK =
  'relative w-[calc(28px+--spacing(2))] flex-none self-stretch overflow-hidden bg-clip-content pl-[8px] [@supports(-moz-appearance:none)]:bg-background';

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
          <span aria-hidden="true" className={OVER}>
            <span id={`${id}-words`} className={WORDS}>
              {words}
            </span>
            <span className={MARK}>
              <CalendarIcon
                strokeWidth={1.9}
                className="absolute inset-y-0 right-0 my-auto size-[calc(12px+--spacing(2))]"
              />
            </span>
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
