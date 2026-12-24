/**
 * Language Scaffolding Tool
 *
 * Generates boilerplate code for adding a new language to n2words.
 * Supports scaffolding multiple conversion forms (cardinal, ordinal, currency).
 *
 * Usage:
 *   npm run lang:add -- [language-code] [options]
 *
 * The `--` separates npm's own args from the script's. It is required
 * whenever you pass a flag (--cardinal etc.); without it npm swallows
 * the flag and warns. Use it in every invocation for consistency.
 *
 * Options:
 *   --cardinal    Scaffold cardinal number support
 *   --ordinal     Scaffold ordinal number support
 *   --currency    Scaffold currency support
 *
 * If no code provided, prompts interactively.
 * If no form options provided, prompts for form selection.
 *
 * Examples:
 *   npm run lang:add                                 # Fully interactive
 *   npm run lang:add -- ko-KR                        # Prompts for forms
 *   npm run lang:add -- ko-KR --cardinal             # Cardinal only
 *   npm run lang:add -- ko-KR --ordinal              # Ordinal only
 *   npm run lang:add -- ko-KR --currency             # Currency only
 *   npm run lang:add -- ko-KR --cardinal --ordinal   # Multiple forms
 */

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as readline from 'node:readline/promises'
import chalk from 'chalk'
import { getExportedForms, MIN_TEST_CASES_PER_FORM } from '../test/helpers/language-helpers.js'
import { getCanonicalCode, getLanguageName, isValidLanguageCode, normalizeCode } from '../test/helpers/language-naming.js'

// ============================================================================
// CLI Argument Parsing
// ============================================================================

/**
 * Parse CLI arguments. An unrecognized flag or a second language code is
 * reported rather than skipped: skipping a mistyped `--ordinals` would
 * scaffold fewer forms than were asked for, with no sign anything was lost.
 *
 * @param {string[]} args Command line arguments
 * @returns {{code: string|null, forms: Set<string>, help: boolean, errors: string[]}}
 */
function parseArgs(args) {
  const result = {
    code: null,
    forms: new Set(),
    help: false,
    errors: [],
  }
  const codes = []

  for (const arg of args) {
    if (arg === '--help' || arg === '-h') {
      result.help = true
    }
    else if (arg === '--cardinal') {
      result.forms.add('cardinal')
    }
    else if (arg === '--ordinal') {
      result.forms.add('ordinal')
    }
    else if (arg === '--currency') {
      result.forms.add('currency')
    }
    else if (arg.startsWith('-')) {
      result.errors.push(`Unknown option: ${arg}`)
    }
    else {
      codes.push(arg)
    }
  }

  if (codes.length > 1) {
    result.errors.push(`Expected one language code, got ${codes.length}: ${codes.join(', ')}`)
  }
  result.code = codes[0] ?? null

  return result
}

// ============================================================================
// Interactive Prompts
// ============================================================================

/**
 * Prompt user for language code.
 *
 * @returns {Promise<string|null>} Language code from user, or null if cancelled
 */
async function promptForLanguageCode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  try {
    console.log(chalk.cyan('\nEnter a BCP 47 language code'))
    console.log(chalk.gray('Examples: ko-KR, zh-Hans-CN, pt-BR, sr-Latn-RS\n'))

    const code = await rl.question(chalk.cyan('Language code: '))
    const trimmed = code.trim()

    if (!trimmed) {
      console.log(chalk.red('\nNo code provided. Aborting.'))
      return null
    }

    return trimmed
  }
  finally {
    rl.close()
  }
}

/**
 * Prompt user for the language's own name (no region) when CLDR doesn't know it.
 *
 * @param {string} code Language code
 * @returns {Promise<string|null>} Language name from user, or null if cancelled
 */
async function promptForLanguageName(code) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  try {
    console.log(chalk.yellow(`\nNote: "${code}" is not in CLDR (language name unknown)`))
    console.log(chalk.gray('Valid BCP 47 codes may not be in Unicode CLDR (e.g., hbo = Biblical Hebrew)'))

    const name = await rl.question(chalk.cyan('\nEnter the language name, without the region (e.g. Biblical Hebrew): '))
    if (!name.trim()) {
      console.log(chalk.red('\nNo name provided. Aborting.'))
      return null
    }

    return name.trim()
  }
  finally {
    rl.close()
  }
}

/**
 * Prompt user to select which forms to scaffold.
 *
 * @param {Set<string>} existingForms Forms already implemented
 * @returns {Promise<Set<string>>} Selected forms
 */
