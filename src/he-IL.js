/**
 * Modern Hebrew (Israel) language converter
 *
 * CLDR: he-IL | Modern Hebrew as used in Israel
 *
 * Key features:
 * - Feminine grammatical forms (default in Modern Hebrew)
 * - Dual forms for 2, 200, 2000
 * - Special 1-10 thousands construct state
 * - Thousands, millions and above are masculine nouns, so their count is too
 * - "ו" (ve) before the last part of the number: "מאה ושלשים", "אלף וחמש מאות"
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { he as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (arrays for indexed access - faster than object property lookup)
// ============================================================================

// Feminine forms (default in Modern Hebrew) - index 0 unused
const ONES = ['', 'אחת', 'שתים', 'שלש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע']
const TEENS = ['עשר', 'אחת עשרה', 'שתים עשרה', 'שלש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה']
const TENS = ['', '', 'עשרים', 'שלשים', 'ארבעים', 'חמישים', 'ששים', 'שבעים', 'שמונים', 'תשעים']
const HUNDREDS = ['', 'מאה', 'מאתיים', 'שלש מאות', 'ארבע מאות', 'חמש מאות', 'שש מאות', 'שבע מאות', 'שמונה מאות', 'תשע מאות']

// Special forms for 1-10 thousand (index 0 unused)
const THOUSANDS_SPECIAL = ['', 'אלף', 'אלפיים', 'שלשת אלפים', 'ארבעת אלפים', 'חמשת אלפים', 'ששת אלפים', 'שבעת אלפים', 'שמונת אלפים', 'תשעת אלפים', 'עשרת אלפים']

// Scale words (index 1 = thousands, 2 = millions, etc.)
const SCALE = ['', 'אלף', 'מיליון', 'מיליארד', 'טריליון', 'קוודרליון', 'קווינטיליון']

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

// Masculine forms for currency, ordinals and the count of thousands and above
const ONES_MASC = ['', 'אחד', 'שניים', 'שלשה', 'ארבעה', 'חמשה', 'ששה', 'שבעה', 'שמונה', 'תשעה']

const TEENS_MASC = ['עשרה', 'אחד עשר', 'שנים עשר', 'שלשה עשר', 'ארבעה עשר', 'חמשה עשר', 'ששה עשר', 'שבעה עשר', 'שמונה עשר', 'תשעה עשר']

// Two on its own shortens before the noun it counts: "שני מיליון", "שתי אגורות"
const TWO_MASC_BEFORE_NOUN = 'שני'
const TWO_FEM_BEFORE_NOUN = 'שתי'

// Ordinals have a form of their own only up to ten (masculine)
const ORDINAL_ONES = ['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני', 'תשיעי', 'עשירי']

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds segment word for scale segments (thousands, millions, etc.), in the
 * masculine to agree with the scale word.
 * "ו" is added before tens and ones when following hundreds.
 * @param {number} n - Segment value (0-999)
 * @param {string} andWord - Conjunction word
 * @returns {string} Hebrew words for the segment
 */
function buildScaleSegment(n, andWord) {
  if (n === 0) return ''

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  let result = ''

  // Hundreds
  if (hundreds > 0) {
    result = HUNDREDS[hundreds]
  }

  // Tens and ones
  if (tens === 1) {
    // Teens (10-19)
    const teenWord = TEENS_MASC[ones]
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
        result += ' ' + andWord + ONES_MASC[ones]
      }
      else {
        result = ONES_MASC[ones]
      }
    }
  }

  return result
}

/**
 * Builds segment word for units segment (no scale word).
 * "ו" is only added before the last part: "מאה ושלשים", "מאה שלשים ואחת".
 * @param {number} n - Segment value (0-999)
 * @param {string} andWord - Conjunction word
 * @param {boolean} masculine - Use masculine forms
 * @returns {string} Hebrew words for the segment
 */
