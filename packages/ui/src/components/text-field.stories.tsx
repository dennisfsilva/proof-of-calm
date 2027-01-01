import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, userEvent, within } from 'storybook/test';
import { showStates, token, underAFinger } from '#lib/states.testing';
import { ActionButton } from './action-button';
import { TextField, type TextFieldProps } from './text-field';

// The words are the approved drawing's, the front page's day and the blanks of Add purchase; the note is an example.
const DAY = {
  en: { label: 'The day you bought', note: 'The date stays on this device. It is not sent.' },
  pt: { label: 'O dia em que compraste', note: 'A data fica neste dispositivo. Não é enviada.' },
};

/** The caller's part: it writes the day in words. A browser without a date field hands over a day half typed. */
const inWords = (day: string, lang: 'en' | 'pt' = 'en') =>
  Number.isNaN(Date.parse(day))
    ? ''
    : new Intl.DateTimeFormat(lang === 'pt' ? 'pt-PT' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(day),
      );

type DayFieldProps = Omit<TextFieldProps, 'label' | 'words' | 'type' | 'value' | 'onChange'> & {
  lang?: 'en' | 'pt';
  starts?: string;
};

/** A date as a screen would hold it: the words follow the value. */
function DayField({ lang = 'en', starts = '2026-12-03', ...props }: DayFieldProps) {
  const [day, setDay] = useState(starts);
  return (
    <TextField
      label={DAY[lang].label}
      type="date"
      value={day}
      onChange={(event) => setDay(event.target.value)}
      words={inWords(day, lang)}
      {...props}
    />
  );
}

const meta = {
  title: 'Components/TextField',
  component: TextField,
  args: { id: 'where', label: 'Where you bought it' },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

const wordsOf = (field: HTMLElement) => document.getElementById(`${field.id}-words`) as HTMLElement;
const errorOf = (field: HTMLElement) => document.getElementById(`${field.id}-error`) as HTMLElement;
const seen = (element: HTMLElement) => element.checkVisibility({ visibilityProperty: true });

/** What is read out with the field, part by part: the empty place of an error may add a space. */
const described = (...parts: string[]) => new RegExp(`^\\s*${parts.join('\\s+')}\\s*$`);

/** Whether a press at a point reaches the field. */
const reaches = (field: HTMLElement, x: number) => {
  const { top, height } = field.getBoundingClientRect();
  return document.elementFromPoint(x, top + height / 2) === field;
};

/** Whether the day in words stands whole inside the field: no line past its box, no word broken in two. */
const whole = (field: HTMLElement) => {
  const words = wordsOf(field);
  const room = words.getBoundingClientRect();
  const box = field.getBoundingClientRect();
  const text = words.firstChild as Text;
  const pieces = [...text.data.matchAll(/\S+/g)].map(({ 0: word, index }) => {
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + word.length);
    return [...range.getClientRects()];
  });
  const inside = (inner: DOMRect, outer: DOMRect) =>
    inner.left >= outer.left - 0.5 &&
    inner.right <= outer.right + 0.5 &&
    inner.top >= outer.top - 0.5 &&
    inner.bottom <= outer.bottom + 0.5;
  return pieces.every((lines) => lines.length === 1 && lines.every((line) => inside(line, room) && inside(line, box)));
};

/** The small calendar at the right edge of a date. */
const markOf = (field: HTMLElement) => wordsOf(field).parentElement?.querySelector('svg') as SVGSVGElement;
/** Whether it is there: where the words need its place, the part it stands in has no height. */
const stands = (field: HTMLElement) =>
  seen(markOf(field) as unknown as HTMLElement) &&
  (markOf(field).parentElement as HTMLElement).getBoundingClientRect().height >=
    markOf(field).getBoundingClientRect().height;
