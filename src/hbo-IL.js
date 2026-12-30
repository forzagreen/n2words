/**
 * Biblical Hebrew (Israel) language converter
 *
 * CLDR: hbo-IL | Biblical/Ancient Hebrew
 *
 * Key features:
 * - Gender agreement (masculine default, feminine via option)
 * - Dual forms for 2, 200, 2000
 * - Special 1-9 thousands construct state
 * - "ו" (ve) before the last part: "מאה עשרים ושלשה", "מאה ועשרים"
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { hbo as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (arrays for indexed access - faster than object property lookup)
// ============================================================================

// Masculine forms (default in Biblical Hebrew) - index 0 unused
const ONES_MASC = ['', 'אחד', 'שניים', 'שלשה', 'ארבעה', 'חמשה', 'ששה', 'שבעה', 'שמונה', 'תשעה']
const TEENS_MASC = ['עשרה', 'אחד עשר', 'שנים עשר', 'שלשה עשר', 'ארבעה עשר', 'חמשה עשר', 'ששה עשר', 'שבעה עשר', 'שמונה עשר', 'תשעה עשר']
const THOUSANDS_MASC = ['', 'אלף', 'אלפיים', 'שלשה אלפים', 'ארבעה אלפים', 'חמשה אלפים', 'ששה אלפים', 'שבעה אלפים', 'שמונה אלפים', 'תשעה אלפים']

// Feminine forms - index 0 unused
const ONES_FEM = ['', 'אחת', 'שתים', 'שלש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע']
const TEENS_FEM = ['עשר', 'אחת עשרה', 'שתים עשרה', 'שלש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה']
const THOUSANDS_FEM = ['', 'אלף', 'אלפיים', 'שלשת אלפים', 'ארבעת אלפים', 'חמשת אלפים', 'ששת אלפים', 'שבעת אלפים', 'שמונת אלפים', 'תשעת אלפים']

// Shared vocabulary
const TENS = ['', '', 'עשרים', 'שלשים', 'ארבעים', 'חמישים', 'ששים', 'שבעים', 'שמונים', 'תשעים']
const HUNDREDS = ['', 'מאה', 'מאתיים', 'שלשה מאות', 'ארבעה מאות', 'חמשה מאות', 'ששה מאות', 'שבעה מאות', 'שמונה מאות', 'תשעה מאות']
const HUNDREDS_FEM = ['', 'מאה', 'מאתיים', 'שלש מאות', 'ארבע מאות', 'חמש מאות', 'שש מאות', 'שבע מאות', 'שמונה מאות', 'תשע מאות']

// Scale words (index 1 = thousands, 2 = millions, etc.)
const SCALE = ['', 'אלף', 'מיליון', 'מיליארד', 'טריליון', 'קוודרליון', 'קווינטיליון']
const SCALE_PLURAL = ['', 'אלפים', 'מיליונים', 'מיליארדים', 'טריליונים', 'קוודרליונים', 'קווינטיליונים']

// Supported magnitude ceilings (checked at the public entry points). Cardinal
// SCALE reaches index SCALE.length-1 (10^18), so cardinals/currency must stay
// below 10^(SCALE.length * 3) = 10^21, and so must ordinals, which past ten are
// cardinals. Decimals are read digit-by-digit (no ceiling).
export const cardinalMax = western(SCALE.length - 1)
export const ordinalMax = western(SCALE.length - 1)
export const currencyMax = western(SCALE.length - 1)

const ZERO = 'אפס'
const NEGATIVE = 'מינוס'
const DECIMAL_SEP = 'נקודה'

// Ordinals have a form of their own only up to ten (masculine)
const ORDINAL_ONES = ['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני', 'תשיעי', 'עשירי']

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds segment word for scale segments (thousands, millions, etc.).
 * "ו" is added before tens and ones when following hundreds.
 * @param {number} n - Segment value (0-999)
 * @param {string} andWord - Conjunction word
 * @param {string[]} ONES - Ones vocabulary
 * @param {string[]} TEENS - Teens vocabulary
 * @param {string[]} HUNDREDS_ARR - Hundreds vocabulary
 * @returns {string} Segment word
 */