async function promptForForms(existingForms) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  const availableForms = ['cardinal', 'ordinal', 'currency'].filter(f => !existingForms.has(f))

  if (availableForms.length === 0) {
    console.log(chalk.yellow('\nAll forms are already implemented for this language.'))
    return new Set()
  }

  try {
    console.log(chalk.cyan('\nWhich forms do you want to scaffold?'))
    console.log(chalk.gray('Enter comma-separated numbers (e.g., 1,2) or press Enter for all\n'))

    availableForms.forEach((form, i) => {
      console.log(chalk.white(`  ${i + 1}. ${form} (to${form.charAt(0).toUpperCase() + form.slice(1)})`))
    })

    const answer = await rl.question(chalk.cyan('\nSelection: '))

    if (!answer.trim()) {
      // Default: all available forms
      return new Set(availableForms)
    }

    const indices = answer.split(',').map(s => parseInt(s.trim(), 10) - 1)
    const selectedForms = new Set()

    for (const idx of indices) {
      if (idx >= 0 && idx < availableForms.length) {
        selectedForms.add(availableForms[idx])
      }
    }

    if (selectedForms.size === 0) {
      console.log(chalk.red('\nNo valid selection. Aborting.'))
      return new Set()
    }

    return selectedForms
  }
  finally {
    rl.close()
  }
}

/**
 * A variant's display name for a language CLDR doesn't know, in CLDR's own
 * pattern: the language, then its script and region in parentheses, as in
 * "Serbian (Latin, Serbia)" or the "Biblical Hebrew (Israel)" override.
 *
 * @param {string} code BCP 47 code (e.g. 'hbo-IL')
 * @param {string} language The language's name (e.g. 'Biblical Hebrew')
 * @returns {string} e.g. 'Biblical Hebrew (Israel)'
 */
function variantName(code, language) {
  const { script, region } = new Intl.Locale(code)
  const subtags = [
    script && new Intl.DisplayNames(['en'], { type: 'script' }).of(script),
    region && new Intl.DisplayNames(['en'], { type: 'region' }).of(region),
  ].filter(Boolean)
  return subtags.length > 0 ? `${language} (${subtags.join(', ')})` : language
}

// ============================================================================
// Template Generators
// ============================================================================

/**
 * Generate cardinal function template.
 *
 * @param {string} code Language code
 * @returns {string} Function template
 */
function generateCardinalFunction(code) {
  return `/**
 * Converts a numeric value to cardinal words.
 * @param {number | string | bigint} value - The numeric value to convert
 */
function toCardinal(value) {
  const { integerPart, decimalPart } = parseCardinalValue(value)
  checkMax(integerPart, cardinalMax, decimalPart) // drop decimalPart if decimals are spelled digit-by-digit

  // parseCardinalValue also returns isNegative — apply it when you build the words.
  // TODO: build the words from integerPart (bigint), the sign, and decimalPart
  throw new Error('${code} cardinal not yet implemented')
}`
}

/**
 * Generate ordinal function template.
 *
 * @param {string} code Language code
 * @returns {string} Function template
 */
function generateOrdinalFunction(code) {
  return `/**
 * Converts a positive integer to ordinal words.
 * @param {number | string | bigint} value - Positive integer to convert
 * @throws {RangeError} If value is not a positive integer
 */
function toOrdinal(value) {
  const integerPart = parseOrdinalValue(value)
  checkMax(integerPart, ordinalMax)

  // TODO: build and return the ordinal words for integerPart (positive integers only)
  throw new Error('${code} ordinal not yet implemented')
}`
}

/**
 * Generate currency function template.
 *
 * @param {string} code Language code
 * @returns {string} Function template
 */
function generateCurrencyFunction(code) {
  return `/**
 * Converts a numeric value to currency words.
 * @param {number | string | bigint} value - The currency amount to convert
 */
function toCurrency(value) {
  const { dollars } = parseCurrencyValue(value)
  checkMax(dollars, currencyMax)

  // parseCurrencyValue also returns isNegative and cents — use them when you build the words.
  // TODO: build the words from dollars (bigint) and cents, applying the sign
  // TODO: take the major/minor unit names from this language's export in
  //       src/utils/currency-vocab.js, adding one if it has none — currency
  //       words live there, not in this file (see docs/currency-vocab.md)
  // TODO: if this form takes options (e.g. an "and" joiner), declare the options
  //       contract — typedef + <form>Defaults export + resolveOptions — per
  //       CLAUDE.md's Options Pattern; the gate fails an undeclared options param.
  throw new Error('${code} currency not yet implemented')
}`
}

