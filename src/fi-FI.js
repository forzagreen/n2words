/**
 * Finnish (Finland) language converter
 *
 * CLDR: fi-FI | Finnish as used in Finland
 *
 * Key features:
 * - One word below a million: "kaksituhattakolmesataa" (2300)
 * - Teens with "-toista" suffix
 * - Omit "yksi" before sata/tuhat but keep before miljoona+
 * - Long scale: miljoona, miljardi, biljoona
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { fi as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

const ONES = ['', 'yksi', 'kaksi', 'kolme', 'neljä', 'viisi', 'kuusi', 'seitsemän', 'kahdeksan', 'yhdeksän']

const TEENS = ['kymmenen', 'yksitoista', 'kaksitoista', 'kolmetoista', 'neljätoista', 'viisitoista', 'kuusitoista', 'seitsemäntoista', 'kahdeksantoista', 'yhdeksäntoista']

// Tens use "kymmentä" suffix
const TENS = ['', '', 'kaksikymmentä', 'kolmekymmentä', 'neljäkymmentä', 'viisikymmentä', 'kuusikymmentä', 'seitsemänkymmentä', 'kahdeksankymmentä', 'yhdeksänkymmentä']

// [alone, counted]: a count above one takes the partitive, "kaksisataa"
const HUNDRED = ['sata', 'sataa']
const THOUSAND = ['tuhat', 'tuhatta']

const ZERO = 'nolla'
const NEGATIVE = 'miinus'
const DECIMAL_SEP = 'pilkku'

// Long scale: 10^15 has no word of its own, it is "tuhat biljoonaa"
const SCALES = [
  { value: 1_000_000_000_000n, words: ['biljoona', 'biljoonaa'], ordinal: 'biljoonas' },
  { value: 1_000_000_000n, words: ['miljardi', 'miljardia'], ordinal: 'miljardis' },
  { value: 1_000_000n, words: ['miljoona', 'miljoonaa'], ordinal: 'miljoonas' },
]

// Supported magnitude ceiling (checked at the public entry points). Up to 999,999
// biljoonaa, so 10^18: thousand plus one ceiling step per scale, and one more for
// the thousands of biljoona. Ordinals and currency share it. Decimals are read
// digit-by-digit (no ceiling).
export const cardinalMax = western(SCALES.length + 2)
export const ordinalMax = western(SCALES.length + 2)
export const currencyMax = western(SCALES.length + 2)

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Ordinal forms for basic numbers
const ORDINAL_ONES = ['', 'ensimmäinen', 'toinen', 'kolmas', 'neljäs', 'viides', 'kuudes', 'seitsemäs', 'kahdeksas', 'yhdeksäs']
const ORDINAL_TEENS = ['kymmenes', 'yhdestoista', 'kahdestoista', 'kolmastoista', 'neljästoista', 'viidestoista', 'kuudestoista', 'seitsemästoista', 'kahdeksastoista', 'yhdeksästoista']
const ORDINAL_TENS = ['', '', 'kahdeskymmenes', 'kolmaskymmenes', 'neljäskymmenes', 'viideskymmenes', 'kuudeskymmenes', 'seitsemäskymmenes', 'kahdeksaskymmenes', 'yhdeksäskymmenes']
const ORDINAL_HUNDRED = 'sadas'
const ORDINAL_THOUSAND = 'tuhannes'

// Before a power of ten, 2nd is "kahdes": "kahdessadas" (200th)
const ORDINAL_TWO_PREFIX = 'kahdes'

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds the word for 1-999. A number below a million is written as one word:
 * "kaksisataakolme".
 * @param {number} n - Integer 0-999 to convert
 * @returns {string} Finnish word for the segment, empty for zero
 */
function buildSegment(n) {
  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  let result = ''
  // Omit "yksi" before sata
  if (hundreds === 1) result = HUNDRED[0]
  else if (hundreds > 1) result = ONES[hundreds] + HUNDRED[1]

  return result + (tens === 1 ? TEENS[ones] : TENS[tens] + ONES[ones])
}

/**
 * Builds the word for 1-999,999: "kaksituhatta", "tuhatkaksisataa".
 * @param {number} n - Integer 1-999,999 to convert
 * @returns {string} Finnish word
 */
function buildUnderMillion(n) {
  const thousands = Math.trunc(n / 1000)

  let result = ''
  // Omit "yksi" before tuhat
  if (thousands === 1) result = THOUSAND[0]
  else if (thousands > 1) result = buildSegment(thousands) + THOUSAND[1]

  return result + buildSegment(n % 1000)
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Finnish words.
 * Miljoona and up are separate words: "kaksi miljoonaa kolmesataa".
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Finnish words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  const parts = []
  let rest = n
  for (const { value, words } of SCALES) {
    const count = Number(rest / value)
    rest = rest % value
    // Keep "yksi" before scale words
    if (count > 0) parts.push(buildUnderMillion(count) + ' ' + words[count === 1 ? 0 : 1])
  }
  if (rest > 0n) parts.push(buildUnderMillion(Number(rest)))

  return parts.join(' ')
}