/** How far it stands from the words. Less than nothing is one over the other. */
const gap = (field: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(wordsOf(field));
  const end = Math.max(...[...range.getClientRects()].map(({ right }) => right));
  return markOf(field).getBoundingClientRect().left - end;
};
/** The picture Chromium draws for its own calendar button: `none` where ours stands for it. */
const ownPicture = (field: HTMLElement) =>
  getComputedStyle(field, '::-webkit-calendar-picker-indicator').backgroundImage;

export const Text: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Where you bought it' });
    await expect(field.getBoundingClientRect().height).toBeCloseTo(52, 1);
    // Under 16 px an iPhone zooms the page in.
    await expect(Number(getComputedStyle(field).fontSize.replace('px', ''))).toBeGreaterThanOrEqual(16);
    await expect(field).not.toHaveAccessibleDescription();
    await expect(field).toBeValid();
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(canvas.queryByRole('img')).toBeNull();
    await expect(field.parentElement?.querySelector('svg')).toBeNull();
    await userEvent.click(canvas.getByText('Where you bought it'));
    await expect(field).toHaveFocus();
    await userEvent.keyboard('Kraken');
    await expect(field).toHaveValue('Kraken');
  },
};

export const Amount: Story = {
  args: { id: 'amount', label: 'Amount paid', placeholder: '0.00', inputMode: 'decimal', autoComplete: 'off' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Amount paid' });
    await expect(field).toHaveAttribute('inputmode', 'decimal');
    await expect(field).toHaveAttribute('autocomplete', 'off');
    await expect(getComputedStyle(field, '::placeholder').color).toBe(token('--ink-3'));
  },
};

// The error is heard with the field while it stands, beside the note and what the caller names itself.
export const NoteAndError: Story = {
  render: function Judged() {
    const [day, setDay] = useState('2026-12-03');
    return (
      <>
        <TextField
          id="bought"
          type="date"
          label={DAY.en.label}
          note={DAY.en.note}
          error={day === '' ? 'Choose the day.' : undefined}
          words={inWords(day)}
          value={day}
          onChange={(event) => setDay(event.target.value)}
          aria-describedby="rule"
        />
        <p id="rule">In Portugal, the tax rule counts the days too.</p>
      </>
    );
  },
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('The day you bought');
    const rule = 'In Portugal, the tax rule counts the days too.';
    await expect(field).toHaveAccessibleDescription(described(rule, DAY.en.note));
    await expect(field).toBeValid();
    await userEvent.clear(field);
    await expect(canvas.getByRole('alert')).toHaveTextContent('Choose the day.');
    await expect(field).toHaveAccessibleDescription(described(rule, 'Choose the day.', DAY.en.note));
    await expect(field).toBeInvalid();
    await userEvent.type(field, '2026-12-03');
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(field).toHaveAccessibleDescription(described(rule, DAY.en.note));
    await expect(field).toBeValid();
  },
};

// Tabbed to, cleared and typed again. Where a pointer can hover, a keyboard types in the browser's own field, so the
// words step back; under a finger the day is turned on a wheel, and they stay and turn with it.
export const DayInWords: Story = {
  render: () => <DayField id="bought" note={DAY.en.note} />,
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('The day you bought');
    const words = wordsOf(field);
    const stay = !matchMedia('(hover: hover)').matches;
    await expect(words).toHaveTextContent('3 December 2026');
    await expect(seen(words)).toBe(true);
    await expect(whole(field)).toBe(true);
    // Read out once, by the browser's own field.
    await expect(words.closest('[aria-hidden="true"]')).not.toBeNull();

    // One calendar at the right edge, ours, halfway up. A press reaches the field through it and through the words.
    const { left, right, top, bottom } = field.getBoundingClientRect();
    const mark = markOf(field).getBoundingClientRect();
    await expect(ownPicture(field)).toBe('none');
    await expect(stands(field)).toBe(true);
    await expect([mark.width, mark.height]).toEqual([20, 20]);
    await expect(right - mark.right).toBeCloseTo(15.25, 1);
    await expect((mark.top + mark.bottom) / 2).toBeCloseTo((top + bottom) / 2, 0);
    await expect(gap(field)).toBeGreaterThan(4);
    await expect([left + 30, right - 24].map((x) => reaches(field, x))).toEqual([true, true]);

    await userEvent.tab();
    await expect(field).toHaveFocus();
    await expect(seen(words)).toBe(stay);
    await expect(stands(field)).toBe(true);
    await userEvent.clear(field);
    await expect(field).toHaveValue('');
    await expect(seen(words)).toBe(false);
    await expect(stands(field)).toBe(true);
    await userEvent.type(field, '2021-05-19');
    await expect(field).toHaveValue('2021-05-19');
    await userEvent.tab();
    await expect(field).not.toHaveFocus();
    await expect(words).toHaveTextContent('19 May 2021');
    await expect(seen(words)).toBe(true);

    // Left empty, the browser's own field shows.
    await userEvent.clear(field);
    await userEvent.tab();
    await expect(seen(words)).toBe(false);
    await expect(stands(field)).toBe(true);
    await expect(markOf(field).getBoundingClientRect().top).toBeCloseTo(mark.top, 1);
  },
};