const FORM_ORDER = ['cardinal', 'ordinal', 'currency']

/**
 * Placeholder `*Max` declaration for a form — the smallest value it refuses.
 * Scaffolds to `UNBOUNDED` (no ceiling) so the form runs until the author derives
 * a real one from the scale table.
 *
 * @param {string} form Form name ('cardinal' | 'ordinal' | 'currency')
 * @returns {string} `export const <form>Max = UNBOUNDED`
 */
function generateMaxExport(form) {
  return `export const ${form}Max = UNBOUNDED`
}

const MAX_TODO_COMMENT = `// TODO: set each form's ceiling — the smallest value it refuses. Use a scale.js
// helper (western / myriad / indian / longScale / bounded) derived from your scale
// table, or keep UNBOUNDED for a recursive/compounding speller. The range gate
// (test/range-contract.test.js) verifies whatever you declare — see docs/range-contract.md.`

/**
 * The grouped `*Max` declaration block, with a TODO pointing at the scale.js
 * helpers. The comment is skipped when the target file already carries it
 * (adding a second form shouldn't duplicate the guidance).
 *
 * @param {Set<string>} forms Forms to include
 * @param {boolean} [withComment] Include the TODO comment (default true)
 * @returns {string} Comment + one export per scaffolded form
 */
function generateMaxExportsBlock(forms, withComment = true) {
  const exports = FORM_ORDER.filter(f => forms.has(f)).map(generateMaxExport)
  return withComment ? `${MAX_TODO_COMMENT}\n${exports.join('\n')}` : exports.join('\n')
}

/**
 * Generate language implementation file.
 *
 * @param {string} code Language code
 * @param {string} name Language name
 * @param {Set<string>} forms Forms to include
 * @returns {string} File content
 */
function generateLanguageFile(code, name, forms) {
  const hasCardinal = forms.has('cardinal')
  const hasOrdinal = forms.has('ordinal')
  const hasCurrency = forms.has('currency')

  const importLines = []
  importLines.push('import { checkMax } from \'./utils/check-max.js\'')
  if (hasCardinal) {
    importLines.push('import { parseCardinalValue } from \'./utils/parse-cardinal.js\'')
  }
  if (hasCurrency) {
    importLines.push('import { parseCurrencyValue } from \'./utils/parse-currency.js\'')
  }
  if (hasOrdinal) {
    importLines.push('import { parseOrdinalValue } from \'./utils/parse-ordinal.js\'')
  }
  importLines.push('import { UNBOUNDED } from \'./utils/scale.js\'')
  const imports = importLines.join('\n')

  const header = `// TODO: Implement number-to-words conversion for ${name} (${code})
//
// Reference implementations by pattern:
//   Western scale: src/en-US.js, de-DE.js, fr-FR.js
//   South Asian:   src/hi-IN.js, bn-BD.js
//   East Asian:    src/ja-JP.js, ko-KR.js, zh-Hans-CN.js
//   Slavic:        src/ru-RU.js, pl-PL.js, uk-UA.js`

  const functions = []
  if (hasCardinal) functions.push(generateCardinalFunction(code))
  if (hasOrdinal) functions.push(generateOrdinalFunction(code))
  if (hasCurrency) functions.push(generateCurrencyFunction(code))

  const exports = []
  if (hasCardinal) exports.push('toCardinal')
  if (hasOrdinal) exports.push('toOrdinal')
  if (hasCurrency) exports.push('toCurrency')

  return `${imports}

${header}

${generateMaxExportsBlock(forms)}

${functions.join('\n\n')}

export { ${exports.join(', ')} }
`
}

/**
 * Generate test fixture file content.
 *
 * @param {string} code Language code
 * @param {string} name Language name
 * @param {Set<string>} forms Forms to include
 * @returns {string} File content
 */
