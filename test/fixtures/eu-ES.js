/**
 * Cardinal number test cases for Basque (Spain) (eu-ES)
 * Format: [input, expected_output, options?]
 *
 * Expected forms follow Euskaltzaindia's norms 7 ("Zenbakien idazkeraz",
 * 1994) and 203 ("EBO (VI). Zenbakizko adierazpenak", 2025); cases quoted
 * from a norm's own examples are marked with it.
 */
export const cardinal = [
  [0, 'zero'],
  [1, 'bat'],
  [2, 'bi'],
  [3, 'hiru'],
  [4, 'lau'],
  [5, 'bost'],
  [9, 'bederatzi'],
  [10, 'hamar'],
  [11, 'hamaika'],
  [12, 'hamabi'],
  [13, 'hamahiru'],
  [15, 'hamabost'],
  [18, 'hemezortzi'],
  [19, 'hemeretzi'],

  // Vigesimal tens: "-ta" fuses with the twenty, the rest is a separate word
  [20, 'hogei'],
  [21, 'hogeita bat'],
  [25, 'hogeita bost'], // norm 203
  [30, 'hogeita hamar'], // norm 7: always two words
  [31, 'hogeita hamaika'],
  [38, 'hogeita hemezortzi'],
  [40, 'berrogei'],
  [41, 'berrogeita bat'],
  [50, 'berrogeita hamar'],
  [59, 'berrogeita hemeretzi'],
  [60, 'hirurogei'],
  [64, 'hirurogeita lau'],
  [70, 'hirurogeita hamar'],
  [80, 'laurogei'],
  [82, 'laurogeita bi'],
  [97, 'laurogeita hamazazpi'],
  [99, 'laurogeita hemeretzi'],

  // Hundreds take "eta" before tens and units (norm 203)
  [100, 'ehun'],
  [101, 'ehun eta bat'],
  [200, 'berrehun'],
  [225, 'berrehun eta hogeita bost'],
  [500, 'bostehun'],
  [579, 'bostehun eta hirurogeita hemeretzi'],
  [600, 'seiehun'],
  [999, 'bederatziehun eta laurogeita hemeretzi'],

  // "eta" appears once, before the last term — unless that term already
  // carries its own (norm 203: mila eta ehun, but mila ehun eta zazpi)
  [1000, 'mila'],
  [1001, 'mila eta bat'],
  [1100, 'mila eta ehun'],
  [1107, 'mila ehun eta zazpi'],
  [1200, 'mila eta berrehun'],
  [1202, 'mila berrehun eta bi'], // norm 7
  [1984, 'mila bederatziehun eta laurogeita lau'], // norm 7
  [2000, 'bi mila'],
  [2026, 'bi mila eta hogeita sei'],
  [21_000, 'hogeita bat mila'],
  [101_000, 'ehun eta bat mila'],
  [999_999, 'bederatziehun eta laurogeita hemeretzi mila bederatziehun eta laurogeita hemeretzi'],

  // Long scale; "bat" follows the scale word (milioi bat)
  [1_000_000, 'milioi bat'],
  [1_000_001, 'milioi bat eta bat'],
  [1_200_300, 'milioi bat berrehun mila eta hirurehun'],
  [2_700_000, 'bi milioi eta zazpiehun mila'], // norm 203
  [10_000_000, 'hamar milioi'],
  [500_000_000, 'bostehun milioi'], // norm 203
  [1_000_000_000, 'mila milioi'],
  [206_795_000_000, 'berrehun eta sei mila zazpiehun eta laurogeita hamabost milioi'], // norm 203
  [1_000_000_000_000n, 'bilioi bat'],
  [2_000_000_000_000_000n, 'bi mila bilioi'],
  [1_000_000_000_000_000_000n, 'trilioi bat'],

  // Sign and decimals (norm 203: minus, informal reading with koma)
  [-1, 'minus bat'],
  [-15, 'minus hamabost'], // norm 203
  [24.5, 'hogeita lau koma bost'], // norm 203
  [0.5, 'zero koma bost'], // norm 203
  [3.25, 'hiru koma hogeita bost'],
  [0.27, 'zero koma hogeita zazpi'],
  [0.01, 'zero koma zero bat'],
  [-17.42, 'minus hamazazpi koma berrogeita bi'],

  // Alternative forms the norms list in parentheses
  [5, 'bortz', { bortz: true }],
  [15, 'hamabortz', { bortz: true }],
  [25, 'hogeita bortz', { bortz: true }],
  [500, 'bortzehun', { bortz: true }],
  [5005, 'bortz mila eta bortz', { bortz: true }],
  [18, 'hamazortzi', { hamazortzi: true }],
  [38, 'hogeita hamazortzi', { hamazortzi: true }],
  [60, 'hiruretan hogei', { hiruretanHogei: true }],
  [61, 'hiruretan hogeita bat', { hiruretanHogei: true }], // norm 7
  [75, 'hiruretan hogeita hamabost', { hiruretanHogei: true }],
  [80, 'lauretan hogei', { hiruretanHogei: true }],
  [99, 'lauretan hogeita hemeretzi', { hiruretanHogei: true }],
  [160, 'ehun eta hiruretan hogei', { hiruretanHogei: true }],
  [95, 'lauretan hogeita hamabortz', { bortz: true, hiruretanHogei: true }],
  [78, 'hiruretan hogeita hamazortzi', { hamazortzi: true, hiruretanHogei: true }],
]

