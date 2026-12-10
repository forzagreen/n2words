/**
 * Basque (Spain) language converter
 *
 * CLDR: eu-ES | Basque as used in Spain
 *
 * Follows Euskaltzaindia, the Royal Academy of the Basque Language:
 * norm 7 "Zenbakien idazkeraz" (1994) and norm 203 "EBO (VI). Zenbakizko
 * adierazpenak" (2025).
 *
 * Uses the long scale, as norm 203 §4.1 does:
 * - 10⁶ = milioi
 * - 10⁹ = mila milioi
 * - 10¹² = bilioi
 * - 10¹⁸ = trilioi
 *
 * Basque-specific rules:
 * - Vigesimal tens: hogei (20), berrogei (40), hirurogei (60), laurogei (80);
 *   the remainder 1-19 follows "-ta" as a separate word: hogeita bat (21),
 *   hogeita hamar (30), laurogeita hemeretzi (99)
 * - Hundreds take "eta" before tens and units: ehun eta bat, berrehun eta
 *   hogeita bost
 * - Between larger terms "eta" appears once, before the last term, and is
 *   dropped when that term already carries its own: mila eta ehun, but
 *   mila ehun eta zazpi; bi milioi eta zazpiehun mila
 * - 1000 is "mila", never "mila bat"; a scale word counted once takes a
 *   following "bat": milioi bat, bilioi bat
 * - Ordinals add "-garren" to the cardinal (bost loses its t: bosgarren);
 *   1st is "lehen"; a trailing "milioi bat" becomes "milioigarren"
 *
 * Options select the alternative forms the norms list in parentheses:
 * bortz (5), hamazortzi (18), and the "hiruretan hogei" series (60-99).
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { checkMax } from './utils/check-max.js'
import { longScale } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { eu as CURRENCY_VOCAB, assertCurrencyExponent, minorUnitDigits } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

const BELOW_TWENTY = ['', 'bat', 'bi', 'hiru', 'lau', 'bost', 'sei', 'zazpi', 'zortzi', 'bederatzi', 'hamar', 'hamaika', 'hamabi', 'hamahiru', 'hamalau', 'hamabost', 'hamasei', 'hamazazpi', 'hemezortzi', 'hemeretzi']

// Multiples of twenty, indexed by n / 20
const SCORES = ['', 'hogei', 'berrogei', 'hirurogei', 'laurogei']
const SCORES_EASTERN = ['', 'hogei', 'berrogei', 'hiruretan hogei', 'lauretan hogei']

const HUNDREDS = ['', 'ehun', 'berrehun', 'hirurehun', 'laurehun', 'bostehun', 'seiehun', 'zazpiehun', 'zortziehun', 'bederatziehun']

// Long scale: each word is a million times the previous one
const SCALES = ['milioi', 'bilioi', 'trilioi']

// 10^6 per scale word, with "mila X" filling the groups between them
export const cardinalMax = longScale(SCALES.length)
export const ordinalMax = longScale(SCALES.length)
export const currencyMax = longScale(SCALES.length)

const THOUSAND = 'mila'
const ZERO = 'zero'
const NEGATIVE = 'minus'
const DECIMAL_SEP = 'koma'
const AND = 'eta'
const ONE = 'bat'
const FIRST = 'lehen'
const ORDINAL_SUFFIX = 'garren'

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Applies the alternative forms the norms list in parentheses.
 * @param {string} word - Standard form
 * @param {boolean} bortz - bost → bortz (also in hamabost, bostehun)
 * @param {boolean} hamazortzi - hemezortzi → hamazortzi
 * @returns {string} Word in the selected forms
 */
function variant(word, bortz, hamazortzi) {
  if (bortz) word = word.replace('bost', 'bortz')
  if (hamazortzi) word = word.replace('hemezortzi', 'hamazortzi')
  return word
}

/**
 * Builds words for 0-99.
 * @param {number} n - Value 0-99
 * @param {Opts} opts - Selected forms
 * @returns {string} Basque words ('' for 0)
 */
function buildBelowHundred(n, opts) {
  if (n < 20) return variant(BELOW_TWENTY[n], opts.bortz, opts.hamazortzi)

  const score = (opts.hiruretanHogei ? SCORES_EASTERN : SCORES)[Math.trunc(n / 20)]
  const remainder = n % 20

  if (remainder === 0) return score
  return score + 'ta ' + variant(BELOW_TWENTY[remainder], opts.bortz, opts.hamazortzi)
}

/**
 * Builds words for 0-999. Hundreds always take "eta" before the rest.
 * @param {number} n - Value 0-999
 * @param {Opts} opts - Selected forms
 * @returns {string} Basque words ('' for 0)
 */