/** Whether the box is drawn as the one with the focus: an ink border and an ink line round it. */
const marked = (field: HTMLElement) => {
  const { borderColor, outlineStyle, outlineColor } = getComputedStyle(field);
  return borderColor === token('--ink') && outlineStyle === 'solid' && outlineColor === token('--ink');
};

// The day, the month, the year and the browser's calendar button are a stop each, all inside the one field: the
// button has lost its picture to ours and nothing else. Only the test runner has real keys, so an open Storybook
// leaves this story out (`!dev`).
export const TabbedThrough: Story = {
  tags: ['!dev'],
  render: () => (
    <div className="flex flex-col items-start gap-stack-lg">
      <DayField id="bought" />
      <ActionButton>Save</ActionButton>
    </div>
  ),
  play: async ({ canvas }) => {
    const { userEvent: keys } = await import('vitest/browser');
    const field = canvas.getByLabelText('The day you bought');
    field.focus();
    for (const stop of ['day', 'month', 'year', 'calendar']) {
      await expect(field, stop).toHaveFocus();
      await expect(marked(field), stop).toBe(true);
      await expect(seen(wordsOf(field)), stop).toBe(false);
      await keys.keyboard('{Tab}');
    }
    await expect(canvas.getByRole('button', { name: 'Save' })).toHaveFocus();
    await expect(marked(field)).toBe(false);
    await expect(seen(wordsOf(field))).toBe(true);
  },
};

export const UnderAFinger: Story = {
  beforeEach: underAFinger,
  render: () => <DayField id="bought" />,
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('The day you bought');
    await userEvent.clear(field);
    await userEvent.type(field, '2021-05-19');
    await expect(field).toHaveFocus();
    await expect(marked(field)).toBe(true);
    await expect(wordsOf(field)).toHaveTextContent('19 May 2021');
    await expect(seen(wordsOf(field))).toBe(true);
  },
};

