/**
 * Georgian (Georgia) language converter
 *
 * CLDR: ka-GE | Georgian as used in Georgia
 *
 * Georgian-specific rules:
 * - Vigesimal (base-20) system for 20-99
 * - 40 = ორმოცი (2×20), 60 = სამოცი (3×20), 80 = ოთხმოცი (4×20)
 * - 30/50/70/90 use "და" + "ათი": ოცდაათი (20+10), ორმოცდაათი (40+10)
 * - Compound numbers use "და" (da = "and") connector
 * - Hundreds: unit prefix + ას (ორასი = 200)
 * - The number before a scale word keeps its ending: ორი ათასი (2000)
 * - A hundred or scale word drops its final ი when more follows: ორი ათას ათი (2010)
 * - Short scale for large numbers (მილიონი, მილიარდი, ტრილიონი)
 * - An ordinal puts მე-…-ე on its last part only: ათას ორას ოცდამეხუთე (1225th)
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { ka as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

// Numbers 0-9 (primitives)
const ONES = ['ნული', 'ერთი', 'ორი', 'სამი', 'ოთხი', 'ხუთი', 'ექვსი', 'შვიდი', 'რვა', 'ცხრა']

// Numbers 10-19
const TEENS = ['ათი', 'თერთმეტი', 'თორმეტი', 'ცამეტი', 'თოთხმეტი', 'თხუთმეტი', 'თექვსმეტი', 'ჩვიდმეტი', 'თვრამეტი', 'ცხრამეტი']

// Vigesimal bases: 20, 40, 60, 80 (with და connector forms)
const VIGESIMAL = ['', 'ოცი', 'ორმოცი', 'სამოცი', 'ოთხმოცი']
const VIGESIMAL_DA = ['', 'ოცდა', 'ორმოცდა', 'სამოცდა', 'ოთხმოცდა']

// Prefixes for hundreds (unit forms without final vowel)
const HUNDRED_PREFIXES = ['', '', 'ორ', 'სამ', 'ოთხ', 'ხუთ', 'ექვს', 'შვიდ', 'რვა', 'ცხრა']

const HUNDRED = 'ასი'
const HUNDRED_STEM = 'ას' // Without final vowel
const THOUSAND = 'ათასი'
const THOUSAND_STEM = 'ათას' // Without final vowel

// Scale words (short scale) - indexed by segment position
const SCALES = ['', '', 'მილიონი', 'მილიარდი', 'ტრილიონი', 'კვადრილიონი', 'კვინტილიონი', 'სექსტილიონი']

// 3-digit grouping; the table tops out at sextillion. Past it the builder clamps
// to the last scale word (`SCALES[scaleIndex] || SCALES[SCALES.length - 1]`),
// silently collapsing the magnitude — so cap there.
export const cardinalMax = western(SCALES.length - 1)
export const ordinalMax = western(SCALES.length - 1)
export const currencyMax = western(SCALES.length - 1)

const ZERO = 'ნული'
const NEGATIVE = 'მინუს'
const DECIMAL_SEP = 'მთელი'

// Ordinals wrap a stem in მე-…-ე. Only 1 on its own has a word apart; inside a
// larger number it is regular: ოცდამეერთე (21st).
const ORDINAL_PREFIX = 'მე'
const ORDINAL_SUFFIX = 'ე'
const ORDINAL_FIRST = 'პირველი'

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds segment word for 0-99 using vigesimal system.
 * @param {number} n - Number 0-99
 * @returns {string} Georgian word
 */
function buildTens(n) {
  if (n < 10) return ONES[n]
  if (n < 20) return TEENS[n - 10]

  const vigesimalGroup = Math.trunc(n / 20)
  const remainder = n % 20

  if (remainder === 0) {
    return VIGESIMAL[vigesimalGroup]
  }

  // Use და connector: ოცდა + remainder
  const base = VIGESIMAL_DA[vigesimalGroup]
  if (remainder < 10) {
    return base + ONES[remainder]
  }
  return base + TEENS[remainder - 10]
}

