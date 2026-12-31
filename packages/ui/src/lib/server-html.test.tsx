import { Select as SelectPrimitive } from '@base-ui/react/select';
import { Switch as SwitchPrimitive } from '@base-ui/react/switch';
import type { CalendarDate, Ratio } from '@proofofcalm/core';
import { BookOpenIcon, ChartPieIcon, CircleDotIcon, ListIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AllocationBar } from '../charts/allocation-bar';
import { CoinChart } from '../charts/coin-chart';
import { LineChart } from '../charts/line-chart';
import { ProgressStrip } from '../charts/progress-strip';
import { Sparkline } from '../charts/sparkline';
import { Timeline } from '../charts/timeline';
import { ActionButton } from '../components/action-button';
import { AgeBand } from '../components/age-band';
import { AgeRuler } from '../components/age-ruler';
import { Amount, AmountsHidden, Steady } from '../components/amount';
import { AppHeader } from '../components/app-header';
import { Banner, BannerContent, BannerTitle } from '../components/banner';
import { Button } from '../components/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/card';
import { Checkbox } from '../components/checkbox';
import { Choice } from '../components/choice';
import { CircleToggle } from '../components/circle-toggle';
import { CoinChip } from '../components/coin-chip';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/collapsible';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../components/dialog';
import { Empty, EmptyHeader, EmptyTitle } from '../components/empty';
import { Field, FieldDescription, FieldError, FieldLabel } from '../components/field';
import { FirstWeeks } from '../components/first-weeks';
import { Fold } from '../components/fold';
import { IconButton } from '../components/icon-button';
import { DateInput, Input, NumericInput } from '../components/input';
import { Mark } from '../components/mark';
import { TabBar, TopNav } from '../components/navigation';
import { RadioCard, RadioGroup } from '../components/radio-group';
import { Row } from '../components/row';
import { SegmentedControl } from '../components/segmented-control';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '../components/sheet';
import { Strip } from '../components/strip';
import { Switch } from '../components/switch';
import { Table, TableBody, TableCell, TableExpandableRow, TableGroupHeader } from '../components/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/tabs';
import { TextField } from '../components/text-field';
import { TextLink } from '../components/text-link';
import { Textarea } from '../components/textarea';
import { TickRow } from '../components/tick-row';
import { createToastManager, Toaster } from '../components/toast';
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/tooltip';
import { WorthChart } from '../components/worth-chart';
import { YearTable } from '../components/year-table';

// docs/SECURITY.md §4: the CSP allows no inline style attribute, and the browser blocks one in server
// HTML (React sets client-side styles through the CSSOM, which the policy allows). So no component may
// put a style attribute into what the server renders: a page that did would report a violation in the
// e2e suite and lose the style. Base UI's checkbox, radio and switch would (their hidden input), which
// is why they render a look-alike until hydration (lib/hydrated.ts); these tests hold that line.

const STYLE = /\sstyle="/;
const html = (node: ReactNode) => renderToString(node);

const YEARS = {
  caption: 'By year of purchase',
  heads: { year: 'Year', invested: 'Invested', value: 'Value today' },
  rows: [
    { year: '2024', years: 2, invested: '€600.00', value: '€1,482.14' },
    { year: '2025', years: 1, invested: 'not known', value: '€337.95' },
  ],
  foot: { label: 'All', invested: '€600.00', value: '€1,820.09' },
};

const WORTH = {
  shape: {
    from: 0,
    to: 60,
    top: 100,
    points: [0, 30, 60].map((day) => ({ day, value: 80 })),
    bands: [
      { years: 1, values: [80, 50, 50] },
      { years: 0, values: [0, 30, 30] },
    ],
    steps: [{ day: 0, against: 60 }],
  },
  words: {
    name: 'Invested',
    highest: { at: 1, text: 'Highest, 6 Oct 2025' },
    lines: [
      { at: 50, text: '€500' },
      { at: 100, text: '€1,000' },
    ],
    dates: { all: [{ day: 30, place: 0, text: 'Jan 2026' }], steps: [1], start: 'Dec 2025' },
  },
};

