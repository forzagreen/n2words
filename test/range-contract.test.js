import test from 'ava'
import { readdirSync } from 'node:fs'

/**
 * Range-contract gate.
 *
 * Every exported form MUST declare its maximum supported value as an exported
 * bigint (`cardinalMax` / `ordinalMax` / `currencyMax`), or `null` (UNBOUNDED)
 * for no fixed limit — a form exported without its declaration fails here, so
 * the contract is a requirement, not a convention. The declaration is then
 * verified behaviourally — no per-language magic, no probing, no knowledge of
 * any scale table:
 *
 * - **well-formed + injective** across the valid range — distinct magnitudes
 *   must spell differently, so a gap / drop / clamp (which collapses magnitude)
 *   is caught generically — and so must the numbers around a round one, where a
 *   dropped or misplaced word makes two of them read alike;
 * - **boundary** (finite max only) — `max` throws RangeError and `max - 1`
 *   is well-formed, pinning the exact ceiling.
 */

const FORMS = [
  ['cardinal', 'toCardinal'],
  ['ordinal', 'toOrdinal'],
  ['currency', 'toCurrency'],
]

/** 1-1000, then thousands and millions whose count and rest are easy to confuse. */
const NEIGHBOURS = new Set(Array.from({ length: 1000 }, (_, i) => BigInt(i + 1)))
const CONFUSABLE = [1n, 2n, 10n, 11n, 12n, 20n, 21n, 100n, 101n, 110n, 120n, 121n, 200n, 300n]
for (const scale of [1000n, 1_000_000n]) {
  for (const count of CONFUSABLE) {
    for (const rest of [0n, ...CONFUSABLE]) NEIGHBOURS.add(count * scale + rest)
  }
}

function isWellFormed(value) {
  return typeof value === 'string'
    && value.length > 0
    && value === value.trim()
    && !/\s{2,}/.test(value)
    && !/undefined|NaN|\[object/.test(value)
}

/** Renders any conversion result for an error message without itself throwing. */
function render(value) {
  return typeof value === 'string' ? JSON.stringify(value) : `${typeof value}: ${String(value)}`
}

/** Throws unless `fn` upholds the contract implied by its declared `max` (bigint or null). */
function checkForm(fn, max) {
  if (typeof fn !== 'function') return // existence is asserted directly in the test below

  // Sweep magnitudes across the valid range: every distinct power of ten must
  // spell distinctly and well-formed. A gap / drop / clamp collapses magnitude,
  // so two magnitudes would collide — which this catches with no table knowledge.
  const top = max === null ? 330 : max.toString().length - 1
  const seen = new Map()
  let magnitude = 1n
  for (let e = 1; e < top; e++) {
    magnitude *= 10n // 10^e, built iteratively to avoid re-exponentiating each step
    const out = fn(magnitude)
    if (!isWellFormed(out)) throw new Error(`10^${e} malformed: ${render(out)}`)
    if (seen.has(out)) throw new Error(`magnitude collapse — 10^${e} spells the same as 10^${seen.get(out)}: ${render(out)}`)
    seen.set(out, e)
  }

  // Magnitudes say nothing about how a number combines with its neighbours, so
  // sweep those too: 20 against 21, and 11,000 against 10,001.
  const numbers = new Map()
  for (const n of NEIGHBOURS) {
    if (max !== null && n >= max) continue
    const out = fn(n)
    if (numbers.has(out)) throw new Error(`${n} spells the same as ${numbers.get(out)}: ${render(out)}`)
    numbers.set(out, n)
  }

  if (max === null) return // unbounded: no boundary to pin

  // Pin the exact ceiling, two-sided: `max` throws RangeError; `max - 1` is well-formed.
  let threw = false
  try {
    fn(max)
  }
  catch (error) {
    if (!(error instanceof RangeError)) {
      throw new Error(`threw ${error.constructor.name} (not RangeError) at the ceiling: ${error.message}`, { cause: error })
    }
    threw = true
  }
  if (!threw) throw new Error('did not throw RangeError at the declared ceiling')
  const below = fn(max - 1n)
  if (!isWellFormed(below)) throw new Error(`malformed just below the ceiling: ${render(below)}`)
}

// Every language registers — the declaration is required, not opt-in. A form
// exported without its *Max (or a *Max without its form) fails below.
//
// Bare-tag alias files (`aliasOf` exported) are skipped: `export *` makes their
// forms the exact same function objects — and their *Max the exact same
// bigints — as their target's, so re-sweeping the range here would just
// re-verify an identical declaration under a different name. test/bare-tag-
// contract.test.js checks the re-export's fidelity directly instead.
const languages = []
for (const file of readdirSync('./src').filter(f => f.endsWith('.js') && !f.startsWith('utils')).sort()) {
  const mod = await import('../src/' + file)
  if (mod.aliasOf !== undefined) continue
  languages.push({ code: file.replace('.js', ''), mod })
}

for (const { code, mod } of languages) {
  test(`${code} upholds its declared range`, (t) => {
    for (const [form, fnName] of FORMS) {
      const fn = mod[fnName]
      const max = mod[`${form}Max`]
      const hasFn = typeof fn === 'function'
      const hasMax = max !== undefined
      if (!hasFn && !hasMax) continue // form not implemented

      t.true(hasMax, `${code} exports ${fnName}() but doesn't declare ${form}Max — every exported form must declare its range (see docs/range-contract.md)`)
      t.true(hasFn, `${code} declares ${form}Max but doesn't export ${fnName}()`)
      if (!hasFn || !hasMax) continue // declaration mismatch already failed above

      t.notThrows(() => checkForm(fn, max), `${code} ${form}`)
    }
  })
}
