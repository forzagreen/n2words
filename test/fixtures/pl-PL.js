/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'zero przecinek zero jeden'],
  [1.007, 'jeden przecinek zero zero siedem'],
  [1.7, 'jeden przecinek siedem'],
  [17.42, 'siedemnaście przecinek czterdzieści dwa'],
  [27.312, 'dwadzieścia siedem przecinek trzysta dwanaście'],
  [53.486, 'pięćdziesiąt trzy przecinek czterysta osiemdziesiąt sześć'],
  [300.42, 'trzysta przecinek czterdzieści dwa'],
  [4196.42, 'cztery tysiące sto dziewięćdziesiąt sześć przecinek czterdzieści dwa'],

  [-17.42, 'minus siedemnaście przecinek czterdzieści dwa'],
  [-1, 'minus jeden'],
  [-20, 'minus dwadzieścia'],

  [0, 'zero'],
  [1, 'jeden'],
  [2, 'dwa'],
  [3, 'trzy'],
  [11, 'jedenaście'],
  [12, 'dwanaście'],
  [16, 'szesnaście'],
  [19, 'dziewiętnaście'],
  [20, 'dwadzieścia'],
  [21, 'dwadzieścia jeden'],
  [26, 'dwadzieścia sześć'],
  [28, 'dwadzieścia osiem'],
  [30, 'trzydzieści'],
  [31, 'trzydzieści jeden'],
  [40, 'czterdzieści'],
  [44, 'czterdzieści cztery'],
  [50, 'pięćdziesiąt'],
  [55, 'pięćdziesiąt pięć'],
  [60, 'sześćdziesiąt'],
  [67, 'sześćdziesiąt siedem'],
  [70, 'siedemdziesiąt'],
  [79, 'siedemdziesiąt dziewięć'],
  [89, 'osiemdziesiąt dziewięć'],
  [95, 'dziewięćdziesiąt pięć'],
  [100, 'sto'],
  [101, 'sto jeden'],
  [199, 'sto dziewięćdziesiąt dziewięć'],
  [203, 'dwieście trzy'],
  [287, 'dwieście osiemdziesiąt siedem'],
  [356, 'trzysta pięćdziesiąt sześć'],
  [400, 'czterysta'],
  [434, 'czterysta trzydzieści cztery'],
  [578, 'pięćset siedemdziesiąt osiem'],
  [689, 'sześćset osiemdziesiąt dziewięć'],
  [729, 'siedemset dwadzieścia dziewięć'],
  [894, 'osiemset dziewięćdziesiąt cztery'],
  [999, 'dziewięćset dziewięćdziesiąt dziewięć'],
  [1000, 'tysiąc'],
  [1001, 'tysiąc jeden'],
  [1097, 'tysiąc dziewięćdziesiąt siedem'],
  [1104, 'tysiąc sto cztery'],
  [1243, 'tysiąc dwieście czterdzieści trzy'],
  [2385, 'dwa tysiące trzysta osiemdziesiąt pięć'],
  [3766, 'trzy tysiące siedemset sześćdziesiąt sześć'],
  [4196, 'cztery tysiące sto dziewięćdziesiąt sześć'],
  [5846, 'pięć tysięcy osiemset czterdzieści sześć'],
  [6459, 'sześć tysięcy czterysta pięćdziesiąt dziewięć'],
  [7232, 'siedem tysięcy dwieście trzydzieści dwa'],
  [8569, 'osiem tysięcy pięćset sześćdziesiąt dziewięć'],
  [9539, 'dziewięć tysięcy pięćset trzydzieści dziewięć'],
  [1_000_000, 'milion'],
  [1_000_001, 'milion jeden'],
  [4_000_000, 'cztery miliony'],
  [10_000_000_000_000, 'dziesięć bilionów'],
  [100_000_000_000_000, 'sto bilionów'],
  [1_000_000_000_000_000_000n, 'trylion'],

  // Feminine gender tests
  [1, 'jedna', { gender: 'feminine' }],
  [2, 'dwie', { gender: 'feminine' }],
  [4, 'cztery', { gender: 'feminine' }],
  [5, 'pięć', { gender: 'feminine' }],
  [21, 'dwadzieścia jedna', { gender: 'feminine' }],
  [22, 'dwadzieścia dwie', { gender: 'feminine' }],
  [101, 'sto jedna', { gender: 'feminine' }],
  [102, 'sto dwie', { gender: 'feminine' }],
  [1001, 'tysiąc jeden', { gender: 'feminine' }],
  [1002, 'tysiąc dwa', { gender: 'feminine' }],

  // Kwadryliard
  [1000000000000000000000000000n, 'kwadryliard'],
  [2000000000000000000000000000n, 'dwa kwadryliardy'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Basic ordinals 1-10
  [1, 'pierwszy'],
  [2, 'drugi'],
  [3, 'trzeci'],
  [4, 'czwarty'],
  [5, 'piąty'],
  [6, 'szósty'],
  [7, 'siódmy'],
  [8, 'ósmy'],
  [9, 'dziewiąty'],
  [10, 'dziesiąty'],

  // Teens
  [11, 'jedenasty'],
  [12, 'dwunasty'],
  [13, 'trzynasty'],
  [14, 'czternasty'],
  [15, 'piętnasty'],
  [16, 'szesnasty'],
  [17, 'siedemnasty'],
  [18, 'osiemnasty'],
  [19, 'dziewiętnasty'],

  // Tens
  [20, 'dwudziesty'],
  [21, 'dwudziesty pierwszy'],
  [30, 'trzydziesty'],
  [42, 'czterdziesty drugi'],
  [50, 'pięćdziesiąty'],
  [99, 'dziewięćdziesiąty dziewiąty'],

  // Hundreds
  [100, 'setny'],
  [101, 'sto pierwszy'],
  [200, 'dwusetny'],
  [300, 'trzechsetny'],

  // Thousands
  [1000, 'tysięczny'],
  [1001, 'tysiąc pierwszy'],
  [2000, 'dwutysięczny'],

  // Large numbers
  [1000000, 'milionowy'],

  // Round multiples join the multiplier to the scale word
  [3000, 'trzytysięczny'],
  [4000, 'czterotysięczny'],
  [5000, 'pięciotysięczny'],
  [10_000, 'dziesięciotysięczny'],
  [19_000, 'dziewiętnastotysięczny'],
  [21_000, 'dwudziestojedentysięczny'],
  [22_000, 'dwudziestodwutysięczny'],
  [25_000, 'dwudziestopięciotysięczny'],
  [100_000, 'stutysięczny'],
  [200_000, 'dwustutysięczny'],
  [400_000, 'czterystutysięczny'],
  [500_000, 'pięćsettysięczny'],
  [2_000_000, 'dwumilionowy'],
  [4_000_000, 'czteromilionowy'],
  [2_500_000, 'dwa miliony pięćsettysięczny'],
  [1_002_000, 'milion dwutysięczny'],
]