const READING = {
  label: 'Value over time',
  day: (index: number) => String(index),
  say: () => '6 October 2025',
  onShow: () => {},
};

const items = [
  { href: '/today', label: 'Today', icon: CircleDotIcon, current: true },
  { href: '/portfolio', label: 'Portfolio', icon: ChartPieIcon },
  { href: '/log', label: 'Log', icon: ListIcon },
  { href: '/learn', label: 'Learn', icon: BookOpenIcon },
];
const table = {
  summary: 'Show the values as a table',
  columns: ['Date', 'Price'],
  rows: [['17 Oct 2026', '61 640 €']],
};
const axis = { top: '64 000 €', bottom: '52 000 €', start: 'Nov 2025', end: 'Oct 2026' };

const PURCHASE = {
  name: () => 'Bitcoin. 2 years, 11 months. Bought 3 January 2024, €1,500.00.',
  href: '#open',
  open: 'Open this purchase',
};

const components: [string, ReactNode][] = [
  ['ActionButton', <ActionButton key="action">Add a purchase</ActionButton>],
  [
    'TextLink',
    <TextLink key="link" href="/import" quiet>
      Import a file
    </TextLink>,
  ],
  [
    'IconButton',
    <IconButton key="icon" aria-label="Back">
      <ListIcon />
    </IconButton>,
  ],
  [
    'Choice',
    <Choice
      key="choice"
      aria-label="How far back"
      options={[
        { value: '1y', label: '1 year' },
        { value: 'all', label: 'All' },
      ]}
    />,
  ],
  [
    'Choice with options of equal width',
    <Choice
      key="choice-even"
      even
      aria-label="How far back"
      options={[
        { value: 'all', label: 'All' },
        { value: '1y', label: '1Y' },
      ]}
    />,
  ],
  [
    'TextField with a day in words, a note and an error',
    <TextField
      key="text-field"
      id="bought"
      type="date"
      label="The day you bought"
      note="The date stays on this device. It is not sent."
      error="That day has not come yet."
      words="3 December 2026"
      defaultValue="2026-12-03"
    />,
  ],
  ['Mark', <Mark key="mark" size={32} />],
  ...[0, 1, 9, 60].map((count): [string, ReactNode] => [
    `Strip of ${count}`,
    <Strip
      key={count}
      stripes={Array.from({ length: count }, (_, at) => ({
        id: `${at}`,
        year: 2022 + (at % 5),
        years: 0,
        share: 1,
        ...PURCHASE,
      }))}
      label="Your purchases, oldest first"
      line={<p>A stripe for each purchase: wider for more money, deeper for longer held.</p>}
      raised="0"
      hollow="Your first one fills all of this."
    />,
  ]),
  ...[1, 9].map((count): [string, ReactNode] => [
    `Strip of ${count} with words`,
    <Strip
      key={`words ${count}`}
      stripes={Array.from({ length: count }, (_, at) => ({
        id: `${at}`,
        year: 2026,
        years: 0,
        share: 1,
        words: { sum: '€50', day: '8 Dec', coin: 'Bitcoin' },
        ...PURCHASE,
      }))}
      label="Your purchases, oldest first"
      line={<p>A stripe for each purchase: wider for more money, deeper for longer held.</p>}
      raised="0"
    />,
  ]),
  [
    'AppHeader',
    <AppHeader
      key="header"
      brand={{ href: '/today', label: 'Proof of Calm' }}
      navigation={{ label: 'Main', items }}
      settings={{ href: '/settings', label: 'Settings' }}
    />,
  ],
  ['TopNav', <TopNav key="top" label="Main" items={items} />],
  ['TabBar', <TabBar key="tabs" label="Main" items={items} />],
  ['Switch, off', <Switch key="off" aria-label="Reduce motion" />],
  ['Switch, on and disabled', <Switch key="on" aria-label="Reduce motion" defaultChecked disabled />],
  ['Checkbox, ticked', <Checkbox key="ticked" aria-label="I understand" defaultChecked />],
  ['Checkbox, mixed', <Checkbox key="mixed" aria-label="Some coins" indeterminate />],
  [
    'RadioGroup with cards',
    <RadioGroup key="radio" aria-label="Country" defaultValue="PT">
      <RadioCard value="PT" badge="PT" title="Portugal" line="365 days" />
      <RadioCard value="DE" badge="DE" title="Germany" />
    </RadioGroup>,
  ],
  ['TickRow, ticked', <TickRow key="tick" name="The day" detail="The 365 days are counted from it." defaultChecked />],
  ['CircleToggle', <CircleToggle key="circle" aria-label="Part 1 sold" defaultPressed />],
  [
    'Textarea in a Field',
    <Field key="textarea">
      <FieldLabel>Why</FieldLabel>
      <Textarea defaultValue="To hold through 2030." />
    </Field>,
  ],
  [
    'Collapsible, closed',
    <Collapsible key="closed">
      <CollapsibleTrigger>More</CollapsibleTrigger>
      <CollapsibleContent>Venue</CollapsibleContent>
    </Collapsible>,
  ],
  [
    'Collapsible, open',
    <Collapsible key="open" defaultOpen>
      <CollapsibleTrigger>More</CollapsibleTrigger>
      <CollapsibleContent>Venue</CollapsibleContent>
    </Collapsible>,
  ],
  [
    'Tooltip',
    <Tooltip key="tooltip" defaultOpen>
      <TooltipTrigger render={<Button variant="ghost" size="icon" aria-label="Add" />} />
      <TooltipContent>Add</TooltipContent>
    </Tooltip>,
  ],
  [
    'Timeline',
    <Timeline
      key="timeline"
      phases={[
        { kind: 'buy', label: 'Buy', detail: '2026 to 2028', from: 0, to: 0.5 },
        { kind: 'sell', label: 'Sell', detail: '2030', from: 0.7, to: 0.9, marks: [{ at: 0.7, done: true }] },
      ]}
      today={0.2}
      elapsed={0.2}
      todayLabel="Today, 17 October 2026"
      axis={{ start: 'Jan 2026', end: 'Jun 2031' }}
      milestones={[{ id: 'today', date: '17 Oct 2026', label: 'Today', when: 'today' }]}
      label="Plan"
      description="Buy until 2028, sell in 2030."
      references={[{ id: 'peak', label: 'Expected peak', detail: '2030', from: 0.7, to: 0.8 }]}
      table={{
        summary: 'Show the milestones as a table',
        columns: ['Date', 'Milestone'],
        rows: [['17 Oct 2026', 'Today']],
      }}
    />,
  ],
  [
    'CoinChart',
    <CoinChart
      key="coin"
      viewBox={{ width: 300, height: 100 }}
      colour="btc"
      path="M0 50L300 40"
      markers={[{ id: 'b', kind: 'buy', x: 100, y: 45 }]}
      average={{ y: 48, label: 'Average 58 000 €' }}
      axis={axis}
      legend={{ price: 'BTC price', buy: 'Buy', sell: 'Sale', average: 'Average cost' }}
      points={[{ x: 0, y: 50, label: '1 Nov: 52 000 €' }]}
      label="BTC price"
      table={table}
    />,
  ],
  [
    'LineChart',
    <LineChart
      key="line"
      viewBox={{ width: 300, height: 100 }}
      series={[{ id: 'v', label: 'Value', colour: 'btc', path: 'M0 50L300 40' }]}
      axis={axis}
      label="Value"
      table={table}
    />,
  ],
  ['Input', <NumericInput key="numeric" aria-label="Amount" defaultValue="250" />],
  ['Input, text', <Input key="text" aria-label="Note" />],
  [
    'SegmentedControl',
    <SegmentedControl
      key="segments"
      aria-label="Range"
      options={[
        { value: '30d', label: '30D' },
        { value: '1y', label: '1Y' },
      ]}
    />,
  ],
  [
    'Tabs',
    <Tabs key="settings" defaultValue="plan">
      <TabsList aria-label="Settings">
        <TabsTrigger value="plan">Plan</TabsTrigger>
        <TabsTrigger value="data">Data</TabsTrigger>
      </TabsList>
      <TabsContent value="plan">Plan</TabsContent>
      <TabsContent value="data">Data</TabsContent>
    </Tabs>,
  ],
];