/**
 * Builds segment word for 0-999.
 * @param {number} n - Number 0-999
 * @returns {string} Georgian words
 */
function buildSegment(n) {
  if (n === 0) return ''
  if (n < 100) return buildTens(n)

  const hundreds = Math.trunc(n / 100)
  const remainder = n % 100

  // Build hundreds: ასი (100), ორასი (200), etc.
  let hundredWord
  if (hundreds === 1) {
    hundredWord = remainder > 0 ? HUNDRED_STEM : HUNDRED
  }
  else {
    hundredWord = HUNDRED_PREFIXES[hundreds] + (remainder > 0 ? HUNDRED_STEM : HUNDRED)
  }

  return remainder > 0 ? hundredWord + ' ' + buildTens(remainder) : hundredWord
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Georgian words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Georgian words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000
  if (n < 1000n) {
    return buildSegment(Number(n))
  }

  // Fast path: numbers < 1,000,000 (thousands)
  if (n < 1_000_000n) {
    const thousands = Number(n / 1000n)
    const remainder = Number(n % 1000n)

    let result
    if (thousands === 1) {
      // "ათასი" not "ერთი ათასი"
      result = remainder > 0 ? THOUSAND_STEM : THOUSAND
    }
    else {
      result = buildSegment(thousands) + ' ' + (remainder > 0 ? THOUSAND_STEM : THOUSAND)
    }

    if (remainder > 0) {
      result += ' ' + buildSegment(remainder)
    }

    return result
  }

  // For numbers >= 1,000,000, use scale decomposition
  return buildLargeNumberWords(n)
}

/**
 * Builds words for numbers >= 1,000,000.
 * @param {bigint} n - Number >= 1,000,000
 * @returns {string} Georgian words
 */
function buildLargeNumberWords(n) {
  const numStr = n.toString()
  const len = numStr.length

  // Build segments of 3 digits from left to right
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
      // A scale word drops its final ი when more of the number follows
      const hasRemainder = segments.slice(i + 1).some(s => s !== 0)

      if (scaleIndex === 0) {
        // Units (no scale)
        parts.push(buildSegment(segment))
      }
      else if (scaleIndex === 1) {
        // Thousands
        const thousandWord = hasRemainder ? THOUSAND_STEM : THOUSAND

        if (segment === 1) {
          parts.push(thousandWord)
        }
        else {
          parts.push(buildSegment(segment) + ' ' + thousandWord)
        }
      }
      else {
        // Million and above
        const scaleWord = SCALES[scaleIndex] || SCALES[SCALES.length - 1]
        parts.push(buildSegment(segment) + ' ' + (hasRemainder ? scaleWord.slice(0, -1) : scaleWord))
      }
    }

    scaleIndex--
  }

  return parts.join(' ')
}

/**
 * Converts decimal digits to Georgian words.
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Georgian words for decimal part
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
 * Converts a numeric value to Georgian words.
 *
 * This is the main public API. It accepts any valid numeric input
 * (number, string, or bigint) and handles parsing internally.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Georgian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(21)           // 'ოცდაერთი'
 * toCardinal(100)          // 'ასი'
 * toCardinal(1000)         // 'ათასი'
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
// Ordinal Functions
// ============================================================================

/**
 * Wraps one number word in the ordinal affixes, dropping its final vowel.
 * @param {string} word - Cardinal word
 * @returns {string} Georgian ordinal word
 */
function wrapOrdinal(word) {
  return ORDINAL_PREFIX + word.slice(0, -1) + ORDINAL_SUFFIX
}

/**
 * Builds the ordinal for the units group, 1-999. The affixes go on the last
 * part, after any hundred and after და: ას ოცდამეხუთე (125th).
 * @param {number} n - Number 1-999
 * @returns {string} Georgian ordinal words
 */
