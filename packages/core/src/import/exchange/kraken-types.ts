// The words a Kraken ledger row is sorted by: its type and subtype, and its asset code (docs/DOMAIN.md
// §3.13, the exchange import). The K keys are the sources ADR-0056 cites;
// each word and code is trimmed to what the source cited beside it holds.

/** The reason a row is left out of the import (docs/DOMAIN.md §3.13). */
export type LeftOutReason =
  | 'reward'
  | 'coin-deposit'
  | 'coin-withdrawal'
  | 'cash'
  | 'benefit'
  | 'within'
  | 'conversion'
  | 'cancelled'
  | 'unpaired'
  | 'unpaired-sale'
  | 'unreadable'
  | 'other';

/** What one readable row is: a leg of a trade to pair by refid, a receipt, or a reason to leave it out. */
export type RowKind = 'leg' | 'receipt' | LeftOutReason;

// "Legacy codes normalise as K1, K6 or K8 list them (XXBT and XBT to BTC, XETH to ETH, XXDG and XDG to
// DOGE, ZEUR to EUR, …), each cited beside its line."
const LEGACY = new Map<string, string>([
  ['XXBT', 'BTC'], // K8: XXBT to XBT, then XBT to BTC
  ['XBT', 'BTC'], // K8
  ['XETC', 'ETC'], // K8
  ['XETH', 'ETH'], // K8
  ['XLTC', 'LTC'], // K8
  ['XMLN', 'MLN'], // K8
  ['XREP', 'REP'], // K8
  // XXDG to XDG (K8), and XDG to DOGE: Kraken's "Bitcoin Currency Code: XBT vs BTC", updated 2026-11-02,
  // https://support.kraken.com/articles/360001206766-bitcoin-currency-code-xbt-vs-btc
  ['XXDG', 'DOGE'],
  ['XDG', 'DOGE'],
  ['XXLM', 'XLM'], // K8
  ['XXMR', 'XMR'], // K8
  ['XXRP', 'XRP'], // K8
  ['XZEC', 'ZEC'], // K8
  // K8: every Z-prefixed fiat code to its plain code.
  ...['ARS', 'AUD', 'CAD', 'CLP', 'COP', 'DKK', 'EUR', 'GBP', 'GEL', 'GHS', 'JPY', 'LKR', 'MXN', 'PLN', 'SEK']
    .concat(['UGX', 'USD', 'VND', 'XOF'])
    .map((code): [string, string] => [`Z${code}`, code]),
]);

// "Fiat is every code K8 lists as fiat (EUR, USD, GBP, CHF, CAD, JPY and AUD among them), after
// normalisation."
// K8: the plain codes of its Z-prefixed fiat codes, and each government currency (ISO 4217) of its
// QUOTE_ASSETS; the stablecoins and coins there (USDT, USDC, DAI, PYUSD, EURC, …) stay coins.
const FIAT = new Set<string>([
  ...[...LEGACY.entries()].filter(([from]) => from.startsWith('Z')).map(([, to]) => to),
  ...['AED', 'AUD', 'CAD', 'CHF', 'EUR', 'GBP', 'JPY', 'USD'], // K8: QUOTE_ASSETS
]);

/** Whether a normalised code is fiat. */
export function isFiat(code: string): boolean {
  return FIAT.has(code);
}

// K8: STAKED_SUFFIX, which its _normalise_asset strips from a code (.F, which K6 cites, is cut at the dot as
// any other dot suffix is).
const STAKED_SUFFIX = ['.CORE', '.HOLD', '.INK', '.M', '.P', '.S', '03.S', '04.S', '07.S', '14.S', '21.S', '28.S'];
// The shortest code before a staked suffix or a dot suffix, so the longest suffix it ends in goes.
const ASSET = new RegExp(
  `^([A-Z0-9]{1,16}?)(${STAKED_SUFFIX.map((suffix) => suffix.replace('.', '\\.')).join('|')}|\\.[A-Z0-9]{1,8})?$`,
  'u',
);

/**
 * A ledger asset code, normalised: "A code ending in one of K8's staked suffixes loses the longest one it ends
 * in, then any other dot suffix is cut at the dot, then the legacy map applies; every such code is a balance
 * within Kraken, whose rewards are named under the coin before the suffix." K8 strips .S from ETH2.S and maps
 * ETH2 to nothing (its _normalise_asset, kraken.py lines 699 to 709 as read on 2026-11-13), so ETH2.S is ETH2.
 * Null for a cell that is no code.
 */
