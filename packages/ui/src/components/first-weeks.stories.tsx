import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { AmountsHidden } from './amount';
import { FirstWeeks, type FirstWeeksDay, type FirstWeeksProps } from './first-weeks';

const WORDS = {
  en: {
    locale: 'en-IE',
    label: 'December 2026 and January 2027',
    weekdays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    today: ', today',
    of: ' of ',
  },
  pt: {
    locale: 'pt-PT',
    label: 'dezembro de 2026 e janeiro de 2027',
    weekdays: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'],
    today: ', hoje',
    of: ' de ',
  },
} as const;

type Purchase = readonly [date: string, cost: number, coin?: string];

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
const fromMonday = (time: number) => (new Date(time).getUTCDay() + 6) % 7;

/** The weeks from the first purchase to the end of this one, as the core counts them and the app words them. */
function weeksOf(
  today: string,
  purchases: readonly Purchase[],
  { lang = 'en', sample = false }: { lang?: 'en' | 'pt'; sample?: boolean } = {},
): FirstWeeksProps['weeks'] {
  const { locale, today: now, of } = WORDS[lang];
  const written = (time: number, parts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...parts, timeZone: 'UTC' }).format(time);
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
  const first = purchases[0]?.[0] ?? today;
  const oneMonth = first.slice(0, 7) === today.slice(0, 7);
  const monday = Date.parse(first) - fromMonday(Date.parse(first)) * DAY;
  const day = (time: number): FirstWeeksDay | null => {
    const date = iso(time);
    if (oneMonth && date.slice(0, 7) !== today.slice(0, 7)) return null;
    const here = purchases.filter(([bought]) => bought === date);
    const what = (hidden: boolean) =>
      here.map(([, cost, coin = 'Bitcoin']) => (hidden ? coin : money.format(cost) + of + coin)).join(', ');
    const named = here.length > 0 || date === today;
    return {
      date,
      day: Number(date.slice(8)),
      ...(!oneMonth && (time === monday || date.endsWith('-01')) && { month: written(time, { month: 'short' }) }),
      ...(date === today && { today: true }),
      ...(date > today && { later: true }),
      ...(named && {
        name: (hidden: boolean) =>
          written(time, { day: 'numeric', month: 'long' }) +
          (date === today ? now : '') +
          (here.length > 0 ? `: ${what(hidden)}` : ''),
      }),
      ...(here.length > 0 && { bought: true }),
      ...(here.length > 0 && !sample && { href: here.length > 1 ? '#holdings' : `#${date}` }),
    };
  };
  const rows = Math.floor((Date.parse(today) - monday) / DAY / 7) + 1;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: 7 }, (_, column) => day(monday + (row * 7 + column) * DAY)),
  );
}

const THREE = [
  ['2026-12-17', 1500],
  ['2026-12-24', 50, 'Ether'],
  ['2027-01-05', 50],
] as const;

const meta = {
  title: 'Components/FirstWeeks',
  component: FirstWeeks,
  args: { label: WORDS.en.label, weekdays: WORDS.en.weekdays, weeks: weeksOf('2027-01-05', THREE) },
  // A play sets the text's size, since the preview's toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
} satisfies Meta<typeof FirstWeeks>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (part: Element) => part.getBoundingClientRect();
const calendar = (canvas: Element) => canvas.querySelector('[data-slot="first-weeks"]') as HTMLElement;
/** The places under the letters, the empty ones included. */
const places = (canvas: Element) => [...(calendar(canvas).firstElementChild?.children ?? [])].slice(7) as HTMLElement[];
const parts = (place: Element) => [...place.querySelectorAll<HTMLElement>(':scope > :not(.sr-only)')];
/** What stands in a place for the eye: "14 Dec". */
const face = (place: Element) =>
  parts(place)
    .map((part) => part.textContent)
    .join(' ');
const shown = (place: Element) => parts(place).filter((part) => part.checkVisibility());
const on = (canvas: Element, words: string) => places(canvas).find((place) => face(place) === words) as HTMLElement;
/** What a screen reader hears, in order. */
const heard = (canvas: Element) =>
  places(canvas)
    .filter((place) => place.childElementCount > 0 && place.getAttribute('aria-hidden') !== 'true')
    .map((place) => place.querySelector('.sr-only')?.textContent);
const rowsOf = (canvas: Element) => new Set(places(canvas).map((place) => box(place).top)).size;

