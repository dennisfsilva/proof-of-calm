// The record page's island (.claude/rules/record-page.md; ADR-0045 Deviations of 2026-12-09), loaded by the boot
// script at the end of /en/record and /pt/record and bundled by scripts/bundle-islands.ts. It reads the device's clock once, for the
// days held and the date field's max; keeps the tab's record in sessionStorage; asks the host for a coin's reference
// closes only, never with an amount or a date; and fills the prerendered markup's templates, so every word is the
// page's own. No style attribute is ever set.
import {
  addPurchase,
  closeFor,
  comboboxKey,
  createAxisDateFormatter,
  createFormatters,
  creditSentence,
  decodePageRule,
  deviceTimeZone,
  type EntryHint,
  firstEnding,
  keepState,
  lineView,
  loadPageCloses,
  matchCoins,
  type PageCoin,
  type PageRecord,
  pageCredit,
  pricedPurchase,
  publishedEnd,
  readCoinNames,
  readCoinOption,
  readEntry,
  readKept,
  readRecord,
  readUnits,
  removePurchase,
  setUnits,
  statusFill,
  todayIn,
  writeRecord,
} from '@proofofcalm/app/features/record/site/island';
import { type CoinId, compareDates } from '@proofofcalm/core';
import { pageLocales } from './page-locale';
import { recordChart } from './record-chart';
import { recordFile } from './record-file';
import { keepBar } from './record-keep-bar';

/** The page's locales, as its <html lang> gives them: English on /en/record, pt-PT on /pt/record. */
const LOCALES = pageLocales();

const field = document.querySelector<HTMLInputElement>('#record-coin');
const listbox = document.querySelector<HTMLElement>('#record-coins');
const paid = document.querySelector<HTMLInputElement>('#record-paid');
const date = document.querySelector<HTMLInputElement>('#record-date');
const form = field?.form;
const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
const failed = document.querySelector<HTMLElement>('#record-file-failed');
const status = form?.querySelector<HTMLElement>('[role="status"]');
const list = form?.querySelector<HTMLOListElement>('ol');
const lineTemplate = form?.querySelector<HTMLTemplateElement>('template[data-line]');
const credit = form?.querySelector<HTMLElement>('[data-credit-line]');