function generateTestFixture(code, name, forms) {
  const exports = []

  if (forms.has('cardinal')) {
    exports.push(`/**
 * Cardinal number test cases for ${name} (${code})
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  // TODO: Add test cases
  // [0, 'zero'],
  // [1, 'one'],
  // [42, 'forty-two'],
]`)
  }

  if (forms.has('ordinal')) {
    exports.push(`/**
 * Ordinal number test cases for ${name} (${code})
 * Format: [input, expected_output]
 */
export const ordinal = [
  // TODO: Add test cases
  // [1, 'first'],
  // [2, 'second'],
  // [42, 'forty-second'],
]`)
  }

  if (forms.has('currency')) {
    exports.push(`/**
 * Currency test cases for ${name} (${code})
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // TODO: Add test cases
  // [0, 'zero dollars'],
  // [1, 'one dollar'],
  // [42.50, 'forty-two dollars and fifty cents'],
]`)
  }

  return exports.join('\n\n') + '\n'
}

/**
 * Create `path` with `content`, refusing to overwrite anything already there.
 *
 * The `wx` flag makes "does it exist?" and "write it" one atomic step, so a
 * file that appears after main()'s existence checks (e.g. while the user is
 * answering prompts, or from a concurrent run) fails loudly here instead of
 * being clobbered. Those checks stay, but only to choose a path and print a
 * friendly error early: this flag is what protects existing work.
 *
 * @param {string} path File to create
 * @param {string} content File contents
 * @returns {boolean} true if created, false if the file already existed
 */
function createFile(path, content) {
  try {
    writeFileSync(path, content, { flag: 'wx' })
    return true
  }
  catch (err) {
    if (/** @type {NodeJS.ErrnoException} */ (err).code === 'EEXIST') return false
    throw err
  }
}

/**
 * Whether `path` exists. Only for choosing what to do and failing early with
 * a clear message: it's a snapshot, so anything that writes a new file goes
 * through createFile, which re-checks atomically.
 *
 * @param {string} path Path to test
 * @returns {boolean} true if something exists at `path`
 */
function pathExists(path) {
  return existsSync(path)
}

/**
 * Existing canonical (non-alias) sibling variants sharing `code`'s BCP 47
 * primary subtag — e.g. for a new `de-AT`, an existing `de-DE` is a sibling.
 * Region/script variant codes always contain a hyphen after the primary
 * subtag, and a bare-tag alias file's code never does, so a prefix filter
 * cleanly finds siblings without needing to import anything.
 *
 * @param {string} primary BCP 47 primary language subtag (e.g. 'de')
 * @param {string} excludeCode Code to exclude from the results (the one just added)
 * @returns {string[]} Existing sibling variant codes
 */
function getSiblingVariants(primary, excludeCode) {
  return readdirSync('./src')
    .filter(f => f.endsWith('.js') && !f.startsWith('utils'))
    .map(f => f.replace('.js', ''))
    .filter(c => c !== excludeCode && c.startsWith(`${primary}-`))
}

/**
 * Generate a bare-tag alias file — the same thin `export *` re-export shape
 * as every other alias (src/en.js, src/de.js, ...). Only called when `code`
 * is the first (and so far only) variant in its family; see
 * docs/bare-tag-aliases.md for why a second variant doesn't get one
 * automatically.
 *
 * @param {string} primary BCP 47 primary language subtag (e.g. 'de')
 * @param {string} code The sole existing variant (e.g. 'de-DE')
 * @param {string} name Family display name (e.g. 'German')
 * @returns {string} File content
 */
function generateAliasFile(primary, code, name) {
  return `/**
 * ${name} (bare-tag alias)
 *
 * \`${primary}\` resolves to ${code}, currently the only ${name} variant this
 * package implements. This file exists purely so \`n2words/${primary}\` works
 * without requiring a region subtag; it is not a claim that ${code} speaks
 * for every ${name}-speaking region. See docs/bare-tag-aliases.md for the
 * full rationale and LANGUAGES.md for the complete family/variant table.
 *
 * A plain \`export *\` while ${code} names a single hardcoded currency. If it
 * ever gains a \`currency\` option, this file must stop forwarding
 * \`toCurrency\`/\`currencyDefaults\` and wrap them instead — a bare tag names a
 * language and has no country to take a default currency from. See
 * docs/bare-tag-aliases.md's "Bare tags carry no default currency" for the
 * shape to copy; test/bare-tag-contract.test.js fails until it's there.
 */

export * from './${code}.js'

export const aliasOf = '${code}'
`
}

// ============================================================================
// File Update Functions
// ============================================================================

// The braces' contents are captured with `[^}]*`, which crosses line breaks,
// so a list written one name per line is found the same as one on a single line.
const EXPORT_LIST = /export \{([^}]*)\}/
const SCALE_IMPORT = /import \{([^}]*)\} from '\.\/utils\/scale\.js'/

