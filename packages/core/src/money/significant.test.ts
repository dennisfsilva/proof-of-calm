import { describe, expect, it } from 'vitest';
import * as barrel from '../index';
import * as decimals from './decimal';
import { decimal, type Money, type Percent, type Price, type Units } from './decimal';
import { fromFloat, fromFloatSignificant, percentOf, quotientSignificant, roundSignificant } from './significant';

const m = (value: string) => decimal<Money>(value);
const u = (value: string) => decimal<Units>(value);
const p = (value: string) => decimal<Price>(value);
const pct = (value: string) => decimal<Percent>(value);

// The barrel's value exports before the significant-figure helpers left decimal.ts (main at 5d2c2f4e):
// moving them changes where they live, never what the package exports. GeckoIdSchema joined them with the live
// prices' coin check (#627). The list is the floor of names the barrel must keep, not the whole barrel: a new
// export passes without editing it, and a listed name the barrel drops fails.
const BARREL_NAMES = [
  'ACTION_ERROR_CODES',
  'BACKUP_FORMAT',
  'BACKUP_SCHEMA_VERSION',
  'BACKUP_SNOOZE_DAYS',
  'BANNERS',
  'BackupFileSchema',
  'CHART_RANGES',
  'CURRENCIES',
  'CalendarDateSchema',
  'ChartRangeSchema',
  'CoinIdSchema',
  'CoinSchema',
  'ComputationModelSchema',
  'CountryCodeSchema',
  'CountryRulesSchema',
  'CurrencyCodeSchema',
  'DEFAULT_HOLDING_CONTEXT',
  'DEFAULT_PREFS',
  'ENTRY_ISSUE_CODES',
  'ENTRY_KINDS',
  'ENTRY_NOTE_MAX_LENGTH',
  'ENTRY_SCHEMA_VERSION',
  'EntityIdSchema',
  'EntryKindSchema',
  'EntrySchema',
  'EntrySourceSchema',
  'ExpectationsSchema',
  'GeckoIdSchema',
  'HoldingEffectSchema',
  'HoldingRuleOverrideSchema',
  'HoldingRuleSchema',
  'IMPORT_ESTIMATE_CHECKS',
  'IMPORT_MATCH_DAYS',
  'IMPORT_MAX_BYTES',
  'IMPORT_RECORDED_CHECKS',
  'IMPORT_REMEDY_MAX_MOVEMENTS',
  'IMPORT_TYPED_DAYS',
  'InstantSchema',
  'KRAKEN_HELD_CODES',
  'LEDGER_COLUMNS',
  'LOG_PAGE',
  'LOG_WINDOW',
  'LanguageTagSchema',
  'LotRuleSchema',
  'LotScopeSchema',
  'MAX_ENTRIES',
  'MAX_SLOTS',
  'MAX_UNIT_DECIMALS',
  'MINOR_UNITS',
  'MoneySchema',
  'MonthDaySchema',
  'MonthKeySchema',
  'NOTE_MAX_LENGTH',
  'PLAN_ISSUE_CODES',
  'PLAN_SCHEMA_VERSION',
  'POOLED_MATCH_DAYS',
  'PRICE_FIGURES',
  'PRICE_TTL',
  'PauseSchema',
  'PercentSchema',
  'PlanSchema',
  'PrefsSchema',
  'PriceHistoriesSchema',
  'PriceHistorySchema',
  'PriceSchema',
  'PriceSnapshotSchema',
  'RED_DAY',
  'REQUIRED_COLUMNS',
  'REVIEW_INTERVAL_MONTHS',
  'REVIEW_SNOOZE_DAYS',
  'RatioSchema',
  'ReferencesSchema',
  'SellChecksSchema',
  'SellWindowSchema',
  'SkipSchema',
  'SplitSchema',
  'TOMBSTONE_TTL_DAYS',
  'TR_COLUMNS',
  'TR_READ',
  'TemplateSchema',
  'TemplateSellWindowSchema',
  'TransactionKindSchema',
  'UNDER_REVIEW_MONTHS',
  'UNDO_WINDOW_MS',
  'UnitsSchema',
  'VENUE_MAX_LENGTH',
  'VenueSchema',
  'abs',
  'acknowledge',
  'acknowledgeRuleChange',
  'acknowledgementDue',
  'acknowledgementRecorded',
  'actionsNow',
  'addDays',
  'addMonthsClamped',
  'addMonthsToKey',
  'addYearsClamped',
  'applyExchangeImport',
  'applyImport',
  'areaPath',
  'assertNever',
  'backupNeeded',
  'bannerFor',
  'calendarDate',
  'canOneTap',
  'changeCountry',
  'changePayCurrency',
  'changedLog',
  'clampDay',
  'closeDated',
  'closeOn',
  'coinsWithEntries',
  'compare',
  'compareDates',
  'compareEntries',
  'compareInstants',
  'compareWrites',
  'csvRows',
  'cumulativeShares',
  'currencyMoved',
  'currencyQuestion',
  'cutUnits',
  'dateParts',
  'dateScale',
  'daysBetween',
  'daysInMonth',
  'decimal',
  'decimalPlaces',
  'defaultFee',
  'defaultTaxYear',
  'defined',
  'deleteEntries',
  'downsample',
  'drawdownNow',
  'drawdowns',
  'eligibility',
  'eligibleFrom',
  'eligibleUnits',
  'endBuying',
  'entryIssues',
  'entryRole',
  'epochDay',
  'err',
  'estimateLines',
  'exportBackup',
  'exportFileName',
  'extent',
  'feeShares',
  'feeUnmatched',
  'fillRow',
  'focusSlot',
  'followsTemplate',
  'fromEpochDay',
  'fromFloat',
  'fromFloatSignificant',
  'fxRatio',
  'heldLots',
  'heldOn',
  'heldUnits',
  'heldValueSeries',
  'holdingContext',
  'holdingStatus',
  'holdingsValue',
  'impliedPrice',
  'importId',
  'importPrototype',
  'importRemedies',
  'instantFromEpochMs',
  'invalidEntryIds',
  'isBlankRow',
  'isDecimalString',
  'isEstimate',
  'isLeapYear',
  'isNegative',
  'isOpen',
  'isPositive',
  'isRecord',
  'isValidCalendarDate',
  'isValidInstant',
  'isValidMonthKey',
  'isZero',
  'keepSources',
  'keepsPromise',
  'keptCurrencyQuestion',
  'lastVenue',
  'leadAction',
  'leftOutBefore',
  'linePath',
  'linearScale',
  'liveEntries',
  'logCsv',
  'loggedPrice',
  'lotEligibleFrom',
  'lots',
  'matchLots',
  'matchingOrder',
  'max',
  'maxDate',
  'mergeRows',
  'min',
  'minDate',
  'minorUnit',
  'minus',
  'monthKey',
  'monthStart',
  'moveShortfallOf',
  'moveShortfalls',
  'movesLeftShort',
  'negate',
  'nextBuyReminder',
  'nextReviewOn',
  'ok',
  'oneTapEntries',
  'overCap',
  'paddedAmountCell',
  'paddedDomain',
  'parseCalendarDate',
  'parseDecimal',
  'parseMonthKey',
  'pauseOn',
  'pausePlan',
  'percentOf',
  'percentage',
  'phase',
  'planCoin',
  'planExchangeImport',
  'planFromTemplate',
  'planIssues',
  'planTotals',
  'planV3',
  'plannedParts',
  'plus',
  'portfolio',
  'priceIn',
  'priceOf',
  'primaryAction',
  'product',
  'prototypePayCurrency',
  'purgeTombstones',
  'quotient',
  'quotientSignificant',
  'ratio',
  'readBackup',
  'readExchangeFile',
  'readKrakenLedger',
  'readTradeRepublic',
  'recogniseImport',
  'recordedAmounts',
  'redDay',
  'redDayEpisode',
  'redDays',
  'restoreEntries',
  'resumePlan',
  'reviewAsked',
  'reviewDue',
  'round',
  'roundSignificant',
  'roundedAmountCell',
  'rowEntries',
  'ruleChangeNotice',
  'ruleFor',
  'runningHeld',
  'runningMax',
  'saleWarning',
  'sameDayRank',
  'sameHoldingRule',
  'sameImport',
  'sameMove',
  'sameParts',
  'saveMove',
  'saveTransaction',
  'savedSource',
  'sellTranches',
  'sellableNow',
  'sha256Hex',
  'shortfallMeasure',
  'shownPlaces',
  'simulate',
  'skipMonth',
  'slotStatuses',
  'slots',
  'slotsAtDelete',
  'snapshotValue',
  'sourceShort',
  'splitLargestRemainder',
  'stampAfter',
  'stampOver',
  'startDateSensitivity',
  'startOfMonth',
  'startingRemedies',
  'storedOver',
  'strip',
  'suggestCountry',
  'sum',
  'supersedes',
  'taxYearCessions',
  'taxYearCessionsCsv',
  'taxYearEndingIn',
  'taxYearFileName',
  'taxYearLots',
  'taxYearLotsCsv',
  'taxYearPool',
  'taxYearPoolCsv',
  'taxYearSnapshot',
  'taxYearSnapshotCsv',
  'taxYearSpan',
  'taxYears',
  'templateDatesUsable',
  'textCell',
  'tickStep',
  'ticks',
  'todayChange',
  'tombstoneExpired',
  'transactionKey',
  'transactions',
  'uncoveredSale',
  'underHalf',
  'underReview',
  'underwaterPath',
  'underwaterSegments',
  'undoEndBuying',
  'unitsFor',
  'unitsIn',
  'unitsOut',
  'unskipMonth',
  'upgradePlan',
  'valueAt',
  'valueRange',
  'valueSeries',
  'venueGroup',
  'venueUnits',
  'venueUnitsAtMove',
  'weekday',
  'withBannerKey',
  'writtenBackup',
  'writtenEntryVersion',
  'writtenPlan',
  'writtenTotalCell',
];

