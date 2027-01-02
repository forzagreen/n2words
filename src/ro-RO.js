/**
 * Romanian (Romania) language converter
 *
 * CLDR: ro-RO | Romanian as used in Romania
 *
 * Key features:
 * - Gender agreement (unu/una, doi/două)
 * - "De" preposition insertion for groups >= 20
 * - Complex scale word handling (mie/mii, milion/milioane)
 * - Feminine units for thousands
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { ro as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

const ONES_MASC = ['', 'unu', 'doi', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă']
const ONES_FEM = ['', 'una', 'două', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă']

const TEENS_FEM = ['zece', 'unsprezece', 'douăsprezece', 'treisprezece', 'paisprezece', 'cincisprezece', 'șaisprezece', 'șaptesprezece', 'optsprezece', 'nouăsprezece']
const TEENS_MASC = ['zece', 'unsprezece', 'doisprezece', 'treisprezece', 'paisprezece', 'cincisprezece', 'șaisprezece', 'șaptesprezece', 'optsprezece', 'nouăsprezece']

const TWENTIES = ['', '', 'douăzeci', 'treizeci', 'patruzeci', 'cincizeci', 'șaizeci', 'șaptezeci', 'optzeci', 'nouăzeci']

const HUNDREDS = ['', 'o sută', 'două sute', 'trei sute', 'patru sute', 'cinci sute', 'șase sute', 'șapte sute', 'opt sute', 'nouă sute']

const ZERO = 'zero'
const NEGATIVE = 'minus'
const DECIMAL_SEP = 'virgulă'

// Scale metadata: [singular, plural, article, feminine, needsDe]
// - singular: form for 1
// - plural: form for 2+
// - article: 'o' for feminine, 'un' for masculine
// - feminine: whether units should be feminine
// - needsDe: whether "de" is inserted for segment >= 20
const SCALE_META = [
  { singular: 'mie', plural: 'mii', article: 'o', feminine: true, needsDe: true },
  { singular: 'milion', plural: 'milioane', article: 'un', feminine: false, needsDe: true },
  { singular: 'miliard', plural: 'miliarde', article: 'un', feminine: false, needsDe: true },
  { singular: 'trilion', plural: 'trilioane', article: 'un', feminine: false, needsDe: true },
  { singular: 'cvadrilion', plural: 'cvadrilioane', article: 'un', feminine: false, needsDe: true },
  { singular: 'cvintilion', plural: 'cvintilioane', article: 'un', feminine: false, needsDe: true },
  { singular: 'sextilion', plural: 'sextilioane', article: 'un', feminine: false, needsDe: true },
  { singular: 'septilion', plural: 'septilioane', article: 'un', feminine: false, needsDe: true },
  { singular: 'octilion', plural: 'octilioane', article: 'un', feminine: false, needsDe: true },
]

// Cardinal scale words run thousand..octilion; past SCALE_META the builder drops
// the scale word. The ordinal is derived from the cardinal, so it shares its ceiling.
export const cardinalMax = western(SCALE_META.length)
export const ordinalMax = western(SCALE_META.length)
export const currencyMax = western(SCALE_META.length)

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Spells number under 100.
 * @param {number} n - Number 0-99
 * @param {boolean} [feminine] - Use feminine forms
 * @returns {string} The number 0-99 in words
 */
function spellUnder100(n, feminine = false) {
  if (n === 0) return ''
  if (n < 10) {
    return feminine ? ONES_FEM[n] : ONES_MASC[n]
  }
  if (n < 20) {
    return feminine ? TEENS_FEM[n - 10] : TEENS_MASC[n - 10]
  }
  const t = Math.trunc(n / 10)
  const u = n % 10
  if (u === 0) {
    return TWENTIES[t]
  }
  const onesWord = feminine ? ONES_FEM[u] : ONES_MASC[u]
  return TWENTIES[t] + ' și ' + onesWord
}

/**
 * Spells number under 1000.
 * @param {number} n - Number 0-999
 * @param {boolean} [feminine] - Use feminine forms
 * @returns {string} The number 0-999 in words
 */
function spellUnder1000(n, feminine = false) {
  if (n === 0) return ''
  if (n < 100) return spellUnder100(n, feminine)

  const h = Math.trunc(n / 100)
  const r = n % 100
  const hundredWord = HUNDREDS[h]

  if (r === 0) return hundredWord
  return hundredWord + ' ' + spellUnder100(r, feminine)
}

