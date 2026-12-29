import { Button as ButtonPrimitive } from '@base-ui/react/button';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// A button that is one icon in a 44 px square (docs/DESIGN.md §8). It has no words, so its name is required.

type IconButtonProps = WithClassName<ButtonPrimitive.Props> & { 'aria-label': string };

function IconButton({ className, ...props }: IconButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="icon-button"
      className={cn(
        'inline-grid size-target shrink-0 cursor-pointer place-items-center rounded-control bg-transparent text-ink hover:bg-wash active:scale-94',
        className,
      )}
      {...props}
    />
  );
}

export { IconButton, type IconButtonProps };
