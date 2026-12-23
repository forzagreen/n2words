/**
 * Ukrainian (Ukraine) language converter
 *
 * CLDR: uk-UA | Ukrainian as used in Ukraine
 *
 * Key features:
 * - Three-form pluralization (one/few/many)
 * - Gender: thousands are feminine, millions+ are masculine
 * - Irregular hundreds
 * - Long scale naming
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { uk as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ONES_MASC = ['', 'один', 'два', 'три', 'чотири', 'п\'ять', 'шість', 'сім', 'вісім', 'дев\'ять']
const ONES_FEM = ['', 'одна', 'дві', 'три', 'чотири', 'п\'ять', 'шість', 'сім', 'вісім', 'дев\'ять']

const TEENS = ['десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять', 'п\'ятнадцять', 'шістнадцять', 'сімнадцять', 'вісімнадцять', 'дев\'ятнадцять']
const TENS = ['', '', 'двадцять', 'тридцять', 'сорок', 'п\'ятдесят', 'шістдесят', 'сімдесят', 'вісімдесят', 'дев\'яносто']

// Irregular hundreds
const HUNDREDS = ['', 'сто', 'двісті', 'триста', 'чотириста', 'п\'ятсот', 'шістсот', 'сімсот', 'вісімсот', 'дев\'ятсот']

const ZERO = 'нуль'
const NEGATIVE = 'мінус'
const DECIMAL_SEP = 'кома'

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Ukrainian ordinals (masculine nominative singular)
const ORDINAL_ONES = ['', 'перший', 'другий', 'третій', 'четвертий', 'п\'ятий', 'шостий', 'сьомий', 'восьмий', 'дев\'ятий']

// Teens ordinals
const ORDINAL_TEENS = ['десятий', 'одинадцятий', 'дванадцятий', 'тринадцятий', 'чотирнадцятий', 'п\'ятнадцятий', 'шістнадцятий', 'сімнадцятий', 'вісімнадцятий', 'дев\'ятнадцятий']

// Tens ordinals (for exact tens)
const ORDINAL_TENS = ['', '', 'двадцятий', 'тридцятий', 'сороковий', 'п\'ятдесятий', 'шістдесятий', 'сімдесятий', 'вісімдесятий', 'дев\'яностий']

// Hundreds ordinals (for exact hundreds)
const ORDINAL_HUNDREDS = ['', 'сотий', 'двохсотий', 'трьохсотий', 'чотирьохсотий', 'п\'ятисотий', 'шестисотий', 'семисотий', 'восьмисотий', 'дев\'ятисотий']

// Scale ordinals
const ORDINAL_SCALES = ['тисячний', 'мільйонний', 'мільярдний', 'трильйонний']

// The count of an ordinal scale word is joined to it: "двохтисячний", "двадцятиоднотисячний" (Правопис 2019, § 38)
const PREFIX_ONES = ['', 'одно', 'двох', 'трьох', 'чотирьох', 'п\'яти', 'шести', 'семи', 'восьми', 'дев\'яти']
const PREFIX_TEENS = ['десяти', 'одинадцяти', 'дванадцяти', 'тринадцяти', 'чотирнадцяти', 'п\'ятнадцяти', 'шістнадцяти', 'сімнадцяти', 'вісімнадцяти', 'дев\'ятнадцяти']
const PREFIX_TENS = ['', '', 'двадцяти', 'тридцяти', 'сорока', 'п\'ятдесяти', 'шістдесяти', 'сімдесяти', 'вісімдесяти', 'дев\'яносто']
const PREFIX_HUNDREDS = ['', 'сто', 'двохсот', 'трьохсот', 'чотирьохсот', 'п\'ятсот', 'шістсот', 'сімсот', 'вісімсот', 'дев\'ятсот']

// ============================================================================
// Currency Vocabulary (Ukrainian Hryvnia)
// ============================================================================

// Scale words: [singular, few, many]
// Thousands (index 0) are feminine, rest are masculine
const SCALE_FORMS = [
  ['тисяча', 'тисячі', 'тисяч'],
  ['мільйон', 'мільйони', 'мільйонів'],
  ['мільярд', 'мільярди', 'мільярдів'],
  ['трильйон', 'трильйони', 'трильйонів'],
  ['квадрильйон', 'квадрильйони', 'квадрильйонів'],
  ['квінтильйон', 'квінтильйони', 'квінтильйонів'],
  ['секстильйон', 'секстильйони', 'секстильйонів'],
  ['септильйон', 'септильйони', 'септильйонів'],
  ['октильйон', 'октильйони', 'октильйонів'],
]

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Selects the correct plural form for a count.
 * @param {number | bigint} n - The count
 * @param {string[]} forms - Plural forms [one, few, many]
 * @returns {string} The selected plural form
 */