const ratio = (value: string) => value as Ratio;

/** The rest of the inventory, so that no component, old or new, slips a style attribute in. */
const inventory: [string, ReactNode][] = [
  [
    'Rows with and without a link',
    <ul key="rows">
      <Row
        href="/purchase"
        lead={<span className="bg-age-2" />}
        title="2 years, 11 months"
        under="3 Jan 2024"
        value="€1,500.00"
        valueUnder="0.03791560 BTC"
        last="365 days: 2 Jan 2025"
      />
      <Row title="11 years" under="23 Nov 2015" value="€50.00" />
    </ul>,
  ],
  [
    'A band in a list and its ruler',
    <div key="ages">
      <AgeBand age={{ years: 11, sinceYear: 36 }} longest={17.2} />
      <AgeRuler age={{ years: 11, sinceYear: 36 }} />
    </div>,
  ],
  [
    'The calendar of the first weeks',
    <FirstWeeks
      key="first-weeks"
      label="December 2026"
      weekdays={['M', 'T', 'W', 'T', 'F', 'S', 'S']}
      weeks={[
        [
          { date: '2026-12-28', day: 28, month: 'Dec', bought: true, href: '#28', name: PURCHASE.name },
          { date: '2026-12-29', day: 29, today: true, name: () => '29 December, today' },
          { date: '2026-12-30', day: 30, later: true },
          null,
        ],
      ]}
      raised="2026-12-28"
    />,
  ],
  [
    'Folds of both shapes, open and closed',
    <div key="folds">
      {[true, false].map((open) => (
        <div key={String(open)}>
          <Fold title="Already in your record" aside="36" open={open}>
            <p>Same day, coin, amount and units.</p>
          </Fold>
          <Fold shape="small" title="Conditions and source" open={open} />
          <Fold shape="small" quiet title="Show as a table" open={open} />
        </div>
      ))}
    </div>,
  ],
  ['The table by year of purchase', <YearTable key="year-table" {...YEARS} />],
  ['The worth over time', <WorthChart key="worth-chart" {...WORTH} />],
  ['The worth over time, to be read', <WorthChart key="worth-read" {...WORTH} reading={READING} />],
  [
    'Banner',
    <Banner key="banner">
      <BannerContent>
        <BannerTitle>Back up your data</BannerTitle>
      </BannerContent>
    </Banner>,
  ],
  [
    'Card',
    <Card key="card">
      <CardHeader>
        <CardTitle>Buy for October</CardTitle>
      </CardHeader>
      <CardContent>
        <CoinChip coin="BTC" colour="btc" amount="175 €" />
      </CardContent>
    </Card>,
  ],
  [
    'Dialog and Sheet, closed',
    <div key="overlays">
      <Dialog>
        <DialogTrigger>End buying</DialogTrigger>
        <DialogContent closeLabel="Close">
          <DialogTitle>End buying now?</DialogTitle>
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger>Why?</SheetTrigger>
        <SheetContent closeLabel="Close">
          <SheetTitle>Why hold for a year</SheetTitle>
        </SheetContent>
      </Sheet>
    </div>,
  ],
  [
    'Empty',
    <Empty key="empty">
      <EmptyHeader>
        <EmptyTitle>No plan yet</EmptyTitle>
      </EmptyHeader>
    </Empty>,
  ],
  [
    'Field with a date, a description and an error',
    <Field key="date" invalid>
      <FieldLabel>First buy</FieldLabel>
      <DateInput defaultValue="2026-11-01" />
      <FieldDescription>The day of the first purchase.</FieldDescription>
      <FieldError>Choose a date after today.</FieldError>
    </Field>,
  ],
  [
    'Table with an open row and a month header',
    <Table key="table">
      <TableBody>
        <TableGroupHeader colSpan={2}>October 2026</TableGroupHeader>
        <TableExpandableRow summary="BTC" colSpan={2} detail="0.0371 BTC" defaultOpen>
          <TableCell numeric>2 412,50 €</TableCell>
        </TableExpandableRow>
      </TableBody>
    </Table>,
  ],
  ['Toaster', <Toaster key="toaster" closeLabel="Dismiss" toastManager={createToastManager()} />],
  [
    'ProgressStrip',
    <ProgressStrip
      key="strip"
      strip={{
        start: '2026-01-05' as CalendarDate,
        end: '2028-12-05' as CalendarDate,
        segments: [{ kind: 'buy', from: ratio('0'), to: ratio('1'), openEnded: false }],
        peak: null,
        today: ratio('0.2'),
        elapsed: ratio('0.2'),
      }}
      phases={[{ kind: 'buy', label: 'Buy', range: '2026 to 2028' }]}
      label="Plan"
      table={table}
    />,
  ],
  [
    'Sparkline and AllocationBar',
    <div key="small-charts">
      <Sparkline viewBox={{ width: 100, height: 30 }} path="M0 20L100 10" colour="eth" label="ETH" table={table} />
      <AllocationBar
        segments={[{ id: 'BTC', label: 'BTC', colour: 'btc', start: 0, end: 1, share: '100 %' }]}
        label="Allocation"
        table={table}
      />
    </div>,
  ],
];

