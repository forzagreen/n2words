/**
 * LANGUAGES.md Generator
 *
 * Auto-generates a comprehensive language reference from source files.
 * Extracts language codes, export names, display names, and options from JSDoc.
 *
 * Usage:
 *   npm run docs:languages
 *   node scripts/generate-languages-md.js
 *   node scripts/generate-languages-md.js --check   (npm run lint:languages)
 *
 * Output:
 *   LANGUAGES.md - Complete language reference table
 *   The language and variant counts written into README.md, package.json,
 *   site/ and CLAUDE.md (see lib/hand-counts.js)
 *
 * --check writes nothing. It exits 1 when the committed LANGUAGES.md differs
 * from what src/ generates, naming the first line that differs, or when a
 * hand-written count is stale, naming each one. `npm run lint` runs it, so CI
 * and the pre-push hook catch a stale file.
 */

import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { getExportedForms } from '../test/helpers/language-helpers.js'
import { getLanguageName } from '../test/helpers/language-naming.js'
import { buildOptionsIndex } from './lib/options-index.js'
import { HAND_COUNTS, syncHandCounts } from './lib/hand-counts.js'

// Every sort compares in English. localeCompare with no locale uses the
// machine's own language, and Czech or Lithuanian collation puts some names in
// a different order, so LANGUAGES.md would depend on who generated it, and
// `npm run lint` would fail on a correct copy elsewhere.
const compareText = new Intl.Collator('en').compare

// ============================================================================
// Language Discovery
// ============================================================================

/**
 * Get all language codes from src/ directory — canonical languages and
 * bare-tag aliases alike. Callers that need just one or the other partition
 * this list themselves once each module is imported (see main()); a plain
 * directory scan can't tell an alias from a canonical file without reading
 * its `aliasOf` export.
 *
 * @returns {string[]} Sorted array of language codes
 */
function getLanguageCodes() {
  const files = readdirSync('./src', { withFileTypes: true })

  return files
    .filter(f => f.isFile() && f.name.endsWith('.js') && !f.name.startsWith('utils'))
    .map(f => f.name.replace('.js', ''))
    .filter(code => !code.includes('/')) // Exclude utils subfolder
    .sort(compareText)
}

/**
 * Get display name for a language code (non-CLDR overrides live in
 * test/helpers/language-naming.js, the single source for naming).
 *
 * @param {string} code Language code
 * @returns {string} Human-readable language name
 */
function getDisplayName(code) {
  return getLanguageName(code) || code
}

// ============================================================================
// Feature Detection
// ============================================================================

// Form support (ordinal/currency) is read from each module's real exports
// via getExportedForms — see main(), which passes a `forms` map down.

// ============================================================================
// Options Extraction
// ============================================================================

// Option names, types, descriptions and defaults are extracted by
// ./lib/options-index.js — shared with the GitHub Pages manifest generator so
// the docs table and the demo's options panel render the same data.

/** @typedef {import('./lib/options-index.js').OptionInfo} OptionInfo */

// code -> (functionName -> OptionInfo[]); populated by buildOptionsIndex() in
// main() before any markdown is generated.
let optionsIndex = new Map()

/**
 * Look up the options for one form of one language from the prebuilt index.
 *
 * @param {string} code Language code
 * @param {string} functionName Function to get options for
 * @returns {OptionInfo[]} Array of option info objects
 */
function getOptionsForFunction(code, functionName) {
  return optionsIndex.get(code)?.get(functionName) ?? []
}

/**
 * Check if a language has cardinal options.
 *
 * @param {string} code Language code
 * @returns {boolean} True if language has cardinal options
 */
function hasCardinalOptions(code) {
  return getOptionsForFunction(code, 'toCardinal').length > 0
}

/**
 * Check if a language has ordinal options.
 *
 * @param {string} code Language code
 * @returns {boolean} True if language has ordinal options
 */
