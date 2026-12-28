/**
 * Bangla (Bangladesh) language converter
 *
 * CLDR: bn-BD | Bengali as used in Bangladesh
 *
 * Key features:
 * - Indian numbering system (হাজার, লাখ, কোটি)
 * - Bangla script (Bengali)
 * - Larger numbers are counted in crores: 10^9 is একশত কোটি
 * - Complete word forms for 0-99
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { UNBOUNDED } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { bn as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ZERO = 'শূন্য'
const NEGATIVE = 'মাইনাস'
const DECIMAL_SEP = 'দশমিক'
// Joined to its digit: একশত, দুইশত
const HUNDRED = 'শত'

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// Ordinal suffix (added to the cardinal from 19 up)
const ORDINAL_SUFFIX = 'তম'

// 1-18 have their own ordinals, as listed in the Bangla Academy's dictionary
// (আধুনিক বাংলা অভিধান, 2016, appendix খ). Index 0 is unused.
const ORDINAL_SPECIAL = [
  ['', 'প্রথম', 'দ্বিতীয়', 'তৃতীয়', 'চতুর্থ', 'পঞ্চম', 'ষষ্ঠ', 'সপ্তম', 'অষ্টম', 'নবম'],
  ['দশম', 'একাদশ', 'দ্বাদশ', 'ত্রয়োদশ', 'চতুর্দশ', 'পঞ্চদশ', 'ষোড়শ', 'সপ্তদশ', 'অষ্টাদশ'],
].flat()
const ORDINAL_HUNDREDTH = 'শততম'

// Spelled as in the Bangla Academy's dictionary (আধুনিক বাংলা অভিধান, 2016),
// except 52: it prefers বাহান্ন, but laws and the national maths textbook don't
const BELOW_HUNDRED = [
  ['শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়'],
  ['দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ'],
  ['বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'উনত্রিশ'],
  ['ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'উনচল্লিশ'],
  ['চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'উনপঞ্চাশ'],
  ['পঞ্চাশ', 'একান্ন', 'বায়ান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'উনষাট'],
  ['ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'উনসত্তর'],
  ['সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'উনআশি'],
  ['আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'উননব্বই'],
  ['নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই'],
].flat()

// Scale words
const THOUSAND = 'হাজার'
const LAKH = 'লাখ'
const CRORE = 'কোটি'
const CRORE_VALUE = 10_000_000n

// Every place above a crore is read as part of the number of crores, as the
// national maths textbook teaches (গণিত, class 6, 2025, section ১.২), so there
// is no largest scale word and no fixed limit.
export const cardinalMax = UNBOUNDED
export const ordinalMax = UNBOUNDED
export const currencyMax = UNBOUNDED

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds words for a 0-999 segment.
 * @param {number} n - Segment value in the range 0-999
 * @returns {string} Bengali words for the segment
 */
function buildSegment(n) {
  if (n === 0) return ''
  if (n < 100) return BELOW_HUNDRED[n]

  const hundreds = Math.trunc(n / 100)
  const remainder = n % 100

  if (remainder === 0) {
    return BELOW_HUNDRED[hundreds] + HUNDRED
  }
  return BELOW_HUNDRED[hundreds] + HUNDRED + ' ' + BELOW_HUNDRED[remainder]
}

/**
 * Builds words for a number below one crore.
 * @param {number} n - Integer in the range 1-9,999,999
 * @returns {string} Bengali words
 */
function buildBelowCrore(n) {
  if (n < 1000) return buildSegment(n)

  const lakhs = Math.trunc(n / 100_000)
  const thousands = Math.trunc(n / 1000) % 100
  const remainder = n % 1000

  const words = []
  if (lakhs > 0) words.push(BELOW_HUNDRED[lakhs], LAKH)
  if (thousands > 0) words.push(BELOW_HUNDRED[thousands], THOUSAND)
  if (remainder > 0) words.push(buildSegment(remainder))
  return words.join(' ')
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Bengali words.
 *
 * The digits above the last seven are the number of crores, spelled as a
 * number of its own: 1,02,00,05,708 is একশত দুই কোটি পাঁচ হাজার সাতশত আট.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Bengali words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO
  if (n < 1000n) return buildSegment(Number(n))
  if (n < CRORE_VALUE) return buildBelowCrore(Number(n))

  // Seven digits at a time, least-significant first
  const groups = []
  for (let rest = n; rest > 0n; rest /= CRORE_VALUE) {
    groups.push(Number(rest % CRORE_VALUE))
  }

  const words = []
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] > 0) words.push(buildBelowCrore(groups[i]))
    if (i > 0) words.push(CRORE)
  }
  return words.join(' ')
}

/**
 * Converts the fractional digits string to Bengali words.
 * @param {string} decimalPart - The fractional digits (e.g. '05')
 * @returns {string} Bengali words for the decimal part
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
 * Converts a numeric value to Bengali words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Bengali words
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
 * Converts a positive integer to Bengali ordinal words.
 *
 * 1st-18th and 100th have their own words; every other ordinal is the
 * cardinal plus -তম, including larger numbers that end in 1-18.
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Bengali ordinal words
 */
function integerToOrdinal(n) {
  if (n < BigInt(ORDINAL_SPECIAL.length)) return ORDINAL_SPECIAL[Number(n)]
  if (n === 100n) return ORDINAL_HUNDREDTH
  return integerToWords(n) + ORDINAL_SUFFIX
}

/**
 * Converts a numeric value to Bengali ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'প্রথম'
 * toOrdinal(2)    // 'দ্বিতীয়'
 * toOrdinal(3)    // 'তৃতীয়'
 * toOrdinal(10)   // 'দশম'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  return integerToOrdinal(integerPart)
}

// ============================================================================
// CURRENCY: toCurrency(value, options?)
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').BnCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'BDT' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Bengali currency words (Bangladeshi Taka).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Bengali currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42.50)  // 'বিয়াল্লিশ টাকা পঞ্চাশ পয়সা'
 * toCurrency(1)      // 'এক টাকা'
 * toCurrency(0.01)   // 'এক পয়সা'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: taka, cents: paisa } = parseCurrencyValue(value)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(paisa, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  // Build result
  let result = ''
  if (isNegative) result = NEGATIVE + ' '

  // Taka part - show if non-zero, or if no paisa
  if (taka > 0n || paisa === 0n) {
    result += integerToWords(taka) + ' ' + major[0]
  }

  // Paisa part
  if (paisa > 0n) {
    if (taka > 0n) {
      result += ' '
    }
    result += integerToWords(paisa) + ' ' + (/** @type {string[]} */ (minor))[0]
  }

  return result
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