function pluralize(n, forms) {
  const num = typeof n === 'bigint' ? Number(n) : n
  const lastDigit = num % 10
  const lastTwoDigits = num % 100

  if (lastTwoDigits >= 11 && lastTwoDigits <= 19) {
    return forms[2]
  }

  if (lastDigit === 1) return forms[0]
  if (lastDigit >= 2 && lastDigit <= 4) return forms[1]
  return forms[2]
}

/**
 * Builds the masculine words for a 0-999 segment.
 * @param {number} n - Number 0-999
 * @returns {string} Segment words
 */
function buildSegmentMasc(n) {
  if (n === 0) return ''

  const onesDigit = n % 10
  const tensDigit = Math.trunc(n / 10) % 10
  const hundredsDigit = Math.trunc(n / 100)

  const parts = []

  if (hundredsDigit > 0) {
    parts.push(HUNDREDS[hundredsDigit])
  }

  if (tensDigit > 1) {
    parts.push(TENS[tensDigit])
  }

  if (tensDigit === 1) {
    parts.push(TEENS[onesDigit])
  }
  else if (onesDigit > 0) {
    parts.push(ONES_MASC[onesDigit])
  }

  return parts.join(' ')
}

/**
 * Builds the feminine words for a 0-999 segment.
 * @param {number} n - Number 0-999
 * @returns {string} Segment words
 */
function buildSegmentFem(n) {
  if (n === 0) return ''

  const onesDigit = n % 10
  const tensDigit = Math.trunc(n / 10) % 10
  const hundredsDigit = Math.trunc(n / 100)

  const parts = []

  if (hundredsDigit > 0) {
    parts.push(HUNDREDS[hundredsDigit])
  }

  if (tensDigit > 1) {
    parts.push(TENS[tensDigit])
  }

  if (tensDigit === 1) {
    parts.push(TEENS[onesDigit])
  }
  else if (onesDigit > 0) {
    parts.push(ONES_FEM[onesDigit])
  }

  return parts.join(' ')
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Ukrainian words.
 * @param {bigint} n - The integer to convert
 * @param {('masculine'|'feminine')} gender - Grammatical gender
 * @returns {string} The integer in Ukrainian words
 */
function integerToWords(n, gender) {
  if (n === 0n) return ZERO

  if (n < 1000n) {
    return gender === 'feminine' ? buildSegmentFem(Number(n)) : buildSegmentMasc(Number(n))
  }

  return buildLargeNumberWords(n, gender)
}

/**
 * Builds Ukrainian words for numbers >= 1000.
 * @param {bigint} n - The integer to convert
 * @param {('masculine'|'feminine')} gender - Grammatical gender
 * @returns {string} The integer in Ukrainian words
 */
function buildLargeNumberWords(n, gender) {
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
      if (scaleIndex === 0) {
        parts.push(gender === 'feminine' ? buildSegmentFem(segment) : buildSegmentMasc(segment))
      }
      else {
        const scaleForms = SCALE_FORMS[scaleIndex - 1]
        const scaleWord = pluralize(segment, scaleForms)
        // Thousands (scaleIndex=1) are feminine, others masculine
        const isFeminine = scaleIndex === 1
        const segmentWord = isFeminine ? buildSegmentFem(segment) : buildSegmentMasc(segment)
        parts.push(segmentWord + ' ' + scaleWord)
      }
    }

    scaleIndex--
  }

  return parts.join(' ')
}

