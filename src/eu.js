/**
 * Basque (bare-tag alias)
 *
 * `eu` resolves to eu-ES, currently the only Basque variant this
 * package implements. This file exists purely so `n2words/eu` works
 * without requiring a region subtag; it is not a claim that eu-ES speaks
 * for every Basque-speaking region. See docs/bare-tag-aliases.md for the
 * full rationale and LANGUAGES.md for the complete family/variant table.
 *
 * `toCurrency` is the one form this file doesn't forward untouched: a bare
 * tag names a language, and a default currency belongs to a country, so
 * `currency` is required here rather than inherited. See
 * docs/bare-tag-aliases.md's "Bare tags carry no default currency".
 */

import { resolveOptions } from './utils/resolve-options.js'
import { toCurrency as toCurrencyBase, currencyDefaults as baseCurrencyDefaults, currencyValues } from './eu-ES.js'

// currencyDefaults and toCurrency are deliberately re-declared below,
// shadowing the star-exported ones from eu-ES — the same mechanism a locale
// profile uses to override a default (see docs/language-layers.md).
// eslint-disable-next-line import-x/export -- deliberate shadow, see comment above
export * from './eu-ES.js'

export const aliasOf = 'eu-ES'

/**
 * Currency options for the bare `eu` entry point — eu-ES's, but with
 * `currency` required instead of defaulted.
 * @typedef {Omit<import('./eu-ES.js').CurrencyOptions, 'currency'> & Required<Pick<import('./eu-ES.js').CurrencyOptions, 'currency'>>} CurrencyOptions
 */

// `currency` is named only so the rest element excludes it; derived rather than
// hand-listed so a new eu-ES currency option can't silently go missing here.
// eslint-disable-next-line no-unused-vars -- see above
const { currency: _baseCurrency, ...baseDefaultsWithoutCurrency } = baseCurrencyDefaults

/**
 * Every eu-ES currency default except the currency itself.
 * @type {Omit<Required<import('./eu-ES.js').CurrencyOptions>, 'currency'>}
 */
// eslint-disable-next-line import-x/export -- deliberate shadow, see comment above
export const currencyDefaults = baseDefaultsWithoutCurrency

/**
 * Converts a numeric value to Basque currency words.
 *
 * Unlike eu-ES's, this needs an explicit `currency`: `eu` is a language
 * and has no country to take a default from.
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} options - Configuration; `currency` is required
 * @returns {string} The amount in Basque currency words
 * @throws {TypeError} If `currency` is omitted, or options are malformed
 * @example
 * toCurrency(3.25, { currency: 'EUR' }) // 'hiru euro eta hogeita bost zentimo'
 */
function toCurrency(value, options) {
  // Run eu-ES's own options contract first so a malformed argument reports
  // itself instead of being masked by the missing-currency error below.
  resolveOptions(options, baseCurrencyDefaults, currencyValues)
  if (options?.currency === undefined) {
    throw new TypeError('n2words/eu names a language, not a locale: toCurrency needs an explicit { currency }, or import a region-qualified entry point such as n2words/eu-ES')
  }
  return toCurrencyBase(value, options)
}

// eslint-disable-next-line import-x/export -- deliberate shadow, see comment above
export { toCurrency }