if (field && listbox && paid && date && form && submit && failed && status && list && lineTemplate && credit) {
  const timeZone = deviceTimeZone();
  const today = todayIn(Date.now(), timeZone);
  const format = createFormatters(LOCALES.numbers, LOCALES.ui);
  // The prerendered markup holds every node the island looks up (page.tsx; the page's tests).
  const $ = <T extends Element = HTMLTemplateElement>(root: ParentNode, selector: string) =>
    root.querySelector<T>(selector) as T;
  date.max = today;
  for (const max of form.querySelectorAll('[data-max]')) max.textContent = format.date(today);
  const heldTo = $<HTMLElement>(form, '[data-held-to]');
  const showKeep = keepBar($<HTMLElement>(form, 'section[data-keep-bar]'), { format, timeZone });

  const options = new Map<CoinId, { coin: PageCoin; option: HTMLElement }>();
  for (const option of listbox.querySelectorAll<HTMLElement>('[role="option"]')) {
    const coin = readCoinOption(option.dataset);
    if (coin) options.set(coin.id, { coin, option });
  }
  const coins = [...options.values()].map(({ coin }) => coin);
  // A line's name and decimals: the listed coins' and those a record can hold that the page no longer lists (record.tsx),
  // which the search and the file read never offer.
  const known = new Map(
    [
      ...readCoinNames(document.querySelector<HTMLElement>('[data-unlisted-coins]')?.dataset.unlistedCoins),
      ...coins,
    ].map((coin) => [coin.id, coin]),
  );
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[type="radio"][name="country"]')];
  const portugal = form.querySelector<HTMLElement>('[data-portugal]');
  const ruleText = radios.find((radio) => radio.value === 'pt')?.dataset.rule;
  const rules = ruleText === undefined ? null : decodePageRule(ruleText);
  let record: PageRecord = readRecord(sessionStorage);

  // The combobox (APG, with a listbox popup): the field keeps the focus; `shown` are the options the query matches.
  let shown: PageCoin[] = [];
  let active = -1;
  let chosen: PageCoin | null = null;
  const select = (id: CoinId | undefined) => {
    for (const each of options.values()) each.option.setAttribute('aria-selected', String(each.coin.id === id));
  };
  const open = (show: boolean) => {
    listbox.hidden = !show;
    field.setAttribute('aria-expanded', String(show));
    if (!show) active = -1;
    if (active < 0) field.removeAttribute('aria-activedescendant');
  };
  const choose = (coin: PageCoin) => {
    chosen = coin;
    field.value = options.get(coin.id)?.option.textContent ?? coin.name;
    select(coin.id);
    open(false);
  };
  field.addEventListener('input', () => {
    chosen = null;
    select(undefined);
    shown = matchCoins(field.value, coins);
    const matched = new Set(shown.map((coin) => coin.id));
    for (const { coin, option } of options.values()) option.hidden = !matched.has(coin.id);
    active = -1;
    open(shown.length > 0);
  });
  field.addEventListener('keydown', (event) => {
    const step = comboboxKey(event.key, active, listbox.hidden ? 0 : shown.length);
    const coin = shown[step.active];
    if (step.action === 'none') return;
    event.preventDefault();
    if (step.action === 'close') return open(false);
    if (coin === undefined) return;
    if (step.action === 'choose') return choose(coin);
    active = step.active;
    field.setAttribute('aria-activedescendant', options.get(coin.id)?.option.id ?? '');
    select(coin.id);
  });
  listbox.addEventListener('click', (event) => {
    const id = (event.target as Element).closest<HTMLElement>('[role="option"]')?.dataset.coin;
    const coin = id === undefined ? undefined : options.get(id as CoinId)?.coin;
    if (coin === undefined) return;
    choose(coin);
    field.focus();
  });

  /** Clones a template's content and fills each `[data-slot]` it names. */
  const fill = (template: HTMLTemplateElement | null, slots: Record<string, string>) => {
    const filled = document.createElement('span');
    if (template) filled.append(template.content.cloneNode(true));
    for (const slot of filled.querySelectorAll<HTMLElement>('[data-slot]'))
      slot.textContent = slots[slot.dataset.slot ?? ''] ?? '';
    return filled;
  };
  /** Replaces the filled nodes beside a holder's templates, which stay for the next render. */
  const place = (holder: HTMLElement, ...filled: (Node | null)[]) => {
    const nodes = filled.filter((node) => node !== null);
    // Sentences filled from separate templates read with a space between them.
    const spaced = nodes.flatMap((node, at) => (at === 0 ? [node] : [document.createTextNode(' '), node]));
    holder.replaceChildren(...holder.querySelectorAll(':scope > template'), ...spaced);
  };
  const time = (element: HTMLTimeElement, day: typeof today) => {
    element.dateTime = day;
    element.textContent = format.date(day);
  };

  /** Draws the record; `removed`, the purchase a Remove just took away, is said once in the status before the total. */
  const render = (removed?: PageRecord['purchases'][number]) => {
    const lines = [...record.purchases]
      .sort((a, b) => compareDates(b.date, a.date))
      .map((purchase) => ({ purchase, view: lineView(purchase, record.country, rules, today) }));
    // LEGAL §4: a reviewed rule's block stands beside the lines that show its date; under review (the radio carries no
    // rule) the block's one sentence shows whenever Portugal is chosen.
    const dated = ruleText === undefined || lines.some(({ view }) => view.holding !== null);
    if (portugal) portugal.hidden = record.country !== 'pt' || !dated;
    // The day the lines' days held count to: the same `today` as every line's view, in this pass.
    heldTo.hidden = lines.length === 0;
    time($<HTMLTimeElement>(heldTo, 'time'), today);
    list.replaceChildren(
      ...lines.map(({ purchase, view }) => {
        const coin = known.get(purchase.coin);
        const name = coin?.name ?? purchase.coin;
        const line = lineTemplate.content.cloneNode(true) as DocumentFragment;
        $(line, '[data-coin]').textContent = name;
        time($<HTMLTimeElement>(line, 'time[data-bought]'), purchase.date);
        $(line, '[data-paid]').textContent = format.money(purchase.paid, 'EUR');
        const units = view.units;
        const decimals = coin?.decimals ?? 8;
        const kind = units === null ? 'none' : (purchase.from ?? (purchase.estimated ? 'estimate' : 'typed'));
        $(line, 'p[data-units]').replaceChildren(
          fill(
            $(line, `template[data-units="${kind}"]`),
            units === null
              ? { coin: name, date: format.date(purchase.date) }
              : { units: format.units(units, purchase.coin, decimals) },
          ),
        );
        // A cloned template holds no fixed id (page.tsx), so each line's field, hint and panel are named from its id.
        const key = `record-units-${purchase.id}`;
        const row = line.firstElementChild as HTMLElement;
        row.dataset.id = purchase.id;
        const panel = $<HTMLElement>(line, '[data-units-form]');
        panel.id = `${key}-panel`;
        $<HTMLButtonElement>(line, 'button[data-edit]').setAttribute('aria-controls', panel.id);
        $<HTMLInputElement>(panel, 'input').id = key;
        $<HTMLLabelElement>(panel, 'label').htmlFor = key;
        $<HTMLElement>(panel, '[data-units-hint]').id = `${key}-hint`;
        const slots = { places: String(decimals), coin: name, date: format.date(purchase.date) };
        for (const slot of row.querySelectorAll<HTMLElement>('button [data-slot], [data-units-hint] [data-slot]'))
          slot.textContent = slots[slot.dataset.slot as keyof typeof slots] ?? '';
        $(line, 'p[data-held]').replaceChildren(
          fill($(line, `template[data-held="${view.held.form}"]`), { count: format.count(view.held.count) }),
        );
        const holding = $<HTMLElement>(line, 'p[data-holding]');
        holding.hidden = view.holding === null;
        if (view.holding !== null) time($<HTMLTimeElement>(holding, 'time[data-from]'), view.holding);
        return line;
      }),
    );
    const said = statusFill(record.purchases);
    const dates =
      said === null ? {} : said.form === 'other' ? { first: said.first, last: said.last } : { date: said.date };
    const slots = Object.fromEntries(Object.entries(dates).map(([slot, day]) => [slot, format.date(day)]));
    const total = said && { ...slots, count: format.count(said.count), paid: format.money(said.paid, 'EUR') };
    const gone =
      removed &&
      fill($(status, 'template[data-removed]'), {
        coin: known.get(removed.coin)?.name ?? removed.coin,
        date: format.date(removed.date),
      });
    place(status, gone ?? null, said && total && fill($(status, `template[data-count="${said.form}"]`), total));
    const used = pageCredit(record.purchases);
    const coins = record.purchases.map((each) => each.coin);
    const lastOf = (coin: CoinId) => options.get(coin)?.coin.last;
    credit.hidden = used === null;
    // DATA-LICENSE's words as they stand, then the day every coin's closes end on, or their own full stop when the
    // coins end on different days or one is no longer listed (`creditSentence`).
    const words = (selector: string) => $(credit, selector).content.textContent ?? '';
    const named =
      used && words(`template[data-credit="${used.kind}"]`) + (used.fx ? words('template[data-credit-fx]') : '');
    const sentence = creditSentence(named !== null, publishedEnd(coins, lastOf));
    const line =
      sentence?.kind === 'dated'
        ? fill($(credit, 'template[data-credit-sentence]'), { credit: named ?? '', last: format.date(sentence.last) })
        : sentence && fill($(credit, 'template[data-credit-only]'), { credit: named ?? '' });
    place(credit, line);
    void draw(record.purchases, sentence, firstEnding(coins, lastOf));
    showKeep(keepState(record, readKept(sessionStorage)));
  };

  // A hint names itself in its field's aria-describedby only while it shows (accname 2A).
  const hints: Record<EntryHint | 'file', [HTMLElement, HTMLElement | null]> = {
    'no-coin': [field, document.querySelector('#record-no-coin')],
    amount: [paid, document.querySelector('#record-amount')],
    range: [date, document.querySelector('#record-range')],
    file: [submit, failed],
  };
  const hint = (name: keyof typeof hints, on: boolean) => {
    const [target, element] = hints[name];
    if (element === null) return;
    element.hidden = !on;
    if (on) target.setAttribute('aria-describedby', element.id);
    else target.removeAttribute('aria-describedby');
    if (name === 'file') return;
    if (on) target.setAttribute('aria-invalid', 'true');
    else target.removeAttribute('aria-invalid');
  };

  // One request per coin and page load; a failed one leaves the map, so the next Write down asks again.
  const closes = new Map<CoinId, ReturnType<typeof loadPageCloses>>();
  const closesOf = (coin: CoinId) => {
    const known = closes.get(coin) ?? loadPageCloses(coin);
    closes.set(coin, known);
    return known;
  };
  const draw = recordChart($<HTMLElement>(form, 'figure[data-chart]'), {
    today,
    format,
    axisDate: createAxisDateFormatter(LOCALES.ui),
    fill,
    place,
    name: (coin) => known.get(coin)?.name ?? coin,
    load: async (coin) => {
      const loaded = await closesOf(coin).catch(() => null);
      if (loaded?.ok) return loaded.value;
      closes.delete(coin);
      return null;
    },
  });

  let busy = false;
  form.noValidate = true;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    for (const name of Object.keys(hints) as (keyof typeof hints)[]) hint(name, false);
    const coin = chosen;
    const read = readEntry({ coin, paid: paid.value, date: date.value }, today, LOCALES.numbers);
    // readEntry refuses an entry with no coin, so `coin` is null only alongside the coin's hint.
    if (read.kind === 'invalid' || coin === null) {
      const named = read.kind === 'invalid' ? read.hints : (['no-coin'] as const);
      for (const name of named) hint(name, true);
      return hints[named[0] ?? 'no-coin'][0].focus();
    }
    const { entry } = read;
    const { decimals } = coin;
    const base = { id: crypto.randomUUID(), ...entry };
    busy = true;
    const loaded = read.priced ? await closesOf(entry.coin).catch(() => null) : undefined;
    busy = false;
    if (loaded === null || loaded?.ok === false) {
      closes.delete(entry.coin);
      return hint('file', true);
    }
    const day = loaded === undefined ? null : closeFor(loaded.value, entry.date);
    record = addPurchase(record, pricedPurchase(base, day, decimals));
    writeRecord(sessionStorage, record);
    render();
    for (const input of [field, paid, date]) input.value = '';
    chosen = null;
    select(undefined);
    field.focus();
  });
  for (const radio of radios) {
    radio.checked = radio.value === record.country;
    radio.addEventListener('change', () => {
      record = { ...record, country: radio.value === 'pt' ? 'pt' : 'other' };
      writeRecord(sessionStorage, record);
      render();
    });
  }

  // The lines' buttons, by delegation on the list, since render replaces every line.
  const rows = () => [...list.children] as HTMLElement[];
  const rowOf = (id: string) => rows().find((row) => row.dataset.id === id);
  const keep = (next: PageRecord, removed?: PageRecord['purchases'][number]) => {
    record = next;
    writeRecord(sessionStorage, record);
    render(removed);
  };
  const remove = (row: HTMLElement, id: string) => {
    const at = rows().indexOf(row);
    keep(
      removePurchase(record, id),
      record.purchases.find((each) => each.id === id),
    );
    const left = rows();
    const next = left[at] ?? left[at - 1];
    (next ? $<HTMLButtonElement>(next, 'button[data-remove]') : field).focus();
  };
  const toggle = (row: HTMLElement, edit: HTMLButtonElement) => {
    const shown = edit.getAttribute('aria-expanded') !== 'true';
    edit.setAttribute('aria-expanded', String(shown));
    $<HTMLElement>(row, '[data-units-form]').hidden = !shown;
    if (shown) $<HTMLInputElement>(row, '[data-units-form] input').focus();
  };
  const save = (row: HTMLElement, id: string) => {
    const bought = record.purchases.find((each) => each.id === id);
    const input = $<HTMLInputElement>(row, '[data-units-form] input');
    const units = readUnits(input.value, (bought && known.get(bought.coin)?.decimals) ?? 8, LOCALES.numbers);
    if (units === null) {
      // The hint names itself in the field's aria-describedby only while it shows, as the entry fields' hints do.
      const invalid = $<HTMLElement>(row, '[data-units-hint]');
      invalid.hidden = false;
      input.setAttribute('aria-describedby', invalid.id);
      input.setAttribute('aria-invalid', 'true');
      return input.focus();
    }
    keep(setUnits(record, id, units));
    rowOf(id)?.querySelector<HTMLButtonElement>('button[data-edit]')?.focus();
  };
  list.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    const row = button?.closest<HTMLElement>('li[data-id]');
    const id = row?.dataset.id;
    if (!button || !row || id === undefined) return;
    if (button.dataset.remove !== undefined) remove(row, id);
    else if (button.dataset.edit !== undefined) toggle(row, button);
    else if (button.dataset.save !== undefined) save(row, id);
  });
  // Enter in a units field saves it; left alone, it would press Write down.
  list.addEventListener('keydown', (event) => {
    const row = (event.target as Element).closest<HTMLElement>('li[data-id]');
    if (event.key !== 'Enter' || !(event.target as Element).matches('[data-units-form] input') || !row) return;
    event.preventDefault();
    save(row, row.dataset.id ?? '');
  });
  recordFile(form, {
    getRecord: () => record,
    setRecord: (next) => {
      record = next;
    },
    render,
    format,
    fill,
    place,
    today,
    timeZone,
    listed: new Set(coins.map((coin) => coin.id)),
  });
  // Back from the keep page out of the page cache: no script ran on load, so the record and the stamp the keep page
  // wrote under its own key are read again and drawn; render reads the stamp on every draw.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    record = readRecord(sessionStorage);
    render();
  });
  render();
  form.dataset.ready = '';
}
