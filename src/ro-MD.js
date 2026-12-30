/**
 * Romanian (Moldova) currency profile of ro-RO
 *
 * CLDR: ro-MD | Romanian as used in Moldova
 *
 * Numerals are identical to ro-RO (gender-agreeing Western short-scale
 * numerals with "de" insertion) — see docs/language-layers.md for why this
 * is a locale *profile* rather than a separate numeral implementation:
 * "which words" (Romanian) and "which country" (Moldova) are different
 * axes, and only the latter varies here. Only the default currency differs
 * (MDL, not ro-RO's default).
 */

import { resolveOptions } from './utils/resolve-options.js'
import { toCurrency as toCurrencyBase, currencyValues } from './ro-RO.js'

// currencyDefaults and toCurrency are deliberately re-declared below,
// shadowing the star-exported ones from ro-RO: that's the entire mechanism
// a variant profile uses to apply its own default currency (see
// docs/language-layers.md). A local export legally overrides a star-export
// of the same name — this isn't a naming collision.
// eslint-disable-next-line import-x/export -- deliberate shadow, see comment above
export * from './ro-RO.js'
export const variantOf = 'ro-RO'

/**
 * @typedef {object} CurrencyOptions
 * @property {import('./utils/currency-vocab.js').RoCurrency} [currency] - ISO 4217 currency code to name the amount in
 */

/** @type {Required<CurrencyOptions>} */
// eslint-disable-next-line import-x/export -- deliberate shadow, see comment above
export const currencyDefaults = { currency: 'MDL' }

/**
 * Converts a numeric value to Moldovan Romanian currency words. Delegates
 * to ro-RO's numeral and pluralization logic — only the default currency
 * differs, and any currency ro-RO can name is reachable here too via the
 * `currency` option (see docs/language-layers.md).
 * @param {number | string | bigint} value - The currency amount to convert
 * @param {CurrencyOptions} [options] - Optional configuration
 * @returns {string} The amount in Moldovan Romanian currency words
 * @throws {TypeError} If value is not a valid numeric type
 * @throws {Error} If value is not a valid number format
 * @example
 * toCurrency(42.50)                    // 'patruzeci și doi de lei și cincizeci de bani'
 * toCurrency(1)                        // 'un leu'
 * toCurrency(0.99)                     // 'nouăzeci și nouă de bani'
 */
function toCurrency(value, options) {
  return toCurrencyBase(value, resolveOptions(options, currencyDefaults, currencyValues))
}

// eslint-disable-next-line import-x/export -- deliberate shadow, see comment above
export { toCurrency }