describe('server HTML carries no style attribute (docs/SECURITY.md §4)', () => {
  it('notices one where there is one', () => {
    expect(html(<span style={{ color: 'currentcolor' }} />)).toMatch(STYLE);
  });

  it.each([...components, ...inventory])('%s', (_name, node) => {
    expect(html(node)).not.toMatch(STYLE);
  });

  it('keeps the look-alikes in the state the client will have', () => {
    expect(html(<Switch aria-label="On" defaultChecked />)).toContain('data-checked=""');
    expect(html(<Checkbox aria-label="Mixed" indeterminate />)).toContain('data-indeterminate=""');
    const cards = html(
      <RadioGroup aria-label="Country" defaultValue="DE">
        <RadioCard value="PT" title="Portugal" />
        <RadioCard value="DE" title="Germany" />
      </RadioGroup>,
    );
    expect(cards.match(/data-checked=""/g)).toHaveLength(1);
    expect(cards.indexOf('data-checked=""')).toBeGreaterThan(cards.indexOf('Portugal'));
  });

  // Why the look-alikes exist, and the one component still to solve: Base UI's own switch carries an
  // inline style in server HTML, and so does Select, whose hidden input sits beside parts the caller
  // composes. A Select must render on the client (after the store has hydrated, as the screens do).
  it('records where Base UI itself puts one: the switch and the select', () => {
    expect(html(<SwitchPrimitive.Root aria-label="Raw" />)).toMatch(STYLE);
    expect(html(<SelectPrimitive.Root defaultValue="EUR" />)).toMatch(STYLE);
  });
});

