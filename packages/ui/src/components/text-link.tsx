import type { ComponentProps } from 'react';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// A link on a line of its own (docs/DESIGN.md §8): a 44 px target with a faint underline. Under a pointer the words and
// the underline are full ink. It takes the size of the text around it; the quiet one is small.

type TextLinkProps = WithClassName<ComponentProps<'a'>> & { quiet?: boolean };

function TextLink({ className, quiet = false, ...props }: TextLinkProps) {
  return (
    <a
      data-slot="text-link"
      className={cn(
        'inline-flex min-h-target items-center gap-1.5 text-left underline decoration-[1.5px] decoration-current/42 underline-offset-[0.24em] hover:decoration-current',
        quiet ? 'font-medium text-ink-2 text-small hover:text-ink' : 'font-semibold text-ink',
        className,
      )}
      {...props}
    />
  );
}

export { TextLink, type TextLinkProps };