export const FourWeeks: Story = {
  name: 'Three purchases in two months',
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    await expect(canvas.getByRole('group', { name: WORDS.en.label })).toBeVisible();
    await expect(rowsOf(canvasElement)).toBe(4);
    await expect(
      places(canvasElement)
        .map(face)
        .filter((words) => words.includes(' ')),
    ).toEqual(['14 Dec', '1 Jan']);
    // The letters are not read out, nor is a day without a purchase.
    for (const letter of [...(calendar(canvasElement).firstElementChild?.children ?? [])].slice(0, 7))
      await expect(letter).toHaveAttribute('aria-hidden', 'true');
    await expect(heard(canvasElement)).toEqual([
      '17 December: €1,500.00 of Bitcoin',
      '24 December: €50.00 of Ether',
      '5 January, today: €50.00 of Bitcoin',
    ]);

    const look = (words: string) => {
      const { backgroundColor, color, fontFamily, borderTopWidth, borderTopColor } = getComputedStyle(
        on(canvasElement, words),
      );
      const frame = borderTopWidth === '0px' ? null : [borderTopWidth, borderTopColor];
      return { ground: backgroundColor, color, serif: fontFamily.includes('Besley'), frame };
    };
    const none = 'rgba(0, 0, 0, 0)';
    const fill = { ground: token('--age-0'), color: token('--on-age-0'), serif: true };
    await expect(look('17')).toEqual({ ...fill, frame: null });
    await expect(look('5')).toEqual({ ...fill, frame: ['2px', token('--ink')] });
    await expect(look('18')).toEqual({ ground: none, color: token('--ink-2'), serif: false, frame: null });
    await expect(look('6')).toEqual({ ground: none, color: token('--ink-3'), serif: false, frame: null });
  },
};

/** The days of the approved drawing, on a page with its sides. */
export const Drawn: Story = {
  name: 'As drawn',
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'December 2026',
    weeks: weeksOf('2026-12-15', [
      ['2026-12-08', 50],
      ['2026-12-11', 25, 'Ether'],
      ['2026-12-14', 50],
    ]),
  },
  render: (args) => (
    <div className="px-pad py-4">
      <FirstWeeks {...args} />
    </div>
  ),
};

export const FirstWeek: Story = {
  name: 'One purchase, the first week',
  args: { label: 'December 2026', weeks: weeksOf('2026-12-30', [['2026-12-28', 50]]), raised: '2026-12-29' },
  play: async ({ canvasElement }) => {
    await expect(rowsOf(canvasElement)).toBe(1);
    await expect(places(canvasElement).map(face)).toEqual(['28', '29', '30', '31', '', '', '']);
    // Today says so without a purchase too, and opens nothing.
    await expect(heard(canvasElement)).toEqual(['28 December: €50.00 of Bitcoin', '30 December, today']);
    const today = on(canvasElement, '30');
    await expect(today.tagName).toBe('SPAN');
    const { borderTopWidth, borderTopColor, color } = getComputedStyle(today);
    await expect([borderTopWidth, borderTopColor, color]).toEqual(['2px', token('--ink'), token('--ink')]);
    // Nothing was bought on the 29th, so nothing rises there.
    await expect(getComputedStyle(on(canvasElement, '29')).scale).toBe('none');
  },
};

export const SixWeeks: Story = {
  name: 'From a Sunday to the 31st',
  args: { label: 'March 2026', weeks: weeksOf('2026-03-31', [['2026-03-01', 100]]) },
  play: async ({ canvasElement }) => {
    await expect(rowsOf(canvasElement)).toBe(6);
    const days = places(canvasElement).map(face);
    await expect(days.slice(0, 8)).toEqual(['', '', '', '', '', '', '1', '2']);
    await expect(days.filter(Boolean)).toHaveLength(31);
    // Every day stands under its letter.
    const letters = [...(calendar(canvasElement).firstElementChild?.children ?? [])].slice(0, 7);
    for (const [at, place] of places(canvasElement).entries())
      await expect(box(place).left).toBeCloseTo(box(letters[at % 7] as Element).left, 1);
  },
};

