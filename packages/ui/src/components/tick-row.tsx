import { CheckIcon } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId } from 'react';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// One row to tick (docs/DESIGN.md §8), on the browser's own checkbox, so it ticks before any script and on the site's
// pages, which have none. The checkbox lies unseen over the drawn box, 44 px each way, and the label around both makes
// every word a place to press. Box and gap keep their size in pixels, as Row's lead does: large text needs the room.
//
// The check is there or not there by `visibility`: forced colours and paper would draw one that is only transparent.
// On paper the box loses its fill, since browsers leave backgrounds out, and a check in `on-ink` would go with it.
// There the row is smaller, all of it in ink, and never cut by the end of a sheet.

const BOX =
  'flex size-[24px] items-center justify-center rounded-[calc(var(--corner)-2px)] border-[1.5px] border-line-2 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-on-ink peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:outline-focus peer-focus-visible:outline-offset-(--focus-offset) print:size-[16px] print:border-ink print:peer-checked:bg-transparent print:peer-checked:text-ink';

type TickRowProps = Omit<WithClassName<ComponentProps<'input'>>, 'type' | 'name'> & {
  /** What is ticked: the checkbox's name. It takes the size of the row's text, which `className` may set. */
  name: ReactNode;
  /** Why, small and quiet under the name: read out after the name and the state. */
  detail?: ReactNode;
};

function TickRow({ name, detail, className, id, 'aria-describedby': describedBy, ...props }: TickRowProps) {
  const own = useId();
  const parts = id ?? own;
  return (
    <label
      data-slot="tick-row"
      className={cn(
        'flex w-full cursor-pointer items-start gap-[14px] border-line border-t pt-3 pb-3.25 print:break-inside-avoid print:pt-1.5 print:pb-1.75',
        className,
      )}
    >
      <span className="relative flex h-[1lh] items-center">
        <input
          type="checkbox"
          id={id}
          autoComplete="off"
          aria-labelledby={`${parts}-name`}
          aria-describedby={cn(describedBy, detail && `${parts}-detail`) || undefined}
          className="peer absolute top-1/2 left-0 size-[44px] -translate-y-1/2 cursor-pointer opacity-0"
          {...props}
        />
        <span data-slot="tick-row-box" className={BOX}>
          <CheckIcon
            aria-hidden
            strokeWidth={2.6}
            className="invisible size-[18px] print:size-[12px] [:checked+span>&]:visible"
          />
        </span>
      </span>
      <span className="wrap-break-word min-w-0 flex-1">
        <span id={`${parts}-name`} className="block font-semibold">
          {name}
        </span>
        {detail && (
          <span
            id={`${parts}-detail`}
            className="mt-0.5 block max-w-[36em] text-pretty text-ink-2 text-small print:mt-0 print:max-w-none print:text-[10pt] print:text-ink print:leading-[1.35]"
          >
            {detail}
          </span>
        )}
      </span>
    </label>
  );
}

export { TickRow, type TickRowProps };
