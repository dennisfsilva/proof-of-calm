import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrast, hexToLinear } from './colour';
import { type Context, cascade, resolve } from './tokens';

// The approved look (docs/BRAND.md §4) as src/styles/tokens.css holds it, and the base layer both looks share.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const sheets = `${read('../src/styles/tokens.css')}\n${read('../src/styles/planner.css')}`;
const theme = bare(read('../src/styles/theme.css'));
const globals = bare(read('../src/styles/globals.css'));

/** A value with every token it names put in, and theirs; a name nothing declares stays as it is written. */
const settle = (value: string, tokens: Map<string, string>): string =>
  value.replace(/var\((--[\w-]+)(?:, [^()]+)?\)/g, (written: string, name: string) => {
    const held = tokens.get(name);
    return held === undefined ? written : settle(held, tokens);
  });

const LOOKS = {
  day: cascade(sheets, { system: 'light', width: 360, oklch: true }),
  night: cascade(sheets, { system: 'dark', width: 360, oklch: true }),
};
const SHADES = Array.from({ length: 12 }, (_, years) => years);
const GROUNDS = ['--background', '--surface', '--wash'];

describe.each(['day', 'night'] as const)('every pair that meets on a screen, by %s', (time) => {
  const missing = (least: number, pairs: (readonly [over: string, under: string])[]) =>
    pairs
      .filter(([over, under]) => contrast(resolve(LOOKS[time], over), resolve(LOOKS[time], under)) < least)
      .map((pair) => pair.join(' on '));

  it('text reaches 4.5:1 and a line that must be seen 3:1', () => {
    const inks = ['--ink', '--ink-2', '--ink-3'].flatMap((ink) => GROUNDS.map((ground) => [ink, ground] as const));
    expect(missing(4.5, inks)).toEqual([]);
    expect(
      missing(
        3,
        GROUNDS.map((ground) => ['--line-2', ground] as const),
      ),
    ).toEqual([]);
    const filled = [
      ['--on-ink', '--ink'],
      ['--on-ink', '--press'],
      ['--ink', '--selection'],
    ] as const;
    expect(missing(4.5, [...filled])).toEqual([]);
  });

  it('a shade carries its ink at 4.5:1 and stands out from the page at 3:1', () => {
    expect(
      missing(
        4.5,
        SHADES.map((years) => [`--on-age-${years}`, `--age-${years}`] as const),
      ),
    ).toEqual([]);
    expect(
      missing(
        3,
        SHADES.map((years) => [`--age-${years}`, '--background'] as const),
      ),
    ).toEqual([]);
  });

  it('a field that wears the youngest shade carries its ink at 4.5:1, and is that shade by night', () => {
    expect(missing(4.5, [['--on-age-0', '--field']])).toEqual([]);
    const shade = resolve(LOOKS[time], '--age-0');
    const day = hexToLinear('#f5decc'); // the shade at 26 % on white, as an empty strip's band is drawn
    expect(resolve(LOOKS[time], '--field')).toEqual(time === 'night' ? shade : day);
  });

  // The pairs that miss 3:1, so that nobody puts a stripe there unknowingly.
  it('the strip lies on the ground', () => {
    const elsewhere = ['--surface', '--wash'].flatMap((ground) =>
      SHADES.map((years) => [`--age-${years}`, ground] as const),
    );
    const night = [
      '--age-10 on --surface',
      '--age-11 on --surface',
      '--age-9 on --wash',
      '--age-10 on --wash',
      '--age-11 on --wash',
    ];
    expect(missing(3, elsewhere)).toEqual(time === 'day' ? ['--age-0 on --wash'] : night);
  });
});