function buildSegment(n, opts) {
  const hundreds = Math.trunc(n / 100)
  const rest = n % 100

  const parts = []
  if (hundreds > 0) parts.push(variant(HUNDREDS[hundreds], opts.bortz, false))
  if (rest > 0) parts.push(buildBelowHundred(rest, opts))

  return parts.join(' ' + AND + ' ')
}

/**
 * Joins terms with a single "eta" before the last one, unless the last
 * term already carries its own (norm 203: "mila eta ehun", "mila ehun eta
 * zazpi").
 * @param {string[]} terms - Non-empty terms, most significant first
 * @returns {string} Joined words
 */
function joinTerms(terms) {
  if (terms.length === 1) return terms[0]

  const last = terms[terms.length - 1]
  const head = terms.slice(0, -1).join(' ')
  const separator = last.includes(' ' + AND + ' ') ? ' ' : ' ' + AND + ' '

  return head + separator + last
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Builds words for 0-999999, the block each long-scale word multiplies.
 * @param {number} n - Value 0-999999
 * @param {Opts} opts - Selected forms
 * @returns {string} Basque words ('' for 0)
 */
function buildBelowMillion(n, opts) {
  const thousands = Math.trunc(n / 1000)
  const remainder = n % 1000

  const terms = []
  if (thousands === 1) terms.push(THOUSAND)
  else if (thousands > 1) terms.push(buildSegment(thousands, opts) + ' ' + THOUSAND)
  if (remainder > 0) terms.push(buildSegment(remainder, opts))

  return terms.length > 0 ? joinTerms(terms) : ''
}

/**
 * Converts a non-negative integer to Basque words.
 * @param {bigint} n - Non-negative integer (callers guard cardinalMax)
 * @param {Opts} opts - Selected forms
 * @returns {string} Basque words
 */
function integerToWords(n, opts) {
  if (n === 0n) return ZERO

  // Groups stored least-significant first (index 0 = units, 1 = milioi, ...)
  const groups = []
  let temp = n
  while (temp > 0n) {
    groups.push(Number(temp % 1_000_000n))
    temp = temp / 1_000_000n
  }

  const terms = []
  for (let i = groups.length - 1; i > 0; i--) {
    const group = groups[i]
    if (group === 0) continue
    terms.push(group === 1 ? SCALES[i - 1] + ' ' + ONE : buildBelowMillion(group, opts) + ' ' + SCALES[i - 1])
  }
  if (groups[0] > 0) terms.push(buildBelowMillion(groups[0], opts))

  return joinTerms(terms)
}

/**
 * Converts decimal digits to Basque words: leading zeros one by one, the
 * rest as a single number ("zero koma zero bat").
 * @param {string} decimalPart - Decimal digits (without the separator)
 * @param {Opts} opts - Selected forms
 * @returns {string} Basque words for the decimal part
 */
function decimalPartToWords(decimalPart, opts) {
  const words = []

  let i = 0
  while (i < decimalPart.length && decimalPart[i] === '0') {
    words.push(ZERO)
    i++
  }

  const remainder = decimalPart.slice(i)
  if (remainder) words.push(integerToWords(BigInt(remainder), opts))

  return words.join(' ')
}

/**
 * @typedef {object} Opts
 * @property {boolean} bortz - Use "bortz" for 5
 * @property {boolean} hamazortzi - Use "hamazortzi" for 18
 * @property {boolean} hiruretanHogei - Use the "hiruretan hogei" series for 60-99
 */

/**
 * @typedef {object} CardinalOptions
 * @property {boolean} [bortz] - Use "bortz" for 5 (hamabortz, bortzehun), as norm 7 allows
 * @property {boolean} [hamazortzi] - Use "hamazortzi" for 18, as norm 7 allows
 * @property {boolean} [hiruretanHogei] - Use "hiruretan hogei" / "lauretan hogei" for 60-99, as norm 7 allows
 */

/** @type {Required<CardinalOptions>} */
export const cardinalDefaults = { bortz: false, hamazortzi: false, hiruretanHogei: false }

/**
 * Converts a numeric value to Basque words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CardinalOptions} [options] - Optional configuration
 * @returns {string} The number in Basque words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(42)                           // 'berrogeita bi'
 * toCardinal(1107)                         // 'mila ehun eta zazpi'
 * toCardinal(1000000)                      // 'milioi bat'
 * toCardinal(65, { hiruretanHogei: true }) // 'hiruretan hogeita bost'
 */
function toCardinal(value, options) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  checkMax(integerPart, cardinalMax, decimalPart)
  const opts = resolveOptions(options, cardinalDefaults)

  let result = isNegative ? NEGATIVE + ' ' : ''
  result += integerToWords(integerPart, opts)

  if (decimalPart) {
    result += ' ' + DECIMAL_SEP + ' ' + decimalPartToWords(decimalPart, opts)
  }

  return result
}