/**
 * Converts a decimal fractional string to Ukrainian words.
 * @param {string} decimalPart - The fractional digits
 * @param {('masculine'|'feminine')} gender - Grammatical gender
 * @returns {string} The fractional part in Ukrainian words
 */
function decimalPartToWords(decimalPart, gender) {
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
    result += integerToWords(BigInt(remainder), gender)
  }

  return result
}

// Supported magnitude ceilings (checked at the public entry points). Both
// tables are indexed [scaleIndex - 1] (units separate), so the ceiling is
// 10^((length + 1) * 3): cardinal/currency 10^30, ordinal 10^15.
export const cardinalMax = western(SCALE_FORMS.length)
export const ordinalMax = western(ORDINAL_SCALES.length)
export const currencyMax = western(SCALE_FORMS.length)

/**
 * @typedef {object} CardinalOptions
 * @property {('masculine'|'feminine')} [gender] - Grammatical gender
 */

/** @type {Required<CardinalOptions>} */
export const cardinalDefaults = { gender: 'masculine' }

/** @type {{ gender: ReadonlyArray<Required<CardinalOptions>['gender']> }} */
export const cardinalValues = { gender: ['masculine', 'feminine'] }

/**
 * Converts a numeric value to Ukrainian words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CardinalOptions} [options] - Optional configuration
 * @returns {string} The number in Ukrainian words
 */
function toCardinal(value, options) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  // Both the integer part and the decimal's significant digits are spelled via
  // the scale builder, so both must clear the ceiling.
  checkMax(integerPart, cardinalMax, decimalPart)

  // Apply option defaults
  const { gender } = resolveOptions(options, cardinalDefaults, cardinalValues)

  let result = ''

  if (isNegative) {
    result = NEGATIVE + ' '
  }

  result += integerToWords(integerPart, gender)

  if (decimalPart) {
    result += ' ' + DECIMAL_SEP + ' ' + decimalPartToWords(decimalPart, gender)
  }

  return result
}

// ============================================================================
// ORDINAL: toOrdinal(value)
// ============================================================================

/**
 * Builds ordinal for a 0-99 segment when it's the final (ordinal) part.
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

  return TENS[tensDigit] + ' ' + ORDINAL_ONES[onesDigit]
}

/**
 * Builds the one-word ordinal of a scale word and its count: "двохтисячний", "двадцятиоднотисячний".
 * @param {number} count - How many thousands, millions... (1-999)
 * @param {number} scaleIndex - Scale position (1 = thousands, 2 = millions, ...)
 * @returns {string} Ordinal word
 */
function buildScaleOrdinal(count, scaleIndex) {
  const scale = ORDINAL_SCALES[scaleIndex - 1]
  if (count === 1) return scale

  const tensOnes = count % 100
  const prefix = tensOnes >= 10 && tensOnes < 20
    ? PREFIX_TEENS[tensOnes - 10]
    : PREFIX_TENS[Math.trunc(tensOnes / 10)] + PREFIX_ONES[tensOnes % 10]
  return PREFIX_HUNDREDS[Math.trunc(count / 100)] + prefix + scale
}