/**
 * Currency test cases (Polish Złoty)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'zero złotych'],

  // Whole złoty - singular/plural forms
  [1, 'jeden złoty'],
  [2, 'dwa złote'],
  [3, 'trzy złote'],
  [4, 'cztery złote'],
  [5, 'pięć złotych'],
  [10, 'dziesięć złotych'],
  [11, 'jedenaście złotych'],
  [12, 'dwanaście złotych'],
  [21, 'dwadzieścia jeden złotych'],
  [22, 'dwadzieścia dwa złote'],
  [42, 'czterdzieści dwa złote'],
  [100, 'sto złotych'],
  [1000, 'tysiąc złotych'],

  // Grosze only
  [0.01, 'jeden grosz'],
  [0.02, 'dwa grosze'],
  [0.05, 'pięć groszy'],
  [0.25, 'dwadzieścia pięć groszy'],
  [0.50, 'pięćdziesiąt groszy'],
  [0.99, 'dziewięćdziesiąt dziewięć groszy'],

  // Złoty and grosze
  [1.01, 'jeden złoty jeden grosz'],
  [1.50, 'jeden złoty pięćdziesiąt groszy'],
  [2.02, 'dwa złote dwa grosze'],
  [5.05, 'pięć złotych pięć groszy'],
  [42.50, 'czterdzieści dwa złote pięćdziesiąt groszy'],
  [100.99, 'sto złotych dziewięćdziesiąt dziewięć groszy'],

  // Negative amounts
  [-1, 'minus jeden złoty'],
  [-42.50, 'minus czterdzieści dwa złote pięćdziesiąt groszy'],

  // Edge cases
  ['5.00', 'pięć złotych'],
]