/**
 * Ordinal number test cases for Basque (Spain) (eu-ES)
 * Format: [input, expected_output, options?]
 *
 * Norm 203 §5: "-garren" on the cardinal; "lehen" for first; "batgarren"
 * in compounds.
 */
export const ordinal = [
  [1, 'lehen'],
  [2, 'bigarren'],
  [3, 'hirugarren'], // norm 203
  [4, 'laugarren'],
  [5, 'bosgarren'], // norm 203
  [10, 'hamargarren'], // norm 203
  [11, 'hamaikagarren'],
  [15, 'hamabosgarren'], // norm 203
  [20, 'hogeigarren'],
  [21, 'hogeita batgarren'], // norm 203
  [25, 'hogeita bosgarren'],
  [100, 'ehungarren'], // norm 203
  [101, 'ehun eta batgarren'], // norm 203
  [1000, 'milagarren'], // norm 203
  [1001, 'mila eta batgarren'], // norm 203
  [2000, 'bi milagarren'],
  [1_000_000, 'milioigarren'], // norm 203
  [1_000_001, 'milioi bat eta batgarren'], // norm 203
  [2_000_000, 'bi milioigarren'],
  [1_000_000_000, 'mila milioigarren'],
  [5, 'borzgarren', { bortz: true }], // norm 203
  [15, 'hamaborzgarren', { bortz: true }], // norm 203
  [18, 'hamazortzigarren', { hamazortzi: true }],
  [60, 'hiruretan hogeigarren', { hiruretanHogei: true }],
]

/**
 * Currency test cases for Basque (Spain) (eu-ES)
 * Format: [input, expected_output, options?]
 *
 * Nouns after a numeral are invariable ("bi euro"); one unit puts "bat"
 * after the noun ("euro bat"), any larger number precedes it ("hogeita bat
 * euro", "milioi bat euro" — norm 203 §4). Parts join with "eta" (norm 203
 * §3.2.1.3: "hiru euro eta hogeita bost").
 */
export const currency = [
  [0, 'zero euro'],
  [1, 'euro bat'],
  [2, 'bi euro'],
  [21, 'hogeita bat euro'],
  [100, 'ehun euro'],
  [1000, 'mila euro'],
  [1_000_000, 'milioi bat euro'], // norm 203
  [2_700_000, 'bi milioi eta zazpiehun mila euro'],
  [0.01, 'zentimo bat'],
  [0.5, 'berrogeita hamar zentimo'],
  [1.01, 'euro bat eta zentimo bat'],
  [3.25, 'hiru euro eta hogeita bost zentimo'], // norm 203
  [42.5, 'berrogeita bi euro eta berrogeita hamar zentimo'],
  [-5, 'minus bost euro'],
  [5.15, 'bortz euro eta hamabortz zentimo', { bortz: true }],
  [80, 'lauretan hogei euro', { hiruretanHogei: true }],
]