export const States: Story = {
  beforeEach: showStates,
  render: () => (
    <div className="flex max-w-90 flex-col gap-stack-lg">
      <DayField id="rest" aria-label="At rest" />
      <DayField id="focused" aria-label="Focused" data-shown="focus-within" />
      <DayField id="wrong" aria-label="Wrong" error="That day has not come yet." />
      <DayField id="off" aria-label="Switched off" disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    const rest = canvas.getByLabelText('At rest');
    const focused = canvas.getByLabelText('Focused');
    const wrong = canvas.getByLabelText('Wrong');
    const off = canvas.getByLabelText('Switched off');
    const heights = () => [rest, focused, wrong, off].map((field) => field.getBoundingClientRect().height);
    // The mark is there in each, in the ink of the words, and no state moves it.
    const places = () =>
      [rest, focused, wrong, off].map((field) => {
        const [mark, box] = [markOf(field).getBoundingClientRect(), field.getBoundingClientRect()];
        return [stands(field), getComputedStyle(markOf(field)).stroke, mark.top - box.top, box.right - mark.right];
      });
    const [place] = places();
    await expect(place?.slice(0, 2)).toEqual([true, token('--ink')]);
    const height = rest.getBoundingClientRect().height;

    await expect(getComputedStyle(rest).borderColor).toBe(token('--line-2'));
    await expect(getComputedStyle(rest).backgroundColor).toBe(token('--background'));
    await expect(getComputedStyle(rest).outlineStyle).toBe('none');
    await expect(getComputedStyle(rest).boxShadow).toBe('none');
    await expect(marked(focused)).toBe(true);
    await expect(seen(wordsOf(focused))).toBe(!matchMedia('(hover: hover)').matches);
    // An error is a stronger border in ink, and no other colour (docs/BRAND.md §4).
    await expect(getComputedStyle(wrong).borderColor).toBe(token('--ink'));
    await expect(getComputedStyle(wrong).boxShadow).toContain(token('--ink'));
    await expect(getComputedStyle(wrong).outlineStyle).toBe('none');
    await expect(getComputedStyle(errorOf(wrong)).color).toBe(token('--ink'));
    await expect(places()).toEqual([place, place, place, place]);
    // No state moves the words or the box.
    await expect(heights()).toEqual([height, height, height, height]);
    for (const field of [rest, wrong]) {
      field.focus();
      await expect(marked(field), field.id).toBe(true);
      await expect(heights(), field.id).toEqual([height, height, height, height]);
    }
    await expect(getComputedStyle(wrong).boxShadow).toContain(token('--ink'));
    wrong.blur();
  },
};

// In forced colours the browser draws every text, and the mark with it. Only the test runner can switch them on.
export const ForcedColours: Story = {
  tags: ['!dev'],
  beforeEach: async () => {
    const { cdp } = await import('vitest/browser');
    // The forced ground is light or dark as the system is: the same as the story's theme, which axe reads the text in.
    const force = (active: string, scheme: string) =>
      cdp().send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'forced-colors', value: active },
          { name: 'prefers-color-scheme', value: scheme },
        ],
      });
    await force('active', getComputedStyle(document.documentElement).colorScheme);
    return () => force('', '');
  },
  render: () => (
    <div className="flex max-w-90 flex-col gap-stack-lg">
      <DayField id="rest" aria-label="At rest" />
      <DayField id="empty" aria-label="Empty" starts="" />
      <DayField id="wrong" aria-label="Wrong" error="That day has not come yet." />
      <DayField id="off" aria-label="Switched off" disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    for (const name of ['At rest', 'Empty', 'Wrong', 'Switched off']) {
      const field = canvas.getByLabelText(name);
      const { color } = getComputedStyle(field);
      await expect(stands(field), name).toBe(true);
      await expect(ownPicture(field), name).toBe('none');
      await expect(getComputedStyle(markOf(field)).stroke, name).toBe(color);
      await expect(getComputedStyle(wordsOf(field)).color, name).toBe(color);
      await expect(color, name).not.toBe(getComputedStyle(field).backgroundColor);
    }
  },
};

// A page of the site has no React: its script writes the words and the error and sets `aria-invalid`, and nothing
// else, on the markup the server sent.
export const FilledByAScript: Story = {
  render: () => <div data-testid="page" />,
  play: async ({ canvas }) => {
    const page = canvas.getByTestId('page');
    page.innerHTML = renderToStaticMarkup(
      <TextField id="tried" type="date" label={DAY.en.label} defaultValue="2030-01-01" />,
    );
    const field = within(page).getByLabelText('The day you bought');
    await expect(seen(wordsOf(field))).toBe(false);
    await expect(stands(field)).toBe(true);
    await expect(seen(errorOf(field))).toBe(false);
    await expect(field).not.toHaveAccessibleDescription();

    wordsOf(field).textContent = inWords('2030-01-01');
    await expect(seen(wordsOf(field))).toBe(true);
    errorOf(field).textContent = 'That day has not come yet.';
    field.setAttribute('aria-invalid', 'true');
    await expect(within(page).getByRole('alert')).toHaveTextContent('That day has not come yet.');
    await expect(field).toHaveAccessibleDescription('That day has not come yet.');
    await expect(getComputedStyle(field).borderColor).toBe(token('--ink'));
  },
};

