/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'sıfırvirgülsıfırbir', { dropSpaces: true }],
  [0.01, 'sıfır virgül sıfır bir', { dropSpaces: false }],
  [0.01, 'sıfır virgül sıfır bir'],
  [1.7, 'bir virgül yedi'],
  [1.007, 'bir virgül sıfır sıfır yedi'],
  [17.42, 'on yedi virgül kırk iki'],
  [27.312, 'yirmi yedi virgül üç yüz on iki'],
  [53.486, 'elli üç virgül dört yüz seksen altı'],
  [53.486, 'elliüçvirgüldörtyüzseksenaltı', { dropSpaces: true }],
  [300.42, 'üç yüz virgül kırk iki'],
  [4196.42, 'dört bin yüz doksan altı virgül kırk iki'],

  [-17.42, 'eksi on yedi virgül kırk iki'],
  [-1, 'eksi bir'],
  [-20, 'eksi yirmi'],
  [-1.7, 'eksibirvirgülyedi', { dropSpaces: true }],

  [0, 'sıfır'],
  [0, 'sıfır', { dropSpaces: true }],
  [1, 'bir'],
  [2, 'iki'],
  [3, 'üç'],
  [9, 'dokuz'],
  [10, 'on'],
  [11, 'on bir'],
  [12, 'on iki'],
  [16, 'on altı'],
  [19, 'on dokuz'],
  [20, 'yirmi'],
  [21, 'yirmi bir'],
  [26, 'yirmi altı'],
  [28, 'yirmi sekiz'],
  [30, 'otuz'],
  [31, 'otuz bir'],
  [40, 'kırk'],
  [44, 'kırk dört'],
  [50, 'elli'],
  [55, 'elli beş'],
  [60, 'altmış'],
  [67, 'altmış yedi'],
  [70, 'yetmiş'],
  [79, 'yetmiş dokuz'],
  [89, 'seksen dokuz'],
  [95, 'doksan beş'],
  [100, 'yüz'],
  [101, 'yüz bir'],
  [103, 'yüz üç'],
  [110, 'yüz on'],
  [111, 'yüz on bir'],
  [123, 'yüz yirmi üç'],
  [199, 'yüz doksan dokuz'],
  [203, 'iki yüz üç'],
  [287, 'iki yüz seksen yedi'],
  [356, 'üç yüz elli altı'],
  [400, 'dört yüz'],
  [434, 'dört yüz otuz dört'],
  [578, 'beş yüz yetmiş sekiz'],
  [689, 'altı yüz seksen dokuz'],
  [729, 'yedi yüz yirmi dokuz'],
  [894, 'sekiz yüz doksan dört'],
  [999, 'dokuz yüz doksan dokuz'],
  [1000, 'bin'],
  [1001, 'bin bir'],
  [1010, 'bin on'],
  [1011, 'bin on bir'],
  [1097, 'bin doksan yedi'],
  [1100, 'bin yüz'],
  [1104, 'bin yüz dört'],
  [1110, 'bin yüz on'],
  [1243, 'bin iki yüz kırk üç'],
  [1243, 'bin iki yüz kırk üç', { dropSpaces: false }],
  [1243, 'binikiyüzkırküç', { dropSpaces: true }],
  [2341, 'iki bin üç yüz kırk bir'],
  [2385, 'iki bin üç yüz seksen beş'],
  [3766, 'üç bin yedi yüz altmış altı'],
  [4196, 'dört bin yüz doksan altı'],
  [5846, 'beş bin sekiz yüz kırk altı'],
  [6459, 'altı bin dört yüz elli dokuz'],
  [7232, 'yedi bin iki yüz otuz iki'],
  [8569, 'sekiz bin beş yüz altmış dokuz'],
  [9539, 'dokuz bin beş yüz otuz dokuz'],
  [10_000, 'on bin'],
  [10_010, 'on bin on'],
  [10_100, 'on bin yüz'],
  [10_110, 'on bin yüz on'],
  [11_000, 'on bir bin'],
  [35_000, 'otuz beş bin'],
  [116_331, 'yüz on altı bin üç yüz otuz bir'],
  [116_330, 'yüz on altı bin üç yüz otuz'],
  [500_000, 'beş yüz bin'],
  [501_000, 'beş yüz bir bin'],
  [1_000_000, 'bir milyon'],
  [1_000_001, 'bir milyon bir'],
  [1_000_111, 'bir milyon yüz on bir'],
  [4_000_000, 'dört milyon'],
  [100_001_000, 'yüz milyon bin'],
  [100_001_001, 'yüz milyon bin bir'],
  [100_010_000, 'yüz milyon on bin'],
  [100_010_001, 'yüz milyon on bin bir'],
  [100_011_000, 'yüz milyon on bir bin'],
  [100_011_001, 'yüz milyon on bir bin bir'],
  [101_011_001, 'yüz bir milyon on bir bin bir'],
  [101_011_010, 'yüz bir milyon on bir bin on'],
  [111_000_111, 'yüz on bir milyon yüz on bir'],
  [111_001_111, 'yüz on bir milyon bin yüz on bir'],
  [111_111_111, 'yüz on bir milyon yüz on bir bin yüz on bir'],
  [1_101_011_010, 'bir milyar yüz bir milyon on bir bin on'],
  [1_234_567_890, 'bir milyar iki yüz otuz dört milyon beş yüz altmış yedi bin sekiz yüz doksan'],
  [101_101_011_010, 'yüz bir milyar yüz bir milyon on bir bin on'],
  [1_000_000_000_001, 'bir trilyon bir'],
  [10_000_000_000_000, 'on trilyon'],
  [100_000_000_000_000, 'yüz trilyon'],
  [1_000_000_000_000_000_000n, 'bir kentilyon'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Special forms 1-10
  [1, 'birinci'],
  [2, 'ikinci'],
  [3, 'üçüncü'],
  [4, 'dördüncü'],
  [5, 'beşinci'],
  [6, 'altıncı'],
  [7, 'yedinci'],
  [8, 'sekizinci'],
  [9, 'dokuzuncu'],
  [10, 'onuncu'],

  // Regular forms (cardinal + suffix with vowel harmony)
  [11, 'on birinci'],
  [12, 'on ikinci'],
  [19, 'on dokuzuncu'],
  [20, 'yirminci'],
  [21, 'yirmi birinci'],
  [30, 'otuzuncu'],
  [42, 'kırk ikinci'],
  [99, 'doksan dokuzuncu'],

  // A vowel-final word drops the suffix's own vowel: iki → ikinci, elli → ellinci
  [16, 'on altıncı'],
  [17, 'on yedinci'],
  [50, 'ellinci'],
  [1002, 'bin ikinci'],

  // dört softens to dörd before the suffix, as in dördüncü
  [14, 'on dördüncü'],
  [24, 'yirmi dördüncü'],
  [104, 'yüz dördüncü'],

  // Hundreds
  [100, 'yüzüncü'],
  [101, 'yüz birinci'],
  [200, 'iki yüzüncü'],

  // Thousands
  [1000, 'bininci'],
  [1001, 'bin birinci'],
]

/**
 * Currency test cases (Turkish Lira)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'sıfır lira'],

  // Whole lira
  [1, 'bir lira'],
  [2, 'iki lira'],
  [5, 'beş lira'],
  [10, 'on lira'],
  [21, 'yirmi bir lira'],
  [42, 'kırk iki lira'],
  [100, 'yüz lira'],
  [1000, 'bin lira'],

  // Kuruş only
  [0.01, 'bir kuruş'],
  [0.25, 'yirmi beş kuruş'],
  [0.50, 'elli kuruş'],
  [0.99, 'doksan dokuz kuruş'],

  // Lira and kuruş
  [1.01, 'bir lira bir kuruş'],
  [1.50, 'bir lira elli kuruş'],
  [42.50, 'kırk iki lira elli kuruş'],
  [100.99, 'yüz lira doksan dokuz kuruş'],

  // Negative amounts
  [-1, 'eksi bir lira'],
  [-42.50, 'eksi kırk iki lira elli kuruş'],

  // Edge cases
  ['5.00', 'beş lira'],
]
