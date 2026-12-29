import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, userEvent, within } from 'storybook/test';
import { showStates, token } from '#lib/states.testing';
import { ActionButton } from './action-button';
import { TextField, type TextFieldProps } from './text-field';

// The words are the drawing's (docs/design-reference/js): the calculator's day, and the blanks of Add purchase.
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
  beforeEach: showStates,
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

export const Text: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Where you bought it' });
    await expect(field.getBoundingClientRect().height).toBeCloseTo(52, 1);
    // Under 16 px an iPhone zooms the page in.
    await expect(Number(getComputedStyle(field).fontSize.replace('px', ''))).toBeGreaterThanOrEqual(16);
    await expect(field).not.toHaveAccessibleDescription();
    await expect(field).toBeValid();
    await expect(canvas.queryByRole('alert')).toBeNull();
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
    await expect(words).toHaveAttribute('aria-hidden', 'true');

    // A press reaches the field through the words, and the browser's calendar at the right lies free of them, but in a
    // window under 372 px, where the words need the place.
    const { left, right } = field.getBoundingClientRect();
    await expect([left + 30, right - 24].map((x) => reaches(field, x))).toEqual([true, true]);
    const free = right - words.getBoundingClientRect().right;
    if (window.innerWidth < 372) await expect(free).toBeLessThan(10);
    else await expect(free).toBeGreaterThanOrEqual(42);

    await userEvent.tab();
    await expect(field).toHaveFocus();
    await expect(seen(words)).toBe(stay);
    await userEvent.clear(field);
    await expect(field).toHaveValue('');
    await expect(seen(words)).toBe(false);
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
  },
};

const STATES = [
  ['At rest', 'rest'],
  ['Focused', 'focus'],
  ['Wrong', 'wrong'],
  ['Wrong and focused', 'both'],
] as const;

export const States: Story = {
  render: () => (
    <div className="flex max-w-90 flex-col gap-stack-lg">
      {STATES.map(([state, id]) => (
        <div key={id} className="flex flex-col gap-stack-xs">
          <p className="text-fine text-ink-3">{state}</p>
          <DayField
            id={id}
            aria-label={state}
            error={id === 'wrong' || id === 'both' ? 'That day has not come yet.' : undefined}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const field = (state: string) => canvas.getByLabelText(state);
    for (const state of ['Focused', 'Wrong and focused']) field(state).dataset['shown'] = 'focus-visible';
    const drawn = (state: string) => getComputedStyle(field(state));

    await expect(drawn('At rest').borderColor).toBe(token('--line-2'));
    await expect(drawn('At rest').backgroundColor).toBe(token('--background'));
    await expect(drawn('At rest').outlineStyle).toBe('none');
    await expect(drawn('At rest').boxShadow).toBe('none');
    for (const state of ['Focused', 'Wrong', 'Wrong and focused'])
      await expect(drawn(state).borderColor, state).toBe(token('--ink'));
    for (const state of ['Focused', 'Wrong and focused']) {
      await expect(drawn(state).outlineStyle, state).toBe('solid');
      await expect(drawn(state).outlineColor, state).toBe(token('--ink'));
    }
    // An error is a stronger border in ink, and no other colour (docs/BRAND.md §4).
    for (const state of ['Wrong', 'Wrong and focused'])
      await expect(drawn(state).boxShadow, state).toContain(token('--ink'));
    await expect(getComputedStyle(errorOf(field('Wrong'))).color).toBe(token('--ink'));
    // No state moves the words or the box.
    const heights = STATES.map(([state]) => field(state).getBoundingClientRect().height);
    await expect(new Set(heights).size).toBe(1);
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