// Every parent a field may stand in. Chromium's date field has a width of its own and must not push out of any.
export const Parents: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <div data-testid="column" className="flex w-[280px] flex-col">
        <DayField id="in-column" />
      </div>
      <div data-testid="not stretched" className="flex w-[280px] flex-col items-start">
        <DayField id="in-start" />
      </div>
      <div data-testid="beside a button" className="flex w-[320px] items-end gap-2">
        <DayField id="in-row" />
        <ActionButton>Save</ActionButton>
      </div>
      <div data-testid="beside a field" className="grid w-[320px] grid-cols-2 gap-2">
        <DayField id="in-cell" />
        <TextField id="in-other-cell" label="Amount paid" />
      </div>
      <div data-testid="card" className="w-[180px] p-4">
        <DayField id="in-card" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const name of ['column', 'not stretched', 'beside a button', 'beside a field', 'card']) {
      const parent = canvas.getByTestId(name);
      const field = within(parent).getByLabelText('The day you bought');
      const { left, right } = parent.getBoundingClientRect();
      const box = field.getBoundingClientRect();
      await expect(box.left, name).toBeGreaterThanOrEqual(left);
      await expect(box.right, name).toBeLessThanOrEqual(right);
      await expect(parent.scrollWidth, name).toBeLessThanOrEqual(parent.clientWidth);
      await expect(whole(field), name).toBe(true);
    }
    const parent = canvas.getByTestId('not stretched');
    const field = within(parent).getByLabelText('The day you bought');
    await expect(field.getBoundingClientRect().width).toBeCloseTo(280, 1);
  },
};

/**
 * How far from the box's right edge the browser's calendar begins: one em wide, inside the padding and the border. Its
 * button is 2 px wider on each side, and the browser's own digits end where the button begins.
 */
const calendarOf = (field: HTMLElement) => {
  const { paddingRight, borderRightWidth, fontSize } = getComputedStyle(field);
  return [paddingRight, borderRightWidth, fontSize].reduce((sum, length) => sum + Number(length.replace('px', '')), 0);
};

// The longest day of each language in the columns of the landing page's narrowest and widest pages. It stands beside
// the mark wherever one line holds both, and elsewhere whole without it: the words' own size decides, and no width of
// the window. At the usual text size there is room for both on every phone.
export const LongestDay: Story = {
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <>
      {[264, 284, 320, 352, 480].map((width) => (
        <div key={width} style={{ width }}>
          <DayField id={`pt-${width}`} lang="pt" starts="2015-11-23" />
          <DayField id={`en-${width}`} starts="2021-09-30" />
        </div>
      ))}
    </>
  ),
  play: async ({ canvas }) => {
    const fields = [...canvas.getAllByLabelText(DAY.pt.label), ...canvas.getAllByLabelText(DAY.en.label)];
    for (const spacing of ['', '0.5px']) {
      for (const size of ['100%', '125%', '150%', '200%']) {
        document.documentElement.style.fontSize = size;
        for (const field of fields) {
          const words = wordsOf(field);
          words.style.letterSpacing = spacing;
          const at = `${field.id} ${size} ${spacing}`;
          await expect(whole(field), at).toBe(true);
          // The mark never costs them a line.
          const part = markOf(field).parentElement as HTMLElement;
          const { height } = words.getBoundingClientRect();
          part.style.display = 'none';
          await expect(words.getBoundingClientRect().height, at).toBeCloseTo(height, 1);
          part.style.display = '';
          if (size === '100%') await expect(stands(field), at).toBe(true);
          if (stands(field)) {
            await expect(gap(field), at).toBeGreaterThan(4);
            continue;
          }
          // Gone only where one line would not hold both.
          words.style.whiteSpace = 'nowrap';
          const range = document.createRange();
          range.selectNodeContents(words);
          const line = range.getBoundingClientRect().width;
          words.style.whiteSpace = '';
          const box = field.getBoundingClientRect();
          const room = box.right - words.getBoundingClientRect().left - markOf(field).getBoundingClientRect().width;
          await expect(line, at).toBeGreaterThan(room - 32);
        }
      }
    }
  },
};