function hasOrdinalOptions(code) {
  return getOptionsForFunction(code, 'toOrdinal').length > 0
}

/**
 * Check if a language has currency options.
 *
 * @param {string} code Language code
 * @returns {boolean} True if language has currency options
 */
function hasCurrencyOptions(code) {
  return getOptionsForFunction(code, 'toCurrency').length > 0
}

// ============================================================================
// Markdown Generation
// ============================================================================

/**
 * Format type for display.
 *
 * @param {string} type JSDoc type
 * @returns {string} Formatted type
 */
function formatType(type) {
  // Convert ('masculine'|'feminine') to 'masculine' \| 'feminine'
  if (type.startsWith('(') && type.endsWith(')')) {
    return type.slice(1, -1).replace(/\|/g, ' \\| ')
  }
  return `\`${type}\``
}

/**
 * Collect options grouped by language.
 *
 * @param {string[]} codes Language codes
 * @returns {Array<{language: string, code: string, cardinalOptions: OptionInfo[], ordinalOptions: OptionInfo[], currencyOptions: OptionInfo[]}>}
 */
function collectOptionsByLanguage(codes) {
  const result = []

  for (const code of codes) {
    const cardinalOptions = getOptionsForFunction(code, 'toCardinal')
    const ordinalOptions = getOptionsForFunction(code, 'toOrdinal')
    const currencyOptions = getOptionsForFunction(code, 'toCurrency')

    if (cardinalOptions.length > 0 || ordinalOptions.length > 0 || currencyOptions.length > 0) {
      result.push({
        language: getDisplayName(code),
        code,
        cardinalOptions,
        ordinalOptions,
        currencyOptions,
      })
    }
  }

  // Sort by language name
  return result.sort((a, b) => compareText(a.language, b.language))
}

/**
 * Generate a GitHub-compatible heading anchor from a language name and code.
 *
 * @param {string} language Display name
 * @param {string} code Language code
 * @returns {string} Anchor string (without #)
 */
function getAnchor(language, code) {
  // Match GitHub's heading anchor algorithm:
  // lowercase, keep alphanumeric/unicode/hyphens/spaces, spaces to hyphens
  return `${language} (${code})`
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
}

/**
 * Format options as a compact markdown table.
 *
 * @param {OptionInfo[]} options Array of option info
 * @returns {string} Markdown table
 */
function formatOptionsTable(options) {
  const lines = [
    '|Option|Form|Type|Default|Description|',
    '|------|----|----|-------|-----------|',
  ]
  for (const opt of options) {
    const defaultStr = opt.defaultValue ? `\`${opt.defaultValue}\`` : '—'
    lines.push(`|\`${opt.name}\`|${opt.form}|${formatType(opt.type)}|${defaultStr}|${opt.description}|`)
  }
  return lines.join('\n')
}

/**
 * Group canonical (non-alias) codes by BCP 47 primary language subtag, e.g.
 * en-US/en-CA/... all group under "en", zh-Hans-CN/zh-Hant-TW under "zh".
 * This is what "language" means for the headline count and the family
 * table below — a regional/script variant isn't counted as its own
 * language (see docs/bare-tag-aliases.md).
 *
 * @param {string[]} codes Canonical (non-alias) codes
 * @returns {Map<string, string[]>} Primary subtag -> sorted variant codes
 */
function groupByFamily(codes) {
  const families = new Map()
  for (const code of codes) {
    const primary = code.split('-')[0]
    if (!families.has(primary)) families.set(primary, [])
    families.get(primary).push(code)
  }
  for (const variants of families.values()) variants.sort(compareText)
  return families
}

