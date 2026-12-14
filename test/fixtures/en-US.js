/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'zero point zero one'],
  [0.007, 'zero point zero zero seven'],
  [17.42, 'seventeen point forty-two'],
  [27.312, 'twenty-seven point three hundred twelve'],
  [53.486, 'fifty-three point four hundred eighty-six'],
  [300.42, 'three hundred point forty-two'],
  [4196.42, 'four thousand one hundred ninety-six point forty-two'],

  [-17.42, 'minus seventeen point forty-two'],
  [-1, 'minus one'],
  [-20, 'minus twenty'],

  [0, 'zero'],
  [1, 'one'],
  [2, 'two'],
  [3, 'three'],
  [5.5, 'five point five'],
  [11, 'eleven'],
  [12, 'twelve'],
  [16, 'sixteen'],
  [19, 'nineteen'],
  [20, 'twenty'],
  [21, 'twenty-one'],
  [26, 'twenty-six'],
  [28, 'twenty-eight'],
  [30, 'thirty'],
  [31, 'thirty-one'],
  [40, 'forty'],
  [44, 'forty-four'],
  [50, 'fifty'],
  [55, 'fifty-five'],
  [60, 'sixty'],
  [67, 'sixty-seven'],
  [70, 'seventy'],
  [79, 'seventy-nine'],
  [89, 'eighty-nine'],
  [95, 'ninety-five'],
  [100, 'one hundred'],
  [101, 'one hundred one'],
  [199, 'one hundred ninety-nine'],
  [203, 'two hundred three'],
  [287, 'two hundred eighty-seven'],
  [356, 'three hundred fifty-six'],
  [400, 'four hundred'],
  [434, 'four hundred thirty-four'],
  [578, 'five hundred seventy-eight'],
  [689, 'six hundred eighty-nine'],
  [729, 'seven hundred twenty-nine'],
  [894, 'eight hundred ninety-four'],
  [999, 'nine hundred ninety-nine'],
  [1000, 'one thousand'],
  [1001, 'one thousand one'],
  [1097, 'one thousand ninety-seven'],
  [1104, 'one thousand one hundred four'],
  [1243, 'one thousand two hundred forty-three'],
  [2385, 'two thousand three hundred eighty-five'],
  [3766, 'three thousand seven hundred sixty-six'],
  [4196, 'four thousand one hundred ninety-six'],
  [5846, 'five thousand eight hundred forty-six'],
  [6459, 'six thousand four hundred fifty-nine'],
  [7232, 'seven thousand two hundred thirty-two'],
  [8569, 'eight thousand five hundred sixty-nine'],
  [9539, 'nine thousand five hundred thirty-nine'],
  [1_000_000, 'one million'],
  [1_000_001, 'one million one'],
  [4_000_000, 'four million'],
  [10_000_000_000_000, 'ten trillion'],
  [100_000_000_000_000, 'one hundred trillion'],
  [9_007_199_254_740_995n, 'nine quadrillion seven trillion one hundred ninety-nine billion two hundred fifty-four million seven hundred forty thousand nine hundred ninety-five'],
  [1_000_000_000_000_000_000n, 'one quintillion'],
  [1_000_000_000_000_000_000_000n, 'one sextillion'],
  [10_000_000_000_000_000_000_000_000n, 'ten septillion'],

  // Extended scales (10^27 to 10^63)
  [1_000_000_000_000_000_000_000_000_000n, 'one octillion'],
  [1_000_000_000_000_000_000_000_000_000_000n, 'one nonillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000n, 'one decillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000n, 'one undecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one duodecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one tredecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one quattuordecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one quindecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one sexdecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one septendecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one octodecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one novemdecillion'],
  [1_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n, 'one vigintillion'],

  // Combined large number test
  [
    999_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n
    + 123_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000n,
    'nine hundred ninety-nine vigintillion one hundred twenty-three novemdecillion',
  ],

  // Hundred-pairing option (colloquial American English)
  [1100, 'eleven hundred', { hundredPairing: true }],
  [1500, 'fifteen hundred', { hundredPairing: true }],
  [1999, 'nineteen hundred ninety-nine', { hundredPairing: true }],
  [2300, 'twenty-three hundred', { hundredPairing: true }],
  [5050, 'fifty hundred fifty', { hundredPairing: true }],
  [9900, 'ninety-nine hundred', { hundredPairing: true }],
  [9999, 'ninety-nine hundred ninety-nine', { hundredPairing: true }],

  // Hundred-pairing edge cases (should NOT apply)
  [1000, 'one thousand', { hundredPairing: true }],
  [1099, 'one thousand ninety-nine', { hundredPairing: true }],
  [10000, 'ten thousand', { hundredPairing: true }],

  // "and" option (informal American English, matches British style)
  [101, 'one hundred and one', { and: true }],
  [123, 'one hundred and twenty-three', { and: true }],
  [1001, 'one thousand and one', { and: true }],
  [1100, 'one thousand one hundred', { and: true }],
  [1101, 'one thousand one hundred and one', { and: true }],
  [2020, 'two thousand and twenty', { and: true }],
  [1000001, 'one million and one', { and: true }],
  [1001001, 'one million one thousand and one', { and: true }],
  [1000000001, 'one billion and one', { and: true }],
  // "and" joins a scale word to a number below a hundred; a later group that
  // carries its own scale word takes none (#474)
  [1005000, 'one million five thousand', { and: true }],
  [2050000, 'two million fifty thousand', { and: true }],
  [1005000000, 'one billion five million', { and: true }],
  [1000099000, 'one billion ninety-nine thousand', { and: true }],
  [1000005, 'one million and five', { and: true }],

  // Combined "and" with hundred-pairing
  [1501, 'fifteen hundred and one', { and: true, hundredPairing: true }],
  [1523, 'fifteen hundred and twenty-three', { and: true, hundredPairing: true }],
]

