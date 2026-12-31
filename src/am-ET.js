/**
 * Amharic (Ethiopia) language converter
 *
 * CLDR: am-ET | Amharic as used in Ethiopia (Ge'ez script)
 *
 * Key features:
 * - Ge'ez/Ethiopic script numerals
 * - Teens formed with "አስራ" prefix
 * - Keeps "one" before hundred: "አንድ መቶ" (100)
 * - Short scale naming
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { am as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ONES = ['', 'አንድ', 'ሁለት', 'ሶስት', 'አራት', 'አምስት', 'ስድስት', 'ሰባት', 'ስምንት', 'ዘጠኝ']
const TEENS = ['አስር', 'አስራ አንድ', 'አስራ ሁለት', 'አስራ ሶስት', 'አስራ አራት', 'አስራ አምስት', 'አስራ ስድስት', 'አስራ ሰባት', 'አስራ ስምንት', 'አስራ ዘጠኝ']
const TENS = ['', '', 'ሃያ', 'ሰላሳ', 'አርባ', 'ሃምሳ', 'ስልሳ', 'ሰባ', 'ሰማንያ', 'ዘጠና']

const HUNDRED = 'መቶ'
const THOUSAND = 'ሺ'

const ZERO = 'ዜሮ'
const NEGATIVE = 'አሉታዊ'
const DECIMAL_SEP = 'ነጥብ'

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Ordinal suffix
const ORDINAL_SUFFIX = 'ኛ'

// After the consonant of the words for 1 to 10, the suffix starts with a vowel
const ORDINAL_ONES = ['', 'አንደኛ', 'ሁለተኛ', 'ሶስተኛ', 'አራተኛ', 'አምስተኛ', 'ስድስተኛ', 'ሰባተኛ', 'ስምንተኛ', 'ዘጠነኛ']
const ORDINAL_TEN = 'አስረኛ'

// Short scale
const SCALE_WORDS = ['', THOUSAND, 'ሚሊዮን', 'ቢሊዮን']

// Supported magnitude ceiling (checked at the public entry points). SCALE_WORDS
// reaches index SCALE_WORDS.length-1 (ቢሊዮን, 10^9), so values must stay below
// 10^(SCALE_WORDS.length * 3) = 10^12. Ordinal and currency build on the
// cardinal, so they share it. Decimals are read digit-by-digit (no ceiling).
export const cardinalMax = western(SCALE_WORDS.length - 1)
export const ordinalMax = western(SCALE_WORDS.length - 1)
export const currencyMax = western(SCALE_WORDS.length - 1)

// ============================================================================
// Precomputed Lookup Table
// ============================================================================

/**
 * @param {number} n The three-digit segment value (0-999) to convert.
 * @returns {string} The segment in Amharic words.
 */
function buildSegment(n) {
  if (n === 0) return ''

  const ones = n % 10
  const tensDigit = Math.trunc(n / 10) % 10
  const hundredsDigit = Math.trunc(n / 100)

  const parts = []

  // Amharic keeps "one" before hundred: "አንድ መቶ" (100)
  if (hundredsDigit > 0) {
    parts.push(ONES[hundredsDigit] + ' ' + HUNDRED)
  }

  if (tensDigit === 1) {
    parts.push(TEENS[ones])
  }
  else {
    if (tensDigit > 1) {
      parts.push(TENS[tensDigit])
    }
    if (ones > 0) {
      parts.push(ONES[ones])
    }
  }

  return parts.join(' ')
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * @param {bigint} n The non-negative integer to convert.
 * @returns {string} The integer in Amharic words.
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  if (n < 1000n) {
    return buildSegment(Number(n))
  }

  return buildLargeNumberWords(n)
}

/**
 * @param {bigint} n The integer (>= 1000) to convert using scale words.
 * @returns {string} The integer in Amharic words.
 */
function buildLargeNumberWords(n) {
  const numStr = n.toString()
  const len = numStr.length

  const segments = []
  const segmentSize = 3

  const remainderLen = len % segmentSize
  let pos = 0
  if (remainderLen > 0) {
    segments.push(Number(numStr.slice(0, remainderLen)))
    pos = remainderLen
  }
  while (pos < len) {
    segments.push(Number(numStr.slice(pos, pos + segmentSize)))
    pos += segmentSize
  }

  const parts = []
  let scaleIndex = segments.length - 1

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]

    if (segment !== 0) {
      const scaleWord = SCALE_WORDS[scaleIndex] || ''

      if (scaleIndex === 0) {
        parts.push(buildSegment(segment))
      }
      else {
        parts.push(buildSegment(segment) + ' ' + scaleWord)
      }
    }

    scaleIndex--
  }

  return parts.join(' ')
}

/**
 * @param {string} decimalPart The digit string after the decimal point.
 * @returns {string} The decimal digits read individually in Amharic words.
 */
function decimalPartToWords(decimalPart) {
  // Per-digit decimal reading
  const digits = []
  for (const char of decimalPart) {
    const d = parseInt(char, 10)
    digits.push(d === 0 ? ZERO : ONES[d])
  }
  return digits.join(' ')
}

/**
 * Converts a numeric value to Amharic words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Amharic words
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
 * Converts a positive integer to Amharic ordinal words.
 *
 * In Amharic, ordinals are formed by adding the suffix -ኛ to the cardinal, or
 * -አኛ after a consonant: ሁለት becomes ሁለተኛ.
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Amharic ordinal words
 */
function integerToOrdinal(n) {
  const cardinal = integerToWords(n)

  // The cardinal ends with the word for its ones, or with ten
  const ones = Number(n % 10n)
  if (ones > 0) return cardinal.slice(0, -ONES[ones].length) + ORDINAL_ONES[ones]
  if (n % 100n === 10n) return cardinal.slice(0, -TEENS[0].length) + ORDINAL_TEN

  return cardinal + ORDINAL_SUFFIX
}

/**
 * Converts a numeric value to Amharic ordinal words.
 *
 * Amharic ordinals: add -ኛ suffix to cardinal, or -አኛ after a consonant.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'አንደኛ'
 * toOrdinal(2)    // 'ሁለተኛ'
 * toOrdinal(10)   // 'አስረኛ'
 * toOrdinal(100)  // 'አንድ መቶኛ'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  checkMax(integerPart, ordinalMax)
  return integerToOrdinal(integerPart)
}

// ============================================================================
// CURRENCY: toCurrency(value, options?)
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').AmCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'ETB' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Amharic currency words (Ethiopian Birr).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Amharic currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42.50)  // 'አርባ ሁለት ብር ከሃምሳ ሳንቲም'
 * toCurrency(1)      // 'አንድ ብር'
 * toCurrency(0.99)   // 'ዘጠና ዘጠኝ ሳንቲም'
 * toCurrency(0.01)   // 'አንድ ሳንቲም'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: birr, cents: santim } = parseCurrencyValue(value)
  checkMax(birr, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(santim, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  // Build result
  let result = ''
  if (isNegative) result = NEGATIVE + ' '

  // Birr part - show if non-zero, or if no santim
  if (birr > 0n || santim === 0n) {
    result += integerToWords(birr)
    result += ' ' + major[0]
  }

  // Santim part
  if (santim > 0n) {
    // "ከ" joins the santim to the birr before them, as a prefix
    if (birr > 0n) {
      result += ' ከ'
    }
    result += integerToWords(santim)
    result += ' ' + (/** @type {string[]} */ (minor))[0]
  }

  return result
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
