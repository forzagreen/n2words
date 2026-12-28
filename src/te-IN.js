/**
 * Telugu (India) language converter
 *
 * CLDR: te-IN | Telugu as used in India
 *
 * Key features:
 * - Indian numbering system (వెయ్యి, లక్ష, కోటి)
 * - Telugu script
 * - 3-2-2 grouping pattern
 * - Complete word forms for 0-99
 * - 100 is వంద, but నూట before another number: నూట ఒకటి (101)
 * - Hundreds and scale words are plural after a count above one: పది వేలు (10,000)
 * - That plural links with -ల to a following number or noun: పది వేల ఐదు, పది వేల రూపాయలు
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { indian } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { te as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary
// ============================================================================

const ZERO = 'సున్నా'
const NEGATIVE = 'మైనస్'
const DECIMAL_SEP = 'పాయింట్'

// ============================================================================
// Ordinal Vocabulary
// ============================================================================

// 1st on its own. Inside a larger number it is regular: 21st is "ఇరవై ఒకటవ"
const ORDINAL_FIRST = 'మొదటి'

// Every other ordinal: the cardinal, less its final vowel sign, plus this
const ORDINAL_SUFFIX = 'వ'

// Final vowel signs that drop before the suffix: ఏడు → ఏడవ, పది → పదవ
const VOWEL_SIGN_U = '\u0C41'
const VOWEL_SIGN_I = '\u0C3F'

// Final vowel sign of the tens, which becomes య్య: ఇరవై → ఇరవయ్యవ
const VOWEL_SIGN_AI = '\u0C48'

const BELOW_HUNDRED = [
  ['సున్నా', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది'],
  ['పది', 'పదకొండు', 'పన్నెండు', 'పదమూడు', 'పద్నాలుగు', 'పదిహేను', 'పదహారు', 'పదిహేడు', 'పద్దెనిమిది', 'పంతొమ్మిది'],
  ['ఇరవై', 'ఇరవై ఒకటి', 'ఇరవై రెండు', 'ఇరవై మూడు', 'ఇరవై నాలుగు', 'ఇరవై ఐదు', 'ఇరవై ఆరు', 'ఇరవై ఏడు', 'ఇరవై ఎనిమిది', 'ఇరవై తొమ్మిది'],
  ['ముప్పై', 'ముప్పై ఒకటి', 'ముప్పై రెండు', 'ముప్పై మూడు', 'ముప్పై నాలుగు', 'ముప్పై ఐదు', 'ముప్పై ఆరు', 'ముప్పై ఏడు', 'ముప్పై ఎనిమిది', 'ముప్పై తొమ్మిది'],
  ['నలభై', 'నలభై ఒకటి', 'నలభై రెండు', 'నలభై మూడు', 'నలభై నాలుగు', 'నలభై ఐదు', 'నలభై ఆరు', 'నలభై ఏడు', 'నలభై ఎనిమిది', 'నలభై తొమ్మిది'],
  ['యాభై', 'యాభై ఒకటి', 'యాభై రెండు', 'యాభై మూడు', 'యాభై నాలుగు', 'యాభై ఐదు', 'యాభై ఆరు', 'యాభై ఏడు', 'యాభై ఎనిమిది', 'యాభై తొమ్మిది'],
  ['అరవై', 'అరవై ఒకటి', 'అరవై రెండు', 'అరవై మూడు', 'అరవై నాలుగు', 'అరవై ఐదు', 'అరవై ఆరు', 'అరవై ఏడు', 'అరవై ఎనిమిది', 'అరవై తొమ్మిది'],
  ['డెబ్బై', 'డెబ్బై ఒకటి', 'డెబ్బై రెండు', 'డెబ్బై మూడు', 'డెబ్బై నాలుగు', 'డెబ్బై ఐదు', 'డెబ్బై ఆరు', 'డెబ్బై ఏడు', 'డెబ్బై ఎనిమిది', 'డెబ్బై తొమ్మిది'],
  ['ఎనభై', 'ఎనభై ఒకటి', 'ఎనభై రెండు', 'ఎనభై మూడు', 'ఎనభై నాలుగు', 'ఎనభై ఐదు', 'ఎనభై ఆరు', 'ఎనభై ఏడు', 'ఎనభై ఎనిమిది', 'ఎనభై తొమ్మిది'],
  ['తొంభై', 'తొంభై ఒకటి', 'తొంభై రెండు', 'తొంభై మూడు', 'తొంభై నాలుగు', 'తొంభై ఐదు', 'తొంభై ఆరు', 'తొంభై ఏడు', 'తొంభై ఎనిమిది', 'తొంభై తొమ్మిది'],
].flat()

const HUNDREDS = ['', 'వంద', 'రెండు వందలు', 'మూడు వందలు', 'నాలుగు వందలు', 'ఐదు వందలు', 'ఆరు వందలు', 'ఏడు వందలు', 'ఎనిమిది వందలు', 'తొమ్మిది వందలు']

// 100 when another number follows: 101 is "నూట ఒకటి"
const HUNDRED_LINKED = 'నూట'

// Ones for decimal reading
const ONES = ['ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది']

// Scale words: index 0 = units, 1 = thousand, 2 = lakh, etc.
const SCALE_WORDS = ['', 'వెయ్యి', 'లక్ష', 'కోటి', 'అరబ్', 'ఖరబ్', 'నిల్', 'పడ్మ', 'శంకు']

// Plural of the scale words, by the same index. The larger ones do not change.
const SCALE_PLURALS = ['', 'వేలు', 'లక్షలు', 'కోట్లు', ...SCALE_WORDS.slice(4)]

// 3-2-2 Indian grouping: a 3-digit base segment, then 2 digits per scale word
// (SCALE_WORDS[0] = '' is the units slot). Past the table the scale word is
// dropped, which collapses the magnitude — so cap there.
export const cardinalMax = indian(SCALE_WORDS.length)
export const ordinalMax = indian(SCALE_WORDS.length)
export const currencyMax = indian(SCALE_WORDS.length)

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Puts a plural hundred or scale word in the form that links to a following
 * number or noun: వందలు → వందల. Any other word is returned unchanged.
 * @param {string} words - Number words
 * @returns {string} The words, ready for something to follow
 */