/**
 * Format the family-level summary table — one row per language family, the
 * primary place a reader sees "how many languages" n2words supports. A
 * family's `Entry point` is its bare-tag alias when one exists (see
 * docs/bare-tag-aliases.md for why some families don't get one — script or
 * core numbering grammar genuinely diverges between their variants);
 * `Variants` links each actual regional/script code to its detail section
 * further down. An alias code (e.g. `en`) is always the same string as its
 * family's primary subtag by construction, so `aliases.get(primary)` finds
 * a family's alias directly with no extra lookup table.
 *
 * @param {Map<string, string[]>} families Primary subtag -> variant codes
 * @param {Map<string, string>} aliases Alias code -> target code
 * @param {Map<string, string>} optionAnchors Code -> anchor (only entries with options)
 * @param {(code: string) => string} displayName Code -> human-readable name
 * @returns {string} Markdown table
 */
function formatFamilyTable(families, aliases, optionAnchors, displayName) {
  const lines = [
    '|Entry point|Language|Variants|',
    '|-----------|--------|--------|',
  ]
  // `label` is the visible code text; `anchorCode` is whose anchor it links
  // to — for the entry-point cell these differ (the bare alias's own code
  // has no detail section of its own; it links to its target's).
  const ref = (label, anchorCode = label) => {
    const anchor = optionAnchors.get(anchorCode)
    return anchor ? `[\`${label}\`](#${anchor})` : `\`${label}\``
  }
  const sortedPrimaries = [...families.keys()].sort((a, b) => compareText(displayName(a), displayName(b)))
  for (const primary of sortedPrimaries) {
    const variants = families.get(primary)
    const entryTarget = aliases.get(primary)
    const entryCell = entryTarget ? ref(primary, entryTarget) : '—'
    // `(default)` only means something when there's more than one variant to
    // be the default *among* — marking the sole variant of a single-variant
    // family would contradict the note printed under the table.
    const markDefault = variants.length > 1
    const variantCells = variants.map(v => markDefault && v === entryTarget ? `${ref(v)} (default)` : ref(v))
    lines.push(`|${entryCell}|${displayName(primary)}|${variantCells.join(', ')}|`)
  }
  return lines.join('\n')
}

/**
 * Format the currency coverage table — the cross-language view of the
 * currency matrix.
 *
 * `src/utils/currency-vocab.js` is keyed by language, one named export each,
 * because keying it by currency would defeat per-language tree-shaking
 * (docs/currency-vocab.md explains the bundling constraint in full). That
 * shape is right for the build and useless for answering "which languages can
 * name EUR?", which is only visible by reading every export. This table is
 * that missing view, generated so it can't drift from the data.
 *
 * Built from each language's exported `currencyValues.currency` enum rather
 * than from the vocab module: the enum is what a caller can actually pass, and
 * currency-vocab-contract.test.js already pins the enum and the vocab entries
 * to each other, so reading either gives the same answer.
 *
 * @param {string[]} codes Canonical (non-alias) language codes
 * @param {Map<string, Record<string, any>>} mods Code -> module namespace
 * @param {Map<string, string[]>} families Primary subtag -> variant codes (see groupByFamily)
 * @param {Map<string, string>} aliases Alias code -> target code
 * @returns {{table: string, currencyCount: number, pairCount: number}} Table plus its headline counts
 */
