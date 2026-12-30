import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

// The fourteen steps of the approved look in its two faces (docs/DESIGN.md §5), each on words docs/BRAND.md §2 and §3
// own. Money in a column is set in Calm Text; Besley carries single figures and words, so its samples ask for no
// tabular figures. A no-break space holds a figure to its unit.
const COMPARED = {
  en: <>€618.94 less (−10.0&nbsp;%)</>,
  pt: <>618,94&nbsp;€ a menos (−10,0&nbsp;%)</>,
};
const STANDING = {
  en: (
    <>
      Your crypto is worth €5,576.20, €618.94 less (−10.0&nbsp;%) than the €6,195.14 you have invested over 27 purchases
      since January 2024.
    </>
  ),
  pt: (
    <>
      A tua cripto vale 5576,20&nbsp;€. São 618,94&nbsp;€ a menos (−10,0&nbsp;%) do que os 6195,14&nbsp;€ que investiste
      em 27 compras desde janeiro de 2024.
    </>
  ),
};
const OLDEST = {
  en: 'The oldest purchase is 2 years, 11 months old.',
  pt: 'A compra mais antiga tem 2 anos e 11 meses.',
};
const STEPS = [
  ['fine', 'text-fine', COMPARED],
  ['small', 'text-small', COMPARED],
  ['body', 'text-body', STANDING],
  ['lead', 'text-lead', STANDING],
  ['title', 'text-title', OLDEST],
  ['head', 'text-head', OLDEST],
  ['display', 'text-display', OLDEST],
  ['hero', 'text-hero', OLDEST],
  ['figure', 'text-figure', { en: '€5,576.20', pt: <>5576,20&nbsp;€</> }],
  ['age', 'text-age', { en: '2 years', pt: '2 anos' }],
  ['page', 'text-page', OLDEST],
  ['intro', 'text-intro', STANDING],
  ['long', 'text-long', STANDING],
  ['chapter', 'text-chapter', OLDEST],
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
          {/* A narrow space, an arrow and a minus sign: the signs a sum needs. */}
          <p className={`${family} text-body`}>1&#8239;800 → −2</p>
          <dl>
            {STEPS.map(([step, size, words]) => (
              <div key={step} className="flex flex-col gap-stack-sm border-line border-b py-stack-sm">
                <dt className="text-fine text-ink-3">{step}</dt>
                <dd className={`${family} ${size}`}>{words.en}</dd>
                <dd lang="pt-PT" className={`${family} ${size}`}>
                  {words.pt}
                </dd>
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
    const drawnAt = async (sample: HTMLElement | undefined, step: string, face: string) => {
      const drawn = getComputedStyle(sample as HTMLElement);
      const size = length(root.getPropertyValue(`--type-${step}`)) * length(root.fontSize);
      await expect(length(drawn.fontSize)).toBeCloseTo(size, 2);
      await expect(drawn.fontFamily.replaceAll('"', '').startsWith(face)).toBe(true);
    };
    for (const [face] of FACES) {
      await expect(await document.fonts.load(`16px "${face}"`, '18→−')).not.toHaveLength(0);
      const section = canvas.getByRole('region', { name: face });
      const heading = getComputedStyle(within(section).getByRole('heading', { name: face }));
      await expect(heading.fontFamily).toMatch(/^"?Besley/);
      await expect(heading.fontWeight).toBe('650');
      await drawnAt(within(section).getByRole('paragraph'), 'body', face);

      // Two samples a step, the English one first.
      const samples = within(section).getAllByRole('definition');
      await expect(samples).toHaveLength(STEPS.length * 2);
      for (const [index, [step]] of STEPS.entries())
        for (const sample of [samples[index * 2], samples[index * 2 + 1]]) await drawnAt(sample, step, face);
    }
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
