/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0, 'zero'],
  [1, 'isa'],
  [2, 'dalawa'],
  [3, 'tatlo'],
  [4, 'apat'],
  [5, 'lima'],
  [6, 'anim'],
  [7, 'pito'],
  [8, 'walo'],
  [9, 'siyam'],
  [10, 'sampu'],
  [11, 'labing-isa'],
  [12, 'labindalawa'],
  [13, 'labintatlo'],
  [14, 'labing-apat'],
  [15, 'labinlima'],
  [16, 'labing-anim'],
  [17, 'labimpito'],
  [18, 'labingwalo'],
  [19, 'labinsiyam'],
  [20, 'dalawampu'],
  [21, 'dalawampu\'t isa'],
  [30, 'tatlumpu'],
  [40, 'apatnapu'],
  [42, 'apatnapu\'t dalawa'],
  [50, 'limampu'],
  [60, 'animnapu'],
  [70, 'pitumpu'],
  [80, 'walumpu'],
  [90, 'siyamnapu'],
  [99, 'siyamnapu\'t siyam'],
  [100, 'isang daan'],
  [101, 'isang daan at isa'],
  [200, 'dalawang daan'],
  [256, 'dalawang daan at limampu\'t anim'],
  [999, 'siyam na raan at siyamnapu\'t siyam'],
  [1000, 'isang libo'],
  [1001, 'isang libo at isa'],
  [2000, 'dalawang libo'],
  [12345, 'labindalawang libo tatlong daan at apatnapu\'t lima'],
  [99999, 'siyamnapu\'t siyam na libo siyam na raan at siyamnapu\'t siyam'],
  [1000000, 'isang milyon'],
  [1234567, 'isang milyon dalawang daan at tatlumpu\'t apat na libo limang daan at animnapu\'t pito'],
  [-1, 'negatibo isa'],
  [-5, 'negatibo lima'],
  [-1000, 'negatibo isang libo'],
  ['3.14', 'tatlo punto isa apat'],
  ['0.5', 'zero punto lima'],
  ['10.05', 'sampu punto zero lima'],

  // raan after na, at before the rest, and the linker only when a word follows
  [111, 'isang daan at labing-isa'],
  [400, 'apat na raan'],
  [467, 'apat na raan at animnapu\'t pito'],
  [600, 'anim na raan'],
  [900, 'siyam na raan'],
  [1025, 'isang libo at dalawampu\'t lima'],
  [4000, 'apat na libo'],
  [11_000, 'labing-isang libo'],
  [21_000, 'dalawampu\'t isang libo'],
  [100_000, 'isang daang libo'],
  [101_000, 'isang daan at isang libo'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Special forms
  [1, 'una'],
  [2, 'ikalawa'],

  // Regular ika- prefix
  [3, 'ika-tatlo'],
  [4, 'ika-apat'],
  [5, 'ika-lima'],
  [6, 'ika-anim'],
  [7, 'ika-pito'],
  [8, 'ika-walo'],
  [9, 'ika-siyam'],
  [10, 'ika-sampu'],

  // Teens
  [11, 'ika-labing-isa'],
  [12, 'ika-labindalawa'],
  [19, 'ika-labinsiyam'],

  // Tens
  [20, 'ika-dalawampu'],
  [21, 'ika-dalawampu\'t isa'],
  [30, 'ika-tatlumpu'],
  [42, 'ika-apatnapu\'t dalawa'],
  [99, 'ika-siyamnapu\'t siyam'],

  // Hundreds
  [100, 'ika-isang daan'],
  [101, 'ika-isang daan at isa'],
  [200, 'ika-dalawang daan'],

  // Thousands
  [1000, 'ika-isang libo'],
  [1001, 'ika-isang libo at isa'],
]

/**
 * Currency test cases (Philippine Peso)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'zero piso'],

  // Whole pesos
  [1, 'isang piso'],
  [2, 'dalawang piso'],
  [5, 'limang piso'],
  [9, 'siyam na piso'],
  [10, 'sampung piso'],
  [21, 'dalawampu\'t isang piso'],
  [42, 'apatnapu\'t dalawang piso'],
  [100, 'isang daang piso'],
  [1000, 'isang libong piso'],

  // Sentimos only
  [0.01, 'isang sentimo'],
  [0.25, 'dalawampu\'t limang sentimo'],
  [0.50, 'limampung sentimo'],
  [0.99, 'siyamnapu\'t siyam na sentimo'],

  // Pesos and sentimos
  [1.01, 'isang piso at isang sentimo'],
  [1.50, 'isang piso at limampung sentimo'],
  [42.50, 'apatnapu\'t dalawang piso at limampung sentimo'],
  [100.99, 'isang daang piso at siyamnapu\'t siyam na sentimo'],

  // Negative amounts
  [-1, 'negatibo isang piso'],
  [-42.50, 'negatibo apatnapu\'t dalawang piso at limampung sentimo'],

  // Edge cases
  ['5.00', 'limang piso'],

  // The last number word takes the linker before the noun
  [515, 'limang daan at labinlimang piso'],
  [437, 'apat na raan at tatlumpu\'t pitong piso'],
  [950, 'siyam na raan at limampung piso'],
  [1_000_000, 'isang milyong piso'],
]
