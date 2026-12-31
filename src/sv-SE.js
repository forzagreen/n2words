/**
 * Swedish (Sweden) language converter
 *
 * CLDR: sv-SE | Swedish as used in Sweden
 *
 * Key features:
 * - Numbers below a million as one word, without "och" (tvåhundratrettiofem)
 * - Omit "ett" before hundra and tusen
 * - Use "en" (not "ett") before million+ scales
 * - Long scale naming with -ard forms
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { sv as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

const ONES = ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio']

const TEENS = ['tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton']
const TENS = ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio']

const HUNDRED = 'hundra'

const ZERO = 'noll'
const NEGATIVE = 'minus'
const DECIMAL_SEP = 'komma'

// Scale words (long scale with -ard forms)
const SCALES = ['tusen', 'miljon', 'miljard', 'biljon', 'biljard', 'triljon', 'triljard', 'kvadriljon']

// Plural of each scale word: "en miljon", "två miljoner" ("tusen" does not change)
const SCALES_PLURAL = ['tusen', 'miljoner', 'miljarder', 'biljoner', 'biljarder', 'triljoner', 'triljarder', 'kvadriljoner']

// Supported magnitude ceiling (checked at the public entry points). SCALES is
// indexed [scaleIndex - 1] from 'tusen' (10^3), so segments are [units, then
// one per SCALES entry] -> ceiling 10^((SCALES.length + 1) * 3) = 10^27.
// Ordinal (cardinal + suffix) and currency build on the cardinal, and the
// decimal is spelled via integerToWords, so all share it.
export const cardinalMax = western(SCALES.length)
export const ordinalMax = western(SCALES.length)
export const currencyMax = western(SCALES.length)

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// The ordinals 1-12 have their own forms. A longer number ends in one of
// them when its last digit is not zero ("tjugoförsta"); the other endings
// (-de, -nde, -te) are added in integerToOrdinal.
/** @type {Record<number, string>} */
const ORDINAL_ONES = {
  1: 'första',
  2: 'andra',
  3: 'tredje',
  4: 'fjärde',
  5: 'femte',
  6: 'sjätte',
  7: 'sjunde',
  8: 'åttonde',
  9: 'nionde',
  10: 'tionde',
  11: 'elfte',
  12: 'tolfte',
}

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds the word for 0-999, written as one word ("tvåhundratrettiofem").
 * @param {number} n - Integer in range 0-999
 * @returns {string} Swedish word, empty for 0
 */
function buildSegment(n) {
  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  let word = ''

  // Omit "ett" before hundra
  if (hundreds > 0) {
    word = (hundreds > 1 ? ONES[hundreds] : '') + HUNDRED
  }

  if (tens === 1) {
    return word + TEENS[ones]
  }

  return word + TENS[tens] + ONES[ones]
}

/**
 * Builds the word for 0-999,999, written as one word
 * ("tvåtusenfemhundratrettiofem").
 * @param {number} n - Integer in range 0-999,999
 * @returns {string} Swedish word, empty for 0
 */
