/**
 * Czech (Czechia) language converter
 *
 * CLDR: cs-CZ | Czech as used in Czechia
 *
 * Czech-specific rules:
 * - Three-form pluralization: 1 = singular, 2-4 = few, 5+ = many
 * - Irregular hundreds: sto, dvě stě, tři sta, čtyři sta, pět set...
 * - Gender: dva (masc) vs dvě (fem) for 2
 * - Omit "one" before scale words: "tisíc" not "jedna tisíc"
 * - Dynamic decimal separator: celá/celé/celých based on integer
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { cs as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

// Ones words (masculine form)
const ONES = ['', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět']

// Teens (10-19)
const TEENS = ['deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct']

// Tens (20-90)
const TENS = ['', '', 'dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát', 'devadesát']

// Irregular hundreds
const HUNDREDS = ['', 'sto', 'dvě stě', 'tři sta', 'čtyři sta', 'pět set', 'šest set', 'sedm set', 'osm set', 'devět set']

// Scale plural forms [singular, few (2-4), many (5+)]
/** @type {Record<number, string[]>} */
const PLURAL_FORMS = {
  1: ['tisíc', 'tisíce', 'tisíc'], // 10^3
  2: ['milion', 'miliony', 'milionů'], // 10^6
  3: ['miliarda', 'miliardy', 'miliard'], // 10^9
  4: ['bilion', 'biliony', 'bilionů'], // 10^12
  5: ['biliarda', 'biliardy', 'biliard'], // 10^15
  6: ['trilion', 'triliony', 'trilionů'], // 10^18
  7: ['triliarda', 'triliardy', 'triliard'], // 10^21
  8: ['kvadrilion', 'kvadriliony', 'kvadrilionů'], // 10^24
  9: ['kvadriliarda', 'kvadriliardy', 'kvadriliard'], // 10^27
}

// Scale words of feminine gender (miliarda, biliarda, triliarda, kvadriliarda),
// keyed like PLURAL_FORMS. A count ending in two takes "dvě" before them
// (dvě miliardy), as it does before a feminine currency noun; the others are
// masculine and take "dva" (dva miliony).
const FEMININE_SCALE_KEYS = new Set([3, 5, 7, 9])

// PLURAL_FORMS is keyed by 1000-power; past its largest key the builder drops the
// scale word (cardinal) or dereferences undefined (ordinal), so cap there.
const MAX_SCALE_KEY = Math.max(...Object.keys(PLURAL_FORMS).map(Number))
export const cardinalMax = western(MAX_SCALE_KEY)
export const ordinalMax = western(MAX_SCALE_KEY)
export const currencyMax = western(MAX_SCALE_KEY)

const ZERO = 'nula'
const NEGATIVE = 'mínus'

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Czech ordinals (masculine nominative singular)
const ORDINAL_ONES = ['', 'první', 'druhý', 'třetí', 'čtvrtý', 'pátý', 'šestý', 'sedmý', 'osmý', 'devátý']

// Ordinal teens
const ORDINAL_TEENS = ['desátý', 'jedenáctý', 'dvanáctý', 'třináctý', 'čtrnáctý', 'patnáctý', 'šestnáctý', 'sedmnáctý', 'osmnáctý', 'devatenáctý']

// Ordinal tens (for exact tens)
const ORDINAL_TENS = ['', '', 'dvacátý', 'třicátý', 'čtyřicátý', 'padesátý', 'šedesátý', 'sedmdesátý', 'osmdesátý', 'devadesátý']

// Ordinal hundreds (for exact hundreds)
// Single-digit multipliers have the same combining forms in dvoustý,
// dvoutisící and dvoumiliontý. See the Czech ordinal table in Slovenčina
// a čeština: https://is.muni.cz/el/1421/podzim2011/SKB503/um/SLOV-CES.pdf#page=117
const ORDINAL_PREFIXES = ['', '', 'dvou', 'tří', 'čtyř', 'pěti', 'šesti', 'sedmi', 'osmi', 'devíti']

// Scale ordinals
// Ordinals of the scale words, indexed by PLURAL_FORMS key minus one. The
// Internetová jazyková příručka gives tisící, miliontý, miliardtý and biliontý,
// and also triliontý and kvadriliontý (SSJČ entries under trilion and
// kvadrilion, like biliontý under bilion). Only biliardtý, triliardtý and
// kvadriliardtý are by analogy with miliardtý (the stem plus -tý, an -arda
// noun dropping its -a), so every PLURAL_FORMS key has one.
const ORDINAL_SCALES = [
  'tisící',
  'miliontý',
  'miliardtý',
  'biliontý',
  'biliardtý',
  'triliontý',
  'triliardtý',
  'kvadriliontý',
  'kvadriliardtý',
]

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds segment word for 0-999 (masculine, default form).
 * @param {number} n - Number 0-999
 * @returns {string} Czech words
 */
