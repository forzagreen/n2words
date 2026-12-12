/**
 * Argument parsing for the CLI.
 *
 * The full flag set isn't knowable until the language and form are: option
 * flags are derived from the selected module's own `<form>Defaults`, so a
 * language gaining an option gains a flag with no edit here. That forces two
 * passes over argv — a lenient one to find `--lang`/`--form`, then a strict one
 * once the derived flags are known.
 *
 * Validation of option *values* stays the library's job: this module builds a
 * plain options object and hands it over, so `resolveOptions` produces the
 * errors (which already name the offending key and the allowed set). An
 * `--option` *key* the form doesn't declare is not a value problem — it is
 * wrong for every input, so it is refused here as the usage error an unknown
 * flag is, once, before anything is converted.
 *
 * @module cli/args
 */

import { parseArgs } from 'node:util'
import { FORMS } from './languages.js'

/** An error in how the CLI was invoked, as opposed to a conversion failure. */
export class UsageError extends Error {
  /**
   * @param {string} message What went wrong
   * @param {string} [hint] An optional second line suggesting the fix
   */
  constructor(message, hint) {
    super(message)
    this.name = 'UsageError'
    this.hint = hint
  }
}

/**
 * Flags the CLI owns. These are reserved: a language option of the same name is
 * reachable only through `--option key=value`.
 */
export const BUILTIN_OPTIONS = {
  lang: { type: 'string', short: 'l' },
  // `multiple`, so every `--form` reaches resolveForm. A single-value option
  // would keep only the last one, letting `--form cardinal --form ordinal`
  // through while the equivalent `--cardinal --ordinal` is refused.
  form: { type: 'string', short: 'f', multiple: true },
  cardinal: { type: 'boolean' },
  ordinal: { type: 'boolean' },
  currency: { type: 'string' },
  option: { type: 'string', multiple: true },
  json: { type: 'boolean', short: 'j' },
  list: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
}

/** How to answer a built-in flag that takes a value but was given none. */
const MISSING_VALUE_HINTS = {
  lang: 'For example: n2words 42 --lang en. Run n2words --list for every code.',
  form: 'Pick one of --cardinal, --ordinal, --currency.',
  currency: 'For example: n2words 42.50 --currency EUR.',
  option: 'For example: --option gender=feminine',
}

// Wrapper for negative numbers, which would otherwise parse as short-option
// groups (`-42` -> `-4 -2`). Placeholders are recorded in a per-run map under
// a prefix no argv token carries (see shieldPrefix), so a shield is restored
// only when this run produced it — the shape alone restores nothing.
const SHIELD = 'n2words:negative:'

/**
 * A placeholder prefix that no argument already starts with.
 *
 * Observed rather than assumed: `n2words:negative:0` typed as a value must not
 * read back as a shield, so the prefix steps out of the way when argv holds
 * that shape. A NUL can't reach argv through a shell, so this settles on the
 * first retry.
 *
 * @param {string[]} argv Raw arguments
 * @returns {string} The prefix every placeholder in this run carries
 */
function shieldPrefix(argv) {
  let prefix = SHIELD
  while (argv.some(token => token.startsWith(prefix))) prefix = `\u0000${prefix}`
  return prefix
}

/**
 * camelCase option key -> kebab-case flag (`hundredPairing` -> `hundred-pairing`).
 *
 * @param {string} key An option key as declared in `<form>Defaults`
 * @returns {string} The flag name, without leading dashes
 */
export function toFlag(key) {
  return key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)
}

/**
 * Derives the parseArgs config for one form's declared options.
 *
 * Booleans get a `--no-` companion (parseArgs has no negation of its own).
 * Note nl-NL declares an option literally named `noHundredPairing`, whose flag
 * is therefore `--no-hundred-pairing` and whose negation is
 * `--no-no-hundred-pairing`; that only reads as a collision with en-US's
 * `hundredPairing` in the abstract, since flags are derived per-language after
 * `--lang` resolves and no module declares both.
 *
 * @param {Record<string, unknown> | undefined} defaults The form's `<form>Defaults`
 * @returns {{options: object, byFlag: Map<string, {key: string, value?: boolean}>, byKey: Map<string, {on: string, off?: string}>}}
 */