/**
 * The names in an import or export list's braces, however it is laid out.
 *
 * @param {string} list Text between the braces
 * @returns {string[]} Each name (with any `as` rename), trimmed, without blanks from a trailing comma
 */
function listedNames(list) {
  return list.split(',').map(s => s.trim()).filter(Boolean)
}

/**
 * Add new forms to an existing language file.
 *
 * @param {string} code Language code
 * @param {Set<string>} newForms Forms to add
 */
function addFormsToExistingFile(code, newForms) {
  const filePath = `./src/${code}.js`
  let content = readFileSync(filePath, 'utf-8')

  // Add new functions before the export statement
  const exportMatch = content.match(EXPORT_LIST)
  if (!exportMatch) {
    throw new Error(`Could not find export statement in ${filePath}`)
  }

  // Add missing imports. Each check looks for the import statement, not just
  // the name: the scaffolded TODO comments mention UNBOUNDED and scale.js, so
  // a bare text search would count a comment as an import.
  const importsFrom = module => content.includes(`from './utils/${module}'`)
  const newImports = []
  if (newForms.has('cardinal') && !importsFrom('parse-cardinal.js')) {
    newImports.push('import { parseCardinalValue } from \'./utils/parse-cardinal.js\'')
  }
  if (newForms.has('ordinal') && !importsFrom('parse-ordinal.js')) {
    newImports.push('import { parseOrdinalValue } from \'./utils/parse-ordinal.js\'')
  }
  if (newForms.has('currency') && !importsFrom('parse-currency.js')) {
    newImports.push('import { parseCurrencyValue } from \'./utils/parse-currency.js\'')
  }
  // Every scaffolded guard needs checkMax; every placeholder ceiling needs
  // UNBOUNDED. checkMax is its own module; UNBOUNDED shares scale.js, so fold it
  // into an existing scale.js import when there is one instead of duplicating it.
  if (!importsFrom('check-max.js')) {
    newImports.push('import { checkMax } from \'./utils/check-max.js\'')
  }
  const scaleImport = content.match(SCALE_IMPORT)
  const scaleNames = scaleImport ? listedNames(scaleImport[1]) : []
  if (!scaleNames.includes('UNBOUNDED')) {
    if (scaleImport) {
      content = content.replace(scaleImport[0], `import { ${[...scaleNames, 'UNBOUNDED'].join(', ')} } from './utils/scale.js'`)
    }
    else {
      newImports.push('import { UNBOUNDED } from \'./utils/scale.js\'')
    }
  }

  if (newImports.length > 0) {
    // Insert above the first import. Whole lines placed before a statement are
    // safe however the existing imports are written, where finding the end of
    // the last one would mean parsing it: an import can span several lines.
    const firstImport = content.search(/^import\s/m)
    content = firstImport === -1
      ? newImports.join('\n') + '\n\n' + content
      : content.slice(0, firstImport) + newImports.join('\n') + '\n' + content.slice(firstImport)
  }

  const newFunctions = []
  const newExports = []

  if (newForms.has('cardinal')) {
    newFunctions.push(generateCardinalFunction(code))
    newExports.push('toCardinal')
  }

  if (newForms.has('ordinal')) {
    newFunctions.push(generateOrdinalFunction(code))
    newExports.push('toOrdinal')
  }

  if (newForms.has('currency')) {
    newFunctions.push(generateCurrencyFunction(code))
    newExports.push('toCurrency')
  }

  // Insert the new forms' *Max declarations + functions before the export
  // statement (re-find since content may have shifted).
  const updatedExportMatch = content.match(EXPORT_LIST)
  const insertPos = content.indexOf(updatedExportMatch[0])
  const needsTodoComment = !content.includes('TODO: set each form')
  const insertion = `${generateMaxExportsBlock(newForms, needsTodoComment)}\n\n${newFunctions.join('\n\n')}\n\n`
  content = content.slice(0, insertPos) + insertion + content.slice(insertPos)

  // Update export statement
  const allExports = [...listedNames(updatedExportMatch[1]), ...newExports]
  const newExportStatement = `export { ${allExports.join(', ')} }`
  content = content.replace(EXPORT_LIST, newExportStatement)

  writeFileSync(filePath, content)
}

/**
 * Add new forms to an existing fixture file.
 *
 * @param {string} code Language code
 * @param {string} name Language name
 * @param {Set<string>} newForms Forms to add
 */