function link(words) {
  return words.endsWith('లు') ? words.slice(0, -1) : words
}

/**
 * Builds words for a 0-999 segment.
 * @param {number} n - Segment value (0-999)
 * @returns {string} Telugu words for the segment
 */
function buildSegment(n) {
  if (n === 0) return ''
  if (n < 100) return BELOW_HUNDRED[n]

  const hundreds = Math.trunc(n / 100)
  const remainder = n % 100

  if (remainder === 0) {
    return HUNDREDS[hundreds]
  }
  const hundredWords = hundreds === 1 ? HUNDRED_LINKED : link(HUNDREDS[hundreds])
  return hundredWords + ' ' + BELOW_HUNDRED[remainder]
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Telugu words.
 *
 * Uses BigInt modulo for segment extraction (faster than string slicing).
 * South Asian 3-2-2 grouping: first 3 digits, then groups of 2.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Telugu words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000 (direct lookup)
  if (n < 1000n) {
    return buildSegment(Number(n))
  }

  // Extract segments using BigInt modulo
  const segments = []
  segments.push(Number(n % 1000n))
  let temp = n / 1000n

  while (temp > 0n) {
    segments.push(Number(temp % 100n))
    temp = temp / 100n
  }

  // Build result string (process from most-significant to least)
  /** @type {string[]} */
  const words = []
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i]
    if (segment === 0) continue

    if (words.length > 0) {
      words.push(link(/** @type {string} */ (words.pop())))
    }

    if (i === 0) {
      words.push(buildSegment(segment))
    }
    else {
      // Use 'ఒక' for 1 at scale positions
      const groupWords = (segment === 1) ? 'ఒక' : BELOW_HUNDRED[segment]
      words.push(groupWords)
    }

    if (i > 0 && SCALE_WORDS[i]) {
      words.push(segment === 1 ? SCALE_WORDS[i] : SCALE_PLURALS[i])
    }
  }

  return words.join(' ')
}

