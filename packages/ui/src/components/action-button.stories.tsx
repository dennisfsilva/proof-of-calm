import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { ActionButton, actionClasses } from './action-button';

const LOOKS = [
  ['Solid', {}, 52],
  ['Plain', { variant: 'plain' }, 52],
  ['Solid and small', { size: 'small' }, 44],
  ['Plain and small', { variant: 'plain', size: 'small' }, 44],
] as const;
const STATES = [
  ['At rest', undefined],
  ['Under a pointer', 'hover'],
  ['Pressed', 'hover active'],
  ['With the focus ring', 'focus-visible'],
] as const;

const meta = {
  title: 'Components/Action button',
  component: ActionButton,
  beforeEach: showStates,
} satisfies Meta<typeof ActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

const px = (value: string) => Number(value.replace('px', ''));

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      {LOOKS.map(([look, props]) => (
        <section key={look} aria-label={look} className="flex flex-wrap gap-stack-md">
          {STATES.map(([state, shown]) => (
            <div key={state} className="flex flex-col items-start gap-stack-xs">
              <p className="text-fine text-ink-3">{`${look}: ${state.toLowerCase()}`}</p>
              <ActionButton {...props} data-shown={shown}>
                Add a purchase
              </ActionButton>
            </div>
          ))}
        </section>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    for (const [look, props, height] of LOOKS) {
      const section = within(canvas.getByRole('region', { name: look }));
      const buttons = section.getAllByRole('button', { name: 'Add a purchase' });
      const [rest, hover, pressed, focused] = buttons as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
      const plain = 'variant' in props;

      const drawn = getComputedStyle(rest);
      await expect(rest.getBoundingClientRect().height).toBeCloseTo(height, 1);
      await expect([drawn.fontWeight, drawn.borderTopLeftRadius]).toEqual(['600', '7px']);
      await expect(px(drawn.paddingLeft)).toBe(height === 52 ? 24 : 16);
      await expect(px(drawn.fontSize)).toBe(height === 52 ? 17.5 : 16.5);
      await expect(px(drawn.lineHeight)).toBeCloseTo(px(drawn.fontSize) * 1.2, 1);
      await expect(drawn.borderTopColor).toBe(token('--ink'));
      await expect(drawn.backgroundColor).toBe(plain ? 'rgba(0, 0, 0, 0)' : token('--ink'));
      await expect(drawn.color).toBe(token(plain ? '--ink' : '--on-ink'));

      await expect(getComputedStyle(hover).backgroundColor).toBe(token(plain ? '--wash' : '--press'));
      await expect(getComputedStyle(hover).borderTopColor).toBe(token(plain ? '--ink' : '--press'));
      await expect(getComputedStyle(pressed).scale).toBe('0.98');
      await expect(getComputedStyle(focused).outlineStyle).toBe('solid');
      await expect(getComputedStyle(focused).outlineColor).toBe(token('--ink'));
    }
  },
};

// A page of the site has no script, so its way in is an anchor in the button's classes.
export const Anchor: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-stack-md">
      <a href="#purchase" className={actionClasses()}>
        Add a purchase
      </a>
      <a href="#import" className={actionClasses({ variant: 'plain', size: 'small' })}>
        Import a file
      </a>
    </div>
  ),
  play: async ({ canvas }) => {
    const add = canvas.getByRole('link', { name: 'Add a purchase' });
    const load = canvas.getByRole('link', { name: 'Import a file' });
    await expect(add.getBoundingClientRect().height).toBeCloseTo(52, 1);
    await expect(load.getBoundingClientRect().height).toBeCloseTo(44, 1);
    await expect(getComputedStyle(add).color).toBe(token('--on-ink'));
    for (const link of [add, load]) await expect(getComputedStyle(link).textDecorationLine).toBe('none');
  },
};

// Two to a row on the narrowest phone: a label takes a second line inside its button.
export const Portuguese: Story = {
  render: () => (
    <div lang="pt-PT" className="flex max-w-80 flex-col gap-stack-md">
      <ActionButton>Guardar compra</ActionButton>
      <div className="grid grid-cols-2 gap-2.5">
        <ActionButton>Adicionar uma compra</ActionButton>
        <ActionButton variant="plain">Importar um ficheiro</ActionButton>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await document.fonts.ready;
    await expect(canvas.getByRole('button', { name: 'Guardar compra' })).toBeVisible();
    for (const name of ['Adicionar uma compra', 'Importar um ficheiro']) {
      const button = canvas.getByRole('button', { name });
      const words = document.createRange();
      words.selectNodeContents(button);
      const lines = new Set([...words.getClientRects()].map((line) => Math.round(line.top)));
      await expect(lines.size).toBe(2);
      const [label, box] = [words.getBoundingClientRect(), button.getBoundingClientRect()];
      await expect(label.top).toBeGreaterThanOrEqual(box.top);
      await expect(label.bottom).toBeLessThanOrEqual(box.bottom);
      await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
    }
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
