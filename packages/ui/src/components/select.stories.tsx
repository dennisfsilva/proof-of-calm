import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListIcon } from 'lucide-react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { TabBar } from './navigation';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from './select';

const days = Array.from({ length: 28 }, (_, index) => String(index + 1));

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Resolves once the open list's box has held still over three animation frames, not only its transition. */
async function settled(popup: Element) {
  await waitFor(() => {
    expect(popup).not.toHaveAttribute('data-starting-style');
    expect(popup.getAnimations()).toHaveLength(0);
  });
  let last = '';
  for (let still = 0, frames = 0; still < 3 && frames < 300; frames += 1) {
    await frame();
    const { top, bottom, left, right } = popup.getBoundingClientRect();
    const box = `${top} ${bottom} ${left} ${right}`;
    still = box === last ? still + 1 : 0;
    last = box;
  }
}

/**
 * Opens the Select by mouse and checks the rule of docs/DESIGN.md §7: at least `shown` options in view inside the list
 * and above the tab bar (an option cut by the list's padding counts by the part in view), and, while the list covers
 * its trigger, the chosen option's centre on the trigger's centre.
 */
async function opensInView(trigger: HTMLElement, shown: number) {
  await userEvent.click(trigger);
  const document = trigger.ownerDocument;
  await waitFor(() => expect(document.querySelector('[data-slot="select-item"]')).not.toBeNull());
  const popup = document.querySelector('[data-slot="select-content"]');
  if (popup === null) throw new Error('No open list');
  await settled(popup);
  const list = popup.getBoundingClientRect();
  const bar = document.querySelector('[data-slot="tab-bar"] nav')?.getBoundingClientRect();
  const end = Math.min(list.bottom, bar !== undefined && bar.height > 0 ? bar.top : window.innerHeight);
  let inView = 0;
  for (const option of document.querySelectorAll('[data-slot="select-item"]')) {
    const rect = option.getBoundingClientRect();
    inView += Math.max(0, Math.min(rect.bottom, end) - Math.max(rect.top, list.top)) / rect.height;
  }
  // Up to a quarter of an option may sit under the list's padding (Base UI falls back below that).
  await expect(inView).toBeGreaterThanOrEqual(shown - 0.25);
  const box = trigger.getBoundingClientRect();
  if (list.top < box.bottom && list.bottom > box.top) {
    const chosen = document.querySelector('[data-slot="select-item"][data-selected]')?.getBoundingClientRect();
    const centre = (chosen?.top ?? Number.NaN) + (chosen?.height ?? 0) / 2;
    await expect(Math.abs(centre - (box.top + box.height / 2))).toBeLessThanOrEqual(2);
  }
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  // Axe runs after the play: the closing list's focus guards would still be there.
  await waitFor(() => expect(document.querySelector('[data-base-ui-focus-guard], [data-ending-style]')).toBeNull());
}

