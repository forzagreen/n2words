/**
 * Hungarian (Hungary) language converter
 *
 * CLDR: hu-HU | Hungarian as used in Hungary
 *
 * Key features:
 * - Agglutinative structure (no spaces between compound parts)
 * - Special handling for "egy" (one) omission
 * - Pre-composed twenties (huszonegy through huszonkilenc)
 * - "két" instead of "kettő" in compound forms
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { UNBOUNDED } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { hu as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// No fixed scale ceiling — the speller composes every magnitude.
export const cardinalMax = UNBOUNDED
export const ordinalMax = UNBOUNDED
export const currencyMax = UNBOUNDED

// ============================================================================
// Vocabulary
// ============================================================================

// Word map using BigInt keys for scale values
const WORDS = new Map([
  [1_000_000_000_000_000_000_000_000_000n, 'quadrilliárd'],
  [1_000_000_000_000_000_000_000_000n, 'quadrillió'],
  [1_000_000_000_000_000_000_000n, 'trilliárd'],
  [1_000_000_000_000_000_000n, 'trillió'],
  [1_000_000_000_000_000n, 'billiárd'],
  [1_000_000_000_000n, 'billió'],
  [1_000_000_000n, 'milliárd'],
  [1_000_000n, 'millió'],
  [1000n, 'ezer'],
  [100n, 'száz'],
  [90n, 'kilencven'],
  [80n, 'nyolcvan'],
  [70n, 'hetven'],
  [60n, 'hatvan'],
  [50n, 'ötven'],
  [40n, 'negyven'],
  [30n, 'harminc'],
  [29n, 'huszonkilenc'],
  [28n, 'huszonnyolc'],
  [27n, 'huszonhét'],
  [26n, 'huszonhat'],
  [25n, 'huszonöt'],
  [24n, 'huszonnégy'],
  [23n, 'huszonhárom'],
  [22n, 'huszonkettő'],
  [21n, 'huszonegy'],
  [20n, 'húsz'],
  [19n, 'tizenkilenc'],
  [18n, 'tizennyolc'],
  [17n, 'tizenhét'],
  [16n, 'tizenhat'],
  [15n, 'tizenöt'],
  [14n, 'tizennégy'],
  [13n, 'tizenhárom'],
  [12n, 'tizenkettő'],
  [11n, 'tizenegy'],
  [10n, 'tíz'],
  [9n, 'kilenc'],
  [8n, 'nyolc'],
  [7n, 'hét'],
  [6n, 'hat'],
  [5n, 'öt'],
  [4n, 'négy'],
  [3n, 'három'],
  [2n, 'kettő'],
  [1n, 'egy'],
  [0n, 'nulla'],
])

const ZERO = 'nulla'
const NEGATIVE = 'mínusz'
const DECIMAL_SEP = 'egész'

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Only the last element of a number is ordinal: "huszonkettő" → "huszonkettedik"
const ORDINALS = new Map([
  [1n, 'egyedik'],
  [2n, 'kettedik'],
  [3n, 'harmadik'],
  [4n, 'negyedik'],
  [5n, 'ötödik'],
  [6n, 'hatodik'],
  [7n, 'hetedik'],
  [8n, 'nyolcadik'],
  [9n, 'kilencedik'],
  [10n, 'tizedik'],
  [20n, 'huszadik'],
  [30n, 'harmincadik'],
  [40n, 'negyvenedik'],
  [50n, 'ötvenedik'],
  [60n, 'hatvanadik'],
  [70n, 'hetvenedik'],
  [80n, 'nyolcvanadik'],
  [90n, 'kilencvenedik'],
  [100n, 'századik'],
  [1000n, 'ezredik'],
  [1_000_000n, 'milliomodik'],
  [1_000_000_000n, 'milliárdodik'],
  [1_000_000_000_000n, 'billiomodik'],
  [1_000_000_000_000_000n, 'billiárdodik'],
  [1_000_000_000_000_000_000n, 'trilliomodik'],
  [1_000_000_000_000_000_000_000n, 'trilliárdodik'],
  [1_000_000_000_000_000_000_000_000n, 'quadrilliomodik'],
  [1_000_000_000_000_000_000_000_000_000n, 'quadrilliárdodik'],
])

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * @param {bigint} value The scale or vocabulary key to look up
 * @returns {string | undefined} The Hungarian word for the key, or undefined if absent
 */
function wordForScale(value) {
  return WORDS.get(value)
}

/**
 * @param {bigint} n The integer (under 100) to convert
 * @returns {string} The number in Hungarian words
 */
function tensToCardinal(n) {
  if (WORDS.has(n)) {
    return /** @type {string} */ (WORDS.get(n))
  }
  const tens = n / 10n
  const units = n % 10n
  return wordForScale(tens * 10n) + integerToWordsInner(units)
}

/**
 * Spells what follows a scale word. "két" is only for a count of exactly two
 * ("kétszáz", "kétezer"), so here two is "kettő": "százkettő", "ezerkettő".
 * @param {bigint} n The integer to convert
 * @returns {string} The number in Hungarian words, or an empty string for zero
 */
function lastGroupToWords(n) {
  return n === 0n ? '' : integerToWords(n)
}

/**
 * @param {bigint} n The integer (under 1000) to convert
 * @returns {string} The number in Hungarian words
 */