/**
 * Converts a positive integer to Ukrainian ordinal words (masculine nominative).
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Ordinal Ukrainian words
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
      return ORDINAL_HUNDREDS[hundredsDigit]
    }

    return HUNDREDS[hundredsDigit] + ' ' + buildOrdinalTensOnes(remainder)
  }

  if (n < 1_000_000n) {
    const thousands = Number(n / 1000n)
    const remainder = Number(n % 1000n)

    if (remainder === 0) {
      return buildScaleOrdinal(thousands, 1)
    }

    const scaleWord = pluralize(thousands, SCALE_FORMS[0])
    const thousandsWord = buildSegmentFem(thousands)
    return thousandsWord + ' ' + scaleWord + ' ' + integerToOrdinal(BigInt(remainder))
  }

  return buildLargeOrdinal(n)
}

/**
 * Builds ordinal words for numbers >= 1,000,000.
 * @param {bigint} n - Number >= 1,000,000
 * @returns {string} Ordinal Ukrainian words
 */
function buildLargeOrdinal(n) {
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

  let lastNonZeroIdx = segments.length - 1
  while (lastNonZeroIdx >= 0 && segments[lastNonZeroIdx] === 0) {
    lastNonZeroIdx--
  }

  const parts = []
  let scaleIndex = segments.length - 1

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]

    if (segment !== 0) {
      const isLastNonZero = (i === lastNonZeroIdx)

      if (scaleIndex === 0) {
        if (isLastNonZero) {
          parts.push(integerToOrdinal(BigInt(segment)))
        }
        else {
          parts.push(buildSegmentMasc(segment))
        }
      }
      else {
        if (isLastNonZero) {
          parts.push(buildScaleOrdinal(segment, scaleIndex))
        }
        else {
          const scaleForms = SCALE_FORMS[scaleIndex - 1]
          const scaleWord = pluralize(segment, scaleForms)
          const isFeminine = scaleIndex === 1
          const segmentWord = isFeminine ? buildSegmentFem(segment) : buildSegmentMasc(segment)
          parts.push(segmentWord + ' ' + scaleWord)
        }
      }
    }

    scaleIndex--
  }

  return parts.join(' ')
}

/**
 * Converts a numeric value to Ukrainian ordinal words (masculine nominative).
 * @param {number | string | bigint} value - The numeric value to convert (must be a positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'перший'
 * toOrdinal(2)    // 'другий'
 * toOrdinal(21)   // 'двадцять перший'
 * toOrdinal(100)  // 'сотий'
 * toOrdinal(1000) // 'тисячний'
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
 * @property {import('./utils/currency-vocab.js').UkCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'UAH' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Ukrainian currency words (Hryvnia).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Ukrainian currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42)     // 'сорок дві гривні'
 * toCurrency(1)      // 'одна гривня'
 * toCurrency(1.50)   // 'одна гривня п\'ятдесят копійок'
 * toCurrency(-5)     // 'мінус п\'ять гривень'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: hryvnia, cents: kopiyky } = parseCurrencyValue(value)
  checkMax(hryvnia, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(kopiyky, currency)
  const { major, minor, majorGender: majorGenderRaw, minorGender: minorGenderRaw } = CURRENCY_VOCAB[currency]
  // Every uk entry sets both gender fields (currency-vocab-contract.test.js
  // enforces it for gender-sensitive languages) — narrow the optional matrix
  // fields to the non-optional shape toCurrency's own logic requires.
  const majorGender = /** @type {'masculine' | 'feminine'} */ (majorGenderRaw)
  const minorGender = /** @type {'masculine' | 'feminine'} */ (minorGenderRaw)

  let result = ''
  if (isNegative) {
    result = NEGATIVE + ' '
  }

  // Major-unit noun's own gender drives agreement (гривня is feminine, but a
  // named currency's own noun may not be — see docs/currency-vocab.md).
  if (hryvnia > 0n || kopiyky === 0n) {
    result += integerToWords(hryvnia, majorGender)
    result += ' ' + pluralize(hryvnia, major)
  }

  // Minor-unit noun's own gender (копійка is feminine).
  if (kopiyky > 0n) {
    if (hryvnia > 0n) {
      result += ' '
    }
    result += integerToWords(kopiyky, minorGender)
    result += ' ' + pluralize(kopiyky, /** @type {string[]} */ (minor))
  }

  return result
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
