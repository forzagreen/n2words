/**
 * Cardinal number test cases for Uzbek (Uzbekistan) (uz-UZ)
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0, 'nol'],
  [1, 'bir'],
  [2, 'ikki'],
  [3, 'uch'],
  [4, 'toʻrt'],
  [5, 'besh'],
  [6, 'olti'],
  [7, 'yetti'],
  [8, 'sakkiz'],
  [9, 'toʻqqiz'],
  [10, 'oʻn'],
  [11, 'oʻn bir'],
  [19, 'oʻn toʻqqiz'],
  [20, 'yigirma'],
  [21, 'yigirma bir'],
  [30, 'oʻttiz'],
  [40, 'qirq'],
  [47, 'qirq yetti'],
  [50, 'ellik'],
  [60, 'oltmish'],
  [70, 'yetmish'],
  [80, 'sakson'],
  [90, 'toʻqson'],
  [99, 'toʻqson toʻqqiz'],
  // bir is said before yuz, ming and above
  [100, 'bir yuz'],
  [101, 'bir yuz bir'],
  [111, 'bir yuz oʻn bir'],
  [200, 'ikki yuz'],
  [999, 'toʻqqiz yuz toʻqson toʻqqiz'],
  [1000, 'bir ming'],
  [1001, 'bir ming bir'],
  [1100, 'bir ming bir yuz'],
  [2026, 'ikki ming yigirma olti'],
  [21_000, 'yigirma bir ming'],
  [100_000, 'bir yuz ming'],
  [101_000, 'bir yuz bir ming'],
  [1_000_000, 'bir million'],
  [1_001_000, 'bir million bir ming'],
  [1_000_001, 'bir million bir'],
  [2_500_000, 'ikki million besh yuz ming'],
  [123_456_789, 'bir yuz yigirma uch million toʻrt yuz ellik olti ming yetti yuz sakson toʻqqiz'],
  [1_000_000_000, 'bir milliard'],
  [1_000_000_000_000n, 'bir trillion'],
  [1_000_000_000_000_000n, 'bir kvadrillion'],
  [1_000_000_000_000_000_000n, 'bir kvintillion'],

  [-1, 'minus bir'],
  [-23, 'minus yigirma uch'],

  // Decimals are read as fractions, with the denominator in the ablative case
  [0.5, 'nol butun oʻndan besh'],
  [20.3, 'yigirma butun oʻndan uch'],
  [0.41, 'nol butun yuzdan qirq bir'],
  [3.025, 'uch butun mingdan yigirma besh'],
  ['16.0004', 'oʻn olti butun oʻn mingdan toʻrt'],
  ['0.00001', 'nol butun yuz mingdan bir'],
  ['0.000001', 'nol butun milliondan bir'],
  ['1.50', 'bir butun yuzdan ellik'],
  [-2.5, 'minus ikki butun oʻndan besh'],
]

/**
 * Ordinal number test cases for Uzbek (Uzbekistan) (uz-UZ)
 * Format: [input, expected_output]
 */
export const ordinal = [
  [1, 'birinchi'],
  [2, 'ikkinchi'],
  [3, 'uchinchi'],
  [4, 'toʻrtinchi'],
  [5, 'beshinchi'],
  [6, 'oltinchi'],
  [7, 'yettinchi'],
  [8, 'sakkizinchi'],
  [9, 'toʻqqizinchi'],
  [10, 'oʻninchi'],
  [11, 'oʻn birinchi'],
  [20, 'yigirmanchi'],
  [21, 'yigirma birinchi'],
  [30, 'oʻttizinchi'],
  [40, 'qirqinchi'],
  [50, 'ellikinchi'],
  [60, 'oltmishinchi'],
  [70, 'yetmishinchi'],
  [80, 'saksoninchi'],
  [90, 'toʻqsoninchi'],
  [100, 'bir yuzinchi'],
  [120, 'bir yuz yigirmanchi'],
  [1000, 'bir minginchi'],
  [2026, 'ikki ming yigirma oltinchi'],
  [1_000_000, 'bir millioninchi'],
  [1_000_000_000, 'bir milliardinchi'],
]

/**
 * Currency test cases for Uzbek (Uzbekistan) (uz-UZ)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  [0, 'nol soʻm'],
  [1, 'bir soʻm'],
  [42, 'qirq ikki soʻm'],
  [1000, 'bir ming soʻm'],
  [1_250_000, 'bir million ikki yuz ellik ming soʻm'],
  [1.5, 'bir soʻm ellik tiyin'],
  [0.01, 'bir tiyin'],
  [-5, 'minus besh soʻm'],
  [-0.2, 'minus yigirma tiyin'],
  [42.5, 'qirq ikki soʻm ellik tiyin', { currency: 'UZS' }],
]