// A hidden amount leaves the page: what the server sends holds no figure either, the invisible layers included.
describe('hidden amounts (docs/DESIGN.md §8)', () => {
  const FIGURES = ['5,576.20', '618.94', '6,195.14', '10.0'];
  const page = (hidden: boolean) =>
    html(
      <AmountsHidden hidden={hidden} word="hidden">
        <p>
          <Amount>€5,576.20</Amount>
        </p>
        <p>
          <Steady
            say={(hidden) =>
              hidden ? (
                <>
                  You have invested <Amount>€6,195.14</Amount>
                </>
              ) : (
                <>
                  <Amount>€618.94</Amount> less (<Amount>−10.0 %</Amount>) than the <Amount>€6,195.14</Amount>
                </>
              )
            }
          />
        </p>
      </AmountsHidden>,
    );

  it('holds the word and none of the figures while hidden', () => {
    const hidden = page(true);
    expect(hidden).toContain('hidden</span>');
    expect(FIGURES.filter((figure) => hidden.includes(figure))).toEqual([]);
    expect(hidden).not.toMatch(STYLE);
  });

  it('holds the years and the words of the table by year while hidden, and none of its amounts', () => {
    const table = html(
      <AmountsHidden hidden word="hidden">
        <YearTable {...YEARS} />
      </AmountsHidden>,
    );
    for (const words of ['2024', '2025', 'not known']) expect(table).toContain(words);
    expect(['600', '482', '337', '820'].filter((figure) => table.includes(figure))).toEqual([]);
    expect(table).not.toMatch(STYLE);
  });

  it('holds each figure once while shown', () => {
    const shown = page(false);
    for (const figure of FIGURES) expect(shown.split(figure), figure).toHaveLength(2);
    expect(shown).not.toMatch(STYLE);
  });

  it('is text and nothing else where no amount can be hidden', () => {
    expect(html(<Amount>€5,576.20</Amount>)).toBe('€5,576.20');
  });
});

