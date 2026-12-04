import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { useTranslations } from 'use-intl';
import { WhyLink } from './why-link';

// The link inside a sentence, and on a line of its own at the 44 px target. Its name is Today's hold-phase
// link in the active language, so the visible "Why?" starts it in pt-PT and German too (WCAG 2.5.3); the English
// plays find it by NAME.

const NAME = 'Why? The hold phase';
const IDEA = "The fixture's one idea, for the tests and the stories.";

const meta = {
  title: 'Features/Learn/WhyLink',
  component: WhyLink,
  args: { module: 'start-here', section: 'a-section', name: NAME },
  render: function Render(args) {
    const t = useTranslations('today');
    return <WhyLink {...args} name={t('why.hold')} />;
  },
  decorators: [
    (Story) => (
      <p className="p-gutter text-16 text-ink-2">
        <Story />
      </p>
    ),
  ],
} satisfies Meta<typeof WhyLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InASentence: Story = {
  play: async ({ canvas, canvasElement }) => {
    const link = canvas.getByRole('button', { name: NAME });
    await expect(link).toHaveTextContent('Why?');
    await userEvent.click(link);
    const page = within(canvasElement.ownerDocument.body);
    await expect(await page.findByRole('dialog', { name: IDEA })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvasElement.ownerDocument.activeElement).toBe(link));
  },
};

export const Standalone: Story = {
  args: { standalone: true },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole('button', { name: NAME }).getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  },
};