/**
 * Converts decimal digits to Finnish words (per-digit).
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Finnish words for decimal part
 */
function decimalPartToWords(decimalPart) {
  const parts = []

  for (const digit of decimalPart) {
    const d = parseInt(digit, 10)
    if (d === 0) {
      parts.push(ZERO)
    }
    else {
      parts.push(ONES[d])
    }
  }

  return parts.join(' ')
}

/**
 * Converts a numeric value to Finnish words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Finnish words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(21)       // 'kaksikymmentäyksi'
 * toCardinal(1000)     // 'tuhat'
 * toCardinal('3.14')   // 'kolme pilkku yksi neljä'
 */
function toCardinal(value) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  checkMax(integerPart, cardinalMax)

  let result = ''

  if (isNegative) {
    result = NEGATIVE + ' '
  }

  result += integerToWords(integerPart)

  if (decimalPart) {
    result += ' ' + DECIMAL_SEP + ' ' + decimalPartToWords(decimalPart)
  }

  return result
}

// ============================================================================
// ORDINAL: toOrdinal(value)
// ============================================================================

/**
 * Builds the ordinal of 1-999. Every part is ordinal: "sadaskahdeskymmenesviides".
 * @param {number} n - Integer 0-999 to convert
 * @returns {string} Finnish ordinal word, empty for zero
 */
function buildOrdinalSegment(n) {
  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  let result = ''
  if (hundreds === 1) result = ORDINAL_HUNDRED
  else if (hundreds > 1) result = buildOrdinalCount(hundreds) + ORDINAL_HUNDRED

  return result + (tens === 1 ? ORDINAL_TEENS[ones] : ORDINAL_TENS[tens] + ORDINAL_ONES[ones])
}

/**
 * Builds the ordinal of 1-999,999.
 * @param {number} n - Integer 1-999,999 to convert
 * @returns {string} Finnish ordinal word
 */
function buildOrdinalUnderMillion(n) {
  const thousands = Math.trunc(n / 1000)

  let result = ''
  if (thousands === 1) result = ORDINAL_THOUSAND
  else if (thousands > 1) result = buildOrdinalCount(thousands) + ORDINAL_THOUSAND

  return result + buildOrdinalSegment(n % 1000)
}

/**
 * Builds the ordinal that counts a power of ten: "kahdes" in "kahdessadas".
 * @param {number} n - Integer 2-999,999 to convert
 * @returns {string} Finnish ordinal word
 */
function buildOrdinalCount(n) {
  return n === 2 ? ORDINAL_TWO_PREFIX : buildOrdinalUnderMillion(n)
}

/**
 * Converts a positive integer to Finnish ordinal words.
 *
 * Finnish ordinals: ensimmäinen (1st), toinen (2nd), kolmas (3rd), etc.
 * In a larger number every part is ordinal: "kahdestuhanneskolmas" (2003rd).
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Finnish ordinal words
 */
function integerToOrdinal(n) {
  const parts = []
  let rest = n
  for (const { value, ordinal } of SCALES) {
    const count = Number(rest / value)
    rest = rest % value
    if (count > 0) parts.push(count === 1 ? ordinal : buildOrdinalCount(count) + ' ' + ordinal)
  }
  if (rest > 0n) parts.push(buildOrdinalUnderMillion(Number(rest)))

  return parts.join(' ')
}

/**
 * Converts a numeric value to Finnish ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'ensimmäinen'
 * toOrdinal(2)    // 'toinen'
 * toOrdinal(3)    // 'kolmas'
 * toOrdinal(10)   // 'kymmenes'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  checkMax(integerPart, ordinalMax)
  return integerToOrdinal(integerPart)
}

// ============================================================================
// CURRENCY: toCurrency(value)
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').FiCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'EUR' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Finnish currency words (Euro).
 *
 * Euro uses sentti as subunit (100 senttiä = 1 euro).
 * Finnish has singular/plural: 1 euro vs 2 euroa, 1 sentti vs 2 senttiä.
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Finnish currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)      // 'yksi euro'
 * toCurrency(42)     // 'neljäkymmentäkaksi euroa'
 * toCurrency(1.50)   // 'yksi euro viisikymmentä senttiä'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: euros, cents } = parseCurrencyValue(value)
  checkMax(euros, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(cents, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Euro part - always show if non-zero, or if no cents
  if (euros > 0n || cents === 0n) {
    result += integerToWords(euros)
    result += ' ' + (euros === 1n ? major[0] : major[1])
  }

  // Cent part
  if (cents > 0n) {
    if (euros > 0n) {
      result += ' '
    }
    result += integerToWords(cents)
    result += ' ' + (cents === 1n ? (/** @type {string[]} */ (minor))[0] : (/** @type {string[]} */ (minor))[1])
  }

  return result
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