// Two fields side by side on a phone of 390 px, 171 px each. A short day stays whole at every text size, and at the
// usual one the mark is beside it. A further field takes both columns by its `className`.
export const SideBySide: Story = {
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div data-testid="row" lang="pt-PT" className="grid w-[352px] grid-cols-2 gap-[10px]">
      <TextField id="bought" type="date" label="Dia" defaultValue="2026-12-03" words="3 dez. 2026" />
      <TextField id="paid" label="Valor pago" />
      <TextField id="where" label="Onde compraste" className="col-span-2" />
    </div>
  ),
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('Dia');
    for (const size of ['100%', '150%', '200%']) {
      document.documentElement.style.fontSize = size;
      await expect(whole(field), size).toBe(true);
      if (size === '100%') await expect(stands(field)).toBe(true);
      if (stands(field)) await expect(gap(field), size).toBeGreaterThan(4);
    }
    const { width } = canvas.getByTestId('row').getBoundingClientRect();
    await expect(canvas.getByLabelText('Onde compraste').getBoundingClientRect().width).toBeCloseTo(width, 1);
  },
};

/** A picture of an element, pixel by pixel. */
const picture = async (element: HTMLElement) => {
  const { page } = await import('vitest/browser');
  const image = new Image();
  image.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height);
  const paint = canvas.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
  paint.drawImage(image, 0, 0);
  return paint.getImageData(0, 0, image.width, image.height);
};
/** Where two pictures differ and by how much, past the trace two drawings of one rounded corner leave. */
const changed = (one: ImageData, other: ImageData) => {
  const points: { x: number; y: number; by: number }[] = [];
  for (let at = 0; at < one.data.length; at += 4) {
    const by = Math.max(
      ...[0, 1, 2].map((part) => Math.abs((one.data[at + part] ?? 0) - (other.data[at + part] ?? 0))),
    );
    if (by > 24) points.push({ x: (at / 4) % one.width, y: Math.floor(at / 4 / one.width), by });
  }
  return points;
};

/** A short day in half a phone, and the longest in two narrow columns: with larger text none has room for the mark. */
const Narrow = ({ error }: { error?: string }) => (
  <>
    {[171, 230, 280].map((width) => (
      <div key={width} style={{ width }}>
        <TextField
          id={`${error ? 'wrong' : 'day'}-${width}`}
          type="date"
          label={`${width} px${error ? ', wrong' : ''}`}
          defaultValue={width === 171 ? '2026-12-03' : '2015-11-23'}
          words={width === 171 ? '3 dez. 2026' : '23 de novembro de 2015'}
          error={error}
        />
      </div>
    ))}
  </>
);

