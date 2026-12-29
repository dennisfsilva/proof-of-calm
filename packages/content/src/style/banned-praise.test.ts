import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { findBanned } from './banned.ts';

// The English rows of `advice.en` for urging, gamification and comfort about the future (docs/BRAND.md §2;
// docs/CONTENT-STYLE.md §2's row of urging). Each row refuses its example, the row of the style guide and the lint
// cannot part, and praise of a person's care passes since 2026-12-27 (ADR-0066), as do the approved lines.

const rules = (text: string) => findBanned(text).map((finding) => `${finding.rule}: ${finding.match}`);

// The ban list's patterns compile on the first call (#600's pattern): it runs here, outside any test's timeout, so
// each test below reads them warm.
beforeAll(() => {
  findBanned('warm');
}, 60_000);

/** The English words of docs/CONTENT-STYLE.md §2's row of urging: its first cell, split at the commas. */
function urgingRow(): string[] {
  const guide = readFileSync(new URL('../../../../docs/CONTENT-STYLE.md', import.meta.url), 'utf8');
  const section = guide.slice(guide.indexOf('## 2. '), guide.indexOf('## 3. '));
  const row = section.split('\n').find((line) => /^\|[^|]+\|\s*urging\b/u.test(line));
  if (row === undefined) throw new Error('docs/CONTENT-STYLE.md §2 has no row of urging');
  const first = row.split('|')[1] ?? '';
  return first
    .split(',')
    .map((word) => word.trim())
    .filter((word) => word !== '');
}