describe('the significant-figure module', () => {
  it('holds the five helpers, which the barrel still exports and decimal.ts no longer does', () => {
    const helpers = ['fromFloat', 'fromFloatSignificant', 'percentOf', 'quotientSignificant', 'roundSignificant'];
    expect(helpers.filter((name) => name in decimals)).toEqual([]);
    expect(helpers.filter((name) => name in barrel)).toEqual(helpers);
    expect(Object.keys(barrel)).toEqual(expect.arrayContaining(BARREL_NAMES));
  });
});

describe('fromFloat', () => {
  it('takes a number as typed and rounds it half-even, exponents included', () => {
    expect(fromFloat(70, 2)).toBe('70');
    expect(fromFloat(0.1 + 0.2, 2)).toBe('0.3');
    expect(fromFloat(2.675, 2)).toBe('2.68');
    expect(fromFloat(2.665, 2)).toBe('2.66');
    expect(fromFloat(1e-7, 10)).toBe('0.0000001');
    expect(fromFloat(1.23456789012e-5, 10)).toBe('0.0000123457');
    expect(fromFloat(-0, 2)).toBe('0');
  });

  it('refuses numbers that are not finite', () => {
    expect(() => fromFloat(Number.NaN, 2)).toThrow('NaN is not a finite number');
    expect(() => fromFloat(Number.POSITIVE_INFINITY, 2)).toThrow('is not a finite number');
  });
});

