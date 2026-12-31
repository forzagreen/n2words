/**
 * Norwegian Bokmål (Norway) language converter
 *
 * CLDR: nb-NO | Norwegian Bokmål as used in Norway
 *
 * Key features:
 * - Tens+ones as one word: "tjueen" (21)
 * - Neuter "ett" before "hundre" and "tusen": "ett hundre", but "tjueen tusen"
 * - "og" conjunction after hundreds
 * - Comma separator after thousands before hundreds
 * - Long scale: million, milliard, billion (10^12), etc.
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { nb as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

const ONES = ['', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'åtte', 'ni']

const TEENS = ['ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten']
const TENS = ['', '', 'tjue', 'tretti', 'førti', 'femti', 'seksti', 'sytti', 'åtti', 'nitti']

const HUNDRED = 'hundre'
// "hundre" and "tusen" are neuter: "ett hundre", "ett tusen"
const ONE_NEUTER = 'ett'
const THOUSAND = 'tusen'

const ZERO = 'null'
const NEGATIVE = 'minus'
const DECIMAL_SEP = 'komma'

// Long scale as [singular, plural]: "en million", "to millioner"
const SCALES = [
  ['million', 'millioner'],
  ['milliard', 'milliarder'],
  ['billion', 'billioner'],
  ['billiard', 'billiarder'],
  ['trillion', 'trillioner'],
  ['trilliard', 'trilliarder'],
  ['kvadrillion', 'kvadrillioner'],
  ['kvadrilliard', 'kvadrilliarder'],
]

// Supported magnitude ceiling (checked at the public entry points). SCALES is
// indexed [scaleIndex - 2] (units and thousands separate), so segments are
// [units, thousands, then one per SCALES entry] -> ceiling 10^((SCALES.length +
// 2) * 3) = 10^30. Ordinal (cardinal + suffix) and currency build on the
// cardinal, and the decimal is spelled via integerToWords, so all share it.
export const cardinalMax = western(SCALES.length + 1)
export const ordinalMax = western(SCALES.length + 1)
export const currencyMax = western(SCALES.length + 1)

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Norwegian ordinals: 1st-12th special forms, then -ende/-de/-te on the last element
/** @type {Record<number, string>} */
const ORDINAL_SPECIAL = {
  1: 'første',
  2: 'andre',
  3: 'tredje',
  4: 'fjerde',
  5: 'femte',
  6: 'sjette',
  7: 'sjuende',
  8: 'åttende',
  9: 'niende',
  10: 'tiende',
  11: 'ellevte',
  12: 'tolvte',
}

// Ordinal tens (tjue -> tjuende, not tjueende)
const ORDINAL_TENS = ['', '', 'tjuende', 'trettiende', 'førtiende', 'femtiende', 'sekstiende', 'syttiende', 'åttiende', 'nittiende']

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds segment word for 0-999.
 * Returns object with word and hasHundred flag.
 * @param {number} n - Integer 0-999
 * @param {boolean} [neuter] - Whether the number counts a neuter noun ("tusen")
 * @returns {{word: string, hasHundred: boolean}} Segment word and hundred flag
 */
function buildSegment(n, neuter = false) {
  if (n === 0) return { word: '', hasHundred: false }

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  const parts = []
  let hasHundred = false

  // Hundreds: "ett hundre", "to hundre"
  if (hundreds > 0) {
    hasHundred = true
    parts.push((hundreds === 1 ? ONE_NEUTER : ONES[hundreds]) + ' ' + HUNDRED)
  }

  // Tens and ones
  const tensOnes = n % 100

  if (tensOnes === 0) {
    // Just hundreds
  }
  else if (tensOnes < 10) {
    // Single digit
    parts.push(neuter && ones === 1 ? ONE_NEUTER : ONES[ones])
  }
  else if (tensOnes < 20) {
    // Teens
    parts.push(TEENS[ones])
  }
  else if (ones === 0) {
    // Even tens
    parts.push(TENS[tens])
  }
  else {
    // One word: "tjueen", which has no neuter form
    parts.push(TENS[tens] + ONES[ones])
  }

  // Combine with " og " between hundreds and remainder
  if (parts.length === 2) {
    return { word: parts[0] + ' og ' + parts[1], hasHundred: true }
  }
  return { word: parts[0] || '', hasHundred }
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Norwegian Bokmål words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Norwegian words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000
  if (n < 1000n) {
    return buildSegment(Number(n)).word
  }

  // Fast path: numbers < 1,000,000 (thousands)
  if (n < 1_000_000n) {
    const thousands = Number(n / 1000n)
    const remainder = Number(n % 1000n)

    let result = buildSegment(thousands, true).word + ' ' + THOUSAND

    if (remainder > 0) {
      const remainderResult = buildSegment(remainder)
      // Comma before hundreds, " og " before small numbers
      if (remainderResult.hasHundred) {
        result += ', ' + remainderResult.word
      }
      else {
        result += ' og ' + remainderResult.word
      }
    }

    return result
  }

  // For numbers >= 1,000,000, use scale decomposition
  return buildLargeNumberWords(n)
}

/**
 * Builds words for numbers >= 1,000,000.
 * @param {bigint} n - Number >= 1,000,000
 * @returns {string} Norwegian words
 */
