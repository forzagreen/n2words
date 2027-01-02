/**
 * Uzbek (Uzbekistan) language converter
 *
 * CLDR: uz-UZ | Uzbek as used in Uzbekistan (Latin script)
 *
 * Key features:
 * - Keeps 'bir' (one) before every scale word: 100 is 'bir yuz', 1000 is 'bir ming'
 * - Ordinal suffix on the last word only: -nchi after a vowel, -inchi after a consonant
 * - Decimals are read as fractions: 3.025 is "three whole, from a thousand twenty-five"
 * - Nouns stay singular after a number, so currency names have one form
 * - oʻ is written with U+02BB, the character CLDR uses for Uzbek
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { uz as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ONES = ['', 'bir', 'ikki', 'uch', 'toʻrt', 'besh', 'olti', 'yetti', 'sakkiz', 'toʻqqiz']
const TENS = ['', 'oʻn', 'yigirma', 'oʻttiz', 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', 'toʻqson']

const HUNDRED = 'yuz'

const ZERO = 'nol'
const NEGATIVE = 'minus'
const WHOLE = 'butun'

// Short scale, except that 10^9 is milliard
const SCALE_WORDS = ['', 'ming', 'million', 'milliard', 'trillion', 'kvadrillion', 'kvintillion']

// Supported magnitude ceiling (checked at the public entry points): 10^21, one
// past the last SCALE_WORDS entry. Ordinals and currency use the same builder.
export const cardinalMax = western(SCALE_WORDS.length - 1)
export const ordinalMax = western(SCALE_WORDS.length - 1)
export const currencyMax = western(SCALE_WORDS.length - 1)

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Builds the Uzbek words for a 3-digit segment (0-999).
 * @param {number} n - The segment value
 * @returns {string[]} The words, empty for 0
 */
function buildSegment(n) {
  const hundreds = Math.trunc(n / 100)
  const tens = Math.trunc(n / 10) % 10
  const ones = n % 10

  const words = []
  if (hundreds > 0) words.push(ONES[hundreds], HUNDRED)
  if (tens > 0) words.push(TENS[tens])
  if (ones > 0) words.push(ONES[ones])
  return words
}

/**
 * Converts a non-negative integer to Uzbek words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Uzbek words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  /** @type {string[]} */
  const words = []
  for (let scale = SCALE_WORDS.length - 1; scale >= 0; scale--) {
    const segment = Number(n / 1000n ** BigInt(scale) % 1000n)
    if (segment === 0) continue
    words.push(...buildSegment(segment))
    if (scale > 0) words.push(SCALE_WORDS[scale])
  }
  return words.join(' ')
}

/**
 * Converts the digits after the decimal point to Uzbek words: the denominator
 * in the ablative case, then the numerator (25 -> 'yuzdan yigirma besh').
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Uzbek words for the decimal part
 */
function decimalPartToWords(decimalPart) {
  const scale = Math.trunc(decimalPart.length / 3)
  const denominator = [['', TENS[1], HUNDRED][decimalPart.length % 3], SCALE_WORDS[scale]].filter(Boolean).join(' ')
  return denominator + 'dan ' + integerToWords(BigInt(decimalPart))
}

/**
 * Converts a numeric value to Uzbek words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Uzbek words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is not a valid number, or is too large or has too many decimals to name
 * @example
 * toCardinal(21)     // 'yigirma bir'
 * toCardinal(1000)   // 'bir ming'
 * toCardinal(3.025)  // 'uch butun mingdan yigirma besh'
 */
function toCardinal(value) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  // The denominator is spelled too and is always larger than the numerator, so
  // it is what has to clear the ceiling.
  checkMax(integerPart, cardinalMax, decimalPart && '1' + '0'.repeat(decimalPart.length))

  let result = isNegative ? NEGATIVE + ' ' : ''
  result += integerToWords(integerPart)
  if (decimalPart) result += ' ' + WHOLE + ' ' + decimalPartToWords(decimalPart)
  return result
}

/**
 * Converts a numeric value to Uzbek ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)   // 'birinchi'
 * toOrdinal(20)  // 'yigirmanchi'
 * toOrdinal(42)  // 'qirq ikkinchi'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  checkMax(integerPart, ordinalMax)

  const words = integerToWords(integerPart)
  return words + (/[ai]$/.test(words) ? 'nchi' : 'inchi')
}

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').UzCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'UZS' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Uzbek currency words (Uzbekistani sum).
 *
 * Uses soʻm and tiyin (100 tiyin = 1 soʻm).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Uzbek currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42)    // 'qirq ikki soʻm'
 * toCurrency(1.50)  // 'bir soʻm ellik tiyin'
 * toCurrency(-5)    // 'minus besh soʻm'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: som, cents: tiyin } = parseCurrencyValue(value)
  checkMax(som, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(tiyin, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  const parts = []
  if (som > 0n || tiyin === 0n) parts.push(integerToWords(som), major[0])
  if (tiyin > 0n) parts.push(integerToWords(tiyin), (/** @type {string[]} */ (minor))[0])
  return (isNegative ? NEGATIVE + ' ' : '') + parts.join(' ')
}

export { toCardinal, toOrdinal, toCurrency }