describe('fromFloatSignificant', () => {
  it('keeps the significant figures of a number spelled with an exponent', () => {
    expect(fromFloatSignificant(3.123456789e-7, 10, 10)).toBe('0.0000003123456789');
    expect(fromFloatSignificant(4.2e-11, 10, 10)).toBe('0.000000000042');
    expect(fromFloatSignificant(1.23456789012345e-12, 10, 10)).toBe('0.00000000000123456789');
    expect(fromFloatSignificant(1.5e21, 10, 10)).toBe('1500000000000000000000');
  });

  it('rounds at ten places from 0.1 up, and keeps more places only below it', () => {
    expect(fromFloatSignificant(73_732.75, 10, 10)).toBe('73732.75');
    expect(fromFloatSignificant(123_456_789_012.34, 10, 10)).toBe('123456789012.34');
    expect(fromFloatSignificant(0.12345678904, 10, 10)).toBe('0.123456789');
    expect(fromFloatSignificant(0.1, 10, 10)).toBe('0.1');
    expect(fromFloatSignificant(0.09999999999, 10, 10)).toBe('0.09999999999');
    expect(fromFloat(0.09999999999, 10)).toBe('0.1');
  });

  it('rounds a tie at the last figure kept half-even, once', () => {
    expect(fromFloatSignificant(3.1234567885e-7, 10, 10)).toBe('0.0000003123456788');
    expect(fromFloatSignificant(3.1234567875e-7, 10, 10)).toBe('0.0000003123456788');
    expect(fromFloatSignificant(-2.5, 1, 0)).toBe('-2');
  });

  it('gives 0 for zero, either sign', () => {
    expect(fromFloatSignificant(0, 10, 10)).toBe('0');
    expect(fromFloatSignificant(-0, 10, 10)).toBe('0');
  });

  it('refuses numbers that are not finite', () => {
    expect(() => fromFloatSignificant(Number.NaN, 10, 10)).toThrow('NaN is not a finite number');
    expect(() => fromFloatSignificant(Number.NEGATIVE_INFINITY, 10, 10)).toThrow('is not a finite number');
  });
});