/**
 * Reads a decimal fraction digit-by-digit in Telugu.
 * @param {string} decimalPart - Fractional digits as a string
 * @returns {string} Telugu words for each digit
 */
function decimalPartToWords(decimalPart) {
  // Per-digit decimal reading
  const digits = []
  for (const char of decimalPart) {
    const d = parseInt(char, 10)
    digits.push(d === 0 ? ZERO : ONES[d - 1])
  }
  return digits.join(' ')
}

/**
 * Converts a numeric value to Telugu words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Telugu words
 */
function toCardinal(value) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
  // The fraction is spelled digit by digit, so only the integer part has a ceiling.
  checkMax(integerPart, cardinalMax)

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
 * Converts a positive integer to Telugu ordinal words.
 *
 * 1st is its own word. The rest take -వ on the last word of the cardinal, whose
 * final -u or -i drops (ఏడు → ఏడవ) and whose final -ai becomes -ayya (ఇరవై → ఇరవయ్యవ).
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Telugu ordinal words
 */
function integerToOrdinal(n) {
  if (n === 1n) return ORDINAL_FIRST

  const cardinal = integerToWords(n)
  if (cardinal.endsWith(VOWEL_SIGN_U) || cardinal.endsWith(VOWEL_SIGN_I)) {
    return cardinal.slice(0, -1) + ORDINAL_SUFFIX
  }
  if (cardinal.endsWith(VOWEL_SIGN_AI)) {
    return cardinal.slice(0, -1) + 'య్య' + ORDINAL_SUFFIX
  }
  return cardinal + ORDINAL_SUFFIX
}

/**
 * Converts a numeric value to Telugu ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert (positive integer)
 * @returns {string} The number as ordinal words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {RangeError} If value is negative, zero, or has a decimal part
 * @example
 * toOrdinal(1)    // 'మొదటి'
 * toOrdinal(2)    // 'రెండవ'
 * toOrdinal(10)   // 'పదవ'
 * toOrdinal(20)   // 'ఇరవయ్యవ'
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  // Ordinals build on the cardinal speller, so they share its ceiling.
  checkMax(integerPart, ordinalMax)
  return integerToOrdinal(integerPart)
}

// ============================================================================
// CURRENCY: toCurrency(value, options?)
// ============================================================================

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').TeCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'INR' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Telugu currency words (Indian Rupee).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Telugu currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42.50)  // 'నలభై రెండు రూపాయలు యాభై పైసలు'
 * toCurrency(1)      // 'ఒకటి రూపాయి'
 * toCurrency(0.01)   // 'ఒకటి పైసా'
 */
function toCurrency(value, options) {
  const { isNegative, dollars: rupees, cents: paise } = parseCurrencyValue(value)
  checkMax(rupees, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(paise, currency)
  const { major, minor } = CURRENCY_VOCAB[currency]

  // Build result
  let result = ''
  if (isNegative) result = NEGATIVE + ' '

  // Rupees part - show if non-zero, or if no paise
  if (rupees > 0n || paise === 0n) {
    result += link(integerToWords(rupees))
    // Singular for 1 rupee, plural otherwise
    result += ' ' + (rupees === 1n ? major[0] : major[1])
  }

  // Paise part
  if (paise > 0n) {
    if (rupees > 0n) {
      result += ' '
    }
    result += integerToWords(paise)
    // Singular for 1 paisa, plural otherwise
    result += ' ' + (paise === 1n ? (/** @type {string[]} */ (minor))[0] : (/** @type {string[]} */ (minor))[1])
  }

  return result
}

// ============================================================================
// Exports
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
