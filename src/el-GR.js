/**
 * Greek (Greece) language converter
 *
 * CLDR: el-GR | Greek as used in Greece
 *
 * Key features:
 * - Space-separated number composition
 * - Implicit "one" (ένα) omission before χίλια
 * - Feminine count before χιλιάδες: "τρεις χιλιάδες"
 * - Irregular hundreds (διακόσια, τριακόσια, etc.)
 * - Per-digit decimal reading
 */

import { parseCardinalValue } from './utils/parse-cardinal.js'
import { parseCurrencyValue } from './utils/parse-currency.js'
import { parseOrdinalValue } from './utils/parse-ordinal.js'
import { checkMax } from './utils/check-max.js'
import { bounded, western } from './utils/scale.js'
import { resolveOptions } from './utils/resolve-options.js'
import { el as CURRENCY_VOCAB, assertCurrencyExponent } from './utils/currency-vocab.js'

// ============================================================================
// Vocabulary (module-level constants)
// ============================================================================

const ONES = ['', 'ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'επτά', 'οκτώ', 'εννέα']

const TEENS = ['δέκα', 'έντεκα', 'δώδεκα', 'δεκατρία', 'δεκατέσσερα', 'δεκαπέντε', 'δεκαέξι', 'δεκαεπτά', 'δεκαοκτώ', 'δεκαεννέα']

const TENS = ['', '', 'είκοσι', 'τριάντα', 'σαράντα', 'πενήντα', 'εξήντα', 'εβδομήντα', 'ογδόντα', 'ενενήντα']

// Greek has irregular hundreds
const HUNDREDS = ['', 'εκατό', 'διακόσια', 'τριακόσια', 'τετρακόσια', 'πεντακόσια', 'εξακόσια', 'επτακόσια', 'οκτακόσια', 'εννιακόσια']

// "εκατό" takes a final ν before another number
const HUNDRED_JOINED = 'εκατόν'

// Thousands are counted in the feminine: "διακόσιες είκοσι μία χιλιάδες"
const ONES_FEM = ['', 'μία', 'δύο', 'τρεις', 'τέσσερις', 'πέντε', 'έξι', 'επτά', 'οκτώ', 'εννέα']
const TEENS_FEM = ['δέκα', 'έντεκα', 'δώδεκα', 'δεκατρείς', 'δεκατέσσερις', 'δεκαπέντε', 'δεκαέξι', 'δεκαεπτά', 'δεκαοκτώ', 'δεκαεννέα']
const HUNDREDS_FEM = ['', 'εκατό', 'διακόσιες', 'τριακόσιες', 'τετρακόσιες', 'πεντακόσιες', 'εξακόσιες', 'επτακόσιες', 'οκτακόσιες', 'εννιακόσιες']

const THOUSAND = 'χίλια'
const THOUSANDS = 'χιλιάδες'

const ZERO = 'μηδέν'
const NEGATIVE = 'μείον'
const DECIMAL_SEP = 'κόμμα'

// Short scale
const SCALES = ['εκατομμύριο', 'δισεκατομμύριο', 'τρισεκατομμύριο']
const SCALES_PLURAL = ['εκατομμύρια', 'δισεκατομμύρια', 'τρισεκατομμύρια']

// Supported magnitude ceiling (checked at the public entry points), derived from the scale table.
export const cardinalMax = western(SCALES.length + 1)
export const ordinalMax = bounded(9)
export const currencyMax = western(SCALES.length + 1)

// Ordinal vocabulary
const ORDINAL_ONES = ['', 'πρώτος', 'δεύτερος', 'τρίτος', 'τέταρτος', 'πέμπτος', 'έκτος', 'έβδομος', 'όγδοος', 'ένατος']

const ORDINAL_TEENS = ['δέκατος', 'ενδέκατος', 'δωδέκατος', 'δέκατος τρίτος', 'δέκατος τέταρτος', 'δέκατος πέμπτος', 'δέκατος έκτος', 'δέκατος έβδομος', 'δέκατος όγδοος', 'δέκατος ένατος']

const ORDINAL_TENS = ['', '', 'εικοστός', 'τριακοστός', 'τεσσαρακοστός', 'πεντηκοστός', 'εξηκοστός', 'εβδομηκοστός', 'ογδοηκοστός', 'ενενηκοστός']

const ORDINAL_HUNDREDS = ['', 'εκατοστός', 'διακοσιοστός', 'τριακοσιοστός', 'τετρακοσιοστός', 'πεντακοσιοστός', 'εξακοσιοστός', 'επτακοσιοστός', 'οκτακοσιοστός', 'εννιακοσιοστός']

const ORDINAL_THOUSAND = 'χιλιοστός'
const ORDINAL_MILLION = 'εκατομμυριοστός'

// ============================================================================
// Segment Building
// ============================================================================

/**
 * Builds segment word for 0-999.
 * @param {number} n - Number 0-999
 * @param {boolean} [feminine] - Use feminine forms, as before "χιλιάδες"
 * @returns {string} Greek words for the segment
 */
function buildSegment(n, feminine = false) {
  const ones = n % 10
  const tens = Math.trunc(n / 10) % 10
  const hundreds = Math.trunc(n / 100)
  const onesWords = feminine ? ONES_FEM : ONES

  const parts = []

  if (hundreds > 0) {
    parts.push(n > 100 && n < 200 ? HUNDRED_JOINED : (feminine ? HUNDREDS_FEM : HUNDREDS)[hundreds])
  }

  if (tens === 1) {
    parts.push((feminine ? TEENS_FEM : TEENS)[ones])
  }
  else {
    if (tens > 1) parts.push(TENS[tens])
    if (ones > 0) parts.push(onesWords[ones])
  }

  return parts.join(' ')
}

/**
 * Builds a count of thousands: "χίλια", "δύο χιλιάδες".
 * @param {number} n - Number of thousands (1-999)
 * @returns {string} Greek words
 */
function buildThousands(n) {
  return n === 1 ? THOUSAND : buildSegment(n, true) + ' ' + THOUSANDS
}

/**
 * Builds a count of millions or above: "ένα εκατομμύριο", "δύο εκατομμύρια".
 * @param {number} n - Number of millions, billions... (1-999)
 * @param {number} scaleIndex - Scale position (2 = millions, 3 = billions, ...)
 * @returns {string} Greek words
 */
function buildScale(n, scaleIndex) {
  return buildSegment(n) + ' ' + (n === 1 ? SCALES : SCALES_PLURAL)[scaleIndex - 2]
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a non-negative integer to Greek words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Greek words
 */
function integerToWords(n) {
  if (n === 0n) return ZERO

  // Fast path: numbers < 1000 (direct lookup)
  if (n < 1000n) {
    return buildSegment(Number(n))
  }

  // Fast path: numbers < 1,000,000 (thousands)
  if (n < 1_000_000n) {
    const thousands = Number(n / 1000n)
    const remainder = Number(n % 1000n)

    let result = buildThousands(thousands)

    if (remainder > 0) {
      result += ' ' + buildSegment(remainder)
    }

    return result
  }

  // For numbers >= 1,000,000, use scale decomposition
  return buildLargeNumberWords(n)
}

/**
 * Builds words for numbers >= 1,000,000.
 * @param {bigint} n - Number >= 1,000,000
 * @returns {string} Greek words
 */
function buildLargeNumberWords(n) {
  const numStr = n.toString()
  const len = numStr.length

  // Build segments of 3 digits from right to left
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

  // Convert segments to words
  const parts = []
  let scaleIndex = segments.length - 1

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]

    if (segment !== 0) {
      if (scaleIndex === 0) {
        parts.push(buildSegment(segment))
      }
      else if (scaleIndex === 1) {
        parts.push(buildThousands(segment))
      }
      else {
        parts.push(buildScale(segment, scaleIndex))
      }
    }

    scaleIndex--
  }

  return parts.join(' ')
}