/**
 * Builds scale word with proper pluralization and "de" insertion.
 * Romanian always uses feminine forms (două, not doi) when counting scale words.
 * @param {number} segment - Three-digit segment value (1-999)
 * @param {number} scaleIndex - Scale position (1 = thousands, 2 = millions, ...)
 * @returns {string} The scale phrase in words
 */
function buildScalePhrase(segment, scaleIndex) {
  const meta = SCALE_META[scaleIndex - 1]
  if (!meta) return spellUnder1000(segment, true)

  if (segment === 1) {
    return meta.article + ' ' + meta.singular
  }

  // Scale words are counted with the feminine forms (două milioane, not doi milioane),
  // except for a final 1 before the neuter ones: "douăzeci și unu de milioane",
  // but "douăzeci și una de mii"
  let words = spellUnder1000(segment, true)
  if (!meta.feminine) {
    words = words.replace(/una$/, 'unu')
  }

  // "de" when the last two digits are 00 or 20-99: "o sută de mii", but
  // "o sută una mii" (CLDR plural category `other`, as before a currency)
  const lastTwo = segment % 100
  const needsDe = meta.needsDe && segment >= 20 && (lastTwo === 0 || lastTwo >= 20)
  const separator = needsDe ? ' de ' : ' '

  return words + separator + meta.plural
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Romanian words.
 * @param {bigint} n - Non-negative integer to convert
 * @param {string | {gender?: string}} gender - Gender for numbers ('feminine'/'masculine')
 * @returns {string} Romanian words
 */
function integerToWords(n, gender) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000
  if (n < 1000n) {
    const feminine = gender === 'feminine'
    return spellUnder1000(Number(n), feminine)
  }

  return buildLargeNumberWords(n, gender)
}

/**
 * Builds words for numbers >= 1000.
 * Uses BigInt division for faster segment extraction.
 * @param {bigint} n - Number >= 1000
 * @param {string | {gender?: string}} gender - Gender for numbers ('feminine'/'masculine')
 * @returns {string} Romanian words
 */
function buildLargeNumberWords(n, gender) {
  // Extract segments using BigInt division (faster than string slicing)
  // Segments stored least-significant first (index 0 = ones, 1 = thousands, etc.)
  const segmentValues = []
  let temp = n
  while (temp > 0n) {
    segmentValues.push(Number(temp % 1000n))
    temp = temp / 1000n
  }

  // Build result string directly (avoid regex cleanup)
  let result = ''

  for (let i = segmentValues.length - 1; i >= 0; i--) {
    const segment = segmentValues[i]
    if (segment === 0) continue

    let segmentWords
    if (i === 0) {
      // Units segment - use gender from options
      const feminine = gender === 'feminine'
      segmentWords = spellUnder1000(segment, feminine)
    }
    else {
      // Scale segment
      segmentWords = buildScalePhrase(segment, i)
    }

    if (result && segmentWords) {
      result += ' ' + segmentWords
    }
    else if (segmentWords) {
      result = segmentWords
    }
  }

  return result
}

/**
 * Converts decimal digits to Romanian words.
 * Decimals always use masculine forms.
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Romanian words for decimal part
 */
function decimalPartToWords(decimalPart) {
  let result = ''
  let i = 0

  // Handle leading zeros
  while (i < decimalPart.length && decimalPart[i] === '0') {
    if (result) result += ' '
    result += ZERO
    i++
  }

  // Convert remainder as a single number (masculine)
  const remainder = decimalPart.slice(i)
  if (remainder) {
    if (result) result += ' '
    const n = BigInt(remainder)
    if (n < 1000n) {
      result += spellUnder1000(Number(n))
    }
    else {
      result += integerToWords(n, { gender: 'masculine' })
    }
  }

  return result
}

/**
 * @typedef {object} CardinalOptions
 * @property {('masculine'|'feminine')} [gender] - Gender for numbers
 */

/** @type {Required<CardinalOptions>} */
export const cardinalDefaults = { gender: 'masculine' }

/** @type {{ gender: ReadonlyArray<Required<CardinalOptions>['gender']> }} */
export const cardinalValues = { gender: ['masculine', 'feminine'] }