function buildUnitsSegment(n, andWord, masculine) {
  if (n === 0) return ''

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  const onesWords = masculine ? ONES_MASC : ONES
  const teens = masculine ? TEENS_MASC : TEENS

  let result = ''

  // Hundreds
  if (hundreds > 0) {
    result = HUNDREDS[hundreds]
  }

  // Tens and ones
  if (tens === 1) {
    // Teens (10-19)
    if (result) {
      result += ' ' + andWord + teens[ones]
    }
    else {
      result = teens[ones]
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
        result += ' ' + andWord + onesWords[ones]
      }
      else {
        result = onesWords[ones]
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
 * Converts a non-negative integer to Hebrew words.
 * @param {bigint} n - Non-negative integer to convert
 * @param {string} andWord - Conjunction word
 * @param {boolean} [masculine] - Use masculine forms for the last group
 * @returns {string} Hebrew words
 */
function integerToWords(n, andWord, masculine = false) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000
  if (n < 1000n) {
    return buildUnitsSegment(Number(n), andWord, masculine)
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
      result += buildUnitsSegment(segment, andWord, masculine)
    }
    else if (i === 1) {
      // Thousands - special handling for 1-10
      result += segment <= 10
        ? THOUSANDS_SPECIAL[segment]
        : buildScaleSegment(segment, andWord) + ' ' + SCALE[1]
    }
    else if (segment === 1) {
      result += SCALE[i]
    }
    else {
      // Millions and above: the scale word stays singular after a number
      const segmentWord = segment === 2 ? TWO_MASC_BEFORE_NOUN : buildScaleSegment(segment, andWord)
      result += segmentWord + ' ' + SCALE[i]
    }
  }

  return result
}

/**
 * Converts decimal digits to Hebrew words (digit by digit).
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Hebrew words for decimal part
 */
function decimalPartToWords(decimalPart) {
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
 * @property {string} [andWord] - Custom conjunction word
 */

/** @type {Required<CardinalOptions>} */
export const cardinalDefaults = { andWord: 'ו' }

/**
 * Converts a numeric value to Modern Hebrew words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CardinalOptions} [options] - Optional configuration
 * @returns {string} The number in Modern Hebrew words
 */
function toCardinal(value, options) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  checkMax(integerPart, cardinalMax)

  // Apply option defaults
  const { andWord } = resolveOptions(options, cardinalDefaults)

  let result = ''

  if (isNegative) {
    result = NEGATIVE + ' '
  }

  result += integerToWords(integerPart, andWord)

  if (decimalPart) {
    result += ' ' + DECIMAL_SEP + ' ' + decimalPartToWords(decimalPart)
  }

  return result
}

// ============================================================================
// Ordinal Functions
// ============================================================================

/**
 * Converts a positive integer to Hebrew ordinal words.
 * Above ten, Hebrew uses the cardinal as the ordinal: "עשרים ואחד" is both
 * twenty-one and twenty-first.
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Hebrew ordinal words
 */
function integerToOrdinal(n) {
  return n <= 10n ? ORDINAL_ONES[Number(n)] : integerToWords(n, 'ו', true)
}

/**
 * Converts a numeric value to Hebrew ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The ordinal in Hebrew words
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
 * @property {import('./utils/currency-vocab.js').HeCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'ILS' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Hebrew New Israeli Shekel currency words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The currency in Hebrew words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)     // 'שקל אחד'
 * toCurrency(2.50)  // 'שני שקלים וחמישים אגורות'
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
      parts.push(TWO_MASC_BEFORE_NOUN + ' ' + major[1])
    }
    else {
      const shekelWord = integerToWords(dollars, 'ו', true)
      parts.push(shekelWord + ' ' + major[1])
    }
  }

  // Agorot (feminine)
  if (cents > 0n) {
    // assertCurrencyExponent already guaranteed cents is 0n whenever minor is
    // null, so reaching this branch implies a real array.
    const minorForms = /** @type {string[]} */ (minor)
    const centNum = Number(cents)
    // "ו" joins the agorot to the shekels before them
    const andWord = dollars > 0n ? 'ו' : ''
    if (centNum === 1) {
      parts.push(andWord + minorForms[0] + ' ' + ONES[1])
    }
    else if (centNum === 2) {
      parts.push(andWord + TWO_FEM_BEFORE_NOUN + ' ' + minorForms[1])
    }
    else {
      const centWord = integerToWords(cents, 'ו')
      parts.push(andWord + centWord + ' ' + minorForms[1])
    }
  }

  return parts.join(' ')
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