function buildBelowMillion(n) {
  const thousands = Math.trunc(n / 1000)
  const rest = buildSegment(n % 1000)

  if (thousands === 0) return rest

  // Omit "ett" before tusen
  if (thousands === 1) return SCALES[0] + rest

  // "ett" loses a t before "tusen", as in "ettusen": "tjugoettusen"
  const count = buildSegment(thousands)
  return (count.endsWith('tt') ? count.slice(0, -1) : count) + SCALES[0] + rest
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Swedish words.
 * @param {bigint} n - Non-negative integer to convert
 * @param {boolean} [plural] - Use the plural of a scale word after a count above one. Pass false for an ordinal: the scale word that ends the number then keeps the singular stem
 * @returns {string} Swedish words
 */
function integerToWords(n, plural = true) {
  if (n === 0n) return ZERO

  if (n < 1_000_000n) {
    return buildBelowMillion(Number(n))
  }

  // For numbers >= 1,000,000, use scale decomposition
  return buildLargeNumberWords(n, plural)
}

/**
 * Builds words for numbers >= 1,000,000. "Miljon" and above are nouns, so they
 * stay separate words; what follows them is written as one word.
 * @param {bigint} n - Number >= 1,000,000
 * @param {boolean} plural - Use the plural of a scale word after a count above one. Pass false for an ordinal: the scale word that ends the number then keeps the singular stem
 * @returns {string} Swedish words
 */
function buildLargeNumberWords(n, plural) {
  const belowMillion = Number(n % 1_000_000n)
  const parts = belowMillion > 0 ? [buildBelowMillion(belowMillion)] : []

  // Millions and up, three digits at a time from the right
  let rest = n / 1_000_000n
  for (let scaleIndex = 1; rest > 0n; scaleIndex++) {
    const segment = Number(rest % 1000n)
    rest /= 1000n

    if (segment === 0) continue

    // An ordinal keeps the singular stem only when the scale word ends the
    // number ("två miljonte"); before more words it is still a cardinal count
    // ("två miljoner femhundratusende").
    const isLastWord = parts.length === 0
    const scaleWord = segment > 1 && (plural || !isLastWord) ? SCALES_PLURAL[scaleIndex] : SCALES[scaleIndex]

    // Use "en" before million+, also in a longer count that ends in one
    // ("tjugoen miljoner")
    let count = buildSegment(segment)
    if (segment % 10 === 1 && segment % 100 !== 11) {
      count = count.slice(0, -ONES[1].length) + 'en'
    }

    parts.unshift(count + ' ' + scaleWord)
  }

  return parts.join(' ')
}

/**
 * Converts decimal digits to Swedish words.
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Swedish words for decimal part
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
 * Converts a numeric value to Swedish words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Swedish words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(42)       // 'fyrtiotvå'
 * toCardinal(101)      // 'hundraett'
 * toCardinal(1000000)  // 'en miljon'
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
 * Converts a non-negative integer to Swedish ordinal words.
 *
 * Only the last element takes the ordinal form: 1-12 and compound ones use
 * their own form ("tjugoförsta"), teens and exact tens end in -de/-nde
 * ("trettonde", "tjugonde"), hundreds and thousands add -de ("hundrade",
 * "tusende"), and scale words end in -te ("en miljonte").
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Swedish ordinal words
 */
function integerToOrdinal(n) {
  // Special forms for 1-12
  if (n >= 1n && n <= 12n) {
    return ORDINAL_ONES[Number(n)]
  }

  // The suffix goes on the singular stem ("två miljonte"), so the last scale
  // word stays singular.
  const cardinal = integerToWords(n, false)
  const lastTwo = Number(n % 100n)
  const ones = lastTwo % 10

  if (lastTwo >= 13 && lastTwo <= 19) {
    return cardinal + 'de'
  }

  if (lastTwo >= 20) {
    if (ones === 0) {
      return cardinal + 'nde'
    }
    // Compound numbers end in the ordinal of their last digit ("tjugoförsta").
    return cardinal.slice(0, -ONES[ones].length) + ORDINAL_ONES[ones]
  }

  if (lastTwo > 0) {
    const tail = lastTwo < 10 ? ONES[lastTwo] : TEENS[lastTwo - 10]
    return cardinal.slice(0, -tail.length) + ORDINAL_ONES[lastTwo]
  }

  // Exact hundreds and thousands end in -de ("tvåhundrade", "tusende").
  if (n % 1_000_000n !== 0n) {
    return cardinal + 'de'
  }

  // Millions and above end in -te ("en miljardte").
  return cardinal + 'te'
}

/**
 * Converts a numeric value to Swedish ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'första'
 * toOrdinal(2)    // 'andra'
 * toOrdinal(21)   // 'tjugoförsta'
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
 * @property {import('./utils/currency-vocab.js').SvCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'SEK' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Swedish currency words (Swedish Krona).
 *
 * Uses krona/kronor and öre (100 öre = 1 krona).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Swedish currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)      // 'en krona'
 * toCurrency(42)     // 'fyrtiotvå kronor'
 * toCurrency(1.50)   // 'en krona och femtio öre'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: kronor, cents: ore } = parseCurrencyValue(value)
  checkMax(kronor, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(ore, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Kronor part
  if (kronor > 0n || ore === 0n) {
    // Use "en" for 1 krona (not "ett")
    if (kronor === 1n) {
      result += 'en ' + major[0]
    }
    else {
      result += integerToWords(kronor) + ' ' + major[1]
    }
  }

  // Öre part
  if (ore > 0n) {
    if (kronor > 0n) {
      result += ' och '
    }
    result += integerToWords(ore) + ' ' + (/** @type {string[]} */ (minor))[0]
  }

  return result
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
