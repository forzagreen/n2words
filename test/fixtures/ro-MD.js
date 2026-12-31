/**
 * Romanian (Moldova) test cases
 * Format: [input, expected_output, options?]
 *
 * ro-MD is a locale profile of ro-RO: numerals are identical, so the
 * cardinal and ordinal cases are ro-RO's own. Only the default currency
 * differs (Moldovan Leu, MDL).
 */
export { cardinal, ordinal } from './ro-RO.js'

/**
 * Currency test cases (Moldovan Leu)
 */
export const currency = [
  // Zero
  [0, 'zero lei'],

  // Whole lei (singular, plural, "de" from 20 up)
  [1, 'un leu'],
  [2, 'doi lei'],
  [19, 'nouăsprezece lei'],
  [20, 'douăzeci de lei'],
  [21, 'douăzeci și unu de lei'],
  [100, 'o sută de lei'],
  [1000, 'o mie de lei'],
  [1000000, 'un milion de lei'],

  // Bani only
  [0.01, 'un ban'],
  [0.99, 'nouăzeci și nouă de bani'],

  // Lei and bani
  [1.01, 'un leu și un ban'],
  [42.50, 'patruzeci și doi de lei și cincizeci de bani'],

  // Negative amounts
  [-1, 'minus un leu'],
  [-42.50, 'minus patruzeci și doi de lei și cincizeci de bani'],

  // Edge cases
  ['5.00', 'cinci lei'],

  // Any currency ro-RO can name is reachable via the option
  [5, 'cinci lei', { currency: 'RON' }],
]