// What lies over the browser's own date leaves the field's border free on every side, with the mark and without it, at
// rest, wrong, and with the focus under a finger, where the words stay. Seen in pictures with and without the cover,
// since a shadow has no box to measure. Only the test runner takes pictures (`!dev`).
export const BorderFree: Story = {
  tags: ['!dev'],
  beforeEach: () => {
    const undo = underAFinger();
    return () => {
      undo();
      document.documentElement.style.fontSize = '';
    };
  },
  render: () => (
    <div data-testid="column" lang="pt-PT" className="w-[300px] p-2">
      <Narrow />
      <Narrow error="Esse dia ainda não chegou." />
    </div>
  ),
  play: async ({ canvas }) => {
    const column = canvas.getByTestId('column');
    const fields = [...column.querySelectorAll('input')];
    for (const size of ['100%', '150%', '200%']) {
      document.documentElement.style.fontSize = size;
      for (const focused of [undefined, ...fields]) {
        (document.activeElement as HTMLElement).blur();
        focused?.focus();
        const covers = fields.map((field) => wordsOf(field).parentElement as HTMLElement);
        const covered = await picture(column);
        for (const cover of covers) cover.style.visibility = 'hidden';
        const bare = await picture(column);
        for (const cover of covers) cover.style.visibility = '';
        const from = column.getBoundingClientRect();
        const over = changed(covered, bare);
        for (const field of fields) {
          const { left, right, top, bottom } = field.getBoundingClientRect();
          const inside = over.filter(({ y }) => y + from.top > top && y + from.top < bottom);
          const at = `${field.id}, text at ${size}, focus in ${focused?.id ?? 'none'}`;
          // The day itself differs from the browser's digits, or the two pictures were of nothing.
          await expect(inside.length, at).toBeGreaterThan(50);
          const border = inside.filter(({ x }) => x + from.left < left + 3 || x + from.left > right - 4);
          await expect(border, at).toEqual([]);
        }
      }
    }
  },
};

// Where the words need the mark's place they give it back while they are away: under the focus of the keyboard or the
// mouse the calendar stands at the right edge at every width and text size, the field keeps its height, and the ring
// of the last Tab stop goes round the calendar.
export const CalendarUnderTheFocus: Story = {
  tags: ['!dev'],
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div data-testid="column" lang="pt-PT" className="w-[300px] p-2">
      <Narrow />
    </div>
  ),
  play: async ({ canvas }) => {
    const { userEvent: keys } = await import('vitest/browser');
    const column = canvas.getByTestId('column');
    for (const size of ['100%', '150%', '200%']) {
      document.documentElement.style.fontSize = size;
      for (const field of column.querySelectorAll('input')) {
        const at = `${field.id}, text at ${size}`;
        (document.activeElement as HTMLElement).blur();
        const { height } = field.getBoundingClientRect();
        field.focus();
        await keys.keyboard('{Tab}{Tab}');
        const year = await picture(column);
        await expect(stands(field), at).toBe(true);
        const box = field.getBoundingClientRect();
        const mark = markOf(field).getBoundingClientRect();
        await expect(box.height, at).toBeCloseTo(height, 1);
        await expect(mark.right, at).toBeLessThan(box.right);
        await expect(mark.right, at).toBeGreaterThan(box.right - 20);
        await keys.keyboard('{Tab}');
        await expect(field, at).toHaveFocus();
        const from = column.getBoundingClientRect();
        const ring = changed(year, await picture(column))
          .map(({ x, y }) => ({ x: x + from.left, y: y + from.top }))
          .filter(({ x, y }) => x > mark.left - 8 && y > box.top && y < box.bottom);
        await expect(Math.min(...ring.map(({ x }) => x)), at).toBeLessThan(mark.left);
        await expect(Math.max(...ring.map(({ x }) => x)), at).toBeGreaterThan(mark.right - 1);
        await expect(Math.min(...ring.map(({ y }) => y)), at).toBeLessThan(mark.top);
        await expect(Math.max(...ring.map(({ y }) => y)), at).toBeGreaterThan(mark.bottom - 1);
      }
    }
  },
};

// The narrowest phone's column with text at 200 %: the box grows with the day, which goes on a further line, whole.
export const LargeText: Story = {
  // The play sets the size, since the preview's text-size toolbar sets its own when the story mounts.
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div data-testid="column" lang="pt-PT" className="w-[280px]">
      <DayField id="bought" lang="pt" note={DAY.pt.note} error="Esse dia ainda não chegou." />
    </div>
  ),
  play: async ({ canvas }) => {
    const column = canvas.getByTestId('column');
    const field = canvas.getByLabelText('O dia em que compraste');
    for (const size of ['100%', '200%']) {
      document.documentElement.style.fontSize = size;
      await expect(whole(field), size).toBe(true);
      await expect(column.scrollWidth, size).toBeLessThanOrEqual(column.clientWidth);
    }
  },
};