function formatCurrencyCoverage(codes, mods, families, aliases) {
  // ISO code -> languages that name it, split by whether it's their own
  // default. The split is the interesting part: the `default` column is
  // essentially "this language's home currency", while `also` is the
  // cross-currency capability the matrix exists to enable.
  const byCurrency = new Map()
  let pairCount = 0

  for (const code of codes) {
    const mod = mods.get(code)
    const declared = mod.currencyValues?.currency
    if (declared === undefined) continue
    const ownDefault = mod.currencyDefaults?.currency

    for (const iso of declared) {
      if (!byCurrency.has(iso)) byCurrency.set(iso, { isDefault: [], alsoNamed: [] })
      byCurrency.get(iso)[iso === ownDefault ? 'isDefault' : 'alsoNamed'].push(code)
      pairCount++
    }
  }

  // Collapse a family's contribution to the bare primary subtag whenever
  // *every* one of its variants reaches this currency, whether as the
  // default holder or an opt-in namer — a family-wide fact reads better as
  // one row than as N repeats of the same fact. This fires reliably for a
  // family sharing one currency-vocab language export (en, es, fr, ...): a
  // locale profile shares its base's currencyValues verbatim (see
  // docs/language-layers.md), so those variants always reach a currency
  // together or not at all. It can also fire by coincidence for a family
  // that keeps separate exports per variant (pt-BR and pt-PT each choosing,
  // independently, to know the same currency) — the collapsed claim is
  // still exactly true either way, just not structurally guaranteed to stay
  // true the next time either export changes. A family that only partially
  // reaches a currency is left listed individually — collapsing that case
  // would be the actual information loss this rule exists to avoid.
  //
  // The gate is `aliases.has(primary)`, not the family's variant count: the
  // collapsed cell has to name something a reader can actually import. That
  // cuts both ways. A single-variant family (ar, de, ja, ...) always has a
  // bare-tag alias — `bare-tag-contract.test.js` requires one — so `ar` is
  // both importable and the documented primary entry point, and printing
  // `ar-SA` there would point past the alias for no reason. Conversely, the
  // four families that deliberately have *no* alias (zh, pt, sr, am — see
  // docs/bare-tag-aliases.md) must never collapse, however many of their
  // variants reach a currency: `n2words/pt` resolves to a file that does not
  // exist.
  const collapseFamilies = (list, isoDefaultCodes) => {
    const byFamily = new Map()
    const rest = []
    for (const code of list) {
      const primary = code.split('-')[0]
      if (aliases.has(primary)) {
        if (!byFamily.has(primary)) byFamily.set(primary, [])
        byFamily.get(primary).push(code)
      }
      else {
        rest.push(code)
      }
    }
    const collapsed = [...rest]
    for (const [primary, familyCodesInList] of byFamily) {
      const wholeFamily = families.get(primary)
      const reachingCount = familyCodesInList.length + wholeFamily.filter(c => isoDefaultCodes.includes(c)).length
      if (reachingCount === wholeFamily.length) {
        collapsed.push(primary)
      }
      else {
        collapsed.push(...familyCodesInList)
      }
    }
    return collapsed.sort(compareText)
  }

  // Most widely-known currencies first: that ordering puts the genuinely
  // shared entries at the top and the single-language long tail at the
  // bottom, which is what makes the gaps legible at a glance.
  const sorted = [...byCurrency.entries()].sort(([isoA, a], [isoB, b]) => {
    const total = entry => entry.isDefault.length + entry.alsoNamed.length
    return total(b) - total(a) || compareText(isoA, isoB)
  })

  const lines = [
    '|Currency|Default for|Also names it|',
    '|--------|-----------|-------------|',
  ]
  const cell = list => list.length > 0 ? list.map(c => `\`${c}\``).join(', ') : '—'
  for (const [iso, { isDefault, alsoNamed }] of sorted) {
    const alsoCollapsed = collapseFamilies(alsoNamed, isDefault)
    lines.push(`|\`${iso}\`|${cell(isDefault)}|${cell(alsoCollapsed)}|`)
  }

  return { table: lines.join('\n'), currencyCount: byCurrency.size, pairCount }
}

/**
 * Generate the LANGUAGES.md content.
 *
 * @param {string[]} codes Array of canonical (non-alias) language codes
 * @param {Map<string, Set<string>>} forms Code -> set of exported forms
 * @param {Map<string, Record<string, bigint|null|undefined>>} mods Code -> module namespace (for the *Max range exports)
 * @param {Map<string, string>} aliases Alias code -> target code
 * @returns {string} Markdown content
 */