function buildLargeNumberWords(n) {
  const numStr = n.toString()
  const len = numStr.length

  // Build segments of 3 digits from right to left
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

  // Convert segments to words
  const parts = []
  let scaleIndex = segments.length - 1

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]

    if (segment !== 0) {
      const segmentResult = buildSegment(segment, scaleIndex === 1)

      if (scaleIndex === 0) {
        // Units segment
        parts.push({ word: segmentResult.word, hasHundred: segmentResult.hasHundred, type: 'units' })
      }
      else if (scaleIndex === 1) {
        // Thousands
        parts.push({ word: segmentResult.word + ' ' + THOUSAND, hasHundred: false, type: 'thousand' })
      }
      else {
        // Millions+: "en million" but "to millioner"
        const [singular, plural] = SCALES[scaleIndex - 2]
        const scaleWord = segment === 1 ? singular : plural
        parts.push({ word: segmentResult.word + ' ' + scaleWord, hasHundred: false, type: 'million' })
      }
    }

    scaleIndex--
  }

  // Join parts with Norwegian rules
  return joinNorwegianParts(parts)
}

/**
 * Joins parts with Norwegian spacing and comma rules.
 * @param {Array<{word: string, hasHundred: boolean, type: string}>} parts - Parts with type metadata
 * @returns {string} Joined string
 */
function joinNorwegianParts(parts) {
  if (parts.length === 0) return ZERO
  if (parts.length === 1) return parts[0].word

  const result = []

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    const nextPart = parts[i + 1]

    result.push(part.word)

    if (nextPart) {
      if (part.type === 'thousand') {
        // After thousands: comma if next has hundred, else " og "
        if (nextPart.hasHundred) {
          result.push(', ')
        }
        else {
          result.push(' og ')
        }
      }
      else if (part.type === 'million') {
        // After millions: " og " for units without hundred, space otherwise
        if (nextPart.type === 'units' && !nextPart.hasHundred) {
          result.push(' og ')
        }
        else {
          result.push(' ')
        }
      }
      else {
        result.push(' ')
      }
    }
  }

  return result.join('')
}

/**
 * Converts decimal digits to Norwegian words.
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Norwegian words for decimal part
 */
function decimalPartToWords(decimalPart) {
  let result = ''

  // Handle leading zeros
  let i = 0
  while (i < decimalPart.length && decimalPart[i] === '0') {
    if (result) result += ' '
    result += ZERO
    i++
  }

  // Convert remainder as a single number
  const remainder = decimalPart.slice(i)
  if (remainder) {
    if (result) result += ' '
    result += integerToWords(BigInt(remainder))
  }

  return result
}

/**
 * Converts a numeric value to Norwegian Bokmål words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Norwegian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(21)       // 'tjueen'
 * toCardinal(101)      // 'ett hundre og en'
 * toCardinal(1000000)  // 'en million'
 */
function toCardinal(value) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  // Both the integer part and the decimal's significant digits are spelled via
  // the scale builder, so both must clear the ceiling.
  checkMax(integerPart, cardinalMax, decimalPart)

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
 * Converts 1-99 to its Norwegian ordinal word.
 * @param {number} n - Integer in range 1-99
 * @returns {string} Norwegian ordinal word
 */
function sub100ToOrdinal(n) {
  if (n <= 12) return ORDINAL_SPECIAL[n]
  // tretten -> trettende, atten -> attende
  if (n < 20) return TEENS[n - 10].slice(0, -2) + 'ende'

  const ones = n % 10
  const tens = Math.trunc(n / 10)
  if (ones === 0) return ORDINAL_TENS[tens]
  return TENS[tens] + ORDINAL_SPECIAL[ones]
}

/**
 * Converts a positive integer to Norwegian Bokmål ordinal words.
 *
 * Only the last element of the number takes the ordinal form; everything
 * before it stays cardinal: "ett hundre og første", "to tusende".
 * - 1-99: the ordinal word (første, tjueførste, tjuende, nittiende)
 * - hundre, tusen: add -de
 * - million, milliard, ...: singular + -te, even after a multiplier ("to millionte")
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Norwegian ordinal words
 */
function integerToOrdinal(n) {
  const cardinal = integerToWords(n)

  // The cardinal ends with the words for its last two digits, so swap them.
  const lastTwo = Number(n % 100n)
  if (lastTwo !== 0) {
    return cardinal.slice(0, -buildSegment(lastTwo).word.length) + sub100ToOrdinal(lastTwo)
  }

  // Ends in hundre or tusen
  if (n % 1_000_000n !== 0n) return cardinal + 'de'

  // Ends in a scale noun: find the lowest nonzero group (index 0 = million).
  let rest = n / 1_000_000n
  let scaleIndex = 0
  while (rest % 1000n === 0n) {
    rest /= 1000n
    scaleIndex++
  }
  const [singular, plural] = SCALES[scaleIndex]
  const scaleWord = rest % 1000n === 1n ? singular : plural
  return cardinal.slice(0, -scaleWord.length) + singular + 'te'
}

/**
 * Converts a numeric value to Norwegian Bokmål ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'første'
 * toOrdinal(2)    // 'andre'
 * toOrdinal(21)   // 'tjueførste'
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
 * @property {import('./utils/currency-vocab.js').NbCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'NOK' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Norwegian currency words (Norwegian Krone).
 *
 * Uses krone/kroner and øre (100 øre = 1 krone).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Norwegian currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)      // 'en krone'
 * toCurrency(42)     // 'førtito kroner'
 * toCurrency(1.50)   // 'en krone og femti øre'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: kroner, cents: ore } = parseCurrencyValue(value)
  checkMax(kroner, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(ore, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Kroner part
  if (kroner > 0n || ore === 0n) {
    if (kroner === 1n) {
      result += 'en ' + major[0]
    }
    else {
      result += integerToWords(kroner) + ' ' + major[1]
    }
  }

  // Øre part
  if (ore > 0n) {
    if (kroner > 0n) {
      result += ' og '
    }
    result += integerToWords(ore) + ' ' + (/** @type {string[]} */ (minor))[0]
  }

  return result
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