/** What a date in digits leaves free between the left padding and the browser's calendar: less than nothing is a cut. */
const spare = (field: HTMLElement, digits: string) => {
  const { fontFamily, fontSize, fontWeight, letterSpacing, paddingLeft, borderLeftWidth } = getComputedStyle(field);
  const text = document.createElement('span');
  text.textContent = digits;
  Object.assign(text.style, { position: 'absolute', fontFamily, fontSize, fontWeight, letterSpacing });
  field.after(text);
  const { width } = text.getBoundingClientRect();
  text.remove();
  const start = Number(paddingLeft.replace('px', '')) + Number(borderLeftWidth.replace('px', ''));
  return field.getBoundingClientRect().width - start - calendarOf(field) - width;
};

// The landing page's field at 320 px with text at 200 %. Too narrow a box cuts the first digit of the browser's own
// date, and "31/12/2026" then reads as another real day. At the usual text size the padding is the drawing's.
export const OwnDateAtLargeText: Story = {
  beforeEach: () => () => {
    document.documentElement.style.fontSize = '';
  },
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <div className="w-[240px]">
        <DayField id="bought" starts="2026-12-31" />
      </div>
      <div className="w-[171px]">
        <TextField id="half" label="Half a row" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('The day you bought');
    const half = canvas.getByLabelText('Half a row');
    for (const each of [field, half]) await expect(getComputedStyle(each).paddingLeft).toBe('14px');
    for (const size of ['100%', '150%', '200%']) {
      document.documentElement.style.fontSize = size;
      await expect(spare(field, '31/12/2026'), size).toBeGreaterThan(10);
      // So do the browser's digits before the mark, which stands while somebody types.
      const mark = markOf(field).getBoundingClientRect();
      if (stands(field)) {
        await expect(field.getBoundingClientRect().right - mark.left, size).toBeLessThan(calendarOf(field) + 10);
      }
      // The words begin where the browser's own text does.
      const [box, words] = [field.getBoundingClientRect(), wordsOf(field).getBoundingClientRect()];
      const { paddingLeft, borderLeftWidth } = getComputedStyle(field);
      const start = [paddingLeft, borderLeftWidth].reduce((sum, length) => sum + Number(length.replace('px', '')), 0);
      await expect(words.left - box.left, size).toBeCloseTo(start, 0);
    }
  },
};

export const LongError: Story = {
  render: () => (
    <div data-testid="column" className="w-[280px]">
      <DayField
        id="bought"
        starts="2008-12-03"
        note={DAY.en.note}
        error="Bitcoin did not exist yet. It began on 3 January 2009."
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const column = canvas.getByTestId('column');
    const { left, right } = column.getBoundingClientRect();
    const field = canvas.getByLabelText('The day you bought').getBoundingClientRect();
    const error = canvas.getByRole('alert').getBoundingClientRect();
    const note = canvas.getByText(DAY.en.note).getBoundingClientRect();
    await expect([field.left, field.right]).toEqual([left, right]);
    await expect(error.right).toBeLessThanOrEqual(right);
    await expect(column.scrollWidth).toBeLessThanOrEqual(column.clientWidth);
    // Read from the top: the field, what is wrong with it, the note.
    await expect(error.top).toBeGreaterThanOrEqual(field.bottom);
    await expect(note.top).toBeGreaterThanOrEqual(error.bottom);
  },
};

export const Portuguese: Story = {
  render: () => (
    <div lang="pt-PT">
      <DayField id="bought" lang="pt" note={DAY.pt.note} />
    </div>
  ),
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('O dia em que compraste');
    await expect(field).toHaveAccessibleDescription(described(DAY.pt.note));
    await expect(wordsOf(field)).toHaveTextContent('3 de dezembro de 2026');
    await expect(whole(field)).toBe(true);
  },
};