export function buildFlagIndex(defaults) {
  /** @type {Record<string, {type: 'string' | 'boolean'}>} */
  const options = {}
  const byFlag = new Map()
  const byKey = new Map()

  for (const key of Object.keys(defaults ?? {})) {
    const flag = toFlag(key)
    // A built-in always wins. Today that's only `currency`, whose built-in
    // doubles as the form shorthand and feeds this very option (see resolveForm).
    if (Object.hasOwn(BUILTIN_OPTIONS, flag)) continue

    if (typeof defaults[key] === 'boolean') {
      const negated = `no-${flag}`
      options[flag] = { type: 'boolean' }
      byFlag.set(flag, { key, value: true })
      byKey.set(key, { on: flag })

      if (!Object.hasOwn(BUILTIN_OPTIONS, negated)) {
        options[negated] = { type: 'boolean' }
        byFlag.set(negated, { key, value: false })
        byKey.set(key, { on: flag, off: negated })
      }
    }
    else {
      options[flag] = { type: 'string' }
      byFlag.set(flag, { key })
      byKey.set(key, { on: flag })
    }
  }

  return { options, byFlag, byKey }
}

/**
 * The lenient first pass: enough to learn the language and form.
 *
 * Declaring the built-ins keeps `--lang en` from parsing as a boolean plus a
 * stray positional; everything not yet known is tolerated rather than rejected.
 *
 * A value-taking flag with nothing after it parses as `true` (`--lang`) or as
 * an empty string (`--lang=`). Neither is a value, and reporting `true` as an
 * unknown language sends the reader looking in the wrong place, so both stop
 * here, where the flag names are still known.
 *
 * @param {string[]} argv Raw arguments (process.argv.slice(2))
 * @returns {Record<string, unknown>} The built-in flag values found
 * @throws {UsageError} When a built-in flag that takes a value was given none
 */
export function parseGlobals(argv) {
  const { values } = parseArgs({
    args: argv,
    options: BUILTIN_OPTIONS,
    strict: false,
    allowPositionals: true,
  })

  for (const [flag, hint] of Object.entries(MISSING_VALUE_HINTS)) {
    const raw = values[flag]
    if (raw === undefined) continue

    const supplied = Array.isArray(raw) ? raw : [raw]
    if (supplied.every(value => typeof value === 'string' && value !== '')) continue

    throw new UsageError(`Missing value for --${flag}`, hint)
  }

  return values
}

/**
 * Picks the conversion form from the built-in selectors.
 *
 * `--currency <CODE>` means "as currency, in CODE" — the form and the option in
 * one flag. `--form currency` selects the form and leaves the locale's own
 * default currency in place.
 *
 * @param {Record<string, unknown>} values Built-in flag values
 * @returns {string} One of FORMS
 * @throws {UsageError} On an unknown or contradictory form
 */
export function resolveForm(values) {
  const selectors = []
  // `--form` is a multiple option, so every occurrence counts as a selection:
  // `--form cardinal --form ordinal` conflicts exactly as `--cardinal
  // --ordinal` does, instead of the last one silently winning.
  if (values.form !== undefined) {
    for (const form of /** @type {string[]} */ (values.form)) selectors.push(String(form))
  }
  if (values.cardinal === true) selectors.push('cardinal')
  if (values.ordinal === true) selectors.push('ordinal')
  if (values.currency !== undefined) selectors.push('currency')

  const unique = [...new Set(selectors)]
  if (unique.length > 1) {
    throw new UsageError(`Conflicting forms requested: ${unique.join(', ')}`, 'Pick one of --cardinal, --ordinal, --currency.')
  }

  const form = unique[0] ?? 'cardinal'
  if (!FORMS.includes(form)) {
    throw new UsageError(`Unknown form: ${form}`, `Known forms: ${FORMS.join(', ')}`)
  }
  return form
}