/**
 * Currency test cases
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'zero dollars'],

  // Whole dollars (singular/plural)
  [1, 'one dollar'],
  [2, 'two dollars'],
  [10, 'ten dollars'],
  [100, 'one hundred dollars'],
  [1000, 'one thousand dollars'],
  [1000000, 'one million dollars'],

  // Cents only (singular/plural)
  [0.01, 'one cent'],
  [0.02, 'two cents'],
  [0.10, 'ten cents'],
  [0.50, 'fifty cents'],
  [0.99, 'ninety-nine cents'],

  // Dollars and cents
  [1.01, 'one dollar and one cent'],
  [1.50, 'one dollar and fifty cents'],
  [2.02, 'two dollars and two cents'],
  [42.50, 'forty-two dollars and fifty cents'],
  [100.99, 'one hundred dollars and ninety-nine cents'],
  [1000.01, 'one thousand dollars and one cent'],
  [1000000.01, 'one million dollars and one cent'],

  // Negative amounts
  [-1, 'minus one dollar'],
  [-0.50, 'minus fifty cents'],
  [-42.50, 'minus forty-two dollars and fifty cents'],

  // Without "and" option
  [42.50, 'forty-two dollars fifty cents', { and: false }],
  [1.01, 'one dollar one cent', { and: false }],

  // Edge cases: .00 cents should show dollars only
  [5.00, 'five dollars'],
  ['5.00', 'five dollars'],

  // String inputs
  ['42.50', 'forty-two dollars and fifty cents'],

  // BigInt (whole dollars only)
  [1000000000000n, 'one trillion dollars'],

  // 1000-subunit currencies: the third decimal is significant, so '1.500' is
  // five hundred millimes and '1.050' is fifty — the pair a 2-digit parse
  // would collapse into each other.
  ['1.500', 'one dinar and five hundred millimes', { currency: 'TND' }],
  ['1.050', 'one dinar and fifty millimes', { currency: 'TND' }],
  ['0.001', 'one millime', { currency: 'TND' }],
  ['42.750', 'forty-two dinars and seven hundred fifty fils', { currency: 'KWD' }],
  ['2.002', 'two rials and two baisas', { currency: 'OMR' }],
  ['3.250', 'three dinars and two hundred fifty dirhams', { currency: 'LYD' }],
  [1, 'one dinar', { currency: 'JOD' }],

  // A 2-decimal currency is unaffected by the above — '1.500' is fifty cents.
  ['1.500', 'one dollar and fifty cents', { currency: 'USD' }],

  // Moroccan dirham: 100 centimes, so it parses at two digits like USD even
  // though it sits among the 1000-subunit currencies in the matrix.
  [1, 'one dirham', { currency: 'MAD' }],
  [42.50, 'forty-two dirhams and fifty centimes', { currency: 'MAD' }],
  [0.01, 'one centime', { currency: 'MAD' }],
  ['1.500', 'one dirham and fifty centimes', { currency: 'MAD' }],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output]
 */
