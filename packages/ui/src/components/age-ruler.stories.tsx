import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ruler as notchesOf } from '#lib/band-geometry';
import { token } from '#lib/states.testing';
import { AgeRuler } from './age-ruler';

const meta = {
  title: 'Components/AgeRuler',
  component: AgeRuler,
  args: { age: { years: 2, sinceYear: 334 } },
} satisfies Meta<typeof AgeRuler>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (part: Element) => part.getBoundingClientRect();
const rulers = (canvasElement: HTMLElement) => [
  ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="age-ruler"]'),
];
const notches = (ruler: Element) => [...ruler.querySelectorAll<SVGRectElement>('g > rect')];
const numbers = (ruler: Element) => [...ruler.querySelectorAll('text')].filter((text) => text.checkVisibility());
const shown = (ruler: Element) => numbers(ruler).map((text) => Number(text.textContent));
const count = (years: number) => Array.from({ length: years }, (_, index) => index + 1);
const middle = (part: Element) => (box(part).left + box(part).right) / 2;

// Not by the text's box: Chromium rounds its width up to a whole pixel, so its middle can stand half a pixel too far
// right. The text's own geometry knows no transform, on it or on its group: the matrix to the screen holds them all.
const onScreen = (part: SVGGraphicsElement, x: number) =>
  new DOMPoint(x).matrixTransform(part.getScreenCTM() ?? undefined).x;
const numberMiddle = (text: SVGTextElement) =>
  onScreen(text, (text.getStartPositionOfChar(0).x + text.getEndPositionOfChar(text.getNumberOfChars() - 1).x) / 2);
const notchMiddle = (notch: SVGRectElement) => onScreen(notch, notch.x.baseVal.value + notch.width.baseVal.value / 2);

/** The numbers that touch the next one or leave the ruler: empty when all is well. */
const crowded = (ruler: Element) => {
  const { left, right } = box(ruler);
  const texts = numbers(ruler);
  return texts
    .filter((text, index) => {
      const own = box(text);
      const next = texts[index + 1];
      return own.left < left || own.right > right || (next && own.right >= box(next).left);
    })
    .map((text) => text.textContent);
};

const AGES = [
  { years: 0, sinceYear: 0 },
  { years: 0, sinceYear: 7 },
  { years: 1, sinceYear: 0 },
  { years: 2, sinceYear: 334 },
  { years: 5, sinceYear: 100 },
  { years: 11, sinceYear: 36 },
  { years: 17, sinceYear: 40 },
];

// At the width of the page: 320 px of the phone's 360, and the whole desktop.
export const Ages: Story = {
  render: () => (
    <div className="grid gap-stack-lg">
      {AGES.map((age) => (
        <AgeRuler key={`${age.years} ${age.sinceYear}`} age={age} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const [index, ruler] of rulers(canvasElement).entries()) {
      const age = AGES[index] as (typeof AGES)[number];
      const { years } = age;
      const { left, width, height, bottom } = box(ruler);
      const cuts = notches(ruler);
      const picture = ruler.querySelector('svg') as SVGElement;
      await expect(picture).toHaveAttribute('aria-hidden', 'true');
      await expect(getComputedStyle(picture).shapeRendering).toBe('crispedges');
      await expect(height).toBe(78);
      await expect(getComputedStyle(ruler.querySelector('rect') as Element).fill).toBe(
        token(`--age-${Math.min(years, 11)}`),
      );
      await expect(cuts).toHaveLength(years);
      for (const [at, cut] of cuts.entries()) {
        const year = at + 1;
        const deep = year % 10 === 0 ? 46 : year % 5 === 0 ? 34 : 22;
        await expect(getComputedStyle(cut).fill).toBe(token('--background'));
        await expect([box(cut).width, box(cut).height, box(cut).bottom]).toEqual(
          [3, deep, bottom].map((side) => expect.closeTo(side, 2)),
        );
        const place = notchesOf(age)[at]?.at ?? 0;
        await expect(middle(cut) - left, `${year} of ${years}`).toBeCloseTo(place * width, 0);

        const number = ruler.querySelectorAll('text')[at] as SVGTextElement;
        await expect(number).toHaveTextContent(String(year));
        await expect(number.y.baseVal[0]?.value).toBe(78 - deep - 8);
        if (number.checkVisibility()) await expect(numberMiddle(number)).toBeCloseTo(notchMiddle(cut), 2);
        // Forced colours would write it in their own ink, on a shade that stays.
        const { fill, fontSize, fontWeight, forcedColorAdjust } = getComputedStyle(number) as CSSStyleDeclaration & {
          forcedColorAdjust: string;
        };
        await expect([fill, fontSize, fontWeight, forcedColorAdjust]).toEqual([
          token(`--on-age-${Math.min(years, 11) as 11}`),
          '15px',
          '600',
          'none',
        ]);
      }
    }
  },
};

const FIVES = (years: number) => count(years).filter((year) => year % 5 === 0);

const EXAMPLES: [years: number, width: number, text: number, numbers: number[]][] = [
  [7, 390, 125, count(7)],
  [13, 360, 100, count(13)],
  [13, 349, 100, [5, 10]],
  [17, 390, 100, [5, 10, 15]],
  [6, 320, 200, [5]],
  [4, 320, 200, count(4)],
];

// Every number shows from 25 px a year on, and twice that with text twice as large. Up to four years they always do,
// and the fives do at any age.
export const Numbers: Story = {
  render: () => (
    <div className="grid gap-stack-lg">
      {/* The day before a full year, when they stand closest. */}
      {count(25).map((years) => (
        <AgeRuler key={years} age={{ years, sinceYear: 364 }} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const all = rulers(canvasElement);
    const wrong: string[] = [];
    const look = (years: number, width: number, text: number, wanted: number[]) => {
      const ruler = all[years - 1] as HTMLElement;
      document.documentElement.style.fontSize = `${text}%`;
      ruler.style.width = `${width}px`;
      const name = `${years} years on ${width} px at ${text} %`;
      if (shown(ruler).join() !== wanted.join()) wrong.push(`${name}: ${shown(ruler)}`);
      if (crowded(ruler).length > 0) wrong.push(`${name}: ${crowded(ruler)} crowded`);
      ruler.style.width = '';
      document.documentElement.style.fontSize = '';
    };
    for (const example of EXAMPLES) look(...example);
    for (const text of [100, 125, 200]) {
      for (const years of count(25)) {
        // The last limit holds for more than 24 years too.
        const limit = ((Math.min(years, 24) + 1) * 25 * text) / 100;
        look(years, Math.floor(limit) - 1, text, years <= 4 ? count(years) : FIVES(years));
        look(years, Math.ceil(limit) + 1, text, count(years));
      }
    }
    await expect(wrong).toEqual([]);
  },
};
