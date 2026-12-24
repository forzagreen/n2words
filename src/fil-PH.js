/**
 * Filipino (Philippines) language converter
 *
 * CLDR: fil-PH | Filipino as used in the Philippines
 *
 * Key features:
 * - Linker "ng" after vowels: "dalawang daan" (200)
 * - Linker "na" after consonants, where daan becomes raan: "siyam na raan" (900)
 * - A final n takes "g", only when a word follows: "isang daan" (100), "isang daang piso"
 * - Tens join ones with 't (at): "dalawampu't isa" (21)
 * - Hundreds join the rest with "at": "isang daan at isa" (101)
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { fil as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ONES = ['', 'isa', 'dalawa', 'tatlo', 'apat', 'lima', 'anim', 'pito', 'walo', 'siyam']
const TEENS = ['sampu', 'labing-isa', 'labindalawa', 'labintatlo', 'labing-apat', 'labinlima', 'labing-anim', 'labimpito', 'labingwalo', 'labinsiyam']
const TENS = ['', '', 'dalawampu', 'tatlumpu', 'apatnapu', 'limampu', 'animnapu', 'pitumpu', 'walumpu', 'siyamnapu']

const HUNDRED = 'daan'
const HUNDRED_AFTER_NA = 'raan'
const THOUSAND = 'libo'
const AND = 'at'
const AND_SUFFIX = '\'t' // "at" contracted onto a tens word

const ZERO = 'zero'
const NEGATIVE = 'negatibo'
const DECIMAL_SEP = 'punto'

// Short scale
const SCALE_WORDS = ['', THOUSAND, 'milyon', 'bilyon', 'trilyon']

// Supported magnitude ceiling (checked at the public entry points), derived from the scale table.
export const cardinalMax = western(SCALE_WORDS.length - 1)
export const ordinalMax = western(SCALE_WORDS.length - 1)
export const currencyMax = western(SCALE_WORDS.length - 1)

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Filipino ordinals use "ika-" prefix: ika-isa (1st), ikalawa (2nd), etc.
// Special forms for 1st and 2nd
const ORDINAL_PREFIX = 'ika'
const ORDINAL_SPECIAL = {
  1: 'una', // first
  2: 'ikalawa', // second (contracted form)
}

// ============================================================================
// Helper Functions
// ============================================================================

const VOWELS = ['a', 'e', 'i', 'o', 'u']

/**
 * @param {string} word - Word to append a linker to
 * @returns {string} Word with "ng", "g" or " na" linker appended
 */
function addLinker(word) {
  const lastChar = word[word.length - 1]
  if (VOWELS.includes(lastChar)) {
    return word + 'ng'
  }
  if (lastChar === 'n') {
    return word + 'g'
  }
  return word + ' na'
}

// ============================================================================
// Segment Building
// ============================================================================

/**
 * @param {number} n - Value 0-999 to convert to words
 * @returns {string} Filipino words for the segment
 */
function buildSegment(n) {
  if (n === 0) return ''

  const ones = n % 10
  const tensDigit = Math.trunc(n / 10) % 10
  const hundredsDigit = Math.trunc(n / 100)

  const parts = []

  const tensOnes = n % 100

  // Hundreds: "isang daan", "dalawang daan", "siyam na raan"
  if (hundredsDigit > 0) {
    const hundredPrefix = addLinker(ONES[hundredsDigit])
    parts.push(hundredPrefix + ' ' + (hundredPrefix.endsWith(' na') ? HUNDRED_AFTER_NA : HUNDRED))
    if (tensOnes > 0) parts.push(AND)
  }

  // Tens and ones

  if (tensOnes === 0) {
    // Just hundreds
  }
  else if (tensOnes < 10) {
    // Single digit
    parts.push(ONES[ones])
  }
  else if (tensOnes < 20) {
    // Teens (10-19)
    parts.push(TEENS[ones])
  }
  else if (ones === 0) {
    // Even tens (20, 30, 40, etc.)
    parts.push(TENS[tensDigit])
  }
  else {
    // Tens + ones: "dalawampu't isa"
    parts.push(TENS[tensDigit] + AND_SUFFIX + ' ' + ONES[ones])
  }

  return parts.join(' ')
}

/**
 * Builds segment with linker added to last word (for use before scale words).
 * @param {number} n - Value 0-999 to convert to words
 * @returns {string} Filipino words with a trailing linker
 */