/**
 * Does this token consume the next one as its value?
 *
 * @param {string | undefined} token The preceding argv token
 * @param {Record<string, {type: string, short?: string}>} options The full parseArgs config
 * @returns {boolean} True when the following token is that flag's value
 */
function takesValue(token, options) {
  if (typeof token !== 'string' || !token.startsWith('-') || token === '-') return false

  if (token.startsWith('--')) {
    if (token.includes('=')) return false
    return options[token.slice(2)]?.type === 'string'
  }

  // Short groups (`-jl en`): only the last letter can take a value.
  const short = token.at(-1)
  return Object.values(options).some(option => option.short === short && option.type === 'string')
}

/**
 * Interprets `--flag=false` for boolean flags, which strict parseArgs rejects
 * outright ("does not take an argument").
 *
 * @param {string} text The text after the `=`
 * @param {string} flag The flag it came from, for the error message
 * @returns {boolean} The parsed boolean
 * @throws {UsageError} If the text isn't a boolean
 */
function parseBoolean(text, flag) {
  if (['true', '1', 'yes', 'on'].includes(text)) return true
  if (['false', '0', 'no', 'off'].includes(text)) return false
  throw new UsageError(`Option "${flag}" must be a boolean, got "${text}"`, 'Use true or false.')
}

/**
 * Rewrites `--flag=<bool>` into the canonical `--flag` / `--no-flag`, and wraps
 * negative numbers so they survive parsing as positionals.
 *
 * The negative-number rule is exact rather than a guess: a `-4…` token is a
 * value only when the preceding token is a flag that takes one, and the
 * complete option config is known by this point.
 *
 * @param {string[]} argv Raw arguments
 * @param {object} config The full parseArgs options config
 * @param {Map<string, {key: string, value?: boolean}>} byFlag Derived flag index
 * @param {Map<string, {on: string, off?: string}>} byKey Per-key flag names
 * @returns {{args: string[], shielded: Map<string, string>}} Rewritten argv and the originals it hid
 */
function rewriteArgs(argv, config, byFlag, byKey) {
  const args = []
  /** @type {Map<string, string>} */
  const shielded = new Map()
  const prefix = shieldPrefix(argv)
  let literal = false

  for (const [position, token] of argv.entries()) {
    if (literal) {
      args.push(token)
      continue
    }
    if (token === '--') {
      literal = true
      args.push(token)
      continue
    }

    const assignment = /^--([^=]+)=([\s\S]*)$/.exec(token)
    const entry = assignment === null ? undefined : byFlag.get(assignment[1])
    if (entry !== undefined && typeof entry.value === 'boolean') {
      // `--no-and=true` means and=false, so fold the flag's own polarity in.
      const wanted = entry.value === parseBoolean(assignment[2], assignment[1])
      const flags = byKey.get(entry.key)
      if (!wanted && flags.off === undefined) {
        throw new UsageError(`Option "${assignment[1]}" cannot be negated`, `Use --option ${entry.key}=false instead.`)
      }
      args.push(`--${wanted ? flags.on : flags.off}`)
      continue
    }

    // A decimal with no leading zero (`-.5`) is a value too; `/^-\d/` alone
    // read it as an option and sent the reader to `--` for nothing.
    if (/^-(?:\d|\.\d)/.test(token) && !takesValue(argv[position - 1], config)) {
      const placeholder = `${prefix}${shielded.size}`
      args.push(placeholder)
      shielded.set(placeholder, token)
      continue
    }

    args.push(token)
  }

  return { args, shielded }
}