function buildScaleSegment(n, andWord, ONES, TEENS, HUNDREDS_ARR) {
  if (n === 0) return ''

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  let result = ''

  // Hundreds
  if (hundreds > 0) {
    result = HUNDREDS_ARR[hundreds]
  }

  // Tens and ones
  if (tens === 1) {
    // Teens (10-19)
    const teenWord = TEENS[ones]
    if (result) {
      result += ' ' + andWord + teenWord
    }
    else {
      result = teenWord
    }
  }
  else {
    // Tens (20-90)
    if (tens >= 2) {
      if (result) {
        result += ' ' + andWord + TENS[tens]
      }
      else {
        result = TENS[tens]
      }
    }

    // Ones
    if (ones > 0) {
      if (result) {
        result += ' ' + andWord + ONES[ones]
      }
      else {
        result = ONES[ones]
      }
    }
  }

  return result
}

/**
 * Builds segment word for units segment (no scale word).
 * "ו" goes before the last part only: "מאה עשרים ושלשה", "מאה ועשרים".
 * @param {number} n - Segment value (0-999)
 * @param {string} andWord - Conjunction word
 * @param {string[]} ONES - Ones vocabulary
 * @param {string[]} TEENS - Teens vocabulary
 * @param {string[]} HUNDREDS_ARR - Hundreds vocabulary
 * @returns {string} Segment word
 */
function buildUnitsSegment(n, andWord, ONES, TEENS, HUNDREDS_ARR) {
  if (n === 0) return ''

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  let result = ''

  // Hundreds
  if (hundreds > 0) {
    result = HUNDREDS_ARR[hundreds]
  }

  // Tens and ones
  if (tens === 1) {
    // Teens (10-19)
    if (result) {
      result += ' ' + andWord + TEENS[ones]
    }
    else {
      result = TEENS[ones]
    }
  }
  else {
    if (tens >= 2) {
      if (result) {
        result += ' ' + (ones === 0 ? andWord : '') + TENS[tens]
      }
      else {
        result = TENS[tens]
      }
    }

    // Ones
    if (ones > 0) {
      if (result) {
        result += ' ' + andWord + ONES[ones]
      }
      else {
        result = ONES[ones]
      }
    }
  }

  return result
}

/**
 * Whether a segment is a single part, with no "ו" of its own: 5, 13, 30, 400.
 * @param {number} n - Segment value (1-999)
 * @returns {boolean} True for ones, teens, round tens and round hundreds
 */
function isSinglePart(n) {
  return n < 20 || n % 100 === 0 || (n < 100 && n % 10 === 0)
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Biblical Hebrew words.
 * @param {bigint} n - Non-negative integer to convert
 * @param {('masculine'|'feminine')} gender - Grammatical gender
 * @param {string} andWord - Conjunction word
 * @returns {string} Biblical Hebrew words
 */
function integerToWords(n, gender, andWord) {
  if (n === 0n) return ZERO

  const isFeminine = gender === 'feminine'

  // Select vocabulary based on gender
  const ONES = isFeminine ? ONES_FEM : ONES_MASC
  const TEENS = isFeminine ? TEENS_FEM : TEENS_MASC
  const THOUSANDS_SPECIAL = isFeminine ? THOUSANDS_FEM : THOUSANDS_MASC
  const HUNDREDS_ARR = isFeminine ? HUNDREDS_FEM : HUNDREDS

  // Fast path: numbers < 1000
  if (n < 1000n) {
    return buildUnitsSegment(Number(n), andWord, ONES, TEENS, HUNDREDS_ARR)
  }

  // Extract segments using BigInt modulo
  const segments = []
  let temp = n
  while (temp > 0n) {
    segments.push(Number(temp % 1000n))
    temp = temp / 1000n
  }

  const lastIndex = segments.findIndex(segment => segment !== 0)

  // Build result string directly
  let result = ''

  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i]
    if (segment === 0) continue

    if (result) {
      result += ' '
      // The last part takes "ו". A segment of several parts already has it inside.
      if (i === lastIndex && isSinglePart(segment)) result += andWord
    }

    if (i === 0) {
      // Units segment (no scale word)
      result += buildUnitsSegment(segment, andWord, ONES, TEENS, HUNDREDS_ARR)
    }
    else if (i === 1) {
      // Thousands - special handling for 1-9
      result += segment <= 9
        ? THOUSANDS_SPECIAL[segment]
        : buildScaleSegment(segment, andWord, ONES, TEENS, HUNDREDS_ARR) + ' ' + SCALE[1]
    }
    else if (segment === 1) {
      result += SCALE[i]
    }
    else {
      // Millions and above
      result += buildScaleSegment(segment, andWord, ONES, TEENS, HUNDREDS_ARR) + ' ' + SCALE_PLURAL[i]
    }
  }

  return result
}