function generateMarkdown(codes, forms, mods, aliases) {
  const hasCardinal = code => forms.get(code).has('cardinal')
  const hasOrdinal = code => forms.get(code).has('ordinal')
  const hasCurrency = code => forms.get(code).has('currency')

  // "Language" means BCP 47 primary subtag, not regional/script variant —
  // en-US/en-CA/... are one language (English) with 16 variants, not 16
  // languages. See docs/bare-tag-aliases.md.
  const families = groupByFamily(codes)
  const familyCount = families.size
  const variantCount = codes.length
  const bareTagFamilyCount = aliases.size
  const noEntryPointFamilyCount = familyCount - bareTagFamilyCount

  const cardinalCount = codes.filter(hasCardinal).length
  const codesWithOrdinal = codes.filter(hasOrdinal)
  const ordinalCount = codesWithOrdinal.length
  const codesWithCurrency = codes.filter(hasCurrency)
  const currencyCount = codesWithCurrency.length
  const optionsByLang = collectOptionsByLanguage(codes)
  const optionsCount = optionsByLang.length
  const currencyCoverage = formatCurrencyCoverage(codes, mods, families, aliases)

  // Build a set of codes that have options for quick anchor lookup
  const optionAnchors = new Map()
  for (const lang of optionsByLang) {
    optionAnchors.set(lang.code, getAnchor(lang.language, lang.code))
  }

  const langRows = codes.map((code) => {
    const name = getDisplayName(code)
    const anchor = optionAnchors.get(code)
    const mod = mods.get(code)

    // Each form column shows that form's ceiling — the largest value it converts,
    // or `∞` when unbounded. A trailing * links to the language's options. Mirrors
    // checkMax: `10^N - 1` only when the ceiling is an exact power of ten, else the
    // raw `max - 1`. A missing *Max for an exported form is a contract violation,
    // so fail loudly rather than paper over it with a check mark.
    const cell = (max, hasOpts, form) => {
      let range
      if (max === null) {
        range = '∞'
      }
      else if (typeof max === 'bigint') {
        const exponent = max.toString().length - 1
        range = max === 10n ** BigInt(exponent) ? `10^${exponent} - 1` : `${max - 1n}`
      }
      else {
        throw new Error(`${code} exports ${form} but not ${form}Max — every form must declare its ceiling`)
      }
      return hasOpts ? `${range} [*](#${anchor})` : range
    }

    const cardinalCol = hasCardinal(code) ? cell(mod.cardinalMax, hasCardinalOptions(code), 'cardinal') : ''
    const ordinalCol = hasOrdinal(code) ? cell(mod.ordinalMax, hasOrdinalOptions(code), 'ordinal') : ''
    const currencyCol = hasCurrency(code) ? cell(mod.currencyMax, hasCurrencyOptions(code), 'currency') : ''

    return `|\`${code}\`|${name}|${cardinalCol}|${ordinalCol}|${currencyCol}|`
  })

  // Generate per-language options sections with compact tables
  const optionSections = optionsByLang.map((lang) => {
    const allOptions = [
      ...lang.cardinalOptions,
      ...lang.ordinalOptions,
      ...lang.currencyOptions,
    ]

    return `### ${lang.language} (\`${lang.code}\`)\n\n${formatOptionsTable(allOptions)}`
  })

  return `# Supported Languages

> **Auto-generated** — Do not edit manually. Run \`npm run docs:languages\` to update.

n2words supports **${familyCount} languages** (${variantCount} regional/script variants total):
${cardinalCount} variants with cardinal support, ${ordinalCount} variants with ordinal support, ${currencyCount} variants
with currency support.

${bareTagFamilyCount} languages have a **bare-tag entry point** that resolves without a region
subtag (e.g. \`n2words/de\`) — this is the primary, recommended way to import
them. The other ${noEntryPointFamilyCount} require picking a specific variant explicitly, because
their variants genuinely diverge in script or core numbering grammar, not
just vocabulary — see [docs/bare-tag-aliases.md](docs/bare-tag-aliases.md).

Language codes follow [IETF BCP 47](https://tools.ietf.org/html/bcp47) standards.

## Languages

${formatFamilyTable(families, aliases, optionAnchors, getDisplayName)}

\`Entry point\` is \`—\` for the ${noEntryPointFamilyCount} languages with no safe default variant.
Where a family has more than one variant, \`(default)\` marks the one its
entry point resolves to.

## Usage

\`\`\`js
// Most languages: import via their bare-tag entry point
import { toCardinal, toOrdinal, toCurrency } from 'n2words/de'

toCardinal(42)  // 'zweiundvierzig'
toOrdinal(42)   // 'zweiundvierzigste' (if supported)

// A bare tag names a language, not a country, so name the currency
toCurrency(42.50, { currency: 'EUR' })  // 'zweiundvierzig Euro und fünfzig Cent' (if supported)

// Need a specific regional/script variant, or one of the ${noEntryPointFamilyCount} languages with
// no single default? Import the full BCP 47 code instead
import { toCardinal as gb } from 'n2words/en-GB'

gb(101)  // 'one hundred and one'
\`\`\`

### Import Paths

Bare-tag entry points (\`n2words/de\`, \`n2words/en\`, ...) resolve without a region
subtag for every language with a linked \`Entry point\` above. Full BCP 47 codes
always work too (\`n2words/en-GB\`, \`n2words/fr-BE\`, ...), and are required for
the ${noEntryPointFamilyCount} languages with no entry point (\`—\` above) — e.g. \`n2words/pt-BR\`,
\`n2words/zh-Hans-CN\`.

## All Regional Variants

Per-variant detail — the largest value each form converts, and per-variant
options where declared. Grouped by language above; this is the flat
reference.

|Code|Language|Cardinal|Ordinal|Currency|
|----|--------|:------:|:-----:|:------:|
${langRows.join('\n')}

Each form column shows the largest value it converts (\`10^N - 1\`), \`∞\` when unbounded, or blank when the form isn't supported.

\\* Has options — click to jump to that language's options.

## Currency Coverage

Which languages can name which currency. ${currencyCount} variants name ${currencyCoverage.currencyCount} distinct
ISO 4217 currencies, across ${currencyCoverage.pairCount} language/currency pairs.

A language always names its own default currency; anything in the third column
is opt-in via the \`currency\` option:

\`\`\`js
import { toCurrency } from 'n2words/pt-BR'

toCurrency(42.50)                       // 'quarenta e dois reais e cinquenta centavos' (BRL, the default)
toCurrency(42, { currency: 'JPY' })     // 'quarenta e dois ienes'
toCurrency(42.50, { currency: 'JPY' })  // RangeError — the yen has no minor unit
\`\`\`

Passing a currency a language has no words for throws \`RangeError\` rather than
guessing — each language's accepted set is its \`currencyValues.currency\` export,
also listed per language under [Language Options](#language-options).

${currencyCoverage.table}

To teach a language a new currency, add its word forms to that language's export
in [\`src/utils/currency-vocab.js\`](src/utils/currency-vocab.js) — see
[docs/currency-vocab.md](docs/currency-vocab.md) for the word-form conventions
(the arrays are per-language plural forms, not a fixed singular/plural pair).

## Language Options

${optionsCount} variants support options via a second parameter. Options are passed as an object:

\`\`\`js
toCardinal(value, { optionName: value })
toOrdinal(value, { optionName: value })
toCurrency(value, { optionName: value })
\`\`\`

Every option belongs to exactly one form — the **Form** column below says which. Passing an
option to a form that doesn't declare it throws \`TypeError\`, so \`currency\` is accepted by
\`toCurrency\` only, never by \`toCardinal\` or \`toOrdinal\`. Where the same name appears
twice for a language (\`and\` on \`en-US\`, say), the two are independent options with their
own defaults.

${optionSections.join('\n\n')}
`
}