/**
 * Converts decimal digits to Greek words (per-digit).
 * @param {string} decimalPart - Decimal digits (without the point)
 * @returns {string} Greek words for decimal part
 */
function decimalPartToWords(decimalPart) {
  const parts = []

  for (const digit of decimalPart) {
    const d = parseInt(digit, 10)
    if (d === 0) {
      parts.push(ZERO)
    }
    else {
      parts.push(ONES[d])
    }
  }

  return parts.join(' ')
}

/**
 * Converts a numeric value to Greek words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The number in Greek words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCardinal(21)       // 'είκοσι ένα'
 * toCardinal(1000)     // 'χίλια'
 * toCardinal('3.14')   // 'τρία κόμμα ένα τέσσερα'
 */
function toCardinal(value) {
  const { isNegative, integerPart, decimalPart } = parseCardinalValue(value)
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
// Ordinal Functions
// ============================================================================

/**
 * Builds ordinal for tens and ones (0-99).
 * @param {number} n - Number 0-99
 * @returns {string} Ordinal word
 */
function buildOrdinalTensOnes(n) {
  if (n === 0) return ''
  if (n < 10) return ORDINAL_ONES[n]
  if (n < 20) return ORDINAL_TEENS[n - 10]

  const ones = n % 10
  const tens = Math.trunc(n / 10)

  if (ones === 0) {
    return ORDINAL_TENS[tens]
  }
  return ORDINAL_TENS[tens] + ' ' + ORDINAL_ONES[ones]
}

/**
 * Converts a non-negative integer to Greek ordinal words.
 * @param {bigint} n - Non-negative integer to convert
 * @returns {string} Greek ordinal words
 */
function integerToOrdinal(n) {
  if (n === 0n) return ''
  if (n === 1n) return ORDINAL_ONES[1]

  // Numbers < 100
  if (n < 100n) {
    return buildOrdinalTensOnes(Number(n))
  }

  // Numbers < 1000
  if (n < 1000n) {
    const hundreds = Number(n / 100n)
    const remainder = Number(n % 100n)

    if (remainder === 0) {
      return ORDINAL_HUNDREDS[hundreds]
    }
    return (hundreds === 1 ? HUNDRED_JOINED : HUNDREDS[hundreds]) + ' ' + buildOrdinalTensOnes(remainder)
  }

  // Numbers < 1,000,000
  if (n < 1_000_000n) {
    const thousands = Number(n / 1000n)
    const remainder = Number(n % 1000n)

    if (remainder === 0) {
      if (thousands === 1) {
        return ORDINAL_THOUSAND
      }
      return buildSegment(thousands) + ' ' + ORDINAL_THOUSAND
    }

    // Cardinal thousands + ordinal remainder
    return buildThousands(thousands) + ' ' + integerToOrdinal(BigInt(remainder))
  }

  // Numbers >= 1,000,000
  const millions = Number(n / 1_000_000n)
  const remainder = n % 1_000_000n

  if (remainder === 0n) {
    if (millions === 1) {
      return ORDINAL_MILLION
    }
    return buildSegment(millions) + ' ' + ORDINAL_MILLION
  }

  // Cardinal millions + ordinal remainder
  return buildScale(millions, 2) + ' ' + integerToOrdinal(remainder)
}

/**
 * Converts a numeric value to Greek ordinal words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @returns {string} The ordinal in Greek words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a positive integer
 * @example
 * toOrdinal(1)   // 'πρώτος'
 * toOrdinal(21)  // 'εικοστός πρώτος'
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
 * @property {import('./utils/currency-vocab.js').ElCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
export const currencyDefaults = { currency: 'EUR' }

/** @type {{ currency: ReadonlyArray<Required<CurrencyOptions>['currency']> }} */
export const currencyValues = { currency: /** @type {Required<CurrencyOptions>['currency'][]} */ (Object.keys(CURRENCY_VOCAB)) }

/**
 * Converts a numeric value to Greek Euro currency words.
 * @param {number | string | bigint} value - The numeric value to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The currency in Greek words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(1)     // 'ένα ευρώ'
 * toCurrency(2.50)  // 'δύο ευρώ πενήντα λεπτά'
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

  // Euros
  if (dollars > 0n || cents === 0n) {
    const euroWord = integerToWords(dollars)
    const euroForm = dollars === 1n ? major[0] : major[1]
    parts.push(euroWord + ' ' + euroForm)
  }

  // Cents (λεπτά)
  if (cents > 0n) {
    const centWord = integerToWords(cents)
    const centForm = cents === 1n ? (/** @type {string[]} */ (minor))[0] : (/** @type {string[]} */ (minor))[1]
    parts.push(centWord + ' ' + centForm)
  }

  return parts.join(' ')
}

// ============================================================================
// Public API
// ============================================================================

export { toCardinal, toOrdinal, toCurrency }