describe('the English rows of urging, gamification and comfort (docs/CONTENT-STYLE.md §2)', () => {
  it.each<[string, string, string[]]>([
    ['keep it up', 'Keep it up. Keep it up!', ['advice: Keep it up', 'advice: Keep it up']],
    ['stay the course', 'Stay the course.', ['advice: Stay the course']],
    ['hang in there', 'Hang in there. Stick with it.', ['advice: Hang in there', 'advice: Stick with it']],
    ['trust the process', 'Trust the process.', ['advice: Trust the process']],
    ['don’t panic', "Don’t panic. Don't panic.", ['advice: Don’t panic', "advice: Don't panic"]],
    ['diamond hands', 'Diamond hands.', ['advice: Diamond hands']],
    ['streak', 'A 3-month streak. Two streaks.', ['advice: streak', 'advice: streaks']],
    ['badge', 'A badge for it. Badges.', ['advice: badge', 'advice: Badges']],
    ['level up', 'Level up. Levelup.', ['advice: Level up', 'advice: Levelup']],
    ['crush', 'Crushing it. Crush it.', ['advice: Crushing', 'advice: Crush']],
    ['win', 'A win for you. A winning month. Bitcoin wins again.', ['advice: win', 'advice: winning', 'advice: wins']],
    [
      'don’t worry',
      'Don’t worry. No need to worry. Nothing to worry about.',
      ['advice: Don’t worry', 'advice: No need to worry', 'advice: Nothing to worry'],
    ],
    ['you’re on track', 'You’re on track.', ['advice: You’re on track']],
    ['peace of mind', 'Peace of mind.', ['advice: Peace of mind']],
  ])('finds the %s row', (_row, text, expected) => {
    expect(rules(text)).toEqual(expected);
  });

  it('matches the apostrophe forms U+0027 and U+2019 and the hyphen forms U+002D and U+2011', () => {
    expect(rules("Don't worry. Don’t worry. Dont worry.")).toEqual([
      "advice: Don't worry",
      'advice: Don’t worry',
      'advice: Dont worry',
    ]);
    expect(rules("You're on track. You’re on track.")).toEqual(["advice: You're on track", 'advice: You’re on track']);
    expect(rules('Level-up. Level‑up.')).toEqual(['advice: Level-up', 'advice: Level‑up']);
  });

  // `keep it up` is refused everywhere but before "to date" (docs/CONTENT-STYLE.md §2's row of urging).
  it.each<[string, string]>([
    ['Keep it up.', 'Keep it up'],
    ['Keep it up!', 'Keep it up'],
    ['Keep it up: 12 months.', 'Keep it up'],
    ['Keep it up, 12 months in a row.', 'Keep it up'],
    ['Keep it up — a full year.', 'Keep it up'],
    ['Keep it up', 'Keep it up'],
    ['Keep it up\n\nThe next purchase is on 5 Jan.', 'Keep it up'],
    ['Keep it up to the end!', 'Keep it up'],
    ['Keep it up to 5 December!', 'Keep it up'],
    ['Keep it up for another year.', 'Keep it up'],
  ])('refuses %j', (text, match) => {
    expect(rules(text)).toEqual([`advice: ${match}`]);
  });

  it('passes the plain sentences that hold the words of `keep it up`', () => {
    for (const copy of [
      'Save a record file now and then to keep it up to date.',
      'Keep it up to date: save the file after each purchase.',
      'keep it up to date',
      'Keep it up to date.',
      'Keep it up-to-date.',
      'Keep it up‑to‑date.',
    ]) {
      expect(rules(copy), copy).toEqual([]);
    }
  });

  it('passes praise of a person’s care, in English and in Portuguese (ADR-0066)', () => {
    for (const copy of [
      'Well done.',
      'Congratulations, every purchase is in.',
      'Great job. Great work. Nice work.',
      'You did it: the whole year is in the record.',
      'Parabéns.',
      'Muito bem.',
      'Bom trabalho.',
    ]) {
      expect(rules(copy), copy).toEqual([]);
    }
  });

  // docs/BRAND.md §2 and the approved screens (docs/design-reference/README.md).
  it('passes the approved lines of the voice', () => {
    for (const copy of [
      'Your crypto, purchase by purchase.',
      'Backed up today. All of it, well kept.',
      'One stripe, all yours.',
      'No purchase this month. Everything else got a month older.',
      'A year without a purchase is a year the others got older.',
      'Today is your buy day: €100 of Bitcoin, as you planned. Bought it? Add the purchase.',
      'Price alerts. Your phone has enough to say.',
      'Keeping it safe',
      'A tua cripto, compra a compra.',
      'Uma risca, toda tua.',
      'Hoje é o teu dia de compra: 100 € de Bitcoin, como planeaste. Se já compraste, adiciona a compra.',
      'Alertas de preço. O teu telemóvel já fala que chegue.',
      'Uma corretora, uma carteira ou um consultor. Não guarda moedas, não compra nem vende por ti, e nunca te diz se o deves fazer.',
    ]) {
      expect(rules(copy), copy).toEqual([]);
    }
  });

  it('passes the title of a row in Transactions, and refuses the order one word away', () => {
    for (const title of ['Compra de Bitcoin', 'Venda de Ether', 'Venda de BTC', 'Compra de {coin}'])
      expect(rules(title), title).toEqual([]);
    for (const order of [
      'Compra Bitcoin',
      'Venda Ether',
      'Compra de imediato Bitcoin',
      'Venda de uma vez as suas bitcoins',
      'Venda de BTC antes de março',
      'Faça já a sua compra de Bitcoin',
    ])
      expect(rules(order), order).toHaveLength(1);
  });

  // The product says "tu" since 2026-12-27, so each of these rows holds its forms beside the formal ones.
  it('refuses the "tu" forms of the Portuguese rows on dips, riches and urging', () => {
    for (const text of [
      'Compra na queda',
      'Compras na queda',
      'Fica rico',
      'Ficas rica',
      'Constrói património',
      'Constróis património',
      'Continua assim',
      'Continuas assim',
      'Continuem assim',
    ])
      expect(rules(`${text}.`), text).toEqual([`advice: ${text}`]);
  });

  it('refuses every English word of the style guide’s row, so the document and the lint cannot part', () => {
    const words = urgingRow();
    expect(words.length).toBeGreaterThanOrEqual(15);
    for (const word of words) expect(rules(word), word).toEqual([`advice: ${word}`]);
  });

  it('passes the strings the public page plans', () => {
    for (const copy of [
      'Proof of Calm',
      'Written down: 1 purchase',
      'Keep this record',
      'Read a file',
      'This writes it down. It does not buy.',
      // The counted doors (docs/ROADMAP.md, M3's Done when 11), with the labels #772's decisions 1 to 4 set
      // (ADR-0060's Reading of 2026-12-10), and the price page's link and counted lines.
      'A Bitcoin address, read on this device',
      'My Bitpanda purchases, read on this device',
      'Other assets in my file, not only crypto',
      "Another exchange's file, read on this device",
      "The year's figures I logged, listed for my tax return",
      'Where this goes if I keep going, on my own assumptions',
      'What the app would cost',
      'Not built yet. Proof of Calm counts visits to this page: one number a day, with nothing about you.',
      'The paid app is not built yet, so there is nothing to buy.',
      'Proof of Calm counts visits to the price page, /en/price: one number a day, with nothing about you.',
      '€29 a year (not built yet), with the record free',
      '€49 a year, the first 60 days at no charge (not built yet)',
      // The door line (docs/LEGAL.md §4 holds the same words).
      'Crypto can lose all its value. Proof of Calm writes down your purchases on this device; it gives no financial or tax advice and places no orders.',
      // The moments of the blueprint (docs/research/direction-review-2026-12.md §6).
      'Written down: 1 purchase, 100,00 € put in on 5 Dec 2026. The units are an estimate until you type them. It exists in this tab only.',
      'November 2026 is done, the 19th month logged.',
      'Nothing to do until 5 Dec 2026.',
      'Wrote 100,00 € on 5 Nov 2026: ≈ 0,00084 BTC, ≈ 0,0120 ETH. Undo',
      'Your purchase of 2 Feb 2026 (0,0031 BTC, 250,00 €) left Portugal’s holding period on 2 Feb 2027. From that day a gain on it is not taxed in Portugal and a loss on it is not deductible, under the conditions listed.',
      // The computed-from line (docs/LEGAL.md §4), once per page beside the dated lines.
      'Computed from your dates under Portugal’s 365-day rule (art. 10 n.º 22 CIRS); rule reviewed on 5 Nov 2026.',
      'It left the one-year period on 3 Feb 2027. From that day a gain on it is not taxed and a loss on it is not deductible. Nothing else changed.',
      'Prices have fallen. At the close of 19 Nov 2026 what you hold was worth 2 890 €; you have put in 3 300 €. Your units are unchanged: 0,0404 BTC and 0,298 ETH. Earlier falls',
      'November 2026’s buy day was 5 Nov 2026. Today is 20 Nov 2026. Did you buy?',
      'November 2026 has no purchase. Nothing else changes. Next buy day: 5 Dec 2026.',
      'Read on this device, sent nowhere: 47 rows from Kraken. Added 7 purchases and 1 sale, replaced 3 estimates, settled September to November 2026. Left out 9 rows; the reasons are listed. Undo',
      '2026 in your record: 14 purchases, 1 400,00 € put in, 1 sale. 13 purchases left their holding period this year; 14 are inside it. At the year’s last close it was worth 3 240 €.',
      'This record is on this phone only, and the developer has no copy. Record file saved 12 Nov 2026; 3 purchases since.',
      'Safari deletes a site’s data after 7 days without a visit unless the app is on the Home Screen.',
    ]) {
      expect(rules(copy), copy).toEqual([]);
    }
  });
});