/**
 * Converts a numeric value to Romanian words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CardinalOptions} [options] - Conversion options
 * @returns {string} The number in Romanian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(21)                        // 'douăzeci și unu'
 * toCardinal(1, { gender: 'feminine' }) // 'una'
 * toCardinal(1000)                      // 'o mie'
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
    result += ' ' + DECIMAL_SEP + ' ' + decimalPartToWords(decimalPart)
  }

  return result
}

// ============================================================================
// Ordinal Functions
// ============================================================================

/**
 * Converts a positive integer to Romanian ordinal words.
 * Everything but the first is "al" + the cardinal, whose last word takes the
 * article "-lea": "al douăzeci și unulea", "al două sutelea", "al două miilea".
 * @param {bigint} n - Positive integer to convert
 * @returns {string} Romanian ordinal words
 */
function integerToOrdinal(n) {
  if (n === 1n) return 'primul'

  // A lone 100, 1000, 10^6... drops its article: "al sutălea", "al milionulea"
  const words = integerToWords(n, 'masculine')
    .replace(/^(?:o|un) (\S+)$/, '$1')
    .replace(/mie$/, 'mii')
  return 'al ' + words + (/[aeiouăâî]$/.test(words) ? 'lea' : 'ulea')
}

/**
 * Converts a numeric value to Romanian ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The ordinal in Romanian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a positive integer
 * @example
 * toOrdinal(1)   // 'primul'
 * toOrdinal(21)  // 'douăzeci și primul'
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
 * @property {import('./utils/currency-vocab.js').RoCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'RON' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Romanian Leu currency words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The currency in Romanian words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)     // 'un leu'
 * toCurrency(2.50)  // 'doi lei și cincizeci de bani'
 */
function toCurrency(value, options) {
  const { isNegative, dollars, cents } = parseCurrencyValue(value)
  checkMax(dollars, currencyMax)
  const { currency } = resolveOptions(options, currencyDefaults, currencyValues)
  assertCurrencyExponent(cents, currency)
  const { major, minor, majorGender: majorGenderRaw, minorGender: minorGenderRaw } = CURRENCY_VOCAB[currency]
  // Every ro entry sets both gender fields (currency-vocab-contract.test.js
  // enforces it for gender-sensitive languages) — narrow the optional matrix
  // fields to the non-optional shape toCurrency's own logic requires.
  const majorGender = /** @type {'masculine' | 'feminine'} */ (majorGenderRaw)
  const minorGender = /** @type {'masculine' | 'feminine'} */ (minorGenderRaw)
  const minorFeminine = minorGender === 'feminine'

  const parts = []

  if (isNegative) {
    parts.push(NEGATIVE)
  }

  // Major-unit noun's own gender drives agreement — see docs/currency-vocab.md.
  if (dollars > 0n || cents === 0n) {
    if (dollars === 1n) {
      parts.push('un ' + major[0])
    }
    else {
      const leuWord = integerToWords(dollars, majorGender)
      // Romanian inserts "de" before the noun for the CLDR `other` category:
      // count >= 20 whose last two digits are 00 or 20-99 — "douăzeci de lei",
      // "o sută de lei", but "o sută unu lei" (101) and no "de" below 20. The
      // bani path below applies the same rule; buildScalePhrase uses a related
      // per-segment predicate for scale words.
      const m = dollars % 100n
      const needsDe = dollars >= 20n && (m === 0n || m >= 20n)
      parts.push(leuWord + (needsDe ? ' de ' : ' ') + major[1])
    }
  }

  // Minor-unit noun's own gender.
  if (cents > 0n) {
    // assertCurrencyExponent already guaranteed cents is 0n whenever minor is
    // null, so reaching this branch implies a real array.
    const minorForms = /** @type {string[]} */ (minor)
    const centNum = Number(cents)
    // "și" joins the bani to the lei before them
    const andWord = dollars > 0n ? 'și ' : ''
    if (centNum === 1) {
      parts.push(andWord + 'un ' + minorForms[0])
    }
    else if (centNum >= 20) {
      const banWord = spellUnder100(centNum, minorFeminine)
      parts.push(andWord + banWord + ' de ' + minorForms[1])
    }
    else {
      const banWord = spellUnder100(centNum, minorFeminine)
      parts.push(andWord + banWord + ' ' + minorForms[1])
    }
  }

  return parts.join(' ')
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