function buildSegmentOrdinal(n) {
  const tens = n % 100
  if (tens === 0) return wrapOrdinal(buildSegment(n))

  const hundreds = n > 100 ? buildSegment(n - tens).slice(0, -1) + ' ' : ''
  const units = tens % 20

  if (tens < 20 || units === 0) return hundreds + wrapOrdinal(buildTens(tens))
  return hundreds + VIGESIMAL_DA[Math.trunc(tens / 20)] + wrapOrdinal(buildTens(units))
}

/**
 * Builds the ordinal for a round thousand, million and so on. The multiplier
 * and the scale word make one word, with the affixes around both. Before ათასი
 * the multiplier keeps its ending, მეორიათასე (2000th); before მილიონი and up
 * it is a bare stem, მეექვსმილიონე (6,000,000th).
 * @param {number} multiplier - Number 1-999
 * @param {number} scaleIndex - Index in SCALES, where 1 is thousand
 * @returns {string} Georgian ordinal word
 */
function buildScaleOrdinal(multiplier, scaleIndex) {
  const scaleWord = scaleIndex === 1 ? THOUSAND : SCALES[scaleIndex]
  if (multiplier === 1) return wrapOrdinal(scaleWord)

  let joined = buildSegment(multiplier).replaceAll(' ', '')
  if (scaleIndex > 1 && joined.endsWith('ი')) joined = joined.slice(0, -1)

  return wrapOrdinal(joined + scaleWord)
}

/**
 * Converts a non-negative integer to Georgian ordinal words.
 *
 * The lowest group of three digits that isn't zero takes the ordinal form, and
 * everything above it stays cardinal.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Georgian ordinal words
 */
function integerToOrdinal(n) {
  if (n === 0n) return ''
  if (n === 1n) return ORDINAL_FIRST

  let scaleIndex = 0
  let groups = n
  while (groups % 1000n === 0n) {
    groups /= 1000n
    scaleIndex++
  }

  const last = Number(groups % 1000n)
  const ordinal = scaleIndex === 0 ? buildSegmentOrdinal(last) : buildScaleOrdinal(last, scaleIndex)
  if (groups < 1000n) return ordinal

  // What comes before ends in a scale word, which drops its final ი here
  const before = (groups - BigInt(last)) * 1000n ** BigInt(scaleIndex)
  return integerToWords(before).slice(0, -1) + ' ' + ordinal
}

/**
 * Converts a numeric value to Georgian ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The ordinal in Georgian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a positive integer
 * @example
 * toOrdinal(1)   // 'პირველი'
 * toOrdinal(10)  // 'მეათე'
 * toOrdinal(21)  // 'ოცდამეერთე'
 */
function toOrdinal(value) {
  const n = parseOrdinalValue(value)
  // Ordinals build on the cardinal speller, so they share its ceiling.
  checkMax(n, ordinalMax)
  return integerToOrdinal(n)
}

// ============================================================================
// Currency Functions
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').KaCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'GEL' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Georgian Lari currency words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The currency in Georgian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)     // 'ერთი ლარი'
 * toCurrency(2.50)  // 'ორი ლარი და ორმოცდაათი თეთრი'
 */
function toCurrency(value, options) {
  const { isNegative, dollars, cents } = parseCurrencyValue(value)
  checkMax(dollars, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(cents, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  const parts = []

  if (isNegative) {
    parts.push(NEGATIVE)
  }

  // Lari
  if (dollars > 0n || cents === 0n) {
    const lariWord = integerToWords(dollars)
    parts.push(lariWord + ' ' + major[0])
  }

  // Tetri
  if (cents > 0n) {
    const tetriWord = integerToWords(cents)
    // "და" joins the tetri to the lari before them
    parts.push((dollars > 0n ? 'და ' : '') + tetriWord + ' ' + (/** @type {string[]} */ (minor))[0])
  }

  return parts.join(' ')
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