export const ordinal = [
  // Basic ones
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [4, 'fourth'],
  [5, 'fifth'],
  [6, 'sixth'],
  [7, 'seventh'],
  [8, 'eighth'],
  [9, 'ninth'],

  // Teens
  [10, 'tenth'],
  [11, 'eleventh'],
  [12, 'twelfth'],
  [13, 'thirteenth'],
  [14, 'fourteenth'],
  [15, 'fifteenth'],
  [16, 'sixteenth'],
  [17, 'seventeenth'],
  [18, 'eighteenth'],
  [19, 'nineteenth'],

  // Tens
  [20, 'twentieth'],
  [30, 'thirtieth'],
  [40, 'fortieth'],
  [50, 'fiftieth'],
  [60, 'sixtieth'],
  [70, 'seventieth'],
  [80, 'eightieth'],
  [90, 'ninetieth'],

  // Compound tens-ones
  [21, 'twenty-first'],
  [22, 'twenty-second'],
  [23, 'twenty-third'],
  [24, 'twenty-fourth'],
  [32, 'thirty-second'],
  [42, 'forty-second'],
  [53, 'fifty-third'],
  [67, 'sixty-seventh'],
  [88, 'eighty-eighth'],
  [99, 'ninety-ninth'],

  // Hundreds
  [100, 'one hundredth'],
  [101, 'one hundred first'],
  [102, 'one hundred second'],
  [103, 'one hundred third'],
  [110, 'one hundred tenth'],
  [111, 'one hundred eleventh'],
  [112, 'one hundred twelfth'],
  [120, 'one hundred twentieth'],
  [121, 'one hundred twenty-first'],
  [200, 'two hundredth'],
  [300, 'three hundredth'],
  [500, 'five hundredth'],
  [999, 'nine hundred ninety-ninth'],

  // Thousands
  [1000, 'one thousandth'],
  [1001, 'one thousand first'],
  [1010, 'one thousand tenth'],
  [1100, 'one thousand one hundredth'],
  [1111, 'one thousand one hundred eleventh'],
  [2000, 'two thousandth'],
  [5000, 'five thousandth'],
  [10000, 'ten thousandth'],
  [12345, 'twelve thousand three hundred forty-fifth'],
  [99999, 'ninety-nine thousand nine hundred ninety-ninth'],

  // Larger scales
  [1_000_000, 'one millionth'],
  [1_000_001, 'one million first'],
  [2_000_000, 'two millionth'],
  [1_000_000_000, 'one billionth'],
  [1_000_000_000_000, 'one trillionth'],

  // BigInt support
  [1_000_000_000_000_000_000n, 'one quintillionth'],
  [1_000_000_000_000_000_000_000n, 'one sextillionth'],

  // "and" option: placed where the cardinal would place it
  [101, 'one hundred and first', { and: true }],
  [121, 'one hundred and twenty-first', { and: true }],
  [1001, 'one thousand and first', { and: true }],
  [1100, 'one thousand one hundredth', { and: true }],
  [1101, 'one thousand one hundred and first', { and: true }],
  [2020, 'two thousand and twentieth', { and: true }],
  [101_000, 'one hundred and one thousandth', { and: true }],
  [1_000_001, 'one million and first', { and: true }],
  [101, 'one hundred first', { and: false }],
]
