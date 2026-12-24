/**
 * Kazakh (Kazakhstan) language converter
 *
 * CLDR: kk-KZ | Kazakh as used in Kazakhstan (Cyrillic script)
 *
 * Key features:
 * - Omits 'бір' (one) before жүз (hundred) and мың (thousand), keeps it before миллион and above
 * - Ordinal suffix on the last word only
 * - Decimals are read as fractions: 3.025 is "three whole, from a thousand twenty-five"
 * - Nouns stay singular after a number, so currency names have one form
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { kk as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ONES = ['', 'бір', 'екі', 'үш', 'төрт', 'бес', 'алты', 'жеті', 'сегіз', 'тоғыз']
const TENS = ['', 'он', 'жиырма', 'отыз', 'қырық', 'елу', 'алпыс', 'жетпіс', 'сексен', 'тоқсан']

const HUNDRED = 'жүз'
const THOUSAND = 'мың'

const ZERO = 'нөл'
const NEGATIVE = 'минус'
const WHOLE = 'бүтін'

// Short scale, except that 10^9 is миллиард
const SCALE_WORDS = ['', THOUSAND, 'миллион', 'миллиард', 'триллион', 'квадриллион', 'квинтиллион']

// Supported magnitude ceiling (checked at the public entry points): 10^21, one
// past the last SCALE_WORDS entry. Ordinals and currency use the same builder.
export const cardinalMax = western(SCALE_WORDS.length - 1)
export const ordinalMax = western(SCALE_WORDS.length - 1)
export const currencyMax = western(SCALE_WORDS.length - 1)

// The suffix follows vowel harmony and the final sound, and жиырма is
// irregular (жиырмасыншы), so every word that can end a number is listed.
/** @type {Record<string, string>} */
const ORDINALS = {
  бір: 'бірінші',
  екі: 'екінші',
  үш: 'үшінші',
  төрт: 'төртінші',
  бес: 'бесінші',
  алты: 'алтыншы',
  жеті: 'жетінші',
  сегіз: 'сегізінші',
  тоғыз: 'тоғызыншы',
  он: 'оныншы',
  жиырма: 'жиырмасыншы',
  отыз: 'отызыншы',
  қырық: 'қырқыншы',
  елу: 'елуінші',
  алпыс: 'алпысыншы',
  жетпіс: 'жетпісінші',
  сексен: 'сексенінші',
  тоқсан: 'тоқсаныншы',
  жүз: 'жүзінші',
  мың: 'мыңыншы',
  миллион: 'миллионыншы',
  миллиард: 'миллиардыншы',
  триллион: 'триллионыншы',
  квадриллион: 'квадриллионыншы',
  квинтиллион: 'квинтиллионыншы',
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Builds the Kazakh words for a 3-digit segment (0-999).
 * @param {number} n - The segment value
 * @returns {string[]} The words, empty for 0
 */
function buildSegment(n) {
  const hundreds = Math.trunc(n / 100)
  const tens = Math.trunc(n / 10) % 10
  const ones = n % 10

  const words = []
  if (hundreds > 1) words.push(ONES[hundreds])
  if (hundreds > 0) words.push(HUNDRED)
  if (tens > 0) words.push(TENS[tens])
  if (ones > 0) words.push(ONES[ones])
  return words
}

/**
 * Converts a non-negative integer to Kazakh words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Kazakh words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  /** @type {string[]} */
  const words = []
  for (let scale = SCALE_WORDS.length - 1; scale >= 0; scale--) {
    const segment = Number(n / 1000n ** BigInt(scale) % 1000n)
    if (segment === 0) continue
    // 1000 is мың, but 1000000 is бір миллион
    if (scale !== 1 || segment !== 1) words.push(...buildSegment(segment))
    if (scale > 0) words.push(SCALE_WORDS[scale])
  }
  return words.join(' ')
}

/**
 * Converts the digits after the decimal point to Kazakh words: the denominator
 * in the ablative case, then the numerator (25 -> 'жүзден жиырма бес').
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Kazakh words for the decimal part
 */
function decimalPartToWords(decimalPart) {
  const scale = Math.trunc(decimalPart.length / 3)
  const denominator = [['', 'он', HUNDRED][decimalPart.length % 3], SCALE_WORDS[scale]].filter(Boolean).join(' ')
  // The ending follows the final sound: -нан after a nasal, -тан after миллиард
  // (its final д is pronounced т), -ден after жүз
  const ending = denominator.endsWith(HUNDRED) ? 'ден' : denominator.endsWith('д') ? 'тан' : 'нан'
  return denominator + ending + ' ' + integerToWords(BigInt(decimalPart))
}

/**
 * Converts a numeric value to Kazakh words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Kazakh words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is not a valid number, or is too large or has too many decimals to name
 * @example
 * toCardinal(21)     // 'жиырма бір'
 * toCardinal(1000)   // 'мың'
 * toCardinal(3.025)  // 'үш бүтін мыңнан жиырма бес'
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
 * Converts a numeric value to Kazakh ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)   // 'бірінші'
 * toOrdinal(20)  // 'жиырмасыншы'
 * toOrdinal(42)  // 'қырық екінші'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  checkMax(integerPart, ordinalMax)

  const words = integerToWords(integerPart).split(' ')
  const last = /** @type {string} */ (words.pop())
  return [...words, ORDINALS[last]].join(' ')
}

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').KkCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'KZT' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Kazakh currency words (Kazakhstani tenge).
 *
 * Uses теңге and тиын (100 тиын = 1 теңге).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Kazakh currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42)    // 'қырық екі теңге'
 * toCurrency(1.50)  // 'бір теңге елу тиын'
 * toCurrency(-5)    // 'минус бес теңге'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: tenge, cents: tiyn } = parseCurrencyValue(value)
  checkMax(tenge, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(tiyn, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  const parts = []
  if (tenge > 0n || tiyn === 0n) parts.push(integerToWords(tenge), major[0])
  if (tiyn > 0n) parts.push(integerToWords(tiyn), (/** @type {string[]} */ (minor))[0])
  return (isNegative ? NEGATIVE + ' ' : '') + parts.join(' ')
}

export { toCardinal, toOrdinal, toCurrency }