export function readAsset(cell: string): { readonly code: string; readonly suffixed: boolean } | null {
  const match = ASSET.exec(cell);
  if (match?.[1] === undefined) return null;
  return { code: coinCode(match[1]), suffixed: match[2] !== undefined };
}

// Kraken's codes for a catalogue coin listed under another ticker (ADR-0052), only where CoinGecko's coin_id for
// that Kraken market is the catalogue's coin: its Kraken tickers read on 2026-11-30
// (https://api.coingecko.com/api/v3/exchanges/kraken/tickers?coin_ids=lighter,terra-luna,apenft,litentry) map
// LIGHTER/USD to lighter, LUNA/EUR and LUNA/USD to terra-luna, APENFT/EUR and APENFT/USD to apenft, and LIT/EUR and
// LIT/USD to litentry. Kraken's own LIT is that other coin, so it reads under the exchange's name and never as LIT.
// Trade Republic's symbols keep their codes. `held` says whether a plan that holds Kraken's code itself, one made
// before the map from the prototype import's tickers, still takes the coin under it, only as the coin the code names,
// or under the code in lower case: never for LIT, the list's Lighter.
const CATALOGUE_CODES = new Map<string, { readonly coin: string; readonly held: boolean }>([
  ['LIGHTER', { coin: 'LIT', held: true }],
  ['LUNA', { coin: 'LUNC', held: true }],
  ['APENFT', { coin: 'NFT', held: true }],
  ['LIT', { coin: 'Kraken LIT', held: false }],
]);

/**
 * Kraken's codes that a plan holding the code itself still takes Kraken's rows under, as another coin: the
 * catalogue review (tools/catalogue/propose.ts) sends a coin under one of these tickers to a person.
 */
export const KRAKEN_HELD_CODES: readonly string[] = [...CATALOGUE_CODES].flatMap(([code, listed]) =>
  listed.held ? [code] : [],
);

/**
 * The coin a normalised Kraken code names (ADR-0052): `coin` is the list's ticker, and `code` is Kraken's own code
 * where a plan that holds that code takes the coin under it. The movement's key keeps Kraken's code, so no stored id
 * changes.
 */
export function listedCoin(code: string): { readonly coin: string; readonly code?: string } {
  const listed = CATALOGUE_CODES.get(code);
  if (listed === undefined) return { coin: code };
  return listed.held ? { coin: listed.coin, code } : { coin: listed.coin };
}

/** A code without its suffix through the legacy map: XBT is BTC; any other code is itself. */
export const coinCode = (code: string) => LEGACY.get(code) ?? code;

// "Each type and subtype word comes from K1 or K6, cited beside it."
const TRADE_TYPES = new Set(['trade', 'spend', 'receive']); // K1, K6
const STAKING = 'staking'; // K1, K6
const EARN = 'earn'; // K1
const REWARD = 'reward'; // K1: a subtype of earn
const BONUS = 'invite bonus'; // K1
const TRANSFER = 'transfer'; // K1, K6
const DEPOSIT = 'deposit'; // K1, K6
const WITHDRAWAL = 'withdrawal'; // K1, K6
const KFEE = 'KFEE'; // K1: fee credits, shown as a deposit

/**
 * "The bonus rows K1 documents are receipts for a coin; staking, and earn with the reward subtype, are rewards;
 * other earn subtypes, transfer, suffixed and KFEE rows are within Kraken; a deposit or withdrawal is cash for
 * fiat and a coin deposit or withdrawal for a coin; every other type is other." A bonus in fiat is cash, since
 * an entry's coin is never a currency.
 */
export function rowKind(type: string, subtype: string, code: string, suffixed: boolean): RowKind {
  if (type === STAKING || (type === EARN && subtype === REWARD)) return 'reward';
  if (suffixed || code === KFEE) return 'within';
  if (TRADE_TYPES.has(type)) return 'leg';
  if (type === BONUS) return isFiat(code) ? 'cash' : 'receipt';
  if (type === EARN || type === TRANSFER) return 'within';
  if (type === DEPOSIT) return isFiat(code) ? 'cash' : 'coin-deposit';
  if (type === WITHDRAWAL) return isFiat(code) ? 'cash' : 'coin-withdrawal';
  return 'other';
}