export const TwoOnOneDay: Story = {
  name: 'Two purchases on one day',
  args: {
    label: 'December 2026',
    weeks: weeksOf('2026-12-30', [
      ['2026-12-29', 50],
      ['2026-12-29', 25, 'Ether'],
    ]),
  },
  play: async ({ canvas }) => {
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(1);
    await expect(links[0]).toHaveAccessibleName('29 December: €50.00 of Bitcoin, €25.00 of Ether');
    await expect(links[0]).toHaveAttribute('href', '#holdings');
  },
};

export const Hidden: Story = {
  name: 'Amounts hidden',
  render: (args) => (
    <AmountsHidden hidden word="hidden">
      <FirstWeeks {...args} />
    </AmountsHidden>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('link').map((link) => link.querySelector('.sr-only')?.textContent)).toEqual([
      '17 December: Bitcoin',
      '24 December: Ether',
      '5 January, today: Bitcoin',
    ]);
    await expect(canvasElement.innerHTML).not.toMatch(/€|1,500/);
  },
};

export const Sample: Story = {
  name: 'A sample, in Portuguese',
  args: {
    label: WORDS.pt.label,
    weekdays: WORDS.pt.weekdays,
    weeks: weeksOf('2027-01-05', THREE, { lang: 'pt', sample: true }),
  },
  render: (args) => (
    <div lang="pt-PT">
      <FirstWeeks {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryAllByRole('link')).toEqual([]);
    await expect(heard(canvasElement).map((words) => words?.replaceAll('\u00a0', ' '))).toEqual([
      '17 de dezembro: 1500,00 € de Bitcoin',
      '24 de dezembro: 50,00 € de Ether',
      '5 de janeiro, hoje: 50,00 € de Bitcoin',
    ]);
  },
};

export const Raised: Story = {
  name: 'A day raised, and one under a pointer',
  args: {
    raised: '2026-12-17',
    weeks: weeksOf('2027-01-05', [['2026-12-17', 50], ['2026-12-18', 50], ...THREE.slice(1)]),
  },
  beforeEach: showStates,
  render: (args) => (
    <div className="w-[280px]">
      <FirstWeeks {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const wide = (words: string) => box(on(canvasElement, words)).width / box(on(canvasElement, '16')).width;
    const over = (words: string) => {
      const { right, top, height } = box(on(canvasElement, words));
      return document.elementFromPoint(right - 0.4, top + height / 2)?.closest('a');
    };
    await waitFor(() => expect(wide('17')).toBeCloseTo(1.14, 2));
    await expect(wide('18')).toBeCloseTo(1, 2);
    // It lies over its neighbour, which comes later in the page.
    await expect(over('17')).toBe(on(canvasElement, '17'));

    on(canvasElement, '24').dataset.shown = 'hover';
    await waitFor(() => expect(wide('24')).toBeCloseTo(1.08, 2));

    const slow = () => getComputedStyle(on(canvasElement, '17')).transitionDuration;
    await expect(slow()).toBe('0.12s');
    document.documentElement.dataset.motion = 'reduce';
    const reduced = slow();
    document.documentElement.dataset.motion = 'full';
    await expect(reduced).toBe('0.001s');
  },
};

export const Keys: Story = {
  name: 'With the keys',
  play: async ({ canvas, canvasElement }) => {
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(3);
    for (const link of links) {
      await userEvent.tab();
      await expect(link).toHaveFocus();
      // The ring reaches past the gap, and the days after it would lie on it.
      const { zIndex, outlineStyle } = getComputedStyle(link);
      await expect([zIndex, outlineStyle]).toEqual(['1', 'solid']);
    }
    await userEvent.tab();
    await expect(calendar(canvasElement).contains(document.activeElement)).toBe(false);
  },
};

/** What is wider than its place, lies on the words beside it, or comes nearer than 2 px to the frame. */
const crowded = (canvas: Element) =>
  places(canvas).flatMap((place) => {
    const room = box(place);
    const frame = place.clientLeft;
    const edge = frame > 0 ? frame + 2 : 0;
    return shown(place)
      .map((part) => {
        const range = document.createRange();
        range.selectNodeContents(part);
        // As wide as the words and as high as their line: a font's own box is higher than its letters.
        const { left, right, width } = range.getBoundingClientRect();
        return { words: part.textContent, left, right, width, top: box(part).top, bottom: box(part).bottom };
      })
      .filter(
        ({ left, right, top, bottom }) =>
          left < room.left + edge - 0.1 || right > room.right - edge + 0.1 || top < room.top || bottom > room.bottom,
      )
      .map(({ words, width }) => `${words}: ${width} in ${room.width - 2 * edge}`);
  });

/**
 * The calendar on a phone's page, whose sides grow with the text: two digits on every kind of day, and today on the
 * 20th, the widest number in Besley.
 */
const PAGE = {
  args: {
    weeks: weeksOf('2027-01-20', [
      ['2026-12-28', 50],
      ['2027-01-01', 50],
      ['2027-01-12', 50],
      ['2027-01-20', 50],
    ]),
  },
  render: (args) => (
    <div className="overflow-x-auto p-2">
      <div data-page>
        <FirstWeeks {...args} />
      </div>
    </div>
  ),
} satisfies Story;

const setPage = (canvas: Element, width: number, text: number) => {
  document.documentElement.style.fontSize = `${text}%`;
  (canvas.querySelector('[data-page]') as HTMLElement).style.width = `calc(${width}px - 2.5rem)`;
};

const measured = (canvas: Element) => {
  const [first, second] = places(canvas).map(box) as [DOMRect, DOMRect];
  const below = box(places(canvas)[7] as Element);
  return {
    room: box(calendar(canvas)).width,
    width: first.width,
    height: first.height,
    across: second.left - first.right,
    down: below.top - first.bottom,
  };
};

const near = (sizes: Record<string, number>) =>
  Object.fromEntries(Object.entries(sizes).map(([name, size]) => [name, expect.closeTo(size, 1)]));

export const Phones: Story = {
  ...PAGE,
  name: 'On phones of 390, 375, 360 and 320 px',
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const [page, room, width, across] of [
      [390, 350, 45.71, 5],
      [378, 338, 44, 5],
      [375, 335, 44, 4.5],
      [360, 320, 44, 2],
      [320, 280, 38.29, 2],
    ] as const) {
      setPage(canvasElement, page, 100);
      await expect(measured(canvasElement), String(page)).toEqual(near({ room, width, height: 44, across, down: 5 }));
      await expect(crowded(canvasElement), String(page)).toEqual([]);
      await expect(shown(on(canvasElement, '28 Dec')), String(page)).toHaveLength(2);
      const whole = calendar(canvasElement);
      await expect(whole.scrollWidth, String(page)).toBeLessThanOrEqual(whole.clientWidth);
    }
  },
};