function buildSegment(n) {
  if (n === 0) return ''

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  const parts = []

  // Hundreds (irregular)
  if (hundreds > 0) {
    parts.push(HUNDREDS[hundreds])
  }

  // Tens and ones
  if (tens === 1) {
    // Teens
    parts.push(TEENS[ones])
  }
  else if (tens >= 2) {
    parts.push(TENS[tens])
    if (ones > 0) {
      parts.push(ONES[ones])
    }
  }
  else if (ones > 0) {
    parts.push(ONES[ones])
  }

  return parts.join(' ')
}

/**
 * Builds segment word for 0-999 with feminine hundreds.
 * Hundreds use irregular forms (dvě stě, tři sta) but ones remain masculine.
 * @param {number} n - Number 0-999
 * @returns {string} Czech words
 */
function buildSegmentWithHundreds(n) {
  if (n === 0) return ''

  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)

  const parts = []

  // Hundreds use the irregular HUNDREDS array (already has "dvě stě" etc.)
  if (hundreds > 0) {
    parts.push(HUNDREDS[hundreds])
  }

  // Tens and ones use masculine form
  if (tens === 1) {
    parts.push(TEENS[ones])
  }
  else if (tens >= 2) {
    parts.push(TENS[tens])
    if (ones > 0) {
      parts.push(ONES[ones]) // masculine
    }
  }
  else if (ones > 0) {
    parts.push(ONES[ones]) // masculine
  }

  return parts.join(' ')
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Czech pluralization: 1 = singular, 2-4 = few, else = many.
 * Teens (11-19) always use "many" form.
 * @param {bigint} n - The number
 * @param {string[]} forms - [singular, few, many]
 * @returns {string} The appropriate form
 */
function pluralize(n, forms) {
  if (n === 1n) return forms[0]

  const lastDigit = n % 10n
  const lastTwoDigits = n % 100n

  // 2-4, but not 12-14 (teens use "many")
  if (lastDigit >= 2n && lastDigit <= 4n && (lastTwoDigits < 10n || lastTwoDigits > 20n)) {
    return forms[1]
  }

  return forms[2]
}

/**
 * Makes a currency amount's final numeral agree with the noun's gender.
 * integerToWords spells 1 as feminine "jedna" and 2 as masculine "dva".
 * - feminine noun (koruna): a final 2 is "dvě" (dvě koruny, dvacet dvě
 *   koruny), except in 12
 * - masculine noun (haléř): exactly 1 is "jeden" (jeden haléř). A compound
 *   ending in one keeps "jedna" with the genitive plural (dvacet jedna
 *   haléřů), the more common of the two forms the Internetová jazyková
 *   příručka gives, and the one pluralize() picks the noun for.
 * @param {string} words - The amount spelled with the default forms (jedna, dva)
 * @param {bigint} n - The amount
 * @param {'masculine'|'feminine'} gender - Gender of the currency noun
 * @returns {string} The words with the final numeral in the right gender
 */
function agreeGender(words, n, gender) {
  if (gender === 'feminine' && n % 10n === 2n && n % 100n !== 12n && words.endsWith('dva')) {
    return words.slice(0, -3) + 'dvě'
  }
  if (gender === 'masculine' && n === 1n && words === 'jedna') {
    return 'jeden'
  }
  return words
}

/**
 * Spells the count in front of a scale word, in the scale word's gender.
 * @param {bigint} segment - The count, 2-999
 * @param {number} scaleKey - The scale word's PLURAL_FORMS key
 * @returns {string} Czech words for the count
 */
function buildScaleMultiplier(segment, scaleKey) {
  const words = buildSegment(Number(segment))
  return FEMININE_SCALE_KEYS.has(scaleKey) ? agreeGender(words, segment, 'feminine') : words
}

/**
 * Gets the decimal separator word based on integer part.
 * celá (0-1), celé (2-4), celých (5+)
 * @param {bigint} integerPart - The integer part of the value
 * @returns {string} The decimal separator word
 */
