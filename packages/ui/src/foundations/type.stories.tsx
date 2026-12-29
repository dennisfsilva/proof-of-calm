import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

// The ten steps of the approved look in its two faces (docs/DESIGN.md §5). Money in a column is set in Calm Text;
// Besley carries single figures and words, so its samples ask for no tabular figures.
const STEPS = [
  ['fine', 'text-fine'],
  ['small', 'text-small'],
  ['body', 'text-body'],
  ['lead', 'text-lead'],
  ['title', 'text-title'],
  ['head', 'text-head'],
  ['display', 'text-display'],
  ['hero', 'text-hero'],
  ['figure', 'text-figure'],
  ['age', 'text-age'],
] as const;
const FACES = [
  ['Calm Text', 'font-sans'],
  ['Besley', 'font-serif'],
] as const;

const meta = {
  title: 'Foundations/Type',
  render: () => (
    <div className="flex flex-col gap-stack-xl">
      {FACES.map(([face, family]) => (
        <section key={face} aria-label={face}>
          <h2 className="text-head">{face}</h2>
          <dl>
            {STEPS.map(([step, size]) => (
              <div key={step} className="border-line border-b py-stack-sm">
                <dt className="text-fine text-ink-3">{step}</dt>
                {/* A figure with a narrow space, an arrow and a minus sign: the signs a sum needs. */}
                <dd className={`${family} ${size}`}>1&#8239;800 → −2</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  ),
} satisfies Meta;

export default meta;

const length = (value: string) => Number(value.trim().replace(/r?em$|px$/, ''));

export const Type: StoryObj<typeof meta> = {
  play: async ({ canvas }) => {
    const root = getComputedStyle(document.documentElement);
    for (const [face] of FACES) {
      await expect(await document.fonts.load(`16px "${face}"`, '18→−')).not.toHaveLength(0);
      const section = canvas.getByRole('region', { name: face });
      const heading = getComputedStyle(within(section).getByRole('heading', { name: face }));
      await expect(heading.fontFamily).toMatch(/^"?Besley/);
      await expect(heading.fontWeight).toBe('650');

      const samples = within(section).getAllByRole('definition');
      await expect(samples).toHaveLength(STEPS.length);
      for (const [index, [step]] of STEPS.entries()) {
        const drawn = getComputedStyle(samples[index] as HTMLElement);
        const size = length(root.getPropertyValue(`--type-${step}`)) * length(root.fontSize);
        await expect(length(drawn.fontSize)).toBeCloseTo(size, 2);
        await expect(drawn.fontFamily.replaceAll('"', '').startsWith(face)).toBe(true);
      }
    }
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
