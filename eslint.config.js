import { readFileSync } from 'node:fs'
import { defineConfig, globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import compat from 'eslint-plugin-compat'
import esx from 'eslint-plugin-es-x'
import n from 'eslint-plugin-n'
import importX from 'eslint-plugin-import-x'
import ava from 'eslint-plugin-ava'
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs'
import jsdoc from 'eslint-plugin-jsdoc'
import globals from 'globals'

// The Node the dev CLIs run on, read from .nvmrc so bumping it moves their lint
// target too. n ignores a version it can't parse and falls back to engines.node
// without a word, so anything but a plain version number stops here instead.
const DEV_NODE = readFileSync(new URL('.nvmrc', import.meta.url), 'utf8').trim()
if (!/^\d+(\.\d+){0,2}$/.test(DEV_NODE)) {
  throw new Error(`.nvmrc holds "${DEV_NODE}", not a version number eslint-plugin-n can read`)
}

// Flat config (ESLint 10). Built on ESLint's own recommended rules + @stylistic
// for formatting (neostandard has no ESLint 10 release). Browser compatibility
// of the shipped source is enforced two ways: eslint-plugin-compat (APIs/built-ins
// vs .browserslistrc) and eslint-plugin-es-x (no syntax/built-in newer than
// ES2022). Plus: import hygiene (import-x), node-API correctness for tooling (n),
// AVA test hygiene, and eslint-disable discipline (eslint-comments).
export default defineConfig([
  globalIgnores(['dist/', '_site/', 'coverage/', '**/*.d.ts']),

  // Flag stale/blanket eslint-disable directives.
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },

  js.configs.recommended,
  stylistic.configs.recommended,
  importX.flatConfigs.recommended,
  comments.recommended,

  {
    name: 'n2words/global-rules',
    rules: {
      // No circular imports across the source graph.
      'import-x/no-cycle': 'error',
      // Every eslint-disable must explain why.
      '@eslint-community/eslint-comments/require-description': 'error',
    },
  },

  // Shipped library code runs in browsers (the browserslist floor).
  {
    name: 'n2words/src-browser',
    files: ['src/**/*.js'],
    languageOptions: { globals: globals.browser },
    extends: [
      compat.configs['flat/recommended'],
      esx.configs['flat/restrict-to-es2022'],
    ],
  },

  // JSDoc correctness on shipped source — JSDoc is the type source for the
  // generated .d.ts, so its accuracy is enforced. Full recommended set for
  // JS-type-checked-via-JSDoc (matches our checkJs setup), at error level,
  // adopted as-published with no rule disables.
  {
    name: 'n2words/src-jsdoc',
    files: ['src/**/*.js'],
    extends: [jsdoc.configs['flat/recommended-typescript-flavor-error']],
  },

  // Tests run on the CI Node matrix (down to the engines floor), so n checks
  // them against engines.node (>=22) — they must stay compatible with it.
  {
    name: 'n2words/tests',
    files: ['test/**/*.js'],
    languageOptions: { globals: globals.node },
    extends: [n.configs['flat/recommended-module']],
  },

  // The shipped CLI runs wherever the package is installed, so it's held to
  // engines.node (>=22) — n reads that from package.json, hence no version
  // override here, unlike the dev-cli block below. n/hashbang additionally
  // checks the shebang and the bin wiring.
  {
    name: 'n2words/bin',
    files: ['bin/**/*.js'],
    languageOptions: { globals: globals.node },
    extends: [n.configs['flat/recommended-module']],
  },

  // Dev CLIs (scripts, bench, root configs) run on the .nvmrc Node, not the
  // published library's floor: CI runs the ones it uses on that Node, and no
  // test imports them. So n targets DEV_NODE there.
  {
    name: 'n2words/dev-cli',
    files: ['scripts/**/*.js', 'bench/**/*.js', '*.js'],
    languageOptions: { globals: globals.node },
    extends: [n.configs['flat/recommended-module']],
    settings: { n: { version: `>=${DEV_NODE}` } },
  },

  // The GitHub Pages demo (site/) runs in the reader's browser and loads the
  // same dist bundles the library ships, so it's held to the same browser
  // floor as src/ — a demo that can't run where the library claims to run
  // would be false advertising.
  {
    name: 'n2words/site',
    files: ['site/**/*.js'],
    languageOptions: { globals: globals.browser },
    extends: [
      compat.configs['flat/recommended'],
      esx.configs['flat/restrict-to-es2022'],
    ],
  },

  // AVA test hygiene (no committed .only, sane assertions, etc.).
  {
    name: 'n2words/ava-tests',
    files: ['test/**/*.test.js'],
    extends: [ava.configs.recommended],
  },

  // This config imports flat-config plugins via their default export
  // (e.g. `importX.flatConfigs`), which is the documented usage but trips
  // import-x's default-vs-named-export heuristics. Expected here.
  {
    name: 'n2words/eslint-config-file',
    files: ['eslint.config.js'],
    rules: {
      'import-x/no-named-as-default': 'off',
      'import-x/no-named-as-default-member': 'off',
    },
  },
])