function addFormsToExistingFixture(code, name, newForms) {
  const filePath = `./test/fixtures/${code}.js`
  let content = readFileSync(filePath, 'utf-8')

  const newExports = []

  if (newForms.has('cardinal')) {
    newExports.push(`
/**
 * Cardinal number test cases for ${name} (${code})
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  // TODO: Add test cases
  // [0, 'zero'],
  // [1, 'one'],
  // [42, 'forty-two'],
]`)
  }

  if (newForms.has('ordinal')) {
    newExports.push(`
/**
 * Ordinal number test cases for ${name} (${code})
 * Format: [input, expected_output]
 */
export const ordinal = [
  // TODO: Add test cases
  // [1, 'first'],
  // [2, 'second'],
  // [42, 'forty-second'],
]`)
  }

  if (newForms.has('currency')) {
    newExports.push(`
/**
 * Currency test cases for ${name} (${code})
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // TODO: Add test cases
  // [0, 'zero dollars'],
  // [1, 'one dollar'],
  // [42.50, 'forty-two dollars and fifty cents'],
]`)
  }

  content = content.trimEnd() + '\n' + newExports.join('\n') + '\n'
  writeFileSync(filePath, content)
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const { code: cliCode, forms: cliFlags, help, errors } = parseArgs(process.argv.slice(2))

  if (help) {
    console.log(chalk.cyan('Usage: npm run lang:add -- [language-code] [options]'))
    console.log()
    console.log(chalk.gray('The `--` separates npm args from the script. Required when passing'))
    console.log(chalk.gray('a flag; use it always for consistency.'))
    console.log()
    console.log(chalk.gray('Options:'))
    console.log(chalk.gray('  --cardinal    Scaffold cardinal number support'))
    console.log(chalk.gray('  --ordinal     Scaffold ordinal number support'))
    console.log(chalk.gray('  --currency    Scaffold currency support'))
    console.log()
    console.log(chalk.gray('If no code provided, prompts interactively.'))
    console.log(chalk.gray('If no form options provided, prompts for form selection.'))
    console.log()
    console.log(chalk.gray('Examples:'))
    console.log(chalk.gray('  npm run lang:add                                 # Fully interactive'))
    console.log(chalk.gray('  npm run lang:add -- ko-KR                        # Prompts for forms'))
    console.log(chalk.gray('  npm run lang:add -- ko-KR --cardinal             # Cardinal only'))
    console.log(chalk.gray('  npm run lang:add -- ko-KR --ordinal              # Ordinal only'))
    console.log(chalk.gray('  npm run lang:add -- ko-KR --currency             # Currency only'))
    console.log(chalk.gray('  npm run lang:add -- ko-KR --cardinal --ordinal   # Multiple forms'))
    return
  }

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(chalk.red(`Error: ${error}`))
    }
    console.log(chalk.gray('\nRun `npm run lang:add -- --help` to see the options.'))
    process.exitCode = 1
    return
  }

  // Get language code (from CLI or prompt)
  let code = cliCode
  if (!code) {
    code = await promptForLanguageCode()
    if (!code) {
      process.exitCode = 1
      return
    }
  }

  // Validate BCP 47 language code
  if (!isValidLanguageCode(code)) {
    console.error(chalk.red(`Error: Invalid BCP 47 language tag: ${code}`))
    console.log(chalk.gray('\nExamples: en-US, fr-FR, zh-Hans-CN, sr-Latn-RS, fr-BE'))
    process.exitCode = 1
    return
  }

  // Canonicalize the code (e.g. cy-gb -> cy-GB) so the filename, export
  // name, and import path all follow the project's BCP 47 convention.
  // Everything downstream uses `code`, so reassign it here.
  const canonical = getCanonicalCode(code)
  if (canonical && canonical !== code) {
    console.log(chalk.yellow(`Note: canonicalized "${code}" -> "${canonical}"`))
    code = canonical
  }

  const normalized = normalizeCode(code)
  const langFilePath = `./src/${code}.js`
  const fixtureFilePath = `./test/fixtures/${code}.js`

  // Bare (no region/script subtag) codes are reserved for auto-generated
  // bare-tag alias files (see docs/bare-tag-aliases.md) — a real
  // implementation always carries a region or script subtag. Without this,
  // a typo'd `lang:add -- de` would scaffold a full implementation at the
  // exact path the alias-completeness gate (test/bare-tag-contract.test.js)
  // expects to be a thin re-export.
  const langFileExists = pathExists(langFilePath)
  if (!langFileExists && !code.includes('-')) {
    console.error(chalk.red(`"${code}" has no region/script subtag — bare codes are reserved for bare-tag aliases.`))
    console.log(chalk.gray(`Scaffold a region/script-qualified variant instead (e.g. "${code}-XX"); its bare-tag alias is created automatically when it's the first ${code}-* variant.`))
    process.exitCode = 1
    return
  }

  // Check existing implementation (read from real exports, not source text).
  // "New language" means the FILE doesn't exist — never "the import returned no
  // forms": a work-in-progress file with a syntax error imports as zero forms,
  // and treating that as new would silently overwrite the contributor's work.
  const existingForms = await getExportedForms(code)
  const isNewLanguage = !langFileExists

  // A bare-tag alias (e.g. en.js re-exporting en-US.js, marked by its own
  // `aliasOf` export) has real forms via `export *`, so it would otherwise
  // pass every check below and get mutated by addFormsToExistingFile —
  // corrupting a two-line re-export file. Refuse and point at the real target.
  if (!isNewLanguage) {
    const existingMod = await import(`../src/${code}.js`).catch(() => undefined)
    if (existingMod?.aliasOf !== undefined) {
      console.error(chalk.red(`${langFilePath} is a bare-tag alias for ${existingMod.aliasOf}.js — edit src/${existingMod.aliasOf}.js directly, or pick a different code.`))
      process.exitCode = 1
      return
    }
  }

  if (!isNewLanguage && existingForms.size === 0) {
    console.error(chalk.red(`${langFilePath} exists but exports no working forms — likely a syntax error or unfinished file.`))
    console.error(chalk.gray('Refusing to overwrite it. Fix (or delete) the file, then re-run.'))
    process.exitCode = 1
    return
  }
  if (isNewLanguage && pathExists(fixtureFilePath)) {
    console.error(chalk.red(`${fixtureFilePath} exists but ${langFilePath} doesn't.`))
    console.error(chalk.gray('Refusing to overwrite the fixture. Move it aside (or delete it), then re-run.'))
    process.exitCode = 1
    return
  }

  // Determine which forms to scaffold
  let formsToScaffold
  if (cliFlags.size > 0) {
    // CLI flags provided - use them directly
    formsToScaffold = new Set([...cliFlags].filter(f => !existingForms.has(f)))
    if (formsToScaffold.size === 0) {
      console.log(chalk.yellow('\nAll requested forms are already implemented.'))
      return
    }
  }
  else {
    // Interactive mode
    formsToScaffold = await promptForForms(existingForms)
    if (formsToScaffold.size === 0) {
      return
    }
  }

  // Get language name — CLDR or the LANGUAGE_NAME_OVERRIDES in
  // test/helpers/language-naming.js; prompt only when neither knows it.
  let languageName = getLanguageName(code)
  /** @type {string|null} The language's name as entered, when CLDR doesn't know it */
  let enteredName = null

  if (languageName === null) {
    enteredName = await promptForLanguageName(code)
    if (enteredName === null) {
      process.exitCode = 1
      return
    }
    languageName = variantName(code, enteredName)
  }

  console.log(chalk.cyan(`\nAdding ${isNewLanguage ? 'language' : 'forms'}: ${languageName} (${code})`))
  console.log(chalk.gray(`Forms: ${[...formsToScaffold].join(', ')}`))
  console.log(chalk.gray(`Export name: ${normalized}`))

  if (isNewLanguage) {
    // Create new language file
    console.log(chalk.gray(`\nCreating ${langFilePath}...`))
    if (!createFile(langFilePath, generateLanguageFile(code, languageName, formsToScaffold))) {
      throw new Error(`${langFilePath} appeared while scaffolding — refusing to overwrite it. Re-run to add forms to it instead.`)
    }
    console.log(chalk.green('✓ Created language file'))

    // Create test fixture
    console.log(chalk.gray(`Creating ${fixtureFilePath}...`))
    mkdirSync('./test/fixtures', { recursive: true })
    if (!createFile(fixtureFilePath, generateTestFixture(code, languageName, formsToScaffold))) {
      throw new Error(`${fixtureFilePath} appeared while scaffolding — refusing to overwrite it. Move it aside (or delete it), then re-run.`)
    }
    console.log(chalk.green('✓ Created test fixture'))

    // Bare-tag alias: auto-scaffold one when this is the first variant in
    // its family (docs/bare-tag-aliases.md's completeness rule). A second+
    // variant is a human judgment call, not automated — see that doc.
    const primary = code.split('-')[0]
    const siblings = getSiblingVariants(primary, code)
    const aliasFilePath = `./src/${primary}.js`
    // No existence pre-check: createFile's atomic create *is* the check, and
    // an alias that already exists is simply left alone.
    const familyName = getLanguageName(primary) ?? enteredName ?? languageName
    if (siblings.length === 0 && createFile(aliasFilePath, generateAliasFile(primary, code, familyName))) {
      console.log(chalk.gray(`\nCreated ${aliasFilePath}`))
      writeFileSync(`./test/fixtures/${primary}.js`, `export * from './${code}.js'\n`)
      console.log(chalk.green(`✓ Created bare-tag alias: ${primary} -> ${code} (first ${primary}-* variant)`))
      if (formsToScaffold.has('currency')) {
        console.log(chalk.yellow(`Note: src/${primary}.js forwards toCurrency as-is, which is right while ${code} names one hardcoded currency.`))
        console.log(chalk.yellow('If you give it a `currency` option, wrap toCurrency in the alias so the bare tag requires an explicit currency — see docs/bare-tag-aliases.md.'))
      }
    }
    else if (siblings.length > 0) {
      console.log(chalk.yellow(`\nNote: ${primary}-* already has ${siblings.length === 1 ? 'a variant' : 'variants'} (${siblings.join(', ')}).`))
      console.log(chalk.yellow(`Decide by hand whether ${code} keeps the family "close enough" to share a bare-tag default — see docs/bare-tag-aliases.md.`))
    }
  }
  else {
    // Add forms to existing files
    console.log(chalk.gray(`\nUpdating ${langFilePath}...`))
    addFormsToExistingFile(code, formsToScaffold)
    console.log(chalk.green('✓ Updated language file'))

    console.log(chalk.gray(`Updating ${fixtureFilePath}...`))
    addFormsToExistingFixture(code, languageName, formsToScaffold)
    console.log(chalk.green('✓ Updated test fixture'))
  }

  // Regenerate LANGUAGES.md and the language counts (see scripts/lib/hand-counts.js)
  console.log(chalk.gray('Regenerating LANGUAGES.md and the language counts...'))
  execSync('node scripts/generate-languages-md.js', { stdio: 'inherit' })

  // Success message
  console.log(chalk.green(`\n✓ Successfully scaffolded ${code} ${isNewLanguage ? 'language' : 'forms'}`))
  const steps = [
    [chalk.gray, [`Implement ${langFilePath} (replace the \`throw\` in each form)`]],
    [chalk.gray, [
      'Set each form\'s *Max ceiling (replace the UNBOUNDED placeholder) —',
      'a scale.js helper derived from your table, or UNBOUNDED; see docs/range-contract.md',
    ]],
    [chalk.gray, [
      `Add at least ${MIN_TEST_CASES_PER_FORM} cases per form to ${fixtureFilePath}`,
      '— the suite fails until every form has them',
    ]],
  ]
  if (enteredName !== null) {
    // The family's row in LANGUAGES.md is named by the bare subtag, so it
    // needs its own entry too, as 'hbo' sits beside 'hbo-IL'.
    const primary = code.split('-')[0]
    const entries = [`'${code}': '${languageName}'`]
    if (getLanguageName(primary) === null) entries.push(`'${primary}': '${enteredName}'`)
    steps.push([chalk.yellow, [
      `"${code}" isn't in CLDR: add ${entries.length > 1 ? 'these' : 'it'} to LANGUAGE_NAME_OVERRIDES in`,
      `test/helpers/language-naming.js (${entries.join(', ')})`,
      'so LANGUAGES.md shows names instead of codes',
    ]])
  }
  steps.push(
    [chalk.gray, [
      'Run: npm run docs:languages',
      '— LANGUAGES.md still describes the stub, and npm run lint fails until it matches',
    ]],
    [chalk.gray, ['Run: npm test  (runs the suite and builds types)']],
  )

  console.log(chalk.cyan('\nNext steps:'))
  for (const [index, [color, [first, ...rest]]] of steps.entries()) {
    console.log(color(`${index + 1}. ${first}`))
    for (const line of rest) console.log(color(`   ${line}`))
  }
}

main().catch((err) => {
  console.error(chalk.red(err.message))
  process.exitCode = 1
})