it('draws the worth over time for the narrowest phone, which a wider page stretches', () => {
  const page = html(<WorthChart {...WORTH} />);
  expect(page.match(/viewBox="0 0 320 206" preserveAspectRatio="none"/g)).toHaveLength(2);
  expect(page.match(/<svg aria-hidden="true"/g)).toHaveLength(3);
});

it('sends the slider of the worth over time hidden, since only a script can move it', () => {
  const page = html(<WorthChart {...WORTH} reading={READING} />);
  expect(page.match(/<input [^>]*>/g)).toEqual([expect.stringMatching(/ hidden="".* aria-label="Value over time"/)]);
  expect(page).toMatch(/<g data-slot="worth-hand" class="invisible data-up:visible">/);
  expect(page).not.toContain('data-up=""');
  expect(html(<WorthChart {...WORTH} />)).not.toMatch(/<input|worth-hand|worth-picture/);
});

it('says the words of the worth over time, and no amount while they are hidden', () => {
  const page = (hidden: boolean) =>
    html(
      <AmountsHidden hidden={hidden} word="hidden">
        <WorthChart {...WORTH} reading={READING} />
      </AmountsHidden>,
    );
  for (const words of ['Invested', 'Highest, 6 Oct 2025', 'Dec 2025', 'Jan 2026']) {
    expect(page(false)).toContain(`>${words}</text>`);
    expect(page(true)).toContain(`>${words}</text>`);
  }
  expect(page(false)).toContain('>€1,000</text>');
  expect(page(true)).not.toContain('€');
  expect(page(false)).not.toMatch(STYLE);
});

// A strip answers to a screen reader before its script runs, and without one.
describe('a strip’s purchases, before a script', () => {
  const said = (amount: string) => `Bitcoin. 2 years, 11 months. Bought 3 January 2024, ${amount}.`;
  const name = (hidden: boolean) => said(hidden ? 'hidden' : '€1,500.00');
  const strip = (hidden: boolean, href?: string) =>
    html(
      <AmountsHidden hidden={hidden} word="hidden">
        <Strip
          stripes={['a', 'b'].map((id) => ({ id, year: 2024, years: 2, share: 1, name, ...(href && { href }) }))}
          label="Your purchases, oldest first"
          line={<p>A stripe for each purchase: wider for more money, deeper for longer held.</p>}
        />
      </AmountsHidden>,
    );

  it('are a list of links with their names, and the newest is the Tab stop', () => {
    const page = strip(false, '#open');
    expect(page).toMatch(/<ol role="list"[^>]* aria-label="Your purchases, oldest first"/);
    expect(
      [...page.matchAll(/<a href="#open"[^>]*tabindex="(-?\d)"[^>]*>([^<]+)<\/a>/gi)].map(([, ...one]) => one),
    ).toEqual([
      ['-1', said('€1,500.00')],
      ['0', said('€1,500.00')],
    ]);
  });

  it('are buttons in a sample, which opens nothing', () => {
    expect(strip(false).match(/<button type="button"/g)).toHaveLength(2);
    expect(strip(false)).not.toContain('<a ');
  });

  it('hold no figure while amounts are hidden', () => {
    expect(strip(true)).toContain(said('hidden'));
    expect(strip(true)).not.toContain('1,500');
  });
});
