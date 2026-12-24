/**
 * Hand-written Counts
 *
 * README.md, package.json, the site pages and CLAUDE.md say how many
 * languages and variants n2words has, in prose that no generator owns. Each
 * entry below is one of those sentences, with its numbers written as
 * placeholders. `generate-languages-md.js` fills them in from src/ and its
 * --check (`npm run lint:languages`) fails when one is stale, so adding a
 * language updates them along with LANGUAGES.md.
 *
 * An entry must match exactly once in its file. A sentence that is reworded,
 * or copied, fails the check until its entry here matches it again, so a
 * count can't leave the check unnoticed. A single space in an entry matches
 * any run of whitespace, line breaks included, so rewrapping a paragraph
 * doesn't break one.
 *
 * @module hand-counts
 */

import { readFileSync, writeFileSync } from 'node:fs'

/**
 * @typedef {object} Counts
 * @property {number} languages - Language families (BCP 47 primary subtags)
 * @property {number} variants - Full implementations plus locale profiles
 * @property {number} implementations - Full implementations
 * @property {number} profiles - Locale profiles (`variantOf`)
 * @property {number} aliases - Bare-tag aliases (`aliasOf`)
 */

/** @type {ReadonlyArray<{ file: string, text: string }>} */
export const HAND_COUNTS = [
  { file: 'README.md', text: 'Numbers to words. {languages} languages, {variants} regional variants.' },
  { file: 'README.md', text: '**{languages} Languages, {variants} Regional Variants**' },
  { file: 'package.json', text: 'in {languages} languages ({variants} regional variants)' },
  { file: 'site/index.html', text: '<title>n2words — numbers to words in {languages} languages</title>' },
  { file: 'site/index.html', text: 'content="Convert numbers to words in {languages} languages and {variants} regional variants' },
  { file: 'site/index.html', text: '<meta property="og:title" content="n2words — numbers to words in {languages} languages">' },
  { file: 'site/index.html', text: 'currency conversion in {languages} languages.' },
  { file: 'site/index.html', text: '<h1>Numbers to words, in {languages} languages.</h1>' },
  { file: 'site/index.html', text: 'all {languages} languages</a>' },
  { file: 'site/languages.html', text: 'supports: {languages} languages, {variants} regional variants,' },
  { file: 'site/languages.html', text: 'n2words supports {languages}, which exist as {variants} regional and script variants.' },
  { file: 'site/docs.html', text: 'Less often than {variants} variants suggests.' },
  { file: 'CLAUDE.md', text: 'Full implementations: one per numerally-distinct variant ({implementations})' },
  { file: 'CLAUDE.md', text: 'Locale profiles ({profiles}):' },
  { file: 'CLAUDE.md', text: 'Bare-tag aliases ({aliases}):' },
  { file: 'CLAUDE.md', text: 'since the {aliases} bare-tag aliases' },
]

const PLACEHOLDER = /(\{\w+\})/

/**
 * Turn an entry's text into a pattern: placeholders capture a number, a space
 * matches any whitespace, and everything else matches literally.
 *
 * @param {string} text Entry text
 * @returns {{ pattern: RegExp, keys: string[] }} The pattern, and the count each capture holds
 */
function compile(text) {
  /** @type {string[]} */
  const keys = []
  const source = text.split(PLACEHOLDER).map((part) => {
    if (PLACEHOLDER.test(part)) {
      keys.push(part.slice(1, -1))
      return '(\\d+)'
    }
    return part.split(/\s+/).map(literal => literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')
  }).join('')
  return { pattern: new RegExp(source, 'dg'), keys }
}

/**
 * @param {string} content File content
 * @param {number} index Character offset
 * @returns {number} 1-based line number
 */
function lineAt(content, index) {
  return content.slice(0, index).split('\n').length
}

/**
 * Compare every hand-written count with src/, and with `write`, rewrite the
 * stale ones in place.
 *
 * @param {Counts} counts What src/ holds
 * @param {{ write: boolean }} options `write`: rewrite stale numbers
 * @returns {{ stale: string[], unmatched: string[], updated: string[] }}
 *   Stale numbers found, entries that didn't match exactly once, and files rewritten
 */
export function syncHandCounts(counts, { write }) {
  /** @type {string[]} */
  const stale = []
  /** @type {string[]} */
  const unmatched = []
  /** @type {string[]} */
  const updated = []

  const files = [...new Set(HAND_COUNTS.map(entry => entry.file))]
  for (const file of files) {
    const original = readFileSync(file, 'utf8')
    let content = original

    for (const entry of HAND_COUNTS.filter(e => e.file === file)) {
      const { pattern, keys } = compile(entry.text)
      const matches = [...content.matchAll(pattern)]
      if (matches.length !== 1) {
        unmatched.push(`${file}: "${entry.text}" matches ${matches.length === 0 ? 'nothing' : `${matches.length} places`}`)
        continue
      }

      const [match] = matches
      // The pattern has the `d` flag, so every match carries its indices.
      const indices = /** @type {RegExpIndicesArray} */ (match.indices)
      let rebuilt = ''
      let from = 0
      keys.forEach((key, i) => {
        if (!Object.hasOwn(counts, key)) throw new Error(`hand-counts.js: unknown count {${key}} in "${entry.text}"`)
        const want = counts[/** @type {keyof Counts} */ (key)]
        const [start, end] = /** @type {[number, number]} */ (indices[i + 1])
        const found = Number(match[i + 1])
        if (found !== want) stale.push(`${file}:${lineAt(content, start)}: says ${found} ${key}, src/ has ${want}`)
        rebuilt += content.slice(from, start) + String(want)
        from = end
      })
      content = rebuilt + content.slice(from)
    }

    if (write && content !== original) {
      writeFileSync(file, content)
      updated.push(file)
    }
  }

  return { stale, unmatched, updated }
}
