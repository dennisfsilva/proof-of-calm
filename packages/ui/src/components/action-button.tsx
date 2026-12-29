import { Button as ButtonPrimitive } from '@base-ui/react/button';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// The approved look's button (docs/DESIGN.md §8): ink, or clear with an ink border. A label wider than its place
// takes a second line inside it. The bottom pixel sets the words on the middle by eye, as drawn. The rest of the space
// above and below is for a third line: with one or two the button is as high as without it.
const VARIANTS = {
  solid: 'border-ink bg-ink text-on-ink hover:border-press hover:bg-press',
  plain: 'border-ink bg-transparent text-ink hover:bg-wash',
};
const NORMAL = 'min-h-action border-[1.5px] px-6 pt-0.75 pb-[calc(--spacing(0.75)+1px)] text-lead';
const SMALL = 'min-h-target border-[1.25px] px-4 pb-px text-body';

type ActionLook = { variant?: 'solid' | 'plain' | undefined; size?: 'small' | undefined };

/** The button's classes, for a plain anchor on a page of the site. */
function actionClasses({ variant = 'solid', size }: ActionLook = {}): string {
  return cn(
    'inline-flex cursor-pointer items-center justify-center gap-2.25 rounded-control text-center font-semibold no-underline transition-[background-color,scale] active:scale-98',
    VARIANTS[variant],
    size === 'small' ? SMALL : NORMAL,
    // After the step, whose own line height it replaces.
    'leading-[1.2]',
  );
}

type ActionButtonProps = WithClassName<ButtonPrimitive.Props> & ActionLook;

function ActionButton({ className, variant, size, ...props }: ActionButtonProps) {
  return (
    <ButtonPrimitive data-slot="action-button" className={cn(actionClasses({ variant, size }), className)} {...props} />
  );
}

export { ActionButton, type ActionButtonProps, actionClasses };