// ============================================================================
// Main
// ============================================================================

/**
 * @param {{ check: boolean }} options `check`: compare instead of writing
 */
async function main({ check }) {
  const allCodes = getLanguageCodes()
  const allMods = new Map(
    await Promise.all(allCodes.map(async code => [code, await import(`../src/${code}.js`)])),
  )

  // Bare-tag alias files (aliasOf exported) are re-exports, not their own
  // language: excluded from the variant table/count/options so they can't
  // inflate "n2words supports N languages", and surfaced instead via the
  // family table's Entry point column (see formatFamilyTable).
  const codes = allCodes.filter(code => allMods.get(code).aliasOf === undefined)
  const aliases = new Map(
    allCodes
      .filter(code => allMods.get(code).aliasOf !== undefined)
      .map(code => [code, allMods.get(code).aliasOf]),
  )
  const mods = new Map(codes.map(code => [code, allMods.get(code)]))

  const forms = new Map(
    await Promise.all(codes.map(async code => [code, await getExportedForms(code)])),
  )
  optionsIndex = buildOptionsIndex(codes, mods)
  const markdown = generateMarkdown(codes, forms, mods, aliases)

  const profiles = codes.filter(code => mods.get(code).variantOf !== undefined).length
  const counts = {
    languages: groupByFamily(codes).size,
    variants: codes.length,
    implementations: codes.length - profiles,
    profiles,
    aliases: aliases.size,
  }

  if (check) {
    checkCommitted(markdown)
    reportHandCounts(syncHandCounts(counts, { write: false }))
    return
  }

  writeFileSync('./LANGUAGES.md', markdown)
  console.log(`✓ Generated LANGUAGES.md (${counts.languages} languages, ${counts.variants} variants, ${counts.aliases} bare-tag entry points)`)
  reportHandCounts(syncHandCounts(counts, { write: true }))
}

