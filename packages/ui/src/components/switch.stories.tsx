import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { Field, FieldDescription, FieldLabel } from './field';
import { Switch } from './switch';

const meta = {
  title: 'Components/Switch',
  component: Switch,
  parameters: { look: 'planner' },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Setting: Story = {
  render: () => (
    <label className="flex min-h-row items-center justify-between gap-stack-md text-16">
      Reduce motion
      <Switch />
    </label>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch', { name: 'Reduce motion' });
    const { width, height } = toggle.getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');

    // Keyboard: Tab reaches it with the visible focus ring, Space turns it on and off.
    await userEvent.tab();
    await expect(toggle).toHaveFocus();
    await expect(toggle.matches(':focus-visible')).toBe(true);
    await expect(getComputedStyle(toggle).outlineStyle).toBe('solid');
    await userEvent.keyboard(' ');
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');

    // The label is part of the target: clicking the words turns it on.
    await userEvent.click(canvas.getByText('Reduce motion'));
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
  },
};

/**
 * The switch's animations, read in the microtask after the click's commit turns it on: before any frame,
 * so a 1 ms transition cannot have ended yet, however slow the runner.
 */
function animationsWhenOn(toggle: HTMLElement) {
  return new Promise<Animation[]>((resolve) => {
    const observer = new MutationObserver(() => {
      if (toggle.getAttribute('aria-checked') !== 'true') return;
      observer.disconnect();
      resolve(toggle.getAnimations({ subtree: true }));
    });
    observer.observe(toggle, { attributes: true, subtree: true });
  });
}

/** Each animation's kind and timing, for a readable failure. */
const timings = (animations: Animation[]) =>
  animations.map((animation) => {
    const timing = animation.effect?.getComputedTiming();
    return {
      kind: animation instanceof CSSTransition ? `transition of ${animation.transitionProperty}` : 'not a transition',
      duration: Number(timing?.duration),
      delay: timing?.delay,
    };
  });

// Reduced motion keeps a declared transition and makes it 1 ms through the duration tokens (docs/DESIGN.md
// §6 Motion; tokens.css sets --duration-fast to 1ms under data-motion="reduce"): the thumb and the track
// settle at once, where full motion takes 120 ms. The story reads the transitions' timing, not the wall
// clock: a transition ends only on a rendered frame, which a loaded runner can hold back.
export const ToggledUnderReducedMotion: Story = {
  name: 'Toggled under reduced motion',
  render: () => (
    <label className="flex min-h-row items-center justify-between gap-stack-md text-16">
      Reduce motion
      <Switch />
    </label>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvasElement.ownerDocument.documentElement;
    const before = root.dataset.motion;
    root.dataset.motion = 'reduce';
    try {
      const toggle = canvas.getByRole('switch', { name: 'Reduce motion' });
      const started = animationsWhenOn(toggle);
      await userEvent.click(toggle);
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
      const animations = await started;
      const read = timings(animations);
      await expect(read.length).toBeGreaterThan(0);
      await expect(
        read.filter(({ kind, duration, delay }) => kind === 'not a transition' || !(duration <= 1) || delay !== 0),
      ).toEqual([]);
      // They end on their own: a replaced one is cancelled, which ends it too.
      await Promise.allSettled(animations.map((animation) => animation.finished));
    } finally {
      if (before === undefined) root.removeAttribute('data-motion');
      else root.dataset.motion = before;
    }
  },
};

export const InAField: Story = {
  render: () => (
    <Field>
      <FieldLabel className="flex min-h-row items-center justify-between gap-stack-md">
        Show prices in euros
        <Switch defaultChecked />
      </FieldLabel>
      <FieldDescription>Coin prices follow the pay currency of the plan.</FieldDescription>
    </Field>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch', { name: 'Show prices in euros' });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(toggle).toHaveAccessibleDescription('Coin prices follow the pay currency of the plan.');
  },
};

export const Disabled: Story = {
  render: () => (
    <label className="flex min-h-row items-center justify-between gap-stack-md text-16">
      Hide amounts on Today
      <Switch disabled />
    </label>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('switch', { name: 'Hide amounts on Today' });
    await expect(toggle).toHaveAttribute('aria-disabled', 'true');
  },
};