describe('the approved look’s tokens', () => {
  it('both dark blocks are equal', () => {
    const chosen = cascade(sheets, { theme: 'dark', system: 'light', width: 360, oklch: true });
    expect(chosen).toEqual(LOOKS.night);
    expect(cascade(sheets, { theme: 'light', system: 'dark', width: 360, oklch: true })).toEqual(LOOKS.day);
  });

  // Browsers leave the ground out, so ink made for the night would stand on white paper.
  it.each([
    ['the system is dark', { system: 'dark' }],
    ['the reader chose the dark look', { system: 'light', theme: 'dark' }],
  ] as const)('on paper every token is the day’s, also when %s', (_, dark) => {
    const paper = cascade(sheets, { ...dark, width: 360, oklch: true, paper: true });
    const onWhite = (name: string) => contrast(resolve(paper, name), hexToLinear('#ffffff'));
    const lines = ['--ink', '--line-2'].filter((name) => onWhite(name) < 3);
    const words = ['--ink', '--ink-2', '--ink-3'].filter((name) => onWhite(name) < 4.5);
    expect({ lines, words }).toEqual({ lines: [], words: [] });
    expect(paper).toEqual(LOOKS.day);
  });

  it('no type step is under 12.5 px, and each of the fourteen has its leading and its tracking', () => {
    for (const width of [360, 900]) {
      const tokens = cascade(sheets, { system: 'light', width, oklch: true });
      const steps = [...tokens].filter(([name]) => /^--type-[a-z]+$/.test(name));
      expect(steps).toHaveLength(14);
      for (const [name, size] of steps) {
        expect(size, name).toMatch(/^[\d.]+rem$/);
        expect(Number(size.replace('rem', '')) * 16, name).toBeGreaterThanOrEqual(12.5);
        expect([`${name}-leading`, `${name}-tracking`].filter((part) => !tokens.has(part))).toEqual([]);
      }
    }
  });

  it('holds no colour of the planner’s, and theme.css names no token that neither look declares', () => {
    const planners = /^--(?:coin-.+|(?:on-)?accent|positive|negative|surface-\d|overlay.*)$/;
    expect([...LOOKS.day.keys()].filter((name) => planners.test(name))).toEqual([]);
    const all = cascade(sheets, { look: 'planner', system: 'light', width: 360, oklch: true });
    const named = [...theme.matchAll(/var\((--[\w-]+)\)/g)].map((match) => match[1] ?? '');
    expect(named.filter((name) => !all.has(name))).toEqual([]);
  });

  it('the base layer and the rules both looks share read only names the approved look declares', () => {
    // Read without a fallback and declared in no token stylesheet, each for its reason.
    const elsewhere = {
      '--font-sans': 'Tailwind’s theme (theme.css), from --typeface-text',
      '--source-label': 'Learn’s falls chart, through the CSSOM; without it the rule draws nothing, as it should',
    };
    const approved = bare(read('../src/styles/tokens.css'));
    const declared = cascade(approved, { system: 'light', width: 1280, oklch: true });
    const names = [...`${globals}\n${approved}`.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((match) => match[1] ?? '');
    const missing = [...new Set(names)].filter((name) => !declared.has(name));
    expect(missing.sort()).toEqual(Object.keys(elsewhere));
  });

  it('a focused element’s corners are 3 px as drawn, and 0 in the planner', () => {
    const rule = /:focus-visible\s*\{[^}]*border-radius:\s*([^;]+);/.exec(globals)?.[1] ?? '';
    const corner = (look?: 'planner') =>
      (['light', 'dark'] as const).map((system) =>
        settle(rule, cascade(sheets, { ...(look && { look }), system, width: 360, oklch: true })),
      );
    expect([corner(), corner('planner')]).toEqual([
      ['3px', '3px'],
      ['0', '0'],
    ]);
  });

  it('a page with a tab bar keeps the bar’s height and the home indicator’s inset clear, below 48rem only', () => {
    const bottom = (width: number, tabBar: boolean) =>
      (['light', 'dark'] as const).map((system) => {
        const tokens = cascade(sheets, { system, width, oklch: true, tabBar });
        return settle('var(--bottom-bar)', tokens);
      });
    const clear = 'calc(3.8125rem + env(safe-area-inset-bottom))';
    expect(bottom(360, true)).toEqual([clear, clear]);
    expect(bottom(767, true)).toEqual([clear, clear]);
    expect(bottom(768, true)).toEqual(['0px', '0px']);
    expect(bottom(360, false)).toEqual(['0px', '0px']);
  });
});

describe('a planner page’s base layer resolves to what it did (ADR-0071 item 3)', () => {
  // What globals.css set from a token on 29 December 2026, read with the tokens of that day.
  const WAS: Record<string, Record<string, string>> = {
    html: {
      'scroll-padding-top': 'calc(var(--focus-offset) + var(--focus-width) + 1px)',
      'scroll-padding-bottom':
        'calc( max(var(--bottom-bar), var(--toast-inset, 0px)) + var(--focus-offset) + var(--focus-width) )',
    },
    body: {
      'background-color': 'var(--background)',
      color: 'var(--ink)',
      'font-family': 'var(--typeface-text)',
      'font-size': 'var(--type-16)',
      'line-height': 'var(--type-16-leading)',
    },
    // The rule named no family: a heading took the one of the body.
    'h1, h2, h3, h4': {
      'font-family': 'var(--typeface-text)',
      'font-weight': 'var(--weight-semibold)',
      'letter-spacing': 'var(--heading-tracking)',
    },
    a: { color: 'var(--ink)', 'text-decoration-line': 'underline', 'text-underline-offset': '0.2em' },
    '[data-stacked] td:last-child::before': {
      content: 'var(--source-label) / ""',
      display: 'block',
      color: 'var(--ink-2)',
      'font-size': 'var(--type-13)',
      'line-height': 'var(--type-13-leading)',
    },
    // The rule named no corner, and no stylesheet outside the utilities gave one, so it was 0.
    ':focus-visible': {
      outline: 'var(--focus-width) solid var(--focus)',
      'outline-offset': 'var(--focus-offset)',
      'border-radius': '0',
    },
    '::selection': { 'background-color': 'var(--surface-3)', color: 'var(--ink)' },
  };

  const flat = (text: string) => text.trim().replace(/\s+/g, ' ');
  const layer = globals.slice(globals.indexOf('@layer base'));
  const rules = new Map(
    [...layer.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = '', body = '']) => [
      flat(selector),
      Object.fromEntries(
        body
          .split(';')
          .map(flat)
          .filter(Boolean)
          .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]),
      ) as Record<string, string>,
    ]),
  );

  it('knows every rule of the layer that reads a token', () => {
    const reading = [...rules].filter(([, body]) => Object.values(body).some((value) => value.includes('var(')));
    expect(reading.map(([selector]) => selector)).toEqual(Object.keys(WAS));
  });

  it.each(Object.keys(WAS))('%s', (selector) => {
    const sans = /--font-sans:\s*([^;]+);/.exec(theme)?.[1] ?? '';
    const family = selector.startsWith('h1') ? { 'font-family': rules.get('body')?.['font-family'] ?? '' } : {};
    const now = { ...family, ...rules.get(selector) };
    for (const system of ['light', 'dark'] as const)
      for (const chosen of [{}, { theme: 'light' }, { theme: 'dark' }] as const)
        for (const [oklch, paper] of [
          [true, false],
          [false, false],
          [true, true],
          [false, true],
        ] as const) {
          const page: Context = { look: 'planner', system, ...chosen, width: 360, oklch, tabBar: true, paper };
          const before = cascade(read('./fixtures/planner-tokens.css.txt'), page);
          const after = cascade(sheets, page).set('--font-sans', sans);
          const each = (body: Record<string, string>, tokens: Map<string, string>) =>
            Object.fromEntries(Object.entries(body).map(([name, value]) => [name, settle(value, tokens)]));
          expect(each(now, after), JSON.stringify(page)).toEqual(each(WAS[selector] ?? {}, before));
        }
  });
});