// ============================================================================
// ORDINAL: toOrdinal(value, options?)
// ============================================================================

/**
 * @typedef {object} OrdinalOptions
 * @property {boolean} [bortz] - Use "borzgarren" for 5th (hamaborzgarren), as norm 203 allows
 * @property {boolean} [hamazortzi] - Use "hamazortzigarren" for 18th, as norm 7 allows
 * @property {boolean} [hiruretanHogei] - Use the "hiruretan hogei" series for 60-99, as norm 7 allows
 */

/** @type {Required<OrdinalOptions>} */
export const ordinalDefaults = { bortz: false, hamazortzi: false, hiruretanHogei: false }

/**
 * Converts a numeric value to Basque ordinal words.
 *
 * Only positive integers are valid for ordinals.
 * @param {number | string | bigint} value - The positive integer to convert
 * @param {OrdinalOptions} [options] - Optional configuration
 * @returns {string} The number in Basque ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a positive integer
 * @example
 * toOrdinal(1)        // 'lehen'
 * toOrdinal(5)        // 'bosgarren'
 * toOrdinal(21)       // 'hogeita batgarren'
 * toOrdinal(1000000)  // 'milioigarren'
 */
function toOrdinal(value, options) {
  const integerPart = parseOrdinalValue(value)
  checkMax(integerPart, ordinalMax)
  const opts = resolveOptions(options, ordinalDefaults)

  if (integerPart === 1n) return FIRST

  let words = integerToWords(integerPart, opts)

  // A scale word counted once drops its "bat": milioigarren, not milioi batgarren
  if (SCALES.some(scale => words.endsWith(scale + ' ' + ONE))) {
    words = words.slice(0, -(' ' + ONE).length)
  }

  // bost and bortz lose their final consonant: bosgarren, borzgarren
  return words.replace(/bost$/, 'bos').replace(/bortz$/, 'borz') + ORDINAL_SUFFIX
}

// ============================================================================
// CURRENCY: toCurrency(value, options?)
// ============================================================================

/**
 * Spells an amount followed by its (invariable) noun. One unit puts "bat"
 * after the noun — "euro bat" — but any larger number precedes it, "bat"
 * included: "hogeita bat euro", "milioi bat euro" (norm 203 §4).
 * @param {bigint} count - Amount of the unit
 * @param {string} noun - Unit noun
 * @param {Opts} opts - Selected forms
 * @returns {string} Basque words
 */
function countNoun(count, noun, opts) {
  if (count === 1n) return noun + ' ' + ONE
  return integerToWords(count, opts) + ' ' + noun
}

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').EuCurrency} [currency] - ISO 4217 currency code to name the amount in
 * @property {boolean} [bortz] - Use "bortz" for 5 (hamabortz, bortzehun), as norm 7 allows
 * @property {boolean} [hamazortzi] - Use "hamazortzi" for 18, as norm 7 allows
 * @property {boolean} [hiruretanHogei] - Use "hiruretan hogei" / "lauretan hogei" for 60-99, as norm 7 allows
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'EUR', bortz: false, hamazortzi: false, hiruretanHogei: false }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Basque currency words.
 *
 * Major and minor amounts are joined with "eta" (norm 203 §3.2.1.3:
 * "hiru euro eta hogeita bost").
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Basque currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)        // 'euro bat'
 * toCurrency(3.25)     // 'hiru euro eta hogeita bost zentimo'
 * toCurrency(1000000)  // 'milioi bat euro'
 */
function toCurrency(value, options) {
  const { currency, ...forms } = resolveOptions(options, currencyDefaults, currencyValues)
  const { isNegative, dollars: euros, cents: zentimos } = parseCurrencyValue(value, minorUnitDigits(currency))
  checkMax(euros, currencyMax)
  assertCurrencyExponent(zentimos, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  let result = isNegative ? NEGATIVE + ' ' : ''

  if (euros > 0n || zentimos === 0n) {
    result += countNoun(euros, major[0], forms)
  }

  if (zentimos > 0n) {
    if (euros > 0n) result += ' ' + AND + ' '
    result += countNoun(zentimos, (/** @type {string[]} */ (minor))[0], forms)
  }

  return result
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
