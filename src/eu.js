/**
 * Basque (bare-tag alias)
 *
 * `eu` resolves to eu-ES, currently the only Basque variant this
 * package implements. This file exists purely so `n2words/eu` works
 * without requiring a region subtag; it is not a claim that eu-ES speaks
 * for every Basque-speaking region. See docs/bare-tag-aliases.md for the
 * full rationale and LANGUAGES.md for the complete family/variant table.
 *
 * A plain `export *` while eu-ES names a single hardcoded currency. If it
 * ever gains a `currency` option, this file must stop forwarding
 * `toCurrency`/`currencyDefaults` and wrap them instead — a bare tag names a
 * language and has no country to take a default currency from. See
 * docs/bare-tag-aliases.md's "Bare tags carry no default currency" for the
 * shape to copy; test/bare-tag-contract.test.js fails until it's there.
 */

export * from './eu-ES.js'

export const aliasOf = 'eu-ES'