function buildSegmentWithLinker(n) {
  const segmentWord = buildSegment(n)
  if (!segmentWord) return ''

  // Find the last space to get the last word
  const lastSpaceIdx = segmentWord.lastIndexOf(' ')
  if (lastSpaceIdx === -1) {
    return addLinker(segmentWord)
  }

  // Multi-word: add linker to last word
  const prefix = segmentWord.slice(0, lastSpaceIdx + 1)
  const lastWord = segmentWord.slice(lastSpaceIdx + 1)

  return prefix + addLinker(lastWord)
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * @param {bigint} n - Non-negative integer to convert to words
 * @returns {string} Filipino words for the integer
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  if (n < 1000n) {
    return buildSegment(Number(n))
  }

  return buildLargeNumberWords(n)
}

/**
 * Builds words for large numbers using BigInt division.
 * @param {bigint} n - Number >= 1000
 * @returns {string} Filipino words
 */
function buildLargeNumberWords(n) {
  // Extract segments using BigInt division (faster than string slicing)
  const segmentValues = []
  let temp = n
  while (temp > 0n) {
    segmentValues.push(Number(temp % 1000n))
    temp = temp / 1000n
  }

  // Build result string directly
  let result = ''

  for (let i = segmentValues.length - 1; i >= 0; i--) {
    const segment = segmentValues[i]
    if (segment === 0) continue

    const scaleWord = SCALE_WORDS[i] || ''

    if (result) result += ' '

    if (i === 0) {
      // "isang libo at isa", but "isang libo dalawang daan at isa"
      if (segment < 100) result += AND + ' '
      result += buildSegment(segment)
    }
    else {
      // Add linker to segment before scale word
      const segmentWord = buildSegmentWithLinker(segment)
      result += segmentWord + ' ' + scaleWord
    }
  }

  return result
}

/**
 * @param {string} decimalPart - Digits after the decimal separator
 * @returns {string} Per-digit Filipino reading of the decimal part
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
 * Converts a numeric value to Filipino words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Filipino words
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
 * Converts a non-negative integer to Filipino ordinal words.
 *
 * Filipino ordinals: una (1st), ikalawa (2nd), then ika- + cardinal.
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Filipino ordinal words
 */
function integerToOrdinal(n) {
  // Special forms for 1st and 2nd
  if (n === 1n) return ORDINAL_SPECIAL[1]
  if (n === 2n) return ORDINAL_SPECIAL[2]

  // For 3+, use ika- prefix + cardinal
  return ORDINAL_PREFIX + '-' + integerToWords(n)
}

/**
 * Converts a numeric value to Filipino ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'una'
 * toOrdinal(2)    // 'ikalawa'
 * toOrdinal(3)    // 'ika-tatlo'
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
 * @property {import('./utils/currency-vocab.js').FilCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'PHP' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Filipino currency words (Philippine Peso).
 *
 * Uses piso (peso) and sentimo (centavo).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Filipino currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42)     // "apatnapu't dalawang piso"
 * toCurrency(1.50)   // 'isang piso at limampung sentimo'
 * toCurrency(-5)     // 'negatibo limang piso'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: pesos, cents: sentimos } = parseCurrencyValue(value)
  checkMax(pesos, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(sentimos, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]
  const PESO = major[0]

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Pesos part
  if (pesos > 0n || sentimos === 0n) {
    // Add linker before "piso"
    const pesoWords = integerToWords(pesos)
    if (pesos === 0n) {
      result += pesoWords + ' ' + PESO
    }
    else {
      // Need to add linker to the last word before "piso"
      const lastSpaceIdx = pesoWords.lastIndexOf(' ')
      if (lastSpaceIdx === -1) {
        // Single word
        result += addLinker(pesoWords) + ' ' + PESO
      }
      else {
        const prefix = pesoWords.slice(0, lastSpaceIdx + 1)
        const lastWord = pesoWords.slice(lastSpaceIdx + 1)
        result += prefix + addLinker(lastWord) + ' ' + PESO
      }
    }
  }

  // Sentimos part
  if (sentimos > 0n) {
    // assertCurrencyExponent already guaranteed sentimos is 0n whenever minor
    // is null, so reaching this branch implies a real array.
    const SENTIMO = (/** @type {string[]} */ (minor))[0]
    if (pesos > 0n) {
      result += ' at '
    }
    const sentimoWords = integerToWords(sentimos)
    // Add linker before "sentimo"
    const lastSpaceIdx = sentimoWords.lastIndexOf(' ')
    if (lastSpaceIdx === -1) {
      // Single word
      result += addLinker(sentimoWords) + ' ' + SENTIMO
    }
    else {
      const prefix = sentimoWords.slice(0, lastSpaceIdx + 1)
      const lastWord = sentimoWords.slice(lastSpaceIdx + 1)
      result += prefix + addLinker(lastWord) + ' ' + SENTIMO
    }
  }

  return result
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