const meta = {
  title: 'Components/Select',
  component: Select,
  parameters: { look: 'planner' },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BuyDay: Story = {
  render: () => (
    <Select defaultValue="5">
      <SelectLabel>Buy day</SelectLabel>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {days.map((day) => (
          <SelectItem key={day} value={day}>
            {day}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Buy day' });
    await expect(trigger.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};

export const Placeholder: Story = {
  render: () => (
    <Select>
      <SelectLabel>Country</SelectLabel>
      <SelectTrigger>
        <SelectValue placeholder="Choose a country" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="PT">Portugal</SelectItem>
        <SelectItem value="DE">Germany</SelectItem>
      </SelectContent>
    </Select>
  ),
};

const years = ['2026', '2025', '2024', '2023', '2022'];

// A choice at the end of a page with the phone tab bar (the Log's Go to year): every option of the open list shows
// above the bar, which the popup would otherwise open under (zoom-125, 2026-11-25).
export const AboveTabBar: Story = {
  render: () => (
    <div className="flex min-h-dvh flex-col justify-end gap-8">
      <div className="flex flex-col gap-stack-xs">
        <Select defaultValue="2026">
          <SelectLabel>Go to year</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((year) => (
              <SelectItem key={year} value={year}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabBar label="Main" items={[{ href: '#log', label: 'Log', icon: ListIcon, current: true }]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Go to year' });
    trigger.scrollIntoView({ block: 'end' });
    await userEvent.click(trigger);
    const document = canvasElement.ownerDocument;
    await waitFor(() => expect(document.querySelectorAll('[data-slot="select-item"]')).toHaveLength(years.length));
    const bar = document.querySelector('[data-slot="tab-bar"] nav')?.getBoundingClientRect();
    const top = bar !== undefined && bar.height > 0 ? bar.top : window.innerHeight;
    const popup = document.querySelector('[data-slot="select-content"]');
    await waitFor(() => {
      expect(popup).not.toHaveAttribute('data-starting-style');
      expect(popup?.getBoundingClientRect().bottom).toBeLessThanOrEqual(top);
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    // Axe runs after the play: the closing list's focus guards would still be there.
    await waitFor(() => expect(document.querySelector('[data-base-ui-focus-guard], [data-ending-style]')).toBeNull());
  },
};

const taxYears = ['2025', '2024', '2023', '2022', '2021', '2020', '2019'];

// A choice far from the phone tab bar at 125 % text (Settings' tax year): the list keeps Base UI's layout that puts the
// selected option over its trigger, and all seven options show without scrolling (2026-11-25).
export const FarFromTabBar: Story = {
  globals: { textZoom: '125' },
  render: () => (
    <div className="flex min-h-dvh flex-col justify-start">
      <div className="flex flex-col gap-stack-xs pt-8">
        <Select defaultValue="2025">
          <SelectLabel>Tax year</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {taxYears.map((year) => (
              <SelectItem key={year} value={year}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabBar label="Main" items={[{ href: '#settings', label: 'Settings', icon: ListIcon, current: true }]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Tax year' });
    await userEvent.click(trigger);
    const document = canvasElement.ownerDocument;
    await waitFor(() => expect(document.querySelectorAll('[data-slot="select-item"]')).toHaveLength(taxYears.length));
    const popup = document.querySelector('[data-slot="select-content"]');
    // Measured once the list holds still: it can still move after its opening scale has ended.
    if (popup !== null) await settled(popup);
    const box = trigger.getBoundingClientRect();
    const selected = document.querySelector('[data-slot="select-item"][data-selected]')?.getBoundingClientRect();
    // The selected option's box sits over the trigger.
    await expect(Math.abs((selected?.top ?? Number.NaN) - box.top)).toBeLessThanOrEqual(2);
    await expect(Math.abs((selected?.bottom ?? Number.NaN) - box.bottom)).toBeLessThanOrEqual(2);
    // Every option shows inside the list, none scrolled away and none under the bar.
    const frame = popup?.getBoundingClientRect();
    const bar = document.querySelector('[data-slot="tab-bar"] nav')?.getBoundingClientRect();
    const top = bar !== undefined && bar.height > 0 ? bar.top : window.innerHeight;
    for (const option of document.querySelectorAll('[data-slot="select-item"]')) {
      const rect = option.getBoundingClientRect();
      await expect(rect.top).toBeGreaterThanOrEqual(frame?.top ?? Number.POSITIVE_INFINITY);
      await expect(rect.bottom).toBeLessThanOrEqual(Math.min(frame?.bottom ?? 0, top));
    }
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    // Axe runs after the play: the closing list's focus guards would still be there.
    await waitFor(() => expect(document.querySelector('[data-base-ui-focus-guard], [data-ending-style]')).toBeNull());
  },
};

const goToYears = ['2026', '2025', '2024', '2023', '2022', '2021', '2020'];

// A choice 3rem above the phone tab bar at 125 % text (the Log's Go to year at the page's end): all seven years show,
// above the bar, and when the list covers its trigger, the chosen year sits on it (2026-11-26).
export const NearTabBar: Story = {
  globals: { textZoom: '125' },
  render: () => (
    <div className="flex min-h-dvh flex-col justify-end gap-12">
      <div className="flex flex-col gap-stack-xs">
        <Select defaultValue="2026">
          <SelectLabel>Go to year</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {goToYears.map((year) => (
              <SelectItem key={year} value={year}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabBar label="Main" items={[{ href: '#log', label: 'Log', icon: ListIcon, current: true }]} />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Go to year' });
    window.scrollTo(0, trigger.ownerDocument.documentElement.scrollHeight);
    await opensInView(trigger, 7);
  },
};

// The buy day centred on a page with the phone tab bar at 125 % text (the plan's schedule): seven of the 28 days show
// above the bar, and when the list covers its trigger, the chosen day sits on it (2026-11-26).
export const BuyDayOverTrigger: Story = {
  globals: { textZoom: '125' },
  render: () => (
    <div className="flex min-h-dvh flex-col justify-center">
      <div className="flex flex-col gap-stack-xs">
        <Select defaultValue="14">
          <SelectLabel>Buy day</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {days.map((day) => (
              <SelectItem key={day} value={day}>
                {day}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabBar label="Main" items={[{ href: '#plan', label: 'Plan', icon: ListIcon, current: true }]} />
    </div>
  ),
  play: async ({ canvas }) => opensInView(canvas.getByRole('combobox', { name: 'Buy day' }), 7),
};

const countries = ['Portugal', 'Germany', 'Spain', 'France', 'Italy', 'Ireland', 'Austria', 'Belgium'];

// A long list whose trigger sits mid-screen with the phone tab bar at 125 % text (onboarding's country): the list
// shows seven of its options, and when it covers its trigger, the chosen one sits on it (2026-11-26).
export const MidScreenLongList: Story = {
  globals: { textZoom: '125' },
  render: () => (
    <div className="flex min-h-dvh flex-col justify-start">
      <div className="flex flex-col gap-stack-xs" style={{ paddingTop: 300 }}>
        <Select defaultValue="Portugal">
          <SelectLabel>Country</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {countries.map((country) => (
              <SelectItem key={country} value={country}>
                {country}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabBar label="Main" items={[{ href: '#settings', label: 'Settings', icon: ListIcon, current: true }]} />
    </div>
  ),
  play: async ({ canvas }) => opensInView(canvas.getByRole('combobox', { name: 'Country' }), 7),
};

const languages = [
  { value: 'en', label: 'English' },
  { value: 'pt-PT', label: 'Português (Portugal)' },
  { value: 'de', label: 'Deutsch' },
];

// The list opened by click and left open for the after-visit axe pass (Settings' language in the pt-PT sweep): once the opening
// fade has ended, axe finds nothing, and the listbox takes its name from the label (2026-11-26).
export const OpenList: Story = {
  name: 'Open list',
  render: () => (
    <Select defaultValue="en">
      <SelectLabel>Language</SelectLabel>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {languages.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Language' });
    await userEvent.click(trigger);
    const document = canvasElement.ownerDocument;
    await waitFor(() => expect(document.querySelectorAll('[data-slot="select-item"]')).toHaveLength(languages.length));
    const popup = document.querySelector('[data-slot="select-content"]');
    if (popup === null) throw new Error('No open list');
    await settled(popup);
    // The focus guards Base UI places around the open list stay; axe runs once their count holds over three frames.
    let last = -1;
    for (let still = 0, frames = 0; still < 3 && frames < 300; frames += 1) {
      await frame();
      const count = document.querySelectorAll('[data-base-ui-focus-guard]').length;
      still = count === last ? still + 1 : 0;
      last = count;
    }
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    // The listbox carries the label's name itself, not only through axe's exemption for a combobox's popup.
    await expect(document.querySelector('[role="listbox"]')).toHaveAccessibleName('Language');
  },
};

export const Open: Story = {
  render: () => (
    <Select defaultValue="EUR" defaultOpen>
      <SelectLabel>Pay currency</SelectLabel>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectGroupLabel>Euro area</SelectGroupLabel>
          <SelectItem value="EUR">Euro (EUR)</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectGroupLabel>Other</SelectGroupLabel>
          <SelectItem value="USD">US dollar (USD)</SelectItem>
          <SelectItem value="CHF" disabled>
            Swiss franc (CHF)
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvasElement }) => {
    const options = canvasElement.ownerDocument.querySelectorAll('[data-slot="select-item"]');
    await expect(options.length).toBe(3);
    for (const option of options) await expect(option.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};