function hundredsToCardinal(n) {
  const hundreds = n / 100n
  let prefix = 'száz'
  if (hundreds !== 1n) {
    prefix = integerToWordsInner(hundreds, '') + prefix
  }
  const postfix = lastGroupToWords(n % 100n)
  return prefix + postfix
}

/**
 * @param {bigint} n The integer (under one million) to convert
 * @returns {string} The number in Hungarian words
 */
function thousandsToCardinal(n) {
  const thousands = n / 1000n
  let prefix = 'ezer'
  if (thousands !== 1n) {
    prefix = integerToWordsInner(thousands, '') + prefix
  }
  const postfix = lastGroupToWords(n % 1000n)
  const middle = (n <= 2000n || postfix === '') ? '' : '-'
  return prefix + middle + postfix
}

// Scale values for finding appropriate scale (avoids toString)
const SCALES = [
  1_000_000_000_000_000_000_000_000_000n,
  1_000_000_000_000_000_000_000_000n,
  1_000_000_000_000_000_000_000n,
  1_000_000_000_000_000_000n,
  1_000_000_000_000_000n,
  1_000_000_000_000n,
  1_000_000_000n,
  1_000_000n,
]

/**
 * @param {bigint} n The integer (one million or greater) to convert
 * @returns {string} The number in Hungarian words
 */
function bigNumberToCardinal(n) {
  // Find appropriate scale using BigInt comparison (avoids toString)
  let exp = 1_000_000n
  for (const scale of SCALES) {
    if (n >= scale) {
      exp = scale
      break
    }
  }

  const prefix = integerToWordsInner(n / exp, '')
  const rest = lastGroupToWords(n % exp)
  const postfix = (rest === '') ? '' : ('-' + rest)
  return prefix + wordForScale(exp) + postfix
}

/**
 * @param {bigint} n The integer to convert
 * @param {string} [zeroWord] The word to use for zero (empty string in compound contexts)
 * @returns {string} The number in Hungarian words
 */
function integerToWordsInner(n, zeroWord = ZERO) {
  // Normalize to BigInt for consistent comparisons
  if (typeof n !== 'bigint') n = BigInt(n)

  if (n === 0n) {
    return zeroWord
  }
  if (zeroWord === '' && n === 2n) {
    return 'két'
  }
  if (n < 30n) {
    return /** @type {string} */ (wordForScale(n))
  }
  if (n < 100n) {
    return tensToCardinal(n)
  }
  if (n < 1000n) {
    return hundredsToCardinal(n)
  }
  if (n < 1_000_000n) {
    return thousandsToCardinal(n)
  }
  return bigNumberToCardinal(n)
}

/**
 * @param {bigint} n The integer to convert
 * @returns {string} The number in Hungarian words
 */
function integerToWords(n) {
  return integerToWordsInner(n, ZERO)
}

/**
 * @param {string} decimalPart The decimal digits (after the separator) to convert
 * @returns {string} The decimal digits in Hungarian words
 */
function decimalPartToWords(decimalPart) {
  let result = ''
  let i = 0

  while (i < decimalPart.length && decimalPart[i] === '0') {
    if (result) result += ' '
    result += ZERO
    i++
  }

  const remainder = decimalPart.slice(i)
  if (remainder) {
    if (result) result += ' '
    result += integerToWords(BigInt(remainder))
  }

  return result
}

/**
 * Converts a numeric value to Hungarian words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Hungarian words
 */
function toCardinal(value) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)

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
 * Finds the value of the last element of a number: 2 in 22, 20 in 120, 1000 in 5000.
 * @param {bigint} n - Positive integer
 * @returns {bigint} A key of ORDINALS
 */
function lastElement(n) {
  if (n % 10n !== 0n) return n % 10n
  if (n % 100n !== 0n) return n % 100n

  for (const scale of SCALES) {
    if (n % scale === 0n) return scale
  }
  return n % 1000n === 0n ? 1000n : 100n
}

/**
 * Converts a positive integer to Hungarian ordinal words.
 *
 * első (1st) and második (2nd) are only used on their own; every other number
 * is its cardinal with the last element made ordinal.
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Hungarian ordinal words
 */
function integerToOrdinal(n) {
  if (n === 1n) return 'első'
  if (n === 2n) return 'második'

  const last = lastElement(n)
  const lastWord = /** @type {string} */ (WORDS.get(last))
  return integerToWords(n).slice(0, -lastWord.length) + ORDINALS.get(last)
}

/**
 * Converts a numeric value to Hungarian ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'első'
 * toOrdinal(2)    // 'második'
 * toOrdinal(21)   // 'huszonegyedik'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  return integerToOrdinal(integerPart)
}

// ============================================================================
// CURRENCY: toCurrency(value)
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').HuCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'HUF' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Hungarian currency words (Hungarian Forint).
 *
 * Uses forint (no plural form needed in Hungarian).
 * Fillér (1/100) is rarely used but included for completeness.
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Hungarian currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42)     // 'negyvenkettő forint'
 * toCurrency(1.50)   // 'egy forint ötven fillér'
 * toCurrency(-5)     // 'mínusz öt forint'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: forint, cents: filler } = parseCurrencyValue(value)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(filler, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Forint part
  if (forint > 0n || filler === 0n) {
    result += integerToWords(forint) + ' ' + major[0]
  }

  // Fillér part
  if (filler > 0n) {
    if (forint > 0n) {
      result += ' '
    }
    result += integerToWords(filler) + ' ' + (/** @type {string[]} */ (minor))[0]
  }

  return result
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