describe('roundSignificant', () => {
  // A price far below one minor unit keeps its own digits: rounding at the minor unit alone makes it 0.
  it.each([
    ['73732.759060663', '73732.76'],
    ['0.2734', '0.2734'],
    ['0.27346', '0.2735'],
    ['0.0000123', '0.0000123'],
    ['0.000012345', '0.00001234'],
    ['0.000099996', '0.0001'],
    ['1.5', '1.5'],
    ['0', '0'],
    ['-0.0000123456', '-0.00001235'],
  ] as const)('roundSignificant(%s, 4, 2) = %s', (value, expected) => {
    expect(roundSignificant(p(value), 4, 2, 'half-even')).toBe(expected);
  });

  it('never rounds at fewer places than it is given', () => {
    expect(roundSignificant(p('123456.789'), 2, 2, 'half-even')).toBe('123456.79');
    expect(roundSignificant(p('123456.785'), 4, 2, 'half-even')).toBe('123456.78');
    expect(roundSignificant(p('0.125'), 1, 0, 'half-even')).toBe('0.1');
  });
});

describe('quotientSignificant', () => {
  // An implied price far below one minor unit keeps its own digits, as roundSignificant does for a live one.
  it.each([
    ['100', '3', '33.33'],
    ['2', '3', '0.6667'],
    ['10', '813008', '0.0000123'],
    ['0.12345', '1', '0.1234'],
    ['0.12355', '1', '0.1236'],
    ['99999', '1', '99999'],
    ['0', '5', '0'],
  ] as const)('quotientSignificant(%s, %s, 4, 2) = %s', (a, b, expected) => {
    expect(quotientSignificant<Price>(m(a), u(b), 4, 2, 'half-even')).toBe(expected);
  });

  it('rounds the exact quotient once, so digits far past the places still break a tie', () => {
    const justOverHalf = m(`0.12345${'0'.repeat(60)}1`);
    expect(quotientSignificant<Price>(justOverHalf, u('1'), 4, 2, 'half-even')).toBe('0.1235');
    expect(quotientSignificant<Price>(m('-1'), u('3'), 2, 0, 'half-even')).toBe('-0.33');
  });
});

describe('percentOf', () => {
  it('takes a percentage of an amount exactly', () => {
    expect(percentOf(m('100'), pct('40'))).toBe('40');
    expect(percentOf(m('99.99'), pct('33.3333'))).toBe('33.32996667');
    expect(percentOf(m('250'), pct('0'))).toBe('0');
  });
});