/**
 * Converts decimal digits to Biblical Hebrew words (digit by digit).
 * @param {string} decimalPart - Decimal digits (without the point)
 * @param {('masculine'|'feminine')} gender - Grammatical gender
 * @returns {string} Biblical Hebrew words for decimal part
 */
function decimalPartToWords(decimalPart, gender) {
  const ONES = gender === 'feminine' ? ONES_FEM : ONES_MASC

  let result = ''
  for (let i = 0; i < decimalPart.length; i++) {
    const d = parseInt(decimalPart[i], 10)
    if (result) result += ' '
    result += d === 0 ? ZERO : ONES[d]
  }

  return result
}

/**
 * @typedef {object} CardinalOptions
 * @property {('masculine'|'feminine')} [gender] - Grammatical gender
 * @property {string} [andWord] - Custom conjunction word
 */

/** @type {Required<CardinalOptions>} */
export const cardinalDefaults = { gender: 'masculine', andWord: 'ו' }

/** @type {{ gender: ReadonlyArray<Required<CardinalOptions>['gender']> }} */
export const cardinalValues = { gender: ['masculine', 'feminine'] }

/**
 * Converts a numeric value to Biblical Hebrew words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CardinalOptions} [options] - Optional configuration
 * @returns {string} The number in Biblical Hebrew words
 */
function toCardinal(value, options) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  checkMax(integerPart, cardinalMax)
  const { gender, andWord } = resolveOptions(options, cardinalDefaults, cardinalValues)

  let result = ''

  if (isNegative) {
    result = NEGATIVE + ' '
  }

  result += integerToWords(integerPart, gender, andWord)

  if (decimalPart) {
    result += ' ' + DECIMAL_SEP + ' ' + decimalPartToWords(decimalPart, gender)
  }

  return result
}

// ============================================================================
// Ordinal Functions
// ============================================================================

/**
 * Converts a positive integer to Biblical Hebrew ordinal words.
 * Above ten, Hebrew uses the cardinal as the ordinal: "שבעה עשר" is both
 * seventeen and seventeenth (Genesis 7:11).
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Biblical Hebrew ordinal words
 */
function integerToOrdinal(n) {
  return n <= 10n ? ORDINAL_ONES[Number(n)] : integerToWords(n, 'masculine', 'ו')
}

/**
 * Converts a numeric value to Biblical Hebrew ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The ordinal in Biblical Hebrew words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a positive integer
 * @example
 * toOrdinal(1)   // 'ראשון'
 * toOrdinal(21)  // 'עשרים ואחד'
 */
function toOrdinal(value) {
  const n = parseOrdinalValue(value)
  checkMax(n, ordinalMax)
  return integerToOrdinal(n)
}

// ============================================================================
// Currency Functions
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').HboCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'ILS' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Biblical Hebrew Shekel currency words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The currency in Biblical Hebrew words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)     // 'שקל אחד'
 * toCurrency(2.50)  // 'שניים שקלים חמישים גרות'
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

  // Shekels (masculine)
  if (dollars > 0n || cents === 0n) {
    if (dollars === 1n) {
      parts.push(major[0] + ' ' + ONES_MASC[1])
    }
    else if (dollars === 2n) {
      parts.push(ONES_MASC[2] + ' ' + major[1])
    }
    else {
      const shekelWord = integerToWords(dollars, 'masculine', 'ו')
      parts.push(shekelWord + ' ' + major[1])
    }
  }

  // Gerah (feminine subunit)
  if (cents > 0n) {
    // assertCurrencyExponent already guaranteed cents is 0n whenever minor is
    // null, so reaching this branch implies a real array.
    const minorForms = /** @type {string[]} */ (minor)
    const centNum = Number(cents)
    if (centNum === 1) {
      parts.push(minorForms[0] + ' ' + ONES_FEM[1])
    }
    else {
      const gerahWord = integerToWords(cents, 'feminine', 'ו')
      parts.push(gerahWord + ' ' + minorForms[1])
    }
  }

  return parts.join(' ')
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