/**
 * Restores a negative number hidden by rewriteArgs, if that's what this is.
 *
 * Lookup is by this run's own placeholder rather than by the shape of the
 * string: a positional that merely starts with the prefix was never recorded,
 * so it passes through as typed.
 *
 * @param {string} positional A parsed positional
 * @param {Map<string, string>} shielded The originals this run hid
 * @returns {string} The original token, or the positional unchanged
 */
function unshield(positional, shielded) {
  return shielded.get(positional) ?? positional
}

/**
 * The strict second pass, once the language's own option flags are known.
 *
 * @param {string[]} argv Raw arguments
 * @param {Record<string, unknown> | undefined} defaults The form's `<form>Defaults`
 * @returns {{values: Record<string, unknown>, positionals: string[], options: Map<string, unknown>}}
 * @throws {UsageError} On an unknown flag, a missing value, or contradictory flags
 */
export function parseInvocation(argv, defaults) {
  const { options: derived, byFlag, byKey } = buildFlagIndex(defaults)
  const config = { ...BUILTIN_OPTIONS, ...derived }
  const { args, shielded } = rewriteArgs(argv, config, byFlag, byKey)

  let parsed
  try {
    parsed = parseArgs({ args, options: config, strict: true, allowPositionals: true })
  }
  catch (error) {
    const supported = [...byFlag.keys()].filter(flag => !flag.startsWith('no-'))
    throw new UsageError(
      error.message,
      supported.length > 0
        ? `Options for this language and form: ${supported.map(flag => `--${flag}`).join(', ')}`
        : 'This language and form take no options.',
    )
  }

  /** @type {Map<string, unknown>} */
  const options = new Map()
  /** @type {Map<string, string>} */
  const setBy = new Map()

  for (const [flag, raw] of Object.entries(parsed.values)) {
    const entry = byFlag.get(flag)
    if (entry === undefined) continue // A built-in; the caller handles those.

    if (setBy.has(entry.key) && setBy.get(entry.key) !== `--${flag}`) {
      throw new UsageError(`Contradictory flags: ${setBy.get(entry.key)} and --${flag}`)
    }
    setBy.set(entry.key, `--${flag}`)
    options.set(entry.key, entry.value ?? raw)
  }

  for (const spec of /** @type {string[]} */ (parsed.values.option ?? [])) {
    const separator = spec.indexOf('=')
    if (separator < 1) {
      throw new UsageError(`--option expects key=value, got "${spec}"`, 'For example: --option gender=feminine')
    }
    const key = spec.slice(0, separator)
    const raw = spec.slice(separator + 1)

    // An undeclared key is a usage error, not a conversion failure: it is wrong
    // for every input, so resolveOptions would report it once per line and exit
    // 2, where an unknown flag exits 1. `currency` is exempt because it is also
    // the form shorthand's key and a bare tag declares it nowhere (see the
    // forwarding in n2words.js).
    if (key !== 'currency' && (defaults === undefined || !Object.hasOwn(defaults, key))) {
      const declared = Object.keys(defaults ?? {})
      throw new UsageError(
        `Unknown option "${key}"`,
        declared.length > 0 ? `Expected one of: ${declared.join(', ')}` : 'This form takes no options.',
      )
    }

    const isBoolean = defaults !== undefined && Object.hasOwn(defaults, key) && typeof defaults[key] === 'boolean'
    const value = isBoolean ? parseBoolean(raw, key) : raw

    // `--option` is the long way round to the same key a flag sets, so it has to
    // lose the same argument: an explicit flag was a request, and silently
    // overriding it is how `--and --option and=false` printed the wrong words.
    if (setBy.has(key)) {
      if (options.get(key) !== value) {
        throw new UsageError(`Contradictory flags: ${setBy.get(key)} and --option ${spec}`)
      }
      continue
    }
    setBy.set(key, `--option ${spec}`)
    options.set(key, value)
  }

  return {
    values: parsed.values,
    positionals: parsed.positionals.map(positional => unshield(positional, shielded)),
    options,
  }
}