/**
 * Report the hand-written counts: in --check, every stale one; after a
 * write, the files it rewrote. Either way, an entry that no longer matches
 * its sentence fails, since its count can't be checked until it does.
 *
 * @param {{ stale: string[], unmatched: string[], updated: string[] }} result From syncHandCounts
 */
function reportHandCounts({ stale, unmatched, updated }) {
  if (updated.length > 0) {
    console.log(`✓ Updated the counts in ${updated.join(', ')}`)
  }
  else if (stale.length > 0) {
    console.error('✗ Hand-written counts are out of date with src/. Run `npm run docs:languages` and commit the result.')
    for (const line of stale) console.error(`    ${line}`)
    process.exitCode = 1
  }
  if (unmatched.length > 0) {
    console.error('✗ Each entry in scripts/lib/hand-counts.js must match its sentence exactly once. Update these to the current wording:')
    for (const line of unmatched) console.error(`    ${line}`)
    process.exitCode = 1
  }
  if (stale.length === 0 && unmatched.length === 0) {
    console.log(`✓ The ${HAND_COUNTS.length} sentences with hand-written counts match src/`)
  }
}

/**
 * Compare the committed LANGUAGES.md with freshly generated content, and
 * fail naming the first line that differs.
 *
 * @param {string} markdown Generated content
 */
function checkCommitted(markdown) {
  const committed = readFileSync('./LANGUAGES.md', 'utf8')
  if (committed === markdown) {
    console.log('✓ LANGUAGES.md matches src/')
    return
  }
  const want = markdown.split('\n')
  const have = committed.split('\n')
  let line = 0
  while (line < want.length && want[line] === have[line]) line++
  console.error('✗ LANGUAGES.md is out of date with src/. Run `npm run docs:languages` and commit the result.')
  console.error(`  First difference, line ${line + 1}:`)
  console.error(`    committed: ${have[line] ?? '(end of file)'}`)
  console.error(`    generated: ${want[line] ?? '(end of file)'}`)
  process.exitCode = 1
}

const { values } = parseArgs({ options: { check: { type: 'boolean', default: false } } })

main(values)
