import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { TextLink } from './text-link';

const LOOKS = [
  ['Link', {}],
  ['Quiet link', { quiet: true }],
] as const;
const STATES = [
  ['At rest', undefined],
  ['Under a pointer', 'hover'],
  ['With the focus ring', 'focus-visible'],
] as const;

const meta = {
  title: 'Components/Text link',
  component: TextLink,
  beforeEach: showStates,
} satisfies Meta<typeof TextLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      {LOOKS.map(([look, props]) => (
        <section key={look} aria-label={look} className="flex flex-wrap gap-stack-lg">
          {STATES.map(([state, shown]) => (
            <div key={state} className="flex flex-col items-start gap-stack-xs">
              <p className="text-fine text-ink-3">{`${look}: ${state.toLowerCase()}`}</p>
              <TextLink href="#import" {...props} data-shown={shown}>
                Import a file
              </TextLink>
            </div>
          ))}
        </section>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [look, props] of LOOKS) {
      const quiet = 'quiet' in props;
      const links = within(canvas.getByRole('region', { name: look })).getAllByRole('link', { name: 'Import a file' });
      const [rest, hover, focused] = links as [HTMLElement, HTMLElement, HTMLElement];
      const drawn = getComputedStyle(rest);
      await expect(rest.getBoundingClientRect().height).toBeCloseTo(44, 1);
      await expect(drawn.color).toBe(token(quiet ? '--ink-2' : '--ink'));
      await expect([drawn.fontSize, drawn.fontWeight]).toEqual(quiet ? ['15px', '500'] : ['16.5px', '600']);
      await expect([drawn.textDecorationLine, drawn.textDecorationThickness]).toEqual(['underline', '1.5px']);
      await expect(drawn.textDecorationColor).toMatch(/ \/ 0\.42\)$/);
      const { color, textDecorationColor } = getComputedStyle(hover);
      await expect([color, textDecorationColor]).toEqual([token('--ink'), token('--ink')]);
      const ring = getComputedStyle(focused);
      await expect([ring.outlineStyle, ring.borderRadius]).toEqual(['solid', '3px']);
    }
  },
};

export const Portuguese: Story = {
  render: () => (
    <div lang="pt-PT" className="flex flex-col items-start">
      <TextLink href="#importar">Importar um ficheiro</TextLink>
      <TextLink href="#voltar" quiet>
        Voltar
      </TextLink>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Importar um ficheiro' })).toHaveAttribute('href', '#importar');
    await expect(canvas.getByRole('link', { name: 'Voltar' })).toHaveAttribute('href', '#voltar');
  },
};
