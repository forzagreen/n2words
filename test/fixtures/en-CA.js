/**
 * Canadian English test cases
 * Format: [input, expected_output, options?]
 *
 * Canadian English follows British English conventions:
 * - "and" after hundreds by default: "one hundred and one"
 * - Short scale (billion = 10^9)
 * - Currency: Canadian Dollar (CAD) - dollar/dollars, cent/cents
 */
export const cardinal = [
  // Decimals
  [0.01, 'zero point zero one'],
  [5.5, 'five point five'],
  [17.42, 'seventeen point forty-two'],

  // Negatives
  [-1, 'minus one'],
  [-1000000, 'minus one million'],

  // Basic numbers
  [0, 'zero'],
  [1, 'one'],
  [11, 'eleven'],
  [21, 'twenty-one'],
  [42, 'forty-two'],
  [99, 'ninety-nine'],

  // Hundreds (British/Canadian-style, "and" by default)
  [100, 'one hundred'],
  [101, 'one hundred and one'],
  [999, 'nine hundred and ninety-nine'],

  // Thousands
  [1000, 'one thousand'],
  [1001, 'one thousand and one'],
  [12345, 'twelve thousand three hundred and forty-five'],

  // Millions
  [1000000, 'one million'],
  [1000001, 'one million and one'],

  // "and" joins a scale word to a number below a hundred; a later group that
  // carries its own scale word takes none (#474)
  [1005000, 'one million five thousand'],
  [2050000, 'two million fifty thousand'],
  [1005000000, 'one billion five million'],
  [1000099000, 'one billion ninety-nine thousand'],
  // A final group below a hundred, with no scale word of its own, still takes it
  [1000005, 'one million and five'],

  // Billions
  [1000000000, 'one billion'],

  // Without "and" option (American style)
  [101, 'one hundred one', { and: false }],
  [1001, 'one thousand one', { and: false }],
  [1000001, 'one million one', { and: false }],

  // Hundred-pairing (colloquial)
  [1500, 'fifteen hundred', { hundredPairing: true }],
  [1900, 'nineteen hundred', { hundredPairing: true }],
  [2300, 'twenty-three hundred', { hundredPairing: true }],

  // Note: Round thousands outside 1100-9999 range use standard form
  [1000, 'one thousand', { hundredPairing: true }],
  [10000, 'ten thousand', { hundredPairing: true }],
]

/**
 * Ordinal number test cases
 */
export const ordinal = [
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [10, 'tenth'],
  [21, 'twenty-first'],
  [42, 'forty-second'],
  [100, 'one hundredth'],
  [101, 'one hundred and first'],
  [1000, 'one thousandth'],
  [1001, 'one thousand and first'],
  [1000000, 'one millionth'],
  [1000001, 'one million and first'],

  // "and" option off: American-style ordinals
  [101, 'one hundred first', { and: false }],
  [1001, 'one thousand first', { and: false }],
  [1000001, 'one million first', { and: false }],
]

/**
 * Currency test cases (Canadian Dollar - CAD)
 */
export const currency = [
  // Zero
  [0, 'zero dollars'],

  // Whole dollars (singular/plural)
  [1, 'one dollar'],
  [2, 'two dollars'],
  [100, 'one hundred dollars'],
  [1000000, 'one million dollars'],

  // Cents only (singular/plural)
  [0.01, 'one cent'],
  [0.02, 'two cents'],
  [0.50, 'fifty cents'],

  // Dollars and cents
  [1.01, 'one dollar and one cent'],
  [42.50, 'forty-two dollars and fifty cents'],
  [1000.99, 'one thousand dollars and ninety-nine cents'],

  // Negative amounts
  [-1, 'minus one dollar'],
  [-42.50, 'minus forty-two dollars and fifty cents'],

  // Without "and" option
  [42.50, 'forty-two dollars fifty cents', { and: false }],

  // Edge cases
  [5.00, 'five dollars'],
  ['5.00', 'five dollars'],
]