export const LargeText: Story = {
  ...PAGE,
  name: 'With text at 200 %',
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const [page, text, room, width, height, across, months] of [
      [390, 125, 340, 44.29, 55, 5, true],
      [360, 125, 310, 42.57, 55, 2, false],
      [390, 200, 310, 42.57, 88, 2, false],
      [360, 200, 280, 38.29, 88, 2, false],
      [320, 200, 240, 32.57, 88, 2, false],
    ] as const) {
      const name = `${page} at ${text} %`;
      setPage(canvasElement, page, text);
      await expect(measured(canvasElement), name).toEqual(near({ room, width, height, across, down: 5 }));
      await expect(crowded(canvasElement), name).toEqual([]);
      await expect(shown(on(canvasElement, '28 Dec')), name).toHaveLength(months ? 2 : 1);
      const whole = calendar(canvasElement);
      await expect(whole.scrollWidth, name).toBeLessThanOrEqual(whole.clientWidth);
    }
  },
};

/** The 31 days of March, each of them today: with a purchase, then without. */
const EACH = [true, false].flatMap((bought) =>
  weeksOf('2026-03-31', [['2026-03-01', 50]], { sample: true }).map((week) =>
    week.map((day) => day && { ...day, bought, today: true, name: () => `${day.day} March, today` }),
  ),
);

export const TodayOnEachDay: Story = {
  ...PAGE,
  name: 'Today on each day of a month',
  args: { label: 'March 2026', weeks: EACH },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    await expect(places(canvasElement).filter((place) => place.clientLeft === 2)).toHaveLength(62);
    for (const page of [320, 360, 375, 390, 430, 1280])
      for (const text of [100, 125, 150, 200]) {
        setPage(canvasElement, page, text);
        await expect(crowded(canvasElement), `${page} at ${text} %`).toEqual([]);
      }
    // As drawn, while the text has its own size.
    setPage(canvasElement, 390, 100);
    const sizes = [0, 1].map((at) => getComputedStyle(places(canvasElement)[at * 42 + 6] as Element).fontSize);
    await expect(sizes).toEqual(['20px', '17.5px']);
  },
};