function getDecimalSeparator(integerPart) {
  if (integerPart === 0n || integerPart === 1n) {
    return 'celá'
  }
  else if (integerPart >= 2n && integerPart <= 4n) {
    return 'celé'
  }
  else {
    return 'celých'
  }
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Czech words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Czech words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000
  if (n < 1000n) {
    return buildSegment(Number(n))
  }

  // Fast path: numbers < 1,000,000 (thousands)
  if (n < 1_000_000n) {
    const thousands = n / 1000n
    const remainder = Number(n % 1000n)

    const scaleWord = pluralize(thousands, PLURAL_FORMS[1])

    let result
    if (thousands === 1n) {
      // Omit "one" before tisíc
      result = scaleWord
    }
    else {
      result = buildSegment(Number(thousands)) + ' ' + scaleWord
    }

    if (remainder > 0) {
      // Use form with irregular hundreds (for "dvě stě" etc.)
      result += ' ' + buildSegmentWithHundreds(remainder)
    }

    return result
  }

  // For numbers >= 1,000,000, use scale decomposition
  return buildLargeNumberWords(n)
}

/**
 * Builds words for numbers >= 1,000,000.
 * Uses BigInt division for faster segment extraction.
 * @param {bigint} n - Number >= 1,000,000
 * @returns {string} Czech words
 */
function buildLargeNumberWords(n) {
  // Extract segments using BigInt division (faster than string slicing)
  // Segments stored least-significant first (index 0 = ones, 1 = thousands, etc.)
  const segmentValues = []
  let temp = n
  while (temp > 0n) {
    segmentValues.push(temp % 1000n)
    temp = temp / 1000n
  }

  // Build result string directly
  let result = ''

  for (let i = segmentValues.length - 1; i >= 0; i--) {
    const segment = segmentValues[i]
    if (segment === 0n) continue

    if (result) result += ' '

    if (i === 0) {
      // Units segment (no scale word) - use form with irregular hundreds
      result += buildSegmentWithHundreds(Number(segment))
    }
    else {
      // Scale word needed
      const forms = PLURAL_FORMS[i]
      if (forms) {
        const scaleWord = pluralize(segment, forms)

        if (segment === 1n) {
          // Omit "one" before scale words
          result += scaleWord
        }
        else {
          result += buildScaleMultiplier(segment, i) + ' ' + scaleWord
        }
      }
      else {
        // Fallback for very large scales without defined forms
        result += buildSegment(Number(segment))
      }
    }
  }

  return result
}

/**
 * Converts decimal digits to Czech words.
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Czech words for decimal part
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
 * Converts a numeric value to Czech words.
 *
 * This is the main public API. It accepts any valid numeric input
 * (number, string, or bigint) and handles parsing internally.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Czech words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(21)           // 'dvacet jedna'
 * toCardinal(1000)         // 'tisíc'
 * toCardinal(2000)         // 'dva tisíce'
 * toCardinal(5000)         // 'pět tisíc'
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
    const separator = getDecimalSeparator(integerPart)
    result += ' ' + separator + ' ' + decimalPartToWords(decimalPart)
  }

  return result
}

// ============================================================================
// ORDINAL: toOrdinal(value)
// ============================================================================

/**
 * Builds a 0-99 ordinal with each component in the ordinal form.
 * Uses the spaced spelling in the Internetová jazyková příručka, Členění čísel:
 * https://prirucka.ujc.cas.cz/?id=791 (dvacátý pátý, stý padesátý).
 * @param {number} n - Number 0-99
 * @returns {string} Ordinal words
 */
function buildOrdinalTensOnes(n) {
  if (n === 0) return ''

  const onesDigit = n % 10
  const tensDigit = Math.trunc(n / 10)

  if (tensDigit === 0) {
    return ORDINAL_ONES[onesDigit]
  }

  if (tensDigit === 1) {
    return ORDINAL_TEENS[onesDigit]
  }

  if (onesDigit === 0) {
    return ORDINAL_TENS[tensDigit]
  }

  return ORDINAL_TENS[tensDigit] + ' ' + ORDINAL_ONES[onesDigit]
}

/**
 * Formats the final scale of an ordinal. Keep the existing spelling for
 * larger multipliers and scales beyond millions pending examples in #551.
 * @param {number} count - Non-zero segment
 * @param {number} scale - Index in ORDINAL_SCALES
 * @returns {string} Ordinal scale with its multiplier
 */
function ordinalScale(count, scale) {
  if (count === 1) return ORDINAL_SCALES[scale]
  if (count < 10 && scale <= 1) {
    return ORDINAL_PREFIXES[count] + ORDINAL_SCALES[scale]
  }
  return buildSegment(count) + ' ' + ORDINAL_SCALES[scale]
}

/**
 * Converts a positive integer to Czech ordinal words (masculine nominative).
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Ordinal Czech words
 */
function integerToOrdinal(n) {
  if (n < 100n) {
    return buildOrdinalTensOnes(Number(n))
  }

  if (n < 1000n) {
    const num = Number(n)
    const hundredsDigit = Math.trunc(num / 100)
    const remainder = num % 100

    if (remainder === 0) {
      return ORDINAL_PREFIXES[hundredsDigit] + 'stý'
    }

    return ORDINAL_PREFIXES[hundredsDigit] + 'stý ' + buildOrdinalTensOnes(remainder)
  }

  if (n < 1_000_000n) {
    const thousands = Number(n / 1000n)
    const remainder = Number(n % 1000n)

    if (remainder === 0) {
      return ordinalScale(thousands, 0)
    }

    const scaleWord = pluralize(BigInt(thousands), PLURAL_FORMS[1])
    const thousandsWord = thousands === 1 ? '' : buildSegment(thousands) + ' '
    // The guide explicitly gives tisící devítistý padesátý šestý (1956).
    // Multiplied scale words remain unchanged pending sources for #551.
    return (thousands === 1 ? ORDINAL_SCALES[0] : thousandsWord + scaleWord) + ' ' + integerToOrdinal(BigInt(remainder))
  }

  return buildLargeOrdinal(n)
}

/**
 * Builds ordinal words for numbers >= 1,000,000.
 * @param {bigint} n - Number >= 1,000,000
 * @returns {string} Ordinal Czech words
 */
function buildLargeOrdinal(n) {
  const segmentValues = []
  let temp = n
  while (temp > 0n) {
    segmentValues.push(temp % 1000n)
    temp = temp / 1000n
  }

  // The lowest non-zero segment takes the ordinal form; when it is the units
  // segment, every sub-thousand component is ordinal (stý dvacátý první).
  const lastNonZeroIdx = segmentValues.findIndex(segment => segment !== 0n)

  const parts = []

  for (let i = segmentValues.length - 1; i >= 0; i--) {
    const segment = segmentValues[i]
    if (segment === 0n) continue

    const isLastNonZero = (i === lastNonZeroIdx)

    if (i === 0) {
      // Lowest segment is always the last non-zero one
      parts.push(integerToOrdinal(segment))
    }
    else {
      if (isLastNonZero) {
        parts.push(ordinalScale(Number(segment), i - 1))
      }
      else {
        const forms = PLURAL_FORMS[i]
        if (forms) {
          const scaleWord = pluralize(segment, forms)
          if (segment === 1n) {
            parts.push(scaleWord)
          }
          else {
            parts.push(buildScaleMultiplier(segment, i) + ' ' + scaleWord)
          }
        }
      }
    }
  }

  return parts.join(' ')
}

/**
 * Converts a numeric value to Czech ordinal words (masculine nominative).
 * @param {number | string | bigint} value - The numeric value to convert (must be a positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'první'
 * toOrdinal(2)    // 'druhý'
 * toOrdinal(21)   // 'dvacátý první'
 * toOrdinal(100)  // 'stý'
 * toOrdinal(1000) // 'tisící'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  // Ordinals reuse the cardinal scale table, so they share its ceiling.
  checkMax(integerPart, ordinalMax)
  return integerToOrdinal(integerPart)
}

// ============================================================================
// CURRENCY: toCurrency(value)
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').CsCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'CZK' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Czech currency words (Koruna).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Czech currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42)     // 'čtyřicet dvě koruny'
 * toCurrency(1)      // 'jedna koruna'
 * toCurrency(1.50)   // 'jedna koruna padesát haléřů'
 * toCurrency(-5)     // 'mínus pět korun'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: koruny, cents: halere } = parseCurrencyValue(value)
  checkMax(koruny, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(halere, currency)
  const { major, minor, majorGender: majorGenderRaw, minorGender: minorGenderRaw } = CURRENCY_VOCAB[currency]
  // Every cs entry declares both genders (currency-vocab-contract.test.js)
  const majorGender = /** @type {'masculine' | 'feminine'} */ (majorGenderRaw)
  const minorGender = /** @type {'masculine' | 'feminine'} */ (minorGenderRaw)

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Koruna part
  if (koruny > 0n || halere === 0n) {
    result += agreeGender(integerToWords(koruny), koruny, majorGender)
    result += ' ' + pluralize(koruny, major)
  }

  // Haléř part
  if (halere > 0n) {
    if (koruny > 0n) {
      result += ' '
    }
    result += agreeGender(integerToWords(halere), halere, minorGender)
    result += ' ' + pluralize(halere, /** @type {string[]} */ (minor))
  }

  return result
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
